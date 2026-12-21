const { chromium } = require("../../../prototype/node_modules/playwright-core");
const path = require("path");
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.EDGE_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto("file:///" + path.resolve(__dirname, "og-source.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.resolve(__dirname, "../../static/iterlight/og-1200x630.jpg"), type: "jpeg", quality: 90 });
  await browser.close();
})();
