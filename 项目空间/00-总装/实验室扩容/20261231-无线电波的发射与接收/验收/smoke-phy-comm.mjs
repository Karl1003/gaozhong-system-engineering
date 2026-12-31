/* smoke-phy-comm.mjs — 物理演示「无线电波的发射与接收」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-comm.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-comm-' + Date.now());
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
const report = { page: '物理演示.html#comm', checks: {}, initial: {}, run: {}, fm: {}, detuned: {}, drag: {}, autotune: {}, high: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#comm' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1300);

report.checks.hasPhyComm = await evaluate(`!!(window.PhyComm && document.getElementById('phy-comm'))`);
report.checks.version = await evaluate(`window.PhyComm ? window.PhyComm.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="comm"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-comm')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('cmCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="comm"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.initial = await evaluate(`(function(){ ${helper}
  return { fc:T('cmMFc'), lambda:T('cmMLambda'), fm:T('cmMFm'), depth:T('cmMDepth'), tc:T('cmMTc'), df:T('cmMDeltaF'), bw:T('cmMBw'), tune:T('cmMTune'), quality:T('cmMQuality'), state:T('cmState'), warn:T('cmWarn'), formula:T('cmFormula'), caption:T('cmCaption'), conclusion:T('cmConclusion'), fcVal:T('cmFcVal'), fmVal:T('cmFmVal'), depthVal:T('cmDepthVal'), ftVal:T('cmFtVal'), mode:PhyComm.state.mode, fcK:PhyComm.state.fc, fmHz:PhyComm.state.fm, depthPct:PhyComm.state.depth, ftK:PhyComm.state.ft, started:PhyComm.state.started, playing:PhyComm.state.playing, amOn:document.getElementById('cmAm').classList.contains('on'), fmOn:document.getElementById('cmFmMode').classList.contains('on'), rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : '' };
})()`);
await evaluate(`(document.getElementById('phy-comm').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-comm-initial.png');

await evaluate(`document.getElementById('cmRun').click(), 1`);
await sleep(900);
report.run.mid = await evaluate(`(function(){ ${helper}
  return {playing:PhyComm.state.playing,started:PhyComm.state.started,phase:PhyComm.state.phase,runLabel:T('cmRun'),state:T('cmState'),warn:T('cmWarn'),fc:T('cmMFc'),lambda:T('cmMLambda'),quality:T('cmMQuality'),rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : ''};
})()`);
await shotTo('phy-comm-running.png');
await evaluate(`document.getElementById('cmRecord').click(), 1`);
await sleep(200);

await evaluate(`document.getElementById('cmFmMode').click(), 1`);
await sleep(350);
report.fm = await evaluate(`(function(){ ${helper}
  return {mode:PhyComm.state.mode,fmOn:document.getElementById('cmFmMode').classList.contains('on'),amOn:document.getElementById('cmAm').classList.contains('on'),depth:T('cmMDepth'),df:T('cmMDeltaF'),bw:T('cmMBw'),fmVal:T('cmFmVal'),formula:T('cmFormula'),conclusion:T('cmConclusion'),caption:T('cmCaption'),state:T('cmState'),quality:T('cmMQuality'),rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : '',playing:PhyComm.state.playing,phase:PhyComm.state.phase};
})()`);
await shotTo('phy-comm-fm.png');
await evaluate(`document.getElementById('cmRecord').click(), 1`);
await sleep(200);

await evaluate(`(function(){ var e=document.getElementById('cmFt'); e.value='1040'; e.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(300);
report.detuned = await evaluate(`(function(){ ${helper}
  return {ftK:PhyComm.state.ft,ftVal:T('cmFtVal'),tune:T('cmMTune'),quality:T('cmMQuality'),state:T('cmState'),warn:T('cmWarn'),caption:T('cmCaption'),rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : '',warnHasAuto:T('cmWarn').includes('自动调谐')};
})()`);
await shotTo('phy-comm-detuned.png');
await evaluate(`document.getElementById('cmRecord').click(), 1`);
await sleep(200);

report.drag = await evaluate(`(function(){ ${helper}
  return new Promise(function(resolve){
    var c=document.getElementById('cmCanvas'), rect=c.getBoundingClientRect();
    var W=c.clientWidth, H=c.clientHeight, mid=Math.round(W*0.50), topY=Math.round(H*0.58);
    var x0=mid+5+18, x1=W-14-18, y=topY-28, ratio=(990-500)/(1600-500);
    var px=rect.left+(x0+(x1-x0)*ratio)*(rect.width/W), py=rect.top+y*(rect.height/H);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:21,clientX:px,clientY:py}));
    setTimeout(function(){
      var midS={dragging:PhyComm.state.dragging,ft:PhyComm.state.ft,playing:PhyComm.state.playing};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:21,clientX:px,clientY:py}));
      setTimeout(function(){
        var moved={dragging:PhyComm.state.dragging,ft:PhyComm.state.ft,tune:T('cmMTune'),quality:T('cmMQuality'),state:T('cmState'),rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : '',ftVal:T('cmFtVal')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:21,clientX:px,clientY:py}));
        setTimeout(function(){ resolve({mid:midS,moved:moved,after:{dragging:PhyComm.state.dragging,ft:PhyComm.state.ft,state:T('cmState'),quality:T('cmMQuality'),playing:PhyComm.state.playing}}); },60);
      },80);
    },80);
  });
})()`);
await sleep(120);
await shotTo('phy-comm-drag.png');
await evaluate(`document.getElementById('cmRecord').click(), 1`);
await sleep(200);

await evaluate(`(function(){ var e=document.getElementById('cmFt'); e.value='1150'; e.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(200);
await evaluate(`document.getElementById('cmTuneAuto').click(), 1`);
await sleep(250);
report.autotune = await evaluate(`(function(){ ${helper}
  return {ftK:PhyComm.state.ft,ftVal:T('cmFtVal'),tune:T('cmMTune'),quality:T('cmMQuality'),state:T('cmState'),warn:T('cmWarn'),rowOn:(document.querySelector('#phy-comm tr.on')||{}).dataset ? document.querySelector('#phy-comm tr.on').dataset.cmRow : ''};
})()`);
await shotTo('phy-comm-autotune.png');

report.high = await evaluate(`(function(){ ${helper}
  function set(id,v){ var e=document.getElementById(id); e.value=String(v); e.dispatchEvent(new Event('input',{bubbles:true})); }
  set('cmFc',1600); set('cmFm',2000); set('cmDepth',100); set('cmFt',1600);
  var fm={mode:PhyComm.state.mode,lambda:T('cmMLambda'),fm:T('cmMFm'),depth:T('cmMDepth'),tc:T('cmMTc'),df:T('cmMDeltaF'),bw:T('cmMBw'),tune:T('cmMTune'),quality:T('cmMQuality'),formula:T('cmFormula'),caption:T('cmCaption'),conclusion:T('cmConclusion')};
  document.getElementById('cmRecord').click();
  document.getElementById('cmAm').click();
  var am={mode:PhyComm.state.mode,lambda:T('cmMLambda'),fm:T('cmMFm'),depth:T('cmMDepth'),df:T('cmMDeltaF'),bw:T('cmMBw'),tune:T('cmMTune'),quality:T('cmMQuality'),caption:T('cmCaption')};
  return {fm:fm,am:am};
})()`);
await sleep(220);
await shotTo('phy-comm-high.png');
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#cmRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('cmCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyComm.state.trials.length}; })()`);

await evaluate(`document.getElementById('cmReset').click(), 1`);
await sleep(220);
report.checks.reset = await evaluate(`(function(){ ${helper}
  return {mode:PhyComm.state.mode,fc:PhyComm.state.fc,fm:PhyComm.state.fm,depth:PhyComm.state.depth,ft:PhyComm.state.ft,state:T('cmState'),quality:T('cmMQuality'),trials:PhyComm.state.trials.length,saveMsg:T('cmSaveMsg'),playing:PhyComm.state.playing};
})()`);
await evaluate(`document.getElementById('cmRun').click(), 1`);
await sleep(550);
await evaluate(`document.getElementById('cmSave').click(), 1`);
await sleep(450);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('cmSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('无线电发射与接收')};
})()`);
report.checks.csvLines = await evaluate(`PhyComm.csvOf(PhyComm.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="lenz"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({commDisplay:getComputedStyle(document.getElementById('phy-comm')).display,lenzOn:!!document.querySelector('.subtab[data-phy="lenz"].on'),playing:PhyComm.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="comm"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({commDisplay:getComputedStyle(document.getElementById('phy-comm')).display,tabOn:!!document.querySelector('.subtab[data-phy="comm"].on'),playing:PhyComm.state.playing,runLabel:document.getElementById('cmRun').textContent})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1200, deviceScaleFactor: 1, mobile: true });
await sleep(800);
await evaluate(`(document.getElementById('phy-comm').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-comm'); var c=document.getElementById('cmCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth};
})()`);
await shotTo('phy-comm-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, run = report.run.mid, fm = report.fm, det = report.detuned, drag = report.drag, auto = report.autotune, hi = report.high, tr = report.trials, br = report.bridge, nr = report.narrow, rs = c.reset, aw = c.switchAway, bk = c.switchBack;
report.pass = c.hasPhyComm && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 300
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第四章') && c.picker.title.includes('无线电波') && c.picker.activeBook === 'x2'
  && ini.fc === '990 kHz' && ini.lambda === '303 m' && ini.fm === '1.00 kHz' && ini.depth === 'm=60%'
  && ini.tc === '1.010 μs' && ini.df === '0.0 kHz' && ini.bw === '2.0 kHz' && ini.tune === '0.0 kHz' && ini.quality === '100%'
  && ini.state === '待发射' && ini.warn.includes('尚未发射') && ini.formula.includes('λ = c/f_c = 303.0 m') && ini.formula.includes('B = 2f_m = 2.0 kHz')
  && ini.caption.includes('调幅(AM)') && ini.caption.includes('λ=303 m') && ini.caption.includes('谐振锁定') && ini.conclusion.includes('调幅 AM') && ini.conclusion.includes('电谐振')
  && ini.fcVal === '990 kHz' && ini.fmVal === '1000 Hz' && ini.depthVal === '60%（m=0.60）' && ini.ftVal === '990 kHz'
  && ini.mode === 'am' && ini.fcK === 990 && ini.fmHz === 1000 && ini.depthPct === 60 && ini.ftK === 990 && ini.started === false && ini.playing === false && ini.amOn === true && ini.fmOn === false && ini.rowOn === 'exact'
  && run.playing === true && run.started === true && run.phase > 0.05 && run.runLabel.includes('暂停') && run.state === '谐振锁定' && run.rowOn === 'exact' && run.quality === '100%' && run.warn.includes('电谐振')
  && fm.mode === 'fm' && fm.fmOn === true && fm.amOn === false && fm.depth === 'Δf=12.0 kHz' && fm.df === '12.0 kHz' && fm.bw === '26.0 kHz'
  && fm.fmVal === '1000 Hz' && fm.formula.includes('β = Δf/f_m = 12.0') && fm.formula.includes('B ≈ 2(Δf + f_m) = 26.0 kHz') && fm.conclusion.includes('调频 FM') && fm.caption.includes('调频(FM)') && fm.state === '谐振锁定' && fm.quality === '100%' && fm.rowOn === 'exact'
  && fm.playing === true && fm.phase > 0.05
  && det.ftK === 1040 && det.ftVal === '1040 kHz' && det.tune === '+50.0 kHz' && det.quality === '1%' && det.state === '失谐' && det.warn.includes('自动调谐') && det.warnHasAuto === true && det.caption.includes('失谐') && det.rowOn === 'far'
  && drag.mid.dragging === true && drag.moved.dragging === true && Math.abs(drag.moved.ft - 990) <= 5 && drag.moved.ftVal === Math.round(drag.moved.ft) + ' kHz' && drag.moved.state === '谐振锁定' && drag.moved.quality === '100%' && drag.moved.rowOn === 'exact' && drag.after.dragging === false && drag.after.ft === drag.moved.ft && drag.after.playing === true
  && auto.ftK === 990 && auto.ftVal === '990 kHz' && auto.tune === '0.0 kHz' && auto.quality === '100%' && auto.state === '谐振锁定' && auto.warn.includes('已自动调谐') && auto.rowOn === 'exact'
  && hi.fm.mode === 'fm' && hi.fm.lambda === '188 m' && hi.fm.fm === '2.00 kHz' && hi.fm.depth === 'Δf=20.0 kHz' && hi.fm.tc === '0.625 μs' && hi.fm.df === '20.0 kHz' && hi.fm.bw === '44.0 kHz' && hi.fm.tune === '0.0 kHz' && hi.fm.quality === '100%' && hi.fm.formula.includes('Δf = 20.0 kHz') && hi.fm.formula.includes('β = Δf/f_m = 10.0') && hi.fm.formula.includes('= 44.0 kHz') && hi.fm.caption.includes('λ=188 m') && hi.fm.conclusion.includes('187.5 m')
  && hi.am.mode === 'am' && hi.am.lambda === '188 m' && hi.am.fm === '2.00 kHz' && hi.am.depth === 'm=100%' && hi.am.df === '0.0 kHz' && hi.am.bw === '4.0 kHz' && hi.am.tune === '0.0 kHz' && hi.am.quality === '100%' && hi.am.caption.includes('调幅(AM)')
  && tr.rowCount === 5 && tr.stateTrials === 5 && tr.count === '5 组' && tr.rows[0].join(',') === '1,调幅(AM),990,303,1000,60,0,2.0,990,0,谐振锁定' && tr.rows[1].join(',') === '2,调频(FM),990,303,1000,60,12.0,26.0,990,0,谐振锁定' && tr.rows[2].join(',') === '3,调频(FM),990,303,1000,60,12.0,26.0,1040,50,失谐' && tr.rows[3].join(',') === '4,调频(FM),990,303,1000,60,12.0,26.0,990,0,谐振锁定' && tr.rows[4].join(',') === '5,调频(FM),1600,188,2000,100,20.0,44.0,1600,0,谐振锁定'
  && rs.mode === 'am' && rs.fc === 990 && rs.fm === 1000 && rs.depth === 60 && rs.ft === 990 && rs.state === '待发射' && rs.quality === '100%' && rs.trials === 5 && rs.saveMsg.includes('已复位到初始工况') && rs.playing === false
  && br.msg.includes('已写入实验记录本与全真数据桥（来源「无线电发射与接收」') && br.msg.includes('电学平台工位') && br.count === 1 && br.last && br.last.source === 'phy-comm' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('无线电波的发射与接收') && br.last.summary.includes('fc=990 kHz') && br.last.summary.includes('λ=303.0 m') && br.last.summary.includes('谐振锁定')
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-comm'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 6 && c.csvLines[0] === '次数,调制方式,载波频率fc/kHz,真空波长λ/m,音频频率fm/Hz,调制深度/%,频偏Δf/kHz,占用带宽/kHz,调谐频率ft/kHz,调谐偏差/kHz,接收状态' && c.csvLines[3].includes('1040,50,失谐') && c.csvLines[4].includes('990,0,谐振锁定') && c.csvLines[5].includes('1600,188,2000,100,20.0,44.0,1600,0,谐振锁定')
  && aw.commDisplay === 'none' && aw.lenzOn === true && aw.playing === false
  && bk.commDisplay !== 'none' && bk.tabOn === true && bk.playing === false && bk.runLabel.includes('继续')
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 500
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-comm-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy comm smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
