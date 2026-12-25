// ITERLIGHT 2.4 — new-site look: iterlight-look helpers + theme.mjs il* wiring.
import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import {
  artWorkbench, ensureStaged, importArtCandidate, previewArtDraft, applyArtDraft, restoreArtBackup,
  removeArtCandidate, resolvePreviewFile, saveArtDraft, listCandidates,
} from '../lib/artworkbench.mjs';
import {
  ART_SLOTS, PALETTES, CONTRASTS, defaultIterlight, normalizeIterlight, readArtFamilies, validateIterlight,
} from '../lib/iterlight-look.mjs';
import {
  loadThemeContext, parseAppearanceToml, renderAppearanceEdits, saveTheme, sha256Hex, themeOverview, validateThemeSettings,
} from '../lib/theme.mjs';
import { run } from '../lib/exec.mjs';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---------------- iterlight-look unit tests ----------------

test('iterlight-look: 真实图族（560/840/1536 齐全）与合法值范围', async () => {
  const families = await readArtFamilies(repoRoot);
  const ids = families.map((f) => f.family);
  for (const id of ['mio-day-r3', 'celeste-night-r3', 'double-lens-study', 'mio-day-r2']) assert.ok(ids.includes(id), `缺少完整图族 ${id}`);
  for (const f of families) {
    assert.match(f.family, /^[a-z0-9][a-z0-9-]*$/);
    assert.ok(f.width >= 560 && f.height >= 300, `${f.family} 尺寸应可读`);
    assert.match(f.previewUrl, /^\/api\/art\/file\?path=/);
    assert.equal(f.files['1536'], `static/iterlight/art/${f.family}-1536.webp`);
  }
  // 只有 1122/560/840 的旧图 (mio-day) 和 820/1640 的 Phase Plate 不是完整三档图族。
  assert.equal(ids.includes('mio-day'), false);
  assert.equal(ids.includes('field-phase-day'), false);
  assert.equal(PALETTES.length, 3);
  assert.equal(CONTRASTS.length, 2);
  assert.equal(ART_SLOTS.length, 5);

  const ok = validateIterlight({ ilPalette: 'vermilion', ilContrast: 'high', ...Object.fromEntries(ART_SLOTS.map((s) => [s.key, 'mio-day-r3'])) }, { families: ids });
  assert.equal(ok.ok, true);
  assert.equal(ok.settings.ilPalette, 'vermilion');
  const badPalette = validateIterlight({ ...defaultIterlight(), ilPalette: 'neon' }, { families: ids });
  assert.equal(badPalette.ok, false);
  assert.ok(badPalette.errors.some((e) => /ilPalette/.test(e)));
  const badFamily = validateIterlight({ ...defaultIterlight(), ilHomeDay: 'nope' }, { families: ids });
  assert.equal(badFamily.ok, false);
  assert.ok(badFamily.errors.some((e) => /ilHomeDay/.test(e)));
  const unknown = validateIterlight({ ...defaultIterlight(), css: 'body{}' }, { families: ids });
  assert.equal(unknown.ok, false);
  assert.ok(unknown.errors.some((e) => /白名单/.test(e)));

  assert.deepEqual(normalizeIterlight({ ilPalette: 'vermilion', ilContrast: 'wat', ilHomeDay: 'missing', ilHomeNight: 'celeste-night-r3' }, { families: ids }), {
    ...defaultIterlight(), ilPalette: 'vermilion', ilHomeNight: 'celeste-night-r3',
  });
  assert.deepEqual(normalizeIterlight(null), defaultIterlight());
});

// ---------------- theme.mjs: parse / render / validate / save ----------------

const FIXTURE_TOML = [
  'baseURL = "http://example.invalid/"', 'title = "Look Fixture"', 'timeZone = "Asia/Shanghai"', '',
  '[params]', '  description = "fixture"', '',
  '# appearance block comment',
  '[params.appearance]',
  "  defaultPreset = 'snow-rose'",
  "  custom = 'keep-me'",
  '',
  '[[params.appearance.presets]]',
  "  id = 'snow-rose'", "  name = '雪城与绯月'", "  light = 'images/snow-castle.webp'", "  dark = 'images/rose-moon.webp'",
  "  position = '72% center'", '  maskLight = [0.93, 0.88, 0.96]', '  maskDark = [0.92, 0.88, 0.96]', '',
  '[params.tail]', "  untouched = 'yes'", '',
].join('\n');

