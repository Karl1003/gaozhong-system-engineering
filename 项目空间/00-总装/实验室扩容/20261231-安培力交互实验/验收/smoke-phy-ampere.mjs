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
const PORT = 9800 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-phy-ampere-' + Date.now());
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
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });

const helper = `function T(id){ var e=document.getElementById(id); return e?e.textContent:''; }`;
const report = { page: '物理演示.html#ampere', checks: {}, initial: {}, run: {}, drag: {}, reverse: {}, zero: {}, high: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#ampere' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1500);

report.checks.hasPhyAmpere = await evaluate(`!!(window.PhyAmpere && document.getElementById('phy-ampere'))`);
report.checks.version = await evaluate(`window.PhyAmpere ? window.PhyAmpere.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="ampere"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-ampere')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('amCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="ampere"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.sticky = await evaluate(`(function(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),txt:s.textContent.replace(/\\s+/g,' ').trim().slice(0,50),collapsed:s.classList.contains('collapsed')}; })()`);
report.checks.liveNote = await evaluate(`(function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),bottom:Math.round(window.innerHeight-r.bottom),collapsed:n.classList.contains('collapsed'),title:(n.querySelector('.lnote-title')||{}).textContent||''}; })()`);
report.initial = await evaluate(`(function(){ ${helper}
  return { F:T('amMF'), dirText:T('amMDir'), bil:T('amMBIL'), sin:T('amMSin'), thetaText:T('amMTheta'), IText:T('amMI'), LText:T('amML'), BText:T('amMB'), ratio:T('amMRatio'), dir2:T('amMDir2'), state:T('amState'), warn:T('amWarn'), formula:T('amFormula'), caption:T('amCaption'), conclusion:T('amConclusion'), bVal:T('amBVal'), iVal:T('amIVal'), lVal:T('amLVal'), thetaVal:T('amThetaVal'), dirBtn:T('amDirToggle'), quickOn:(document.querySelector('#phy-ampere [data-am-row].on')||{}).getAttribute?document.querySelector('#phy-ampere [data-am-row].on').getAttribute('data-am-row'):'', B:PhyAmpere.state.B, I:PhyAmpere.state.I, L:PhyAmpere.state.L, theta:PhyAmpere.state.theta, dir:PhyAmpere.state.dir, started:PhyAmpere.state.started, playing:PhyAmpere.state.playing };
})()`);
await evaluate(`(document.getElementById('phy-ampere').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-ampere-initial.png');

await evaluate(`document.getElementById('amRun').click(), 1`);
await sleep(1300);
report.run = await evaluate(`(function(){ ${helper}
  return {playing:PhyAmpere.state.playing,started:PhyAmpere.state.started,theta:PhyAmpere.state.theta,runLabel:T('amRun'),state:T('amState'),warn:T('amWarn'),F:T('amMF'),thetaLabel:T('amMTheta'),slider:document.getElementById('amTheta').value};
})()`);
await shotTo('phy-ampere-running.png');

report.drag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('amCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var h=PhyAmpere.handleOf();
    var px=rect.left+h.x*(rect.width/W), py=rect.top+h.y*(rect.height/H);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:41,clientX:px,clientY:py}));
    setTimeout(function(){
      var L=PhyAmpere.layoutFor(W,H);
      var tx=rect.left+(L.cx+Math.cos(Math.PI/6)*L.rodR)*(rect.width/W);
      var ty=rect.top+(L.cy-Math.sin(Math.PI/6)*L.rodR)*(rect.height/H);
      var mid={dragging:PhyAmpere.state.dragging,playing:PhyAmpere.state.playing,started:PhyAmpere.state.started};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:41,clientX:tx,clientY:ty}));
      setTimeout(function(){
        var moved={dragging:PhyAmpere.state.dragging,theta:PhyAmpere.state.theta,F:T('amMF'),dir:T('amMDir'),thetaLabel:T('amMTheta'),state:T('amState'),warn:T('amWarn'),slider:document.getElementById('amTheta').value};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:41,clientX:tx,clientY:ty}));
        setTimeout(function(){ resolve({mid:mid,moved:moved,after:{dragging:PhyAmpere.state.dragging,theta:PhyAmpere.state.theta,F:T('amMF'),warn:T('amWarn'),runLabel:T('amRun')}}); },100);
      },100);
    },100);
  });
})()`);
await sleep(180);
await shotTo('phy-ampere-drag30.png');
await evaluate(`document.getElementById('amRecord').click(), 1`);
await sleep(150);

report.reverse = await evaluate(`(function(){ ${helper}
  document.getElementById('amDirToggle').click();
  var s={dir:PhyAmpere.state.dir,dirText:T('amMDir'),F:T('amMF'),dir2:T('amMDir2'),btn:T('amDirToggle'),on:document.getElementById('amDirToggle').classList.contains('on'),pressed:document.getElementById('amDirToggle').getAttribute('aria-pressed'),warn:T('amWarn'),conclusion:T('amConclusion')};
  document.getElementById('amRecord').click();
  return s;
})()`);
await sleep(180);
await shotTo('phy-ampere-reverse.png');

report.zero = await evaluate(`(function(){ ${helper}
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  document.getElementById('amDirToggle').click();
  set('amTheta',0);
  var z={theta:PhyAmpere.state.theta,thetaLabel:T('amMTheta'),F:T('amMF'),dir:T('amMDir'),sin:T('amMSin'),ratio:T('amMRatio'),state:T('amState'),warn:T('amWarn'),formula:T('amFormula'),conclusion:T('amConclusion'),quickOn:(document.querySelector('#phy-ampere [data-am-row].on')||{}).getAttribute?document.querySelector('#phy-ampere [data-am-row].on').getAttribute('data-am-row'):''};
  return z;
})()`);
await sleep(180);
await shotTo('phy-ampere-zero.png');

report.zero.iZero = await evaluate(`(function(){ ${helper}
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('amTheta',90); set('amI',0);
  return {I:PhyAmpere.state.I,F:T('amMF'),dir:T('amMDir'),warn:T('amWarn'),formula:T('amFormula')};
})()`);
report.high = await evaluate(`(function(){ ${helper}
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('amB',1); set('amI',10); set('amL',0.5); set('amTheta',90);
  return {B:PhyAmpere.state.B,I:PhyAmpere.state.I,L:PhyAmpere.state.L,theta:PhyAmpere.state.theta,F:T('amMF'),bil:T('amMBIL'),ratio:T('amMRatio'),formula:T('amFormula'),caption:T('amCaption'),quickOn:(document.querySelector('#phy-ampere [data-am-row].on')||{}).getAttribute?document.querySelector('#phy-ampere [data-am-row].on').getAttribute('data-am-row'):''};
})()`);
await evaluate(`document.getElementById('amRecord').click(), 1`);
await sleep(250);
await shotTo('phy-ampere-high.png');

await evaluate(`document.getElementById('amReset').click(), 1`);
await sleep(300);
report.checks.reset = await evaluate(`(function(){ ${helper}
  return {B:PhyAmpere.state.B,I:PhyAmpere.state.I,L:PhyAmpere.state.L,theta:PhyAmpere.state.theta,dir:PhyAmpere.state.dir,F:T('amMF'),dirText:T('amMDir'),state:T('amState'),trials:PhyAmpere.state.trials.length,saveMsg:T('amSaveMsg'),playing:PhyAmpere.state.playing,runLabel:T('amRun')};
})()`);
await evaluate(`document.getElementById('amSave').click(), 1`);
await sleep(450);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('amSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{version:snap.version,records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('安培力')};
})()`);
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#amRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('amCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyAmpere.state.trials.length}; })()`);
report.checks.csvLines = await evaluate(`PhyAmpere.csvOf(PhyAmpere.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="comm"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({ampereDisplay:getComputedStyle(document.getElementById('phy-ampere')).display,commOn:!!document.querySelector('.subtab[data-phy="comm"].on'),playing:PhyAmpere.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="ampere"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({ampereDisplay:getComputedStyle(document.getElementById('phy-ampere')).display,tabOn:!!document.querySelector('.subtab[data-phy="ampere"].on'),playing:PhyAmpere.state.playing})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1320, deviceScaleFactor: 1, mobile: true });
await sleep(800);
await evaluate(`(document.getElementById('phy-ampere').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){ ${helper}
  var p=document.getElementById('phy-ampere'); var c=document.getElementById('amCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth,state:T('amState')};
})()`);
await shotTo('phy-ampere-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, run = report.run, drag = report.drag, rev = report.reverse, zero = report.zero, hi = report.high, tr = report.trials, br = report.bridge, nr = report.narrow, rs = c.reset, aw = c.switchAway, bk = c.switchBack;
report.pass = c.hasPhyAmpere && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 360
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第一章') && c.picker.title.includes('安培力') && c.picker.activeBook === 'x2'
  && c.sticky && c.sticky.shown === true && c.sticky.pos === 'fixed' && c.sticky.collapsed === true && c.sticky.w <= 100
  && c.liveNote && c.liveNote.shown === true && c.liveNote.pos === 'fixed' && c.liveNote.collapsed === true && c.liveNote.title.includes('实时')
  && ini.F === '0.50 N' && ini.dirText === '⊗ 垂直纸面向里' && ini.bil === '0.50 N' && ini.sin === '1.000' && ini.thetaText === '90°' && ini.ratio === '100 %'
  && ini.IText === '5.0 A' && ini.LText === '0.20 m' && ini.BText === '0.50 T' && ini.dir2 === '正向 →' && ini.state === '待演示' && ini.warn.includes('待演示')
  && ini.formula === 'F = BIL sinθ = 0.50 × 5.0 × 0.20 × sin90° = 0.50 N（⊗ 垂直纸面向里）'
  && ini.caption.includes('B=0.50 T') && ini.caption.includes('I=5.0 A') && ini.caption.includes('θ=90°') && ini.caption.includes('⊗ 垂直纸面向里')
  && ini.conclusion.includes('左手定则') && ini.conclusion.includes('最大值 F = BIL = 0.50 N')
  && ini.bVal === '0.50 T' && ini.iVal === '5.0 A' && ini.lVal === '0.20 m' && ini.thetaVal === '90°' && ini.dirBtn.includes('正向') && ini.quickOn === 'formula'
  && ini.B === 0.5 && ini.I === 5 && ini.L === 0.2 && ini.theta === 90 && ini.dir === 1 && ini.started === false && ini.playing === false
  && run.playing === true && run.started === true && Math.abs(run.theta - 90) > 2 && run.runLabel.includes('暂停') && run.state === '扫角中' && run.warn.includes('安培力 F =')
  && drag.mid.dragging === true && drag.mid.playing === false && drag.mid.started === true
  && Math.abs(drag.moved.theta - 30) <= 1 && drag.moved.F === '0.25 N' && drag.moved.dir === '⊗ 垂直纸面向里' && drag.moved.thetaLabel === '30°' && drag.moved.state === '已受力' && drag.moved.warn.includes('安培力 F =')
  && drag.after.dragging === false && Math.abs(drag.after.theta - 30) <= 1 && drag.after.F === '0.25 N' && drag.after.warn.includes('已拖动导体')
  && rev.dir === -1 && rev.dirText === '⊙ 垂直纸面向外' && rev.F === '0.25 N' && rev.dir2 === '反向 ←' && rev.on === true && rev.pressed === 'true' && rev.btn.includes('反向') && rev.warn.includes('反向电流') && rev.conclusion.includes('⊙')
  && zero.theta === 0 && zero.thetaLabel === '0°' && zero.F === '0.00 N' && zero.dir === '无安培力方向' && zero.sin === '0.000' && zero.ratio === '0 %' && zero.state === 'F=0' && zero.warn.includes('安培力为零') && zero.formula.includes('平行') && zero.conclusion.includes('不受安培力') && zero.quickOn === 'zero'
  && zero.iZero.I === 0 && zero.iZero.F === '0.00 N' && zero.iZero.dir === '无安培力方向' && zero.iZero.warn.includes('无电流') && zero.iZero.formula.includes('I=0')
  && hi.B === 1 && hi.I === 10 && hi.L === 0.5 && hi.theta === 90 && hi.F === '5.00 N' && hi.bil === '5.00 N' && hi.ratio === '100 %' && hi.formula.includes('sin90° = 5.00 N') && hi.caption.includes('B=1.00 T') && hi.caption.includes('I=10.0 A') && hi.quickOn === 'formula'
  && rs.B === 0.5 && rs.I === 5 && rs.L === 0.2 && rs.theta === 90 && rs.dir === 1 && rs.F === '0.50 N' && rs.dirText === '⊗ 垂直纸面向里' && rs.state === '待演示' && rs.trials === 3 && rs.playing === false && rs.saveMsg.includes('已复位到初始工况') && rs.runLabel.includes('开始')
  && tr.rowCount === 3 && tr.stateTrials === 3 && tr.count === '3 组'
  && tr.rows[0].join(',') === '1,0.50,5.0,0.20,30,0.500,0.250,⊗ 垂直纸面向里,F = BIL sinθ'
  && tr.rows[1].join(',') === '2,0.50,5.0,0.20,30,0.500,0.250,⊙ 垂直纸面向外,F = BIL sinθ'
  && tr.rows[2].join(',') === '3,1.00,10.0,0.50,90,1.000,5.000,⊗ 垂直纸面向里,F 最大 = BIL'
  && br.msg.includes('已写入实验记录本与全真数据桥（来源「安培力」') && br.msg.includes('电学平台工位') && br.count === 1 && br.last && br.last.source === 'phy-ampere' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('安培力') && br.last.summary.includes('F=0.50 N') && br.last.summary.includes('⊗ 垂直纸面向里')
  && br.snap && br.snap.version === '1.15.0' && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-ampere'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 4 && c.csvLines[0] === '次数,B/T,I/A,L/m,θ/°,sinθ,F/N,方向,结论' && c.csvLines[3].includes('F 最大 = BIL')
  && aw.ampereDisplay === 'none' && aw.commOn === true && aw.playing === false
  && bk.ampereDisplay !== 'none' && bk.tabOn === true && bk.playing === false
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 420 && nr.canvasW > 280
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-ampere-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy ampere smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
