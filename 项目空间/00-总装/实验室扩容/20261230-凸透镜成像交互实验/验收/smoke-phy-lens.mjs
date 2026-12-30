/* smoke-phy-lens.mjs — 凸透镜成像交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-lens.mjs <应用根> <输出目录>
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9350 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-phy-lens-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1300', 'about:blank'], { stdio: 'ignore' });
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
const waitFor = async (expr, timeout = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < timeout) { try { if (await evaluate(expr)) return true; } catch { /* context swap */ } await sleep(150); } return false; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1300, deviceScaleFactor: 1, mobile: false });

async function goto(hash = '#lens', { settle = 1100 } = {}) {
  await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + hash });
  await waitFor(`document.readyState==='complete'`);
  await sleep(settle);
}
async function setLens(vals) {
  return evaluate(`(function(){
    var s=${JSON.stringify(vals)};
    ['u','f','h'].forEach(function(k){
      if(s[k]!==undefined){ var el=document.getElementById('lens'+k.toUpperCase()); el.value=String(s[k]); el.dispatchEvent(new Event('input',{bubbles:true})); }
    });
    var r=window.PhyLens.state.result;
    var row=document.querySelector('#phy-lens tr.on');
    return { u:r.u, f:r.f, h:r.h, row:r.row, v:r.v, absV:r.absV, mag:r.mag, hi:r.hi, nature:r.nature, noImage:!!r.noImage, real:!!r.real,
      mu:document.getElementById('lensMu').textContent, mv:document.getElementById('lensMv').textContent, mhi:document.getElementById('lensMhi').textContent,
      mnature:document.getElementById('lensMnature').textContent, app:document.getElementById('lensApp').textContent,
      conclusion:document.getElementById('lensConclusion').textContent, caption:document.getElementById('lensCaption').textContent,
      formula:document.getElementById('lensFormula').textContent, rowOn:row?row.getAttribute('data-lens-row'):'' };
  })()`);
}

const report = { checks: {}, cases: {}, drag: {}, save: {}, fullLab: {}, layout: {}, errors: {} };
await goto('#lens');
await evaluate(`localStorage.removeItem('wb-lab-3d-records-v1'); 1`);
await goto('#lens');
report.checks.pageReady = await evaluate(`!!(window.PhyLens && window.PhyLens.VERSION==='1.1.0' && document.querySelector('.subtab[data-phy="lens"]').classList.contains('on') && document.getElementById('phy-lens').style.display!=='none' && document.getElementById('lensCanvas').width>200)`);
report.canvasPixels = await evaluate(`(function(){ var c=document.getElementById('lensCanvas'); var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; var n=0; for(var i=3;i<d.length;i+=4){ if(d[i]>20) n++; } return { painted:n, total:d.length/4, ok:n>2000 }; })()`);
report.checks.canvasPixels = report.canvasPixels.ok === true;
report.cases.u30 = await setLens({ u: 30, f: 10, h: 6 });
await evaluate(`document.getElementById('phy-lens').scrollIntoView({block:'start'}); 1`);
await sleep(350);
await shotTo('lens-u30-camera.png');

report.cases.u15 = await setLens({ u: 15 });
await sleep(300);
report.liveNote = await evaluate(`(function(){ var el=document.querySelector('.lnote'); return el?el.textContent.replace(/\\s+/g,' '):''; })()`);
await shotTo('lens-u15-projector.png');
report.cases.u10 = await setLens({ u: 10 });
await sleep(250); await shotTo('lens-u10-noimage.png');
report.cases.u6 = await setLens({ u: 6 });
await sleep(250); await shotTo('lens-u6-magnifier.png');
report.cases.u20 = await setLens({ u: 20 });
report.cases.f15 = await setLens({ u: 10, f: 15 });
report.cases.u40 = await setLens({ u: 40, f: 10 });

