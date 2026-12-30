/* entry-smoke.mjs — 入口可达性冒烟：工作台 #labkit/full-lab → 全真实验室 iframe → 3D 三科切换
 * 用法：node entry-smoke.mjs <输出目录>
 * 输出：<输出目录>/entry-labkit.png、entry-3d-chem.png、entry-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/after-sync'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9850 + Math.floor(Math.random() * 100);
const PROFILE = path.join(os.tmpdir(), 'edge-entrysmoke-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 120000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = []; const netFailures = [];
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text); if (m.method === 'Network.loadingFailed') netFailures.push({ url: m.params.requestId, error: m.params.errorText, blocked: m.params.blockedReason || '' }); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };

await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable'); await send('Page.enable');
const requests = new Map();
ws.addEventListener('message', (ev) => { try { const m = JSON.parse(ev.data); if (m.method === 'Network.requestWillBeSent') requests.set(m.params.requestId, m.params.request.url); } catch {} });
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + '/学业工作台/应用/index.html#labkit/full-lab' });
for (let i = 0; i < 100; i++) { await sleep(250); const ready = await evaluate('document.readyState === "complete"'); if (ready) break; }
await sleep(2000);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
await sleep(400);
const report = { time: new Date().toISOString(), pageUrl: await evaluate('location.href'), frame: null, threeSubject: {}, errors: [], netFailures: [] };
report.frame = await evaluate(`(function(){ var f=document.getElementById('labkitFrame'); if(!f) return {exists:false}; return { exists:true, src:f.getAttribute('src')||'', resolved:f.src||'', hash:location.hash }; })()`);
await shot('entry-labkit');

let frameReady = false;
for (let i = 0; i < 60; i++) {
  try { frameReady = await evaluate(`(function(){ var f=document.getElementById('labkitFrame'); var w=f&&f.contentWindow; return !!(w && w.FullLabFP3D && w.document.getElementById('fl3dOpen')); })()`); } catch (e) { frameReady = false; }
  if (frameReady) break; await sleep(250);
}
report.frame.ready = frameReady;
if (frameReady) {
  await evaluate(`(function(){ var f=document.getElementById('labkitFrame'); f.contentDocument.getElementById('fl3dOpen').click(); })()`);
  await sleep(1200);
  await shot('entry-3d-chem');
  const st = async () => evaluate(`(function(){ var w=document.getElementById('labkitFrame').contentWindow; var s=w.FullLabFP3D.state(); return { subject:s.subject, open:s.open, stations:s.stations, labelStats:s.labelStats||null, curriculum: w.FullLab3DCurriculum ? w.FullLab3DCurriculum.summary() : null }; })()`);
  report.threeSubject.chem = await st();
  for (const subj of ['bio', 'phy']) {
    await evaluate(`(function(){ var w=document.getElementById('labkitFrame').contentWindow; var b=w.document.querySelector('#f3dSwitch [data-sub="${subj}"]'); if(b) b.click(); else w.FullLabFP3D.switch('${subj}'); })()`);
    await sleep(900);
    report.threeSubject[subj] = await st();
  }
  await shot('entry-3d-phy');
}
report.errors = errors; report.errorCount = errors.length;
report.netFailures = netFailures.map(f => ({ url: requests.get(f.url) || '', error: f.error, blocked: f.blocked }));
const jsErrors = errors.filter(e => !/ERR_CONNECTION_REFUSED|Failed to load resource/.test(e));
report.jsErrorCount = jsErrors.length;
report.pass = report.frame.exists && /全真实验室\.html/.test(decodeURIComponent(report.frame.src || '')) && report.frame.ready && report.threeSubject.chem && report.threeSubject.chem.open && report.threeSubject.chem.subject === 'chem' && report.threeSubject.bio.subject === 'bio' && report.threeSubject.phy.subject === 'phy' && jsErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'entry-smoke.json'), JSON.stringify(report, null, 2));
clearTimeout(timer);
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
server.close();
console.log(JSON.stringify(report, null, 2));
process.exit(report.pass ? 0 : 1);