const FIXTURE_LAYOUT = '<!doctype html><html><head><title>{{ site.Title }}</title></head><body>{{ site.Params.appearance.ilPalette | default "none" }}|{{ site.Params.appearance.ilHomeDay | default "none" }}</body></html>\n';

async function makeLookSite(t, { withFiles = true } = {}) {
  const temp = await mkdtemp(path.join(tmpdir(), 'iterlight-look-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'site');
  const state = path.join(temp, 'state');
  await mkdir(path.join(root, 'layouts'), { recursive: true });
  await mkdir(path.join(root, 'content'), { recursive: true });
  await mkdir(path.join(root, 'assets', 'images'), { recursive: true });
  await writeFile(path.join(root, 'hugo.toml'), FIXTURE_TOML);
  await writeFile(path.join(root, 'layouts', 'index.html'), FIXTURE_LAYOUT);
  await writeFile(path.join(root, 'content', '_index.md'), '---\ntitle: Home\n---\n');
  // theme.mjs 的预设白名单需要真实存在的壁纸资产。
  await cp(path.join(repoRoot, 'assets/images/snow-castle.webp'), path.join(root, 'assets/images/snow-castle.webp'));
  await cp(path.join(repoRoot, 'assets/images/rose-moon.webp'), path.join(root, 'assets/images/rose-moon.webp'));
  if (withFiles) {
    await cp(path.join(repoRoot, 'static/iterlight/art'), path.join(root, 'static/iterlight/art'), { recursive: true });
    await mkdir(path.join(root, 'data'), { recursive: true });
    await cp(path.join(repoRoot, 'data/art-assets.yaml'), path.join(root, 'data/art-assets.yaml'));
  }
  return { temp, root, state };
}

test('theme.mjs：il* 解析走独立 iterlight 字段；旧请求不触碰 il*；新请求行级写入并回读一致', async (t) => {
  const { root, state } = await makeLookSite(t);
  const ctx = await loadThemeContext(root);
  assert.equal(ctx.parsed.settings.iterlight, undefined, '旧 settings 形状保持兼容');
  assert.equal(ctx.parsed.iterlight.ilPalette, null);
  const families = (await readArtFamilies(root)).map((f) => f.family);

  // 旧式请求（只带 defaultPreset/presets）不会插入 il*
  const legacy = clone(ctx.parsed.settings);
  legacy.defaultPreset = 'snow-rose';
  const v0 = validateThemeSettings(legacy, { current: ctx.parsed, assetChoices: ['images/snow-castle.webp', 'images/rose-moon.webp'], families });
  assert.equal(v0.ok, true);
  assert.equal('iterlight' in v0.settings, false);
  const r0 = renderAppearanceEdits(ctx.raw, v0.settings);
  assert.equal(r0.raw, ctx.raw, '无变化时字节不变');

  // 新式请求：写入 il* 基础段，不碰 [[params.appearance.presets]] 与 [params.tail]
  const wanted = {
    ilPalette: 'vermilion', ilContrast: 'high',
    ilHomeDay: 'mio-day-r3', ilHomeNight: 'celeste-night-r3',
    ilAboutDay: 'mio-day-r2', ilAboutNight: 'celeste-night-r3', ilAboutStudy: 'double-lens-study',
  };
  const v1 = validateThemeSettings({ ...legacy, iterlight: wanted }, { current: ctx.parsed, assetChoices: ['images/snow-castle.webp', 'images/rose-moon.webp'], families });
  assert.equal(v1.ok, true, JSON.stringify(v1.errors));
  const r1 = renderAppearanceEdits(ctx.raw, v1.settings);
  assert.match(r1.raw, /ilPalette = 'vermilion'/);
  assert.match(r1.raw, /ilHomeDay = 'mio-day-r3'/);
  assert.match(r1.raw, /custom = 'keep-me'/);
  assert.match(r1.raw, /# appearance block comment/);
  const parsed1 = parseAppearanceToml(r1.raw);
  assert.equal(parsed1.iterlight.ilPalette, 'vermilion');
  assert.equal(parsed1.iterlight.ilAboutDay, 'mio-day-r2');
  assert.equal(parsed1.settings.presets[0].id, 'snow-rose');
  assert.ok(r1.raw.endsWith('[params.tail]\n  untouched = \'yes\'\n'), '后续 section 原样保留');
  assert.ok(r1.raw.indexOf("ilPalette = 'vermilion'") < r1.raw.indexOf('[[params.appearance.presets]]'), 'il* 只能写进基础段');

  // 非法图族被拒；未带 iterlight 的旧面板保存不会抹掉 il*
  const bad = validateThemeSettings({ ...legacy, iterlight: { ...wanted, ilHomeDay: 'missing-family' } }, { current: ctx.parsed, assetChoices: ['images/snow-castle.webp', 'images/rose-moon.webp'], families });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some((e) => /ilHomeDay/.test(e)));

  // 真实保存（Hugo 构建校验）：写前备份、新版本、页面读取到新值
  const ctx2 = await loadThemeContext(root);
  const saved = await saveTheme(root, { version: ctx2.version, settings: { ...clone(ctx2.parsed.settings), defaultPreset: 'snow-rose', iterlight: wanted } }, { stateDir: state });
  assert.equal(saved.changed, true);
  assert.equal(saved.build.ok, true);
  assert.equal(saved.settings.iterlight.ilPalette, 'vermilion');
  const after = parseAppearanceToml(await readFile(path.join(root, 'hugo.toml'), 'utf8'));
  assert.equal(after.iterlight.ilHomeDay, 'mio-day-r3');
  assert.equal(after.settings.defaultPreset, 'snow-rose');

  // 旧式保存（不带 iterlight）在已有 il* 的文件上保持 il* 原样
  const ctx3 = await loadThemeContext(root);
  const legacySave = clone(ctx3.parsed.settings);
  legacySave.presets[0].position = '60% center';
  const saved2 = await saveTheme(root, { version: ctx3.version, settings: legacySave }, { stateDir: state });
  assert.equal(saved2.build.ok, true);
  const after2 = parseAppearanceToml(await readFile(path.join(root, 'hugo.toml'), 'utf8'));
  assert.equal(after2.iterlight.ilPalette, 'vermilion');
  assert.equal(after2.iterlight.ilContrast, 'high');
  assert.equal(after2.settings.presets[0].position, '60% center');

  const overview = await themeOverview(root, { stateDir: state, previewEnabled: false, previewStatus: {} });
  assert.equal(overview.iterlight.current.ilPalette, 'vermilion');
  assert.ok(overview.iterlight.families.some((f) => f.family === 'mio-day-r3'));
  assert.ok(overview.roles.home.day.some((r) => r.file.endsWith('mio-day-r3-1536.webp')));
  // The fixture copies real static art; after an intentional Studio apply
  // there are more complete families (including local-*), but no family may
  // silently disappear during this save/read round-trip.
  assert.equal(overview.iterlight.families.length, families.length);
});

// ---------------- real repo overview smoke (no writes) ----------------

test('真实仓库：themeOverview 暴露新站外观当前值、3 套配色与 5 个槽位', async () => {
  const overview = await themeOverview(repoRoot, { stateDir: null, previewEnabled: false, previewStatus: {} });
  const parsedConfig = parseAppearanceToml(await readFile(path.join(repoRoot, 'hugo.toml'), 'utf8'));
  assert.equal(overview.iterlight.current.ilPalette, 'spectrum');
  assert.equal(overview.iterlight.current.ilHomeDay, parsedConfig.iterlight.ilHomeDay);
  assert.equal(overview.iterlight.slots.length, 5);
  assert.equal(overview.iterlight.palettes.length, 3);
  assert.equal(overview.iterlight.contrasts.length, 2);
  assert.ok(overview.iterlight.families.length >= 4);
  assert.ok(overview.scope.editable.includes('ilPalette'));
  assert.ok(overview.scope.editable.includes('ilAboutStudy'));
});

// ---------------- artworkbench integration (isolated repo copy) ----------------

async function pillowReady() {
  try {
    const r = await run('python', ['-c', 'import PIL; print(PIL.__version__)'], { timeoutMs: 10000 });
    return r.code === 0;
  } catch { return false; }
}
const hasPillow = await pillowReady();

async function copyRepo(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'iterlight-artwb-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const site = path.join(temp, 'site');
  const skip = new Set(['.git', 'public', 'resources', 'node_modules', 'work', '.cache', '.pytest_cache']);
  await cp(repoRoot, site, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(repoRoot, src).replaceAll('\\', '/');
      if (!rel) return true;
      return !rel.split('/').some((part) => skip.has(part));
    },
  });
  // 真实站点的 content adapters 会读 Git 信息；隔离副本也要有一个最小提交。
  const git = (args) => run('git', ['-C', site, ...args], { timeoutMs: 120000 });
  const init = await git(['init', '-q', '-b', 'main']);
  assert.equal(init.code, 0, init.stderr);
  await git(['config', 'user.email', 'fixture@example.invalid']);
  await git(['config', 'user.name', 'ITERLIGHT Fixture']);
  const add = await git(['add', '-A']);
  assert.equal(add.code, 0, add.stderr);
  const commit = await git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'fixture snapshot']);
  assert.equal(commit.code, 0, commit.stderr);
  return { temp, site, state: path.join(temp, 'state') };
}

