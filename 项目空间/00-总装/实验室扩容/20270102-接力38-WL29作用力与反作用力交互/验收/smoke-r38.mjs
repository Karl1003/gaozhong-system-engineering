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
const PORT = 15500 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r38-' + Date.now());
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
const shotClip = async (selector, name) => { const c = await evaluate(`(function(){ var r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x:r.left+window.scrollX, y:r.top+window.scrollY, width:r.width, height:r.height }; })()`); const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: c.x, y: c.y, width: c.width, height: c.height, scale: 1 }, captureBeyondViewport: true }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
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
const focusModule = async () => { await evaluate(`(function(){ var el=document.getElementById('phy-newton3'); var y=el.getBoundingClientRect().top+window.scrollY-86; window.scrollTo(0,y); return y; })()`); await sleep(320); };
const readMetrics = async () => evaluate(`(function(){ var g=function(id){ var el=document.getElementById(id); return el?el.textContent.trim():null; }; return { F:g('n3MF'), A:g('n3MAreading'), B:g('n3MBreading'), diff:g('n3MDiff'), a:g('n3MA'), state:g('n3MState'), dir:g('n3MDir'), model:g('n3MModel'), pill:g('n3State'), caption:g('n3Caption'), count:g('n3Count'), rows:document.querySelectorAll('#n3Rows tr').length, msg:g('n3SaveMsg'), run:g('n3Run'), getState:window.PhyNewton3.getState() }; })()`);
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await setMedia('no-preference');
await setViewport(1440, 1200);

const initial = {};
await go('物理演示.html', '?base=coldlight&theme=day#newton3', 1700);
initial.tab = await evaluate(`({ on:document.querySelector('.subtab[data-phy].on')?.dataset.phy, hash:location.hash, display:getComputedStyle(document.getElementById('phy-newton3')).display, model:window.PhyNewton3Model?.VERSION, view:!!window.PhyNewton3, canvas:!!document.getElementById('n3Canvas') })`);
initial.metrics = await readMetrics();
initial.sticky = await evaluate(`(function(){ var el=document.getElementById('labSticky'); if(!el) return {missing:true}; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return { parentIsBody:el.parentElement===document.body, position:cs.position, w:Math.round(r.width), h:Math.round(r.height), left:Math.round(r.left), top:Math.round(r.top), cls:el.className, aria:el.getAttribute('aria-label') }; })()`);
assert(initial.tab.on === 'newton3' && initial.tab.display !== 'none' && initial.tab.view && initial.tab.model === '1.0.0', '初始 #newton3 路由失败：' + JSON.stringify(initial.tab));
assert(initial.metrics.F === '6.00 N' && initial.metrics.A === '6.00 N' && initial.metrics.B === '6.00 N' && initial.metrics.diff === '0.00 N' && initial.metrics.a === '0.00 m·s⁻²' && initial.metrics.state === '静止' && initial.metrics.dir === 'A 拉 B 向左 · B 拉 A 向右', '默认指标不正确：' + JSON.stringify(initial.metrics));
assert(initial.sticky.missing !== true && initial.sticky.parentIsBody && initial.sticky.position === 'fixed' && initial.sticky.w <= 200 && initial.sticky.h <= 44, '便签必须为 body 级 fixed 悬浮小胶囊：' + JSON.stringify(initial.sticky));
await focusModule();
await shotTo('r38-newton3-1440.png');

const states = {};
await evaluate(`(function(){ document.querySelector('[data-n3-state="uniform"]').click(); return true; })()`);
await sleep(220);
await setRange('n3F', 8.5);
states.uniform = await readMetrics();
assert(states.uniform.state === '匀速' && states.uniform.a === '0.00 m·s⁻²' && states.uniform.A === '8.50 N' && states.uniform.B === '8.50 N' && states.uniform.diff === '0.00 N' && states.uniform.getState.mode === 'uniform', '匀速 8.5 N 状态错误：' + JSON.stringify(states.uniform));

