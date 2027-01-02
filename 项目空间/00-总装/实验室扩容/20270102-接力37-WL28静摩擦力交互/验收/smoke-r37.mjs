import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const RESULT_DIR = path.join(OUT, 'result');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(RESULT_DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 15100 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r37-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1200', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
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
const shotTo = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(150); try { if (await evaluate('document.readyState') === 'complete') break; } catch {} } };
const setViewport = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
const setMedia = (v) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: v }] });
let navSeq = 0;
const go = async (file, suffix, waitMs) => {
  const [q, h] = suffix.split('#');
  const url = BASE + '/zones/lab/' + encodeURIComponent(file) + q + (q.includes('?') ? '&' : '?') + '_=' + (++navSeq) + (h ? '#' + h : '');
  await send('Page.navigate', { url });
  await waitReady();
  await sleep(waitMs);
};
const setRange = async (id, value) => { await evaluate(`(function(){ var el=document.getElementById(${JSON.stringify(id)}); el.value=${JSON.stringify(String(value))}; el.dispatchEvent(new Event('input',{bubbles:true})); return el.value; })()`); await sleep(220); };
const readMetrics = async () => evaluate(`(function(){ var g=function(id){ var el=document.getElementById(id); return el?el.textContent.trim():null; }; return { F:g('frMF'), N:g('frMN'), Fmax:g('frMFmax'), Fk:g('frMFk'), fric:g('frMFric'), a:g('frMA'), state:g('frMState'), surface:g('frMSurface'), side:g('frState'), count:g('frCount'), rows:document.querySelectorAll('#frRows tr').length, msg:g('frSaveMsg'), run:g('frRun'), getState:window.PhyFriction.getState() }; })()`);
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await setMedia('no-preference');
await setViewport(1440, 1200);

const initial = {};
await go('物理演示.html', '?base=coldlight&theme=day#friction', 1700);
initial.tab = await evaluate(`({ on:document.querySelector('.subtab[data-phy].on')?.dataset.phy, hash:location.hash, display:getComputedStyle(document.getElementById('phy-friction')).display, model:window.PhyFrictionModel?.VERSION, view:!!window.PhyFriction, canvas:!!document.getElementById('frCanvas') })`);
initial.metrics = await readMetrics();
initial.sticky = await evaluate(`(function(){ var el=document.getElementById('labSticky'); if(!el) return {missing:true}; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return { parentIsBody:el.parentElement===document.body, position:cs.position, w:Math.round(r.width), h:Math.round(r.height), left:Math.round(r.left), top:Math.round(r.top), cls:el.className, aria:el.getAttribute('aria-label') }; })()`);
assert(initial.tab.on === 'friction' && initial.tab.display !== 'none' && initial.tab.view, '初始 #friction 路由失败：' + JSON.stringify(initial.tab));
assert(initial.metrics.F === '6.00 N' && initial.metrics.N === '19.60 N' && initial.metrics.Fmax === '9.80 N' && initial.metrics.Fk === '6.86 N' && initial.metrics.fric === '6.00 N' && initial.metrics.state === '静止' && initial.metrics.a === '0.00 m·s⁻²', '默认指标不正确：' + JSON.stringify(initial.metrics));
assert(initial.sticky.missing !== true && initial.sticky.parentIsBody && initial.sticky.position === 'fixed' && initial.sticky.w <= 200 && initial.sticky.h <= 44, '便签必须为 body 级 fixed 悬浮小胶囊：' + JSON.stringify(initial.sticky));
await shotTo('r37-friction-1440.png');

const states = {};
await setRange('frF', 9.8);
states.critical = await readMetrics();
assert(states.critical.state === '临界' && states.critical.fric === '9.80 N' && states.critical.a === '0.00 m·s⁻²', 'F=9.8 临界态错误：' + JSON.stringify(states.critical));
await setRange('frF', 9.9);
states.kinetic = await readMetrics();
assert(states.kinetic.state === '滑动' && states.kinetic.fric === '6.86 N' && states.kinetic.a === '1.52 m·s⁻²', 'F=9.9 滑动态错误：' + JSON.stringify(states.kinetic));
await evaluate(`(function(){ document.getElementById('frCanvas').focus(); document.getElementById('frCanvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); return true; })()`);
await sleep(220);
states.keyRight = await readMetrics();
assert(states.keyRight.F === '10.00 N' && states.keyRight.state === '滑动', '画布 ArrowRight 未把 F 调到 10.0：' + JSON.stringify(states.keyRight));
await evaluate(`(function(){ document.getElementById('frCanvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); return true; })()`);
await sleep(220);
states.keyLeft = await readMetrics();
assert(states.keyLeft.F === '9.90 N', '画布 ArrowLeft 未把 F 调回 9.9：' + JSON.stringify(states.keyLeft));

await evaluate(`(function(){ document.querySelector('[data-fr-surface="ice"]').click(); return true; })()`);
await sleep(260);
states.ice = await readMetrics();
assert(states.ice.surface === '冰面' && states.ice.Fk === '1.57 N' && states.ice.fric === '1.57 N' && states.ice.state === '滑动' && states.ice.a === '4.17 m·s⁻²', '冰面切换后 f_k/a 错误：' + JSON.stringify(states.ice));
await shotTo('r37-friction-ice-slide-1440.png');

await evaluate(`(function(){ document.getElementById('frRecord').click(); return true; })()`);
await sleep(250);
states.recorded = await readMetrics();
assert(states.recorded.count === '1 组' && states.recorded.rows === 1, '记录一组后测量表未更新：' + JSON.stringify(states.recorded));

