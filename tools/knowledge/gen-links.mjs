#!/usr/bin/env node
// Build-time, lazy knowledge-reference resolver.
//
// The canonical chapter files in course-chapters/ are NEVER modified. Given the
// active personal concepts (compiled from confirmed note blocks) this writes an
// ephemeral copy under .cache/knowledge/chapters/ with at most ONE reference per
// concept per chapter, placed at its first meaningful occurrence in ordinary
// academic prose. Hugo reads that generated copy when concepts exist; when no
// concepts are active it always reads the raw original, so removal degrades to
// plain text from the very next build even if stale cache files exist.
//
// Matching is deterministic:
//   * a surface is a concept title or one of its aliases;
//   * if one surface means two different active concepts it is never auto-linked;
//   * headings, learning objectives, exercises/solutions, tables, blockquotes,
//     captions, code, math, existing links and protected shortcode regions are
//     excluded from placement;
//   * ASCII surfaces require non-alphanumeric boundaries (AR ≠ ARIMA);
//   * the first eligible occurrence in reading order wins, longest surface on ties.
import { readFile, writeFile, readdir, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, resolve, dirname, basename, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CACHE = '.cache/knowledge';

const OBJECTIVE_RE = /^(?:学习目标|学习目的|本课目标|本章目标|本节目标|学习要点|learning\s+objectives?|objectives?)\s*$/i;
const EXERCISE_RE = /^(?:练习|习题|作业|思考题|解答|参考答案|题解|exercises?|solutions?|problems?|practice)\b/i;
// Paired shortcode blocks whose inner prose (exercise prompts, solutions, data
// tables, etc.) must never receive a knowledge link. One-line shortcodes such
// as reader-figure are already protected by tokenizeInline().
const PAIRED_SKIP_SHORTCODES = new Set(['reader-exercise']);
const PROTECTED_BLOCK_KINDS = /(?:kind|class)\s*=\s*["'](?:Proof|Example|Remark|Counterexample|Algorithm|Note)["']/i;

function normalize(surface) {
  return String(surface).normalize('NFKC').trim().toLowerCase();
}
function isAsciiAlnum(ch) { return /[a-z0-9]/i.test(ch || ''); }
function cjkLength(s) { return [...s].filter(c => /[\u3400-\u9fff]/u.test(c)).length; }
function makePlaceholder(index) { return '\uE000'; }

/** Build the active surface map and ambiguity list from compiled concepts. */
export function buildSurfaceIndex(concepts) {
  const surfaceMap = new Map(); // normalized -> Set(concept ids), retaining display surfaces
  for (const c of concepts) {
    const names = [c.title, ...(c.aliases || [])];
    for (const raw of names) {
      const surface = String(raw || '').trim();
      if (!surface) continue;
      if ([...surface].length < 2) continue;
      if (cjkLength(surface) === 0 && surface.length < 3) continue; // ignore tiny Latin acronym aliases
      const key = normalize(surface);
      if (!surfaceMap.has(key)) surfaceMap.set(key, { keys: new Set(), displays: new Set() });
      surfaceMap.get(key).keys.add(c.id);
      surfaceMap.get(key).displays.add(surface);
    }
  }
  const surfaces = [];
  const ambiguous = [];
  for (const [key, info] of surfaceMap) {
    if (info.keys.size > 1) {
      ambiguous.push({ surface: [...info.displays].sort((a, b) => b.length - a.length)[0], key, ids: [...info.keys].sort() });
      continue;
    }
    const id = [...info.keys][0];
    // Prefer the longest surface if normalization collapses two spellings of the same concept.
    const display = [...info.displays].sort((a, b) => b.length - a.length || a.localeCompare(b))[0];
    surfaces.push({ id, key, display });
  }
  surfaces.sort((a, b) => b.display.length - a.display.length || a.display.localeCompare(b.display));
  return { surfaces, ambiguous };
}

/** Split a Markdown inline line into plain vs protected chunks. Protected chunks
 * are never searched or modified. */
export function tokenizeInline(line) {
  const chunks = [];
  const protectedRe = [
    /\{\{[<%][\s\S]*?[>%]\}\}/y,
    /`+[^`]*?`+/y,
    /\$\$[^$]*?\$\$/y,
    /\$(?!\$)(?:\\.|[^$\\])+?\$/y,
    /!\[[^\]]*\]\([^)]*\)/y,
    /\[[^\]]*\]\([^)]*\)/y,
    /\[[^\]]*\]\[[^\]]*\]/y,
    /<[^>\n]+>/y,
  ];
  let plain = '';
  let i = 0;
  function flush() { if (plain) { chunks.push({ protected: false, text: plain }); plain = ''; } }
  while (i < line.length) {
    let matched = null;
    // Backslash escape protects the escaped character only.
    if (line[i] === '\\' && i + 1 < line.length) {
      plain += line.slice(i, i + 2); i += 2; continue;
    }
    for (const re of protectedRe) {
      re.lastIndex = i;
      const m = re.exec(line);
      if (m && m[0].length) { matched = m[0]; break; }
    }
    if (matched) { flush(); chunks.push({ protected: true, text: matched }); i += matched.length; }
    else { plain += line[i++]; }
  }
  flush();
  return chunks;
}

function indexOfSurface(haystack, needle, from = 0) {
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();
  let pos = h.indexOf(n, from);
  while (pos >= 0) {
    const before = haystack[pos - 1] || '';
    const after = haystack[pos + needle.length] || '';
    const okBefore = !isAsciiAlnum(needle[0]) || !isAsciiAlnum(before);
    const okAfter = !isAsciiAlnum(needle[needle.length - 1]) || !isAsciiAlnum(after);
    if (okBefore && okAfter) return pos;
    pos = h.indexOf(n, pos + 1);
  }
  return -1;
}

/** Find candidate matches in one eligible line. Returns spans in raw character offsets. */
function candidatesInLine(line, index) {
  const chunks = tokenizeInline(line);
  const candidates = [];
  let rawOffset = 0;
  for (const chunk of chunks) {
    if (!chunk.protected) {
      for (const s of index.surfaces) {
        const pos = indexOfSurface(chunk.text, s.display);
        if (pos < 0) continue;
        const start = rawOffset + pos;
        const end = start + s.display.length;
        candidates.push({ conceptId: s.id, surface: chunk.text.slice(pos, pos + s.display.length), start, end });
      }
    }
    rawOffset += chunk.text.length;
  }
  return candidates;
}

/** Transform chapter Markdown. Returns { text, placements, warnings }. */
export function injectReferences(markdown, concepts) {
  const index = buildSurfaceIndex(concepts);
  const firstPlacement = new Map(); // conceptId -> placement (chapter-wide)
  const warnings = [];
  if (!index.surfaces.length) return { text: markdown, placements: [], warnings };
  for (const a of index.ambiguous) warnings.push(`歧义词面「${a.surface}」同时对应 ${a.ids.join(', ')}，已跳过自动链接`);
  const eol = markdown.includes('\r\n') ? '\r\n' : '\n';
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  let fence = '';
  let inMath = false;
  let skipSectionLevel = 0; // >0 while inside an excluded section
  const regionStack = []; // shortcode regions; {name, skip}
  const info = { skipped: 0, bySection: 0, protectedRegions: 0 };

  function regionSkipping() { return regionStack.some(r => r.skip); }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (fenceMatch && fenceMatch[1].startsWith(fence)) fence = '';
      continue;
    }
    if (fenceMatch) { fence = fenceMatch[1]; continue; }
    if (/^\s*\$\$\s*$/.test(line)) { inMath = !inMath; continue; }
    if (inMath) continue;

    // Track Hugo shortcode regions that wrap content (never the one-line refs).
    const scOpen = line.match(/\{\{[<%]\s*([a-zA-Z0-9_-]+)([^}]*?)[>%]\}\}/);
    if (scOpen) {
      const name = scOpen[1];
      if (!PAIRED_SKIP_SHORTCODES.has(name)) {
        // reader-block is allowed unless it is a proof/example/remark wrapper.
        if (name === 'reader-block' && PROTECTED_BLOCK_KINDS.test(scOpen[2])) regionStack.push({ name, skip: true });
        else if (name === 'reader-block') regionStack.push({ name, skip: false });
      } else if (!new RegExp('\\{\\{[<%]\\s*/' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[>%]\\}\\}').test(line)) {
        regionStack.push({ name, skip: true });
      }
    }
    // closing shortcode: pop matching region
    const scClose = line.match(/\{\{[<%]\s*\/([a-zA-Z0-9_-]+)\s*[>%]\}\}/);
    if (scClose) {
      if (regionStack.length && regionStack[regionStack.length - 1].name === scClose[1]) regionStack.pop();
      // Never process a line that is purely a shortcode closer.
      if (/^\s*\{\{[<%]\s*\/[a-zA-Z0-9_-]+\s*[>%]\}\}\s*$/.test(line)) continue;
    }
    if (/^\s*\{\{[<%]/.test(line) && !scOpen) continue;

    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const level = heading[1].length;
      if (skipSectionLevel && level <= skipSectionLevel) skipSectionLevel = 0;
      if (OBJECTIVE_RE.test(heading[2].replace(/[*_`]/g, '').trim()) || EXERCISE_RE.test(heading[2].replace(/[*_`]/g, '').trim())) {
        skipSectionLevel = level;
      }
      continue;
    }
    if (skipSectionLevel || regionSkipping()) { info.bySection++; continue; }
    if (!line.trim()) continue;
    if (/^\s*(?:>|\||<!--|<\/?[A-Za-z])/.test(line)) { info.skipped++; continue; }
    if (/^\s*\[[^\]]+\]:\s/.test(line)) { info.skipped++; continue; }

    const rawCandidates = candidatesInLine(line, index).filter(c => !firstPlacement.has(c.conceptId));
    if (!rawCandidates.length) continue;
    // One occurrence per concept on this line: earliest start, then longest surface.
    rawCandidates.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || a.conceptId.localeCompare(b.conceptId));
    const earliestPerConcept = new Map();
    for (const c of rawCandidates) if (!earliestPerConcept.has(c.conceptId)) earliestPerConcept.set(c.conceptId, c);
    const candidates = [...earliestPerConcept.values()].sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start) || a.conceptId.localeCompare(b.conceptId));
    // Keep non-overlapping spans across different concepts.
    const accepted = [];
    for (const c of candidates) {
      if (accepted.some(a => c.start < a.end && c.end > a.start)) continue;
      accepted.push(c);
    }
    accepted.sort((a, b) => b.start - a.start);
    let next = line;
    for (const c of accepted) {
      const rawSurface = next.slice(c.start, c.end);
      next = next.slice(0, c.start) + `{{< concept-ref "${c.conceptId}" >}}${rawSurface}{{< /concept-ref >}}` + next.slice(c.end);
      firstPlacement.set(c.conceptId, { id: c.conceptId, surface: rawSurface, line: i + 1 }); // line numbers stay pre-insertion
    }
    lines[i] = next;
  }
  if (inMath) warnings.push('数学块未闭合，链接解析按安全方式跳过后续行');
  const placements = [...firstPlacement.values()];
  return { text: lines.join(eol), placements, warnings, stats: info };
}

async function listChapters(root) {
  const dir = join(root, 'course-chapters');
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const reader = entry.name;
    const sub = join(dir, reader);
    for (const f of await readdir(sub, { withFileTypes: true })) {
      if (f.isFile() && f.name.endsWith('.md')) out.push({ reader, slug: f.name.slice(0, -3), rawPath: join(sub, f.name) });
    }
  }
  out.sort((a, b) => (a.reader + '/' + a.slug).localeCompare(b.reader + '/' + b.slug));
  return out;
}

export async function generate(root = ROOT) {
  const conceptsPath = join(root, 'data/concepts.json');
  let concepts = [];
  try { concepts = JSON.parse(await readFile(conceptsPath, 'utf8')); } catch { concepts = []; }
  if (!Array.isArray(concepts)) throw new Error('data/concepts.json must be an array');
  const cacheDir = join(root, CACHE);
  await rm(cacheDir, { recursive: true, force: true });
  const chapters = await listChapters(root);
  const report = { schema: 1, generatedAt: new Date().toISOString(), conceptIds: concepts.map(c => c.id).sort(), chapters: {}, ambiguous: buildSurfaceIndex(concepts).ambiguous };
  if (!concepts.length) {
    await mkdir(cacheDir, { recursive: true });
    await writeFile(join(cacheDir, 'placements.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    return report;
  }
  for (const ch of chapters) {
    const raw = await readFile(ch.rawPath, 'utf8');
    const result = injectReferences(raw, concepts);
    const key = `${ch.reader}/${ch.slug}`;
    const output = join(cacheDir, 'chapters', ch.reader, `${ch.slug}.md`);
    if (result.placements.length) {
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, result.text, 'utf8');
    }
    report.chapters[key] = { placements: result.placements, warnings: result.warnings, rawSha256: createHash('sha256').update(raw).digest('hex') };
  }
  await writeFile(join(cacheDir, 'placements.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  generate(ROOT).then(report => {
    const count = Object.values(report.chapters).reduce((n, c) => n + c.placements.length, 0);
    console.log(`▸ 知识引用解析：${report.conceptIds.length} 个生效词条，${Object.keys(report.chapters).length} 章，放置 ${count} 处（≤ 每章每词条 1 处）`);
    for (const [key, c] of Object.entries(report.chapters)) {
      for (const p of c.placements) console.log(`  · ${key} → ${p.id}「${p.surface}」line ${p.line}`);
      for (const w of c.warnings) console.log(`  ! ${key}: ${w}`);
    }
    for (const a of report.ambiguous) console.log(`  ! 歧义跳过：「${a.surface}」→ ${a.ids.join(', ')}`);
  }).catch(err => { console.error('✗ ' + err.message); process.exit(1); });
}
