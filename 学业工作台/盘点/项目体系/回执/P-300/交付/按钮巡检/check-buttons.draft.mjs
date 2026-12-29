#!/usr/bin/env node
// 按钮巡检草案（Playwright + 内置静态服务器）
// 用法：node check-buttons.draft.mjs [--max 80]
// 做：逐页打开 8 个实验室页面 → 逐个点击可见按钮 → 记录 点击异常 / 页面报错 / 控制台错误 → 写 report.json
// 不改任何产品文件；只读页面。
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(here, '../../../../../../应用/zones/lab');
const max = Number((process.argv[process.argv.indexOf('--max') + 1]) || 80);
const PAGES = ['物理演示.html', '化学演示.html', '生物演示.html', '数学演示.html', '模型演示.html', '全真实验室.html', '实验目录.html', '分步演示.html'];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const fp = path.join(LAB, rel);
  if (!fp.startsWith(LAB) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';

const browser = await chromium.launch();
const report = { when: new Date().toISOString(), pages: [], totals: { pages: 0, buttons: 0, clicked: 0, clickErrors: 0, pageErrors: 0, consoleErrors: 0 } };
for (const name of PAGES) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const rec = { page: name, buttons: 0, clicked: 0, clickErrors: [], pageErrors: [], consoleErrors: [], labels: [] };
  page.on('pageerror', (e) => rec.pageErrors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') rec.consoleErrors.push(m.text().slice(0, 200)); });
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  try {
    await page.goto(base + name, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(900);
    const btns = await page.$$('button');
    const vis = [];
    for (const b of btns) { try { if (await b.isVisible()) vis.push(b); } catch (e) {} }
    rec.buttons = vis.length;
    const labels = [];
    for (const b of vis.slice(0, max)) {
      let label = '';
      try { label = (await b.getAttribute('aria-label')) || (await b.innerText()) || (await b.textContent()) || ''; label = label.trim().replace(/\s+/g, ' ').slice(0, 24); } catch (e) {}
      labels.push(label);
      try { await b.click({ timeout: 1200 }); rec.clicked++; await page.waitForTimeout(60); } catch (e) { rec.clickErrors.push(label + ' :: ' + String(e).split('\n')[0].slice(0, 120)); }
      // 弹窗/遮罩可能挡住后续按钮：按 Esc 尝试关闭
      await page.keyboard.press('Escape').catch(() => {});
    }
    rec.labels = labels;
  } catch (e) {
    rec.pageErrors.push('GOTO: ' + String(e).slice(0, 200));
  }
  await page.close();
  report.pages.push(rec);
  report.totals.pages++; report.totals.buttons += rec.buttons; report.totals.clicked += rec.clicked;
  report.totals.clickErrors += rec.clickErrors.length; report.totals.pageErrors += rec.pageErrors.length; report.totals.consoleErrors += rec.consoleErrors.length;
  console.log(name + ' | 按钮 ' + rec.buttons + ' | 点击 ' + rec.clicked + ' | 点击异常 ' + rec.clickErrors.length + ' | 页面报错 ' + rec.pageErrors.length + ' | 控制台错误 ' + rec.consoleErrors.length);
}
await browser.close();
server.close();
fs.writeFileSync(path.join(here, 'report.json'), JSON.stringify(report, null, 1));
console.log('TOTAL', JSON.stringify(report.totals));
process.exit(report.totals.pageErrors ? 1 : 0);
