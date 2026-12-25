import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import {
  isHexColor,
  listThemeBackups,
  loadThemeContext,
  parseAppearanceToml,
  parseTokensCss,
  renderAppearanceEdits,
  restoreTheme,
  runHugoValidation,
  saveTheme,
  sha256Hex,
  themeOverview,
  validateThemeSettings,
} from '../lib/theme.mjs';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const serverFile = fileURLToPath(new URL('../server.mjs', import.meta.url));
const headers = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' };

async function freePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

const SITE_LINES = [
  'baseURL = "http://example.invalid/"',
  'title = "Theme Fixture"',
  'timeZone = "Asia/Shanghai"',
  '',
  '# leading params comment',
  '[params]',
  '  description = "fixture"',
  '',
  '# appearance block comment',
  '[params.appearance]',
  "  defaultPreset = 'snow-rose'",
  "  custom = 'keep-me'",
  '',
  '[[params.appearance.presets]]',
  "  id = 'snow-rose'",
  "  name = '雪城与绯月'",
  "  light = 'images/snow-castle.webp'",
  "  dark = 'images/rose-moon.webp'",
  "  position = '72% center'",
  '  maskLight = [0.93, 0.88, 0.96]',
  '  maskDark = [0.92, 0.88, 0.96]',
  "  extra = 'keep-preset'",
  '',
  '[[params.appearance.presets]]',
  "  id = 'night-rose'",
  "  name = '夜之绯月'",
  "  light = 'images/rose-moon.webp'",
  "  dark = 'images/snow-castle.webp'",
  "  position = 'center center'",
  '  maskLight = [0.50, 0.60, 0.70]',
  '  maskDark = [0.40, 0.50, 0.60]',
  '',
  '# catalog must stay untouched',
  '[params.catalog]',
  "  shortcuts = ['alpha', 'beta']",
  '',
  '[params.tail]',
  "  untouched = 'yes'",
  '',
];
const SITE_TOML = SITE_LINES.join('\n');

