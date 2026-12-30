/* audit-lab-pages.mjs — 各科演示页 1440/390 运行态体检（真实 Edge headless）
 * 用法：node audit-lab-pages.mjs <应用根> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const APP = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = rel.startsWith('zones/toolbox/') ? path.join(APP, 'desktop', 'build', 'web-runtime', rel) : path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-lab-audit-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1000', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const PAGES = ['物理演示.html', '化学演示.html', '生物演示.html', '数学演示.html', '模型演示.html', '全真实验室.html', '演示总台.html', '实验目录.html'];
const WIDTHS = [{ w: 1440, h: 1000, name: 'desktop' }, { w: 390, h: 844, name: 'mobile' }];
const report = { pages: {}, errors: {} };
for (const page of PAGES) {
  report.pages[page] = {};
  for (const vp of WIDTHS) {
    events.exceptions.length = 0; events.consoleErrors.length = 0; events.logErrors.length = 0;
    await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: vp.w < 500 });
    await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(page) });
    for (let i = 0; i < 80; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
    await sleep(900);
    const info = await evaluate(`(function(){
      var txt = document.body ? document.body.innerText : '';
      var clipped = [];
      document.querySelectorAll('main button, main a, main h1, main h2').forEach(function(el){
        var r = el.getBoundingClientRect();
        if (r.width > 0 && (r.right > window.innerWidth + 2 || r.left < -2)) clipped.push((el.id || el.className || el.tagName) + '@' + Math.round(r.left) + '..' + Math.round(r.right));
      });
      return { title: document.title, bodyChars: txt.length, h1: (document.querySelector('h1') || {}).textContent || '',
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1, clipped: clipped.slice(0, 6),
        modelBar: !!document.querySelector('[data-ldb="model-bar"]'), phyBar: !!document.querySelector('[data-ldb="phy-bar"]'),
        fullBar: !!document.querySelector('[data-ldb="fulllab-bar"]'), visibleTabs: document.querySelectorAll('button.subtab, .tab, .model-chip').length };
    })()`);
    info.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
    info.clean = info.errors.exceptions.length === 0 && info.errors.consoleErrors.length === 0 && info.errors.logErrors.length === 0;
    report.pages[page][vp.name] = info;
  }
}
report.summary = { pages: PAGES.length, overflow: [], clipped: [], dirty: [] };
for (const page of PAGES) for (const vp of ['desktop', 'mobile']) {
  const x = report.pages[page][vp];
  if (x.overflowX) report.summary.overflow.push(page + ':' + vp);
  if (x.clipped.length) report.summary.clipped.push(page + ':' + vp + ':' + x.clipped.join(','));
  if (!x.clean) report.summary.dirty.push(page + ':' + vp);
}
fs.writeFileSync(path.join(OUT, 'lab-pages-audit.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
