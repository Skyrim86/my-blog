#!/usr/bin/env node
// ITERLIGHT 2.3 搜索修复的针对性回归：课程号、英文边界、显式短语、中文词、
// 别名、重合词、部分匹配门槛与高亮一致性。真实构建产物在 check-search.mjs 复核。
import {
  analyzeQuery,
  createSearchEngine,
  findHighlights,
  findReaderPages,
  highlightParts,
  matchText,
} from '../assets/js/search-rank.mjs'

let passed = 0
function check(condition, label, detail = '') {
  if (!condition) {
    console.error(`✗ ${label}${detail ? ' — ' + detail : ''}`)
    process.exitCode = 1
  } else {
    passed++
    console.log(`✓ ${label}`)
  }
}

const docs = [
  {
    title: '回归分析',
    permalink: '/courses/regression-analysis/',
    scope: 'courses',
    section: '课程目录',
    keywords: ['回归分析', 'STAT 501 · Regression Methods', 'STAT 462 · Applied Regression Analysis'],
    content: 'Penn State STAT 501 回归分析读本，涵盖最小二乘、回归分析与残差诊断。',
  },
  {
    title: '第 1 课 · 简单线性回归',
    permalink: '/courses/regression-analysis/lesson-01/',
    scope: 'courses',
    section: '回归分析',
    keywords: ['回归分析', 'STAT 501 · Regression Methods', 'STAT 462 · Applied Regression Analysis'],
    content: '从最小二乘准则出发，讨论简单线性回归模型与残差。',
  },
  {
    title: '第 2 课 · 回归诊断',
    permalink: '/courses/regression-analysis/lesson-02/',
    scope: 'courses',
    section: '回归分析',
    keywords: ['回归分析', 'STAT 501 · Regression Methods', 'STAT 462 · Applied Regression Analysis'],
    content: '残差诊断与模型评估。',
  },
  {
    title: '时间序列分析',
    permalink: '/courses/time-series-analysis/',
    scope: 'courses',
    section: '课程目录',
    keywords: ['时间序列分析', 'STAT 510: Applied Time Series Analysis — official online notes'],
    content: '时间序列分析读本，讨论自相关函数与季节模型。',
  },
  {
    title: '第 1 课 · 时间序列基础',
    permalink: '/courses/time-series-analysis/lesson-01/',
    scope: 'courses',
    section: '时间序列分析',
    keywords: ['时间序列分析', 'STAT 510: Applied Time Series Analysis — official online notes'],
    content: '样本自相关函数（ACF）用于识别时间序列结构。',
  },
  {
    title: '第 2 课 · 移动平均模型',
    permalink: '/courses/time-series-analysis/lesson-02/',
    scope: 'courses',
    section: '时间序列分析',
    keywords: ['时间序列分析', 'STAT 510: Applied Time Series Analysis — official online notes'],
    content: '偏自相关函数（PACF）与移动平均模型。',
  },
  {
    title: 'The State of statistics',
    permalink: '/posts/state-statistics/',
    scope: 'posts',
    content: 'The State of statistics: state-level statistical reports; status and statistic values.',
  },
  {
    title: 'stat command notes',
    permalink: '/notes/stat-command/',
    scope: 'notes',
    content: 'The stat command prints numbers.',
  },
  {
    title: 'regression note',
    permalink: '/notes/regression-note/',
    scope: 'notes',
    content: 'A note about regression models, not the course.',
  },
  {
    title: '最小二乘与自相关',
    permalink: '/notes/least-squares-acf/',
    scope: 'notes',
    content: '最小二乘和自相关函数是两个主题。',
  },
  {
    title: '分离汉字',
    permalink: '/notes/split-han/',
    scope: 'notes',
    content: '最 小 二 乘；自 相 关 函 数。',
  },
  {
    title: '线性模型',
    permalink: '/notes/linear-notes/',
    scope: 'notes',
    content: '线性模型中的回归检验与假设。',
  },
]