report.drag = await (async () => {
  await evaluate(`(function(){ var c=document.getElementById('lensCanvas'); c.scrollIntoView({block:'center'}); return 1; })()`);
  await sleep(350);
  const rect = await evaluate(`(function(){ var r=document.getElementById('lensCanvas').getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height}; })()`);
  const margin = rect.width < 420 ? 12 : 20;
  const scale = (rect.width / 2 - margin) / 60;
  const targetX = rect.left + rect.width / 2 - 44 * scale;
  const y = rect.top + rect.height * 0.56;
  const before = await evaluate(`window.PhyLens.state.u`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: targetX, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: targetX + 6, y, button: 'left' });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: targetX + 6, y, button: 'left', clickCount: 1 });
  await sleep(300);
  const after = await evaluate(`({ u:window.PhyLens.state.u, mu:document.getElementById('lensMu').textContent, row:window.PhyLens.state.result.row, rowOn:(document.querySelector('#phy-lens tr.on')||{}).getAttribute?document.querySelector('#phy-lens tr.on').getAttribute('data-lens-row'):'' })`);
  return { before, after, targetU: 44, rect: { width: rect.width, height: rect.height } };
})();
report.checks.dragChanged = report.drag.after.u !== report.drag.before && report.drag.after.u >= 42 && report.drag.after.u <= 45 && report.drag.after.mu.includes(String(report.drag.after.u.toFixed(1)));
await shotTo('lens-drag-u44.png');

await evaluate(`document.getElementById('lensReset').click(); 1`);
await sleep(200);
report.cases.reset = await evaluate(`({ u:window.PhyLens.state.u, f:window.PhyLens.state.f, h:window.PhyLens.state.h, row:window.PhyLens.state.result.row })`);
await evaluate(`document.getElementById('lensDemo').click(); 1`);
await sleep(450);
report.cases.demoStart = await evaluate(`({ demo:window.PhyLens.state.demo, text:document.getElementById('lensDemo').textContent, u:window.PhyLens.state.u })`);
await evaluate(`document.getElementById('lensDemo').click(); 1`);
await sleep(150);
report.cases.demoStop = await evaluate(`({ demo:window.PhyLens.state.demo, text:document.getElementById('lensDemo').textContent })`);

await evaluate(`document.getElementById('lensReset').click(); 1`);
await sleep(150);
report.screen = await evaluate(`(function(){
  function snap(){ var s=window.PhyLens.state; return { screen:s.screen, status:s.screenState?s.screenState.status:'', ok:!!(s.screenState&&s.screenState.ok), text:document.getElementById('lensScreenStatus').textContent, val:document.getElementById('lensScreenVal').textContent }; }
  var init=snap();
  var sl=document.getElementById('lensScreen'); sl.value='25'; sl.dispatchEvent(new Event('input',{bubbles:true}));
  var blur=snap();
  document.getElementById('lensFocusScreen').click();
  var focused=snap();
  return { init:init, blur:blur, focused:focused };
})()`);
await evaluate(`window.PhyLens.resetAll(); 1`);
report.dragScreen = await (async () => {
  await evaluate(`(function(){ var c=document.getElementById('lensCanvas'); c.scrollIntoView({block:'center'}); return 1; })()`);
  await sleep(300);
  const rect = await evaluate(`(function(){ var r=document.getElementById('lensCanvas').getBoundingClientRect(); return {left:r.left,top:r.top,width:r.width,height:r.height}; })()`);
  const margin = rect.width < 420 ? 12 : 20;
  const scale = (rect.width / 2 - margin) / 60;
  const x = rect.left + rect.width / 2 + 25 * scale;
  const y = rect.top + rect.height * 0.56;
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(250);
  const after = await evaluate(`({ screen:window.PhyLens.state.screen, status:window.PhyLens.state.screenState.status, text:document.getElementById('lensScreenStatus').textContent })`);
  return { after, target: 25 };
})();
report.trials = await evaluate(`(function(){
  document.getElementById('lensRecord').click();
  var u=document.getElementById('lensU'); u.value='15'; u.dispatchEvent(new Event('input',{bubbles:true}));
  document.getElementById('lensRecord').click();
  var rows=Array.from(document.querySelectorAll('#lensRows tr')).map(function(tr){ return tr.textContent.replace(/\\s+/g,' ').trim(); });
  return { n:window.PhyLens.state.trials.length, count:document.getElementById('lensCount').textContent, rows:rows, msg:document.getElementById('lensSaveMsg').textContent };
})()`);
await evaluate(`document.getElementById('phy-lens').scrollIntoView({block:'start'}); 1`);
await sleep(300);
await shotTo('lens-screen-records.png');
await evaluate(`document.getElementById('lensReset').click(); 1`);
await sleep(150);
await evaluate(`document.getElementById('lensSave').click(); 1`);
await sleep(500);
report.save = await evaluate(`(function(){
  var b=window.LabDataBridge; var recs=b&&b.records3D?b.records3D():[];
  var nb=window.LabNotebook&&window.LabNotebook.list?window.LabNotebook.list():[];
  return { records:recs.length, source:recs[0]?recs[0].source:'', subject:recs[0]?recs[0].subject:'', stationId:recs[0]?recs[0].stationId:'', experiment:recs[0]?recs[0].experiment:'', summary:recs[0]?recs[0].summary:'', note:document.getElementById('lensSaveMsg').textContent, nbCount:nb.length, nbLast:nb.length?JSON.stringify(nb[nb.length-1]).slice(0,220):'', fullHref:document.getElementById('lensFullLink').getAttribute('href') };
})()`);
await shotTo('lens-saved.png');

