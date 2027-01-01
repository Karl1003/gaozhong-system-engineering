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
const PORT = 11200 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-phy-sensor-v11-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1420', 'about:blank'], { stdio: 'ignore' });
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
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1420, deviceScaleFactor: 1, mobile: false });

const helper = `function T(id){ var e=document.getElementById(id); return e?e.textContent:''; }
  function disp(id){ var e=document.getElementById(id); return e?getComputedStyle(e).display:''; }
  function modeOn(){ var b=document.querySelector('#phy-sensor [data-se-mode].on'); return b?b.getAttribute('data-se-mode'):''; }
  function curveOn(){ var b=document.querySelector('#phy-sensor [data-se-curve].on'); return b?b.getAttribute('data-se-curve'):''; }
  function rowOn(){ var x=document.querySelector('#phy-sensor [data-se-row].on'); return x?x.getAttribute('data-se-row'):''; }
  function tuneSnap(){ return {cardDisp:disp('seTuneCard'),state:T('seTuneState'),summary:T('seTuneSummary'),hint:T('seTuneHint'),uLabel:T('seTuneUth'),rLabel:T('seTuneRp'),uDisabled:document.getElementById('seTuneUth').disabled,rDisabled:document.getElementById('seTuneRp').disabled,targetLabel:T('seTargetLabel'),targetVal:T('seTargetVal'),targetMin:document.getElementById('seTarget').min,targetMax:document.getElementById('seTarget').max,targetStep:document.getElementById('seTarget').step,targetNow:document.getElementById('seTarget').value}; }
  function curveSnap(){ return {barDisp:getComputedStyle(document.querySelector('#phy-sensor .se-curve-bar')).display,on:curveOn(),mode:PhySensor.state.curveMode,outPressed:document.querySelector('#phy-sensor [data-se-curve="out"]').getAttribute('aria-pressed'),rPressed:document.querySelector('#phy-sensor [data-se-curve="r"]').getAttribute('aria-pressed')}; }`;

