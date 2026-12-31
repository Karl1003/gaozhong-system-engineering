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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-cyclo-' + Date.now());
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

const helper = `function T(id){ var e=document.getElementById(id); return e?e.textContent:''; }`;
const report = { page: '物理演示.html#cyclo', checks: {}, initial: {}, run: {}, drag: {}, alpha: {}, finish: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#cyclo' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1500);

report.checks.hasPhyCyclo = await evaluate(`!!(window.PhyCyclo && document.getElementById('phy-cyclo'))`);
report.checks.version = await evaluate(`window.PhyCyclo ? window.PhyCyclo.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="cyclo"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-cyclo')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('cyCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="cyclo"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.sticky = await evaluate(`(function(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),txt:s.textContent.replace(/\\s+/g,' ').trim().slice(0,50),collapsed:s.classList.contains('collapsed')}; })()`);
report.checks.liveNote = await evaluate(`(function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),bottom:Math.round(window.innerHeight-r.bottom),collapsed:n.classList.contains('collapsed'),title:(n.querySelector('.lnote-title')||{}).textContent||''}; })()`);
report.initial = await evaluate(`(function(){ ${helper}
  return { particle:T('cyMParticle'), f:T('cyMF'), T:T('cyMT'), vmax:T('cyMVmax'), ek:T('cyMEk'), mk:T('cyMK'), ekNow:T('cyMEkNow'), r:T('cyMR'), v:T('cyMV'), sync:T('cyMSync'), state:T('cyState'), warn:T('cyWarn'), formula:T('cyFormula'), caption:T('cyCaption'), conclusion:T('cyConclusion'), bVal:T('cyBVal'), rVal:T('cyRVal'), uVal:T('cyUVal'), pState:PhyCyclo.state.particle, B:PhyCyclo.state.B, R:PhyCyclo.state.R, U:PhyCyclo.state.U, started:PhyCyclo.state.started, playing:PhyCyclo.state.playing, particleOn:document.querySelector('#phy-cyclo [data-cy-part="proton"]').classList.contains('on') };
})()`);
await evaluate(`(document.getElementById('phy-cyclo').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-cyclo-initial.png');

await evaluate(`document.getElementById('cyRun').click(), 1`);
await sleep(1300);
report.run = await evaluate(`(function(){ ${helper}
  return {playing:PhyCyclo.state.playing,started:PhyCyclo.state.started,phase:PhyCyclo.state.phase,runLabel:T('cyRun'),state:T('cyState'),warn:T('cyWarn'),mk:T('cyMK'),ekNow:T('cyMEkNow'),r:T('cyMR'),v:T('cyMV')};
})()`);
await shotTo('phy-cyclo-running.png');

report.drag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('cyCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var bx0=24, bx1=501, by=368, p=0.5;
    var px=rect.left+(bx0+(bx1-bx0)*p)*(rect.width/W), py=rect.top+by*(rect.height/H);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:31,clientX:px,clientY:py}));
    setTimeout(function(){
      var mid={dragging:PhyCyclo.state.dragging,phase:PhyCyclo.state.phase,playing:PhyCyclo.state.playing,runLabel:T('cyRun')};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:31,clientX:px,clientY:py}));
      setTimeout(function(){
        var moved={dragging:PhyCyclo.state.dragging,phase:PhyCyclo.state.phase,ekNow:T('cyMEkNow'),mk:T('cyMK'),r:T('cyMR'),v:T('cyMV'),state:T('cyState')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:31,clientX:px,clientY:py}));
        setTimeout(function(){ resolve({mid:mid,moved:moved,after:{dragging:PhyCyclo.state.dragging,phase:PhyCyclo.state.phase,playing:PhyCyclo.state.playing,runLabel:T('cyRun')}}); },80);
      },80);
    },80);
  });
})()`);
await sleep(150);
await shotTo('phy-cyclo-mid.png');
await evaluate(`document.getElementById('cyRecord').click(), 1`);
await sleep(150);

report.alpha = await evaluate(`(function(){ ${helper}
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  document.querySelector('#phy-cyclo [data-cy-part="alpha"]').click();
  set('cyB',2); set('cyR',0.5); set('cyU',100);
  var a={particle:PhyCyclo.state.particle,B:PhyCyclo.state.B,R:PhyCyclo.state.R,U:PhyCyclo.state.U,particleLabel:T('cyMParticle'),f:T('cyMF'),T:T('cyMT'),vmax:T('cyMVmax'),ek:T('cyMEk'),mk:T('cyMK'),state:T('cyState'),formula:T('cyFormula'),caption:T('cyCaption'),conclusion:T('cyConclusion'),alphaOn:document.querySelector('#phy-cyclo [data-cy-part="alpha"]').classList.contains('on'),protonOn:document.querySelector('#phy-cyclo [data-cy-part="proton"]').classList.contains('on')};
  document.getElementById('cyRecord').click();
  return a;
})()`);
await sleep(300);
await shotTo('phy-cyclo-alpha.png');
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#cyRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('cyCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyCyclo.state.trials.length}; })()`);

