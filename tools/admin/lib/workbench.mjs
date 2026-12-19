// 「行间 · 校勘台」库务各模块的状态（纯读，不写盘）。
//
// 全空的功能不删除入口 / API / 脚本，只在侧栏与面板顶部明确标「未启用（样张阶段）」。
// 状态按磁盘清单现算，所以以后 root 补回内容时界面自动恢复为已启用，不需要改前端判断。
import fs from 'node:fs/promises';
import path from 'node:path';

function parseJson(text) {
  if (typeof text !== 'string' || text.trim() === '') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function parseDeckCount(text) {
  const raw = String(text ?? '');
  const meaningful = raw.replace(/^\s*#.*$/gm, '').trim();
  if (meaningful === '[]') return { state: 'empty', count: 0 };
  if (!meaningful) return { state: 'unknown', count: 0 };
  const count = meaningful.split(/\r?\n/).filter((line) => /^-\s+\S/.test(line)).length;
  return { state: count ? 'present' : 'unknown', count };
}

export function parseCardsCount(text) {
  const data = parseJson(text);
  if (!data) return 0;
  if (Array.isArray(data)) return data.length;
  if (data && Array.isArray(data.cards)) return data.cards.length;
  return 0;
}

export function parseArrayCount(text) {
  const data = parseJson(text);
  if (Array.isArray(data)) return data.length;
  if (data && Array.isArray(data.tracks)) return data.tracks.length;
  if (data && Array.isArray(data.items)) return data.items.length;
  return 0;
}

// 纯函数：输入各清单原文（字符串或 null），输出各模块状态。
export function featureStatusesFromSources(sources = {}) {
  const deck = parseDeckCount(sources.deckRaw);
  const cards = parseCardsCount(sources.mathCardsRaw) + parseCardsCount(sources.csCardsRaw);
  const notes = parseArrayCount(sources.notesRaw);
  const concepts = parseArrayCount(sources.conceptsRaw);
  const music = parseArrayCount(sources.musicRaw);

  const make = ({ id, label, tab, count, source, emptyNote, activeNote, kind = '未启用' }) => {
    const enabled = count > 0;
    return {
      id,
      label,
      tab,
      count,
      enabled,
      state: enabled ? 'active' : 'empty',
      badge: enabled ? String(count) : kind,
      kind: enabled ? 'active' : kind,
      source,
      note: enabled ? activeNote : emptyNote,
    };
  };

  return {
    deck: make({
      id: 'deck',
      label: '收藏库',
      tab: 'deck',
      count: deck.count,
      source: 'data/home-cards.yaml',
      activeNote: `data/home-cards.yaml 共 ${deck.count} 张卡片。`,
      emptyNote: 'data/home-cards.yaml 为空（[]）：首页收藏卡片组未启用（样张阶段）。入口、API 与脚本入口保留；空清单不触发 Python / Pillow 体检。',
    }),
    cards: make({
      id: 'cards',
      label: '卡片库',
      tab: 'cards',
      count: cards,
      source: 'data/math-toolbox.json / data/cs-toolbox.json',
      activeNote: `数学库 / CS 库共 ${cards} 张卡片。`,
      emptyNote: '数学库 / CS 库卡片清单为空：卡片库未启用（样张阶段）。入口与 API 保留，未删除能力。',
    }),
    notes: make({
      id: 'notes',
      label: '学习笔记',
      tab: 'notes',
      count: notes,
      source: 'data/notebook.json',
      activeNote: `data/notebook.json 已收录 ${notes} 篇笔记。`,
      emptyNote: 'data/notebook.json 为空（本机未配置可用的学习笔记库）：学习笔记未启用。入口与 API 保留，仍可刷新或导入 Markdown。',
    }),
    concepts: make({
      id: 'concepts',
      label: '知识库',
      tab: 'concepts',
      count: concepts,
      source: 'data/concepts.json',
      activeNote: `data/concepts.json 共 ${concepts} 个知识点。`,
      emptyNote: 'data/concepts.json 尚未收录知识点：知识库未启用。入口与 API 保留，可到笔记页确认收录。',
    }),
    music: make({
      id: 'music',
      label: '昼夜歌单',
      tab: 'music',
      count: music,
      source: 'data/music.json',
      activeNote: `data/music.json 共 ${music} 首曲目。`,
      emptyNote: 'data/music.json 歌单为空：昼夜歌单未启用（样张阶段）。入口与 API 保留，仍可添加曲目并保存。',
    }),
  };
}

async function readText(repoRoot, rel, file = fs) {
  try {
    return await file.readFile(path.join(repoRoot, rel), 'utf8');
  } catch {
    return null;
  }
}

export async function readWorkbenchStatus(repoRoot, file = fs) {
  const [deckRaw, mathCardsRaw, csCardsRaw, notesRaw, conceptsRaw, musicRaw] = await Promise.all([
    readText(repoRoot, 'data/home-cards.yaml', file),
    readText(repoRoot, 'data/math-toolbox.json', file),
    readText(repoRoot, 'data/cs-toolbox.json', file),
    readText(repoRoot, 'data/notebook.json', file),
    readText(repoRoot, 'data/concepts.json', file),
    readText(repoRoot, 'data/music.json', file),
  ]);
  return {
    generatedAt: new Date().toISOString(),
    features: featureStatusesFromSources({ deckRaw, mathCardsRaw, csCardsRaw, notesRaw, conceptsRaw, musicRaw }),
  };
}
