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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-spectrum-' + Date.now());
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

const report = { page: '物理演示.html#spectrum', checks: {}, initial: {}, drag: {}, am: {}, visible: {}, key: {}, red: {}, sweep: {}, paused: {}, gamma: {}, reset: {}, bridge: {}, trials: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#spectrum' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1800);

report.checks.hasPhySpectrum = await evaluate(`!!(window.PhySpectrum && window.PhySpectrumModel && window.PhySpectrumDraw && document.getElementById('phy-spectrum'))`);
report.checks.version = await evaluate(`window.PhySpectrum ? window.PhySpectrum.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="spectrum"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-spectrum')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('spCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="spectrum"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.sticky = await evaluate(`(function(){ var s=document.getElementById('labSticky'); if(!s) return null; var r=s.getBoundingClientRect(), cs=getComputedStyle(s); return {shown:cs.display!=='none'&&cs.visibility!=='hidden',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),txt:s.textContent.replace(/\\s+/g,' ').trim().slice(0,50),collapsed:s.classList.contains('collapsed')}; })()`);
report.checks.liveNote = await evaluate(`(function(){ var n=document.querySelector('.lnote-fixed'); if(!n) return null; var r=n.getBoundingClientRect(), cs=getComputedStyle(n); return {shown:!n.hidden&&cs.display!=='none',pos:cs.position,w:Math.round(r.width),h:Math.round(r.height),left:Math.round(r.left),bottom:Math.round(window.innerHeight-r.bottom),collapsed:n.classList.contains('collapsed'),title:(n.querySelector('.lnote-title')||{}).textContent||''}; })()`);
const snapHelp = `
  function T(id){ var e=document.getElementById(id); return e?e.textContent:''; }
  function modeOn(){ var b=document.querySelector('#phy-spectrum [data-sp-mode].on'); return b?b.getAttribute('data-sp-mode'):''; }
  function bandOn(){ var b=document.querySelector('#phy-spectrum [data-sp-band].on'); return b?b.getAttribute('data-sp-band'):''; }
  function rowOn(){ var r=document.querySelector('#phy-spectrum [data-sp-row].on'); return r?r.getAttribute('data-sp-row'):''; }
  function presetOn(){ var b=document.querySelector('#phy-spectrum [data-sp-preset].on'); return b?b.getAttribute('data-sp-preset'):''; }
  function disp(id){ var e=document.getElementById(id); return e?getComputedStyle(e).display:null; }`;

report.initial = await evaluate(`(function(){ ${snapHelp}
  return {mode:PhySpectrum.state.mode,logf:PhySpectrum.state.logf,wl:PhySpectrum.state.wl,modeOn:modeOn(),bandOn:bandOn(),rowOn:rowOn(),state:T('spState'),warn:T('spWarn'),freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),scale:T('spMScale'),formula:T('spFormula'),conclusion:T('spConclusion'),caption:T('spCaption'),saveMsg:T('spSaveMsg'),count:T('spCount'),run:T('spRun'),logfVal:T('spLogFVal'),wlVal:T('spWlVal'),logfRow:disp('spLogFRow'),wlRow:disp('spWlRow'),started:PhySpectrum.state.started,playing:PhySpectrum.state.playing,trials:PhySpectrum.state.trials.length,logfInput:document.getElementById('spLogF').value};
})()`);
await evaluate(`(document.getElementById('phy-spectrum').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(350);
await shotTo('phy-spectrum-initial.png');

report.drag = await evaluate(`(function(){ ${snapHelp}
  return new Promise(function(resolve){
    var c=document.getElementById('spCanvas'), rect=c.getBoundingClientRect(), W=c.clientWidth, H=c.clientHeight;
    var L=PhySpectrum.layoutFor(W,H);
    var x0=PhySpectrum.xForLogf(14.7365,W), x1=PhySpectrum.xForLogf(8,W), y=L.strip.hitY;
    var px0=rect.left+x0*(rect.width/W), px1=rect.left+x1*(rect.width/W), py=rect.top+y*(rect.height/H);
    c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:91,clientX:px0,clientY:py}));
    setTimeout(function(){
      var mid={dragging:PhySpectrum.state.dragging,playing:PhySpectrum.state.playing,started:PhySpectrum.state.started};
      c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:91,clientX:px1,clientY:py}));
      setTimeout(function(){
        var moved={dragging:PhySpectrum.state.dragging,logf:PhySpectrum.state.logf,freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),scale:T('spMScale'),state:T('spState'),bandOn:bandOn(),rowOn:rowOn(),caption:T('spCaption'),formula:T('spFormula')};
        c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:91,clientX:px1,clientY:py}));
        setTimeout(function(){ resolve({mid:mid,moved:moved,after:{dragging:PhySpectrum.state.dragging,logf:PhySpectrum.state.logf,state:T('spState'),warn:T('spWarn'),saveMsg:T('spSaveMsg'),run:T('spRun'),band:T('spMBand')}}); },150);
      },150);
    },150);
  });
})()`);
await sleep(200);
await shotTo('phy-spectrum-drag-100mhz.png');
await evaluate(`document.getElementById('spcRecord').click(), 1`);
await sleep(180);

report.am = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-spectrum [data-sp-preset="am"]').click();
  var result={logf:PhySpectrum.state.logf,mode:PhySpectrum.state.mode,presetOn:presetOn(),freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),caption:T('spCaption'),saveMsg:T('spSaveMsg'),state:T('spState'),bandOn:bandOn()};
  document.getElementById('spcRecord').click();
  result.count=T('spCount'); result.rows=PhySpectrum.state.trials.length;
  return result;
})()`);
await sleep(180);

report.visible = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-spectrum [data-sp-mode="visible"]').click();
  return {mode:PhySpectrum.state.mode,wl:PhySpectrum.state.wl,modeOn:modeOn(),bandOn:bandOn(),rowOn:rowOn(),state:T('spState'),warn:T('spWarn'),freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),caption:T('spCaption'),conclusion:T('spConclusion'),logfRow:disp('spLogFRow'),wlRow:disp('spWlRow'),wlVal:T('spWlVal'),saveMsg:T('spSaveMsg')};
})()`);
await sleep(300);
await shotTo('phy-spectrum-visible-green.png');