report.finish = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    PhyCyclo.state.phase=0.996; PhyCyclo.state.started=true;
    document.getElementById('cyRun').click();
    setTimeout(function(){ resolve({playing:PhyCyclo.state.playing,started:PhyCyclo.state.started,phase:PhyCyclo.state.phase,state:T('cyState'),runLabel:T('cyRun'),warn:T('cyWarn'),caption:T('cyCaption')}); }, 1400);
  });
})()`);
await sleep(150);
await shotTo('phy-cyclo-finished.png');

await evaluate(`document.getElementById('cyReset').click(), 1`);
await sleep(250);
report.checks.reset = await evaluate(`(function(){ ${helper}
  return {particle:PhyCyclo.state.particle,B:PhyCyclo.state.B,R:PhyCyclo.state.R,U:PhyCyclo.state.U,state:T('cyState'),ek:T('cyMEk'),f:T('cyMF'),trials:PhyCyclo.state.trials.length,saveMsg:T('cySaveMsg'),playing:PhyCyclo.state.playing,phase:PhyCyclo.state.phase};
})()`);
await evaluate(`document.getElementById('cySave').click(), 1`);
await sleep(450);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('cySaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('回旋加速器')};
})()`);
report.checks.csvLines = await evaluate(`PhyCyclo.csvOf(PhyCyclo.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="comm"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({cycloDisplay:getComputedStyle(document.getElementById('phy-cyclo')).display,commOn:!!document.querySelector('.subtab[data-phy="comm"].on'),playing:PhyCyclo.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="cyclo"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({cycloDisplay:getComputedStyle(document.getElementById('phy-cyclo')).display,tabOn:!!document.querySelector('.subtab[data-phy="cyclo"].on'),playing:PhyCyclo.state.playing})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1200, deviceScaleFactor: 1, mobile: true });
await sleep(800);
await evaluate(`(document.getElementById('phy-cyclo').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-cyclo'); var c=document.getElementById('cyCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth};
})()`);
await shotTo('phy-cyclo-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, run = report.run, drag = report.drag, al = report.alpha, fi = report.finish, tr = report.trials, br = report.bridge, nr = report.narrow, rs = c.reset, aw = c.switchAway, bk = c.switchBack;
report.pass = c.hasPhyCyclo && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 300
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第一章') && c.picker.title.includes('回旋加速器') && c.picker.activeBook === 'x2'
  && c.sticky && c.sticky.shown === true && c.sticky.pos === 'fixed' && c.sticky.collapsed === true && c.sticky.w <= 100
  && c.liveNote && c.liveNote.shown === true && c.liveNote.pos === 'fixed' && c.liveNote.collapsed === true && c.liveNote.title.includes('实时')
  && ini.particle.includes('质子') && ini.f === '15.25 MHz' && ini.T === '65.6 ns' && ini.vmax.startsWith('4.79×10⁷') && ini.ek === '11.96 MeV'
  && ini.mk === '0 次 / 120 次' && ini.ekNow === '0.00 MeV' && ini.r === '0.000 m' && ini.sync === 'f_电 = f_回旋 = 15.25 MHz'
  && ini.state === '待启动' && ini.warn.includes('尚未启动') && ini.formula.includes('f = qB/(2πm) = 15.25 MHz') && ini.formula.includes('Ekmax = q²B²R²/(2m) = 11.96 MeV')
  && ini.caption.includes('质子 ¹H⁺') && ini.caption.includes('B=1.00 T') && ini.conclusion.includes('与加速电压 U 无关')
  && ini.bVal === '1.00 T' && ini.rVal === '0.50 m' && ini.uVal === '100 kV' && ini.pState === 'proton' && ini.B === 1 && ini.R === 0.5 && ini.U === 100 && ini.started === false && ini.playing === false && ini.particleOn === true
  && run.playing === true && run.started === true && run.phase > 0.03 && run.runLabel.includes('暂停') && run.state === '回旋中' && run.warn.includes('回旋频率') && run.ekNow !== '0.00 MeV'
  && drag.mid.dragging === true && drag.mid.playing === false && Math.abs(drag.moved.phase - 0.5) < 0.03 && drag.moved.ekNow === '5.93 MeV' && drag.moved.mk.includes('/ 120 次') && (drag.moved.mk.startsWith('59 次') || drag.moved.mk.startsWith('60 次')) && drag.moved.r === '0.352 m' && drag.moved.state === '回旋中'
  && drag.after.dragging === false && drag.after.playing === false && Math.abs(drag.after.phase - 0.5) < 0.03
  && al.particle === 'alpha' && al.B === 2 && al.R === 0.5 && al.U === 100 && al.alphaOn === true && al.protonOn === false
  && al.f === '15.25 MHz' && al.ek === '47.84 MeV' && al.vmax.startsWith('4.79×10⁷') && al.mk === '0 次 / 240 次' && al.state === '待启动'
  && al.caption.includes('α 粒子') && al.caption.includes('B=2.00 T') && al.conclusion.includes('47.84 MeV')
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组'
  && tr.rows[0].join(',') === '1,质子 ¹H⁺,1.00,0.50,100,15.25,65.6,11.96,119,59.5,Ekmax 由 R、B 决定'
  && tr.rows[1].join(',') === '2,α 粒子 ⁴He²⁺,2.00,0.50,100,15.25,65.6,47.84,239,119.5,Ekmax 由 R、B 决定'
  && fi.phase === 1 && fi.playing === false && fi.state === '已引出' && fi.runLabel.includes('重新演示') && fi.warn.includes('到达 D 形盒边缘') && fi.caption.includes('α 粒子')
  && rs.particle === 'proton' && rs.B === 1 && rs.R === 0.5 && rs.U === 100 && rs.state === '待启动' && rs.ek === '11.96 MeV' && rs.f === '15.25 MHz' && rs.trials === 2 && rs.playing === false && rs.phase === 0 && rs.saveMsg.includes('已复位到初始工况')
  && br.msg.includes('已写入实验记录本与全真数据桥（来源「回旋加速器」') && br.msg.includes('电学平台工位') && br.count === 1 && br.last && br.last.source === 'phy-cyclo' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('回旋加速器') && br.last.summary.includes('f=15.25 MHz') && br.last.summary.includes('Ekmax=11.96 MeV')
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-cyclo'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 3 && c.csvLines[0] === '次数,粒子,B/T,R/m,U/kV,f/MHz,T/ns,Ekmax/MeV,加速次数,回旋圈数,结论' && c.csvLines[2] === '2,α 粒子 ⁴He²⁺,2.00,0.50,100,15.25,65.6,47.84,239,119.5,Ekmax 由 R、B 决定'
  && aw.cycloDisplay === 'none' && aw.commOn === true && aw.playing === false
  && bk.cycloDisplay !== 'none' && bk.tabOn === true && bk.playing === false
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 500
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-cyclo-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy cyclo smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