report.checks.defaultCase = report.cases.u30.row === 'u>2f' && report.cases.u30.v === 15 && report.cases.u30.nature === '倒立缩小实像' && report.cases.u30.mv === '15.0 cm' && report.cases.u30.mhi === '3.0 cm' && report.cases.u30.rowOn === 'u>2f' && report.cases.u30.conclusion.includes('照相机');
report.checks.projectorCase = report.cases.u15.row === 'f<u<2f' && report.cases.u15.v === 30 && report.cases.u15.nature === '倒立放大实像' && report.cases.u15.hi === 12 && report.cases.u15.rowOn === 'f<u<2f' && report.cases.u15.app.includes('投影仪') && report.cases.u15.conclusion.includes('投影仪');
report.checks.liveNoteSync = !!report.liveNote && report.liveNote.includes('15.0 cm') && report.liveNote.includes('倒立放大实像');
report.checks.noImageCase = report.cases.u10.noImage === true && report.cases.u10.mnature === '不成像' && report.cases.u10.mv.includes('不成像') && report.cases.u10.mhi === '—' && report.cases.u10.rowOn === 'u=f' && report.cases.u10.caption.includes('平行');
report.checks.magnifierCase = report.cases.u6.row === 'u<f' && report.cases.u6.real === false && Math.abs(report.cases.u6.v + 15) < 1e-9 && report.cases.u6.nature === '正立放大虚像' && report.cases.u6.hi === 15 && report.cases.u6.mv.includes('虚像') && report.cases.u6.rowOn === 'u<f' && report.cases.u6.conclusion.includes('放大镜');
report.checks.equalCase = report.cases.u20.row === 'u=2f' && report.cases.u20.v === 20 && report.cases.u20.nature === '倒立等大实像' && report.cases.u20.rowOn === 'u=2f';
report.checks.f15Case = report.cases.f15.row === 'u<f' && report.cases.f15.v === -30 && report.cases.f15.nature === '正立放大虚像' && report.cases.f15.rowOn === 'u<f';
report.checks.dragChanged = report.checks.dragChanged === true;
report.checks.resetCase = report.cases.reset.u === 30 && report.cases.reset.f === 10 && report.cases.reset.h === 6 && report.cases.reset.row === 'u>2f';
report.checks.demo = report.cases.demoStart.demo === true && report.cases.demoStart.text.includes('暂停') && report.cases.demoStart.u > 30 && report.cases.demoStop.demo === false && report.cases.demoStop.text.includes('自动演示');
report.checks.saveBridge = report.save.records === 1 && report.save.source === 'phy-lens' && report.save.subject === 'phy' && report.save.stationId === 'optics' && report.save.experiment.includes('凸透镜成像') && report.save.summary.includes('倒立缩小实像') && report.save.nbCount >= 1 && report.save.note.includes('全真数据桥') && report.save.note.includes('凸透镜成像');
report.checks.fullLink = report.save.fullHref === '全真实验室.html#station-optics';
report.checks.screenFocus = report.screen.init.screen === 15 && report.screen.init.status === 'clear' && report.screen.init.text.includes('像清晰') && report.screen.blur.screen === 25 && report.screen.blur.status === 'blur' && report.screen.blur.ok === false && report.screen.blur.text.includes('模糊光斑') && report.screen.blur.text.includes('向左移动光屏 10.0 cm') && report.screen.focused.screen === 15 && report.screen.focused.status === 'clear' && report.screen.focused.text.includes('像清晰');
report.checks.screenDrag = Math.abs(report.dragScreen.after.screen - 25) <= 0.5 && report.dragScreen.after.status === 'blur';
report.checks.trialTable = report.trials.n === 2 && report.trials.count === '2 组' && report.trials.rows.length === 2 && report.trials.rows[0].includes('30.0') && report.trials.rows[0].includes('15.0') && report.trials.rows[0].includes('倒立缩小实像') && report.trials.rows[1].includes('15.0') && report.trials.rows[1].includes('30.0') && report.trials.rows[1].includes('倒立放大实像');

