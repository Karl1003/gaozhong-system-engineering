/* smoke-phy-osc.mjs — 物理演示「电磁振荡 · 电磁波」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-osc.mjs <zones/lab 目录> <输出目录>
 */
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
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-phy-osc-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1250', 'about:blank'], { stdio: 'ignore' });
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
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });

const report = { page: '物理演示.html#osc', checks: {}, initial: {}, run: {}, drag: {}, damped: {}, params: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#osc' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1300);

report.checks.hasPhyOsc = await evaluate(`!!(window.PhyOsc && document.getElementById('phy-osc'))`);
report.checks.version = await evaluate(`window.PhyOsc ? window.PhyOsc.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="osc"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-osc')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('ocCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="osc"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.initial = await evaluate(`(function(){
  return { T:ocMT.textContent, f:ocMF.textContent, lambda:ocMLambda.textContent, imax:ocMImax.textContent, q:ocMQ.textContent, i:ocMI.textContent, ec:ocMEC.textContent, el:ocMEL.textContent, et:ocMET.textContent, state:ocState.textContent, warn:ocWarn.textContent, formula:ocFormula.textContent, caption:ocCaption.textContent, conclusion:ocConclusion.textContent, L:PhyOsc.state.L, C:PhyOsc.state.C, U0:PhyOsc.state.U0, damp:PhyOsc.state.damp, started:PhyOsc.state.started, playing:PhyOsc.state.playing, cycles:PhyOsc.state.cycles, rowOn:(document.querySelector('#phy-osc tr.on')||{}).dataset ? document.querySelector('#phy-osc tr.on').dataset.oscRow : '' };
})()`);
await evaluate(`(document.getElementById('phy-osc').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-osc-initial.png');

await evaluate(`document.getElementById('ocRun').click(), 1`);
await sleep(900);
report.run.mid = await evaluate(`({playing:PhyOsc.state.playing,started:PhyOsc.state.started,cycles:PhyOsc.state.cycles,runLabel:document.getElementById('ocRun').textContent,q:ocMQ.textContent,i:ocMI.textContent,ec:ocMEC.textContent,el:ocMEL.textContent,et:ocMET.textContent,state:ocState.textContent,warn:ocWarn.textContent,rowOn:(document.querySelector('#phy-osc tr.on')||{}).dataset ? document.querySelector('#phy-osc tr.on').dataset.oscRow : '',energySum:PhyOsc.state.result.ECnJ+PhyOsc.state.result.ELnJ})`);
await shotTo('phy-osc-running.png');
await evaluate(`document.getElementById('ocRecord').click(), 1`);
await sleep(200);

const dragRes = await evaluate(`(function(){
  return new Promise(function(resolve){
    var c=document.getElementById('ocCanvas'), r=c.getBoundingClientRect();
    var x1=r.left+r.width*0.34, x2=r.left+r.width*0.43, y=r.top+r.height*0.86;
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:11,clientX:x1,clientY:y}));
    setTimeout(function(){
      var mid={dragging:PhyOsc.state.dragging,playing:PhyOsc.state.playing,cycles:PhyOsc.state.cycles,q:ocMQ.textContent,i:ocMI.textContent,state:ocState.textContent,warn:ocWarn.textContent,rowOn:(document.querySelector('#phy-osc tr.on')||{}).dataset ? document.querySelector('#phy-osc tr.on').dataset.oscRow : '',runLabel:ocRun.textContent};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:11,clientX:x2,clientY:y}));
      setTimeout(function(){
        var moved={cycles:PhyOsc.state.cycles,q:ocMQ.textContent,i:ocMI.textContent,state:ocState.textContent,rowOn:(document.querySelector('#phy-osc tr.on')||{}).dataset ? document.querySelector('#phy-osc tr.on').dataset.oscRow : '',runLabel:ocRun.textContent};
        resolve({mid:mid,moved:moved});
      },80);
    },80);
  });
})()`);
report.drag = dragRes;
await sleep(120);
await shotTo('phy-osc-drag.png');
report.drag.after = await evaluate(`(function(){ var c=document.getElementById('ocCanvas'), r=c.getBoundingClientRect(); c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:11,clientX:r.left+r.width*0.43,clientY:r.top+r.height*0.86})); return {dragging:PhyOsc.state.dragging,cycles:PhyOsc.state.cycles,playing:PhyOsc.state.playing,runLabel:ocRun.textContent}; })()`);

await evaluate(`document.getElementById('ocReset').click(), 1`);
await sleep(200);
await evaluate(`(function(){ var d=document.getElementById('ocDamp'); d.checked=true; d.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await evaluate(`document.getElementById('ocRun').click(), 1`);
await sleep(900);
report.damped = await evaluate(`({playing:PhyOsc.state.playing,damp:PhyOsc.state.damp,cycles:PhyOsc.state.cycles,et:ocMET.textContent,ec:ocMEC.textContent,el:ocMEL.textContent,conclusion:ocConclusion.textContent,state:ocState.textContent,env:PhyOsc.state.result.env,etNum:PhyOsc.state.result.EtnJ})`);
await evaluate(`document.getElementById('ocRun').click(), 1`);
await sleep(180);
await shotTo('phy-osc-damped.png');

await evaluate(`document.getElementById('ocReset').click(), 1`);
await sleep(200);
report.params = await evaluate(`(function(){
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('ocL',500); set('ocC',1000); set('ocU0',10);
  var lo={T:ocMT.textContent,f:ocMF.textContent,lambda:ocMLambda.textContent,imax:ocMImax.textContent,ec:ocMEC.textContent,et:ocMET.textContent,caption:ocCaption.textContent,state:ocState.textContent};
  document.getElementById('ocRecord').click();
  set('ocL',10); set('ocC',20); set('ocU0',6);
  var hi={T:ocMT.textContent,f:ocMF.textContent,lambda:ocMLambda.textContent,imax:ocMImax.textContent,ec:ocMEC.textContent,et:ocMET.textContent,caption:ocCaption.textContent,state:ocState.textContent};
  document.getElementById('ocRecord').click();
  return {lo:lo,hi:hi};
})()`);
await sleep(200);
await shotTo('phy-osc-highfreq.png');
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#ocRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:ocCount.textContent,rowCount:rows.length,rows:rows,stateTrials:PhyOsc.state.trials.length}; })()`);

await evaluate(`document.getElementById('ocReset').click(), 1`);
await sleep(200);
await evaluate(`document.getElementById('ocRun').click(), 1`);
await sleep(550);
await evaluate(`document.getElementById('ocSave').click(), 1`);
await sleep(450);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('ocSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('电磁振荡')};
})()`);
report.checks.csvLines = await evaluate(`PhyOsc.csvOf(PhyOsc.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="transformer"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({oscDisplay:getComputedStyle(document.getElementById('phy-osc')).display,transformerOn:!!document.querySelector('.subtab[data-phy="transformer"].on'),playing:PhyOsc.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="osc"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({oscDisplay:getComputedStyle(document.getElementById('phy-osc')).display,tabOn:!!document.querySelector('.subtab[data-phy="osc"].on'),playing:PhyOsc.state.playing,runLabel:ocRun.textContent})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1200, deviceScaleFactor: 1, mobile: true });
await sleep(800);
await evaluate(`(document.getElementById('phy-osc').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-osc'); var c=document.getElementById('ocCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth};
})()`);
await shotTo('phy-osc-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, run = report.run.mid, drag = report.drag, damped = report.damped, pa = report.params, tr = report.trials, br = report.bridge, nr = report.narrow;
report.pass = c.hasPhyOsc && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 200 && c.canvasBox.h >= 300
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第四章') && c.picker.title.includes('电磁振荡') && c.picker.activeBook === 'x2'
  && ini.T === '1.257 μs' && ini.f === '795.8 kHz' && ini.lambda === '377 m' && ini.imax === '6.0 mA'
  && ini.q === '1.20 nC' && ini.i === '0.00 mA' && ini.ec === '3.60 nJ' && ini.el === '0.00 nJ' && ini.et === '3.60 nJ'
  && ini.state === '待起振' && ini.warn.includes('开关断开') && ini.formula.includes('T = 2π√(LC)') && ini.caption.includes('L=200 μH')
  && ini.conclusion.includes('电场能转化为磁场能') && ini.L === 200 && ini.C === 200 && ini.U0 === 6 && ini.damp === false && ini.started === false && ini.playing === false && ini.cycles === 0 && ini.rowOn === 'qmax'
  && run.playing === true && run.started === true && run.cycles > 0.05 && run.runLabel.includes('暂停')
  && run.et === '3.60 nJ' && Math.abs(run.energySum - 3.6) < 1e-6 && ['qmax','imax','exchange'].includes(run.rowOn)
  && run.warn.length > 8 && run.state.length > 2
  && drag.mid.dragging === true && drag.mid.playing === false && drag.mid.cycles > 0.2 && drag.mid.runLabel.includes('继续')
  && drag.moved.cycles > drag.mid.cycles + 0.05 && drag.moved.q !== drag.mid.q && ['qmax','imax','exchange'].includes(drag.moved.rowOn)
  && drag.after.dragging === false && drag.after.playing === false
  && damped.damp === true && damped.etNum < 3.58 && damped.etNum > 2.5 && damped.conclusion.includes('总能量减小') && damped.ec !== damped.el
  && pa.lo.T === '4.443 μs' && pa.lo.f === '225.1 kHz' && pa.lo.lambda === '1333 m' && pa.lo.imax === '14.1 mA' && pa.lo.ec === '50.00 nJ' && pa.lo.et === '50.00 nJ' && pa.lo.state === '待起振'
  && pa.hi.f === '11254.0 kHz' && pa.hi.lambda === '27 m' && pa.hi.T === '0.089 μs' && pa.hi.imax === '8.5 mA' && pa.hi.et === '0.36 nJ' && pa.hi.caption.includes('短波')
  && tr.rowCount === 3 && tr.stateTrials === 3 && tr.count === '3 组' && tr.rows[0].join(',').includes('795.8') && tr.rows[1].join(',').includes('225.1') && tr.rows[2].join(',').includes('11254.0')
  && br.msg.includes('已写入实验记录本与全真数据桥') && br.count === 1 && br.last && br.last.source === 'phy-osc' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('电磁振荡') && br.last.summary.includes('L=200 μH')
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-osc'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 4 && c.csvLines[0] === '次数,电感L/μH,电容C/pF,初始电压U₀/V,阻尼,周期T/μs,频率f/kHz,真空波长λ/m,最大电流Imax/mA,初始能量E₀/nJ,相位状态'
  && c.switchAway.oscDisplay === 'none' && c.switchAway.transformerOn === true && c.switchAway.playing === false
  && c.switchBack.oscDisplay !== 'none' && c.switchBack.tabOn === true && c.switchBack.playing === false && c.switchBack.runLabel.includes('继续')
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 460
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-osc-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy osc smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
