// Automated tests for the personal-notes knowledge pipeline. All notes under
// tests/fixtures/knowledge are explicitly labelled test data, never real user
// learning notes; tests copy them into an isolated temp vault.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { confirmEntry, sync, check, compile, aliasEntry, removeEntry, parseNoteWithMarkers, loadRegistry } from '../kb.mjs';
import { injectReferences, buildSurfaceIndex } from '../gen-links.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FIXTURE = join(ROOT, 'tests', 'fixtures', 'knowledge');
const NOTE_REL = 'Study/Statistics/TEST_ONLY_Time_Series_Notes.md';

async function workspace() {
  const dir = await mkdtemp(join(tmpdir(), 'kb-test-'));
  await mkdir(join(dir, 'root', 'data'), { recursive: true });
  await mkdir(join(dir, 'root', 'course-chapters', 'demo'), { recursive: true });
  await writeFile(join(dir, 'root', 'data', 'knowledge-registry.json'), JSON.stringify({ schema_version: 1, entries: [] }, null, 2));
  await writeFile(join(dir, 'root', 'data', 'concepts.json'), '[]\n');
  await writeFile(join(dir, 'root', 'data', 'notebook.json'), '[]\n');
  await cp(join(FIXTURE, 'vault'), join(dir, 'vault'), { recursive: true });
  return { dir, root: join(dir, 'root'), vault: join(dir, 'vault'), cleanup: () => rm(dir, { recursive: true, force: true }) };
}

const quote = '我确认把这段自己整理的学习笔记收入个人知识库。';

test('CLI confirm passes --vault through and writes only the isolated KB_ROOT', async () => {
  const w = await workspace();
  try {
    const output = execFileSync(process.execPath, [
      join(ROOT, 'tools', 'knowledge', 'kb.mjs'), 'confirm',
      '--vault', w.vault, '--note', NOTE_REL, '--id', 'tsa-cli-confirm',
      '--title', '自相关函数', '--quote', quote, '--json',
    ], {
      env: { ...process.env, KB_ROOT: w.root }, encoding: 'utf8',
    });
    const payload = JSON.parse(output);
    assert.equal(payload.ok, true);
    assert.equal(payload.notes, 1);
    assert.equal(payload.concepts, 1);
    const registry = await loadRegistry(w.root);
    assert.equal(registry.entries[0].id, 'tsa-cli-confirm');
    const concepts = JSON.parse(await readFile(join(w.root, 'data', 'concepts.json'), 'utf8'));
    assert.equal(concepts[0].title, '自相关函数');
    // The note really was written in the isolated copy, not the real vault.
    const raw = await readFile(join(w.vault, NOTE_REL), 'utf8');
    assert.ok(raw.includes('<!-- kb:tsa-cli-confirm -->'));
  } finally { await w.cleanup(); }
});

test('only an explicitly marked callout becomes a confirmed concept; text is reused verbatim', async () => {
  const w = await workspace();
  try {
    const notePath = join(w.vault, NOTE_REL);
    const before = await readFile(notePath, 'utf8');
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF', '自相关'] });
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-pacf', title: '偏自相关函数', quote, aliases: ['PACF'] });
    const concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    const notes = JSON.parse(await readFile(join(w.root, 'data/notebook.json'), 'utf8'));
    assert.deepEqual(concepts.map(c => c.id), ['tsa-autocorrelation', 'tsa-pacf']);
    assert.equal(notes.length, 1);
    const c = concepts[0];
    assert.equal(c.title, '自相关函数');
    assert.equal(c.anchor, 'tsa-autocorrelation');
    assert.match(c.body, /二阶矩/);
    assert.deepEqual(c.aliases, ['ACF', '自相关']);
    // Unselected summary/ordinary paragraphs are never turned into cards.
    assert.ok(!concepts.some(x => x.title.includes('测试说明')));
    const after = await readFile(notePath, 'utf8');
    assert.ok(after.includes('<!-- kb:tsa-autocorrelation -->'));
    assert.ok(after.includes('<!-- kb:tsa-pacf -->'));
    assert.notEqual(before, after);
    assert.equal((await check(w.root, w.vault)).ok, true);
  } finally { await w.cleanup(); }
});

