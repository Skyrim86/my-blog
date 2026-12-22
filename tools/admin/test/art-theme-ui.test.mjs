import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import shell from '../ui/shell.js';

const root = new URL('../../..', import.meta.url);
const read = async (rel) => readFile(new URL(rel, root), 'utf8');

test('Studio 导航与壳层：五工作区导航、外观两个子视图、旧 hash 全部保留且深链别名归一', async () => {
  const html = await read('tools/admin/ui/index.html');
  for (const needle of [
    'data-tab="art"', 'data-tab="theme"', 'id="panel-art"', 'id="panel-theme"',
    'href="/art-theme.css"', 'src="/art.js"', 'src="/theme-panel.js"',
    'href="/studio-25.css"',
    'data-workspace="content"', 'data-workspace="course"', 'data-workspace="knowledge"', 'data-workspace="appearance"', 'data-workspace="publish"',
    'id="workspace-subnav"', 'id="ia-preview-stage"', 'id="ia-page-switch"', 'id="ia-tone-switch"', 'id="ia-device-switch"',
    'id="ia-preview-status"', 'id="ia-preview-placeholder"', 'id="art-advanced"', 'id="shortcuts-help"',
    'id="art-search"', 'id="art-grid"', 'id="art-detail"', 'id="art-candidates"',
    'id="theme-presets"', 'id="theme-preset-fields"', 'id="theme-sample"', 'id="theme-tokens"',
    'id="theme-roles"', 'id="theme-save"', 'id="theme-errors"', 'id="theme-site-preview"', 'id="theme-backups"',
  ]) assert.ok(html.includes(needle), `index.html 缺少 ${needle}`);
  // 保留旧 tab
  for (const tab of ['create', 'edit', 'course', 'knowledge', 'publish', 'deck', 'cards', 'notes', 'concepts', 'music', 'check']) {
    assert.ok(html.includes(`data-tab="${tab}"`), `index.html 缺少旧 tab ${tab}`);
  }
  // 零外部请求（脚本 / 样式 / 图标都走本机管理服务）。
  for (const line of html.split('\n')) {
    if (/<(?:script|link)\b/.test(line) && /(?:src|href)=/.test(line)) {
      assert.doesNotMatch(line, /(?:src|href)="https?:\/\//, `index.html 不应外链：${line.trim()}`);
    }
  }
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg|jsdelivr/);

  for (const tab of ['art', 'theme']) {
    assert.ok(shell.TAB_ORDER.includes(tab), `TAB_ORDER 缺少 ${tab}`);
    assert.equal(shell.TAB_META[tab].group, 'appearance');
    assert.equal(shell.groupOfTab(tab), 'appearance');
    assert.ok(shell.TAB_META[tab].label && shell.TAB_META[tab].sub);
  }
  assert.deepEqual(shell.resolveHashLocation('#art'), { tab: 'art', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#theme'), { tab: 'theme', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#appearance'), { tab: 'art', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#oldtheme'), { tab: 'theme', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#content'), { tab: 'create', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#gallery'), { tab: 'art', relPath: null });
  assert.deepEqual(shell.resolveHashLocation('#edit/content/posts/demo/index.md'), { tab: 'edit', relPath: 'content/posts/demo/index.md' });
  assert.deepEqual(shell.resolveHashLocation('#library/cards'), { tab: 'cards', relPath: null });
  assert.equal(shell.resolveHashLocation('#nope'), null);
  assert.deepEqual(shell.WORKSPACE_ORDER, ['content', 'course', 'knowledge', 'appearance', 'publish']);
  assert.equal(shell.workspaceOfTab('create'), 'content');
  assert.equal(shell.workspaceOfTab('edit'), 'content');
  assert.equal(shell.workspaceOfTab('knowledge'), 'knowledge');
  assert.equal(shell.workspaceOfTab('cards'), 'knowledge');
  assert.equal(shell.workspaceOfTab('art'), 'appearance');
  assert.equal(shell.workspaceOfTab('theme'), 'appearance');
  assert.equal(shell.workspaceOfTab('publish'), 'publish');
  assert.equal(shell.workspaceOfTab('check'), 'publish');
  assert.equal(shell.defaultTabOfWorkspace('content'), 'create');
  assert.equal(shell.defaultTabOfWorkspace('appearance'), 'art');

  const app = await read('tools/admin/ui/app.js');
  assert.match(app, /const TABS = \[[^\]]*'art'[^\]]*'theme'/);
  assert.match(app, /if \(name === 'art'\) \{ window\.ArtPanel\?\.activate\?\.\(\); window\.ArtWorkbench\?\.activate\?\.\(\); return; \}/);
  assert.match(app, /if \(name === 'theme'\) \{ window\.ThemePanel\?\.activate\?\.\(\); return; \}/);
  assert.match(app, /window\.ArtPanel\?\.init\?\.\(\)/);
  assert.match(app, /window\.ArtWorkbench\?\.init\?\.\(\)/);
  assert.match(app, /window\.ThemePanel\?\.init\?\.\(\)/);
  assert.match(app, /去「新站外观」/);
  assert.match(app, /去「旧主题」/);
  assert.match(app, /function activateWorkspace\(name\)/);
  assert.match(app, /applyPreviewVisibility\(name\)/);
});

test('艺术资源前端：只读总览保持安全；2.4 新站外观工位有完整草稿 / 预览 / 保存 / 回滚链路', async () => {
  const js = await read('tools/admin/ui/art.js');
  for (const needle of [
    "'/api/art/overview'", "'/api/art/verify'", "method: 'POST'", "'X-Admin-Request': '1'",
    '只读总览', '候选', '不显示路径 / 缩略图', '新标签打开预览', '复制路径', '复制 SHA-256', '校验当前文件',
  ]) assert.ok(js.includes(needle), `art.js 缺少 ${needle}`);
  assert.doesNotMatch(js, /\/api\/art\/(?:apply|upload|replace|delete|save|workbench|import|preview|restore)/, '只读总览脚本不发起写入 / 外观工位接口');
  assert.doesNotMatch(js, /contenteditable|draggable\s*=\s*["']true/);
  // 候选数据只按安全字段渲染，不读取 path/previewUrl。
  assert.match(js, /group\.label/);
  assert.doesNotMatch(js, /group\.(?:path|previewUrl|file|thumb)/);

  const wb = await read('tools/admin/ui/art-workbench.js');
  for (const needle of [
    "'/api/art/workbench'", "'/api/art/import'", "'/api/art/stage'", "'/api/art/preview'",
    "'/api/art/apply'", "'/api/art/restore'", "'/api/art/candidate/remove'", "'/api/art/draft'",
    "'X-Admin-Request': '1'", '草稿预览已生成（未写入仓库）', '保存到仓库',
    '再点一次确认回滚', '本地候选 · 未公开', '已自动回滚',
  ]) assert.ok(wb.includes(needle), `art-workbench.js 缺少 ${needle}`);
  assert.doesNotMatch(wb, /contenteditable|draggable\s*=\s*["']true|type="color"/);
  assert.doesNotMatch(wb, /\/api\/art\/(?:upload|replace|delete)\b/, '不上传任意路径、不开放替换 / 删除已发布文件');
  const html = await read('tools/admin/ui/index.html');
  for (const id of ['art-appearance', 'ia-fields', 'ia-preview', 'ia-save', 'ia-reset', 'ia-backups', 'art-inbox', 'art-import-file', 'art-inbox-list']) {
    assert.ok(html.includes(`id="${id}"`), `index.html 缺少 ${id}`);
  }
  for (const label of ['未保存草稿的真实 Hugo 预览', '保存到仓库并校验构建', '生成真实 Hugo 预览（不写入仓库）', '选择本地图片']) {
    assert.ok(html.includes(label), `index.html 缺少 ${label}`);
  }
  assert.ok(html.includes('src="/art-workbench.js"'));
});

test('主题前端：真实 save/restore/overview 接口、客户端白名单预检与实时预览/回滚控件', async () => {
  const js = await read('tools/admin/ui/theme-panel.js');
  for (const needle of [
    "'/api/theme/overview'", "'/api/theme/save'", "'/api/theme/restore'", "'X-Admin-Request': '1'", "method: 'POST'",
    'JSON.stringify({ version: state.overview.version, settings: result.settings })',
    'JSON.stringify({ id, version: state.overview.version })',
    '已自动回滚', '构建失败', '回滚到此备份', '再点一次确认回滚', '实时预览', '只读', 'CSS',
    '保存主题并校验构建',
  ]) assert.ok(js.includes(needle), `theme-panel.js 缺少 ${needle}`);
  assert.match(js, /function validateDraft\(\)/);
  assert.match(js, /validateMask/);
  assert.match(js, /重载配置/);
  assert.match(js, /var\(|iframe|setPreviewFrame/);
  // 主题只暴露少量字段；无自由 CSS / 拖拽设计器 / 颜色选择器。
  assert.doesNotMatch(js, /type="color"|contenteditable|draggable\s*=\s*["']true|设计器/);
  assert.doesNotMatch(js, /\/api\/theme\/(?:tokens|css|color)/);
});

test('art-theme.css：令牌化明暗样式、390 宽断点、无外部依赖；studio 既有契约未被破坏', async () => {
  const css = await read('tools/admin/ui/art-theme.css');
  for (const needle of [
    'var(--bg)', 'var(--fg)', 'var(--card)', 'var(--border)', 'var(--accent)', 'var(--danger)',
    '@media (max-width: 680px)', '@media (max-width: 1180px)', 'body[data-tab="art"]', 'body[data-tab="theme"]',
    '.art-grid', '.art-candidate', '.theme-sample-stage', '.theme-backup-row', '.theme-token-swatch',
  ]) assert.ok(css.includes(needle), `art-theme.css 缺少 ${needle}`);
  assert.doesNotMatch(css, /@import|url\(\s*["']?https?:|fonts\.googleapis|cdn\./);
  // 新样式不得写死浅色纸底而忽略暗色（颜色都经令牌或半透明混合表达）。
  assert.doesNotMatch(css, /background:\s*#(?:fff|ffffff|f4f0e7)\b/i);
  const studio = await read('tools/admin/ui/studio.css');
  assert.match(studio, /html\[data-theme="dark"\]/);
  const html = await read('tools/admin/ui/index.html');
  // art-theme.css 在 studio.css 之后加载，才能覆盖布局与主题。
  assert.ok(html.indexOf('href="/art-theme.css"') > html.indexOf('href="/studio.css"'));
});
