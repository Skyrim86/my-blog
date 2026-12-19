#!/usr/bin/env node
// 内容日期与首页最近更新。
//
// 两类问题都会让构建、链接检查和 JSON-LD 语法检查全绿：
//   · content adapter 生成的课程页没有日期 —— sitemap 没有 lastmod，页面没有
//     datePublished，首页「最近更新」的 Lastmod > 0 过滤会直接略过它们；
//   · 日期写进了 map 顶层而不是 AddPage 的 dates 子表 —— Hugo 静默忽略，
//     页面仍是 0001-01-01。
// 这里对构建产物做结果级断言：课程页全部有 lastmod，首页确实列出了最新日期的内容。
//
// 用法：node scripts/check-content-dates.mjs [输出目录]     默认 public
// 退出码：0 = 通过；1 = 有缺失或首页未跟上
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT =
  process.argv
    .slice(2)
    .find((arg) => !arg.startsWith('--') && !/\.(exe|cmd|mjs|cjs|js)$/i.test(arg)) || 'public';

if (!existsSync(OUT)) {
  console.error(`✗ 找不到输出目录 ${OUT}，先跑一次构建（hugo --minify --gc）`);
  process.exit(1);
}

const errors = [];
const sitemapPath = join(OUT, 'sitemap.xml');
const homePath = join(OUT, 'index.html');
if (!existsSync(sitemapPath)) errors.push('sitemap.xml 没生成');
if (!existsSync(homePath)) errors.push('首页 index.html 没生成');
if (errors.length) {
  console.error('✗ ' + errors.join('；'));
  process.exit(1);
}

const sitemap = readFileSync(sitemapPath, 'utf8');
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => {
  const block = match[1];
  return {
    loc: (block.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '',
    lastmod: (block.match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '',
  };
});
const courses = entries.filter((entry) => /\/courses\//.test(entry.loc));
const missing = courses.filter((entry) => !entry.lastmod || /\b0001\b/.test(entry.lastmod));
if (missing.length) {
  errors.push(`${missing.length} 个课程页缺少有效 lastmod，例如 ${missing[0].loc}`);
}

const dated = courses.filter((entry) => entry.lastmod && !/\b0001\b/.test(entry.lastmod));
const latest = dated.map((entry) => entry.lastmod.slice(0, 10)).sort().at(-1);
if (!latest) {
  errors.push('没有可比较的课程日期');
} else {
  const homepage = readFileSync(homePath, 'utf8');
  // 2026-12-19：首页改为行间学社的编辑式章节索引；课程章入口在 #ix-courses。
  // 继续从真实产物读取链接，确保最新课程内容仍被首页列出。
  const recent = homepage.match(/<section[^>]*id=["']?ix-courses["']?[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  const hrefs = [...recent.matchAll(/href=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/g)].map((match) => match[1] || match[2] || match[3]);
  const paths = new Set(
    hrefs
      .map((href) => {
        try {
          return new URL(href, 'https://skyrim86.github.io').pathname;
        } catch {
          return '';
        }
      })
      .filter(Boolean)
  );
  const newest = dated.filter((entry) => entry.lastmod.slice(0, 10) === latest && !entry.loc.endsWith('/materials/'));
  if (!newest.length) {
    errors.push(`最新课程日期 ${latest} 没有可展示的内容页`);
  } else if (!newest.some((entry) => paths.has(new URL(entry.loc).pathname))) {
    errors.push(`首页最近更新没有列出 ${latest} 的课程内容（候选 ${newest.length} 个）`);
  }
}

if (errors.length) {
  console.error('▸ 内容日期与首页最近更新');
  for (const error of errors) console.error('  ✗ ' + error);
  process.exit(1);
}
console.log('▸ 内容日期与首页最近更新');
console.log(`  · sitemap：${entries.length} 条，课程页 ${courses.length} 条，全部有有效 lastmod`);
console.log(`  · 最新课程日期 ${latest}，首页最近更新已列出对应内容`);
console.log('✓ 内容日期贯通：无零值/缺失，最新内容已进入首页');
