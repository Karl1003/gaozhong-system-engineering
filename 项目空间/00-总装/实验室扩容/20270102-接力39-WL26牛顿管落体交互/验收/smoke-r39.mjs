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
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    const body = fs.readFileSync(fp);
    res.end(body);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch {} }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 15900 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-r39-' + Date.now());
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
const focusModule = async () => { await evaluate(`(function(){ var el=document.getElementById('phy-newton-tube'); var y=el.getBoundingClientRect().top+window.scrollY-86; window.scrollTo(0,y); return y; })()`); await sleep(320); };
const readMetrics = async () => evaluate(`(function(){ var g=function(id){ var el=document.getElementById(id); return el?el.textContent.trim():null; }; return { evac:g('ntMEvac'), p:g('ntMP'), rho:g('ntMRho'), metal:g('ntMMetal'), feather:g('ntMFeather'), paper:g('ntMPaper'), first:g('ntMFirst'), spread:g('ntMSpread'), label:g('ntPaperLbl'), pill:g('ntState'), caption:g('ntCaption'), count:g('ntCount'), rows:document.querySelectorAll('#ntRows tr').length, msg:g('ntSaveMsg'), run:g('ntRun'), getState:window.PhyNewtonTube.getState() }; })()`);
const clickSel = async (sel) => { await evaluate(`(function(){ var el=document.querySelector(${JSON.stringify(sel)}); if(!el) throw new Error('missing ${sel}'); el.click(); return true; })()`); await sleep(220); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await setMedia('no-preference');
await setViewport(1440, 1200);

const initial = {};
await go('物理演示.html', '?base=coldlight&theme=day#newton-tube', 1700);
initial.tab = await evaluate(`({ on:document.querySelector('.subtab[data-phy].on')?.dataset.phy, hash:location.hash, display:getComputedStyle(document.getElementById('phy-newton-tube')).display, model:window.PhyNewtonTubeModel?.VERSION, view:!!window.PhyNewtonTube, canvas:!!document.getElementById('ntCanvas') })`);
initial.metrics = await readMetrics();
initial.flowText = await evaluate(`document.getElementById('ntFlow').innerText.replace(/\\s+/g,' ')`);
initial.sticky = await evaluate(`(function(){ var el=document.getElementById('labSticky'); if(!el) return {missing:true}; var cs=getComputedStyle(el), r=el.getBoundingClientRect(); return { parentIsBody:el.parentElement===document.body, position:cs.position, w:Math.round(r.width), h:Math.round(r.height), left:Math.round(r.left), top:Math.round(r.top), cls:el.className, aria:el.getAttribute('aria-label') }; })()`);
assert(initial.flowText.includes('检查气密性') && !initial.flowText.includes('抽气机气密性'), '流程文案未刷新：' + initial.flowText);
assert(initial.tab.on === 'newton-tube' && initial.tab.display !== 'none' && initial.tab.view && initial.tab.model === '1.0.0', '初始 #newton-tube 路由失败：' + JSON.stringify(initial.tab));
assert(initial.metrics.evac === '0%' && initial.metrics.p === '101.3 kPa' && initial.metrics.rho === '1.20 kg·m⁻³' && initial.metrics.metal === '0.50 s' && initial.metrics.feather === '0.96 s' && initial.metrics.paper === '0.87 s' && initial.metrics.first === '金属片 先落' && initial.metrics.spread === '0.463 s', '默认指标不正确：' + JSON.stringify(initial.metrics));
assert(initial.metrics.pill === '空气中 · 抽气 0%' && initial.metrics.label === '纸片 t' && initial.metrics.caption.includes('空气中'), '默认状态文案不正确：' + JSON.stringify(initial.metrics));
assert(initial.sticky.missing !== true && initial.sticky.parentIsBody && initial.sticky.position === 'fixed' && initial.sticky.w <= 200 && initial.sticky.h <= 44, '便签必须为 body 级 fixed 悬浮小胶囊：' + JSON.stringify(initial.sticky));
await focusModule();
await shotTo('r39-newton-tube-1440.png');

const states = {};
await clickSel('[data-nt-preset="50"]');
states.half = await readMetrics();
assert(states.half.evac === '50%' && states.half.p === '50.6 kPa' && states.half.rho === '0.60 kg·m⁻³' && states.half.metal === '0.50 s' && states.half.feather === '0.75 s' && states.half.paper === '0.69 s' && states.half.spread === '0.252 s' && states.half.pill === '部分抽气 · 抽气 50%', '抽气 50% 指标错误：' + JSON.stringify(states.half));

await clickSel('[data-nt-preset="0"]');
await clickSel('[data-nt-paper="ball"]');
states.ball = await readMetrics();
assert(states.ball.evac === '0%' && states.ball.paper === '0.51 s' && states.ball.feather === '0.96 s' && states.ball.label === '纸团 t' && states.ball.getState.paperMode === 'ball' && states.ball.caption.includes('纸团'), '揉成纸团指标错误：' + JSON.stringify(states.ball));
await shotTo('r39-newton-tube-ball-1440.png');

await clickSel('[data-nt-paper="sheet"]');
await clickSel('[data-nt-preset="100"]');
states.vacuum = await readMetrics();
assert(states.vacuum.evac === '100%' && states.vacuum.p === '0.0 kPa' && states.vacuum.rho === '0.00 kg·m⁻³' && states.vacuum.metal === '0.49 s' && states.vacuum.feather === '0.49 s' && states.vacuum.paper === '0.49 s' && states.vacuum.first === '几乎同时' && states.vacuum.spread === '0.000 s' && states.vacuum.pill === '接近真空 · 抽气 100%' && states.vacuum.caption.includes('几乎同时落地'), '真空指标错误：' + JSON.stringify(states.vacuum));
await shotTo('r39-newton-tube-vacuum-1440.png');

await clickSel('[data-nt-preset="0"]');
await evaluate(`(function(){ document.getElementById('ntRun').click(); return true; })()`);
await sleep(280);
states.runA = await readMetrics();
await sleep(320);
states.runB = await readMetrics();
assert(states.runA.getState.running === true && states.runA.getState.animT > 0.1 && states.runB.getState.animT > states.runA.getState.animT && /暂停/.test(states.runA.run), '释放动画 rAF 未推进：' + JSON.stringify({ a: states.runA.getState, b: states.runB.getState, btn: states.runA.run }));
await sleep(720);
states.runEnd = await evaluate(`(function(){ var s=window.PhyNewtonTube.getState(); return { running:s.running, animT:s.animT, btn:document.getElementById('ntRun').textContent.trim(), pressed:document.getElementById('ntRun').getAttribute('aria-pressed') }; })()`);
assert(states.runEnd.running === false && states.runEnd.animT >= 0.95 && states.runEnd.btn.includes('重新释放') && states.runEnd.pressed === 'false', '落体动画未在 0.96 s 处收束：' + JSON.stringify(states.runEnd));

await evaluate(`(function(){ var cv=document.getElementById('ntCanvas'); cv.focus(); ['Home','ArrowRight','ArrowUp','PageUp','p','2','3','1'].forEach(function(k){ cv.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})); }); return true; })()`);
await sleep(260);
states.keys = await readMetrics();
assert(states.keys.getState.evac === 0 && states.keys.getState.paperMode === 'ball' && states.keys.evac === '0%' && states.keys.label === '纸团 t', '画布键盘序列结果错误：' + JSON.stringify(states.keys.getState));
await evaluate(`(function(){ var cv=document.getElementById('ntCanvas'); cv.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true})); cv.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true,cancelable:true})); cv.dispatchEvent(new KeyboardEvent('keydown',{key:'PageUp',bubbles:true,cancelable:true})); return true; })()`);
await sleep(220);
states.keyStep = await readMetrics();
assert(states.keyStep.evac === '16%' && states.keyStep.getState.evac === 16, '画布键盘步进结果错误：' + JSON.stringify(states.keyStep.getState));

await evaluate(`(function(){ var cv=document.getElementById('ntCanvas'); var r=cv.getBoundingClientRect(); var L=window.PhyNewtonTubeModel.layoutFor(r.width,r.height); var tr=window.PhyNewtonTubeModel.stageTrack(L.stage); var x=r.left+tr.x0+(tr.x1-tr.x0)*0.7; var y=r.top+tr.y; cv.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,pointerId:1,bubbles:true})); cv.dispatchEvent(new PointerEvent('pointerup',{clientX:x,clientY:y,pointerId:1,bubbles:true})); return true; })()`);
await sleep(260);
states.dragged = await readMetrics();
assert(states.dragged.evac === '70%' && states.dragged.getState.evac === 70 && states.dragged.pill === '部分抽气 · 抽气 70%', '画布拖动 70% 未得 70%：' + JSON.stringify(states.dragged.getState));

await clickSel('[data-nt-paper="sheet"]');
await clickSel('[data-nt-preset="0"]');
await evaluate(`(function(){ document.getElementById('ntRecord').click(); return true; })()`);
await sleep(180);
await clickSel('[data-nt-paper="ball"]');
await evaluate(`(function(){ document.getElementById('ntRecord').click(); return true; })()`);
await sleep(180);
await clickSel('[data-nt-preset="100"]');
await evaluate(`(function(){ document.getElementById('ntRecord').click(); return true; })()`);
await sleep(240);
states.recorded = await readMetrics();
assert(states.recorded.count === '3 组' && states.recorded.rows === 3, '记录三组后测量表未更新：' + JSON.stringify(states.recorded));
states.tableText = await evaluate(`document.getElementById('ntRows').innerText`);
assert(states.tableText.includes('纸片 0.87') && states.tableText.includes('纸团 0.51') && states.tableText.includes('几乎同时落地') && states.tableText.includes('101.3') && states.tableText.includes('0.0'), '测量表行内容错误：' + states.tableText);

await evaluate(`(function(){ window.__ntBlob=null; window.__ntText=''; var o=URL.createObjectURL; URL.createObjectURL=function(b){ window.__ntBlob=b; b.text().then(function(t){ window.__ntText=t; }); return o.call(URL,b); }; document.getElementById('ntCsv').click(); return true; })()`);
await sleep(420);
states.csv = await evaluate(`({ hasBlob:!!window.__ntBlob, size:window.__ntBlob?window.__ntBlob.size:0, text:window.__ntText, msg:document.getElementById('ntSaveMsg').textContent.trim() })`);
assert(states.csv.hasBlob && states.csv.size > 150 && states.csv.text.includes('抽气程度/%') && states.csv.text.includes('1,0,101.3,1.20,0.50,0.96,0.87,金属片') && states.csv.text.includes('3,100,0.0,0.00,0.49,0.49,0.49'), 'CSV 导出内容错误：' + JSON.stringify(states.csv).slice(0, 500));

await evaluate(`(function(){ document.getElementById('ntSave').click(); return true; })()`);
await sleep(420);
states.saved = await evaluate(`(function(){ var nb=window.LabNotebook&&window.LabNotebook.list?window.LabNotebook.list():[]; var br=window.LabDataBridge&&window.LabDataBridge.records3D?window.LabDataBridge.records3D():[]; return { nbCount:nb.length, nbLast:nb[nb.length-1]||null, brCount:br.length, brLast:br[0]||null, msg:document.getElementById('ntSaveMsg').textContent, count:document.getElementById('ntCount').textContent }; })()`);
assert(states.saved.nbCount >= 1 && states.saved.brCount >= 1 && states.saved.brLast.source === 'phy-newton-tube' && states.saved.brLast.stationId === 'mech' && states.saved.nbLast.experiment === '轻重不同的物体下落快慢的研究' && states.saved.nbLast.summary.includes('先落者 几乎同时') && states.saved.brLast.summary.includes('先落者 几乎同时') && states.saved.msg.includes('牛顿管落体'), '保存未写入记录本与全真数据桥：' + JSON.stringify(states.saved));

await evaluate(`(function(){ document.getElementById('ntReset').click(); return true; })()`);
await sleep(280);
states.reset = await readMetrics();
assert(states.reset.evac === '0%' && states.reset.paper === '0.87 s' && states.reset.getState.paperMode === 'sheet' && states.reset.getState.trials === 3 && states.reset.count === '3 组' && states.reset.caption.includes('空气中'), '复位未恢复默认条件（应保留测量记录）：' + JSON.stringify(states.reset));

const aliases = {};
for (const [suffix, tab, examMode] of [['#phy-exam@wl26', 'newton-tube', null], ['#phy-exam@wl28', 'friction', null], ['#phy-exam@wl29', 'newton3', null], ['#phy-exam@wl25', 'phy-exam', 'wl01']]) {
  await go('物理演示.html', '?base=coldlight&theme=day' + suffix, 1300);
  aliases[suffix] = await evaluate(`({ tab:document.querySelector('.subtab[data-phy].on')?.dataset.phy, exam:window.PhyExam&&window.PhyExam.mode?window.PhyExam.mode():null })`);
  assert(aliases[suffix].tab === tab, '别名路由 ' + suffix + ' 未打开 ' + tab + '：' + JSON.stringify(aliases[suffix]));
  if (examMode) assert(aliases[suffix].exam === examMode, '别名路由 ' + suffix + ' 未切到模式 ' + examMode + '：' + JSON.stringify(aliases[suffix]));
}

await setViewport(390, 844);
await go('物理演示.html', '?base=coldlight&theme=day#newton-tube', 1600);
const narrow = {};
narrow.metrics = await readMetrics();
narrow.layout = await evaluate(`(function(){ var d=document.documentElement, b=document.body; var cv=document.getElementById('ntCanvas'); var r=cv.getBoundingClientRect(); var sec=document.getElementById('phy-newton-tube').getBoundingClientRect(); return { clientWidth:d.clientWidth, scrollWidth:d.scrollWidth, bodyScrollWidth:b.scrollWidth, canvas:{ w:Math.round(r.width), h:Math.round(r.height), top:Math.round(r.top) }, section:{ w:Math.round(sec.width) }, cssH:getComputedStyle(cv).height }; })()`);
assert(narrow.layout.scrollWidth <= narrow.layout.clientWidth + 1 && narrow.layout.bodyScrollWidth <= narrow.layout.clientWidth + 1, '390 横向溢出：' + JSON.stringify(narrow.layout));
assert(narrow.layout.canvas.w <= 390 && narrow.layout.canvas.h === 520, '390 画布未按窄屏布局：' + JSON.stringify(narrow.layout));
await focusModule();
await shotTo('r39-newton-tube-390.png');
await shotClip('#ntCanvas', 'r39-newton-tube-390-canvas.png');
report.suites.narrow = narrow;

await setViewport(1440, 1200);
await setMedia('reduce');
await go('物理演示.html', '?base=coldlight&theme=day#newton-tube', 1600);
const reduce = {};
await evaluate(`(function(){ window.__rafN=0; var o=window.requestAnimationFrame.bind(window); window.requestAnimationFrame=function(cb){ window.__rafN++; return o(cb); }; document.getElementById('ntRun').click(); return true; })()`);
await sleep(520);
reduce.afterRun = await readMetrics();
reduce.rafN = await evaluate('window.__rafN');
reduce.btn = await evaluate(`document.getElementById('ntRun').textContent.trim()`);
assert(reduce.afterRun.getState.animT === 0.9591510245551254 || reduce.afterRun.getState.animT > 0.955, 'reduce 释放未跳到终态：' + JSON.stringify(reduce.afterRun.getState));
assert(reduce.afterRun.getState.running === false && reduce.rafN === 0 && reduce.btn.includes('重新释放') && reduce.afterRun.metal === '0.50 s' && reduce.afterRun.feather === '0.96 s', 'reduce 释放不应启动 rAF：' + JSON.stringify({ state: reduce.afterRun.getState, rafN: reduce.rafN, btn: reduce.btn }));
await focusModule();
await shotTo('r39-newton-tube-reduce-1440.png');
report.suites.reduce = reduce;

await setMedia('no-preference');
await go('模型演示.html', '?theme=day#h2o', 1700);
const l3030 = await evaluate(`(function(){ var vm=document.getElementById('view-model'), mv=document.getElementById('modelView'); var span=document.querySelector('#view-model .pill')||document.querySelector('#view-model span'); var btn=document.querySelector('#view-model button'); if(!span||!btn) return {missing:true}; var e1=new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}); span.dispatchEvent(e1); var e2=new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}); btn.dispatchEvent(e2); return { spanTag:span.tagName, btnTag:btn.tagName, spanPrevented:e1.defaultPrevented, btnPrevented:e2.defaultPrevented, viewDisp:vm?getComputedStyle(vm).display:null, viewInline:vm?vm.style.display:null, modelViewDisp:mv?getComputedStyle(mv).display:null, modelViewInline:mv?mv.style.display:null, viewOn:vm?vm.className:null, hash:location.hash, hasCanvas:!!document.querySelector('#view-model canvas') }; })()`);
if (!(l3030.missing !== true && l3030.spanTag === 'SPAN' && l3030.spanPrevented === true && l3030.btnPrevented === false)) console.error('L3-030 diag', JSON.stringify(l3030));
assert(l3030.missing !== true && l3030.spanTag === 'SPAN' && l3030.spanPrevented === true && l3030.btnPrevented === false, 'L3-030 键盘守卫未生效：' + JSON.stringify(l3030));
report.suites.l3030 = l3030;

report.suites.initial = initial;
report.suites.states = states;
report.suites.aliases = aliases;
report.errors = events;
report.pass = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'r39-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, initial: initial.metrics, sticky: initial.sticky, half: states.half, ball: { paper: states.ball.paper, label: states.ball.label }, vacuum: { metal: states.vacuum.metal, feather: states.vacuum.feather, paper: states.vacuum.paper, first: states.vacuum.first, spread: states.vacuum.spread, caption: states.vacuum.caption }, run: { a: states.runA.getState, b: states.runB.getState, end: states.runEnd }, keys: states.keys.getState, keyStep: states.keyStep.getState, dragged: states.dragged.getState, recorded: { count: states.recorded.count, rows: states.recorded.rows }, csv: { size: states.csv.size }, saved: { nb: states.saved.nbCount, br: states.saved.brCount, src: states.saved.brLast && states.saved.brLast.source, st: states.saved.brLast && states.saved.brLast.stationId, msg: states.saved.msg }, reset: { evac: states.reset.evac, paper: states.reset.paper, trials: states.reset.getState.trials }, aliases, narrow: narrow.layout, reduce: { state: reduce.afterRun.getState, rafN: reduce.rafN, btn: reduce.btn }, l3030, errors: events }, null, 2));
try { ws.close(); } catch {}
edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