await evaluate(`(function(){ document.getElementById('frReset').click(); return true; })()`);
await sleep(260);
states.reset = await readMetrics();
assert(states.reset.state === '静止' && states.reset.F === '6.00 N' && states.reset.surface === '木板' && states.reset.getState.trials === 1 && states.reset.count === '1 组', '复位未恢复默认条件（应保留测量记录）：' + JSON.stringify(states.reset));

await setRange('frF', 9.8);
await evaluate(`(function(){ document.getElementById('frRecord').click(); return true; })()`);
await sleep(180);
await setRange('frF', 9.9);
await evaluate(`(function(){ document.getElementById('frRecord').click(); return true; })()`);
await sleep(220);
await evaluate(`(function(){ document.getElementById('frSave').click(); return true; })()`);
await sleep(400);
states.saved = await evaluate(`(function(){ var nb=window.LabNotebook&&window.LabNotebook.list?window.LabNotebook.list():[]; var br=window.LabDataBridge&&window.LabDataBridge.records3D?window.LabDataBridge.records3D():[]; return { nbCount:nb.length, nbLast:nb[nb.length-1]||null, brCount:br.length, brLast:br[0]||null, msg:document.getElementById('frSaveMsg').textContent, count:document.getElementById('frCount').textContent }; })()`);
assert(states.saved.nbCount >= 1 && states.saved.brCount >= 1 && states.saved.brLast.source === 'phy-friction' && states.saved.brLast.stationId === 'mech', '保存未写入记录本与全真数据桥：' + JSON.stringify(states.saved));
const nbRaw = await evaluate(`localStorage.getItem('labV2:notebook') || localStorage.getItem('labV2.notebook') || localStorage.getItem('notebook') || ''`);
states.saved.storageProbe = nbRaw.slice(0, 80);

await evaluate(`(function(){ document.getElementById('frCsv').click(); return true; })()`);
await sleep(300);

const scan = {};
await evaluate(`(function(){ window.__frBlob=null; var o=URL.createObjectURL; URL.createObjectURL=function(b){ window.__frBlob=b; return o.call(URL,b); }; document.getElementById('frRun').click(); return true; })()`);
await sleep(650);
scan.running = await evaluate(`(function(){ var s=window.PhyFriction.getState(); return { sweeping:s.sweeping, F:s.F, btn:document.getElementById('frRun').textContent.trim(), pressed:document.getElementById('frRun').getAttribute('aria-pressed') }; })()`);
await evaluate(`(function(){ document.getElementById('frRun').click(); return true; })()`);
await sleep(300);
scan.paused = await readMetrics();
assert(scan.running.sweeping === true && scan.running.pressed === 'true' && /暂停/.test(scan.running.btn), '自动扫描未启动：' + JSON.stringify(scan.running));
assert(scan.paused.getState.sweeping === false, '自动扫描暂停失败：' + JSON.stringify(scan.paused.getState));

await setViewport(390, 844);
await go('物理演示.html', '?base=coldlight&theme=day#friction', 1600);
const narrow = {};
narrow.metrics = await readMetrics();
narrow.layout = await evaluate(`(function(){ var d=document.documentElement, b=document.body; var cv=document.getElementById('frCanvas'); var r=cv.getBoundingClientRect(); var sec=document.getElementById('phy-friction').getBoundingClientRect(); return { clientWidth:d.clientWidth, scrollWidth:d.scrollWidth, bodyScrollWidth:b.scrollWidth, canvas:{ w:Math.round(r.width), h:Math.round(r.height), top:Math.round(r.top) }, section:{ w:Math.round(sec.width) }, cssH:getComputedStyle(cv).height }; })()`);
assert(narrow.layout.scrollWidth <= narrow.layout.clientWidth + 1 && narrow.layout.bodyScrollWidth <= narrow.layout.clientWidth + 1, '390 横向溢出：' + JSON.stringify(narrow.layout));
assert(narrow.layout.canvas.w <= 390 && narrow.layout.canvas.h === 520, '390 画布未按窄屏布局：' + JSON.stringify(narrow.layout));
await shotTo('r37-friction-390.png');
report.suites.narrow = narrow;

await setViewport(1440, 1200);
await setMedia('reduce');
await go('物理演示.html', '?base=coldlight&theme=day#friction', 1600);
const reduce = {};
await evaluate(`(function(){ window.__rafN=0; var o=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=function(cb){ window.__rafN++; return o(cb); }; document.getElementById('frRun').click(); return true; })()`);
await sleep(650);
reduce.afterRun = await readMetrics();
reduce.rafN = await evaluate('window.__rafN');
reduce.btn = await evaluate(`document.getElementById('frRun').textContent.trim()`);
assert(reduce.afterRun.F === '25.00 N' && reduce.afterRun.state === '滑动' && reduce.afterRun.getState.sweeping === false && reduce.rafN === 0, 'reduce 自动扫描应直接跳到 25 N 且不启动 rAF：' + JSON.stringify({ afterRun: reduce.afterRun, rafN: reduce.rafN }));
await shotTo('r37-friction-reduce-1440.png');
report.suites.reduce = reduce;

report.suites.initial = initial;
report.suites.states = states;
report.suites.scan = scan;
report.errors = events;
report.pass = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'r37-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, initial: initial.metrics.state, sticky: initial.sticky, critical: states.critical.state, kinetic: states.kinetic.state, ice: { f: states.ice.fric, a: states.ice.a }, saved: { nb: states.saved.nbCount, br: states.saved.brCount, src: states.saved.brLast && states.saved.brLast.source, st: states.saved.brLast && states.saved.brLast.stationId }, scan: scan.running, narrow: narrow.layout, reduce: { F: reduce.afterRun.F, state: reduce.afterRun.state, rafN: reduce.rafN }, errors: events }, null, 2));
try { ws.close(); } catch {}
edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