test('refuses to record a concept without real user confirmation words', async () => {
  const w = await workspace();
  try {
    await assert.rejects(
      confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-acf', title: '自相关函数', quote: '   ' }),
      err => err.code === 'KB_UNCONFIRMED',
    );
    assert.equal(JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8')).length, 0);
  } finally { await w.cleanup(); }
});

test('link placement: first meaningful occurrence, not objectives/math/code, max one per concept per chapter', async () => {
  const w = await workspace();
  try {
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-pacf', title: '偏自相关函数', quote, aliases: ['PACF'] });
    const concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    const chapter = [
      '## 学习目标', '', '- 理解自相关函数与偏自相关函数。', '',
      '## 1.1 平稳性', '', '公式 $\\rho(k)=\\mathrm{ACF}(k)$ 与 `PACF` 都只是符号。', '',
      '自相关函数（ACF）刻画同一序列不同滞后的线性相关；ACF 在后续再次出现。', '',
      '偏自相关函数在控制中间滞后后度量剩余相关。PACF 再次出现。', '',
      '## 练习', '', '练习：求自相关函数。', '',
    ].join('\n');
    const out = injectReferences(chapter, concepts);
    assert.equal(out.placements.length, 2);
    const acf = out.placements.find(p => p.id === 'tsa-autocorrelation');
    const pacf = out.placements.find(p => p.id === 'tsa-pacf');
    assert.equal(acf.line, 9);
    assert.equal(pacf.line, 11);
    assert.ok(out.text.includes('{{< concept-ref "tsa-autocorrelation" >}}自相关函数{{< /concept-ref >}}（ACF）'));
    // Objective list, math and code are untouched.
    assert.ok(out.text.includes('- 理解自相关函数与偏自相关函数。'));
    assert.ok(out.text.includes('$\\rho(k)=\\mathrm{ACF}(k)$'));
    assert.ok(out.text.includes('`PACF`'));
    // Subsequent occurrences are plain text.
    assert.equal((out.text.match(/\{\{< concept-ref "tsa-autocorrelation" >\}\}/g) || []).length, 1);
    assert.equal((out.text.match(/\{\{< concept-ref "tsa-pacf" >\}\}/g) || []).length, 1);
    assert.ok(out.text.includes('ACF 在后续再次出现'));
    assert.ok(out.text.includes('PACF 再次出现'));
    // Raw input string is untouched (immutability).
    assert.ok(!chapter.includes('concept-ref'));
  } finally { await w.cleanup(); }
});

test('ASCII boundaries and ambiguous aliases are handled safely', async () => {
  const w = await workspace();
  try {
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-ar', title: '自回归模型', quote, aliases: ['AR 模型', '平稳序列'] });
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-ma', title: '移动平均模型', quote, aliases: ['MA 模型', '平稳序列'] });
    let concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    let idx = buildSurfaceIndex(concepts);
    assert.ok(idx.ambiguous.some(a => a.key === '平稳序列' && a.ids.length === 2));
    assert.ok(!idx.surfaces.some(s => s.key === '平稳序列'));
    const md = '这是 AR 模型。ARIMA 不是 AR。自回归模型再次出现。平稳序列不应自动链接。MA 模型首次出现。';
    const out = injectReferences(md, concepts);
    assert.equal(out.placements.length, 2);
    assert.ok(out.text.includes('{{< concept-ref "tsa-ar" >}}AR 模型{{< /concept-ref >}}'));
    assert.ok(out.text.includes('ARIMA 不是 AR'));
    assert.ok(out.text.includes('平稳序列不应自动链接'));
    assert.ok(out.warnings.some(x => x.includes('歧义词面')));
    // Make one concept's alias unique again -> it links normally.
    await aliasEntry(w.root, 'tsa-ma', [], ['平稳序列']);
    await sync(w.root, w.vault);
    concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    const out2 = injectReferences('平稳序列现在只属于自回归模型。', concepts);
    assert.equal(out2.placements.length, 1);
    assert.equal(out2.placements[0].id, 'tsa-ar');
  } finally { await w.cleanup(); }
});

test('renaming the note block keeps the stable ID and updates the title; deleting it removes links safely', async () => {
  const w = await workspace();
  try {
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    const notePath = join(w.vault, NOTE_REL);
    let raw = await readFile(notePath, 'utf8');
    raw = raw.replace('> [!definition] 自相关函数', '> [!definition] 自相关函数（ACF）');
    await writeFile(notePath, raw);
    const result = await sync(w.root, w.vault);
    assert.equal(result.warnings.length, 0);
    const concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    assert.equal(concepts.length, 1);
    assert.equal(concepts[0].id, 'tsa-autocorrelation');
    assert.equal(concepts[0].anchor, 'tsa-autocorrelation');
    assert.equal(concepts[0].title, '自相关函数（ACF）');
    const linked = injectReferences('今天学习自相关函数（ACF）与自相关函数。', concepts);
    assert.equal(linked.placements.length, 1);
    assert.equal(linked.placements[0].id, 'tsa-autocorrelation');
    // Delete the note itself -> its concepts and note snapshot deactivate.
    await rm(notePath);
    const deleted = await sync(w.root, w.vault);
    assert.ok(deleted.warnings.some(x => x.code === 'KB_NOTE_MISSING'));
    assert.equal(JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8')).length, 0);
    assert.equal(JSON.parse(await readFile(join(w.root, 'data/notebook.json'), 'utf8')).length, 0);
    // Restore note, then remove only the marker -> safe deactivation, registry kept.
    await cp(join(FIXTURE, 'vault'), w.vault, { recursive: true });
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    raw = (await readFile(notePath, 'utf8')).replace('<!-- kb:tsa-autocorrelation -->\n', '');
    await writeFile(notePath, raw);
    const missing = await sync(w.root, w.vault);
    assert.ok(missing.warnings.some(x => x.code === 'KB_BLOCK_MISSING'));
    assert.equal(JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8')).length, 0);
    assert.equal((await loadRegistry(w.root)).entries.length, 1);
  } finally { await w.cleanup(); }
});

test('check rejects tampered snapshots and unconfirmed registry entries', async () => {
  const w = await workspace();
  try {
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    const reg = await loadRegistry(w.root);
    reg.entries[0].confirmed.quote = '';
    await writeFile(join(w.root, 'data/knowledge-registry.json'), JSON.stringify(reg, null, 2));
    const res = await check(w.root, w.vault);
    assert.equal(res.ok, false);
    assert.ok(res.errors.some(e => e.code === 'KB_UNCONFIRMED'));
    // restore valid registry but tamper compiled body -> must fail drift check
    reg.entries[0].confirmed.quote = quote;
    await writeFile(join(w.root, 'data/knowledge-registry.json'), JSON.stringify(reg, null, 2));
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    const cs = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    cs[0].body += '（被篡改）';
    await writeFile(join(w.root, 'data/concepts.json'), JSON.stringify(cs, null, 2));
    const res2 = await check(w.root, w.vault);
    assert.equal(res2.ok, false);
    assert.ok(res2.errors.some(e => e.code === 'KB_NOTE_DRIFT'));
  } finally { await w.cleanup(); }
});

test('ASCII aliases honour word boundaries so ACFX / XACF are not linked', async () => {
  const w = await workspace();
  try {
    await confirmEntry({ root: w.root, vault: w.vault, note: NOTE_REL, id: 'tsa-autocorrelation', title: '自相关函数', quote, aliases: ['ACF'] });
    const concepts = JSON.parse(await readFile(join(w.root, 'data/concepts.json'), 'utf8'));
    const out = injectReferences('ACFX 与 XACF 都不是这里的 ACF；单独出现的 ACF 才是。', concepts);
    assert.equal(out.placements.length, 1);
    assert.equal(out.placements[0].surface, 'ACF');
    assert.ok(out.text.includes('ACFX 与 XACF 都不是这里的 {{< concept-ref "tsa-autocorrelation" >}}ACF{{< /concept-ref >}}；'));
  } finally { await w.cleanup(); }
});

test('fixture is clearly marked test data and never part of the real vault', async () => {
  const raw = await readFile(join(FIXTURE, 'vault', NOTE_REL), 'utf8');
  assert.match(raw, /测试数据/);
  assert.match(raw, /不是用户的学习成果/);
  assert.match(raw, /demo: true/);
  const parsed = parseNoteWithMarkers(NOTE_REL, raw);
  assert.equal(parsed.demo, true);
  assert.ok(parsed.markers.size === 0);
});