await evaluate(`(function(){ document.querySelector('[data-n3-state="accelerating"]').click(); return true; })()`);
await sleep(220);
await setRange('n3F', 3.5);
states.accelerating = await readMetrics();
states.phaseA = states.accelerating.getState.phase;
await sleep(360);
states.phaseB = (await readMetrics()).getState.phase;
assert(states.accelerating.state === '加速' && states.accelerating.a === '2.00 m·s⁻²' && states.accelerating.A === '3.50 N' && states.accelerating.B === '3.50 N' && states.accelerating.diff === '0.00 N' && states.accelerating.getState.mode === 'accelerating', '加速 3.5 N 状态错误：' + JSON.stringify(states.accelerating));
assert(states.phaseA !== states.phaseB, '加速状态 rAF 位移动画未推进：' + states.phaseA + ' → ' + states.phaseB);
await shotTo('r38-newton3-accelerate-1440.png');

await evaluate(`(function(){ document.getElementById('n3Canvas').focus(); document.getElementById('n3Canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); return true; })()`);
await sleep(220);
states.keyRight = await readMetrics();
assert(states.keyRight.F === '3.60 N' && states.keyRight.A === '3.60 N' && states.keyRight.B === '3.60 N', '画布 ArrowRight 未把 F 调到 3.6：' + JSON.stringify(states.keyRight));
await evaluate(`(function(){ document.getElementById('n3Canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',bubbles:true})); return true; })()`);
await sleep(220);
states.pageUp = await readMetrics();
assert(states.pageUp.F === '4.60 N', '画布 PageUp 未把 F 调到 4.6：' + JSON.stringify(states.pageUp));
await evaluate(`(function(){ document.getElementById('n3Canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'1',bubbles:true})); return true; })()`);
await sleep(220);
states.keyStatic = await readMetrics();
assert(states.keyStatic.state === '静止' && states.keyStatic.a === '0.00 m·s⁻²' && states.keyStatic.F === '4.60 N', '画布按键 1 未切到静止：' + JSON.stringify(states.keyStatic));

await evaluate(`(function(){ document.getElementById('n3Canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true})); return true; })()`);
await sleep(240);
states.zero = await readMetrics();
assert(states.zero.F === '0.00 N' && states.zero.A === '0.00 N' && states.zero.B === '0.00 N' && states.zero.diff === '0.00 N' && states.zero.dir === '无拉力（F = 0）' && states.zero.caption.includes('同时产生、同时消失'), 'F=0 边界错误：' + JSON.stringify(states.zero));
await shotTo('r38-newton3-zero-1440.png');

await evaluate(`(function(){ var cv=document.getElementById('n3Canvas'); var r=cv.getBoundingClientRect(); var L=window.PhyNewton3Model.layoutFor(r.width,r.height); var tr=window.PhyNewton3Model.stageTrack(L.stage); var x=r.left+tr.x0+(tr.x1-tr.x0)*0.7; var y=r.top+L.stage.y+L.stage.h/2; cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:1,bubbles:true})); cv.dispatchEvent(new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:1,bubbles:true})); return true; })()`);
await sleep(260);
states.dragged = await readMetrics();
assert(states.dragged.F === '7.00 N' && states.dragged.A === '7.00 N' && states.dragged.B === '7.00 N', '画布拖动改拉力 70% 未得 7.00 N：' + JSON.stringify(states.dragged));

await evaluate(`(function(){ document.querySelector('[data-n3-state="accelerating"]').click(); return true; })()`);
await sleep(180);
await setRange('n3F', 4.2);
await evaluate(`(function(){ document.getElementById('n3Record').click(); return true; })()`);
await sleep(200);
await evaluate(`(function(){ document.querySelector('[data-n3-state="uniform"]').click(); return true; })()`);
await sleep(180);
await setRange('n3F', 8.5);
await evaluate(`(function(){ document.getElementById('n3Record').click(); return true; })()`);
await sleep(240);
states.recorded = await readMetrics();
assert(states.recorded.count === '2 组' && states.recorded.rows === 2, '记录两组后测量表未更新：' + JSON.stringify(states.recorded));
states.tableText = await evaluate(`document.getElementById('n3Rows').innerText`);
assert(states.tableText.includes('加速') && states.tableText.includes('4.20') && states.tableText.includes('8.50') && states.tableText.includes('0.00'), '测量表行内容错误：' + states.tableText);

