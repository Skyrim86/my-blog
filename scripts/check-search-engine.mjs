#!/usr/bin/env node
// 搜索排序与摘录的纯函数回归；真实构建产物的检查在 check-search.mjs。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import {
  analyzeQuery,
  createSearchEngine,
  findReaderPages,
  normalizeQuery,
} from '../assets/js/search-rank.mjs'

const fuseContext = {}
runInNewContext(readFileSync('themes/PaperMod/assets/js/fuse.basic.min.js', 'utf8'), fuseContext)
const Fuse = fuseContext.Fuse

const docs = [
  {
    title: '第 4 课 · 简单线性回归模型的假设',
    permalink: '/courses/regression-analysis/lesson-04/',
    scope: 'courses',
    section: '回归分析',
    content: '简单线性回归模型有四个基本假设。线性、独立、误差同方差和正态性是本章的主线。模型诊断也建立在线性回归假设之上。',
  },
  {
    title: '第 3 课 · 简单线性回归中的估计与预测',
    permalink: '/courses/regression-analysis/lesson-03/',
    scope: 'courses',
    section: '回归分析',
    content: '我们讨论最小二乘估计、预测区间以及回归系数的解释。估计与预测是两种不同的任务。',
  },
  {
    title: '第 1 课 · 简单线性回归',
    permalink: '/courses/regression-analysis/lesson-01/',
    scope: 'courses',
    section: '回归分析',
    content: '本课从最小二乘准则出发。拟合直线使残差平方和最小，这就是最小二乘估计。',
  },
  {
    title: '第 2 课 · 简单线性回归模型评估',
    permalink: '/courses/regression-analysis/lesson-02/',
    scope: 'courses',
    section: '回归分析',
    content: '用决定系数 R² 与均方误差评估模型。',
  },
  {
    title: '回归分析 · Regression Analysis',
    permalink: '/courses/regression-analysis/',
    scope: 'courses',
    section: '课程',
    content: '课程概览。',
  },
  {
    title: 'Linear algebra reading note',
    permalink: '/posts/linear-algebra-note/',
    scope: 'posts',
    section: '笔记',
    content: 'A note about vectors, matrices and eigenvalues.',
  },
]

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

const analyzed = analyzeQuery(' 线性  回归的假设？ ')
check(analyzed.terms.includes('线性') && analyzed.terms.includes('回归') && analyzed.terms.includes('假设'),
  '多词中文在标点、空白和虚词之间产生有效词项', JSON.stringify(analyzed))
check(!analyzed.terms.includes('的'), '有实词时不把单字虚词作为必选词项')
check(normalizeQuery('ＳＴＡＴ　５０１') === 'stat 501', '全半角与空白先归一')

const engine = createSearchEngine(docs, Fuse)
const leastSquares = engine.searchDetailed('最小 二乘')
check(leastSquares[0]?.page.permalink.endsWith('/lesson-01/'), '空格分开的“最小 二乘”命中第 1 课并排第一',
  leastSquares.map((hit) => hit.page.title).join(' | '))
check(leastSquares[0]?.coverage === 1, '多词结果报告完整词项覆盖')
check(leastSquares[0]?.snippets?.[0]?.includes('最小二乘'), '摘录保留命中的上下文',
  leastSquares[0]?.snippets?.[0] || '')

const assumptions = engine.searchDetailed('线性 回归 假设')
check(assumptions[0]?.page.permalink.endsWith('/lesson-04/'), '“线性 回归 假设”按完整覆盖和第 4 课标题胜出',
  assumptions.map((hit) => hit.page.title).join(' | '))
const estimate = engine.searchDetailed('估计 预测')
check(estimate[0]?.page.permalink.endsWith('/lesson-03/'), '“估计 预测”命中第 3 课',
  estimate.map((hit) => hit.page.title).join(' | '))
check(engine.searchDetailed('线性回归的假设')[0]?.page.permalink.endsWith('/lesson-04/'),
  '未加空格的带虚词长查询仍命中第 4 课')
check(engine.searchDetailed('简单线性回归')[0]?.page.permalink.endsWith('/lesson-01/'),
  '原样输入的标题词仍优先命中第 1 课')

const partial = engine.searchDetailed('回归 聚类')
check(partial.length > 0 && partial.slice(0, 3).every((hit) => hit.coverage < 1),
  '没有完整命中时可展示部分覆盖，且不把覆盖伪装为 1')

const engineWithOverlap = createSearchEngine([
  docs[0],
  {
    permalink: '/courses/regression-analysis/lesson-04/',
    section: '回归分析',
    title: '第 4 课 · 简单线性回归模型的假设',
    content: '误差项正态性是补充段落。',
  },
  { title: '诊断', permalink: '/notes/diagnostic/', scope: 'notes', content: '模型诊断需要检查残差。' },
], Fuse)
const merged = engineWithOverlap.searchDetailed('误差项 正态性')
check(merged.length === 1 && merged[0].page.scope === 'courses',
  '同一固定链接的两份索引合并成一条并保留页面归属')

const fuzzy = engine.searchDetailed('regresion')
check(fuzzy.length > 0, '英数拼写错误仍可经旧 Fuse 路径找回归读本')
check(engine.searchDetailed('zzqqxx').length === 0, '不存在的英数词不会凭空命中')
check(engine.searchDetailed('线性%%%').length > 0, '标点不把正常词项变成正则或空查询')
check(engine.searchDetailed('').length === 0, '空查询不返回文档')

const readerHits = findReaderPages([
  { title: '第 1 课', permalink: '/courses/r/lesson-01/', summary: '最小二乘', content: '最小二乘估计与拟合直线。' },
], '最小 二乘')
check(readerHits.length === 1 && readerHits[0].snippet.includes('最小二乘'),
  '读本内搜索共用多词规则并生成上下文')

console.log(`▸ 搜索纯函数：${passed} 项通过`)
