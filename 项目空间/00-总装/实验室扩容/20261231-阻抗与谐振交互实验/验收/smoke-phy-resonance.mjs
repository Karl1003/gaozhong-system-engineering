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
const PORT = 11000 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-phy-resonance-' + Date.now());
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

const report = { page: '物理演示.html#resonance', checks: {}, initial: {}, drag: {}, tuned: {}, sweep: {}, paused: {}, reset: {}, rl: {}, key: {}, rc: {}, r: {}, bridge: {}, trials: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#resonance' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1600);

report.checks.hasPhyResonance = await evaluate(`!!(window.PhyResonance && window.PhyResonanceModel && window.PhyResonanceDraw && document.getElementById('phy-resonance'))`);
report.checks.version = await evaluate(`window.PhyResonance ? window.PhyResonance.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="resonance"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-resonance')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('rsCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="resonance"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.sticky = await evaluate(`(function(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),txt:s.textContent.replace(/\\s+/g,' ').trim().slice(0,50),collapsed:s.classList.contains('collapsed')}; })()`);
report.checks.liveNote = await evaluate(`(function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),bottom:Math.round(window.innerHeight-r.bottom),collapsed:n.classList.contains('collapsed'),title:(n.querySelector('.lnote-title')||{}).textContent||''}; })()`);
const snapHelp = `
  function T(id){ var e=document.getElementById(id); return e?e.textContent:''; }
  function rowOn(){ var x=document.querySelector('#phy-resonance [data-rs-row].on'); return x?x.getAttribute('data-rs-row'):''; }
  function modeOn(){ var b=document.querySelector('#phy-resonance [data-rs-mode].on'); return b?b.getAttribute('data-rs-mode'):''; }
  function dis(id){ var e=document.getElementById(id); return e?e.disabled:null; }
  function rowDis(id){ var e=document.getElementById(id); return e?e.classList.contains('rs-disabled'):null; }`;

report.initial = await evaluate(`(function(){ ${snapHelp}
  return {mode:PhyResonance.state.mode,modeOn:modeOn(),state:T('rsState'),warn:T('rsWarn'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),u:T('rsMU'),f0:T('rsMF0'),q:T('rsMQ'),formula:T('rsFormula'),conclusion:T('rsConclusion'),caption:T('rsCaption'),saveMsg:T('rsSaveMsg'),count:T('rsCount'),rowOn:rowOn(),run:T('rsRun'),tuneDisabled:dis('rsTune'),lDisabled:dis('rsL'),cDisabled:dis('rsC'),started:PhyResonance.state.started,playing:PhyResonance.state.playing,trials:PhyResonance.state.trials.length,f:PhyResonance.state.f};
})()`);
await evaluate(`(document.getElementById('phy-resonance').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-resonance-initial.png');

report.drag = await evaluate(`(function(){ ${snapHelp}
  return new Promise(function(resolve){
    var c=document.getElementById('rsCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var L=PhyResonance.layoutFor(W,H);
    var x0=L.track.x+L.track.w*((50-5)/(250-5)), x1=L.track.x+L.track.w*((100-5)/(250-5)), y=L.track.hitY;
    var px0=rect.left+x0*(rect.width/W), px1=rect.left+x1*(rect.width/W), py=rect.top+y*(rect.height/H);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:81,clientX:px0,clientY:py}));
    setTimeout(function(){
      var mid={dragging:PhyResonance.state.dragging,playing:PhyResonance.state.playing,started:PhyResonance.state.started};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:81,clientX:px1,clientY:py}));
      setTimeout(function(){
        var moved={dragging:PhyResonance.state.dragging,f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),warn:T('rsWarn'),caption:T('rsCaption'),formula:T('rsFormula')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:81,clientX:px1,clientY:py}));
        setTimeout(function(){ resolve({mid:mid,moved:moved,after:{dragging:PhyResonance.state.dragging,f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),warn:T('rsWarn'),formula:T('rsFormula'),caption:T('rsCaption'),run:T('rsRun')}}); },140);
      },140);
    },140);
  });
})()`);
await sleep(180);
await shotTo('phy-resonance-drag-100hz.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

report.tuned = await evaluate(`(function(){ ${snapHelp}
  document.getElementById('rsTune').click();
  return {f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),u:T('rsMU'),f0:T('rsMF0'),q:T('rsMQ'),warn:T('rsWarn'),formula:T('rsFormula'),caption:T('rsCaption'),saveMsg:T('rsSaveMsg'),trials:PhyResonance.state.trials.length,started:PhyResonance.state.started};
})()`);
await sleep(260);
await shotTo('phy-resonance-tuned.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

await evaluate(`document.getElementById('rsRun').click(), 1`);
await sleep(1150);
report.sweep = await evaluate(`(function(){ ${snapHelp}
  return {playing:PhyResonance.state.playing,started:PhyResonance.state.started,f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),warn:T('rsWarn'),run:T('rsRun'),formula:T('rsFormula'),caption:T('rsCaption')};
})()`);
await shotTo('phy-resonance-running.png');
await evaluate(`document.getElementById('rsRun').click(), 1`);
await sleep(180);
report.paused = await evaluate(`(function(){ ${snapHelp}
  return {playing:PhyResonance.state.playing,f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),warn:T('rsWarn'),run:T('rsRun'),formula:T('rsFormula')};
})()`);
await sleep(420);
report.pausedStable = await evaluate(`({playing:PhyResonance.state.playing,f:PhyResonance.state.f,state:document.getElementById('rsState').textContent})`);
await shotTo('phy-resonance-paused.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

report.reset = await evaluate(`(function(){ ${snapHelp}
  document.getElementById('rsReset').click();
  return {mode:PhyResonance.state.mode,f:PhyResonance.state.f,R:PhyResonance.state.R,L:PhyResonance.state.L,C:PhyResonance.state.C,U:PhyResonance.state.U,state:T('rsState'),phase:T('rsMPhase'),z:T('rsMZ'),i:T('rsMI'),warn:T('rsWarn'),saveMsg:T('rsSaveMsg'),trials:PhyResonance.state.trials.length,playing:PhyResonance.state.playing,started:PhyResonance.state.started,run:T('rsRun'),rowOn:rowOn()};
})()`);
await sleep(180);

report.rl = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-resonance [data-rs-mode="rl"]').click();
  return {mode:PhyResonance.state.mode,modeOn:modeOn(),state:T('rsState'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),warn:T('rsWarn'),formula:T('rsFormula'),caption:T('rsCaption'),saveMsg:T('rsSaveMsg'),rowOn:rowOn(),tuneDisabled:dis('rsTune'),lDisabled:dis('rsL'),cDisabled:dis('rsC'),lRowDis:rowDis('rsLRow'),cRowDis:rowDis('rsCRow'),pressed:document.querySelector('#phy-resonance [data-rs-mode="rl"]').getAttribute('aria-pressed'),started:PhyResonance.state.started};
})()`);
await sleep(240);
await shotTo('phy-resonance-rl.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

report.key = await evaluate(`(function(){ ${snapHelp}
  var c=document.getElementById('rsCanvas');
  c.focus();
  c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true,cancelable:true}));
  return {f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),warn:T('rsWarn'),formula:T('rsFormula'),caption:T('rsCaption'),fVal:T('rsFVal')};
})()`);
await sleep(180);

report.rc = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-resonance [data-rs-mode="rc"]').click();
  return {mode:PhyResonance.state.mode,modeOn:modeOn(),f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),warn:T('rsWarn'),formula:T('rsFormula'),caption:T('rsCaption'),saveMsg:T('rsSaveMsg'),rowOn:rowOn(),tuneDisabled:dis('rsTune'),lDisabled:dis('rsL'),cDisabled:dis('rsC'),lRowDis:rowDis('rsLRow'),cRowDis:rowDis('rsCRow'),pressed:document.querySelector('#phy-resonance [data-rs-mode="rc"]').getAttribute('aria-pressed')};
})()`);
await sleep(240);
await shotTo('phy-resonance-rc.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

report.r = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-resonance [data-rs-mode="r"]').click();
  return {mode:PhyResonance.state.mode,modeOn:modeOn(),f:PhyResonance.state.f,state:T('rsState'),phase:T('rsMPhase'),react:T('rsMReact'),z:T('rsMZ'),i:T('rsMI'),phi:T('rsMPhi'),u:T('rsMU'),warn:T('rsWarn'),formula:T('rsFormula'),conclusion:T('rsConclusion'),caption:T('rsCaption'),saveMsg:T('rsSaveMsg'),rowOn:rowOn(),tuneDisabled:dis('rsTune'),lDisabled:dis('rsL'),cDisabled:dis('rsC'),lRowDis:rowDis('rsLRow'),cRowDis:rowDis('rsCRow'),pressed:document.querySelector('#phy-resonance [data-rs-mode="r"]').getAttribute('aria-pressed')};
})()`);
await sleep(240);
await shotTo('phy-resonance-r.png');
await evaluate(`document.getElementById('rsRecord').click(), 1`);
await sleep(160);

report.bridge = await evaluate(`(function(){
  document.getElementById('rsSave').click();
  var msg=document.getElementById('rsSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot(localStorage):null;
  var chart=window.LabDataBridge&&LabDataBridge.recordChartHtml?LabDataBridge.recordChartHtml(LabDataBridge.records3D(localStorage),{title:'全部记录',withSubject:true}):'';
  var term=window.LabDataBridge&&LabDataBridge.terminalData?LabDataBridge.terminalData(localStorage,{subject:'phy',stationId:'elec'}):null;
  var rec0=term&&term.recent&&term.recent[0]?term.recent[0]:null;
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{version:snap.version,records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,label:LabDataBridge.sourceLabel?LabDataBridge.sourceLabel('phy-resonance'):'',color:LabDataBridge.SOURCE_COLORS?LabDataBridge.SOURCE_COLORS['phy-resonance']:'',chartHas:chart.includes('阻抗与谐振'),term:rec0?{source:rec0.source,sourceLabel:rec0.sourceLabel,href:rec0.href}:null};
})()`);
await sleep(260);

report.trials = await evaluate(`(function(){
  var rows=Array.from(document.querySelectorAll('#rsRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});});
  var before=document.getElementById('rsSaveMsg').textContent;
  var csv=PhyResonance.exportCsv();
  var after=document.getElementById('rsSaveMsg').textContent;
  return {count:document.getElementById('rsCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyResonance.state.trials.length,csv:csv,msgBefore:before,msgAfter:after,tableWrap:(function(){ var w=document.querySelector('#rsRows').closest('.table-wrap'); return {sw:w.scrollWidth,cw:w.clientWidth}; })()};
})()`);
await sleep(220);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="transformer"]').click(); return 1; })()`);
await sleep(280);
report.checks.switchAway = await evaluate(`({resonanceDisplay:getComputedStyle(document.getElementById('phy-resonance')).display,transformerOn:!!document.querySelector('.subtab[data-phy="transformer"].on'),playing:PhyResonance.state.playing,visible:PhyResonance.state.visible})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="resonance"]').click(); return 1; })()`);
await sleep(320);
report.checks.switchBack = await evaluate(`({resonanceDisplay:getComputedStyle(document.getElementById('phy-resonance')).display,tabOn:!!document.querySelector('.subtab[data-phy="resonance"].on'),playing:PhyResonance.state.playing,visible:PhyResonance.state.visible,mode:PhyResonance.state.mode,state:document.getElementById('rsState').textContent})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1320, deviceScaleFactor: 1, mobile: true });
await sleep(850);
await evaluate(`(document.getElementById('phy-resonance').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(320);
report.narrow = await evaluate(`(function(){ ${snapHelp}
  var p=document.getElementById('phy-resonance'); var c=document.getElementById('rsCanvas'); var r=c.getBoundingClientRect();
  var s=document.getElementById('labSticky'), sr=s.getBoundingClientRect(), scs=getComputedStyle(s);
  var n=document.querySelector('.lnote-fixed'), nr=n.getBoundingClientRect(), ncs=getComputedStyle(n);
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth,state:T('rsState'),sticky:{pos:scs.position,collapsed:s.classList.contains('collapsed'),w:Math.round(sr.width),h:Math.round(sr.height)},liveNote:{pos:ncs.position,collapsed:n.classList.contains('collapsed'),w:Math.round(nr.width),h:Math.round(nr.height)}};
})()`);
await shotTo('phy-resonance-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, dr = report.drag, tu = report.tuned, sc = report.sweep, pa = report.paused, rs = report.reset, rl = report.rl, ky = report.key, rc = report.rc, r0 = report.r, tr = report.trials, br = report.bridge, nr = report.narrow, aw = c.switchAway, bk = c.switchBack;
report.pass = c.hasPhyResonance && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 360
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第三章') && c.picker.title.includes('阻抗与谐振') && c.picker.activeBook === 'x2'
  && c.sticky && c.sticky.shown === true && c.sticky.pos === 'fixed' && c.sticky.collapsed === true && c.sticky.w <= 100 && c.sticky.h <= 40
  && c.liveNote && c.liveNote.shown === true && c.liveNote.pos === 'fixed' && c.liveNote.collapsed === true && c.liveNote.w <= 180 && c.liveNote.h <= 44 && c.liveNote.title.includes('实时')
  && ini.mode === 'rlc' && ini.modeOn === 'rlc' && ini.state === '待观察' && ini.phase === '容性 · u 滞后 i' && ini.react === 'XL 157.1 Ω · XC 159.2 Ω' && ini.z === '20.1 Ω' && ini.i === '0.497 A' && ini.phi === '-5.9°' && ini.u === 'UR 9.9 · UL 78.1 · UC 79.2 V' && ini.f0 === '50.3 Hz' && ini.q === '7.91'
  && ini.warn.includes('待观察') && ini.formula.includes('f₀ = 1/(2π√(LC)) = 50.3 Hz') && ini.conclusion.includes('串联谐振') && ini.caption.includes('50.0 Hz') && ini.caption.includes('容性 · u 滞后 i') && ini.saveMsg.includes('来源「阻抗与谐振」')
  && ini.run.includes('自动扫频') && ini.rowOn === 'rlc' && ini.tuneDisabled === false && ini.lDisabled === false && ini.cDisabled === false && ini.started === false && ini.playing === false && ini.trials === 0 && ini.f === 50
  && dr.mid.dragging === true && dr.mid.playing === false && dr.mid.started === true
  && dr.moved.dragging === true && dr.moved.f >= 99 && dr.moved.f <= 101 && dr.moved.state === '感性 · 超前' && dr.moved.phase === '感性 · u 超前 i' && dr.moved.z === '235.4 Ω' && dr.moved.i === '0.042 A' && dr.moved.phi === '85.1°' && dr.moved.warn.includes('正在拖动') && dr.moved.formula.includes('X = X_L−X_C')
  && dr.after.dragging === false && dr.after.f >= 99 && dr.after.f <= 101 && dr.after.warn.includes('RLC 串联呈感性') && dr.after.warn.includes('高于 f₀=50.3 Hz') && dr.after.formula.includes('Z = √(R²+X²)') && dr.after.caption.includes('感性 · u 超前 i') && dr.after.run.includes('自动扫频')
  && tu.f === 50.3 && tu.state === '谐振 · 同相' && tu.phase === '谐振 · u 与 i 同相' && tu.z === '20.0 Ω' && tu.i === '0.500 A' && tu.phi === '-0.5°' && tu.u === 'UR 10.0 · UL 79.0 · UC 79.1 V' && tu.f0 === '50.3 Hz' && tu.q === '7.91'
  && tu.warn.includes('RLC 串联达到谐振') && tu.warn.includes('可能高于电源电压 10.0 V') && tu.formula.includes('谐振：X≈0，I≈U/R') && tu.caption.includes('50.3 Hz') && tu.saveMsg.includes('已调谐到 f₀≈50.3 Hz') && tu.trials === 1 && tu.started === true
  && sc.playing === true && sc.started === true && sc.f > 60 && sc.state === '自动扫频中' && sc.run.includes('暂停扫频') && sc.phase === '感性 · u 超前 i' && sc.warn.includes('高于 f₀=50.3 Hz')
  && pa.playing === false && pa.state === '感性 · 超前' && pa.run.includes('自动扫频') && pa.warn.includes('已暂停自动扫频') && pa.warn.includes('可拖动底部频率轨道') && report.pausedStable.playing === false && report.pausedStable.f === pa.f && report.pausedStable.state === '感性 · 超前'
  && rs.mode === 'rlc' && rs.f === 50 && rs.R === 20 && rs.L === 0.5 && rs.C === 20 && rs.U === 10 && rs.state === '待观察' && rs.phase === '容性 · u 滞后 i' && rs.z === '20.1 Ω' && rs.warn.includes('待观察') && rs.saveMsg.includes('已复位「RLC 串联谐振」') && rs.trials === 3 && rs.playing === false && rs.started === false && rs.run.includes('自动扫频') && rs.rowOn === 'rlc'
  && rl.mode === 'rl' && rl.modeOn === 'rl' && rl.state === '感性 · 超前' && rl.phase === '感性 · u 超前 i' && rl.react === 'XL 157.1 Ω · XC —' && rl.z === '158.3 Ω' && rl.i === '0.063 A' && rl.phi === '82.7°' && rl.warn.includes('RL 串联：f=50.0 Hz 时 XL=2πfL=157.1 Ω') && rl.formula.includes('φ = arctan(X_L/R) = 82.7°') && rl.caption.includes('电阻 + 电感 RL') && rl.saveMsg.includes('已切换到「电阻 + 电感 RL」模式') && rl.rowOn === 'rl' && rl.tuneDisabled === true && rl.lDisabled === false && rl.cDisabled === true && rl.lRowDis === false && rl.cRowDis === true && rl.pressed === 'true' && rl.started === true
  && ky.f === 60 && ky.state === '感性 · 超前' && ky.phase === '感性 · u 超前 i' && ky.warn.includes('已用键盘微调') && ky.caption.includes('60.0 Hz') && ky.fVal === '60.0 Hz' && ky.formula.includes('X_L = 2πfL = 2π×60.0×0.50 = 188.5 Ω')
  && rc.mode === 'rc' && rc.modeOn === 'rc' && rc.f === 60 && rc.state === '容性 · 滞后' && rc.phase === '容性 · u 滞后 i' && rc.react === 'XL — · XC 132.6 Ω' && rc.z === '134.1 Ω' && rc.i === '0.075 A' && rc.phi === '-81.4°' && rc.warn.includes('RC 串联：f=60.0 Hz 时 XC=1/(2πfC)=132.6 Ω') && rc.formula.includes('X_C = 1/(2πfC)') && rc.caption.includes('电阻 + 电容 RC') && rc.saveMsg.includes('已切换到「电阻 + 电容 RC」模式') && rc.rowOn === 'rc' && rc.tuneDisabled === true && rc.lDisabled === true && rc.cDisabled === false && rc.lRowDis === true && rc.cRowDis === false && rc.pressed === 'true'
  && r0.mode === 'r' && r0.modeOn === 'r' && r0.f === 60 && r0.state === '纯电阻 · 同相' && r0.phase === '纯电阻 · 同相' && r0.react === 'XL — · XC —' && r0.z === '20.0 Ω' && r0.i === '0.500 A' && r0.phi === '0.0°' && r0.u === 'UR 10.0 · UL 0.0 · UC 0.0 V' && r0.warn.includes('纯电阻电路：频率改变时感抗与容抗均为 0') && r0.formula.includes('X_L = X_C = 0；Z = R = 20.0 Ω；I = U/Z = 10.0/20.0 = 0.500 A') && r0.conclusion.includes('不随频率变化') && r0.caption.includes('纯电阻 R') && r0.saveMsg.includes('已切换到「纯电阻 R」模式') && r0.rowOn === 'r' && r0.tuneDisabled === true && r0.lDisabled === true && r0.cDisabled === true && r0.lRowDis === true && r0.cRowDis === true && r0.pressed === 'true'
  && br.msg.includes('已保存：纯电阻 R｜f=60.0 Hz') && br.msg.includes('已写入实验记录本与全真数据桥（来源「阻抗与谐振」· 学科物理 · 电学平台工位）') && br.count === 1 && br.last && br.last.source === 'phy-resonance' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment === '阻抗与谐振 · 纯电阻 R' && br.last.summary.includes('纯电阻 · 同相')
  && br.snap && br.snap.version === '1.19.0' && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-resonance'] === 1 && br.label === '阻抗与谐振' && br.color === '#a78bfa' && br.chartHas === true && br.term && br.term.source === 'phy-resonance' && br.term.sourceLabel === '阻抗与谐振' && br.term.href === '物理演示.html#resonance'
  && tr.rowCount === 6 && tr.stateTrials === 6 && tr.count === '6 组' && tr.tableWrap.sw <= tr.tableWrap.cw + 1
  && tr.rows[0][0] === '1' && tr.rows[0][1] === 'RLC 串联谐振' && tr.rows[0][7].includes('感性 · u 超前 i')
  && tr.rows[1].join(',') === '2,RLC 串联谐振,50.3 Hz,158.0 Ω,158.2 Ω,20.0 Ω,0.500 A,谐振 · u 与 i 同相（φ=-0.5°）,RLC 谐振：XL≈XC=158.0 Ω，X≈0，Z≈R=20.0 Ω，I=0.500 A 达最大，u 与 i 同相'
  && tr.rows[2][0] === '3' && tr.rows[2][1] === 'RLC 串联谐振' && tr.rows[2][7].includes('感性 · u 超前 i')
  && tr.rows[3].join(',') === '4,电阻 + 电感 RL,50.0 Hz,157.1 Ω,—,158.3 Ω,0.063 A,感性 · u 超前 i（φ=82.7°）,RL 串联：XL=157.1 Ω>0，Z=158.3 Ω，I=0.063 A，u 超前 i 82.7°'
  && tr.rows[4].join(',') === '5,电阻 + 电容 RC,60.0 Hz,—,132.6 Ω,134.1 Ω,0.075 A,容性 · u 滞后 i（φ=-81.4°）,RC 串联：XC=132.6 Ω>0，Z=134.1 Ω，I=0.075 A，u 滞后 i 81.4°'
  && tr.rows[5].join(',') === '6,纯电阻 R,60.0 Hz,—,—,20.0 Ω,0.500 A,纯电阻 · 同相（φ=0.0°）,纯电阻 R：X=0，Z=R=20.0 Ω，I=0.500 A，u 与 i 同相'
  && Array.isArray(tr.csv) && tr.csv.length === 7 && tr.csv[0] === '次数,模式,频率,感抗 XL,容抗 XC,阻抗 Z,电流 I,相位,结论' && tr.csv[2].startsWith('2,RLC 串联谐振,50.3 Hz,') && tr.csv[6].includes('6,纯电阻 R,60.0 Hz,') && tr.msgAfter.includes('已导出「阻抗与谐振-测量数据.csv」（6 组）')
  && aw.resonanceDisplay === 'none' && aw.transformerOn === true && aw.playing === false && aw.visible === false
  && bk.resonanceDisplay !== 'none' && bk.tabOn === true && bk.playing === false && bk.visible === true && bk.mode === 'r' && bk.state === '纯电阻 · 同相'
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 510 && nr.canvasW > 280 && nr.sticky.pos === 'fixed' && nr.sticky.collapsed === true && nr.liveNote.pos === 'fixed' && nr.liveNote.collapsed === true
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-resonance-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy resonance smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify({ pass: report.pass, errors: report.errors, summary: { initial: report.initial, drag: report.drag.after, tuned: { f: report.tuned.f, state: report.tuned.state, z: report.tuned.z, phi: report.tuned.phi }, sweep: { f: report.sweep.f, state: report.sweep.state }, reset: { f: report.reset.f, state: report.reset.state, trials: report.reset.trials }, trials: report.trials.rowCount, narrow: report.narrow } }, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