await evaluate(`document.getElementById('lensFullLink').click(); 1`);
await waitFor(`location.hash==='#station-optics'`, 15000);
await waitFor(`document.querySelector('[data-ldb="fulllab-bar"]')`, 12000);
await sleep(700);
report.fullLab = await evaluate(`(function(){
  var bar=document.querySelector('[data-ldb="fulllab-bar"]');
  var sel=bar?bar.querySelector('select'):null;
  var opts=sel?Array.from(sel.options).map(function(o){return {v:o.value,t:o.textContent};}):[];
  var txt=bar?bar.textContent:'';
  return { hash:location.hash, opts:opts, text:txt, chartText:(bar&&bar.querySelector('[data-ldb="fulllab-chart-wrap"]'))?bar.querySelector('[data-ldb="fulllab-chart-wrap"]').textContent:'' };
})()`);
report.checks.fullLabConsumed = report.fullLab.opts.some((o) => o.v === 'phy-lens' && o.t === '凸透镜成像') && report.fullLab.text.includes('凸透镜成像') && report.fullLab.text.includes('倒立缩小实像');
await shotTo('lens-full-lab-records.png');

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await goto('#lens', { settle: 1200 });
report.layout = await evaluate(`(function(){
  var b=document.querySelector('#phy-lens .lens-rule-card .table-wrap');
  var c=document.getElementById('lensCanvas');
  return { innerWidth:innerWidth, scrollWidth:document.documentElement.scrollWidth, canvasW:c.getBoundingClientRect().width, tableScroll:b?b.scrollWidth:0, tableClient:b?b.clientWidth:0, row:window.PhyLens.state.result.row, u:window.PhyLens.state.u };
})()`);
report.checks.mobileNoOverflow = report.layout.scrollWidth <= report.layout.innerWidth + 1 && report.layout.tableScroll <= report.layout.tableClient + 1 && report.layout.canvasW > 250;
await evaluate(`(function(){ document.getElementById('phy-lens').scrollIntoView({block:'start'}); return 1; })()`);
await sleep(350);
await shotTo('lens-390.png');

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.checks.noErrors = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
const all = ['pageReady', 'canvasPixels', 'defaultCase', 'projectorCase', 'liveNoteSync', 'noImageCase', 'magnifierCase', 'equalCase', 'f15Case', 'dragChanged', 'resetCase', 'demo', 'screenFocus', 'screenDrag', 'trialTable', 'saveBridge', 'fullLink', 'fullLabConsumed', 'mobileNoOverflow', 'noErrors'];
report.checksPassed = all.filter((k) => report.checks[k] === true).length;
report.checksFailed = all.filter((k) => report.checks[k] !== true);
report.pass = report.checksFailed.length === 0;
fs.writeFileSync(path.join(OUT, 'phy-lens-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