const engine = createSearchEngine(docs)
const paths = (hits) => hits.map((hit) => hit.page.permalink)
const allText = (page) => [page.title, page.summary, page.content, page.headings, (page.keywords || []).join(' '), (page.tags || []).join(' ')].filter(Boolean).join(' ')

// --- query analysis ---------------------------------------------------------
const codeQuery = analyzeQuery('STAT 501')
check(codeQuery.clauses.length === 1 && codeQuery.clauses[0].kind === 'code' && codeQuery.clauses[0].compact === 'stat501',
  'STAT 501 is parsed as one atomic course-code clause', JSON.stringify(codeQuery.clauses))
check(codeQuery.terms.includes('stat') && codeQuery.terms.includes('501'),
  'legacy term list for STAT 501 stays available for callers', JSON.stringify(codeQuery.terms))
check(analyzeQuery('"simple linear regression"').clauses.some((clause) => clause.text === 'simple linear regression' && clause.kind === 'phrase'),
  'double-quoted input becomes an explicit phrase clause')
check(analyzeQuery('"简单 线性"').clauses[0]?.text === '简单 线性',
  'Chinese quoted phrase keeps its inner spacing')

// --- exact course code ------------------------------------------------------
const stat501 = engine.searchDetailed('STAT 501')
check(stat501.length === 3 && stat501.every((hit) => hit.page.permalink.includes('/courses/regression-analysis/')),
  'STAT 501 returns only regression-analysis pages', paths(stat501).join(' | '))
check(stat501.every((hit) => hit.coverage === 1), 'STAT 501 hits report complete coverage')
check(!stat501.some((hit) => hit.page.permalink.includes('time-series-analysis') || hit.page.title.includes('stat command')),
  'STAT 501 does not include STAT 510, State, or statistics noise')
const stat510 = engine.searchDetailed('STAT 510')
check(stat510.length === 3 && stat510.every((hit) => hit.page.permalink.includes('/courses/time-series-analysis/')),
  'STAT 510 returns only time-series-analysis pages', paths(stat510).join(' | '))
check(engine.searchDetailed('stat501').some((hit) => hit.page.permalink === '/courses/regression-analysis/'),
  'compact STAT501 spelling still resolves the STAT 501 course alias')

// --- English word boundary, case, prefix, plural ---------------------------
const stat = engine.searchDetailed('stat')
check(stat.length > 0 && stat.every((hit) => !hit.page.permalink.includes('state-statistics')),
  'stat does not match state/statistics by pure substring', paths(stat).join(' | '))
check(stat.some((hit) => hit.page.permalink === '/notes/stat-command/'), 'stat matches the standalone token')
check(stat.every((hit) => findHighlights(allText(hit.page), 'stat').length > 0),
  'every stat hit has a real word-boundary highlight')
check(engine.searchDetailed('StAt').some((hit) => hit.page.permalink === '/notes/stat-command/'),
  'Latin matching is case-insensitive')
check(engine.searchDetailed('statistical').some((hit) => hit.page.permalink === '/posts/state-statistics/'),
  'statistical matches its whole token')
check(engine.searchDetailed('statistics').some((hit) => hit.page.permalink === '/posts/state-statistics/'),
  'statistics matches its whole token')
const state = engine.searchDetailed('state')
check(state.some((hit) => hit.page.permalink === '/posts/state-statistics/') &&
    state.every((hit) => findHighlights(allText(hit.page), 'state').length > 0),
  'state matches whole-token State and never statistics', paths(state).join(' | '))
check(matchText('The State of statistics', 'stat').coverage === 0 && matchText('The State of statistics', 'stat').phrase === false,
  'matchText applies the same word-boundary rule as the ranking engine')
const prefix = engine.searchDetailed('regres')
check(prefix.some((hit) => hit.page.permalink === '/notes/regression-note/'),
  'a prefix of at least five letters may match a longer word (regres → regression)',
  paths(prefix).join(' | '))
check(engine.searchDetailed('statis').some((hit) => hit.page.permalink === '/posts/state-statistics/'),
  'longer prefix statis → statistics stays available')
