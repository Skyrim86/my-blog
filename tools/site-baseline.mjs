#!/usr/bin/env node
// Optional browser check. Keep Playwright outside the site's dependencies.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const [url, runs = '3'] = process.argv.slice(2);
const base = new URL(url);
assert(base.pathname.endsWith('/') && /^https?:$/.test(base.protocol));
assert(Number.isInteger(+runs) && +runs > 0 && +runs <= 10);
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge' });
const cases = [
  ['', 1440, 'light'], ['', 1440, 'dark'], ['', 390, 'light'], ['', 390, 'dark'],
  ['projects/', 1440, 'light'], ['search/', 390, 'dark'], ['about/', 1440, 'dark'],
  ['quotes/', 390, 'light'],
];
const samples = [], failures = new Set();
let primary;
async function measure(path, width, tone, verify) {
  const page = await browser.newPage({
    viewport: { width, height: width < 740 ? 844 : 900 },
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  page.setDefaultTimeout(10000);
  const fail = message => failures.add([path || '/', width, tone, message].join(' '));
  page.on('pageerror', e => fail(e.message));
  page.on('response', r => { if (r.status() >= 400) fail(r.status() + ' ' + r.url()); });
  await page.addInitScript(() => {
    window.layoutShift = 0;
    new PerformanceObserver(list => {
      for (const item of list.getEntries()) if (!item.hadRecentInput) window.layoutShift += item.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  try {
    const target = new URL(path, base);
    if (tone === 'dark') target.searchParams.set('tone', tone);
    await page.goto(target.href, { waitUntil: 'load' });
    await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0, null, { timeout: 2500 }).catch(() => {});
    await page.waitForTimeout(650);
    const snapshot = await page.evaluate(() => {
      const host = document.querySelector('#room-head');
      const root = host?.shadowRoot || document;
      const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
      return {
        links: [...root.querySelectorAll('header nav a')].map(a => [a.pathname, a.textContent.trim()]),
        dark: host ? document.documentElement.dataset.theme === 'dark' : document.body.classList.contains('dark'),
        overflow: document.documentElement.scrollWidth - innerWidth,
        requests: entries.length,
        bytes: entries.reduce((sum, r) => sum + r.encodedBodySize, 0),
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null,
        load: entries[0].loadEventEnd,
        shift: +window.layoutShift.toFixed(4),
        media: entries.filter(e => ['audio','video'].includes(e.initiatorType)).length
      };
    });
    const { links, dark, overflow, media, ...values } = snapshot;
    primary ??= links;
    if (!links.length || JSON.stringify(primary) !== JSON.stringify(links)) fail('inconsistent menu');
    if (dark !== (tone === 'dark')) fail('theme');
    if (overflow > 1) fail('overflow ' + overflow);
    if (media) fail('unsolicited media');
    if (!values.fcp) fail('missing FCP');
    samples.push({ path, width, tone, ...values });
    if (!verify) return;
    const root = path ? page.locator('#room-head') : page.locator('body');
    for (const w of [320, 390, 740, 941, 1080, 1440]) {
      await page.setViewportSize({ width: w, height: 860 });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail('overflow at ' + w);
      const menu = root.locator('header nav');
      if (await menu.evaluate(el => [el, ...el.children].some(item => {
        const rect = item.getBoundingClientRect();
        return rect.left < -1 || rect.right > innerWidth + 1;
      }))) fail('menu at ' + w);
    }
    await page.setViewportSize({ width, height: 844 });
    await root.locator('header .nav-more').click();
    await root.locator('#nav-secondary:visible').waitFor();
    await page.keyboard.press('Escape');
    await root.locator('#nav-secondary').waitFor({ state: 'hidden' });
    await root.locator('header .toggle').click();
    await page.waitForFunction(wasDark => {
      const header = document.querySelector('#room-head');
      return wasDark !== (header ? document.documentElement.dataset.theme === 'dark' : document.body.classList.contains('dark'));
    }, dark);
  } finally { await page.close(); }
}
try {
  for (let round = 0; round < +runs; round++)
    for (const args of cases) await measure(...args, !round);
  const medians = cases.map(([path, width, tone]) => {
    const batch = samples.filter(x => x.path === path && x.width === width && x.tone === tone);
    const row = { path: path || '/', width, tone };
    for (const key of ['requests','bytes','fcp','load','shift']) {
      const sorted = batch.map(x => x[key]).sort((a,b) => a-b);
      row[key] = sorted[Math.floor(sorted.length / 2)];
    }
    return row;
  });
  console.log(JSON.stringify({ url, browser: browser.version(), runs: +runs, primary, medians, failures: [...failures], samples }, null, 2));
  if (failures.size) process.exitCode = 1;
} finally { await browser.close(); }
