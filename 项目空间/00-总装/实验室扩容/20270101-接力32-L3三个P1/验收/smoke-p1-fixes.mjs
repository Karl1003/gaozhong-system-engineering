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
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 12200 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-p1-fixes-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1320', 'about:blank'], { stdio: 'ignore' });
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
const shotTo = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } };
const setMedia = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
const go = async (file, suffix, waitMs) => { await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(file) + suffix }); await waitReady(); await sleep(waitMs); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(function(){ try{ var o=window.requestAnimationFrame; window.__rafCount=0; window.requestAnimationFrame=function(cb){ window.__rafCount++; return o.call(window,cb); }; }catch(e){} })();` });

const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };
const snapSpectrum = `(function(){
  var ps=window.PhySpectrum, s=ps&&ps.state?ps.state:null;
  return {
    ver:ps?ps.VERSION:null, reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,
    rafCount:window.__rafCount||0, anims:document.getAnimations?document.getAnimations().length:-1,
    vis:document.getElementById('phy-spectrum')?getComputedStyle(document.getElementById('phy-spectrum')).display!=='none':false,
    runTxt:(document.getElementById('spRun')||{}).textContent||'',
    st:s?{visible:s.visible,playing:s.playing,raf:s.raf,timer:s.timer,logf:s.logf,wl:s.wl,clock:s.clock}:null
  };
})()`;

await setMedia('reduce');
await go('物理演示.html', '?smoke=1#spectrum', 1400);
const r0 = await evaluate(snapSpectrum);
const idle0 = await evaluate('window.__rafCount');
await sleep(400);
const idle1 = await evaluate('window.__rafCount');
await evaluate(`(document.getElementById('spRun').click(), 1)`);
await sleep(80);
const rPlay0 = await evaluate(snapSpectrum);
await sleep(900);
const rPlay1 = await evaluate(snapSpectrum);
await shotTo('p1-spectrum-reduce.png');
await evaluate(`(document.getElementById('spRun').click(), 1)`);
await sleep(120);
const rPause = await evaluate(snapSpectrum);
await sleep(650);
const rPause2 = await evaluate(snapSpectrum);
report.suites.spectrumReduce = {
  initial: r0, idleRafDelta: idle1 - idle0, playStart: rPlay0, playEnd: rPlay1,
  pause: rPause, pauseAfter650: rPause2,
  rafDeltaLoading: rPlay0.rafCount - idle0, rafDeltaRunning: rPlay1.rafCount - rPlay0.rafCount,
  logfDelta: Math.round((rPlay1.st.logf - rPlay0.st.logf) * 100) / 100
};
assert(r0.reduce === true && r0.ver === '1.1.0' && r0.vis === true, 'reduce 下电磁波谱未就绪：' + JSON.stringify(r0));
assert(r0.anims === 0, 'reduce 下存在 CSS 动画：' + r0.anims);
assert(r0.st.raf === 0 && r0.st.timer === 0 && r0.st.playing === false, '初始不应有 rAF/定时器：' + JSON.stringify(r0.st));
assert(idle1 - idle0 <= 1, 'reduce 加载静止期 rAF 增量过大：' + (idle1 - idle0));
assert(rPlay0.st.playing === true && rPlay0.st.timer !== 0 && rPlay0.st.raf === 0, 'reduce 扫频应走定时器而非 rAF：' + JSON.stringify(rPlay0.st));
assert(report.suites.spectrumReduce.rafDeltaLoading <= 1 && report.suites.spectrumReduce.rafDeltaRunning <= 1, 'reduce 运行期 rAF 增量过大：' + JSON.stringify({ l: report.suites.spectrumReduce.rafDeltaLoading, r: report.suites.spectrumReduce.rafDeltaRunning }));
assert(report.suites.spectrumReduce.logfDelta >= 0.5 && rPlay1.st.logf > rPlay0.st.logf, 'reduce 定时器下扫频未推进：' + report.suites.spectrumReduce.logfDelta);
assert(rPause.st.playing === false && rPause.st.timer === 0 && rPause2.st.logf === rPause.st.logf, '暂停后定时器未清或仍在推进');
assert(rPlay1.anims === 0, 'reduce 扫频期间出现 CSS 动画');

await setMedia('no-preference');
await go('物理演示.html', '?smoke=2#spectrum', 1400);
await evaluate('window.__rafCount=0, 1');
const n0 = await evaluate(snapSpectrum);
await sleep(350);
const nIdle = await evaluate(snapSpectrum);
await evaluate(`(document.getElementById('spRun').click(), 1)`);
await sleep(350);
const n1 = await evaluate(snapSpectrum);
await evaluate(`(document.getElementById('spRun').click(), 1)`);
await sleep(150);
const nPause = await evaluate(snapSpectrum);
await sleep(450);
const nPause2 = await evaluate(snapSpectrum);
report.suites.spectrumNormal = {
  initial: n0, idleDelta: nIdle.rafCount, play: n1, pause: nPause, pauseAfter450: nPause2,
  rafDelta: n1.rafCount - nIdle.rafCount, logfDelta: Math.round((n1.st.logf - n0.st.logf) * 100) / 100
};
assert(n0.reduce === false && n0.ver === '1.1.0' && n0.vis === true, 'no-preference 下电磁波谱未就绪');
assert(n0.st.raf !== 0 && n0.st.timer === 0, 'no-preference 常驻 rAF：' + JSON.stringify(n0.st));
assert(n1.st.playing === true && n1.st.raf !== 0 && n1.st.timer === 0, 'no-preference 扫频应走 rAF：' + JSON.stringify(n1.st));
assert(report.suites.spectrumNormal.rafDelta >= 10, 'no-preference 350 ms rAF 增量不足：' + report.suites.spectrumNormal.rafDelta);
assert(report.suites.spectrumNormal.logfDelta > 0.1, 'no-preference 扫频未推进');
assert(nPause.st.playing === false && nPause2.st.logf === nPause.st.logf && nPause2.st.timer === 0, 'no-preference 暂停后仍在推进：' + JSON.stringify({ a: nPause.st, b: nPause2.st }));

await go('模型演示.html', '?smoke=3#h2o', 1500);
const modelState = await evaluate(`(function(){
  function zoom(){ var e=document.getElementById('modelZoom'); return e?e.value:null; }
  function key(init){ var e=new KeyboardEvent('keydown', Object.assign({bubbles:true,cancelable:true}, init)); document.dispatchEvent(e); return {prevented:e.defaultPrevented, zoom:zoom()}; }
  var viewOn=document.getElementById('view-model')&&getComputedStyle(document.getElementById('view-model')).display!=='none';
  var mv=document.getElementById('modelView');
  var out={viewOn:viewOn, modelView:mv?getComputedStyle(mv).display:null, zoom0:zoom(), steps:{}};
  out.steps.plus=key({key:'+', code:'Equal'});
  out.steps.ctrlR=key({key:'r', ctrlKey:true});
  out.steps.metaR=key({key:'r', metaKey:true});
  out.steps.altR=key({key:'r', altKey:true});
  out.steps.plainR=key({key:'r'});
  out.zoomEnd=zoom();
  return out;
})()`);
report.suites.modelCtrlR = modelState;
assert(modelState.viewOn === true && modelState.modelView !== 'none', '模型页未就绪：' + JSON.stringify(modelState));
assert(modelState.zoom0 === '1' && modelState.steps.plus.zoom === '1.08', '“+” 缩放未生效：' + JSON.stringify(modelState.steps.plus));
assert(modelState.steps.ctrlR.prevented === false && modelState.steps.ctrlR.zoom === '1.08', 'Ctrl+R 仍被劫持：' + JSON.stringify(modelState.steps.ctrlR));
assert(modelState.steps.metaR.prevented === false && modelState.steps.metaR.zoom === '1.08', 'Cmd+R 仍被劫持：' + JSON.stringify(modelState.steps.metaR));
assert(modelState.steps.altR.prevented === false && modelState.steps.altR.zoom === '1.08', 'Alt+R 仍被劫持：' + JSON.stringify(modelState.steps.altR));
assert(modelState.steps.plainR.prevented === true && modelState.steps.plainR.zoom === '1', '单按 r 未触发 resetView：' + JSON.stringify(modelState.steps.plainR));
await shotTo('p1-model-view.png');

await go('物理演示.html', '?smoke=4#incline', 1200);
const incline1 = await evaluate(`(function(){
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('angle',50); set('mu',0.4); set('mass',3);
  function rd(){ return {angle:document.getElementById('angle').value, mu:document.getElementById('mu').value, mass:document.getElementById('mass').value,
    lblA:document.getElementById('lbl-angle').textContent, lblM:document.getElementById('lbl-mass').textContent,
    formula:document.getElementById('phyFormula').textContent, state:document.getElementById('phyState').textContent,
    a:document.getElementById('m-a').textContent}; }
  var before=rd();
  document.getElementById('phyReset').click();
  var after=rd();
  return {viewOn:getComputedStyle(document.getElementById('view-phy')).display!=='none', before:before, after:after};
})()`);
report.suites.inclineReset = incline1;
assert(incline1.viewOn === true, '斜面视图未激活');
assert(incline1.before.angle === '50' && incline1.before.lblA === '50°' && incline1.before.mass === '3', '参数设置失败：' + JSON.stringify(incline1.before));
assert(incline1.after.angle === '25' && incline1.after.mu === '0.15' && incline1.after.mass === '1', '重置按钮未回默认参数：' + JSON.stringify(incline1.after));
assert(incline1.after.lblA === '25°' && incline1.after.lblM === '1.0', '重置后标签未同步：' + JSON.stringify(incline1.after));
assert(incline1.after.formula.includes('sin 25°') && (incline1.after.formula.includes('3/20') || incline1.after.formula.includes('0.15')) && incline1.after.formula.includes('cos 25°'), '重置后公式未回默认：' + incline1.after.formula);
await shotTo('p1-incline-reset.png');

const incline2 = await evaluate(`(function(){
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('angle',40);
  document.getElementById('phyStart').click();
  return {angle:document.getElementById('angle').value, state:document.getElementById('phyState').textContent};
})()`);
await sleep(2400);
const incline3 = await evaluate(`(function(){
  var s=document.getElementById('phyState').textContent;
  var btn=document.getElementById('phyStart');
  var txt=btn.textContent;
  btn.click();
  return {endState:s, btnText:txt, afterState:document.getElementById('phyState').textContent, angle:document.getElementById('angle').value, lblA:document.getElementById('lbl-angle').textContent};
})()`);
report.suites.inclineDynamicReset = { start: incline2, end: incline3 };
assert(incline3.endState === '已到终点' && incline3.btnText === '重新开始', '斜面未跑到终点：' + JSON.stringify(incline3));
assert(incline3.afterState === '待开始' && incline3.angle === '40' && incline3.lblA === '40°', '「重新开始」应只清运动态保留参数：' + JSON.stringify(incline3));
await evaluate(`(document.getElementById('phyReset').click(), 1)`);
const incline4 = await evaluate(`({angle:document.getElementById('angle').value, lblA:document.getElementById('lbl-angle').textContent})`);
assert(incline4.angle === '25' && incline4.lblA === '25°', '再次点重置未回默认：' + JSON.stringify(incline4));

await go('物理演示.html', '?smoke=5#projectile', 1200);
const proj1 = await evaluate(`(function(){
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('projV0Input',8); set('projHInput',10);
  function rd(){ return {v0:document.getElementById('projV0Input').value, h:document.getElementById('projHInput').value,
    cardV0:document.getElementById('projV0').textContent, cardH:document.getElementById('projH').textContent,
    lblV0:document.getElementById('lblProjV0').textContent, lblH:document.getElementById('lblProjH').textContent,
    state:document.getElementById('projState').textContent}; }
  var before=rd();
  document.getElementById('projReset').click();
  var after=rd();
  return {before:before, after:after};
})()`);
report.suites.projectileReset = proj1;
assert(proj1.before.v0 === '8' && proj1.before.h === '10' && proj1.before.cardV0.includes('8.0'), '平抛参数设置失败：' + JSON.stringify(proj1.before));
assert(proj1.after.v0 === '4' && proj1.after.h === '5', '平抛复位未回默认滑杆：' + JSON.stringify(proj1.after));
assert(proj1.after.cardV0 === '4.0 m·s⁻¹' && proj1.after.cardH === '5.0 m' && proj1.after.lblV0 === '4.0 m·s⁻¹' && proj1.after.lblH === '5.0 m', '平抛复位后读数未同步：' + JSON.stringify(proj1.after));
assert(proj1.after.state === '待释放', '平抛复位后状态异常：' + proj1.after.state);
await shotTo('p1-projectile-reset.png');

const proj2 = await evaluate(`(function(){
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('projV0Input',6); set('projHInput',3);
  document.getElementById('projLaunch').click();
  return {v0:document.getElementById('projV0').textContent, h:document.getElementById('projH').textContent, state:document.getElementById('projState').textContent};
})()`);
await sleep(2100);
const proj3 = await evaluate(`({state:document.getElementById('projState').textContent, v0:document.getElementById('projV0Input').value, h:document.getElementById('projHInput').value})`);
report.suites.projectileLaunch = { start: proj2, end: proj3 };
assert(proj3.state === '已完成' && proj3.v0 === '6' && proj3.h === '3', '平抛释放后参数被误清：' + JSON.stringify(proj3));

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
assert(events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, '浏览器控制台有错误：' + JSON.stringify(report.errors));
report.pass = true;
fs.writeFileSync(path.join(RESULT_DIR, 'p1-fixes-smoke.json'), JSON.stringify(report, null, 2));
console.log('PASS p1-fixes smoke');
console.log(JSON.stringify({ spectrumReduce: report.suites.spectrumReduce, spectrumNormal: report.suites.spectrumNormal, modelCtrlR: report.suites.modelCtrlR, inclineReset: report.suites.inclineReset.after, projectileReset: report.suites.projectileReset.after, errors: report.errors }, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill();
server.close();
await sleep(200);
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
