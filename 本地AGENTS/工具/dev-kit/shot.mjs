import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const [url, out, widthArg, heightArg, fullArg] = process.argv.slice(2);
if (!url || !out) {
  console.error('用法: node shot.mjs <url|file> <out.png> [width=1440] [height=900] [--full]');
  process.exit(2);
}
const width = Number(widthArg) || 1440;
const height = Number(heightArg) || 900;
const fullPage = fullArg === '--full';
const edge = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
await mkdir(path.dirname(path.resolve(out)), { recursive: true });
const browser = await chromium.launch({ executablePath: edge, headless: true });
const page = await browser.newPage({ viewport: { width, height } });
const errors = [];
const consoleErrors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
let status = 0;
try {
  const target = /^[a-z]+:\/\//i.test(url) || url.startsWith('data:') ? url : 'file:///' + path.resolve(url).replace(/\\/g, '/');
  status = (await page.goto(target, { waitUntil: 'load', timeout: 30000 }))?.status() ?? 0;
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.resolve(out), fullPage });
  console.log(JSON.stringify({ ok: errors.length === 0, url: target, out, status, width, height, fullPage, pageErrors: errors, consoleErrors: consoleErrors.slice(0, 10) }, null, 2));
} finally {
  await browser.close();
}
if (errors.length) process.exit(1);