const LAYOUT = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>{{ site.Title }}</title></head>
<body data-default="{{ site.Params.appearance.defaultPreset }}">
{{ range site.Params.appearance.presets }}<p class="preset" data-id="{{ .id }}">{{ .name }}|{{ .light }}|{{ .dark }}|{{ .position }}|{{ index .maskLight 0 }}|{{ index .maskLight 1 }}|{{ index .maskLight 2 }}|{{ index .maskDark 0 }}|{{ index .maskDark 1 }}|{{ index .maskDark 2 }}</p>{{ if eq .name "BUILD-FAIL" }}{{ errorf "forced theme build failure" }}{{ end }}{{ end }}
</body></html>
`;

async function makeThemeSite(t, { crlf = false } = {}) {
  const temp = await mkdtemp(path.join(tmpdir(), 'iterlight-theme-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'site');
  const state = path.join(temp, 'state');
  await mkdir(path.join(root, 'layouts'), { recursive: true });
  await mkdir(path.join(root, 'assets', 'images'), { recursive: true });
  await mkdir(path.join(root, 'content'), { recursive: true });
  const raw = crlf ? SITE_TOML.replace(/\n/g, '\r\n') : SITE_TOML;
  await writeFile(path.join(root, 'hugo.toml'), raw);
  await writeFile(path.join(root, 'layouts', 'index.html'), LAYOUT);
  await writeFile(path.join(root, 'content', '_index.md'), '---\ntitle: Home\n---\n');
  await copyFile(path.join(repoRoot, 'assets/images/snow-castle.webp'), path.join(root, 'assets/images/snow-castle.webp'));
  await copyFile(path.join(repoRoot, 'assets/images/rose-moon.webp'), path.join(root, 'assets/images/rose-moon.webp'));
  return { temp, root, state, raw };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mutator(base) {
  return clone(base);
}

function appearanceSlice(raw) {
  const start = raw.indexOf('[params.appearance]');
  const end = raw.indexOf('[params.catalog]');
  assert.ok(start >= 0 && end > start);
  return { prefix: raw.slice(0, start), suffix: raw.slice(end) };
}

// ---------------- 只读解析 / 令牌 ----------------

test('真实仓库主题概览：hugo.toml 版本、预设、只读令牌、角色引用与预览状态均真实', async (t) => {
  const before = await readFile(path.join(repoRoot, 'hugo.toml'));
  const state = await mkdtemp(path.join(tmpdir(), 'iterlight-theme-state-'));
  t.after(() => rm(state, { recursive: true, force: true }));
  const overview = await themeOverview(repoRoot, {
    stateDir: state, basePath: '/my-blog/', previewEnabled: true, previewStatus: { running: true, ready: true, port: 1399, error: null },
  });
  assert.equal(overview.ok, true);
  assert.equal(overview.file, 'hugo.toml');
  assert.equal(overview.version, sha256Hex(before));
  assert.equal(overview.editable, true);
  assert.equal(overview.settings.defaultPreset, 'snow-rose');
  assert.equal(overview.settings.presets.length, 1);
  const preset = overview.settings.presets[0];
  assert.equal(preset.id, 'snow-rose');
  assert.equal(preset.name, '雪城与绯月');
  assert.equal(preset.light, 'images/snow-castle.webp');
  assert.equal(preset.dark, 'images/rose-moon.webp');
  assert.equal(preset.position, '72% center');
  assert.deepEqual(preset.maskLight, [0.93, 0.88, 0.96]);
  assert.deepEqual(preset.maskDark, [0.92, 0.88, 0.96]);
  assert.deepEqual(overview.assetChoices.map((choice) => choice.value), ['images/rose-moon.webp', 'images/snow-castle.webp']);
  assert.ok(overview.assetChoices.every((choice) => choice.exists && choice.bytes > 0 && choice.previewUrl.startsWith('/api/art/file?')));

  assert.equal(overview.defaultTheme.value, 'auto');
  assert.equal(overview.defaultTheme.editable, false);
  assert.match(overview.defaultTheme.note, /defaultTheme/);
  assert.equal(overview.preview.href, 'http://127.0.0.1:1399/my-blog/');
  assert.equal(overview.preview.enabled, true);
  assert.equal(overview.preview.ready, true);
  assert.deepEqual(overview.backups, []);

  // 只读令牌：来自 00-tokens.css 的真实明暗值；颜色必须过 hex 校验。
  assert.equal(overview.tokens.source, 'assets/css/iterlight/00-tokens.css');
  assert.equal(overview.tokens.readOnly, true);
  assert.match(overview.tokens.version, /^[a-f0-9]{64}$/);
  const tokens = overview.tokens.groups.flatMap((group) => group.items);
  assert.ok(tokens.length >= 18);
  for (const item of tokens) {
    assert.match(item.name, /^--il-[a-z0-9-]+$/);
    assert.equal(isHexColor(item.light), true, `${item.name} light 应为 hex`);
    assert.equal(isHexColor(item.dark), true, `${item.name} dark 应为 hex`);
    assert.equal(item.valid, true);
  }
  assert.equal(tokens.find((item) => item.name === '--il-paper').light, '#F4F0E7');
  assert.equal(tokens.find((item) => item.name === '--il-paper').dark, '#0B0822');
  assert.equal(tokens.find((item) => item.name === '--il-blue-ink').dark, '#B5C3FF');
  assert.deepEqual(overview.tokens.warnings, []);

  // 角色作品引用来自模板只读扫描。
  const currentArt = overview.iterlight.current;
  const homeDay = overview.roles.home.day.map((item) => item.file);
  const homeNight = overview.roles.home.night.map((item) => item.file);
  const expectedHomeDay = `static/iterlight/art/${currentArt.ilHomeDay}-1536.webp`;
  const expectedHomeNight = `static/iterlight/art/${currentArt.ilHomeNight}-1536.webp`;
  assert.ok(homeDay.includes(expectedHomeDay), `首页日间应引用当前槽位图族 ${currentArt.ilHomeDay}`);
  assert.ok(homeNight.includes(expectedHomeNight), `首页夜间应引用当前槽位图族 ${currentArt.ilHomeNight}`);
  const aboutDay = overview.roles.about.day.map((item) => item.file);
  const aboutNight = overview.roles.about.night.map((item) => item.file);
  assert.ok(aboutDay.includes(`static/iterlight/art/${currentArt.ilAboutDay}-1536.webp`));
  assert.ok(aboutNight.includes(`static/iterlight/art/${currentArt.ilAboutNight}-1536.webp`));
  assert.equal(overview.roles.readOnly, true);
  assert.ok(overview.roles.home.day.every((item) => item.previewUrl.startsWith('/api/art/file?path=')));
  const currentHomeDayItem = overview.roles.home.day.find((item) => item.file === expectedHomeDay);
  assert.ok(currentHomeDayItem?.title?.length > 0, '当前首页日间图族应有真实清单图注');

  // 预览禁用时 href 为空；只读概览绝不改写 hugo.toml。
  const noPreview = await themeOverview(repoRoot, { stateDir: state, previewEnabled: false, previewStatus: { running: false, ready: false, port: null } });
  assert.equal(noPreview.preview.href, null);
  assert.equal(noPreview.preview.enabled, false);
  assert.deepEqual(await readFile(path.join(repoRoot, 'hugo.toml')), before);
  assert.equal(String(overview.scope.section), '[params.appearance]');
  assert.ok(overview.scope.editable.includes('defaultPreset') && overview.scope.editable.includes('presets[].maskLight'));
  assert.equal(overview.scope.editable.some((key) => /css|color|token/i.test(key)), false, 'CSS 令牌不进入可写白名单');
});

test('hex 颜色与只读令牌解析：合法 #RGB/#RRGGBB/#RRGGBBAA 才通过，非 hex 被标出', () => {
  for (const good of ['#fff', '#FFF', '#F4F0E7', '#0B0822', '#11223344']) assert.equal(isHexColor(good), true, good);
  for (const bad of ['red', 'rgb(1,2,3)', '#12', '#12345', '#GGGGGG', '#F4F0E7;', '', null, 123]) assert.equal(isHexColor(bad), false, String(bad));
  const parsed = parseTokensCss([
    '/* comment */ :root { --il-paper: #F4F0E7; --il-ink: #101118; --il-blue: rgb(1,2,3); }',
    'html[data-theme="dark"] { --il-paper: #0B0822; --il-ink: #F8F2E9; }',
  ].join('\n'));
  assert.equal(parsed.light.get('--il-paper'), '#F4F0E7');
  assert.equal(parsed.dark.get('--il-paper'), '#0B0822');
  assert.equal(parsed.light.get('--il-blue'), 'rgb(1,2,3)');
  assert.equal(isHexColor(parsed.light.get('--il-blue')), false);
  assert.equal(isHexColor(parsed.dark.get('--il-ink')), true);
});

// ---------------- 白名单校验 ----------------

test('主题白名单校验：键/预设/资产/位置/蒙版/名称逐项拦截，合法修改归一化通过', async (t) => {
  const { root } = await makeThemeSite(t);
  const ctx = await loadThemeContext(root);
  const choices = ctx.assetChoices.filter((choice) => choice.exists).map((choice) => choice.value);
  const check = (settings) => validateThemeSettings(settings, { current: ctx.parsed, assetChoices: choices });
  const base = clone(ctx.parsed.settings);
  assert.equal(check(base).ok, true);

  const ok = clone(base);
  ok.defaultPreset = 'night-rose';
  ok.presets[0].name = ' 雪城与绯月 · 改 ';
  ok.presets[0].position = ' 60%   center ';
  ok.presets[0].maskLight = [0.9, 0.8, 0.7];
  ok.presets[0].light = 'images/rose-moon.webp';
  ok.presets[1].dark = 'images/snow-castle.webp';
  const accepted = check(ok);
  assert.equal(accepted.ok, true, accepted.errors.join('；'));
  assert.equal(accepted.settings.defaultPreset, 'night-rose');
  assert.equal(accepted.settings.presets[0].name, '雪城与绯月 · 改');
  assert.equal(accepted.settings.presets[0].position, '60% center');
  assert.deepEqual(accepted.settings.presets[0].maskLight, [0.9, 0.8, 0.7]);
  assert.equal(accepted.settings.presets[0].light, 'images/rose-moon.webp');

  const reject = (mutate, pattern, label) => {
    const settings = clone(base);
    mutate(settings);
    const result = check(settings);
    assert.equal(result.ok, false, `${label} 应被拒绝`);
    assert.ok(result.errors.some((error) => pattern.test(error)), `${label} 错误应匹配 ${pattern}，实际：${result.errors.join(' | ')}`);
  };
  reject((s) => { s.tokens = { '--il-paper': '#000000' }; }, /tokens.*白名单/, '写 CSS 令牌');
  reject((s) => { s.defaultTheme = 'dark'; }, /defaultTheme.*白名单/, '写站点默认明暗');
  reject((s) => { s.presets[0].accent = '#ff0000'; }, /accent.*白名单/, '新增预设字段');
  reject((s) => { s.presets[0].id = 'renamed'; }, /id 必须|id 不可改/, '改预设 id');
  reject((s) => { s.defaultPreset = 'missing-preset'; }, /defaultPreset 必须是已存在/, '默认预设不存在');
  reject((s) => { s.presets.pop(); }, /数量必须是 2/, '删除预设');
  reject((s) => { s.presets.push(clone(s.presets[0])); }, /数量必须是 2/, '新增预设');
  reject((s) => { s.presets[0].light = 'images/../hugo.toml'; }, /壁纸资产/, '壁纸路径穿越');
  reject((s) => { s.presets[0].light = 'images/unknown.webp'; }, /壁纸资产/, '未知壁纸');
  reject((s) => { s.presets[0].dark = 'images/snow-castle.webp?x=1'; }, /壁纸资产/, '壁纸带查询串');
  reject((s) => { s.presets[0].maskLight = [0.9, 0.8]; }, /3 个数值/, '蒙版数量不足');
  reject((s) => { s.presets[0].maskLight = [0.9, 1.2, 0.5]; }, /超出范围/, '蒙版 >1');
  reject((s) => { s.presets[0].maskDark = [-0.1, 0.5, 0.5]; }, /超出范围/, '蒙版 <0');
  reject((s) => { s.presets[0].maskLight = [0.1234, 0.5, 0.5]; }, /3 位小数/, '蒙版精度');
  reject((s) => { s.presets[0].maskLight = ['0.9', 0.5, 0.5]; }, /必须是数值/, '蒙版字符串');
  reject((s) => { s.presets[0].maskLight = [NaN, 0.5, 0.5]; }, /必须是数值/, '蒙版 NaN');
  for (const [position, label] of [
    ['72%', '只有一分量'], ['center', '只有关键词'], ['left top extra', '三分量'], ['top left', '轴顺序错'],
    ['150% center', '百分比越界'], ['72%; background:url(x)', '注入分号'], ['theme(evil)', 'CSS 函数'], ['calc(1px) center', 'calc'],
  ]) {
    reject((s) => { s.presets[0].position = position; }, /position|百分比/, label);
  }
  for (const name of ['', '   ', '<script>alert(1)</script>', 'x'.repeat(41), 'bad"quote', "bad'single", 'bad\\slash']) {
    reject((s) => { s.presets[0].name = name; }, /name/, `非法名称 ${JSON.stringify(name)}`);
  }
  for (const position of ['left top', '50% 50%', 'center bottom', 'right 30%']) {
    const settings = clone(base);
    settings.presets[0].position = position;
    assert.equal(check(settings).ok, true, `${position} 应为合法位置`);
  }
  assert.equal(check(null).ok, false);
});

// ---------------- 改写 / 保存 / 回滚 ----------------

test('主题保存：行级改写只动 [params.appearance]、保留注释/未知键/其他 section，写前备份并通过真实 Hugo 构建', async (t) => {
  const { root, state, raw } = await makeThemeSite(t);
  const before = appearanceSlice(raw);
  const ctx = await loadThemeContext(root);
  const settings = clone(ctx.parsed.settings);
  settings.defaultPreset = 'night-rose';
  settings.presets[0].name = '雪城与绯月 · 改';
  settings.presets[0].light = 'images/rose-moon.webp';
  settings.presets[0].dark = 'images/snow-castle.webp';
  settings.presets[0].position = '60% center';
  settings.presets[0].maskLight = [0.94, 0.87, 0.95];
  settings.presets[0].maskDark = [0.91, 0.86, 0.95];
  settings.presets[1].name = '夜之绯月 · 改';

  const result = await saveTheme(root, { version: ctx.version, settings }, { stateDir: state });
  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(result.file, 'hugo.toml');
  assert.equal(result.previousVersion, ctx.version);
  assert.equal(result.build.ok, true);
  assert.ok(result.build.durationMs >= 0);
  assert.equal(result.backup.status, 'ok');
  assert.equal(result.backup.versionBefore, ctx.version);
  assert.equal(result.backup.versionAfter, result.version);
  assert.equal(result.backups.length, 1);
  assert.equal(result.backups[0].id, result.backup.id);

  const afterRaw = await readFile(path.join(root, 'hugo.toml'), 'utf8');
  assert.equal(result.version, sha256Hex(Buffer.from(afterRaw, 'utf8')));
  assert.notEqual(afterRaw, raw);
  const after = parseAppearanceToml(afterRaw).settings;
  assert.equal(after.defaultPreset, 'night-rose');
  assert.equal(after.presets[0].name, '雪城与绯月 · 改');
  assert.equal(after.presets[0].light, 'images/rose-moon.webp');
  assert.equal(after.presets[0].dark, 'images/snow-castle.webp');
  assert.equal(after.presets[0].position, '60% center');
  assert.deepEqual(after.presets[0].maskLight, [0.94, 0.87, 0.95]);
  assert.deepEqual(after.presets[0].maskDark, [0.91, 0.86, 0.95]);
  assert.equal(after.presets[1].name, '夜之绯月 · 改');

  // 其他 section 与注释逐字保留；[params.appearance] 里的未知键也不动。
  const afterSlice = appearanceSlice(afterRaw);
  assert.equal(afterSlice.prefix, before.prefix);
  assert.equal(afterSlice.suffix, before.suffix);
  assert.match(afterRaw, /# appearance block comment/);
  assert.match(afterRaw, /#[^\n]*catalog must stay untouched/);
  assert.match(afterRaw, /custom = 'keep-me'/);
  assert.match(afterRaw, /extra = 'keep-preset'/);
  // 没有遗留临时文件；Hugo 独立构建通过。
  assert.deepEqual((await readdir(root)).filter((name) => name.includes('.tmp')), []);
  const verifyBuild = await runHugoValidation(root);
  assert.equal(verifyBuild.ok, true, verifyBuild.log);

  // 备份文件保留保存前的原始内容与元数据（在仓库外的状态目录）。
  const backupDir = path.join(state, 'theme-backups');
  const backupToml = await readFile(path.join(backupDir, `theme-${result.backup.id}.toml`), 'utf8');
  assert.equal(backupToml, raw);
  const backupMeta = JSON.parse(await readFile(path.join(backupDir, `theme-${result.backup.id}.json`), 'utf8'));
  assert.equal(backupMeta.status, 'ok');
  assert.equal(backupMeta.versionBefore, ctx.version);
  assert.equal(backupMeta.versionAfter, result.version);
  assert.equal(backupMeta.kind, 'save');

  const overview = await themeOverview(root, { stateDir: state, previewEnabled: false, previewStatus: {} });
  assert.equal(overview.version, result.version);
  assert.equal(overview.settings.defaultPreset, 'night-rose');
  assert.equal(overview.backups.length, 1);
  assert.equal(overview.backups[0].id, result.backup.id);
});

test('主题保存失败保护：缺版本 428、旧版本 409 不覆盖、非法参数 400、并发保存只成功一次', async (t) => {
  const { root, state, raw } = await makeThemeSite(t);
  const ctx = await loadThemeContext(root);
  const valid = clone(ctx.parsed.settings);

  await assert.rejects(() => saveTheme(root, { settings: valid }, { stateDir: state }), (error) => error.status === 428 && error.code === 'THEME_VERSION_REQUIRED');
  await assert.rejects(() => saveTheme(root, { version: 'not-a-hash', settings: valid }, { stateDir: state }), (error) => error.status === 400);
  await assert.rejects(() => saveTheme(root, { version: '0'.repeat(64), settings: valid }, { stateDir: state }), (error) => error.status === 409 && error.code === 'THEME_VERSION_CONFLICT' && error.currentVersion === ctx.version);
  const bad = clone(valid);
  bad.presets[0].maskLight = [0.2, 1.8, 0.5];
  await assert.rejects(() => saveTheme(root, { version: ctx.version, settings: bad }, { stateDir: state }), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.code, 'THEME_VALIDATION');
    assert.ok(Array.isArray(error.details) && error.details.some((detail) => /超出范围/.test(detail)));
    return true;
  });
  await assert.rejects(() => saveTheme(root, { version: ctx.version, settings: valid, extra: true }, { stateDir: state }), (error) => error.status === 400 && /白名单/.test(error.message));
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw, '所有被拒请求都不改文件');
  assert.deepEqual(await listThemeBackups(state), [], '被拒请求不产生备份');

  const first = clone(valid);
  first.presets[0].position = '50% center';
  const second = clone(valid);
  second.presets[0].position = '40% center';
  const [a, b] = await Promise.allSettled([
    saveTheme(root, { version: ctx.version, settings: first }, { stateDir: state }),
    saveTheme(root, { version: ctx.version, settings: second }, { stateDir: state }),
  ]);
  const fulfilled = [a, b].filter((item) => item.status === 'fulfilled');
  const rejected = [a, b].filter((item) => item.status === 'rejected');
  assert.equal(fulfilled.length, 1, '并发保存只能有一个成功');
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.status, 409);
  const afterRaw = await readFile(path.join(root, 'hugo.toml'), 'utf8');
  const after = parseAppearanceToml(afterRaw).settings;
  assert.ok(['50% center', '40% center'].includes(after.presets[0].position));
  assert.equal((await listThemeBackups(state)).length, 1);

  // 拿到当前版本后，故意用写入前的旧版本再保存 → 409，不覆盖并发成功的结果。
  const stale = clone(after);
  stale.presets[0].position = '10% center';
  await assert.rejects(() => saveTheme(root, { version: ctx.version, settings: stale }, { stateDir: state }), (error) => error.status === 409 && error.code === 'THEME_VERSION_CONFLICT');
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), afterRaw);
});

test('CRLF 配置行级改写保留换行风格；无变化保存不写盘也不建备份', async (t) => {
  const { root, state, raw } = await makeThemeSite(t, { crlf: true });
  assert.ok(raw.includes('\r\n'));
  const ctx = await loadThemeContext(root);
  const same = clone(ctx.parsed.settings);
  const noop = await saveTheme(root, { version: ctx.version, settings: same }, { stateDir: state });
  assert.equal(noop.ok, true);
  assert.equal(noop.changed, false);
  assert.equal(noop.build, null);
  assert.equal(noop.backup, null);
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw);
  assert.deepEqual(await listThemeBackups(state), []);

  const changed = clone(ctx.parsed.settings);
  changed.presets[0].maskDark = [0.90, 0.87, 0.94];
  const saved = await saveTheme(root, { version: ctx.version, settings: changed }, { stateDir: state });
  assert.equal(saved.changed, true);
  assert.equal(saved.build.ok, true);
  const afterRaw = await readFile(path.join(root, 'hugo.toml'), 'utf8');
  assert.ok(afterRaw.includes('\r\n'));
  assert.equal(afterRaw.replaceAll('\r\n', '').includes('\n'), false, '不应混入裸 LF');
  assert.deepEqual(parseAppearanceToml(afterRaw).settings.presets[0].maskDark, [0.9, 0.87, 0.94]);
  const before = appearanceSlice(raw);
  const after = appearanceSlice(afterRaw);
  assert.equal(after.prefix.replaceAll('\r\n', '\n'), before.prefix.replaceAll('\r\n', '\n'));
  assert.equal(after.suffix, before.suffix);
});

test('构建失败自动回滚并留 rolled-back 备份；回滚接口恢复旧版本；篡改备份被拒', async (t) => {
  const { root, state, raw } = await makeThemeSite(t);
  const ctx = await loadThemeContext(root);

  // 名称 BUILD-FAIL 能通过白名单，但夹具模板会在构建期 errorf：保存必须先写入再构建失败，然后自动回滚。
  const failing = clone(ctx.parsed.settings);
  failing.presets[0].name = 'BUILD-FAIL';
  await assert.rejects(() => saveTheme(root, { version: ctx.version, settings: failing }, { stateDir: state }), (error) => {
    assert.equal(error.status, 422);
    assert.equal(error.code, 'THEME_BUILD_FAILED');
    assert.equal(error.rolledBack, true);
    assert.equal(error.build.ok, false);
    assert.match(error.message, /已自动回滚/);
    assert.match(error.build.log, /forced theme build failure/);
    assert.equal(error.currentVersion, ctx.version);
    return true;
  });
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw, '构建失败后 hugo.toml 必须逐字恢复');
  const backupsAfterFail = await listThemeBackups(state);
  assert.equal(backupsAfterFail.length, 1);
  assert.equal(backupsAfterFail[0].status, 'rolled-back');
  assert.equal(backupsAfterFail[0].rolledBack, true);
  assert.equal(backupsAfterFail[0].versionBefore, ctx.version);
  assert.equal(backupsAfterFail[0].versionAfter, sha256Hex(Buffer.from(raw.replace("  name = '雪城与绯月'", "  name = 'BUILD-FAIL'"), 'utf8')));
  assert.deepEqual((await readdir(root)).filter((name) => name.includes('.tmp')), []);

  // 一次成功保存 → 回滚接口按备份恢复原始字节并再次通过构建。
  const good = clone(ctx.parsed.settings);
  good.defaultPreset = 'night-rose';
  good.presets[0].position = '65% center';
  const saved = await saveTheme(root, { version: ctx.version, settings: good }, { stateDir: state });
  assert.equal(saved.build.ok, true);
  const afterGoodRaw = await readFile(path.join(root, 'hugo.toml'), 'utf8');
  assert.notEqual(afterGoodRaw, raw);
  assert.equal(saved.backups.length, 2);

  // 旧版本回滚请求 → 409，不覆盖。
  await assert.rejects(() => restoreTheme(root, { id: saved.backup.id, version: ctx.version }, { stateDir: state }), (error) => error.status === 409 && error.code === 'THEME_VERSION_CONFLICT');
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), afterGoodRaw);

  const restored = await restoreTheme(root, { id: saved.backup.id, version: saved.version }, { stateDir: state });
  assert.equal(restored.ok, true);
  assert.equal(restored.changed, true);
  assert.equal(restored.restoredFrom, saved.backup.id);
  assert.equal(restored.build.ok, true);
  assert.equal(restored.version, ctx.version);
  assert.equal(restored.version, sha256Hex(Buffer.from(raw, 'utf8')));
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw, '回滚应逐字恢复备份内容');
  assert.equal(restored.backups.length, 3);
  assert.equal(restored.backups.some((meta) => meta.kind === 'restore' && meta.status === 'ok'), true);

  // 篡改备份再回滚 → 409 THEME_BACKUP_CORRUPT，当前文件不动。
  const backupPath = path.join(state, 'theme-backups', `theme-${saved.backup.id}.toml`);
  await writeFile(backupPath, `${raw}\n# tampered`);

  await assert.rejects(() => restoreTheme(root, { id: saved.backup.id, version: restored.version }, { stateDir: state }), (error) => {
    assert.equal(error.status, 409);
    assert.equal(error.code, 'THEME_BACKUP_CORRUPT');
    return true;
  });
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw);
  await assert.rejects(() => restoreTheme(root, { id: 'missing-backup-id', version: restored.version }, { stateDir: state }), (error) => error.status === 404);
  await assert.rejects(() => restoreTheme(root, { id: 'bad id!', version: restored.version }, { stateDir: state }), (error) => error.status === 400);
});