report.key = await evaluate(`(function(){ ${snapHelp}
  var c=document.getElementById('spCanvas'); c.focus();
  c.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',shiftKey:true,bubbles:true,cancelable:true}));
  return {wl:PhySpectrum.state.wl,mode:PhySpectrum.state.mode,band:T('spMBand'),energy:T('spMEnergy'),freq:T('spMFreq'),caption:T('spCaption'),wlVal:T('spWlVal'),saveMsg:T('spSaveMsg'),started:PhySpectrum.state.started};
})()`);
await sleep(180);

report.red = await evaluate(`(function(){ ${snapHelp}
  var wl=document.getElementById('spWl'); wl.value='700'; wl.dispatchEvent(new Event('input',{bubbles:true}));
  var result={wl:PhySpectrum.state.wl,mode:PhySpectrum.state.mode,band:T('spMBand'),freq:T('spMFreq'),energy:T('spMEnergy'),antenna:T('spMAntenna'),caption:T('spCaption'),wlVal:T('spWlVal'),conclusion:T('spConclusion'),rowOn:rowOn(),saveMsg:T('spSaveMsg')};
  document.getElementById('spcRecord').click();
  result.count=T('spCount'); result.rows=PhySpectrum.state.trials.length;
  return result;
})()`);
await sleep(180);
await shotTo('phy-spectrum-visible-red.png');