test('artworkbench：导入→衍生→真实预览(不写仓库)→保存→幂等→回滚→移除（隔离副本，需 Pillow）', { skip: hasPillow ? false : 'Pillow 不可用：本机已实测，CI 无 Pillow 时跳过' }, async (t) => {
  const { site, state } = await copyRepo(t);
  const before = await readFile(path.join(site, 'hugo.toml'), 'utf8');
  const beforeManifest = await readFile(path.join(site, 'data/art-assets.yaml'), 'utf8');
  const wb0 = await artWorkbench(site, state);
  assert.equal(wb0.ok, true);
  assert.equal(wb0.saved.ilPalette, 'spectrum');
  assert.ok(wb0.families.length >= 4);

  const imgBuf = await readFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-1536.webp'));
  const imported = await importArtCandidate(site, state, { name: '测试候选 · 折页', dataBase64: imgBuf.toString('base64') });
  assert.equal(imported.ok, true);
  const id = imported.candidate.id;
  assert.match(id, /^[a-f0-9]{16}$/);
  assert.equal(imported.candidate.width, 1536);
  assert.equal(imported.candidate.height, 1024);
  assert.equal(imported.candidate.staged, false);
  await assert.rejects(() => importArtCandidate(site, state, { name: 'bad', dataBase64: Buffer.from('hello').toString('base64') }), (e) => e.status === 400);

  const staged = await ensureStaged(site, state, id);
  assert.deepEqual(staged.outputs.map((o) => o.size), [560, 840, 1536]);
  assert.equal(staged.outputs[0].width, 560);
  assert.equal(staged.outputs[2].width, 1536);
  const cand2 = await listCandidates(site, state);
  assert.equal(cand2.find((c) => c.id === id).staged, true);

  const draft = { ...wb0.saved, ilPalette: 'vermilion', ilContrast: 'high', ilHomeDay: `cand:${id}`, ilAboutStudy: `cand:${id}` };
  await saveArtDraft(site, state, { draft });
  const wb1 = await artWorkbench(site, state);
  assert.equal(wb1.dirty, true);
  assert.equal(wb1.draft.ilHomeDay, `cand:${id}`);

  // 预览：写入状态目录、不改仓库
  const preview = await previewArtDraft(site, state, { draft }, { origin: 'http://127.0.0.1:1427' });
  assert.equal(preview.ok, true);
  assert.match(preview.url, /^http:\/\/127\.0\.0\.1:1427\/art-preview\/[a-z0-9-]+\/my-blog\/$/);
  assert.ok(preview.checks.length >= 8 && preview.checks.every((c) => c.ok), JSON.stringify(preview.checks.filter((c) => !c.ok)));
  assert.deepEqual(preview.pages.map((p) => p.id), ['home', 'about', 'courses', 'search'], '预览必须只暴露构建里真实存在的页面入口');
  const htmlPath = new URL(preview.url).pathname;
  const file = await resolvePreviewFile(state, htmlPath);
  assert.ok(file && file.abs.endsWith('index.html'));
  const html = await readFile(file.abs, 'utf8');
  assert.match(html, /data-il-palette=["']?vermilion["']?[\s>]/);
  assert.ok(html.includes(`/iterlight/art/local-${id}-1536.webp`));
  const candImg = await resolvePreviewFile(state, new URL(preview.url).pathname + `iterlight/art/local-${id}-840.webp`);
  assert.ok(candImg && candImg.mime === 'image/webp');
  for (const rel of ['about/', 'courses/', 'search/']) {
    const pageFile = await resolvePreviewFile(state, new URL(preview.url).pathname + rel);
    assert.ok(pageFile && pageFile.abs.endsWith('index.html'), `切页预览 ${rel} 应真实存在于草稿构建`);
  }
  assert.equal(await readFile(path.join(site, 'hugo.toml'), 'utf8'), before, '预览不得改 hugo.toml');
  assert.equal(await readFile(path.join(site, 'data/art-assets.yaml'), 'utf8'), beforeManifest, '预览不得改清单');
  await assert.rejects(() => importArtCandidate(site, state, { name: 'x', dataBase64: 'data:image/png;base64,AAAA' }), (e) => e.status === 400);

  // 保存：版本冲突 / 非法参数 / 成功 / 幂等
  await assert.rejects(() => applyArtDraft(site, state, { version: '0'.repeat(64), draft }), (e) => e.status === 409 && e.code === 'ART_VERSION_CONFLICT');
  await assert.rejects(() => applyArtDraft(site, state, { version: wb1.version, draft: { ...draft, ilPalette: 'neon' } }), (e) => e.status === 400);
  const applied = await applyArtDraft(site, state, { version: wb1.version, draft });
  assert.equal(applied.ok, true);
  assert.equal(applied.changed, true);
  assert.equal(applied.build.ok, true);
  assert.equal(applied.files.length, 3);
  assert.equal(applied.settings.iterlight.ilHomeDay, `local-${id}`);
  const afterRaw = await readFile(path.join(site, 'hugo.toml'), 'utf8');
  assert.match(afterRaw, new RegExp(`ilHomeDay = 'local-${id}'`));
  assert.match(afterRaw, /ilPalette = 'vermilion'/);
  assert.match(await readFile(path.join(site, 'data/art-assets.yaml'), 'utf8'), new RegExp(`path: static/iterlight/art/local-${id}-560\\.webp`));
  for (const size of [560, 840, 1536]) await readFile(path.join(site, `static/iterlight/art/local-${id}-${size}.webp`));
  assert.equal(applied.version, sha256Hex(afterRaw));
  const wb2 = await artWorkbench(site, state);
  assert.equal(wb2.dirty, false);
  assert.equal(wb2.saved.ilHomeDay, `local-${id}`);
  assert.ok(wb2.families.some((f) => f.family === `local-${id}`));
  await assert.rejects(() => removeArtCandidate(site, state, id), (e) => e.status === 409, '已保存的候选不能直接移出');
  const noop = await applyArtDraft(site, state, { version: wb2.version, draft: wb2.saved });
  assert.equal(noop.changed, false);

  // 回滚：还原 hugo.toml / 清单 / 衍生文件
  const restored = await restoreArtBackup(site, state, { version: wb2.version, id: applied.backup.id });
  assert.equal(restored.ok, true);
  assert.equal(restored.version, wb0.version);
  assert.equal(await readFile(path.join(site, 'hugo.toml'), 'utf8'), before);
  assert.equal(await readFile(path.join(site, 'data/art-assets.yaml'), 'utf8'), beforeManifest);
  for (const size of [560, 840, 1536]) await assert.rejects(() => readFile(path.join(site, `static/iterlight/art/local-${id}-${size}.webp`)));
  const wb3 = await artWorkbench(site, state);
  assert.equal(wb3.saved.ilHomeDay, wb0.saved.ilHomeDay, '回滚应恢复本轮应用前的真实槽位');
  assert.ok(!wb3.families.some((f) => f.family === `local-${id}`));

  // 移除候选（撤销后不再被已保存配置引用）
  const removed = await removeArtCandidate(site, state, id);
  assert.equal(removed.ok, true);
  assert.equal((await listCandidates(site, state)).length, 0);
});
