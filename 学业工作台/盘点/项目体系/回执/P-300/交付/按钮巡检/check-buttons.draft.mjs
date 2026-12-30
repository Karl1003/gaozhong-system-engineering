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
const ROOT = path.resolve(here, '../../../../../../');
const LAB = path.join(ROOT, '应用/zones/lab');
const max = Number((process.argv[process.argv.indexOf('--max') + 1]) || 80);
const PAGES = ['物理演示.html', '化学演示.html', '生物演示.html', '数学演示.html', '模型演示.html', '全真实验室.html', '实验目录.html', '分步演示.html'];
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const fp = path.join(ROOT, rel);
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/应用/zones/lab/';

const browser = await chromium.launch();
const report = { when: new Date().toISOString(), pages: [], totals: { pages: 0, buttons: 0, clicked: 0, clickErrors: 0, pageErrors: 0, consoleErrors: 0 } };
for (const name of PAGES) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const rec = { page: name, buttons: 0, clicked: 0, clickErrors: [], errKinds: {}, pageErrors: [], consoleErrors: [], httpErrors: [], labels: [] };
  page.on('pageerror', (e) => rec.pageErrors.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') rec.consoleErrors.push(m.text().slice(0, 200)); });
  page.on('response', (r) => { if (r.status() >= 400) rec.httpErrors.push(r.status() + ' ' + r.url().replace(base, '')); });
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  try {
    await page.goto(base + name, { waitUntil: 'load', timeout: 20000 });
    await page.waitForTimeout(900);
    const countVis = () => page.evaluate(() => Array.from(document.querySelectorAll('button')).filter((b) => b.getClientRects().length > 0).length);
    const total = await countVis();
    rec.buttons = total;
    const labels = [];
    const LABEL = "(b) => ((b.getAttribute('aria-label') || b.innerText || b.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24))";
    const all = await page.evaluate((LABEL) => { const f = eval(LABEL); return Array.from(document.querySelectorAll('button')).filter((b) => b.getClientRects().length > 0).map(f); }, LABEL);
    for (const label of all.slice(0, max)) {
      // 先关掉记录本/抽屉，避免遮挡后续按钮
      await page.evaluate(() => { document.querySelectorAll('aside.open,[class*="drawer"].open,[class*="drawer"].is-open').forEach((d) => { const c = [...d.querySelectorAll('button')].find((b) => /关闭|close|×|✕/i.test((b.getAttribute('aria-label') || b.textContent || ''))); if (c) c.click(); else d.classList.remove('open', 'is-open'); }); }).catch(() => {});
      const find = () => page.evaluateHandle(([LB, lb]) => { const f = eval(LB); return Array.from(document.querySelectorAll('button')).find((x) => { if (f(x) !== lb) return false; const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); }, [LABEL, label]).then((h) => h.asElement());
      let b = await find();
      if (!b) continue;
      try { if (!(await b.isVisible())) continue; } catch (e) { continue; }
      await b.scrollIntoViewIfNeeded({ timeout: 600 }).catch(() => {});
      const inView = await b.evaluate((x) => { const r = x.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }).catch(() => false);
      if (!inView) { rec.offscreen = (rec.offscreen || 0) + 1; continue; }
      labels.push(label);
      try {
        await b.scrollIntoViewIfNeeded({ timeout: 600 }).catch(() => {});
        await b.click({ timeout: 1200 }); rec.clicked++; await page.waitForTimeout(60);
      } catch (e0) {
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(() => { document.querySelectorAll('[class*=mask],[class*=overlay],[class*=modal]').forEach((m) => { if (m.style) m.style.pointerEvents = 'none'; }); }).catch(() => {});
        b = await find();
        if (!b) { rec.gone = (rec.gone || 0) + 1; continue; }
        try { await b.click({ timeout: 1200 }); rec.clicked++; rec.retried = (rec.retried || 0) + 1; await page.waitForTimeout(60); }
        catch (e) {
          const msg = String(e).split('\n')[0].slice(0, 120);
          const kind = /Timeout/i.test(msg) ? 'timeout' : /detached|not attached|gone/i.test(msg) ? 'detached' : /not visible|outside of the viewport/i.test(msg) ? 'hidden' : 'other';
          rec.errKinds[kind] = (rec.errKinds[kind] || 0) + 1;
          let tp = 'err';
          try { tp = await b.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t ? t.tagName + '.' + String(t.className).slice(0, 36) : 'none'; }); } catch (e) {}
          rec.clickErrors.push(kind + ' | ' + label + ' :: ' + msg + ' | topmost=' + tp);
        }
      }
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
  console.log(name + ' | 按钮 ' + rec.buttons + ' | 点击 ' + rec.clicked + ' | 点击异常 ' + rec.clickErrors.length + ' ' + JSON.stringify(rec.errKinds) + ' | 页面报错 ' + rec.pageErrors.length + ' | 控制台错误 ' + rec.consoleErrors.length + ' | HTTP错误 ' + rec.httpErrors.length);
}
await browser.close();
server.close();
fs.writeFileSync(path.join(here, 'report.json'), JSON.stringify(report, null, 1));
console.log('TOTAL', JSON.stringify(report.totals));
process.exit(report.totals.pageErrors ? 1 : 0);
