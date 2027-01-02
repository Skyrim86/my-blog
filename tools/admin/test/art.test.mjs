import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

import {
  CATEGORY_LABELS,
  artOverview,
  parseArtManifestText,
  parseImageDimensions,
  resolvePublishedArtFile,
  verifyArtAsset,
} from '../lib/art.mjs';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const serverFile = fileURLToPath(new URL('../server.mjs', import.meta.url));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

async function freePort() {
  const probe = net.createServer();
  await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

const headers = { 'Content-Type': 'application/json', 'X-Admin-Request': '1' };

test('图像头解析：WebP（VP8/VP8X）、JPEG、PNG、SVG 读实际像素；坏文件报错', async () => {
  const art = path.join(repoRoot, 'static', 'iterlight', 'art');
  const dims = async (rel) => parseImageDimensions(await readFile(path.join(repoRoot, ...rel.split('/'))), path.extname(rel));
  assert.deepEqual(await dims('static/iterlight/art/mio-day-r2-1536.webp'), { width: 1536, height: 1024 });
  assert.deepEqual(await dims('static/iterlight/art/mio-day-r2-840.webp'), { width: 840, height: 560 });
  assert.deepEqual(await dims('static/iterlight/art/celeste-night-1122.webp'), { width: 1122, height: 1402 });
  assert.deepEqual(await dims('static/iterlight/art/field-phase-day.webp'), { width: 1640, height: 1280 });
  assert.deepEqual(await dims('assets/images/mascot.webp'), { width: 366, height: 720 });
  assert.deepEqual(await dims('assets/images/covers/my-blog.webp'), { width: 1200, height: 600 });
  assert.deepEqual(await dims('static/iterlight/og-1200x630.jpg'), { width: 1200, height: 630 });
  assert.deepEqual(await dims('assets/images/avatar.jpg'), { width: 240, height: 240 });
  const brand = await dims('static/iterlight/brand/brand-mark.svg');
  assert.equal(brand.width, 64);
  assert.equal(brand.height, 64);
  assert.deepEqual(brand.viewBox, [0, 0, 64, 64]);
  const camellia = await dims('assets/images/camellia.svg');
  assert.deepEqual(camellia.viewBox, [-110, -26, 220, 52]);

  // 合成 PNG：签名 + IHDR 宽高在偏移 16 / 20。
  const png = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(png, 0);
  png.write('IHDR', 12, 'ascii');
  png.writeUInt32BE(320, 16);
  png.writeUInt32BE(240, 20);
  assert.deepEqual(parseImageDimensions(png, '.png'), { width: 320, height: 240 });

  assert.throws(() => parseImageDimensions(Buffer.from('RIFF0000WEBPnot-a-real-frame'), '.webp'), /WebP|VP8/);
  assert.throws(() => parseImageDimensions(Buffer.from('not a png at all, definitely'), '.png'), /PNG/);
  assert.ok(art.endsWith('art'));
});

test('艺术清单：真实路径/URL/字节/像素/SHA-256/引用/分类，全部对齐磁盘与公开清单', async () => {
  const overview = await artOverview(repoRoot, { basePath: '/my-blog/' });
  assert.equal(overview.ok, true);
  assert.equal(overview.readOnly, true);
  assert.equal(overview.writeEnabled, false);
  assert.equal(overview.manifest, 'data/art-assets.yaml');
  // The original 35 published assets remain, plus any intentional Studio
  // local-candidate derivations listed in the manifest. Every listed asset is
  // checked against its real bytes below; this is not a relaxation of checks.
  assert.ok(overview.assets.length >= 35);
  assert.equal(overview.summary.published, overview.assets.length);
  assert.equal(overview.summary.referenced, overview.assets.filter((asset) => asset.referenced).length);
  assert.deepEqual(overview.warnings, []);

  const byId = new Map(overview.assets.map((asset) => [asset.id, asset]));
  const configText = await readFile(path.join(repoRoot, 'hugo.toml'), 'utf8');
  const slotFamily = (key) => configText.match(new RegExp(`^\\s*${key}\\s*=\\s*['"]([a-z0-9-]+)['"]`, 'm'))?.[1];
  const currentHomeDay = slotFamily('ilHomeDay');
  const currentHomeNight = slotFamily('ilHomeNight');
  const currentAboutDay = slotFamily('ilAboutDay');
  const currentAboutNight = slotFamily('ilAboutNight');
  const currentAboutStudy = slotFamily('ilAboutStudy');
  assert.ok(currentHomeDay && currentHomeNight && currentAboutDay && currentAboutNight && currentAboutStudy);
  for (const asset of overview.assets) {
    const raw = await readFile(path.join(repoRoot, ...asset.path.split('/')));
    assert.equal(asset.bytes, raw.length, `${asset.path} 字节数`);
    assert.equal(asset.sha256, sha256(raw), `${asset.path} SHA-256`);
    assert.equal(asset.sha256.length, 64);
    assert.equal(asset.status, 'published');
    assert.ok(asset.width > 0 && asset.height > 0, `${asset.path} 像素`);
    assert.equal(asset.dimensionError, null);
    assert.ok(asset.previewUrl.startsWith('/api/art/file?path='));
    assert.ok(asset.license, `${asset.path} 许可说明`);
    assert.ok(asset.manifestListed, `${asset.path} 已登记`);
  }

  const mioR2 = byId.get('static/iterlight/art/mio-day-r2-840.webp');
  assert.equal(mioR2.width, 840);
  assert.equal(mioR2.height, 560);
  assert.equal(mioR2.format, 'WEBP');
  assert.equal(mioR2.url, '/my-blog/iterlight/art/mio-day-r2-840.webp');
  assert.equal(mioR2.category, 'character');
  assert.equal(mioR2.categoryLabel, '角色');
  assert.equal(mioR2.tone, 'day');
  assert.match(mioR2.title, /向日面/);
  assert.equal(mioR2.referenced, false);
  assert.equal(mioR2.referenceCount, 0);
  assert.ok(mioR2.references.length <= 24);

  const mioR3 = byId.get('static/iterlight/art/mio-day-r3-1536.webp');
  assert.equal(mioR3.width, 1536);
  assert.equal(mioR3.height, 1024);
  assert.equal(mioR3.format, 'WEBP');
  assert.equal(mioR3.category, 'character');
  assert.equal(mioR3.tone, 'day');
  assert.match(mioR3.title, /昼棱镜/);
  assert.equal(mioR3.referenced, currentHomeDay === 'mio-day-r3' || currentAboutDay === 'mio-day-r3');

  const nightR3 = byId.get('static/iterlight/art/celeste-night-r3-1536.webp');
  assert.equal(nightR3.width, 1536);
  assert.equal(nightR3.height, 1024);
  assert.equal(nightR3.category, 'character');
  assert.equal(nightR3.tone, 'night');
  assert.match(nightR3.title, /夜棱镜/);
  assert.equal(nightR3.referenced, currentHomeNight === 'celeste-night-r3' || currentAboutNight === 'celeste-night-r3');

  const studyR3 = byId.get('static/iterlight/art/double-lens-study-1536.webp');
  assert.equal(studyR3.width, 1536);
  assert.equal(studyR3.height, 1024);
  assert.equal(studyR3.category, 'abstract');
  assert.equal(studyR3.tone, 'day');
  assert.equal(studyR3.referenced, currentAboutStudy === 'double-lens-study');

  // 2.4+：首页 / 关于页主视觉由 [params.appearance].il* 槽位解析；验证当前槽位
  // 指向的 1536 图确实在公开清单中，并被 hugo.toml 对应槽位引用。这样替换艺术
  // 后仍守住引用链，而不是把旧默认家族写死。
  for (const [key, family] of [
    ['ilHomeDay', currentHomeDay], ['ilHomeNight', currentHomeNight],
    ['ilAboutDay', currentAboutDay], ['ilAboutNight', currentAboutNight],
    ['ilAboutStudy', currentAboutStudy],
  ]) {
    const current = byId.get(`static/iterlight/art/${family}-1536.webp`);
    assert.ok(current, `当前槽位 ${key}=${family} 的 1536 衍生应存在并登记`);
    assert.equal(current.referenced, true, `当前槽位 ${key} 应被引用`);
    assert.ok(current.references.some((ref) => ref.file === 'hugo.toml' && ref.text.includes(key)), `hugo.toml 槽位 ${key} 应引用 ${family}`);
  }

  const archive = JSON.parse(await readFile(path.join(repoRoot, 'data/art-archive.json'), 'utf8'));
  assert.ok(archive.families.length > 0);
  for (const family of archive.families) {
    for (const width of [560, 840, 1536]) {
      const work = byId.get('static/iterlight/art/' + family + '-' + width + '.webp');
      assert.ok(work?.referenced, family + ' / ' + width);
      assert.ok(work.references.some((ref) => ref.file === 'data/art-archive.json'));
    }
  }

  const phaseDay = byId.get('static/iterlight/art/field-phase-day.webp');
  assert.equal(phaseDay.category, 'abstract');
  assert.equal(phaseDay.referenced, true);
  assert.ok(phaseDay.references.some((ref) => ref.file === 'layouts/home.html' || ref.file.startsWith('layouts/')));
  const phaseNight = byId.get('static/iterlight/art/field-phase-night.webp');
  assert.equal(phaseNight.category, 'abstract');
  assert.equal(phaseNight.tone, 'night');
  assert.equal(phaseNight.referenced, false);
  assert.equal(phaseNight.referenceCount, 0);

  const snow = byId.get('assets/images/snow-castle.webp');
  assert.equal(snow.width, 2172);
  assert.equal(snow.height, 724);
  assert.equal(snow.url, null);
  assert.equal(snow.urlKind, 'pipeline');
  assert.equal(snow.assetPath, 'images/snow-castle.webp');
  assert.equal(snow.referenced, true);
  assert.ok(snow.references.some((ref) => ref.file === 'hugo.toml'), '预设壁纸在 hugo.toml 中被引用');
  const mascot = byId.get('assets/images/mascot.webp');
  assert.ok(mascot.references.some((ref) => ref.file === 'layouts/_partials/extend_footer.html'));
  const brandSvg = byId.get('static/iterlight/brand/brand-mark.svg');
  assert.equal(brandSvg.width, 64);
  assert.equal(brandSvg.category, 'brand');
  assert.deepEqual(brandSvg.viewBox, [0, 0, 64, 64]);
  const og = byId.get('static/iterlight/og-1200x630.jpg');
  assert.equal(og.width, 1200);
  assert.equal(og.height, 630);
  assert.equal(og.format, 'JPEG');

  // 人工清单只登记已发布路径；候选条目不得带路径/缩略图/哈希字段。
  const manifest = parseArtManifestText(await readFile(path.join(repoRoot, 'data/art-assets.yaml'), 'utf8'));
  assert.equal(manifest.assets.length, overview.assets.length);
  for (const entry of manifest.assets) {
    assert.ok(byId.has(entry.path), `清单路径应为已发布资产：${entry.path}`);
    assert.doesNotMatch(entry.path, /tools\/|prototype|\.\./);
  }
  assert.ok(manifest.candidates.length >= 1);
  for (const candidate of manifest.candidates) {
    for (const forbidden of ['path', 'file', 'previewUrl', 'thumb', 'sha256', 'src']) assert.equal(candidate[forbidden], undefined);
  }
  assert.equal(overview.summary.categories.find((c) => c.id === 'character').label, CATEGORY_LABELS.character);
  assert.ok(overview.summary.tones.some((t) => t.id === 'day') && overview.summary.tones.some((t) => t.id === 'night'));
});

test('候选/参考只出安全占位：私有文件名、路径、哈希、缩略图不进入响应', async (t) => {
  const temp = await mkdtemp(path.join(tmpdir(), 'iterlight-art-candidate-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  await mkdir(path.join(temp, 'static/iterlight/art'), { recursive: true });
  await mkdir(path.join(temp, 'static/iterlight/brand'), { recursive: true });
  await mkdir(path.join(temp, 'assets/images/covers'), { recursive: true });
  await mkdir(path.join(temp, 'static/music'), { recursive: true });
  await mkdir(path.join(temp, 'layouts'), { recursive: true });
  await mkdir(path.join(temp, 'tools/cards/sources'), { recursive: true });
  await mkdir(path.join(temp, 'tools/admin/ui'), { recursive: true });
  await mkdir(path.join(temp, 'data'), { recursive: true });
  await copyFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-560.webp'), path.join(temp, 'static/iterlight/art/published-art.webp'));
  await copyFile(path.join(repoRoot, 'static/iterlight/brand/brand-mark.svg'), path.join(temp, 'static/iterlight/brand/mark.svg'));
  await copyFile(path.join(repoRoot, 'assets/images/covers/my-blog.webp'), path.join(temp, 'assets/images/covers/published-cover.webp'));
  await copyFile(path.join(repoRoot, 'assets/images/mascot.webp'), path.join(temp, 'static/music/published-cover.webp'));
  // 候选/参考：名字、目录都刻意用哨兵字符串；响应里一个都不能出现。
  await copyFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-560.webp'), path.join(temp, 'tools/cards/sources/secret-candidate-xyz.webp'));
  await copyFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-560.webp'), path.join(temp, 'tools/cards/sources/another-private-ref.webp'));
  await copyFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-560.webp'), path.join(temp, 'tools/admin/ui/ayaka-secret-legacy.webp'));
  await writeFile(path.join(temp, 'layouts/index.html'), '{{ "iterlight/art/published-art.webp" | relURL }} {{ "images/covers/published-cover.webp" | relURL }}');
  await writeFile(path.join(temp, 'data/art-assets.yaml'), [
    'version: 1',
    'assets:',
    '  - path: static/iterlight/art/published-art.webp',
    '    title: 已发布样张',
    '    category: character',
    '    tone: day',
    '    license: 测试许可',
    '  - path: tools/cards/sources/secret-candidate-xyz.webp',
    '    title: 不应被采信的候选登记',
    '    license: private',
    'candidates:',
    '  - id: private-originals',
    '    label: 原图候选',
    '    note: 仅本机保留',
    '    category: abstract',
    '    tone: day',
    '    path: prototype/private/raw-secret-original.png',
    '    file: raw-secret-original.png',
    '    thumb: /private/raw-secret-original-thumb.webp',
    '    sha256: deadbeef',
    '    previewUrl: /api/art/file?path=prototype/private/raw-secret-original.png',
    '',
  ].join('\n'));

  const overview = await artOverview(temp, { basePath: '/' });
  assert.equal(overview.assets.length, 4, '只列出已发布路径的真实文件');
  assert.deepEqual(overview.assets.map((asset) => asset.path).sort(), [
    'assets/images/covers/published-cover.webp',
    'static/iterlight/art/published-art.webp',
    'static/iterlight/brand/mark.svg',
    'static/music/published-cover.webp',
  ]);
  const serialized = JSON.stringify(overview);
  for (const sentinel of ['secret-candidate-xyz', 'another-private-ref', 'ayaka-secret-legacy', 'tools/cards/sources', 'tools/admin/ui', 'prototype/private', 'raw-secret-original']) {
    assert.equal(serialized.includes(sentinel), false, `响应不应泄露候选哨兵：${sentinel}`);
  }
  const custom = overview.candidates.find((group) => group.id === 'private-originals');
  assert.ok(custom, '清单候选只保留安全字段');
  assert.equal(custom.status, 'candidate');
  assert.equal(custom.safePlaceholder, true);
  assert.equal(custom.label, '原图候选');
  for (const forbidden of ['path', 'file', 'thumb', 'sha256', 'previewUrl']) assert.equal(custom[forbidden], undefined, `候选占位不得有 ${forbidden}`);
  const cards = overview.candidates.find((group) => group.id === 'local-card-sources');
  assert.equal(cards.count, 2);
  assert.equal(cards.path, undefined);
  assert.equal(cards.previewUrl, undefined);
  const legacy = overview.candidates.find((group) => group.id === 'legacy-admin-art');
  assert.equal(legacy.count, 1);
  assert.equal(JSON.stringify(legacy).includes('ayaka'), false);
  assert.equal(overview.summary.candidates, 2 + 1 + (custom.count ?? 0));
});

test('已发布预览白名单与只读校验：拒绝候选/数据文件/路径穿越；verify 不写盘', async () => {
  const raw = await readFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-840.webp'));
  const resolved = await resolvePublishedArtFile(repoRoot, 'static/iterlight/art/mio-day-r2-840.webp');
  assert.equal(resolved.mime, 'image/webp');
  assert.ok(resolved.abs.endsWith(path.join('static', 'iterlight', 'art', 'mio-day-r2-840.webp')));

  for (const [rel, status] of [
    ['tools/cards/sources/ayaka-03.webp', 403],
    ['data/art-assets.yaml', 403],
    ['static/iterlight/art/../../../../hugo.toml', 400],
    ['../hugo.toml', 400],
    ['static/iterlight/art/missing-file.webp', 404],
  ]) {
    await assert.rejects(() => resolvePublishedArtFile(repoRoot, rel), (error) => {
      assert.equal(error.status, status, `${rel} 应以 ${status} 拒绝`);
      return true;
    });
  }

  const buf = await readFile(path.join(repoRoot, 'static/iterlight/og-1200x630.jpg'));
  const good = await verifyArtAsset(repoRoot, {
    path: 'static/iterlight/og-1200x630.jpg', sha256: sha256(buf), bytes: buf.length, width: 1200, height: 630,
  });
  assert.equal(good.ok, true);
  assert.equal(good.unchanged, true);
  assert.equal(good.status, 'unchanged');
  assert.deepEqual(good.checks, { sha256: true, bytes: true, dimensions: true });

  const changed = await verifyArtAsset(repoRoot, {
    path: 'static/iterlight/og-1200x630.jpg', sha256: '0'.repeat(64), bytes: buf.length, width: 1200, height: 630,
  });
  assert.equal(changed.unchanged, false);
  assert.equal(changed.status, 'changed');
  assert.equal(changed.checks.sha256, false);
  assert.equal(changed.checks.bytes, true);
  assert.deepEqual(await readFile(path.join(repoRoot, 'static/iterlight/og-1200x630.jpg')), buf, '校验不修改文件');

  await assert.rejects(() => verifyArtAsset(repoRoot, { path: 'tools/cards/sources/ayaka-03.webp' }), (error) => error.status === 403);
  await assert.rejects(() => verifyArtAsset(repoRoot, {}), (error) => error.status === 400);
  assert.equal(raw.length, 118738);
});

async function startAdminOnFixture(t) {
  const temp = await mkdtemp(path.join(tmpdir(), 'iterlight-art-http-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'site');
  const state = path.join(temp, 'state');
  await mkdir(path.join(root, 'static/iterlight/art'), { recursive: true });
  await mkdir(path.join(root, 'assets/images'), { recursive: true });
  await mkdir(path.join(root, 'layouts'), { recursive: true });
  await mkdir(path.join(root, 'tools/cards/sources'), { recursive: true });
  await writeFile(path.join(root, 'hugo.toml'), 'title = "Fixture"\n');
  const image = await readFile(path.join(repoRoot, 'static/iterlight/art/mio-day-r2-560.webp'));
  await writeFile(path.join(root, 'static/iterlight/art/one.webp'), image);
  await writeFile(path.join(root, 'assets/images/two.jpg'), await readFile(path.join(repoRoot, 'assets/images/avatar.jpg')));
  await writeFile(path.join(root, 'tools/cards/sources/secret-candidate-http.webp'), image);
  await writeFile(path.join(root, 'layouts/index.html'), '<p>fixture</p>');
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Art test');
  git('config', 'user.email', 'art@example.invalid');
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
    } catch { /* 还在启动 */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `管理服务未就绪：${logs}`);
  return { base, root, image };
}

test('HTTP：art overview / file 白名单 / verify 需请求头；候选与穿越被拒', async (t) => {
  const { base, root, image } = await startAdminOnFixture(t);
  const overviewRes = await fetch(`${base}/api/art/overview`);
  assert.equal(overviewRes.status, 200);
  const overview = await overviewRes.json();
  assert.equal(overview.assets.length, 2);
  assert.equal(JSON.stringify(overview).includes('secret-candidate-http'), false);
  const one = overview.assets.find((asset) => asset.path === 'static/iterlight/art/one.webp');
  assert.equal(one.width, 560);
  assert.equal(one.height, 373);
  assert.equal(one.sha256, sha256(image));

  const fileRes = await fetch(`${base}${one.previewUrl}`);
  assert.equal(fileRes.status, 200);
  assert.equal(fileRes.headers.get('content-type'), 'image/webp');
  assert.equal(fileRes.headers.get('x-content-type-options'), 'nosniff');
  assert.deepEqual(Buffer.from(await fileRes.arrayBuffer()), image);

  assert.equal((await fetch(`${base}/api/art/file?path=${encodeURIComponent('tools/cards/sources/secret-candidate-http.webp')}`)).status, 403);
  assert.equal((await fetch(`${base}/api/art/file?path=${encodeURIComponent('../hugo.toml')}`)).status, 400);
  assert.equal((await fetch(`${base}/api/art/file?path=${encodeURIComponent('hugo.toml')}`)).status, 403);

  const noHeader = await fetch(`${base}/api/art/verify`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path: one.path }),
  });
  assert.equal(noHeader.status, 403, 'POST 校验必须有 X-Admin-Request 头');

  const verified = await fetch(`${base}/api/art/verify`, {
    method: 'POST', headers,
    body: JSON.stringify({ path: one.path, sha256: one.sha256, bytes: one.bytes, width: one.width, height: one.height }),
  });
  assert.equal(verified.status, 200);
  const result = await verified.json();
  assert.equal(result.unchanged, true);
  assert.deepEqual(await readFile(path.join(root, 'static/iterlight/art/one.webp')), image, '校验不改变仓库文件');

  const changed = await (await fetch(`${base}/api/art/verify`, {
    method: 'POST', headers, body: JSON.stringify({ path: one.path, sha256: 'f'.repeat(64), bytes: one.bytes, width: one.width, height: one.height }),
  })).json();
  assert.equal(changed.unchanged, false);
  assert.equal(changed.status, 'changed');
});