check(!engine.searchDetailed('sta').some((hit) => hit.page.permalink === '/posts/state-statistics/'),
  'short prefixes (sta) do not match state/statistics')
check(engine.searchDetailed('regression').some((hit) => hit.page.permalink === '/notes/regression-note/'),
  'whole English words still match after adding boundaries')

// --- Chinese words, phrases and word fallback -------------------------------
const least = engine.searchDetailed('最小二乘')
check(least.length > 0 && least.every((hit) => hit.page.content.includes('最小二乘')),
  '最小二乘 only returns pages containing the contiguous Chinese phrase', paths(least).join(' | '))
check(!least.some((hit) => hit.page.permalink === '/notes/split-han/'),
  'split Chinese characters do not satisfy 最小二乘')
check(least[0].page.permalink === '/notes/least-squares-acf/' || least[0].page.permalink === '/courses/regression-analysis/',
  '最小二乘 ranks a wording/description match first', paths(least).join(' | '))
const acf = engine.searchDetailed('自相关函数')
check(acf.length > 0 && acf.every((hit) => hit.page.content.includes('自相关函数')),
  '自相关函数 only returns pages containing the phrase', paths(acf).join(' | '))
check(!acf.some((hit) => hit.page.permalink === '/notes/split-han/'),
  'split characters do not satisfy 自相关函数')
const spaced = engine.searchDetailed('最小 二乘')
check(spaced.length > 0 && spaced.every((hit) => hit.page.content.includes('最小二乘')),
  'space-separated 最小 二乘 still resolves to phrase pages', paths(spaced).slice(0, 4).join(' | '))
const fallback = engine.searchDetailed('线性回归的假设')
check(fallback.length > 0 && fallback[0].page.permalink === '/notes/linear-notes/',
  'when no literal phrase exists, its segmented words are required together', paths(fallback).join(' | '))
const quoted = engine.searchDetailed('"最小二乘"')
check(quoted.length > 0 && quoted.every((hit) => hit.page.content.includes('最小二乘')),
  'quoted Chinese phrase resolves to phrase matches')
const quotedMiss = engine.searchDetailed('"最小二乘和自相关"')
check(quotedMiss.length > 0 && quotedMiss.every((hit) => hit.page.content.includes('最小二乘和自相关')),
  'quoted phrase does not degrade to a loose AND when it exists', paths(quotedMiss).join(' | '))

// --- partial coverage gate ---------------------------------------------------
const partial = engine.searchDetailed('回归 聚类')
check(partial.length > 0 && partial.slice(0, 5).every((hit) => hit.coverage === 0.5),
  'without a complete hit, partial coverage may still be shown', paths(partial).slice(0, 3).join(' | '))
check(engine.searchDetailed('回归 聚类 不存在的词').length === 0,
  'a partial query below the 50% coverage gate is dropped')
check(engine.searchDetailed('回归 聚类').every((hit) => hit.coverage < 1),
  'partial matching never claims complete coverage')

// --- alias and keyword matches ----------------------------------------------
const alias = engine.searchDetailed('Regression Methods')
check(alias.length === 3 && alias.every((hit) => hit.page.permalink.includes('/courses/regression-analysis/')),
  'keyword alias Regression Methods resolves the regression reader', paths(alias).join(' | '))
const aliasCode = engine.searchDetailed('STAT 462')
check(aliasCode.length === 3 && aliasCode.every((hit) => hit.page.permalink.includes('/courses/regression-analysis/')),
  'STAT 462 keyword alias resolves the regression reader', paths(aliasCode).join(' | '))
const tsaAlias = engine.searchDetailed('Applied Time Series Analysis')
check(tsaAlias.length === 3 && tsaAlias.every((hit) => hit.page.permalink.includes('/courses/time-series-analysis/')),
  'Applied Time Series Analysis keyword alias resolves the TSA reader', paths(tsaAlias).join(' | '))

