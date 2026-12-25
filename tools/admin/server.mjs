#!/usr/bin/env node
// 博客本地管理页的服务端。零依赖：只用 node: 内置模块。
//
// 它是现有脚本的「界面外壳」，不是替代品：
//   新建内容 → scripts/new-content.sh（front matter 来自 archetypes/，标签来自 data/taxonomy.yaml）
//   删除内容 → scripts/new-content.sh remove（能删什么、能不能连目录删，规则都在那边）
//   读词表   → scripts/new-content.sh tags
//   发布     → scripts/push-blog.sh（分支校验、构建校验、草稿与词表警告、commit、push、CI 状态）
//
// 因为本服务能执行 shell 命令，安全边界按「只在可信本地使用」设计：
//   - 默认只绑 127.0.0.1
//   - 校验 Host 白名单（防 DNS rebinding：外来域名解析到 127.0.0.1 也会被拒）
//   - 所有写操作要求自定义头 X-Admin-Request: 1（防其他网页对本地端口发跨站 POST）
//   - 内容编辑路径限制在 content/ 内，发布选择校验 Git 的改动清单

import http from 'node:http';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

import {
  analyzeImport,
  buildCreateArgs,
  buildRemoveArgs,
  chaptersByCourse,
  classify,
  courseDirs,
  createdFiles,
  derivePostDirSlug,
  editorSchema,
  layeredProjectDirs,
  listContent,
  invalidatePermalinks,
  parseFrontMatter,
  planFiles,
  postDirNames,
  previewUrl,
  projectDirs,
  readContentFile,
  relFromRoot,
  removedFiles,
  resolveContentPath,
  versionOf,
} from './lib/content.mjs';
import { notebook } from './lib/notes.mjs';
import { concepts, changeConcept } from './lib/concepts.mjs';
import {
  KB_LIMITS,
  checkViaKb,
  confirmViaKb,
  legacyKbEnabled,
  overview as knowledgeOverview,
  removeViaKb,
  resolveKbVault,
  syncViaKb,
} from './lib/knowledge.mjs';
import { playlist, savePlaylist, uploadMusic } from './lib/music.mjs';
import { addTerm, checkTerm, readTaxonomy } from './lib/taxonomy.mjs';
import * as gitlib from './lib/git.mjs';
import { publishService } from './lib/publish.mjs';
import { HugoPreview, probePort } from './lib/hugo.mjs';
import { resolveBash, resolvePython, run, runScript, runPythonScript, git } from './lib/exec.mjs';
import { checkItems, runCheckById } from './lib/checks.mjs';
import { searchContent, invalidateSearchCache } from './lib/search.mjs';
import { saveAsset } from './lib/asset.mjs';
import { actionsStatus, invalidateActionsCache, warmProxyProbe } from './lib/ci.mjs';
import { splitFrontMatter, setField, setChildField, yamlList, yamlStr } from './lib/frontmatter.mjs';
// 公式里的 `\*` 不是 KaTeX 命令，一处就能让整站构建失败（见 docs/formulas.md 第 3 节）。
// 扫描与修法只有 scripts/fix-math-escapes.mjs 那一份实现，这里与 CLI、push-blog.sh 共用。
import { fixMathEscapes } from '../../scripts/fix-math-escapes.mjs';
import { acquireInstanceLock, stateDirectory } from './lib/instance-lock.mjs';
import { createSnapshot, listSnapshots, restoreSnapshot, verifySnapshot } from './lib/backup.mjs';
import { parseDeckCount, readWorkbenchStatus } from './lib/workbench.mjs';
import { artOverview, resolvePublishedArtFile, verifyArtAsset } from './lib/art.mjs';
import { restoreTheme, saveTheme, themeOverview } from './lib/theme.mjs';
import {
  applyArtDraft, artWorkbench, ensureStaged, importArtCandidate, previewArtDraft,
  removeArtCandidate, resetArtDraft, resolveCandidateFile, resolvePreviewFile,
  restoreArtBackup, saveArtDraft,
} from './lib/artworkbench.mjs';
import { addCourseFeedback, collaborationOverview } from './lib/coursecollab.mjs';
import {
  addWorkshopIssue,
  cancelWorkshopTask,
  createWorkshopBatch,
  createWorkshopCourse,
  createWorkshopTask,
  issueFromWorkshopFeedback,
  recordWorkshopDecision,
  saveCourseBrief,
  showWorkshopTask,
  submitWorkshopTaskResult,
  taskResultTemplate,
  updateWorkshopIssue,
  workshopArtifact,
  workshopManuscript,
  workshopOverview,
  workshopRelease,
} from './lib/courseworkshop.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const UI_DIR = path.join(HERE, 'ui');

// ---------------- 参数 ----------------

function parseArgs(argv) {
  const out = { port: 1414, host: '127.0.0.1', preview: true, previewPort: 1313, repo: null, basePath: null, check: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--port') out.port = Number(next());
    else if (a.startsWith('--port=')) out.port = Number(a.slice(7));
    else if (a === '--host') out.host = next();
    else if (a.startsWith('--host=')) out.host = a.slice(7);
    else if (a === '--preview-port') out.previewPort = Number(next());
    else if (a.startsWith('--preview-port=')) out.previewPort = Number(a.slice(15));
    else if (a === '--repo') out.repo = next();
    else if (a.startsWith('--repo=')) out.repo = a.slice(7);
    else if (a === '--base-path') out.basePath = next();
    else if (a.startsWith('--base-path=')) out.basePath = a.slice(12);
    else if (a === '--no-preview') out.preview = false;
    else if (a === '--check') out.check = true;
    else if (a === '-h' || a === '--help') {
      console.log(`用法：node tools/admin/server.mjs [选项]
  --port N          管理页端口（默认 1414）
  --host H          绑定地址（默认 127.0.0.1；只有显式传 0.0.0.0 才会暴露到局域网）
  --preview-port N  预览端口（默认 1313，被占用时自动顺延）
  --no-preview      不启动 hugo server
  --check           只诊断依赖和可选集成
  --base-path P     站点子路径（默认从 hugo.toml 的 baseURL 推导）
  --repo PATH       仓库根（默认取本启动器所在的博客检出目录）`);
      process.exit(0);
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));

async function readBasePath(repoRoot) {
  if (args.basePath) {
    const subpath = args.basePath.replace(/^\/+|\/+$/g, '');
    return subpath ? `/${subpath}/` : '/';
  }
  try {
    const toml = await fs.readFile(path.join(repoRoot, 'hugo.toml'), 'utf8');
    const m = /^\s*baseURL\s*=\s*['"]([^'"]+)['"]/m.exec(toml);
    if (m) {
      const u = new URL(m[1]);
      return u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
    }
  } catch {
    /* 回退到默认值 */
  }
  return '/';
}

// 站点时区（hugo.toml 的 timeZone）。用它算「站点的今天」，用于提醒排期在未来日期的页面：
// 那种页面 push 上去 CI 也不会构建（Hugo 默认 buildFuture = false），是静默不上线的典型。
async function readSiteTimeZone(repoRoot) {
  try {
    const toml = await fs.readFile(path.join(repoRoot, 'hugo.toml'), 'utf8');
    const m = /^\s*timeZone\s*=\s*['"]([^'"]+)['"]/m.exec(toml);
    if (m) return m[1];
  } catch {
    /* 用默认值 */
  }
  return 'UTC';
}

function todayInTz(timeZone) {
  try {
    // en-CA 的格式就是 YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

// date 只写到日（archetypes 就是这样），字符串比较即可
function isFutureDate(dateValue, today) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateValue ?? ''));
  if (!m) return false;
  return `${m[1]}-${m[2]}-${m[3]}` > today;
}

const REPO_ROOT = args.repo ? path.resolve(args.repo) : path.resolve(HERE, '..', '..');
const STATE_DIR = stateDirectory(REPO_ROOT);
const BACKUP_DIR = path.resolve(process.env.ADMIN_BACKUP_DIR || path.join(STATE_DIR, 'snapshots'));
const BASE_PATH = await readBasePath(REPO_ROOT);
const SITE_TZ = await readSiteTimeZone(REPO_ROOT);
const preview = new HugoPreview(REPO_ROOT, BASE_PATH);
// 知识确认只走 tools/knowledge/kb.mjs。KB_ROOT 决定 registry / 快照所在仓库（默认当前仓库，
// 测试或隔离环境用环境变量指到临时目录）；vault 用 ADMIN_KB_VAULT 指定。
const KB_ROOT_DIR = process.env.KB_ROOT ? path.resolve(process.env.KB_ROOT) : REPO_ROOT;
const KB_VAULT = resolveKbVault(process.env);
const LEGACY_KB = legacyKbEnabled(process.env);
// 课程工作台（Python + 自己的 UI）默认地址；统一启动器会通过 COURSE_STUDIO_URL 覆盖。
const COURSE_STUDIO_URL = String(process.env.COURSE_STUDIO_URL || 'http://127.0.0.1:1416/').replace(/\/?$/, '/');