await evaluate(`(function(){ window.__n3Blob=null; window.__n3Text=''; var o=URL.createObjectURL; URL.createObjectURL=function(b){ window.__n3Blob=b; b.text().then(function(t){ window.__n3Text=t; }); return o.call(URL,b); }; document.getElementById('n3Csv').click(); return true; })()`);
await sleep(420);
states.csv = await evaluate(`({ hasBlob:!!window.__n3Blob, size:window.__n3Blob?window.__n3Blob.size:0, text:window.__n3Text, msg:document.getElementById('n3SaveMsg').textContent.trim() })`);
assert(states.csv.hasBlob && states.csv.size > 120 && states.csv.text.includes('测力计A示数/N') && states.csv.text.includes('4.20,4.20,0.00') && states.csv.text.includes('8.50,8.50,0.00'), 'CSV 导出内容错误：' + JSON.stringify(states.csv).slice(0, 400));

await evaluate(`(function(){ document.getElementById('n3Save').click(); return true; })()`);
await sleep(420);
states.saved = await evaluate(`(function(){ var nb=window.LabNotebook&&window.LabNotebook.list?window.LabNotebook.list():[]; var br=window.LabDataBridge&&window.LabDataBridge.records3D?window.LabDataBridge.records3D():[]; return { nbCount:nb.length, nbLast:nb[nb.length-1]||null, brCount:br.length, brLast:br[0]||null, msg:document.getElementById('n3SaveMsg').textContent, count:document.getElementById('n3Count').textContent }; })()`);
assert(states.saved.nbCount >= 1 && states.saved.brCount >= 1 && states.saved.brLast.source === 'phy-newton3' && states.saved.brLast.stationId === 'mech' && states.saved.msg.includes('作用力与反作用力'), '保存未写入记录本与全真数据桥：' + JSON.stringify(states.saved));

await evaluate(`(function(){ document.getElementById('n3Reset').click(); return true; })()`);
await sleep(280);
states.reset = await readMetrics();
assert(states.reset.state === '静止' && states.reset.F === '6.00 N' && states.reset.A === '6.00 N' && states.reset.B === '6.00 N' && states.reset.getState.trials === 2 && states.reset.count === '2 组', '复位未恢复默认条件（应保留测量记录）：' + JSON.stringify(states.reset));

const scan = {};
await evaluate(`(function(){ window.__n3Blob=null; var o=URL.createObjectURL; URL.createObjectURL=function(b){ window.__n3Blob=b; return o.call(URL,b); }; document.getElementById('n3Run').click(); return true; })()`);
await sleep(650);
scan.running = await evaluate(`(function(){ var s=window.PhyNewton3.getState(); return { sweeping:s.sweeping, F:s.F, btn:document.getElementById('n3Run').textContent.trim(), pressed:document.getElementById('n3Run').getAttribute('aria-pressed') }; })()`);
await evaluate(`(function(){ document.getElementById('n3Run').click(); return true; })()`);
await sleep(300);
scan.paused = await readMetrics();
assert(scan.running.sweeping === true && scan.running.pressed === 'true' && /暂停/.test(scan.running.btn) && scan.running.F > 6, '自动扫描未启动：' + JSON.stringify(scan.running));
assert(scan.paused.getState.sweeping === false, '自动扫描暂停失败：' + JSON.stringify(scan.paused.getState));