const report = { page: '物理演示.html#sensor', model: 'PhySensor v1.1.0', checks: {}, initial: {}, rCurve: {}, rDrag: {}, tunedUth: {}, tunedRp: {}, outDrag: {}, boundaryLight: {}, heat: {}, heatR: {}, fan: {}, heatTuned: {}, boundaryHeat: {}, hall: {}, hallDrag: {}, hallLow: {}, lightBack: {}, bridge: {}, trials: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#sensor' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1600);

report.checks.hasPhySensor = await evaluate(`!!(window.PhySensor && window.PhySensorModel && window.PhySensorDraw && document.getElementById('phy-sensor'))`);
report.checks.version = await evaluate(`window.PhySensor ? window.PhySensor.VERSION : ''`);
report.checks.modelVersion = await evaluate(`window.PhySensorModel ? window.PhySensorModel.VERSION : ''`);
report.checks.bridgeVersion = await evaluate(`window.LabDataBridge ? window.LabDataBridge.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="sensor"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-sensor')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('seCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="sensor"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.sticky = await evaluate(`(function(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),collapsed:s.classList.contains('collapsed')}; })()`);
report.checks.liveNote = await evaluate(`(function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),collapsed:n.classList.contains('collapsed'),title:(n.querySelector('.lnote-title')||{}).textContent||''}; })()`);

report.initial = await evaluate(`(function(){ ${helper}
  return { mode:PhySensor.state.mode, modeOn:modeOn(), state:T('seState'), sensor:T('seMSensor'), input:T('seMInput'), sensorVal:T('seMSensorVal'), out:T('seMOut'), th:T('seMTh'), relay:T('seMRelay'), act:T('seMAct'), crit:T('seMCrit'), warn:T('seWarn'), formula:T('seFormula'), caption:T('seCaption'), conclusion:T('seConclusion'), saveMsg:T('seSaveMsg'), count:T('seCount'), rowOn:rowOn(), curve:curveSnap(), tune:tuneSnap(), luxRow:disp('seLuxRow'), tempRow:disp('seTempRow'), hallGroup:disp('seHallGroup'), luxVal:T('seLuxVal'), rpVal:T('seRpVal'), uthVal:T('seUthVal'), lux:PhySensor.state.lux, rp:PhySensor.state.rp, uth:PhySensor.state.uth, targetLux:PhySensor.state.targetLux, targetTemp:PhySensor.state.targetTemp, curveMode:PhySensor.state.curveMode, started:PhySensor.state.started, playing:PhySensor.state.playing, trials:PhySensor.state.trials.length };
})()`);
await evaluate(`(document.getElementById('phy-sensor').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('sensor-v11-initial.png');

await evaluate(`(document.querySelector('#phy-sensor [data-se-curve="r"]').click(), 1)`);
await sleep(300);
report.rCurve = await evaluate(`(function(){ ${helper}
  var cv=PhySensor.curveOf(PhySensor.state,'r');
  return {curve:curveSnap(),kind:cv.kind,points:cv.points.length,yMax:cv.yMax,yUnit:cv.yUnit,threshold:cv.threshold,thresholdText:cv.thresholdText,currentText:cv.currentText,crit:cv.criticalX,tune:tuneSnap()};
})()`);
await shotTo('sensor-v11-light-r-curve.png');

report.rDrag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('seCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var L=PhySensor.layoutFor(W,H), G=L.graph, b=PhySensor.graphBox(G);
    var cv=PhySensor.curveOf(PhySensor.state,'r');
    var x=(b.x0+b.x1)/2, h=b.y1-b.y0;
    var y0=b.y1-(cv.threshold/cv.yMax)*h, y1=b.y1-(6/cv.yMax)*h;
    function pt(x,y){ return {x:rect.left+x*(rect.width/W),y:rect.top+y*(rect.height/H)}; }
    var p0=pt(x,y0), p1=pt(x,y1);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:81,clientX:p0.x,clientY:p0.y}));
    setTimeout(function(){
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:81,clientX:p1.x,clientY:p1.y}));
      setTimeout(function(){
        var mid={dragging:PhySensor.state.dragging,dragKind:PhySensor.state.dragKind,uth:PhySensor.state.uth,msg:T('seWarn'),crit:T('seMCrit')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:81,clientX:p1.x,clientY:p1.y}));
        setTimeout(function(){ resolve({mid:mid,after:{dragging:PhySensor.state.dragging,dragKind:PhySensor.state.dragKind,uth:PhySensor.state.uth,uthVal:T('seUthVal'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),tune:tuneSnap(),curve:curveSnap(),saveMsg:T('seSaveMsg')}}); },160);
      },160);
    },160);
  });
})()`);
await sleep(200);
await shotTo('sensor-v11-light-r-dragged.png');

await evaluate(`(document.querySelector('#phy-sensor [data-se-curve="out"]').click(), 1)`);
await sleep(240);
report.checks.curveBackOut = await evaluate(`(function(){ ${helper} return curveSnap(); })()`);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);
report.checks.afterReset1 = await evaluate(`(function(){ ${helper} return {lux:PhySensor.state.lux,rp:PhySensor.state.rp,uth:PhySensor.state.uth,targetLux:PhySensor.state.targetLux,state:T('seState'),curveMode:PhySensor.state.curveMode,curve:curveSnap(),tune:tuneSnap()}; })()`);

await evaluate(`(document.getElementById('seTuneUth').click(), 1)`);
await sleep(260);
report.tunedUth = await evaluate(`(function(){ ${helper}
  return {uth:PhySensor.state.uth,rp:PhySensor.state.rp,uthVal:T('seUthVal'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),saveMsg:T('seSaveMsg'),tune:tuneSnap(),curve:curveSnap()};
})()`);
await shotTo('sensor-v11-light-tuned-uth.png');
await evaluate(`(document.getElementById('seRecord').click(), 1)`);
await sleep(180);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);
report.tunedRp = await evaluate(`(function(){ ${helper}
  document.getElementById('seTuneRp').click();
  return {rp:PhySensor.state.rp,uth:PhySensor.state.uth,afterClick:true};
})()`);
await sleep(260);
report.tunedRp = await evaluate(`(function(){ ${helper}
  return {rp:PhySensor.state.rp,uth:PhySensor.state.uth,rpVal:T('seRpVal'),crit:T('seMCrit'),out:T('seMOut'),state:T('seState'),warn:T('seWarn'),saveMsg:T('seSaveMsg'),tune:tuneSnap(),curve:curveSnap()};
})()`);
await shotTo('sensor-v11-light-tuned-rp.png');
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);

report.outDrag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('seCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var L=PhySensor.layoutFor(W,H), G=L.graph, b=PhySensor.graphBox(G);
    var x=(b.x0+b.x1)/2, h=b.y1-b.y0;
    var y0=b.y1-(6.5/12)*h, y1=b.y1-(6.0/12)*h;
    function pt(x,y){ return {x:rect.left+x*(rect.width/W),y:rect.top+y*(rect.height/H)}; }
    var p0=pt(x,y0), p1=pt(x,y1);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:82,clientX:p0.x,clientY:p0.y}));
    setTimeout(function(){
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:82,clientX:p1.x,clientY:p1.y}));
      setTimeout(function(){
        var mid={dragging:PhySensor.state.dragging,dragKind:PhySensor.state.dragKind,uth:PhySensor.state.uth,msg:T('seWarn'),crit:T('seMCrit')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:82,clientX:p1.x,clientY:p1.y}));
        setTimeout(function(){ resolve({mid:mid,after:{dragging:PhySensor.state.dragging,uth:PhySensor.state.uth,uthVal:T('seUthVal'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),tune:tuneSnap(),curve:curveSnap()}}); },160);
      },160);
    },160);
  });
})()`);
await sleep(180);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(180);

report.boundaryLight = await evaluate(`(function(){ ${helper}
  var el=document.getElementById('seTarget'); el.value='1'; el.dispatchEvent(new Event('input',{bubbles:true}));
  return {targetLux:PhySensor.state.targetLux,targetNow:el.value,tune:tuneSnap(),state:T('seState'),warn:T('seWarn')};
})()`);
await sleep(220);
await shotTo('sensor-v11-light-target1.png');
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);