let bashInfo = { ok: false, path: null, error: null };
try {
  bashInfo = { ok: true, path: await resolveBash(), error: null };
} catch (err) {
  bashInfo = { ok: false, path: null, error: err.message };
}

// ---------------- listContent 的短缓存（state 会频繁轮询） ----------------

let listCache = {};
async function listContentCached(force = false) {
  const cache = listCache;
  if (!force && cache.value && Date.now() - cache.at < 1500) return cache.value;
  // 并发读取共用扫描。写入后会换掉缓存，旧扫描只能更新它开始时的缓存对象。
  cache.pending ??= listContent(REPO_ROOT).then((value) => {
    cache.at = Date.now();
    cache.value = value;
    return value;
  }).finally(() => {
    cache.pending = null;
  });
  return cache.pending;
}
// 内容变化后要失效的缓存：文件清单，以及由 `hugo list all` 得来的 permalink 表
// （新建/保存会改变页面 URL，尤其是改 date / title / slug 时）。
function invalidateList() {
  listCache = {};
  invalidatePermalinks();
  // 正文变了，命令面板的全文搜索缓存也要跟着失效，否则刚保存的内容搜不到
  invalidateSearchCache();
}

// ---------------- HTTP 工具 ----------------

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function fail(res, status, message) {
  json(res, status, { error: message });
}

async function readJsonBody(req, limit = 8 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('请求体过大'), { status: 413 });
    chunks.push(chunk);
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 });
  }
}

// Host 白名单：本机名称 + 本机所有网卡地址。外来域名（哪怕解析到 127.0.0.1）一律拒绝。
const ALLOWED_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1', os.hostname().toLowerCase()]);
for (const list of Object.values(os.networkInterfaces())) {
  for (const ni of list ?? []) {
    if (ni.address) ALLOWED_HOSTS.add(ni.address.toLowerCase());
  }
}

function hostAllowed(req) {
  const raw = req.headers.host;
  if (!raw) return false;
  let host = raw.trim().toLowerCase();
  if (host.startsWith('[')) host = host.slice(0, host.indexOf(']') + 1);
  else host = host.split(':')[0];
  return ALLOWED_HOSTS.has(host);
}

// ---------------- 业务处理 ----------------

/* ---------------- 知识库（wiki）发布 ---------------- */
// 知识库里的卡片由 tools/wiki-publish/publish.py 发布进数学库 / CS 库。
// 管理页只做外壳：跑脚本、把输出原样交给界面（规则与 push-blog.sh 一致——
// 界面不自己判断「该不该发」，那套判据在脚本里，只有一份）。
const WIKI_PUBLISHER = 'tools/wiki-publish/publish.py';

async function checkStartup() {
  const version = (tool, argv) => run(tool, argv, { cwd: REPO_ROOT, timeoutMs: 6000 })
    .then(({ code, stdout }) => code === 0 ? stdout.trim() : '')
    .catch(() => '');
  const python = resolvePython().then(
    async (exe) => ({ exe, version: await version(exe, ['-c', 'import sys,yaml; print(sys.version.split()[0], yaml.__version__)']) }),
    (error) => ({ error: error.message }),
  );
  const [gitVersion, gitRoot, hugoVersion, py, zotero] = await Promise.all([
    version('git', ['--version']),
    version('git', ['rev-parse', '--show-toplevel']),
    version('hugo', ['version']),
    python,
    probePort(23119),
  ]);
  const repoOk = gitRoot && path.relative(REPO_ROOT, gitRoot) === '';
  const hugoOk = /\+extended\b/i.test(hugoVersion);
  const pyOk = Boolean(py.version);
  console.log(`▸ 博客目录 ${REPO_ROOT}`);
  console.log(`  站点子路径 ${BASE_PATH}`);
  console.log(`✓ Node ${process.version}（${process.execPath}）`);
  console.log(gitVersion && repoOk ? `✓ ${gitVersion}` : '✗ Git 不可用，或目标目录不是 Git 仓库根');
  console.log(bashInfo.ok ? `✓ Bash ${bashInfo.path}` : `✗ Bash ${bashInfo.error}`);
  console.log(hugoOk ? `✓ ${hugoVersion}` : '✗ 找不到 Hugo extended，请安装仓库校验使用的版本并加入 PATH');
  console.log(pyOk ? `✓ Python / PyYAML ${py.version}（${py.exe}）` : `✗ Python ${py.error ?? '解释器版本检查失败'}`);
  if (pyOk) {
    const { code, stdout, stderr } = await runPythonScript(REPO_ROOT, WIKI_PUBLISHER, ['--locate'], { timeoutMs: 6000 });
    console.log(code === 0 ? `✓ Wiki ${stdout.trim()}` : stderr.trim() || '⚠ Wiki 目录检查未完成');
  } else {
    console.log('⚠ Wiki 目录检查需要 Python 3.11+ 与 PyYAML');
  }
  console.log(zotero ? '✓ Zotero 本机端口 23119 可达' : '⚠ Zotero 本机端口 23119 未连接，需要时打开桌面应用');
  return repoOk && bashInfo.ok && hugoOk && pyOk ? 0 : 1;
}
async function handleWikiStatus() {
  try {
    const result = await runPythonScript(REPO_ROOT, WIKI_PUBLISHER, ['--check'], { timeoutMs: 120000 });
    return { ok: result.code === 0, code: result.code, stdout: result.stdout, stderr: result.stderr };
  } catch (err) {
    // 「没有 Python / 缺 PyYAML」是前提缺失，不是发布失败 —— 返回可读提示而不是 500，
    // 否则界面上只会看到一个红叉，看不出该去装什么。
    return { ok: false, unavailable: true, error: err.message, stdout: '', stderr: '' };
  }
}

async function handleWikiPublish() {
  let result;
  try {
    result = await runPythonScript(REPO_ROOT, WIKI_PUBLISHER, [], { timeoutMs: 300000 });
  } finally {
    // 发布会新建 content/courses/**/toolbox/<id>/index.md 之类的文件，列表缓存要失效
    invalidateList();
    invalidatePermalinks();
  }
  return { ok: result.code === 0, code: result.code, stdout: result.stdout, stderr: result.stderr };
}

/* ---------------- 卡片库（列出 / 查看 / 编辑 / 新建 / 删除） ---------------- */
// 与 wiki 发布同一套思路：所有磁盘读写都在 Python 侧（tools/wiki-publish/cards.py），
// 服务端只负责把参数递过去、把结果转成 JSON。四个来源与「各自写回源头」的规则都在那个脚本里，
// 这里不复刻 —— 复刻一份就一定会漂移。
const CARDS_TOOL = 'tools/wiki-publish/cards.py';

async function runCards(args, { input = null, timeoutMs = 120000 } = {}) {
  return runPythonScript(REPO_ROOT, CARDS_TOOL, args, { input, timeoutMs });
}

function cardsFailure(err) {
  // Python 不可用 / 脚本报错都走这里：返回可读信息，别让它变成界面上一个光秃秃的 500
  return { ok: false, error: err.message, stdout: '', stderr: '' };
}

async function handleCardsJson(args, timeoutMs) {
  let result;
  try {
    result = await runCards(args, { timeoutMs });
  } catch (err) {
    return cardsFailure(err);
  }
  if (result.code !== 0) {
    return { ok: false, code: result.code, stdout: result.stdout, stderr: result.stderr };
  }
  try {
    return { ok: true, data: JSON.parse(result.stdout) };
  } catch {
    return { ok: false, error: '卡片库脚本的输出不是 JSON', stdout: result.stdout, stderr: result.stderr };
  }
}