// --- no results and overlapping terms ---------------------------------------
check(engine.searchDetailed('zzqqxx').length === 0, 'a nonexistent word returns no results')
check(engine.searchDetailed('   ').length === 0, 'a blank query returns no results')
const overlap = analyzeQuery('最小二乘 二乘')
check(overlap.clauses.length === 2, 'overlapping query terms stay distinct clauses')
const overlapRanges = findHighlights('最小二乘估计', overlap)
check(overlapRanges.length === 1 && overlapRanges[0].start === 0 && overlapRanges[0].end === 4,
  'overlapping terms produce one merged highlight range', JSON.stringify(overlapRanges))
check(JSON.stringify(highlightParts('最小二乘估计', overlap).filter((part) => part.mark).map((part) => part.text)) === '["最小二乘"]',
  'overlapping highlight parts do not duplicate characters')
const repeated = highlightParts('stat state stat', 'stat stat').filter((part) => part.mark).map((part) => part.text)
check(JSON.stringify(repeated) === '["stat","stat"]', 'repeated terms highlight each real token once', JSON.stringify(repeated))

// --- highlights follow the same boundary rules ------------------------------
check(findHighlights('The State of statistics', 'stat').length === 0,
  'stat highlights nothing in state/statistics')
check(JSON.stringify(findHighlights('The State of statistics', 'statistics')) === '[{"start":13,"end":23}]',
  'statistics highlights the whole matching token', JSON.stringify(findHighlights('The State of statistics', 'statistics')))
const statPhrase = highlightParts('A STAT 501 course about State and Statistics', 'STAT 501')
check(statPhrase.filter((part) => part.mark).map((part) => part.text).join('|') === 'STAT 501',
  'STAT 501 highlights the course code only', JSON.stringify(statPhrase))
const nfkc = highlightParts('ＳＴＡＴ　５０１ 指南', 'STAT 501').filter((part) => part.mark).map((part) => part.text)
check(JSON.stringify(nfkc) === '["ＳＴＡＴ　５０１"]', 'highlight maps NFKC-normalized matches back to original text', JSON.stringify(nfkc))
const prefixMark = highlightParts('Regression models', 'regres').filter((part) => part.mark).map((part) => part.text)
check(JSON.stringify(prefixMark) === '["Regression"]', 'prefix highlight covers the whole matched word', JSON.stringify(prefixMark))
const wordFallback = highlightParts('线性模型中的回归检验与假设', '线性 回归的假设').filter((part) => part.mark).map((part) => part.text)
check(JSON.stringify(wordFallback) === '["线性","回归","假设"]',
  'word-level fallback highlights the words that actually matched', JSON.stringify(wordFallback))
check(findHighlights('偏自相关', '自相关函数', false).length === 0,
  'a phrase-tier hit does not highlight 偏自相关 as if it were a 自相关函数 match')
check(findHighlights('偏自相关', '自相关函数').length > 0,
  'word-level highlight fallback stays available when explicitly enabled')
const spacedMark = highlightParts('最小二乘准则', '最小 二乘').filter((part) => part.mark).map((part) => part.text)
check(JSON.stringify(spacedMark) === '["最小二乘"]', 'space-separated words merge into one adjacent highlight', JSON.stringify(spacedMark))

// --- readers share the same rules -------------------------------------------
const readerStat = findReaderPages(docs, 'stat')
check(readerStat.length > 0 && readerStat.every((page) => !page.permalink.includes('state-statistics')),
  'reader token search applies the same word-boundary rule')
const reader501 = findReaderPages(docs, 'STAT 501')
check(reader501.length === 3 && reader501.every((page) => page.permalink.includes('/courses/regression-analysis/')),
  'reader search never returns State/Statistics noise for STAT 501')
const readerLeast = findReaderPages(docs, '最小 二乘')
check(readerLeast.length > 0 && readerLeast[0].snippet.includes('最小二乘'),
  'reader search keeps space-separated Chinese snippets usable')
const readerAcf = findReaderPages(docs, '自相关函数')
check(readerAcf.length > 0 && readerAcf.every((page) => page.matchType === 'clauses'),
  'reader hits expose the phrase/word match tier needed for honest highlighting')

console.log(`▸ 搜索修复专项：${passed} 项通过${process.exitCode ? '，存在失败' : ''}`)
