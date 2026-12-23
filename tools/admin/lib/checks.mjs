// 「体检」面板的检查项表与输出解析。
//
// 唯一目标：把仓库里那批校验脚本原样跑一遍，把结果整理成「哪个文件、哪一行、什么问题」，
// 让人在界面里一眼看到、点一下就能跳到编辑器。**规则不在本文件里复刻**——只调用脚本、
// 解析它们的输出，所以脚本改了规则（新增检查、调整提示文案），这里自动跟上。
//
// 调用口径必须与 scripts/push-blog.sh 一致：顺序、阻断项、以及「哪些检查要先构建」
// （links / katex-pairing / size 读的是 public/，没跑构建就量的是陈旧产物）。
// 谁跟谁不一致，本地全绿而 CI 炸就是必然的。
import { run } from './exec.mjs';
import { resolveBash } from './exec.mjs';
import { resolvePython, runPythonScript } from './exec.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';

// needsBuild：必须在「站点构建」之后跑（依赖 public/）
// blocking：失败是否阻断发布（与 push-blog.sh 的阻断项一致，只影响界面上的措辞与颜色）
const ITEMS = [
  {
    id: 'consistency',
    label: '校验清单一致性',
    runtime: 'node',
    argv: ['scripts/check-consistency.mjs'],
    fast: true,
    blocking: true,
    hint: 'CI / push-blog / 本面板三处的校验清单、阻断口径、时区、front matter 键表是否已分叉',
  },
  {
    id: 'knowledge-prep',
    label: '个人知识库准备',
    runtime: 'node',
    argv: ['scripts/prepare-knowledge.mjs'],
    fast: true,
    blocking: true,
    hint: '从用户明确确认的笔记块编译个人知识词条，并在 .cache/ 生成至多每章每词条一处、不重复的阅读链接；没有确认内容时保持空库',
  },
  {
    id: 'sections',
    label: '分区结构',
    runtime: 'bash',
    argv: ['scripts/check-sections.sh'],
    fast: true,
    blocking: true,
    hint: '每个分区目录都要有 _index.md，缺了它列表页连同导航入口一起 404',
  },
  {
    id: 'admin-publish',
    label: '管理页发布回归测试',
    runtime: 'node',
        argv: ['--test', 'tools/admin/test/git.test.mjs', 'tools/admin/test/publish.test.mjs',
          'tools/admin/test/durability.test.mjs', 'tools/admin/test/server-http.test.mjs', 'tools/admin/test/workbench.test.mjs',
          'tools/admin/test/notes.test.mjs', 'tools/admin/test/concepts.test.mjs'],
    // 2026-12-19：真实 git + 临时仓库 + 实例锁的回归测试要十几秒，移出快检，放到全检。
    fast: false,
    blocking: true,
    deps: 'Node.js（node:test；临时 git 仓库与状态目录）',
    hint: '用临时仓库检查发布范围、暂存区保留、失败重试、文件版本并发与实例锁（较慢，已移出快检）',
  },
  {
    id: 'cards',
    label: '卡片页与数据一致性',
    runtime: 'node',
    // cs 是当前唯一用 gen-cards 生成卡片页的库；加了别的库要在这里补一项
    argv: ['scripts/gen-cards.mjs', 'cs', '--check'],
    fast: true,
    blocking: true,
    hint: '改了 data/cs-toolbox.json 却忘记重生成卡片页时，正文还是旧的，而构建不会报错',
  },
  {
    id: 'content-pipeline',
    label: '内容流水线回归测试',
    runtime: 'python',
    argv: ['tools/test_content_pipeline.py'],
    fast: false,
    blocking: true,
    deps: 'Python 3 + PyYAML',
    hint: '校验内容生成、front matter 变更与课程发布门禁的回归；与 CI 和 push-blog 共用测试，避免本地漏检',
  },
  {
    id: 'cardnames',
    label: '卡片数据（每张卡都要有名字）',
    runtime: 'node',
    argv: ['scripts/check-cards.mjs'],
    fast: true,
    blocking: true,
    hint: '每张卡都要有名字，外加 id/kind 非空、id 不重复 —— 无名卡在卡片墙上只是一个裸类别词（「引理 4.1」）',
  },
  {
    id: 'course-catalog',
    label: '课程资源清单',
    runtime: 'node',
    argv: ['scripts/check-course-catalog.mjs'],
    fast: true,
    blocking: true,
    hint: '从课程 YAML 校验课程、选项和资源，再比对 JSON 与 Markdown',
  },
  {
    id: 'deck',
    label: '首页卡片组清单',
    runtime: 'node',
    argv: ['scripts/check-deck.mjs'],
    fast: true,
    blocking: true,
    deps: 'Node.js；卡片组非空时另需 Python 3.11+ 与 Pillow（scripts/check-deck.mjs 现行为）。空清单（[]）应为未启用 / 零依赖；管理端已先跳过，脚本本体待 root 更新',
    emptyAware: true,
    hint: 'data/home-cards.yaml 是首页那副牌的单一事实源：style 拼错会静默退回全息 foil、crop 拼错会静默改成硬裁、产物路径写错会跳过整张牌 —— 全是构建全绿的那种坏。当前清单为空（[]）时本项显示「未启用」并跳过，不探测 Pillow',
  },
  {
    id: 'i18n',
    label: '模板 i18n 键',
    runtime: 'node',
    argv: ['scripts/check-i18n.mjs'],
    fast: true,
    blocking: true,
    hint: 'layouts 里 i18n "键" 引用的字面量键必须在 zh.toml（或主题译文）里存在且非空 —— Hugo 对缺失键不报错，页面静默渲染成空串，构建全绿',
  },
  {
    id: 'wiki',
    label: '知识库同步',
    runtime: 'python',
    // 只比对不写盘：与「发布」页签的按钮同一口径，写盘由那个按钮负责
    argv: ['tools/wiki-publish/publish.py', '--check'],
    fast: true,
    // **有意只警告、也刻意不进 action.yml 与 push-blog.sh。**
    // 知识库在博客仓库外，CI 的机器上不存在，
    // 这个检查在那边必然报「知识库不存在」。所以它只能是本地检查，而且它拦的也不是
    // 「博客有问题」，只是「有卡片还没发布」，不该阻断发布。
    // 副作用：check-consistency.mjs 的解析规则只认 `bash|node scripts/...`，看不到这一项
    // （它有 EXPECTED_MIN 下限断言保证不会静默通过，所以这里被跳过是安全且已知的）。
    blocking: false,
    deps: 'Python 3.11+ / PyYAML（知识库在仓库外，仅本机可跑）',
    hint: '知识库里「已验证」的卡片有没有还没发布到数学库 / CS 库；顺带校验 _meta/分类.yaml 与 data/*-branches.yaml 三处分类表一致。仅本地可跑（CI 上没有知识库）',
  },
  {
    id: 'escapes',
    label: '公式转义',
    runtime: 'node',
    // 不带 --fix：体检面板只报告，写盘由管理页的保存/新建与 push-blog.sh 负责
    argv: ['scripts/fix-math-escapes.mjs'],
    fast: true,
    blocking: true,
    hint: '数学区里的 `\\*`、`§`、圈号 ①②③ —— 会让 KaTeX 报错、整站构建中止',
  },
  {
    id: 'frontmatter',
    label: 'Front matter',
    runtime: 'bash',
    argv: ['scripts/check-frontmatter.sh'],
    fast: true,
    blocking: true,
    hint: '必填键、键名拼写、在 section 页误写 tags 之类的「构建能过但页面是坏的」',
  },
  {
    id: 'math',
    label: '公式内容预检',
    runtime: 'node',
    argv: ['scripts/check-math-syntax.mjs'],
    fast: true,
    blocking: true,
    hint: '数学区里嵌 $、双重转义 —— 会让 KaTeX 直接中止整站构建',
  },
  {
    id: 'tags',
    label: '标签词表',
    runtime: 'bash',
    argv: ['scripts/check-tags.sh'],
    fast: true,
    blocking: false,
    hint: '词表外的标签与大小写漂移；只提醒，不阻断',
  },
  {
    id: 'schema',
    label: '编辑器字段表',
    runtime: 'node',
    argv: ['scripts/check-editor-schema.mjs'],
    fast: true,
    blocking: false,
    hint: 'archetypes 加了字段而管理页没跟上（CLI 与界面会建出不同的内容）',
  },
  {
    id: 'katex',
    label: '公式真检',
    runtime: 'node',
    argv: ['scripts/check-math-katex.mjs'],
    fast: false,
    blocking: true,
    deps: 'Node.js + Hugo extended（内嵌 KaTeX）',
    hint: '把每个数学区逐条交给 Hugo 内嵌的 KaTeX 试渲染，覆盖全部语法错误',
  },
  {
    id: 'build',
    label: '站点构建',
    runtime: 'hugo',
    argv: ['--minify', '--gc', '--cleanDestinationDir'],
    fast: false,
    blocking: true,
    hint: 'hugo --minify --gc --cleanDestinationDir，失败会中止发布',
  },
  {
    id: 'pairing',
    label: 'KaTeX 配对',
    runtime: 'bash',
    argv: ['scripts/check-katex-pairing.sh'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '公式样式版本与构建产物是否配对',
  },
  {
    id: 'links',
    label: '站内链接',
    runtime: 'node',
    argv: ['scripts/check-links.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '扫 public/ 里的 href，查站内目标与锚点是否存在',
  },
  {
    id: 'search',
    label: '搜索索引与相关性',
    runtime: 'node',
    argv: ['scripts/check-search.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '核对课程名、课程号、资料名、读本正文和空查询结果',
  },
  {
    id: 'content-dates',
    label: '内容日期与首页最近更新',
    runtime: 'node',
    argv: ['scripts/check-content-dates.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '内容适配器生成的课程页必须有有效日期，首页最近更新必须列出最新内容',
  },
  {
    id: 'textbooks',
    label: '课程读本清单与发布门禁',
    runtime: 'node',
    argv: ['scripts/check-textbooks.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: 'manifest 来源/章节/许可与公开教材一致，无禁用补充标签或无来源习题；公开页面与两种搜索索引一致，教材公式已过 KaTeX',
  },
  {
    id: 'knowledge',
    label: '个人知识库与读本引用',
    runtime: 'node',
    argv: ['scripts/check-knowledge.mjs'],
    needsBuild: true,
    fast: false,
    blocking: true,
    hint: '个人知识库只来自已确认笔记：核对词条/笔记页、稳定锚点、生成链接位置、至多一次/章以及移除后的安全降级',
  },
  {
    id: 'css-split',
    label: 'CSS 拆包',
    runtime: 'node',
    argv: ['scripts/check-css-split.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '带卡片类的页面是否都接上了卡片表、其余页面有没有白吃',
  },
  {
    id: 'reader-outline',
    label: '读本两级折叠目录',
    runtime: 'node',
    argv: ['scripts/check-reader-outline.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '17 个已发布读本页的课标题必须是详情按钮、当前课默认展开、子目录来自真实内容且不泄漏未发布章',
  },
  {
    id: 'reader-chrome',
    label: '读本居中与快捷控件',
    runtime: 'node',
    argv: ['scripts/check-reader-chrome.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '收起目录后正文对称居中（无 64px 单侧留白）；每个渲染页一个快捷控件、两个原生命名按钮、指纹脚本与样式齐全，页脚旧入口在 JS 下隐藏',
  },
  {
    id: 'motion',
    label: '公开站切页过渡合同',
    runtime: 'node',
    argv: ['scripts/check-motion.mjs', '--site', 'public'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '不压缩外链 @view-transition、稳定外壳、读本轻过渡、reduced-motion 与主题 eclipse 不叠加',
  },
  {
    id: 'prose',
    label: '正文与属性',
    runtime: 'node',
    argv: ['scripts/check-prose.mjs'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '正文/meta 里有没有字面 **（goldmark emphasis 失配）、data-* 属性有没有被截断',
  },
  {
    id: 'size',
    label: '体积预算',
    runtime: 'bash',
    argv: ['scripts/report-size.sh'],
    fast: false,
    blocking: true,
    needsBuild: true,
    hint: '单页体积上限；超标时打全表（含最重页面 Top 10）',
  },
];

const DEFAULT_DEPS = {
  node: 'Node.js（仅内置模块）',
  bash: 'Git Bash',
  python: 'Python 3.11+ / PyYAML',
  hugo: 'Hugo extended',
};

export function depsOfItem(item) {
  return item?.deps || DEFAULT_DEPS[item?.runtime] || '';
}

export function formatDuration(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n < 1000) return `${Math.round(n)}ms`;
  const sec = n / 1000;
  if (sec < 60) return `${sec.toFixed(1)}s`;
  const min = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return `${min}m ${String(rem === 60 ? 0 : rem).padStart(2, '0')}s`;
}

// 结果状态：disabled 表示主动跳过（空清单 / 未启用），不记作失败也不记作通过。
export function resultStatus(result) {
  if (!result) return 'idle';
  if (result.status === 'running') return 'running';
  if (result.status === 'disabled' || result.skipped) return 'disabled';
  if (result.ok === false) return 'fail';
  const issues = Array.isArray(result.issues) ? result.issues : [];
  return issues.some((i) => i?.level === 'warn') ? 'warn' : 'ok';
}

export function isJumpablePath(target) {
  return /^content\//.test(String(target ?? '').replace(/\\/g, '/'));
}

// 把解析出的一条问题整理成界面可用的定位信息：只有 content/ 才能进编辑器；
// 布局 / i18n / 资源 / 脚本路径给出可复制的 path:line。
export function targetOfIssue(issue) {
  const raw = String(issue?.path ?? '').replace(/\\/g, '/');
  if (!raw) return { path: null, line: null, jumpable: false, kind: 'none', label: '' };
  const n = Number(issue?.line);
  const line = Number.isFinite(n) && n > 0 ? n : null;
  const jumpable = isJumpablePath(raw);
  return { path: raw, line, jumpable, kind: jumpable ? 'content' : 'source', label: line ? `${raw}:${line}` : raw };
}

// 体检面板能跑的检查项。full=true 才带上慢项（真检 / 构建 / 依赖产物的三项）。
export function checkItems({ full = false, only = null } = {}) {
  let list = full ? ITEMS : ITEMS.filter((i) => i.fast);
  if (Array.isArray(only) && only.length) list = ITEMS.filter((i) => only.includes(i.id));
  return list.map((i) => ({
    id: i.id,
    label: i.label,
    blocking: i.blocking,
    needsBuild: Boolean(i.needsBuild),
    fast: Boolean(i.fast),
    hint: i.hint,
    deps: depsOfItem(i),
    runtime: i.runtime,
    emptyAware: Boolean(i.emptyAware),
  }));
}

// 输出行 → 结构。不依赖脚本内部格式，只做两件事：
//   ① 行首的 ✗ / ⚠ / ! 决定严重级别（脚本的约定，见各脚本的 fail()/warn()）
//   ② 行内出现的 content/... 路径与紧随的 :行:列 决定「这条问题属于哪个文件、哪一行」
// 解析不出路径的行归到「整体」，仍然原样显示——宁可显示得啰嗦，也不能把提示吞掉。
// 体检输出里的路径不止 content/：i18n 缺键指向 layouts/ 与 i18n/zh.toml，CSS 拆包指向 assets/，
// 卡片 / 脚本问题指向 tools/ 与 *.py。行号只认紧跟路径的 `:行[:列]`，避免抓到句子里别的数字。
const PATH_RE = /((?:content|archetypes|data|scripts|layouts|i18n|assets|static|tools|themes)\/[^\s"'`：:，,、()（）\[\]<>]+?\.(?:md|markdown|ya?ml|toml|json|sh|mjs|cjs|js|py|css|html|xml|txt|svg|webp|png|jpe?g|ico|woff2?|ts))/;
const LINE_AFTER_RE = /^:(\d+)(?::(\d+))?/;

function findTarget(norm) {
  const re = new RegExp(PATH_RE.source, 'g');
  let first = null;
  let m;
  while ((m = re.exec(norm))) {
    const target = m[1];
    const rest = norm.slice(m.index + target.length);
    const lm = LINE_AFTER_RE.exec(rest);
    const candidate = { path: target, line: lm ? Number(lm[1]) : null };
    if (!first) first = candidate;
    if (lm) return candidate; // 优先带行号的引用点（如「在 i18n/zh.toml…引用点 layouts/a.html:12」）
  }
  return first ?? { path: null, line: null };
}

export function parseOutput(text) {
  const issues = [];
  for (const rawLine of String(text ?? '').split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (line.trim() === '') continue;
    const trimmed = line.replace(/^\s+/, '');
    let level = 'info';
    if (/^✗/.test(trimmed)) level = 'error';
    else if (/^(⚠|!)/.test(trimmed)) level = 'warn';

    const norm = line.replace(/\\/g, '/');
    const target = findTarget(norm);
    issues.push({ level, path: target.path, line: target.line, text: trimmed });
  }
  return issues;
}

// 脚本收尾那行「✓ … / ✗ …」是结论，用它做摘要；没匹配到就退回整段的第一行非空内容。
function summarize(exitCode, issues, stdout) {
  const tail = [...issues].reverse().find((i) => /^[✓·]/.test(i.text) || /^✗/.test(i.text));
  if (tail) return tail.text;
  const first = issues[0]?.text ?? '';
  return first || (exitCode === 0 ? '通过' : `退出码 ${exitCode}`);
}

// 服务端流式体检按 id 逐项跑；id 不合法直接报错，别静默跳过（跳过等于谎报通过）。
export async function runCheckById(repoRoot, id, opts) {
  const item = ITEMS.find((i) => i.id === id);
  if (!item) throw Object.assign(new Error(`未知的检查项：${id}`), { status: 400 });
  return runCheckItem(repoRoot, item, opts);
}

// 卡片组清单的显式空数组 `[]` 是「主动清空 / 未启用」。这是 scripts/check-deck.mjs 的约定；
// 空文件或解析失败仍交给脚本报真实错误。管理端在脚本更新前先按空清单跳过，避免强迫 Pillow。
export function deckManifestStateOfText(text) {
  const meaningful = String(text ?? '').replace(/^\s*#.*$/gm, '').trim();
  if (meaningful === '[]') return { state: 'empty', cards: 0 };
  const cards = meaningful === '' ? 0 : meaningful.split(/\r?\n/).filter((line) => /^-\s+\S/.test(line)).length;
  return { state: cards ? 'present' : 'unknown', cards };
}

export async function readDeckManifestState(repoRoot) {
  try {
    const raw = await fs.readFile(path.join(repoRoot, 'data', 'home-cards.yaml'), 'utf8');
    return deckManifestStateOfText(raw);
  } catch (err) {
    if (err?.code === 'ENOENT') return { state: 'missing', cards: 0 };
    throw err;
  }
}

// 跑一个检查项。超时、找不到可执行文件都不抛异常：体检面板要能显示「这项没跑起来」，
// 而不是整个面板挂掉。
export async function runCheckItem(repoRoot, item, { timeoutMs = 600000 } = {}) {
  const started = Date.now();
  // 空卡片组清单：未启用（零依赖），不探测 Python / Pillow，也不把空清单报成失败。
  // scripts/check-deck.mjs 属于 root 范围，待其本体支持 [] 后这里只是提前给出一致结果。
  if (item.id === 'deck') {
    try {
      const manifest = await readDeckManifestState(repoRoot);
      if (manifest.state === 'empty') {
        return {
          id: item.id,
          label: item.label,
          ok: true,
          status: 'disabled',
          skipped: true,
          skipReason: 'empty-deck',
          ms: 0,
          exitCode: 0,
          stdout: '',
          stderr: '',
          issues: [{
            level: 'info',
            path: 'data/home-cards.yaml',
            line: null,
            text: '· 卡片组清单为空（[]）：本项未启用（零依赖），不调用 Python / Pillow；scripts/check-deck.mjs 待 root 更新为识别空清单',
          }],
          summary: '未启用：卡片组清单为空（[]，零依赖；跳过 Python / Pillow）',
          blocking: item.blocking,
        };
      }
    } catch {
      /* 读不到清单就让脚本照常跑，报它自己的真实错误 */
    }
  }
  let cmd = item.runtime;
  let args = item.argv;
  if (item.runtime === 'python') {
    // Python 不是本仓库的默认运行时（管理页是零依赖 Node），所以走 resolvePython：
    // 它顺便确认 PyYAML 在，缺的时候给一句人话，而不是把 traceback 甩到界面上。
    try {
      cmd = await resolvePython();
    } catch (err) {
      return {
        id: item.id,
        label: item.label,
        ok: false,
        error: err.message,
        ms: 0,
        exitCode: null,
        stdout: '',
        stderr: '',
        issues: [{ level: 'error', path: null, line: null, text: `✗ ${err.message}` }],
        summary: 'Python 不可用，这项没跑',
        blocking: item.blocking,
      };
    }
  }
  if (item.runtime === 'bash') {
    try {
      cmd = await resolveBash();
    } catch (err) {
      return {
        id: item.id,
        label: item.label,
        ok: false,
        error: err.message,
        ms: 0,
        exitCode: null,
        stdout: '',
        stderr: '',
        issues: [{ level: 'error', path: null, line: null, text: `✗ ${err.message}` }],
        summary: 'bash 不可用，这项没跑',
        blocking: item.blocking,
      };
    }
    args = item.argv;
  }
  let result;
  try {
    result = item.runtime === 'python'
      ? await runPythonScript(repoRoot, args[0], args.slice(1), { timeoutMs })
      : await run(cmd, args, { cwd: repoRoot, timeoutMs });
  } catch (err) {
    return {
      id: item.id,
      label: item.label,
      ok: false,
      error: err.message,
      ms: Date.now() - started,
      exitCode: null,
      stdout: '',
      stderr: '',
      issues: [{ level: 'error', path: null, line: null, text: `✗ ${err.message}` }],
      summary: err.message,
      blocking: item.blocking,
    };
  }
  const combined = [result.stdout, result.stderr].filter(Boolean).join('\n');
  const issues = parseOutput(combined);
  // hugo 构建成功时只吐一行统计，没有 ✓；所以判定以退出码为准，输出只用来显示。
  const ok = result.code === 0 && !result.timedOut;
  return {
    id: item.id,
    label: item.label,
    ok,
    ms: Date.now() - started,
    exitCode: result.code,
    timedOut: result.timedOut,
    stdout: result.stdout,
    stderr: result.stderr,
    issues,
    // 只提醒不阻断的项失败时，措辞要区分，免得看着像「不能发布」
    summary: summarize(result.code, issues, result.stdout),
    blocking: item.blocking,
  };
}