// 手写库的卡片页由 gen-cards.mjs 生成：改完 JSON 不重生成，CI 的 --check 会拦发布。
// 该跑哪个库由脚本用 `regen` 字段告诉我们（那份知识只有它有）。
async function regenCards(regen) {
  if (!regen) return null;
  try {
    const result = await run('node', ['scripts/gen-cards.mjs', regen], { cwd: REPO_ROOT, timeoutMs: 120000 });
    invalidateList();
    return { lib: regen, ok: result.code === 0, output: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
  } catch (err) {
    return { lib: regen, ok: false, output: err.message };
  }
}

async function handleCardsWrite(sub, body) {
  let result;
  try {
    result = await runCards([sub, '--stdin'], { input: JSON.stringify(body ?? {}), timeoutMs: 120000 });
  } finally {
    invalidateList();
  }
  let payload = {};
  try {
    payload = JSON.parse(result.stdout || '{}');
  } catch {
    payload = {};
  }
  const regen = await regenCards(payload.regen);
  return {
    ok: result.code === 0,
    code: result.code,
    ...payload,
    regen,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}

/* ---------------- 收藏库（data/home-cards.yaml，首页卡片墙的清单） ---------------- */
// 与「卡片库」是两回事，互不相干：那边管的是知识库（数学库 / CS 库）的卡片，
// 走 tools/wiki-publish/cards.py；这边管的是**首页收藏卡**，走 scripts/deck-edit.py。
//
// 同样一条纪律：清单的读写、明度体检、改名字/系列/等级/工艺、排序、删除全在那个 Python 脚本里，
// 服务端只递参数、转 JSON。写盘前一概先跑 dry-run（POST /api/deck/plan），界面把 diff 摆出来
// 让人看过再 POST /api/deck/apply —— 「先看改动再落盘」这件事在脚本里由同一个入口保证。
const DECK_TOOL = 'scripts/deck-edit.py';
const DECK_RANK_TOOL = 'scripts/rank-deck.py';
const DECK_CARD_MAKER = 'tools/cards/make-cards.py';

async function handleDeckJson(args, { input = null, timeoutMs = 120000 } = {}) {
  // 卡片组清单显式为空（[]）时，收藏库处于「未启用（样张阶段）」：不启动 Python 去算卡面明度，
  // 直接返回同形状的空结果。入口与写盘 API 仍保留，以后清单非空时自动走回 deck-edit.py。
  if (Array.isArray(args) && args[0] === 'list') {
    try {
      const raw = await fs.readFile(path.join(REPO_ROOT, 'data', 'home-cards.yaml'), 'utf8');
      if (parseDeckCount(raw).state === 'empty') {
        return {
          ok: true,
          empty: true,
          code: 0,
          count: 0,
          cards: [],
          summary: { byBand: {}, violations: 0, exempt: 0, unjudged: 0 },
          lightness: { ok: true, skipped: true, note: '清单为空（[]）：未启用，不调用 Python / Pillow' },
          styles: [],
          ranks: [],
          note: '未启用：data/home-cards.yaml 为空（[]），当前没有可管理的卡片；不调用 Python / Pillow 做明度体检。',
        };
      }
    } catch {
      /* 读不到清单就照常走脚本，让错误照实报出来 */
    }
  }
  let result;
  try {
    result = await runPythonScript(REPO_ROOT, DECK_TOOL, args, { input, timeoutMs });
  } catch (err) {
    // 「没有 Python / 缺 PyYAML / 缺 Pillow」是前提缺失，不是改动失败 —— 返回可读提示，
    // 否则界面上只会看到一个光秃秃的 500，看不出该去装什么。
    return { ok: false, error: err.message, stdout: '', stderr: '' };
  }
  let payload = {};
  try {
    payload = JSON.parse(result.stdout || '{}');
  } catch {
    return {
      ok: false,
      code: result.code,
      error: '收藏库脚本的输出不是 JSON',
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }
  // 脚本自己带 ok（自检不过、op 越界等都走 ok:false + 退出码 1），两个都认
  return { code: result.code, ...payload, ok: payload.ok !== false && result.code === 0, stderr: result.stderr };
}

// 卡面缩略图。产物在 assets/images/cards/，不在管理页的静态目录（ui/）里，
// 所以单开一条只读路由。路径只接受 images/cards/ 下的平铺文件名 —— 与 serveStatic 同一条纪律：
// 不给子目录、不给 `..`，否则这就是一个任意文件读的洞。
const DECK_FACE_RE = /^images\/cards\/[A-Za-z0-9._-]+\.(webp|png)$/;

async function serveDeckFace(res, rel) {
  if (!DECK_FACE_RE.test(rel)) {
    fail(res, 403, '卡面路径不合法');
    return;
  }
  const abs = path.join(REPO_ROOT, 'assets', rel);
  try {
    const data = await fs.readFile(abs);
    res.writeHead(200, {
      'Content-Type': STATIC_TYPES[path.extname(abs).toLowerCase()] ?? 'application/octet-stream',
      // 界面用 ?v=<产物 mtime> 取新鲜度（重出卡面即换 URL），所以这里可以放心让浏览器缓存
      'Cache-Control': 'private, max-age=300',
    });
    res.end(data);
  } catch {
    fail(res, 404, `找不到卡面 ${rel}`);
  }
}

async function handleDeckWrite(dryRun, body) {
  const ops = Array.isArray(body?.ops) ? body.ops : [];
  if (!ops.length) return { ok: false, error: '没有要做的改动' };
  const input = JSON.stringify({ ops, expectCount: body?.expectCount });
  const args = ['apply', '--stdin'];
  if (dryRun) args.push('--dry-run');
  const out = await handleDeckJson(args, { input, timeoutMs: 120000 });
  return { ...out, dryRun };
}

// 定级：scripts/rank-deck.py 自己算分并写回 rank。**不复刻它的打分** —— 那是它的活，
// 界面给两个按钮（只看差异 / 应用建议档）就够了。
async function handleDeckRank(body) {
  const apply = Boolean(body?.apply);
  let result;
  try {
    result = await runPythonScript(REPO_ROOT, DECK_RANK_TOOL, [apply ? '--apply' : '--check'], {
      timeoutMs: 300000,
    });
  } catch (err) {
    return { ok: false, error: err.message, stdout: '', stderr: '' };
  }
  return { ok: result.code === 0, apply, code: result.code, stdout: result.stdout, stderr: result.stderr };
}

// 重出卡面：tools/cards/make-cards.py 按清单重生成 assets/images/cards/*.webp。
// 改完 style / 换图之后要跑一次，否则墙上还是旧图（这个脚本顺带报「目录里有、清单里没有」的孤儿产物）。
async function handleDeckRegenerate() {
  let result;
  try {
    result = await runPythonScript(REPO_ROOT, DECK_CARD_MAKER, [], { timeoutMs: 900000 });
  } catch (err) {
    return { ok: false, error: err.message, stdout: '', stderr: '' };
  }
  return { ok: result.code === 0, code: result.code, stdout: result.stdout, stderr: result.stderr };
}

async function handleState() {
  const [st, items, recentCommits] = await Promise.all([
    gitlib.status(REPO_ROOT),
    listContentCached().catch(() => []),
    gitlib.recentCommits(REPO_ROOT),
  ]);
  const siteToday = todayInTz(SITE_TZ);
  return {
    repoRoot: REPO_ROOT,
    basePath: BASE_PATH,
    branch: st.branch,
    head: st.head,
    ahead: st.ahead,
    entries: st.entries,
    drafts: items.filter((i) => i.draft).map((i) => ({ path: i.path, title: i.title })),
    futureDated: items
      .filter((i) => !i.draft && isFutureDate(i.date, siteToday))
      .map((i) => ({ path: i.path, title: i.title, date: i.date })),
    siteTimeZone: SITE_TZ,
    siteToday,
    recentCommits,
    preview: preview.status(),
    adminPort: args.port,
    previewPort: args.previewPort,
    previewEnabled: args.preview,
    bash: bashInfo,
    host: args.host,
  };
}

async function handleCreate(body) {
  if (!bashInfo.ok) throw Object.assign(new Error(bashInfo.error), { status: 500 });

  // 新标签：先写进词表，再建内容。
  // 这样做的两个好处：① 词表不会因为「用了一次的新词」而漏登记；
  // ② 校验发生在建文件之前，失败时不会留下半成品（与 new-content.sh 的设计一致）。
  const addedTerms = [];
  const requested = Array.isArray(body.tags) ? body.tags.map((t) => String(t).trim()).filter(Boolean) : [];
  if (body.allowNewTags && requested.length > 0) {
    const current = await readTaxonomy(REPO_ROOT);
    const known = new Set(current.tags.map((t) => t.toLowerCase()));
    const unknown = requested.filter((t) => !known.has(t.toLowerCase()));
    // 校验规则只有一份（在 new-content.sh 的 validate_term 里），这里只是先问一遍，
    // 好在建文件之前把不合格的新词一次性报出来。
    const invalid = [];
    for (const t of unknown) {
      // eslint-disable-next-line no-await-in-loop
      const error = await checkTerm(REPO_ROOT, 'tags', t);
      if (error) invalid.push({ term: t, error });
    }
    if (invalid.length > 0) {
      return {
        ok: false,
        code: 1,
        stdout: '',
        stderr: invalid.map((x) => `✗ 新标签「${x.term}」不能写入词表：${x.error}`).join('\n'),
        files: [],
        kind: body.kind,
      };
    }
    for (const term of unknown) {
      // eslint-disable-next-line no-await-in-loop
      const r = await addTerm(REPO_ROOT, 'tags', term);
      if (!r.ok) {
        return { ok: false, code: 1, stdout: '', stderr: `✗ 写入新标签「${term}」失败：${r.error}`, files: [], kind: body.kind };
      }
      addedTerms.push(term);
    }
  }

  // 文章的目录名（slug）留空时替用户派生一个（见 content.mjs 的 derivePostDirSlug）：
  // 「新建文章」不该卡在「先想一个英文短横线目录名」上，那时人通常只想先把标题写下来。
  // 目录名对文章 URL 没有影响（posts 的固定链接是 /:year/:month/:slug，:slug 来自 front matter
  // 或标题），所以这里只需要一个唯一、ASCII 的名字。用户自己填了就照用，不覆盖。
  let derivedSlug = '';
  if (body.kind === 'post' && String(body.slug ?? '').trim() === '') {
    const items = await listContentCached().catch(() => []);
    derivedSlug = derivePostDirSlug(body.title ?? '', {
      today: todayInTz(SITE_TZ),
      existing: postDirNames(items),
    });
    body = { ...body, slug: derivedSlug };
  }

  // 上面已经把新词写进词表了，所以这里不再传 --new-tag：脚本不会遇到「词表外的标签」，
  // 日志里显示的也就是真正需要的那条命令。
  const argv = buildCreateArgs({ ...body, allowNewTags: false });
  // 拖入 .md 的正文不进 argv（可能很大、含任意字符）：argv 里只有 --body-stdin 开关，
  // 文本本身作为 stdin 喂给脚本，由 new-content.sh 写进该子命令创建的主页面。
  // 正文里会让 KaTeX 报错的写法（`\*`、`§`、圈号）会让构建失败，落盘前先过一遍同一份修法。
  // 双重转义（`\\theta`）要跑 Hugo 验证才敢改，不在保存路径里修——那是发布时真检 --fix 的事。
  const mathFix = fixMathEscapes(typeof body.body === 'string' ? body.body : '');
  const stdin = mathFix.text === '' ? null : mathFix.text;
  let result;
  try {
    result = await runScript(REPO_ROOT, 'scripts/new-content.sh', argv, { input: stdin });
  } finally {
    invalidateList();
  }
  return {
    ok: result.code === 0,
    code: result.code,
    stdout: result.stdout,
    stderr: result.stderr,
    scriptArgs: argv,
    files: createdFiles(result.stdout),
    addedTerms,
    kind: body.kind,
    // 目录名是替用户派生的时候回传，界面把它打出来（否则用户不知道文件建到哪个目录了）
    derivedSlug,
    mathFix: { count: mathFix.count, fixes: mathFix.fixes },
  };
}

// 删除：规则（能删什么、能不能连目录删）都在 cmd_remove 里，这里只拼参数。
// dryRun=1 时脚本只列出会删掉哪些文件 —— 前端靠它做「先看清单、再确认」那一步。
async function handleDelete(body) {
  if (!bashInfo.ok) throw Object.assign(new Error(bashInfo.error), { status: 500 });
  const argv = buildRemoveArgs(body);
  let result;
  try {
    result = await runScript(REPO_ROOT, 'scripts/new-content.sh', argv);
  } finally {
    invalidateList();
    invalidatePermalinks();
  }
  return {
    ok: result.code === 0,
    code: result.code,
    stdout: result.stdout,
    stderr: result.stderr,
    scriptArgs: argv,
    plan: planFiles(result.stdout),
    removed: removedFiles(result.stdout),
    dryRun: Boolean(body.dryRun),
    path: argv[1],
  };
}

// 同一文件的保存顺序执行，让每次字段更新都基于上一份已保存的内容。
const pendingSaves = new Map();
async function handleSave(body) {
  if (typeof body.version !== 'string' || !/^[a-f0-9]{64}$/.test(body.version)) {
    throw Object.assign(new Error('保存正文需要携带打开文件时的版本（version），请重新打开这个文件后再保存。'), { status: 428 });
  }
  const abs = resolveContentPath(REPO_ROOT, body.path);
  const key = process.platform === 'win32' ? abs.toLowerCase() : abs;
  const previous = pendingSaves.get(key);
  const save = (previous ?? Promise.resolve()).catch(() => {}).then(() => writeContent(abs, body));
  pendingSaves.set(key, save);
  try {
    return await save;
  } finally {
    if (pendingSaves.get(key) === save) pendingSaves.delete(key);
  }
}

// 只写客户端声明改过的字段，保留其余内容与排版。
async function writeContent(abs, body) {
  const before = await fs.readFile(abs, 'utf8');
  const beforeVersion = versionOf(before);
  if (body.version !== beforeVersion) {
    throw Object.assign(new Error('文件已被其他编辑器或标签页修改，请重新打开后再保存；当前修改尚未写盘。'), {
      status: 409,
      code: 'content-changed',
      currentVersion: beforeVersion,
    });
  }
  const rel = relFromRoot(REPO_ROOT, abs);
  const type = classify(rel);
  const schema = editorSchema(type);
  const allowed = new Map(schema.fields.map((f) => [f.key, f]));
  let text = before;

  for (const change of Array.isArray(body.changed) ? body.changed : []) {
    const field = allowed.get(change.key);
    if (!field || field.kind === 'child') continue;
    const indent = typeof change.indent === 'string' ? change.indent : field.indent ?? '';
    let line;
    if (field.kind === 'list') {
      const list = (Array.isArray(change.value) ? change.value : []).map((v) => String(v).trim()).filter(Boolean);
      line = `${indent}${field.key}: ${yamlList(list)}`;
    } else if (field.kind === 'bool') {
      line = `${indent}${field.key}: ${change.value ? 'true' : 'false'}`;
    } else if (field.kind === 'number') {
      const n = Number.parseInt(String(change.value), 10);
      if (!Number.isFinite(n)) continue;
      line = `${indent}${field.key}: ${n}`;
    } else if (field.kind === 'date') {
      const v = String(change.value ?? '').trim();
      if (v === '') continue;
      // 与 archetypes 的写法一致：能裸写就裸写，避免把日期变成带引号的字符串
      line = /^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(v)
        ? `${indent}${field.key}: ${v}`
        : `${indent}${field.key}: ${yamlStr(v)}`;
    } else {
      line = `${indent}${field.key}: ${yamlStr(change.value ?? '')}`;
    }
    text = setField(text, field.key, line, { indent });
  }

  for (const change of Array.isArray(body.coverChanges) ? body.coverChanges : []) {
    const key = `cover.${change.child}`;
    if (!allowed.has(key)) continue;
    text = setChildField(text, 'cover', change.child, change.value ?? '', { childIndent: '  ' });
  }

  // 正文里会让 KaTeX 报错的写法（`\*`、`§`、圈号）会让整站构建失败。这里对「即将写入的正文」
  // 统一过一遍同一份修法——哪怕编辑器只是打开文件后原样保存，也顺手把坏的地方修掉。
  const doc = splitFrontMatter(text);
  const currentBody = doc.hasFm ? doc.body.join(doc.eol) : text;
  const incomingBody = typeof body.body === 'string' ? body.body : currentBody;
  const mathFix = fixMathEscapes(incomingBody);
  const nextBody = mathFix.text;
  if (nextBody !== currentBody) {
    const bodyLines = nextBody.split(/\r\n|\n/);
    const lines = doc.hasFm ? doc.lines.slice(0, doc.fmEnd + 1).concat(bodyLines) : bodyLines;
    text = lines.join(doc.eol);
  }

  if (text !== before) {
    // 计算字段与数学修法期间磁盘也可能被外部编辑器改动；提交前再核对一次。
    const latest = await fs.readFile(abs, 'utf8');
    if (latest !== before) {
      throw Object.assign(new Error('保存过程中文件被其他程序改写，已取消写入；请重新打开后再保存。'), { status: 409 });
    }
    const tmp = path.join(path.dirname(abs), `.admin-save-${randomUUID()}.tmp`);
    try {
      const { mode } = await fs.stat(abs);
      await fs.writeFile(tmp, text, { encoding: 'utf8', mode, flag: 'wx' });
      await fs.rename(tmp, abs);
    } finally {
      await fs.unlink(tmp).catch(() => {});
    }
    invalidateList();
  }
  const finalDoc = splitFrontMatter(text);
  return {
    ok: true,
    path: rel,
    version: versionOf(text),
    changed: text !== before,
    hasFrontMatter: finalDoc.hasFm,
    mathFix: { count: mathFix.count, fixes: mathFix.fixes },
    // 只在真的改了正文时回传修正后的正文，让编辑器同步过来（否则下次保存又会写回坏文本）
    ...(mathFix.count > 0 ? { body: nextBody } : {}),
  };
}

// 预览地址 = 磁盘上已保存版本经 Hugo（hugo list all，缓存 5s，写入后失效）或兜底启发式算出的 URL。
// 同时给出 iframe 可直接加载的 href（换 origin 到 hugo server 端口）；保存响应复用同一份计算。
async function previewInfoFor(rel) {
  const supplement = rel.match(/^data\/reader1801\/([a-z0-9-]+)\.yaml$/);
  let computed;
  if (supplement) {
    computed = { exact: true, url: BASE_PATH + 'courses/18-01sc/' + supplement[1] + '/' };
  } else {
    const abs = resolveContentPath(REPO_ROOT, rel);
    const { values } = parseFrontMatter(await fs.readFile(abs, 'utf8'));
    computed = await previewUrl(REPO_ROOT, BASE_PATH, rel, values);
  }
  const st = preview.status();
  return {
    ...computed,
    previewRunning: st.running,
    previewReady: st.ready,
    previewPort: st.port,
    // hugo server 在 localhost 上仍然按 baseURL 的子路径提供服务，所以直接把同一路径换个 origin。
    href: st.running && st.port ? `http://127.0.0.1:${st.port}${computed.url}` : null,
  };
}

async function handlePreviewUrl(query) {
  const rel = query.get('path');
  if (!rel) throw Object.assign(new Error('缺少 path 参数'), { status: 400 });
  return previewInfoFor(rel);
}

// ---------------- 体检（SSE 流式） ----------------
//
// 一次跑一项、跑完立刻推一条：慢项（公式真检、hugo 构建）动辄几十秒，攒到最后一起返回的话
// 界面上什么都看不到。检查项表与调用顺序在 lib/checks.mjs，口径与 push-blog.sh 一致。
async function handleCheck(req, res, body) {
  const full = body?.mode === 'full';
  const items = checkItems({ full, only: Array.isArray(body?.only) && body.only.length ? body.only : null });
  if (items.length === 0) throw Object.assign(new Error('没有可跑的检查项'), { status: 400 });

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);
  send({ event: 'start', mode: full ? 'full' : 'fast', items });

  // 关掉页面就不要再往下跑了（尤其是构建和真检），但已经启动的那一项没法中断
  let aborted = false;
  res.on('close', () => {
    if (!res.writableEnded) aborted = true;
  });

  let errors = 0;
  let warns = 0;
  let blockingFailed = 0;
  let skipped = 0;
  for (const meta of items) {
    if (aborted) break;
    send({ event: 'item-start', id: meta.id, label: meta.label });
    // 逐项跑：并行跑 hugo 构建与真检会互相抢 CPU，还都会写临时目录
    // eslint-disable-next-line no-await-in-loop
    const r = await runCheckById(REPO_ROOT, meta.id, { timeoutMs: meta.id === 'build' ? 900000 : 600000 });
    if (r.status === 'disabled' || r.skipped) {
      skipped += 1;
    } else if (!r.ok) {
      errors += 1;
      if (meta.blocking) blockingFailed += 1;
    }
    warns += (r.issues ?? []).filter((i) => i.level === 'warn').length;
    // 构建会重建 public/，permalink 表（hugo list all 得来）与体积数据都跟着变
    if (meta.id === 'build') invalidateList();
    send({ event: 'item-done', ...r });
  }
  send({ event: 'done', aborted, errors, warns, blockingFailed, skipped, ok: blockingFailed === 0 });
  res.end();
}

// ---------------- 发布任务 ----------------
// 发布任务的生命周期独立于浏览器连接。
let publishing = null;

async function backupSnapshot(id) {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(id)) {
    throw Object.assign(new Error('快照标识无效'), { status: 400 });
  }
  const found = (await listSnapshots(BACKUP_DIR)).find((snapshot) => snapshot.id === id);
  if (!found) throw Object.assign(new Error('找不到这份本机快照'), { status: 404 });
  return found;
}

async function backupRestorePreview(id) {
  const snapshot = await backupSnapshot(id);
  const verification = await verifySnapshot(snapshot.directory);
  if (!verification.ok) throw Object.assign(new Error('快照校验失败：' + verification.errors.slice(0, 3).join('；')), { status: 409 });
  const target = path.join(STATE_DIR, 'restores', `${id}-${randomUUID().slice(0, 8)}`);
  const source = path.join(target, 'source');
  const web = path.join(target, 'web');
  await restoreSnapshot(snapshot.directory, source);
  const build = await run('hugo', ['--source', source, '--destination', web, '--minify', '--gc', '--cleanDestinationDir'], {
    cwd: source, timeoutMs: 900000, maxBuffer: 8 * 1024 * 1024,
  });
  return {
    id, source, web, code: build.code, ok: build.code === 0,
    log: ((build.stdout || '') + '\n' + (build.stderr || '')).trim().slice(-4000),
  };
}

// ---------------- 静态资源 ----------------

const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.png': 'image/png',
};