await evaluate(`(document.querySelector('#phy-sensor [data-se-mode="heat"]').click(), 1)`);
await sleep(280);
report.heat = await evaluate(`(function(){ ${helper}
  return {mode:PhySensor.state.mode,modeOn:modeOn(),state:T('seState'),sensor:T('seMSensor'),input:T('seMInput'),sensorVal:T('seMSensorVal'),out:T('seMOut'),th:T('seMTh'),relay:T('seMRelay'),act:T('seMAct'),crit:T('seMCrit'),warn:T('seWarn'),formula:T('seFormula'),conclusion:T('seConclusion'),caption:T('seCaption'),saveMsg:T('seSaveMsg'),rowOn:rowOn(),curve:curveSnap(),tune:tuneSnap(),hallGroup:disp('seHallGroup'),tempVal:T('seTempVal')};
})()`);
await shotTo('sensor-v11-heat.png');
await evaluate(`(document.querySelector('#phy-sensor [data-se-curve="r"]').click(), 1)`);
await sleep(280);
report.heatR = await evaluate(`(function(){ ${helper}
  var cv=PhySensor.curveOf(PhySensor.state,'r');
  return {curve:curveSnap(),kind:cv.kind,points:cv.points.length,yMax:cv.yMax,yUnit:cv.yUnit,threshold:cv.threshold,thresholdText:cv.thresholdText,currentText:cv.currentText};
})()`);
await shotTo('sensor-v11-heat-r-curve.png');
await evaluate(`(document.querySelector('#phy-sensor [data-se-curve="out"]').click(), 1)`);
await sleep(200);