report.sweep = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-spectrum [data-sp-mode="overview"]').click();
  document.querySelector('#phy-spectrum [data-sp-preset="fm"]').click();
  var before={logf:PhySpectrum.state.logf,mode:PhySpectrum.state.mode,band:T('spMBand'),modeOn:modeOn()};
  document.getElementById('spRun').click();
  return new Promise(function(resolve){
    setTimeout(function(){
      resolve({before:before,playing:PhySpectrum.state.playing,started:PhySpectrum.state.started,logf:PhySpectrum.state.logf,state:T('spState'),run:T('spRun'),warn:T('spWarn'),caption:T('spCaption'),band:T('spMBand'),saveMsg:T('spSaveMsg')});
    },1250);
  });
})()`);
await shotTo('phy-spectrum-running.png');
await evaluate(`document.getElementById('spRun').click(), 1`);
await sleep(200);
report.paused = await evaluate(`(function(){ ${snapHelp}
  return {playing:PhySpectrum.state.playing,logf:PhySpectrum.state.logf,state:T('spState'),run:T('spRun'),warn:T('spWarn'),saveMsg:T('spSaveMsg'),caption:T('spCaption')};
})()`);
await sleep(450);
report.pausedStable = await evaluate(`({playing:PhySpectrum.state.playing,logf:PhySpectrum.state.logf,state:document.getElementById('spState').textContent})`);
await shotTo('phy-spectrum-paused.png');

report.gamma = await evaluate(`(function(){ ${snapHelp}
  document.querySelector('#phy-spectrum [data-sp-band="gamma"]').click();
  return {mode:PhySpectrum.state.mode,logf:PhySpectrum.state.logf,modeOn:modeOn(),bandOn:bandOn(),rowOn:rowOn(),freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),scale:T('spMScale'),caption:T('spCaption'),conclusion:T('spConclusion'),formula:T('spFormula'),saveMsg:T('spSaveMsg'),state:T('spState')};
})()`);
await sleep(300);
await shotTo('phy-spectrum-gamma.png');
await evaluate(`document.getElementById('spcRecord').click(), 1`);
await sleep(180);

report.reset = await evaluate(`(function(){ ${snapHelp}
  document.getElementById('spReset').click();
  return {mode:PhySpectrum.state.mode,logf:PhySpectrum.state.logf,wl:PhySpectrum.state.wl,modeOn:modeOn(),bandOn:bandOn(),rowOn:rowOn(),state:T('spState'),warn:T('spWarn'),freq:T('spMFreq'),lambda:T('spMLambda'),energy:T('spMEnergy'),band:T('spMBand'),antenna:T('spMAntenna'),caption:T('spCaption'),saveMsg:T('spSaveMsg'),trials:PhySpectrum.state.trials.length,count:T('spCount'),playing:PhySpectrum.state.playing,started:PhySpectrum.state.started,run:T('spRun'),logfRow:disp('spLogFRow'),wlRow:disp('spWlRow')};
})()`);
await sleep(200);

await evaluate(`(function(){ document.querySelector('#phy-spectrum [data-sp-preset="green"]').click(); document.getElementById('spcRecord').click(); return 1; })()`);
await sleep(180);

report.bridge = await evaluate(`(function(){
  document.getElementById('spcSave').click();
  var msg=document.getElementById('spSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot(localStorage):null;
  var chart=window.LabDataBridge&&LabDataBridge.recordChartHtml?LabDataBridge.recordChartHtml(LabDataBridge.records3D(localStorage),{title:'全部记录',withSubject:true}):'';
  var term=window.LabDataBridge&&LabDataBridge.terminalData?LabDataBridge.terminalData(localStorage,{subject:'phy',stationId:'elec'}):null;
  var rec0=term&&term.recent&&term.recent[0]?term.recent[0]:null;
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{version:snap.version,records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,label:LabDataBridge.sourceLabel?LabDataBridge.sourceLabel('phy-spectrum'):'',color:LabDataBridge.SOURCE_COLORS?LabDataBridge.SOURCE_COLORS['phy-spectrum']:'',chartHas:chart.includes('电磁波谱'),term:rec0?{source:rec0.source,sourceLabel:rec0.sourceLabel,href:rec0.href}:null};
})()`);
await sleep(260);

report.trials = await evaluate(`(function(){
  var rows=Array.from(document.querySelectorAll('#spcRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});});
  var before=document.getElementById('spSaveMsg').textContent;
  var csv=PhySpectrum.exportCsv();
  var after=document.getElementById('spSaveMsg').textContent;
  return {count:document.getElementById('spCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhySpectrum.state.trials.length,csv:csv,msgBefore:before,msgAfter:after,tableWrap:(function(){ var w=document.querySelector('#spcRows').closest('.table-wrap'); return {sw:w.scrollWidth,cw:w.clientWidth}; })()};
})()`);
await sleep(240);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="comm"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchAway = await evaluate(`({spectrumDisplay:getComputedStyle(document.getElementById('phy-spectrum')).display,commOn:!!document.querySelector('.subtab[data-phy="comm"].on'),playing:PhySpectrum.state.playing,visible:PhySpectrum.state.visible})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="spectrum"]').click(); return 1; })()`);
await sleep(350);
report.checks.switchBack = await evaluate(`({spectrumDisplay:getComputedStyle(document.getElementById('phy-spectrum')).display,tabOn:!!document.querySelector('.subtab[data-phy="spectrum"].on'),playing:PhySpectrum.state.playing,visible:PhySpectrum.state.visible,mode:PhySpectrum.state.mode,state:document.getElementById('spState').textContent})`);

await evaluate(`document.getElementById('spReset').click(), 1`);
await sleep(180);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1320, deviceScaleFactor: 1, mobile: true });
await sleep(900);
await evaluate(`(document.getElementById('phy-spectrum').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(350);
report.narrow = await evaluate(`(function(){ ${snapHelp}
  var p=document.getElementById('phy-spectrum'); var c=document.getElementById('spCanvas'); var r=c.getBoundingClientRect();
  var s=document.getElementById('labSticky'), sr=s.getBoundingClientRect(), scs=getComputedStyle(s);
  var n=document.querySelector('.lnote-fixed'), nr=n.getBoundingClientRect(), ncs=getComputedStyle(n);
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth,state:T('spState'),sticky:{pos:scs.position,collapsed:s.classList.contains('collapsed'),w:Math.round(sr.width),h:Math.round(sr.height)},liveNote:{pos:ncs.position,collapsed:n.classList.contains('collapsed'),w:Math.round(nr.width),h:Math.round(nr.height)}};
})()`);
await shotTo('phy-spectrum-narrow-390.png');

report.errors = events;
const c = report.checks, ini = report.initial, dr = report.drag, am = report.am, vi = report.visible, ky = report.key, rd = report.red, sc = report.sweep, pa = report.paused, gm = report.gamma, rs = report.reset, br = report.bridge, tr = report.trials, nr = report.narrow, aw = c.switchAway, bk = c.switchBack;
report.pass = c.hasPhySpectrum && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 500 && c.canvasBox.h >= 360
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第四章') && c.picker.title.includes('电磁波谱') && c.picker.activeBook === 'x2'
  && c.sticky && c.sticky.shown === true && c.sticky.pos === 'fixed' && c.sticky.collapsed === true && c.sticky.w <= 100 && c.sticky.h <= 40
  && c.liveNote && c.liveNote.shown === true && c.liveNote.pos === 'fixed' && c.liveNote.collapsed === true && c.liveNote.w <= 180 && c.liveNote.h <= 44 && c.liveNote.title.includes('实时')
  && ini.mode === 'overview' && ini.modeOn === 'overview' && ini.bandOn === 'visible' && ini.rowOn === 'visible' && ini.state === '待观察' && ini.warn.includes('拖动波谱条') && ini.freq === '5.451×10¹⁴ Hz' && ini.lambda === '549.9 nm' && ini.energy === '2.254 eV' && ini.band === '可见光 · 绿光' && ini.antenna === '137.5 nm' && ini.scale.includes('纳米级') && ini.caption.includes('549.9 nm') && ini.caption.includes('5.45×10¹⁴ Hz') && ini.formula.includes('c = λf = 3.00×10⁸ m/s') && ini.conclusion.includes('真空中所有电磁波都以光速 c 传播') && ini.saveMsg.includes('待保存') && ini.run.includes('自动扫频') && ini.logfRow !== 'none' && ini.wlRow === 'none' && ini.started === false && ini.playing === false && ini.trials === 0 && ini.logf === 14.7365 && ini.wl === 550 && Math.abs(parseFloat(ini.logfInput) - 14.74) <= 0.01
  && dr.mid.dragging === true && dr.mid.playing === false && dr.mid.started === true
  && dr.moved.dragging === true && dr.moved.logf >= 7.99 && dr.moved.logf <= 8.01 && dr.moved.freq === '1.000×10⁸ Hz' && dr.moved.lambda === '3.00 m' && dr.moved.band === '无线电波 · 超短波' && dr.moved.energy === '4.136×10⁻⁷ eV' && dr.moved.antenna === '74.9 cm' && dr.moved.bandOn === 'radio' && dr.moved.rowOn === 'radio' && dr.moved.caption.includes('1.00×10⁸ Hz') && dr.moved.caption.includes('3.00 m')
  && dr.after.dragging === false && dr.after.logf >= 7.99 && dr.after.logf <= 8.01 && dr.after.warn.includes('拖动波谱条') && dr.after.saveMsg.includes('已定位') && dr.after.saveMsg.includes('1.00×10⁸ Hz') && dr.after.run.includes('自动扫频') && dr.after.band === '无线电波 · 超短波'
  && am.mode === 'overview' && Math.abs(am.logf - Math.log10(990e3)) < 0.011 && am.presetOn === 'am' && am.freq === '9.900×10⁵ Hz' && am.band === '无线电波 · 中波' && am.lambda.includes('302.') && am.lambda.includes(' m') && am.energy === '4.094×10⁻⁹ eV' && am.antenna.includes(' m') && am.caption.includes('中波') && am.saveMsg.includes('已切换预置：中波 990 kHz') && am.count === '已记录 2 组' && am.rows === 2 && am.bandOn === 'radio'
  && vi.mode === 'visible' && vi.wl === 550 && vi.modeOn === 'visible' && vi.bandOn === 'visible' && vi.rowOn === 'visible' && vi.state.includes('可见光 · 绿光') && vi.warn.includes('彩虹谱条') && vi.freq === '5.451×10¹⁴ Hz' && vi.lambda === '550.0 nm' && vi.energy === '2.254 eV' && vi.band === '可见光 · 绿光' && vi.antenna === '137.5 nm' && vi.caption.includes('可见光 · 绿光') && vi.conclusion.includes('当前为可见光中的绿光') && vi.logfRow === 'none' && vi.wlRow !== 'none' && vi.wlVal.includes('550 nm') && vi.saveMsg.includes('已切换到「可见光」')
  && ky.wl === 570 && ky.mode === 'visible' && ky.band === '可见光 · 黄光' && ky.freq === '5.260×10¹⁴ Hz' && ky.energy === '2.175 eV' && ky.caption.includes('570.0 nm') && ky.wlVal.includes('570 nm') && ky.saveMsg.includes('已用键盘微调') && ky.started === true
  && rd.wl === 700 && rd.mode === 'visible' && rd.band === '可见光 · 红光' && rd.freq === '4.283×10¹⁴ Hz' && rd.energy === '1.771 eV' && rd.caption.includes('700.0 nm') && rd.wlVal.includes('700 nm') && rd.rowOn === 'visible' && rd.conclusion.includes('当前为可见光中的红光') && rd.count === '已记录 3 组' && rd.rows === 3
  && sc.before.logf === 8 && sc.before.mode === 'overview' && sc.before.modeOn === 'overview' && sc.before.band === '无线电波 · 超短波' && sc.playing === true && sc.started === true && sc.logf > 8.5 && sc.state === '自动扫频中' && sc.run.includes('暂停扫频') && sc.warn.includes('正在自动扫频') && sc.saveMsg.includes('自动扫频中')
  && pa.playing === false && pa.state.includes('已定位') && pa.run.includes('自动扫频') && pa.warn.includes('拖动波谱条') && pa.saveMsg.includes('已暂停自动扫频') && report.pausedStable.playing === false && report.pausedStable.logf === pa.logf && report.pausedStable.state === pa.state
  && gm.mode === 'overview' && gm.logf === 20 && gm.modeOn === 'overview' && gm.bandOn === 'gamma' && gm.rowOn === 'gamma' && gm.freq === '1.000×10²⁰ Hz' && gm.band === 'γ 射线' && gm.energy === '4.136×10⁵ eV' && gm.scale.includes('原子核尺度') && gm.caption.includes('γ 射线') && gm.conclusion.includes('γ 射线') && gm.saveMsg.includes('已跳到波段：γ 射线') && gm.state.includes('γ 射线')
  && rs.mode === 'overview' && rs.logf === 14.7365 && rs.wl === 550 && rs.modeOn === 'overview' && rs.bandOn === 'visible' && rs.rowOn === 'visible' && rs.state === '待观察' && rs.warn.includes('拖动波谱条') && rs.freq === '5.451×10¹⁴ Hz' && rs.band === '可见光 · 绿光' && rs.saveMsg.includes('已复位') && rs.trials === 4 && rs.count === '已记录 4 组' && rs.playing === false && rs.started === false && rs.run.includes('自动扫频') && rs.logfRow !== 'none' && rs.wlRow === 'none'
  && br.msg.includes('已保存：') && br.msg.includes('可见光 · 绿光') && br.msg.includes('已写入实验记录本与全真数据桥（来源「电磁波谱」· 学科物理 · 电学平台工位）') && br.count === 1 && br.last && br.last.source === 'phy-spectrum' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('电磁波谱 · 可见光') && br.last.experiment.includes('λ=550 nm') && br.last.summary.includes('550.0 nm')
  && br.snap && br.snap.version === '1.20.0' && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-spectrum'] === 1 && br.label === '电磁波谱' && br.color === '#ec4899' && br.chartHas === true && br.term && br.term.source === 'phy-spectrum' && br.term.sourceLabel === '电磁波谱' && br.term.href === '物理演示.html#spectrum'
  && tr.rowCount === 5 && tr.stateTrials === 5 && tr.count === '已记录 5 组' && tr.tableWrap.sw <= tr.tableWrap.cw + 1
  && tr.rows[0][0] === '1' && tr.rows[0][1] === '电磁波谱' && tr.rows[0][2] === '1.00×10⁸ Hz' && tr.rows[0][3] === '3.00 m' && tr.rows[0][5] === '无线电波 · 超短波'
  && tr.rows[1][0] === '2' && tr.rows[1][1] === '电磁波谱' && tr.rows[1][5] === '无线电波 · 中波'
  && tr.rows[2][0] === '3' && tr.rows[2][1] === '可见光' && tr.rows[2][3] === '700.0 nm' && tr.rows[2][5] === '可见光 · 红光'
  && tr.rows[3][0] === '4' && tr.rows[3][1] === '电磁波谱' && tr.rows[3][5] === 'γ 射线'
  && tr.rows[4][0] === '5' && tr.rows[4][1] === '可见光' && tr.rows[4][5] === '可见光 · 绿光'
  && Array.isArray(tr.csv) && tr.csv.length === 6 && tr.csv[0] === '次数,模式,频率 f/Hz,波长 λ/m,光子能量 E/eV,波段,λ/4 天线/m' && tr.csv[1].startsWith('1,电磁波谱,1.000e+8,') && tr.csv[5].startsWith('5,可见光,') && tr.msgAfter.includes('已导出「电磁波谱-测量数据.csv」（5 组）')
  && aw.spectrumDisplay === 'none' && aw.commOn === true && aw.playing === false && aw.visible === false
  && bk.spectrumDisplay !== 'none' && bk.tabOn === true && bk.playing === false && bk.visible === true && bk.mode === 'visible' && bk.state.includes('可见光 · 绿光')
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 510 && nr.canvasW > 280 && nr.sticky.pos === 'fixed' && nr.sticky.collapsed === true && nr.liveNote.pos === 'fixed' && nr.liveNote.collapsed === true
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-spectrum-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy spectrum smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify({ pass: report.pass, errors: report.errors, summary: { initial: report.initial, drag: report.drag.after, am: report.am, visible: report.visible, key: report.key, red: report.red, sweep: report.sweep, paused: report.paused, gamma: report.gamma, reset: report.reset, trials: report.trials.rowCount, narrow: report.narrow } }, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