async function serveStatic(res, urlPath) {
  const name = urlPath === '/' || urlPath === '' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (!/^[A-Za-z0-9._-]+$/.test(name)) {
    fail(res, 403, '非法静态资源路径');
    return;
  }
  const abs = path.join(UI_DIR, name);
  try {
    const data = await fs.readFile(abs);
    res.writeHead(200, {
      'Content-Type': STATIC_TYPES[path.extname(abs).toLowerCase()] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(data);
  } catch {
    fail(res, 404, `找不到 ${name}`);
  }
}

// ---------------- 路由 ----------------

const courseWrites = new Set();

// 艺术资源：只回传已发布清单内的图片字节；SVG 加 CSP，禁止脚本/外链。
async function serveArtFile(res, rel) {
  const file = await resolvePublishedArtFile(REPO_ROOT, rel);
  const data = await fs.readFile(file.abs);
  const headers = {
    'Content-Type': file.mime,
    'Content-Length': String(data.length),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (file.mime === 'image/svg+xml') {
    headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; script-src 'none'; object-src 'none'";
  }
  res.writeHead(200, headers);
  res.end(data);
}

// 主题保存/回滚后刷新本服务托管的 Hugo 预览（--no-preview 或未运行时跳过）。
async function refreshPreviewAfterTheme() {
  const before = preview.status();
  const urlOf = (st) => (st?.ready && st.port ? `http://127.0.0.1:${st.port}${BASE_PATH}` : null);
  if (!args.preview) {
    return { attempted: false, ok: false, skipped: true, reason: '本次启动未启用预览（--no-preview）；保存已通过独立 Hugo 构建校验', preview: before, url: null };
  }
  if (!before.running) {
    return { attempted: false, ok: false, skipped: true, reason: '预览当前未运行；保存已通过独立 Hugo 构建校验，可稍后点「重启预览」', preview: before, url: null };
  }
  try {
    await preview.stop();
    const st = await preview.start(args.previewPort);
    return { attempted: true, ok: Boolean(st.ready), skipped: false, preview: st, url: urlOf(st), error: st.error ?? null };
  } catch (err) {
    return { attempted: true, ok: false, skipped: false, preview: preview.status(), url: null, error: err.message };
  }
}

async function courseData(req, script) {
  const save = req.method === 'POST';
  if (save && courseWrites.has(script)) throw Object.assign(new Error('正在保存，请稍后重试'), { status: 409 });
  if (save) courseWrites.add(script);
  try {
    const input = save ? JSON.stringify(await readJsonBody(req)) : null;
    const { code, stdout, stderr } = await runPythonScript(
      REPO_ROOT, path.join(HERE, 'lib', script), save ? ['--save'] : [], { input, timeoutMs: 15000 }
    );
    if (code) throw Object.assign(new Error(stderr.trim() || '课程数据处理失败'), { status: code === 2 ? 409 : 400 });
    return JSON.parse(stdout);
  } finally {
    if (save) courseWrites.delete(script);
  }
}

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
  } catch {
    fail(res, 400, '非法 URL');
    return;
  }
  const { pathname, searchParams } = url;

  if (!hostAllowed(req)) {
    fail(res, 403, 'Host 不在白名单内（本服务只接受 localhost / 本机地址访问）');
    return;
  }

  const mutating = req.method === 'POST' || req.method === 'PUT' || req.method === 'DELETE';
  if (mutating && req.headers['x-admin-request'] !== '1') {
    fail(res, 403, '缺少 X-Admin-Request 头：本服务只接受管理页自身的请求');
    return;
  }

  try {
    // ITERLIGHT 2.4 — real Hugo draft previews (built into the state dir, never the repo).
    if (req.method === 'GET' && pathname.startsWith('/art-preview/')) {
      const file = await resolvePreviewFile(STATE_DIR, pathname);
      if (!file) { fail(res, 404, '找不到美术预览资源'); return; }
      const data = await fs.readFile(file.abs);
      res.writeHead(200, {
        'Content-Type': file.mime, 'Content-Length': String(data.length),
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      });
      res.end(data);
      return;
    }
    if (!pathname.startsWith('/api/')) {
      if (req.method !== 'GET') {
        fail(res, 405, '只支持 GET');
        return;
      }
      await serveStatic(res, pathname);
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/api/art/candidate/')) {
      const id = decodeURIComponent(pathname.slice('/api/art/candidate/'.length));
      const file = await resolveCandidateFile(STATE_DIR, id, searchParams.get('size'));
      const data = await fs.readFile(file.abs);
      res.writeHead(200, {
        'Content-Type': file.mime, 'Content-Length': String(data.length),
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
      });
      res.end(data);
      return;
    }

    const route = `${req.method} ${pathname}`;
    switch (route) {
      case 'GET /api/course-shortcuts':
      case 'POST /api/course-shortcuts':
        json(res, 200, await courseData(req, 'course_shortcuts.py'));
        return;
      case 'GET /api/reader-body':
      case 'POST /api/reader-body':
        json(res, 200, await courseData(req, 'reader_body.py'));
        return;
      case 'GET /api/notes':
      case 'POST /api/notes':
        if (!LEGACY_KB) {
          json(res, 410, {
            error: '旧版笔记直写通道已停用：知识收录请使用「知识确认」（tools/knowledge/kb.mjs 的确认 + registry + sync）。确实需要旧版只读 / 写入行为时，显式设置 ADMIN_LEGACY_KB=1 后重启管理页。',
            code: 'LEGACY_KB_DISABLED',
          });
          return;
        }
        if(args.host!=='127.0.0.1') {json(res,403,{error:'仅限本机'});return}
        json(res,200,{...await syncNotes(req.method==='GET'?{}:await readJsonBody(req)),port:preview.status().port,base:BASE_PATH});return;
      case 'GET /api/concepts':
        json(res,200,await concepts(REPO_ROOT));return;
      case 'POST /api/concepts':
        if (!LEGACY_KB) {
          json(res, 410, {
            error: '旧版知识库直写已停用：词条只从「知识确认」走 kb.mjs 的确认 / 撤销 / sync 流程进入快照。确实需要旧版写入时，显式设置 ADMIN_LEGACY_KB=1 后重启管理页。',
            code: 'LEGACY_KB_DISABLED',
          });
          return;
        }
        json(res,200,await changeConcept(REPO_ROOT,await readJsonBody(req)));return;
      case 'GET /api/studio': {
        json(res, 200, {
          ok: true,
          name: 'ITERLIGHT Studio',
          repoRoot: REPO_ROOT,
          courseStudioUrl: COURSE_STUDIO_URL,
          legacyKbEnabled: LEGACY_KB,
          kb: { root: KB_ROOT_DIR, vault: KB_VAULT, vaultExists: fsSync.existsSync(KB_VAULT), script: 'tools/knowledge/kb.mjs' },
        });
        return;
      }
      case 'GET /api/studio/course-status': {
        // 只读探活：确认嵌入的 Course Studio 是否已在约定端口响应。
        let running = false;
        let detail = '';
        let courses = null;
        try {
          const response = await fetch(new URL('api/overview', COURSE_STUDIO_URL), { signal: AbortSignal.timeout(1500) });
          const payload = await response.json().catch(() => ({}));
          running = response.ok && payload.ok === true;
          courses = Array.isArray(payload.courses) ? payload.courses.length : null;
          detail = running ? `${courses ?? 0} 门课程` : `HTTP ${response.status}`;
        } catch (err) {
          detail = err?.name === 'TimeoutError' || err?.name === 'AbortError' ? '连接超时' : '端口未响应';
        }
        json(res, 200, { ok: true, url: COURSE_STUDIO_URL, running, detail, courses, legacyKbEnabled: LEGACY_KB });
        return;
      }
      case 'GET /api/course-collab/overview': {
        json(res, 200, await collaborationOverview({ repoRoot: REPO_ROOT }));
        return;
      }
      case 'POST /api/course-collab/feedback': {
        json(
          res,
          200,
          await addCourseFeedback(await readJsonBody(req, 16 * 1024), { repoRoot: REPO_ROOT })
        );
        return;
      }
      case 'GET /api/course-workshop/overview': {
        json(res, 200, await workshopOverview({
          repoRoot: REPO_ROOT,
          courseId: searchParams.get('courseId'),
        }));
        return;
      }
      case 'GET /api/course-workshop/artifact': {
        const file = await workshopArtifact({
          repoRoot: REPO_ROOT,
          courseId: searchParams.get('courseId'),
          kind: searchParams.get('kind'),
          relPath: searchParams.get('path'),
        });
        const data = await fs.readFile(file.abs);
        res.writeHead(200, {
          'Content-Type': file.mime,
          'Content-Length': String(data.length),
          'Content-Disposition': `inline; filename="${file.name.replace(/[^A-Za-z0-9._-]/g, '_')}"`,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        });
        res.end(data);
        return;
      }
      case 'GET /api/course-workshop/manuscript': {
        json(res, 200, await workshopManuscript({
          repoRoot: REPO_ROOT,
          courseId: searchParams.get('courseId'),
          unit: searchParams.get('unit'),
        }));
        return;
      }
      case 'POST /api/course-workshop/create':
        json(res, 200, await createWorkshopCourse(await readJsonBody(req, 64 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/brief':
        json(res, 200, await saveCourseBrief(await readJsonBody(req, 256 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/task':
        json(res, 200, await createWorkshopTask(await readJsonBody(req, 256 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/task/show':
        json(res, 200, await showWorkshopTask(await readJsonBody(req, 16 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/task/template':
        json(res, 200, await taskResultTemplate(await readJsonBody(req, 16 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/task/result':
        json(res, 200, await submitWorkshopTaskResult(await readJsonBody(req, 8 * 1024 * 1024), {
          repoRoot: REPO_ROOT,
          stateDir: STATE_DIR,
        }));
        return;
      case 'POST /api/course-workshop/task/cancel':
        json(res, 200, await cancelWorkshopTask(await readJsonBody(req, 32 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/decision':
        json(res, 200, await recordWorkshopDecision(await readJsonBody(req, 64 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/batch':
        json(res, 200, await createWorkshopBatch(await readJsonBody(req, 64 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/issue':
        json(res, 200, await addWorkshopIssue(await readJsonBody(req, 128 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/issue/from-feedback':
        json(res, 200, await issueFromWorkshopFeedback(await readJsonBody(req, 64 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/issue/update':
        json(res, 200, await updateWorkshopIssue(await readJsonBody(req, 128 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'POST /api/course-workshop/release':
        json(res, 200, await workshopRelease(await readJsonBody(req, 64 * 1024), { repoRoot: REPO_ROOT }));
        return;
      case 'GET /api/knowledge/overview': {
        const data = await knowledgeOverview({ root: KB_ROOT_DIR, vault: KB_VAULT });
        json(res, 200, {
          ...data,
          legacyKbEnabled: LEGACY_KB,
          limits: KB_LIMITS,
          vaultSource: process.env.ADMIN_KB_VAULT ? 'ADMIN_KB_VAULT' : process.env.KB_VAULT ? 'KB_VAULT' : 'default',
          script: 'tools/knowledge/kb.mjs',
        });
        return;
      }
      case 'POST /api/knowledge/confirm':
        json(res, 200, await confirmViaKb(KB_ROOT_DIR, KB_VAULT, await readJsonBody(req)));
        return;
      case 'POST /api/knowledge/remove':
        json(res, 200, await removeViaKb(KB_ROOT_DIR, (await readJsonBody(req)).id));
        return;
      case 'POST /api/knowledge/sync':
        json(res, 200, await syncViaKb(KB_ROOT_DIR, KB_VAULT));
        return;
      case 'POST /api/knowledge/check':
        json(res, 200, await checkViaKb(KB_ROOT_DIR, KB_VAULT));
        return;
      case 'GET /api/music':
        json(res,200,await playlist(REPO_ROOT));return;
      case 'POST /api/music':
        json(res,200,await savePlaylist(REPO_ROOT,await readJsonBody(req)));return;
      case 'POST /api/music/upload':
        json(res,200,await uploadMusic(REPO_ROOT,await readJsonBody(req, 20*1024*1024)));return;
      case 'GET /api/state':
        json(res, 200, await handleState());
        return;
      case 'GET /api/taxonomy':
        json(res, 200, await readTaxonomy(REPO_ROOT));
        return;
      case 'POST /api/taxonomy/add': {
        const body = await readJsonBody(req);
        const result = await addTerm(REPO_ROOT, body.section, body.term);
        invalidateList();
        json(res, result.ok ? 200 : 400, result);
        return;
      }
      case 'GET /api/content/list': {
        const items = await listContentCached(true);
        // 表单里「所属课程 / 所属章节 / 所属项目 / 所属目录」的下拉选项由服务端算好一起下发，
        // 免得前端再实现一遍路径推导（两处实现必然漂移）。
        json(res, 200, {
          items,
          options: {
            courses: courseDirs(items),
            chapters: chaptersByCourse(items),
            projectHomes: layeredProjectDirs(items),
            projectDirs: projectDirs(items),
          },
        });
        return;
      }
      case 'GET /api/content/history':
        json(res, 200, await gitlib.contentHistory(REPO_ROOT, searchParams.get('path'), searchParams.get('revision')));
        return;
      case 'GET /api/content/file': {
        const rel = searchParams.get('path');
        const data = await readContentFile(REPO_ROOT, rel);
        json(res, 200, { ...data, futureDate: isFutureDate(data.values.date, todayInTz(SITE_TZ)) });
        return;
      }
      case 'PUT /api/content/file': {
        const saved = await handleSave(await readJsonBody(req));
        // 保存后由服务端给出新版本对应的预览信息：前端据此判断「同地址重载」还是「地址变了才重启」，
        // 不再只对文章 title/slug/date 猜。预览计算失败不影响保存结果。
        let preview = null;
        try {
          preview = await previewInfoFor(saved.path);
        } catch (err) {
          preview = { error: err.message ?? String(err), previewRunning: false };
        }
        json(res, 200, { ...saved, preview });
        return;
      }
      case 'POST /api/content/analyze': {
        // 拖入的 .md 只做解析，不落盘：前端拿到 values/body 后让用户确认，
        // 再分别走 POST /api/content（新建）或 PUT /api/content/file（替换正文）。
        const body = await readJsonBody(req);
        if (typeof body.text !== 'string' || body.text === '') {
          fail(res, 400, '缺少 text（要解析的 markdown 文本）');
          return;
        }
        const filename = String(body.filename ?? '');
        if (filename && !/\.md$/i.test(filename)) {
          fail(res, 400, `只支持 .md 文件：${filename}`);
          return;
        }
        json(res, 200, analyzeImport(body.text, filename, { today: todayInTz(SITE_TZ) }));
        return;
      }
      case 'POST /api/content':
        json(res, 200, await handleCreate(await readJsonBody(req)));
        return;
      case 'GET /api/search': {
        json(res, 200, await searchContent(REPO_ROOT, searchParams.get('q') ?? ''));
        return;
      }
      case 'POST /api/asset/upload': {
        // 图片按 base64 走 JSON，8MB 的图编码后约 11MB，所以单独放宽这个接口的上限
        const result = await saveAsset(REPO_ROOT, await readJsonBody(req, 16 * 1024 * 1024));
        invalidateList();
        json(res, 200, result);
        return;
      }
      case 'POST /api/check':
        await handleCheck(req, res, await readJsonBody(req));
        return;
      case 'GET /api/check/items':
        json(res, 200, { items: checkItems({ full: true }) });
        return;
      case 'GET /api/workbench':
        json(res, 200, await readWorkbenchStatus(REPO_ROOT));
        return;
      case 'GET /api/ci':
        json(res, 200, await actionsStatus(REPO_ROOT, { force: searchParams.get('refresh') === '1' }));
        return;
      case 'POST /api/content/delete':
        json(res, 200, await handleDelete(await readJsonBody(req)));
        return;
      case 'GET /api/git/diff': {
        const rel = searchParams.get('path');
        const st = await gitlib.status(REPO_ROOT);
        const entry = st.entries.find((e) => e.path === rel);
        const result = entry?.untracked
          ? await gitlib.untrackedDiff(REPO_ROOT, rel)
          : await gitlib.diff(REPO_ROOT, rel, { staged: searchParams.get('staged') === '1' });
        json(res, 200, result);
        return;
      }
      case 'GET /api/publish':
        json(res, 200, { job: publishing.current() });
        return;
      case 'GET /api/backup/list':
        json(res, 200, { backupDir: BACKUP_DIR, snapshots: await listSnapshots(BACKUP_DIR) });
        return;
      case 'POST /api/backup/create': {
        const snapshot = await createSnapshot(REPO_ROOT, { storeDir: BACKUP_DIR });
        json(res, 200, snapshot);
        return;
      }
      case 'POST /api/backup/verify': {
        const snapshot = await backupSnapshot((await readJsonBody(req)).id);
        json(res, 200, await verifySnapshot(snapshot.directory));
        return;
      }
      case 'POST /api/backup/restore-preview':
        json(res, 200, await backupRestorePreview((await readJsonBody(req)).id));
        return;
      case 'POST /api/publish/preview':
        json(res, 200, await publishing.review((await readJsonBody(req)).paths));
        return;
      case 'POST /api/publish': {
        const body = await readJsonBody(req);
        json(res, 202, { job: publishing.start(body.token, body.message) });
        return;
      }
      case 'POST /api/publish/retry':
        json(res, 202, { job: publishing.retry((await readJsonBody(req)).id) });
        return;
      case 'GET /api/wiki/status':
        json(res, 200, await handleWikiStatus());
        return;
      case 'POST /api/wiki/publish':
        // 注意与上面的 POST /api/publish 区分：那是 git 推送，这里是从知识库生成卡片
        json(res, 200, await handleWikiPublish());
        return;
      case 'GET /api/cards/list':
        json(res, 200, await handleCardsJson(['list', '--json']));
        return;
      case 'GET /api/cards/show': {
        const id = searchParams.get('id') ?? '';
        if (!id) {
          fail(res, 400, '缺少 id 参数');
          return;
        }
        json(res, 200, await handleCardsJson(['show', id, '--json']));
        return;
      }
      case 'POST /api/cards/save':
        json(res, 200, await handleCardsWrite('save', await readJsonBody(req, 4 * 1024 * 1024)));
        return;
      case 'POST /api/cards/create':
        json(res, 200, await handleCardsWrite('create', await readJsonBody(req)));
        return;
      case 'POST /api/cards/delete': {
        const body = await readJsonBody(req);
        const id = String(body?.id ?? '');
        if (!id) {
          fail(res, 400, '缺少 id');
          return;
        }
        let result;
        try {
          result = await runCards(['delete', id], { timeoutMs: 60000 });
        } finally {
          invalidateList();
        }
        let payload = {};
        try {
          payload = JSON.parse(result.stdout || '{}');
        } catch {
          payload = {};
        }
        json(res, 200, {
          ok: result.code === 0, code: result.code, ...payload,
          regen: await regenCards(payload.regen), stdout: result.stdout, stderr: result.stderr,
        });
        return;
      }
      case 'GET /api/deck/list':
        json(res, 200, await handleDeckJson(['list', '--json'], { timeoutMs: 180000 }));
        return;
      case 'GET /api/deck/face': {
        const image = searchParams.get('image') ?? '';
        if (!image) {
          fail(res, 400, '缺少 image 参数');
          return;
        }
        await serveDeckFace(res, image);
        return;
      }
      case 'POST /api/deck/plan':
        json(res, 200, await handleDeckWrite(true, await readJsonBody(req)));
        return;
      case 'POST /api/deck/apply':
        json(res, 200, await handleDeckWrite(false, await readJsonBody(req)));
        return;
      case 'POST /api/deck/rank':
        json(res, 200, await handleDeckRank(await readJsonBody(req)));
        return;
      case 'POST /api/deck/regenerate':
        json(res, 200, await handleDeckRegenerate());
        return;
      case 'GET /api/preview/url':
        json(res, 200, await handlePreviewUrl(searchParams));
        return;
      case 'GET /api/preview/status':
        json(res, 200, preview.status());
        return;
      case 'POST /api/preview/start':
        json(res, 200, await preview.start(args.previewPort));
        return;
      case 'POST /api/preview/stop':
        json(res, 200, await preview.stop());
        return;
      case 'GET /api/art/overview':
        json(res, 200, await artOverview(REPO_ROOT, { basePath: BASE_PATH }));
        return;
      case 'GET /api/art/file': {
        const rel = searchParams.get('path') ?? '';
        if (!rel) {
          fail(res, 400, '缺少 path 参数');
          return;
        }
        await serveArtFile(res, rel);
        return;
      }
      case 'POST /api/art/verify':
        json(res, 200, await verifyArtAsset(REPO_ROOT, await readJsonBody(req)));
        return;
      case 'GET /api/art/workbench': {
        const pst = preview.status();
        json(res, 200, await artWorkbench(REPO_ROOT, STATE_DIR, {
          previewInfo: { enabled: args.preview, running: Boolean(pst.running), ready: Boolean(pst.ready), port: pst.port ?? null },
        }));
        return;
      }
      case 'POST /api/art/import':
        json(res, 200, await importArtCandidate(REPO_ROOT, STATE_DIR, await readJsonBody(req, 32 * 1024 * 1024)));
        return;
      case 'POST /api/art/stage': {
        const body = await readJsonBody(req);
        const meta = await ensureStaged(REPO_ROOT, STATE_DIR, String(body?.id ?? ''));
        json(res, 200, { ok: true, id: body.id, family: meta.family, warnings: meta.warnings ?? [], sizes: meta.outputs.map((o) => o.size) });
        return;
      }
      case 'POST /api/art/draft':
        json(res, 200, await saveArtDraft(REPO_ROOT, STATE_DIR, await readJsonBody(req)));
        return;
      case 'POST /api/art/draft/reset':
        json(res, 200, await resetArtDraft(REPO_ROOT, STATE_DIR));
        return;
      case 'POST /api/art/preview': {
        const body = await readJsonBody(req);
        const origin = `http://${req.headers.host || `127.0.0.1:${args.port}`}`;
        const result = await previewArtDraft(REPO_ROOT, STATE_DIR, body, { origin });
        json(res, 200, result);
        return;
      }
      case 'POST /api/art/apply': {
        const body = await readJsonBody(req);
        const result = await applyArtDraft(REPO_ROOT, STATE_DIR, body);
        const previewRefresh = result.changed
          ? await refreshPreviewAfterTheme()
          : { attempted: false, ok: false, skipped: true, reason: '没有改动，无需刷新预览', preview: preview.status(), url: null };
        json(res, 200, { ...result, previewRefresh, preview: preview.status(), previewEnabled: args.preview });
        return;
      }
      case 'POST /api/art/restore': {
        const body = await readJsonBody(req);
        const result = await restoreArtBackup(REPO_ROOT, STATE_DIR, body);
        const previewRefresh = result.changed
          ? await refreshPreviewAfterTheme()
          : { attempted: false, ok: false, skipped: true, reason: '没有改动，无需刷新预览', preview: preview.status(), url: null };
        json(res, 200, { ...result, previewRefresh, preview: preview.status(), previewEnabled: args.preview });
        return;
      }
      case 'POST /api/art/candidate/remove': {
        const body = await readJsonBody(req);
        json(res, 200, await removeArtCandidate(REPO_ROOT, STATE_DIR, body?.id));
        return;
      }
      case 'GET /api/theme/overview':
        json(res, 200, await themeOverview(REPO_ROOT, {
          stateDir: STATE_DIR,
          basePath: BASE_PATH,
          previewEnabled: args.preview,
          previewStatus: preview.status(),
        }));
        return;
      case 'POST /api/theme/save':
      case 'POST /api/theme/restore': {
        try {
          const body = await readJsonBody(req);
          const result = route === 'POST /api/theme/save'
            ? await saveTheme(REPO_ROOT, body, { stateDir: STATE_DIR })
            : await restoreTheme(REPO_ROOT, body, { stateDir: STATE_DIR });
          const previewRefresh = result.changed
            ? await refreshPreviewAfterTheme()
            : { attempted: false, ok: false, skipped: true, reason: '没有改动，无需刷新预览', preview: preview.status(), url: null };
          json(res, 200, { ...result, previewRefresh, preview: preview.status(), previewEnabled: args.preview });
        } catch (err) {
          const status = err?.status ?? 500;
          if (status >= 500) console.error(`[admin] ${route} 失败：`, err);
          json(res, status, {
            error: err?.message ?? String(err),
            ...(err?.code ? { code: err.code } : {}),
            ...(err?.details ? { details: err.details } : {}),
            ...(err?.currentVersion ? { version: err.currentVersion } : {}),
            ...(err?.build ? { build: err.build } : {}),
            ...(err?.rolledBack !== undefined ? { rolledBack: Boolean(err.rolledBack) } : {}),
            ...(err?.backup ? { backup: err.backup } : {}),
          });
        }
        return;
      }
      case 'GET /api/ping':
        json(res, 200, { ok: true });
        return;
      default:
        fail(res, 404, `未知接口：${route}`);
    }
  } catch (err) {
    const status = err?.status ?? 500;
    if (status >= 500) console.error(`[admin] ${req.method} ${pathname} 失败：`, err);
    // 流式体检已经发出响应头时直接结束，保留已发送的结果。
    if (res.headersSent) {
      try {
        res.end();
      } catch {
        /* 连接已断 */
      }
      return;
    }
    json(res, status, {
      error: err?.message ?? String(err),
      ...(err?.code ? { code: err.code } : {}),
      ...(err?.details ? { details: err.details } : {}),
      ...(err?.currentVersion ? { version: err.currentVersion } : {}),
      ...(err?.build ? { build: err.build } : {}),
      ...(err?.rolledBack !== undefined ? { rolledBack: Boolean(err.rolledBack) } : {}),
    });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✗ 端口 ${args.port} 已被占用。多半是上一次的管理页还在跑：`);
    console.error(`  查占用：netstat -ano | findstr :${args.port}`);
    console.error(`  或换端口：bash tools/admin/start.sh --port ${args.port + 1}`);
  } else {
    console.error(`✗ 服务启动失败：${err.message}`);
  }
  process.exit(1);
});

if (args.check) process.exit(await checkStartup());

const syncNotes=notebook(REPO_ROOT);
let instanceLock = null;
try {
  instanceLock = await acquireInstanceLock({ stateDir: STATE_DIR, repoRoot: REPO_ROOT, port: args.port, pid: process.pid });
  console.log(`▸ 管理实例锁：${STATE_DIR}`);
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exit(1);
}
publishing = publishService(REPO_ROOT, () => {
  invalidateList();
  invalidateActionsCache();
}, { stateDir: STATE_DIR });
await publishing.ready;
server.listen(args.port, args.host, async () => {
  const shown = args.host === '0.0.0.0' ? '127.0.0.1' : args.host;
  console.log(`▸ 管理页：http://${shown}:${args.port}/`);
  console.log(`  仓库根：${REPO_ROOT}`);
  console.log(`  站点子路径：${BASE_PATH}`);
  // 代理探测挂后台（不 await）：它只服务发布页那块 CI 状态，而同步探一次要 8 秒
  // —— 那 8 秒以前是挡在「双击启动到浏览器打开」之间的（见 lib/ci.mjs 的说明）。
  // 旧版笔记自动同步会直接改写 data/notebook.json 与 data/concepts.json；知识库现在只有
  // 「知识确认」一个写入口，所以默认不再在后台轮询。只有显式 ADMIN_LEGACY_KB=1 才恢复。
  if(args.host==='127.0.0.1' && LEGACY_KB){
    async function refreshNotes(){
      try{await syncNotes()}catch(e){if(e.code!=='ENOENT')console.error(e.message)}
      setTimeout(refreshNotes,4000).unref();
    }
    void refreshNotes();
  }
  warmProxyProbe();
  if (!bashInfo.ok) console.error(`✗ bash 不可用：${bashInfo.error}`);
  if (args.host === '0.0.0.0') {
    console.error('⚠ 已绑定 0.0.0.0：同网段的任何设备都能打开管理页，而它是可以执行命令的。用完请尽快关闭。');
  }
  if (args.preview) {
    console.log(`▸ 正在启动预览（hugo server -D）…`);
    try {
      const st = await preview.start(args.previewPort);
      if (st.ready) console.log(`  ✓ 预览就绪：http://127.0.0.1:${st.port}${BASE_PATH}`);
      else console.error(`  ✗ 预览未就绪：${st.error ?? '超时'}（管理页仍可用，只是没有内嵌预览）`);
    } catch (err) {
      console.error(`  ✗ 预览启动失败：${err.message}`);
    }
  }
});

async function shutdown() {
  console.log('\n▸ 正在关闭…');
  await preview.stop().catch(() => {});
  await instanceLock?.release().catch(() => {});
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('exit', () => {
  // 正常路径已在 shutdown 中异步释放；这里只能做同进程锁的同步兜底，崩溃时靠 PID/心跳恢复。
  if (instanceLock) {
    try {
      const current = fsSync.readFileSync(path.join(instanceLock.lockDir, 'owner.json'), 'utf8');
      if (JSON.parse(current).token === instanceLock.owner.token) fsSync.rmSync(instanceLock.lockDir, { recursive: true, force: true });
    } catch { /* 进程退出，不能 await */ }
  }
});
