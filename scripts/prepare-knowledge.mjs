#!/usr/bin/env node
// Pre-build step for personal knowledge. Safe for CI (no vault): when the local
// Obsidian vault is absent it keeps the committed personal-note snapshots as-is
// and only resolves the generated chapter copies used by Hugo.
import { existsSync } from 'node:fs';
import { sync, DEFAULT_VAULT, loadRegistry, ROOT } from '../tools/knowledge/kb.mjs';
import { generate } from '../tools/knowledge/gen-links.mjs';

const reg = await loadRegistry(ROOT);
const hasVault = existsSync(DEFAULT_VAULT);
let result = null;
if (hasVault) {
  result = await sync(ROOT, DEFAULT_VAULT);
  console.log(`▸ 个人知识库：${result.notes} 篇已确认笔记，${result.concepts} 个知识点${result.warnings.length ? `（${result.warnings.length} 条安全停用/提示）` : ''}`);
  for (const w of result.warnings) console.log('  · ' + w.message);
} else if (reg.entries.length) {
  console.log('▸ 个人知识库：未发现本地 vault，沿用仓库内已确认的笔记快照（CI 模式）');
} else {
  console.log('▸ 个人知识库：尚无用户确认的笔记，保持空库');
}
const report = await generate(ROOT);
const placed = Object.values(report.chapters).reduce((n, c) => n + c.placements.length, 0);
console.log(`▸ 知识引用解析：${report.conceptIds.length} 个生效词条 → ${placed} 处（仅写 .cache/knowledge/，不改课程正文）`);
for (const a of report.ambiguous) console.log(`  ! 歧义词面「${a.surface}」已跳过自动链接：${a.ids.join(', ')}`);