report.fan = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var t=document.getElementById('seTemp');
    var a0=PhySensor.state.angle, spd0=PhySensor.state.fanSpd;
    t.value='50'; t.dispatchEvent(new Event('input',{bubbles:true}));
    setTimeout(function(){
      var running={temp:PhySensor.state.tempC,relay:T('seMRelay'),act:T('seMAct'),state:T('seState'),fanSpd:PhySensor.state.fanSpd,angle:PhySensor.state.angle,out:T('seMOut')};
      t.value='25'; t.dispatchEvent(new Event('input',{bubbles:true}));
      setTimeout(function(){
        var coast={relay:T('seMRelay'),act:T('seMAct'),state:T('seState'),fanSpd:PhySensor.state.fanSpd,angle:PhySensor.state.angle};
        setTimeout(function(){
          var rest={fanSpd:PhySensor.state.fanSpd,angle:PhySensor.state.angle,act:T('seMAct'),state:T('seState')};
          resolve({a0:a0,spd0:spd0,running:running,coast:coast,rest:rest});
        },950);
      },170);
    },520);
  });
})()`);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(220);

report.heatTuned = await evaluate(`(function(){ ${helper}
  document.getElementById('seTuneUth').click();
  return {uth:PhySensor.state.uth,rp:PhySensor.state.rp,targetTemp:PhySensor.state.targetTemp};
})()`);
await sleep(260);
report.heatTuned = await evaluate(`(function(){ ${helper}
  return {uth:PhySensor.state.uth,rp:PhySensor.state.rp,uthVal:T('seUthVal'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),saveMsg:T('seSaveMsg'),tune:tuneSnap(),curve:curveSnap()};
})()`);
await shotTo('sensor-v11-heat-tuned.png');
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);
report.boundaryHeat = await evaluate(`(function(){ ${helper}
  var el=document.getElementById('seTarget'); el.value='0'; el.dispatchEvent(new Event('input',{bubbles:true}));
  return {targetTemp:PhySensor.state.targetTemp,targetNow:el.value,tune:tuneSnap(),state:T('seState'),warn:T('seWarn')};
})()`);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);

await evaluate(`(document.querySelector('#phy-sensor [data-se-mode="hall"]').click(), 1)`);
await sleep(280);
report.hall = await evaluate(`(function(){ ${helper}
  return {mode:PhySensor.state.mode,modeOn:modeOn(),state:T('seState'),sensor:T('seMSensor'),input:T('seMInput'),sensorVal:T('seMSensorVal'),out:T('seMOut'),th:T('seMTh'),relay:T('seMRelay'),act:T('seMAct'),crit:T('seMCrit'),warn:T('seWarn'),formula:T('seFormula'),caption:T('seCaption'),conclusion:T('seConclusion'),rowOn:rowOn(),curve:curveSnap(),tune:tuneSnap(),hallGroup:disp('seHallGroup'),pressed:document.querySelector('#phy-sensor [data-se-mode="hall"]').getAttribute('aria-pressed')};
})()`);
await shotTo('sensor-v11-hall.png');

report.hallDrag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('seCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var L=PhySensor.layoutFor(W,H), G=L.graph, b=PhySensor.graphBox(G);
    var cv=PhySensor.curveOf(PhySensor.state,'out');
    var x=(b.x0+b.x1)/2, h=b.y1-b.y0;
    var y0=b.y1-(cv.threshold/cv.yMax)*h, y1=b.y1-(10/cv.yMax)*h;
    function pt(x,y){ return {x:rect.left+x*(rect.width/W),y:rect.top+y*(rect.height/H)}; }
    var p0=pt(x,y0), p1=pt(x,y1);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:83,clientX:p0.x,clientY:p0.y}));
    setTimeout(function(){
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:83,clientX:p1.x,clientY:p1.y}));
      setTimeout(function(){
        var mid={dragging:PhySensor.state.dragging,dragKind:PhySensor.state.dragKind,hallUth:PhySensor.state.hallUth,msg:T('seWarn'),th:T('seMTh'),curve:curveSnap(),tune:tuneSnap()};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:83,clientX:p1.x,clientY:p1.y}));
        setTimeout(function(){ resolve({mid:mid,after:{dragging:PhySensor.state.dragging,hallUth:PhySensor.state.hallUth,th:T('seMTh'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),tune:tuneSnap(),curve:curveSnap()}}); },160);
      },160);
    },160);
  });
})()`);
await sleep(200);
await shotTo('sensor-v11-hall-threshold-dragged.png');
await evaluate(`(function(){ var el=document.getElementById('seHallB'); el.value='0.1'; el.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(220);
report.hallLow = await evaluate(`(function(){ ${helper}
  return {hallB:PhySensor.state.hallB,input:T('seMInput'),sensorVal:T('seMSensorVal'),out:T('seMOut'),relay:T('seMRelay'),act:T('seMAct'),crit:T('seMCrit'),state:T('seState'),warn:T('seWarn'),formula:T('seFormula'),caption:T('seCaption')};
})()`);
await evaluate(`(document.getElementById('seRecord').click(), 1)`);
await sleep(180);
await evaluate(`(document.getElementById('seReset').click(), 1)`);
await sleep(200);
report.checks.hallReset = await evaluate(`(function(){ ${helper}
  return {mode:PhySensor.state.mode,hallI:PhySensor.state.hallI,hallB:PhySensor.state.hallB,rpm:PhySensor.state.rpm,hallUth:PhySensor.state.hallUth,state:T('seState'),sensorVal:T('seMSensorVal'),act:T('seMAct'),crit:T('seMCrit'),trials:PhySensor.state.trials.length,tune:tuneSnap(),curve:curveSnap()};
})()`);

await evaluate(`(document.querySelector('#phy-sensor [data-se-mode="light"]').click(), 1)`);
await sleep(240);
report.lightBack = await evaluate(`(function(){ ${helper}
  return {mode:PhySensor.state.mode,modeOn:modeOn(),lux:PhySensor.state.lux,rp:PhySensor.state.rp,uth:PhySensor.state.uth,state:T('seState'),sensorVal:T('seMSensorVal'),out:T('seMOut'),act:T('seMAct'),crit:T('seMCrit'),rowOn:rowOn(),curve:curveSnap(),tune:tuneSnap(),trials:PhySensor.state.trials.length};
})()`);
report.bridge = await evaluate(`(function(){
  var bv=window.LabDataBridge?LabDataBridge.VERSION:'';
  document.getElementById('seSave').click();
  var msg=document.getElementById('seSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {bridgeVersion:bv,msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{version:snap.version,records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,barHasSensor:mh.includes('传感器')};
})()`);
await sleep(240);
report.trials = await evaluate(`(function(){
  var rows=Array.from(document.querySelectorAll('#seRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});});
  var csv=PhySensor.exportCsv();
  return {count:document.getElementById('seCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhySensor.state.trials.length,csv:csv,msgAfter:document.getElementById('seSaveMsg').textContent,tableWrap:(function(){ var w=document.querySelector('#seRows').closest('.table-wrap'); return {sw:w.scrollWidth,cw:w.clientWidth}; })()};
})()`);
await sleep(200);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="cyclo"]').click(); return 1; })()`);
await sleep(280);
report.checks.switchAway = await evaluate(`({sensorDisplay:getComputedStyle(document.getElementById('phy-sensor')).display,cycloOn:!!document.querySelector('.subtab[data-phy="cyclo"].on'),playing:PhySensor.state.playing,visible:PhySensor.state.visible})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="sensor"]').click(); return 1; })()`);
await sleep(320);
report.checks.switchBack = await evaluate(`(function(){ ${helper} return {sensorDisplay:getComputedStyle(document.getElementById('phy-sensor')).display,tabOn:!!document.querySelector('.subtab[data-phy="sensor"].on'),playing:PhySensor.state.playing,visible:PhySensor.state.visible,mode:PhySensor.state.mode,state:T('seState'),curve:curveSnap(),tune:tuneSnap()}; })()`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1420, deviceScaleFactor: 1, mobile: true });
await sleep(850);
await evaluate(`(document.getElementById('phy-sensor').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(320);
report.narrow = await evaluate(`(function(){ ${helper}
  var p=document.getElementById('phy-sensor'); var c=document.getElementById('seCanvas'); var r=c.getBoundingClientRect();
  var s=document.getElementById('labSticky'), sr=s.getBoundingClientRect(), scs=getComputedStyle(s);
  var n=document.querySelector('.lnote-fixed'), nr=n.getBoundingClientRect(), ncs=getComputedStyle(n);
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth,state:T('seState'),curveBarDisp:getComputedStyle(document.querySelector('#phy-sensor .se-curve-bar')).display,tuneCardDisp:disp('seTuneCard'),sticky:{pos:scs.position,collapsed:s.classList.contains('collapsed'),w:Math.round(sr.width),h:Math.round(sr.height)},liveNote:{pos:ncs.position,collapsed:n.classList.contains('collapsed'),w:Math.round(nr.width),h:Math.round(nr.height)}};
})()`);
await shotTo('sensor-v11-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, rc = report.rCurve, rd = report.rDrag, tu = report.tunedUth, trp = report.tunedRp, od = report.outDrag, bl = report.boundaryLight, he = report.heat, hr = report.heatR, fa = report.fan, ht = report.heatTuned, bh = report.boundaryHeat, ha = report.hall, hd = report.hallDrag, hl = report.hallLow, lb = report.lightBack, br = report.bridge, tr = report.trials, nr = report.narrow, aw = c.switchAway, bk = c.switchBack;
const fanDelta = (a, b) => { const d = (b - a + Math.PI * 4) % (Math.PI * 2); return d; };
report.fan.angleDeltaRun = fanDelta(fa.a0, fa.running.angle);
report.fan.angleDeltaCoast = fanDelta(fa.running.angle, fa.coast.angle);
report.fan.angleDeltaRest = fanDelta(fa.coast.angle, fa.rest.angle);

report.pass = c.hasPhySensor && c.version === '1.1.0' && c.modelVersion === '1.1.0' && c.bridgeVersion === '1.20.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 360
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第五章') && c.picker.title.includes('传感器') && c.picker.activeBook === 'x2'
  && c.sticky && c.sticky.shown === true && c.sticky.pos === 'fixed' && c.sticky.collapsed === true && c.sticky.w <= 100 && c.sticky.h <= 40
  && c.liveNote && c.liveNote.shown === true && c.liveNote.pos === 'fixed' && c.liveNote.collapsed === true && c.liveNote.w <= 180 && c.liveNote.h <= 44 && c.liveNote.title.includes('实时')
  && ini.mode === 'light' && ini.modeOn === 'light' && ini.state === '待观察' && ini.sensor === '光敏电阻' && ini.input === '50 lx' && ini.sensorVal === 'R = 3.81 kΩ' && ini.out === '8.69 V' && ini.th === '6.50 V' && ini.relay === '吸合' && ini.act === '路灯灭' && ini.crit === '临界光照 13.2 lx'
  && ini.warn.includes('待观察') && ini.warn.includes('整定') && ini.warn.includes('拖动曲线图的阈值线') && ini.formula.includes('临界光照 13.2 lx') && ini.caption.includes('路灯灭') && ini.conclusion.includes('整定')
  && ini.rowOn === 'light' && ini.luxRow !== 'none' && ini.tempRow === 'none' && ini.hallGroup === 'none' && ini.luxVal === '50 lx' && ini.rpVal === '10.0 kΩ' && ini.uthVal === '6.50 V'
  && ini.lux === 50 && ini.rp === 10 && ini.uth === 6.5 && ini.targetLux === 30 && ini.targetTemp === 35 && ini.curveMode === 'out' && ini.started === false && ini.playing === false && ini.trials === 0
  && ini.curve.barDisp !== 'none' && ini.curve.on === 'out' && ini.curve.outPressed === 'true' && ini.curve.rPressed === 'false'
  && ini.tune.cardDisp !== 'none' && ini.tune.state === '待整定' && ini.tune.summary.includes('目标 30 lx') && ini.tune.summary.includes('R_s*=5.17 kΩ') && ini.tune.summary.includes('距目标 −16.8 lx')
  && ini.tune.uLabel.includes('保 R_p=10.0 kΩ → U_th 6.50→7.90 V（临界 29.8 lx）') && ini.tune.rLabel.includes('保 U_th=6.50 V → R_p 10.0→6.0 kΩ（临界 31.0 lx）')
  && ini.tune.uDisabled === false && ini.tune.rDisabled === false && ini.tune.hint.includes('整定关系') && ini.tune.hint.includes('拖动阈值线')
  && ini.tune.targetLabel === '目标临界光照 E*' && ini.tune.targetVal === '30 lx' && ini.tune.targetMin === '1' && ini.tune.targetMax === '500' && ini.tune.targetStep === '1' && ini.tune.targetNow === '30'
  && rc.curve.barDisp !== 'none' && rc.curve.on === 'r' && rc.curve.mode === 'r' && rc.curve.outPressed === 'false' && rc.curve.rPressed === 'true'
  && rc.kind === 'r' && rc.points === 65 && rc.yMax === 50 && rc.yUnit === 'kΩ' && Math.abs(rc.threshold - 8.461538) < 1e-4 && rc.thresholdText === 'R_s* 8.46 kΩ' && rc.currentText === '3.81 kΩ' && rc.crit > 13 && rc.crit < 13.4
  && rd.mid.dragging === true && rd.mid.dragKind === 'uth' && rd.mid.uth === 7.5 && rd.mid.msg.includes('正在整定阈值线：U_th=7.50 V') && rd.mid.msg.includes('临界光照 23.4 lx') && rd.mid.crit === '临界光照 23.4 lx'
  && rd.after.dragging === false && rd.after.dragKind === '' && rd.after.uth === 7.5 && rd.after.uthVal === '7.50 V' && rd.after.crit === '临界光照 23.4 lx' && rd.after.state === '路灯灭' && rd.after.warn.includes('50 lx 高于临界光照 23.4 lx') && !rd.after.warn.includes('正在整定')
  && rd.after.tune.state === '待整定' && rd.after.tune.uLabel.includes('保 R_p=10.0 kΩ → U_th 7.50→7.90 V（临界 29.8 lx）') && rd.after.tune.uDisabled === false && rd.after.curve.on === 'r' && rd.after.saveMsg.includes('保存后记录')
  && c.curveBackOut.on === 'out' && c.curveBackOut.mode === 'out' && c.curveBackOut.outPressed === 'true' && c.curveBackOut.rPressed === 'false'
  && c.afterReset1.uth === 6.5 && c.afterReset1.rp === 10 && c.afterReset1.targetLux === 30 && c.afterReset1.state === '待观察' && c.afterReset1.curveMode === 'out' && c.afterReset1.tune.state === '待整定' && c.afterReset1.tune.uDisabled === false
  && tu.uth === 7.9 && tu.rp === 10 && tu.uthVal === '7.90 V' && tu.crit === '临界光照 29.8 lx' && tu.state === '路灯灭' && tu.warn.includes('整定完成：设 U_th=7.90 V → 临界光照 29.8 lx（目标 30 lx）') && tu.saveMsg.includes('保持 R_p=10.0 kΩ') && tu.saveMsg.includes('目标 30 lx')
  && tu.tune.state === '已整定' && tu.tune.uLabel === 'U_th 7.90 V 已对齐（临界 29.8 lx）' && tu.tune.rLabel === 'R_p 10.0 kΩ 已对齐（临界 29.8 lx）' && tu.tune.uDisabled === true && tu.tune.rDisabled === true && tu.tune.summary.includes('距目标 −0.2 lx') && tu.tune.hint.includes('均已对齐目标') && tu.tune.hint.includes('直接记录临界点')
  && trp.rp === 6 && trp.uth === 6.5 && trp.rpVal === '6.0 kΩ' && trp.crit === '临界光照 31.0 lx' && trp.out === '7.34 V' && trp.state === '路灯灭' && trp.warn.includes('整定完成：设 R_p=6.0 kΩ → 临界光照 31.0 lx（目标 30 lx）') && trp.saveMsg.includes('保持 U_th=6.50 V') && trp.saveMsg.includes('设 R_p=6.0 kΩ')
  && trp.tune.state === '已整定' && trp.tune.rLabel === 'R_p 6.0 kΩ 已对齐（临界 31.0 lx）' && trp.tune.uLabel.includes('保 R_p=6.0 kΩ → U_th 6.50→6.40 V（临界 29.3 lx）') && trp.tune.rDisabled === true && trp.tune.uDisabled === false && trp.tune.summary.includes('距目标 +1.0 lx') && trp.tune.hint.includes('当前已有一项整定到位')
  && od.mid.dragging === true && od.mid.dragKind === 'uth' && od.mid.uth === 6 && od.mid.msg.includes('正在整定阈值线：U_th=6.00 V，临界光照 10.0 lx') && od.mid.crit === '临界光照 10.0 lx'
  && od.after.dragging === false && od.after.uth === 6 && od.after.uthVal === '6.00 V' && od.after.crit === '临界光照 10.0 lx' && od.after.state === '路灯灭' && od.after.warn.includes('50 lx 高于临界光照 10.0 lx') && od.after.tune.state === '待整定' && od.after.tune.uLabel.includes('U_th 6.00→7.90 V') && od.after.curve.on === 'out'
  && bl.targetNow === '1' && bl.targetLux === 1 && bl.tune.targetVal === '1 lx' && bl.tune.state === '待整定' && bl.tune.uDisabled === true && bl.tune.rDisabled === true && bl.tune.uLabel === 'U_th 需 2.41 V，超出 3–9 V' && bl.tune.rLabel === 'R_p 需 47.0 kΩ，超出 2–30 kΩ' && bl.tune.hint.includes('方案①') && bl.tune.hint.includes('方案②') && bl.state === '路灯灭'
  && he.mode === 'heat' && he.modeOn === 'heat' && he.state === '散热风扇停' && he.sensor === 'NTC 热敏电阻' && he.input === '25 °C' && he.sensorVal === 'R = 10.00 kΩ' && he.out === '6.00 V' && he.th === '6.50 V' && he.crit === '临界温度 28.8 °C' && he.act === '散热风扇停' && he.saveMsg.includes('已切换到「温控散热」') && he.rowOn === 'heat'
  && he.curve.barDisp !== 'none' && he.curve.on === 'out' && he.tune.cardDisp !== 'none' && he.tune.targetLabel === '目标临界温度 T*' && he.tune.targetVal === '35 °C' && he.tune.targetMin === '0' && he.tune.targetMax === '100' && he.tune.targetStep === '1' && he.tune.targetNow === '35'
  && he.tune.state === '待整定' && he.tune.summary.includes('目标 35 °C') && he.tune.summary.includes('R_s*=6.51 kΩ') && he.tune.uLabel.includes('保 R_p=10.0 kΩ → U_th 6.50→7.30 V（临界 35.2 °C）') && he.tune.rLabel.includes('保 U_th=6.50 V → R_p 10.0→7.5 kΩ（临界 35.6 °C）') && he.tune.uDisabled === false && he.tune.rDisabled === false
  && he.warn.includes('25 °C 低于临界温度 28.8 °C') && he.formula.includes('3950') && he.conclusion.includes('整定') && he.caption.includes('温控散热')
  && hr.curve.on === 'r' && hr.curve.mode === 'r' && hr.kind === 'r' && hr.points === 81 && hr.yMax === 40 && hr.yUnit === 'kΩ' && hr.thresholdText === 'R_s* 8.46 kΩ' && hr.currentText === '10.00 kΩ'
  && fa.spd0 === 0 && fa.running.temp === 50 && fa.running.relay === '吸合' && fa.running.act === '散热风扇转' && fa.running.state === '散热风扇转' && fa.running.fanSpd > 1.5 && report.fan.angleDeltaRun > 0.8
  && fa.coast.relay === '释放' && fa.coast.act === '散热风扇停' && fa.coast.state === '散热风扇停' && fa.coast.fanSpd > 0.3 && fa.coast.fanSpd < fa.running.fanSpd && report.fan.angleDeltaCoast > 0.15
  && fa.rest.act === '散热风扇停' && fa.rest.fanSpd < 0.3 && fa.rest.fanSpd >= 0 && report.fan.angleDeltaRest > 0.02
  && ht.uth === 7.3 && ht.rp === 10 && ht.uthVal === '7.30 V' && ht.crit === '临界温度 35.2 °C' && ht.state === '散热风扇停' && ht.warn.includes('整定完成：设 U_th=7.30 V → 临界温度 35.2 °C（目标 35 °C）') && ht.saveMsg.includes('保持 R_p=10.0 kΩ') && ht.tune.state === '已整定' && ht.tune.uDisabled === true && ht.tune.rDisabled === true && ht.tune.summary.includes('距目标 +0.2 °C')
  && bh.targetNow === '0' && bh.targetTemp === 0 && bh.tune.targetVal === '0 °C' && bh.tune.uDisabled === true && bh.tune.rDisabled === true && bh.tune.uLabel === 'U_th 需 2.75 V，超出 3–9 V' && bh.tune.rLabel === 'R_p 需 39.7 kΩ，超出 2–30 kΩ' && bh.tune.hint.includes('方案①') && bh.tune.hint.includes('方案②')
  && ha.mode === 'hall' && ha.modeOn === 'hall' && ha.state === '脉冲输出' && ha.sensor === '霍尔元件' && ha.input === '600 r/min' && ha.sensorVal === 'U_H = 18.0 mV' && ha.out === '18.0 mV' && ha.th === '12.0 mV' && ha.relay === '有脉冲' && ha.act === '脉冲输出 40.0 Hz' && ha.crit === '临界磁场 0.20 T' && ha.rowOn === 'hall' && ha.hallGroup !== 'none' && ha.pressed === 'true'
  && ha.curve.barDisp === 'none' && ha.tune.cardDisp === 'none' && ha.warn.includes('40.0 Hz') && ha.caption.includes('脉冲输出 40.0 Hz') && ha.conclusion.includes('f=nN/60') && ha.formula.includes('B_min = 0.20 T')
  && hd.mid.dragging === true && hd.mid.dragKind === 'uth' && hd.mid.hallUth === 10 && hd.mid.msg.includes('正在整定阈值线：U_th=10.0 mV → 有脉冲') && hd.mid.th === '10.0 mV' && hd.mid.curve.barDisp === 'none' && hd.mid.tune.cardDisp === 'none'
  && hd.after.dragging === false && hd.after.hallUth === 10 && hd.after.th === '10.0 mV' && hd.after.crit === '临界磁场 0.17 T' && hd.after.state === '脉冲输出' && hd.after.warn.includes('阈值 10.0 mV') && hd.after.curve.barDisp === 'none' && hd.after.tune.cardDisp === 'none'
  && hl.hallB === 0.1 && hl.input === '600 r/min' && hl.sensorVal === 'U_H = 6.0 mV' && hl.out === '6.0 mV' && hl.relay === '无脉冲' && hl.act === '无脉冲（0 Hz）' && hl.crit === '临界磁场 0.17 T' && hl.state === '无脉冲' && hl.warn.includes('U_H=6.0 mV < 阈值 10.0 mV') && hl.formula.includes('→ 无脉冲') && hl.caption.includes('B=0.10 T')
  && c.hallReset.mode === 'hall' && c.hallReset.hallI === 3 && c.hallReset.hallB === 0.3 && c.hallReset.rpm === 600 && c.hallReset.hallUth === 12 && c.hallReset.state === '待观察' && c.hallReset.sensorVal === 'U_H = 18.0 mV' && c.hallReset.act === '脉冲输出 40.0 Hz' && c.hallReset.crit === '临界磁场 0.20 T' && c.hallReset.trials === 2 && c.hallReset.tune.cardDisp === 'none' && c.hallReset.curve.barDisp === 'none'
  && lb.mode === 'light' && lb.modeOn === 'light' && lb.lux === 50 && lb.rp === 10 && lb.uth === 6.5 && lb.state === '路灯灭' && lb.sensorVal === 'R = 3.81 kΩ' && lb.out === '8.69 V' && lb.act === '路灯灭' && lb.crit === '临界光照 13.2 lx' && lb.rowOn === 'light' && lb.curve.barDisp !== 'none' && lb.curve.on === 'out' && lb.tune.cardDisp !== 'none' && lb.tune.state === '待整定' && lb.tune.targetVal === '30 lx' && lb.trials === 2
  && br.bridgeVersion === '1.20.0' && br.msg.includes('已保存：光控路灯｜50 lx｜R = 3.81 kΩ｜8.69 V｜阈值 6.50 V｜吸合｜路灯灭') && br.msg.includes('已写入实验记录本与全真数据桥（来源「传感器」· 学科物理 · 电学平台工位）') && br.count === 1 && br.last && br.last.source === 'phy-sensor' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment === '传感器 · 光控路灯（光敏电阻）' && br.last.summary.includes('路灯灭')
  && br.snap && br.snap.version === '1.20.0' && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-sensor'] === 1 && br.barHasSensor === true
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组' && tr.tableWrap.sw <= tr.tableWrap.cw + 1
  && tr.rows[0].join(',') === '1,光控路灯,50 lx,R = 3.81 kΩ,8.69 V,U_o≥U_th,吸合,路灯灭,白天 · U_o≥U_th → 吸合 → 常闭断开 · 路灯灭'
  && tr.rows[1].join(',') === '2,霍尔测速,600 r/min,U_H = 6.0 mV,6.0 mV,U_H<U_th,低于阈值 · 低电平,无脉冲（0 Hz）,U_H<U_th → 磁控开关截止 · 无脉冲输出'
  && Array.isArray(tr.csv) && tr.csv.length === 3 && tr.csv[0] === '次数,模式,输入,敏感元件值,输出值,比较结果,继电器/输出,执行器,结论' && tr.csv[1].startsWith('1,光控路灯,50 lx,R = 3.81 kΩ,8.69 V,U_o≥U_th,吸合,路灯灭,') && tr.csv[2].startsWith('2,霍尔测速,600 r/min,U_H = 6.0 mV,6.0 mV,U_H<U_th,低于阈值 · 低电平,无脉冲（0 Hz）,') && tr.msgAfter.includes('已导出「传感器-测量数据.csv」（2 组）')
  && aw.sensorDisplay === 'none' && aw.cycloOn === true && aw.playing === false && aw.visible === false
  && bk.sensorDisplay !== 'none' && bk.tabOn === true && bk.playing === false && bk.visible === true && bk.mode === 'light' && bk.state === '路灯灭' && bk.curve.barDisp !== 'none' && bk.tune.cardDisp !== 'none'
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 510 && nr.canvasW > 280 && nr.curveBarDisp !== 'none' && nr.tuneCardDisp !== 'none' && nr.sticky.pos === 'fixed' && nr.sticky.collapsed === true && nr.sticky.w <= 100 && nr.sticky.h <= 40 && nr.liveNote.pos === 'fixed' && nr.liveNote.collapsed === true && nr.liveNote.w <= 180 && nr.liveNote.h <= 44
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-sensor-v11-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy sensor v1.1 smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify({ pass: report.pass, version: report.checks.version, bridgeVersion: report.checks.bridgeVersion, errors: report.errors, summary: { initialTune: report.initial.tune, rDrag: report.rDrag, tunedUth: report.tunedUth.tune, tunedRp: report.tunedRp.tune, boundaryLight: report.boundaryLight.tune, fan: { runSpd: report.fan.running.fanSpd, coastSpd: report.fan.coast.fanSpd, restSpd: report.fan.rest.fanSpd, dRun: report.fan.angleDeltaRun, dCoast: report.fan.angleDeltaCoast }, hallDrag: report.hallDrag.after, trials: report.trials.rowCount, narrow: report.narrow } }, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