// ---------------- HTTP 路由 ----------------

test('HTTP：theme overview / save / restore 全链路；缺请求头、白名单与冲突状态码真实', async (t) => {
  const { root, state, raw } = await makeThemeSite(t);
  await writeFile(path.join(root, '.gitignore'), '.hugo_build.lock\n');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Theme test');
  git('config', 'user.email', 'theme@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('add', '.');
  git('commit', '-qm', 'base');
  const port = await freePort();
  const child = spawn(process.execPath, [serverFile, '--repo', root, '--port', String(port), '--no-preview'], {
    env: { ...process.env, ADMIN_STATE_DIR: state }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  });
  let logs = '';
  child.stdout.on('data', (chunk) => { logs += chunk; });
  child.stderr.on('data', (chunk) => { logs += chunk; });
  t.after(() => { if (child.exitCode === null) child.kill(); });
  const base = `http://127.0.0.1:${port}`;
  let ready = false;
  for (let i = 0; i < 100; i += 1) {
    try {
      if ((await fetch(`${base}/api/ping`)).ok) { ready = true; break; }
    } catch { /* 等待启动 */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `管理服务未就绪：${logs}`);

  const overview = await (await fetch(`${base}/api/theme/overview`)).json();
  assert.equal(overview.ok, true);
  assert.equal(overview.editable, true);
  assert.equal(overview.preview.enabled, false);
  assert.equal(overview.preview.href, null);
  assert.equal(overview.backups.length, 0);

  const settings = clone(overview.settings);
  settings.defaultPreset = 'night-rose';
  settings.presets[0].maskLight = [0.95, 0.87, 0.93];

  // 缺 X-Admin-Request 头 → 403，不写盘。
  const noHeader = await fetch(`${base}/api/theme/save`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ version: overview.version, settings }),
  });
  assert.equal(noHeader.status, 403);
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw);

  // 白名单外字段（试图写令牌）→ 400 且不产生备份。
  const illegal = await fetch(`${base}/api/theme/save`, {
    method: 'POST', headers,
    body: JSON.stringify({ version: overview.version, settings: { ...settings, tokens: { '--il-paper': '#000000' } } }),
  });
  assert.equal(illegal.status, 400);
  const illegalBody = await illegal.json();
  assert.equal(illegalBody.code, 'THEME_VALIDATION');
  assert.ok(illegalBody.details.some((detail) => /白名单/.test(detail)));
  assert.equal((await (await fetch(`${base}/api/theme/overview`)).json()).backups.length, 0);

  // 旧版本 → 409。
  const stale = await fetch(`${base}/api/theme/save`, {
    method: 'POST', headers, body: JSON.stringify({ version: '0'.repeat(64), settings }),
  });
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).code, 'THEME_VERSION_CONFLICT');

  // 合法保存 → 构建通过、备份、预览刷新信息（no-preview 时明确跳过）。
  const savedRes = await fetch(`${base}/api/theme/save`, {
    method: 'POST', headers, body: JSON.stringify({ version: overview.version, settings }),
  });
  assert.equal(savedRes.status, 200);
  const saved = await savedRes.json();
  assert.equal(saved.ok, true);
  assert.equal(saved.changed, true);
  assert.equal(saved.build.ok, true);
  assert.equal(saved.backup.status, 'ok');
  assert.equal(saved.previewRefresh.skipped, true);
  assert.equal(typeof saved.previewRefresh.reason, 'string');
  assert.equal(saved.previewEnabled, false);
  const afterSaveRaw = await readFile(path.join(root, 'hugo.toml'), 'utf8');
  assert.notEqual(afterSaveRaw, raw);
  assert.equal(saved.version, sha256Hex(Buffer.from(afterSaveRaw, 'utf8')));
  const savedSettings = parseAppearanceToml(afterSaveRaw).settings;
  assert.equal(savedSettings.defaultPreset, 'night-rose');
  assert.deepEqual(savedSettings.presets[0].maskLight, [0.95, 0.87, 0.93]);
  assert.equal(appearanceSlice(afterSaveRaw).suffix, appearanceSlice(raw).suffix);

  // 旧版本再保存 → 409；overview 已反映新配置与新备份。
  const conflict = await fetch(`${base}/api/theme/save`, {
    method: 'POST', headers, body: JSON.stringify({ version: overview.version, settings }),
  });
  assert.equal(conflict.status, 409);
  const conflictBody = await conflict.json();
  assert.equal(conflictBody.code, 'THEME_VERSION_CONFLICT');
  assert.equal(conflictBody.version, saved.version);
  const after = await (await fetch(`${base}/api/theme/overview`)).json();
  assert.equal(after.version, saved.version);
  assert.equal(after.settings.defaultPreset, 'night-rose');
  assert.equal(after.backups.length, 1);
  assert.equal(after.backups[0].id, saved.backup.id);

  // 回滚到备份 → 恢复原始字节并再次通过构建。
  const restoredRes = await fetch(`${base}/api/theme/restore`, {
    method: 'POST', headers, body: JSON.stringify({ id: saved.backup.id, version: saved.version }),
  });
  assert.equal(restoredRes.status, 200);
  const restored = await restoredRes.json();
  assert.equal(restored.ok, true);
  assert.equal(restored.build.ok, true);
  assert.equal(restored.version, overview.version);
  assert.equal(restored.previewRefresh.skipped, true);
  assert.equal(await readFile(path.join(root, 'hugo.toml'), 'utf8'), raw);
  const finalOverview = await (await fetch(`${base}/api/theme/overview`)).json();
  assert.equal(finalOverview.version, overview.version);
  assert.equal(finalOverview.backups.length, 2);
  assert.equal(finalOverview.backups.some((meta) => meta.kind === 'restore' && meta.status === 'ok'), true);
});
