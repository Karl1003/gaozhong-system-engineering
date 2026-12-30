import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const [url] = process.argv.slice(2);
if (!url) {
  console.error('用法: node a11y.mjs <url>');
  process.exit(2);
}
const edge = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: edge, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => await window.axe.run(document, { resultTypes: ['violations'] }));
  const violations = results.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length }));
  const serious = violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  console.log(JSON.stringify({ ok: serious.length === 0, violations }, null, 2));
  if (serious.length) process.exit(1);
} finally {
  await browser.close();
}