await setViewport(390, 844);
await go('物理演示.html', '?base=coldlight&theme=day#newton3', 1600);
const narrow = {};
narrow.metrics = await readMetrics();
narrow.layout = await evaluate(`(function(){ var d=document.documentElement, b=document.body; var cv=document.getElementById('n3Canvas'); var r=cv.getBoundingClientRect(); var sec=document.getElementById('phy-newton3').getBoundingClientRect(); return { clientWidth:d.clientWidth, scrollWidth:d.scrollWidth, bodyScrollWidth:b.scrollWidth, canvas:{ w:Math.round(r.width), h:Math.round(r.height), top:Math.round(r.top) }, section:{ w:Math.round(sec.width) }, cssH:getComputedStyle(cv).height }; })()`);
assert(narrow.layout.scrollWidth <= narrow.layout.clientWidth + 1 && narrow.layout.bodyScrollWidth <= narrow.layout.clientWidth + 1, '390 横向溢出：' + JSON.stringify(narrow.layout));
assert(narrow.layout.canvas.w <= 390 && narrow.layout.canvas.h === 520, '390 画布未按窄屏布局：' + JSON.stringify(narrow.layout));
await focusModule();
await shotTo('r38-newton3-390.png');
await shotClip('#n3Canvas', 'r38-newton3-390-canvas.png');
report.suites.narrow = narrow;

await setViewport(1440, 1200);
await setMedia('reduce');
await go('物理演示.html', '?base=coldlight&theme=day#newton3', 1600);
const reduce = {};
await evaluate(`(function(){ window.__rafN=0; var o=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=function(cb){ window.__rafN++; return o(cb); }; document.querySelector('[data-n3-state="accelerating"]').click(); return true; })()`);
await sleep(520);
reduce.afterAccel = await readMetrics();
reduce.rafAccel = await evaluate('window.__rafN');
assert(reduce.afterAccel.state === '加速' && reduce.afterAccel.a === '2.00 m·s⁻²' && reduce.afterAccel.getState.motionOffset === 0 && reduce.rafAccel === 0, 'reduce 加速状态不应启动 rAF 或位移：' + JSON.stringify({ afterAccel: reduce.afterAccel, rafAccel: reduce.rafAccel }));
await evaluate(`(function(){ document.getElementById('n3Run').click(); return true; })()`);
await sleep(520);
reduce.afterRun = await readMetrics();
reduce.rafN = await evaluate('window.__rafN');
reduce.btn = await evaluate(`document.getElementById('n3Run').textContent.trim()`);
assert(reduce.afterRun.F === '10.00 N' && reduce.afterRun.A === '10.00 N' && reduce.afterRun.B === '10.00 N' && reduce.afterRun.diff === '0.00 N' && reduce.afterRun.getState.sweeping === false && reduce.rafN === 0, 'reduce 自动扫描应直接跳到 10 N 且不启动 rAF：' + JSON.stringify({ afterRun: reduce.afterRun, rafN: reduce.rafN }));
await focusModule();
await shotTo('r38-newton3-reduce-1440.png');
report.suites.reduce = reduce;

report.suites.initial = initial;
report.suites.states = states;
report.suites.scan = scan;
report.errors = events;
report.pass = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'r38-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, initial: initial.metrics.state, sticky: initial.sticky, uniform: { A: states.uniform.A, B: states.uniform.B, diff: states.uniform.diff }, accelerating: { A: states.accelerating.A, B: states.accelerating.B, diff: states.accelerating.diff, a: states.accelerating.a, phase: [states.phaseA, states.phaseB] }, zero: { dir: states.zero.dir, cap: states.zero.caption }, dragged: states.dragged.F, recorded: { count: states.recorded.count, rows: states.recorded.rows }, csv: { size: states.csv.size, ok: states.csv.text.includes('4.20,4.20,0.00') }, saved: { nb: states.saved.nbCount, br: states.saved.brCount, src: states.saved.brLast && states.saved.brLast.source, st: states.saved.brLast && states.saved.brLast.stationId }, reset: { F: states.reset.F, trials: states.reset.getState.trials }, scan: scan.running, narrow: narrow.layout, reduce: { F: reduce.afterRun.F, rafAccel: reduce.rafAccel, rafRun: reduce.rafN }, errors: events }, null, 2));
try { ws.close(); } catch {}
edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
