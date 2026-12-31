/* smoke-phy-ac.mjs — 物理演示「交变电流 · 交流发电机」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-ac.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-ac-' + Date.now());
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

const report = { page: '物理演示.html#ac', checks: {}, run: {}, angle: {}, reset: {}, modes: {}, rload: {}, drag: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#ac' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1200);

report.checks.hasPhyAC = await evaluate(`!!(window.PhyAC && document.getElementById('phy-ac'))`);
report.checks.version = await evaluate(`window.PhyAC ? window.PhyAC.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="ac"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-ac')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('acCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="ac"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.initial = await evaluate(`(function(){ return { pos:document.getElementById('acPos').textContent, em:document.getElementById('acMEm').textContent, erms:document.getElementById('acMErms').textContent, i:document.getElementById('acMI').textContent, p:document.getElementById('acMP').textContent, r:document.getElementById('acRVal').textContent, e:document.getElementById('acME').textContent, phi:document.getElementById('acMPhi').textContent, T:document.getElementById('acMT').textContent, f:document.getElementById('acMF').textContent, phimax:document.getElementById('acMPhiMax').textContent, angleVal:document.getElementById('acAngleVal').textContent, conclusion:document.getElementById('acConclusion').textContent, formula:document.getElementById('acFormula').textContent, warn:document.getElementById('acWarn').textContent, cmpPeak:document.getElementById('acCmpPeak').textContent, cmpRms:document.getElementById('acCmpRms').textContent, cmpPower:document.getElementById('acCmpPower').textContent, caption:document.getElementById('acCaption').textContent }; })()`);
await evaluate(`(document.getElementById('phy-ac').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-ac-initial.png');

await evaluate(`document.getElementById('acRun').click(), 1`);
await sleep(800);
report.run.mid = await evaluate(`({playing:PhyAC.state.playing,angle:PhyAC.state.angle,runLabel:document.getElementById('acRun').textContent,angleSlider:document.getElementById('acAngle').value})`);
await shotTo('phy-ac-running.png');
await evaluate(`document.getElementById('acRun').click(), 1`);
await sleep(200);
report.run.paused = await evaluate(`({playing:PhyAC.state.playing,runLabel:document.getElementById('acRun').textContent})`);

await evaluate(`document.getElementById('acRecord').click(), 1`);
await sleep(250);
await evaluate(`(function(){ var s=document.getElementById('acAngle'); s.value='90'; s.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(300);
report.angle.peak = await evaluate(`({pos:document.getElementById('acPos').textContent,e:document.getElementById('acME').textContent,phi:document.getElementById('acMPhi').textContent,angleVal:document.getElementById('acAngleVal').textContent,warn:document.getElementById('acWarn').textContent,playing:PhyAC.state.playing,runLabel:document.getElementById('acRun').textContent})`);
await shotTo('phy-ac-peak.png');
await evaluate(`document.getElementById('acRecord').click(), 1`);
await sleep(250);

await evaluate(`document.getElementById('acReset').click(), 1`);
await sleep(250);
report.reset = await evaluate(`({N:PhyAC.state.N,B:PhyAC.state.B,S:PhyAC.state.S,f:PhyAC.state.f,angle:PhyAC.state.angle,R:PhyAC.state.R,rVal:document.getElementById('acRVal').textContent,runLabel:document.getElementById('acRun').textContent,pos:document.getElementById('acPos').textContent,angleVal:document.getElementById('acAngleVal').textContent})`);
await evaluate(`(function(){
  function set(id,v){ var el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); }
  set('acN','200'); set('acB','1'); set('acS','400'); set('acF','60'); set('acAngle','45');
  return 1;
})()`);
await sleep(350);
report.modes.high = await evaluate(`(function(){ var r=PhyAC.state.result; return {pos:document.getElementById('acPos').textContent,em:document.getElementById('acMEm').textContent,erms:document.getElementById('acMErms').textContent,e:document.getElementById('acME').textContent,phi:document.getElementById('acMPhi').textContent,T:document.getElementById('acMT').textContent,f:document.getElementById('acMF').textContent,angleVal:document.getElementById('acAngleVal').textContent,Em:r.Em,eVal:r.e,phiVal:r.phi,playing:PhyAC.state.playing}; })()`);
await shotTo('phy-ac-high.png');
await evaluate(`document.getElementById('acReset').click(), 1`);
await sleep(250);

await evaluate(`(function(){ var el=document.getElementById('acR'); el.value='10'; el.dispatchEvent(new Event('input',{bubbles:true})); return 1; })()`);
await sleep(350);
report.rload = await evaluate(`(function(){ var r=PhyAC.state.result; return {R:PhyAC.state.R,rVal:document.getElementById('acRVal').textContent,i:document.getElementById('acMI').textContent,p:document.getElementById('acMP').textContent,cmpPower:document.getElementById('acCmpPower').textContent,resR:r.R,resI:r.Irms,resP:r.P}; })()`);
await shotTo('phy-ac-r10.png');
await evaluate(`document.getElementById('acReset').click(), 1`);
await sleep(250);

await evaluate(`(function(){
  var c=document.getElementById('acCanvas'), rect=c.getBoundingClientRect();
  var W=rect.width, H=rect.height, x1=W*0.47, cx=(14+x1)/2, cy=H*0.49, rad=Math.min(86,(x1-14-76)/2);
  window.__acPt={cx:rect.left+cx,cy:rect.top+cy,rad:rad};
  c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:2,clientX:window.__acPt.cx,clientY:window.__acPt.cy-40}));
  c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:2,clientX:window.__acPt.cx-window.__acPt.rad*0.92,clientY:window.__acPt.cy}));
  return 1;
})()`);
await sleep(200);
report.drag.mid = await evaluate(`({dragging:PhyAC.state.dragging,angle:PhyAC.state.angle,slider:document.getElementById('acAngle').value,angleVal:document.getElementById('acAngleVal').textContent,pos:document.getElementById('acPos').textContent,e:document.getElementById('acME').textContent,playing:PhyAC.state.playing})`);
await shotTo('phy-ac-drag.png');
await evaluate(`(function(){ var c=document.getElementById('acCanvas'); c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:2,clientX:window.__acPt.cx-window.__acPt.rad*0.92,clientY:window.__acPt.cy})); return 1; })()`);
await sleep(200);
report.drag.after = await evaluate(`({dragging:PhyAC.state.dragging,angle:PhyAC.state.angle,angleVal:document.getElementById('acAngleVal').textContent,e:document.getElementById('acME').textContent})`);
await evaluate(`document.getElementById('acReset').click(), 1`);
await sleep(250);

report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#acRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('acCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyAC.state.trials.length}; })()`);

await evaluate(`document.getElementById('acSave').click(), 1`);
await sleep(400);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('acSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('交变电流')};
})()`);
report.checks.csvLines = await evaluate(`PhyAC.csvOf(PhyAC.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="em"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({acDisplay:getComputedStyle(document.getElementById('phy-ac')).display,emOn:!!document.querySelector('.subtab[data-phy="em"].on'),playing:PhyAC.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="ac"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({acDisplay:getComputedStyle(document.getElementById('phy-ac')).display,tabOn:!!document.querySelector('.subtab[data-phy="ac"].on'),playing:PhyAC.state.playing})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await sleep(700);
await evaluate(`(document.getElementById('phy-ac').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-ac'); var c=document.getElementById('acCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth};
})()`);
await shotTo('phy-ac-narrow-390.png');

report.errors = events;
const c = report.checks, run = report.run, ang = report.angle, rs = report.reset, md = report.modes, rl = report.rload, dg = report.drag, tr = report.trials, br = report.bridge, nr = report.narrow;
report.pass = c.hasPhyAC && c.version === '1.1.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 200 && c.canvasBox.h >= 300
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第三章') && c.picker.activeBook === 'x2'
  && c.initial.pos === '中性面' && c.initial.em === '314.2 V' && c.initial.erms === '222.1 V' && c.initial.i === '11.1 A' && c.initial.p === '2467.4 W' && c.initial.r === '20 Ω' && c.initial.e === '0.0 V' && c.initial.phi === '0.0100 Wb'
  && c.initial.T === '0.020 s' && c.initial.f === '50 Hz' && c.initial.phimax === '0.0100 Wb' && c.initial.angleVal === '0°'
  && c.initial.conclusion.includes('314.2 V') && c.initial.conclusion.includes('222.1 V') && c.initial.conclusion.includes('2467.4 W') && c.initial.formula.includes('NBSω') && c.initial.formula.includes('E²/R')
  && c.initial.warn.includes('中性面') && c.initial.cmpPeak.includes('NBSω') && c.initial.cmpRms.includes('222.1 V') && c.initial.cmpPower.includes('2467.4 W')
  && c.initial.caption.includes('N=100 匝') && c.initial.caption.includes('θ=0°（中性面）') && c.initial.caption.includes('R=20 Ω')
  && run.mid.playing === true && run.mid.angle > 20 && run.mid.runLabel.includes('暂停')
  && run.paused.playing === false && run.paused.runLabel.includes('继续')
  && ang.peak.pos === '峰值位置' && ang.peak.e === '314.2 V' && ang.peak.phi === '0.0000 Wb' && ang.peak.angleVal === '90°' && ang.peak.playing === false && ang.peak.warn.includes('峰值位置')
  && rs.N === 100 && rs.B === 0.5 && rs.S === 200 && rs.f === 50 && rs.angle === 0 && rs.R === 20 && rs.rVal === '20 Ω' && rs.runLabel.includes('开始') && rs.pos === '中性面' && rs.angleVal === '0°'
  && md.high.pos === '一般位置' && md.high.em === '3015.9 V' && md.high.f === '60 Hz' && md.high.angleVal === '45°'
  && Math.abs(md.high.Em - 3015.928947) < 0.2 && Math.abs(md.high.eVal - md.high.Em * Math.SQRT1_2) < 0.2 && Math.abs(md.high.phiVal - 0.04 * Math.SQRT1_2) < 1e-6
  && md.high.playing === false
  && rl.R === 10 && rl.rVal === '10 Ω' && rl.i === '22.2 A' && rl.p === '4934.8 W' && rl.cmpPower.includes('4934.8 W') && Math.abs(rl.resI - 22.2144) < 0.01 && Math.abs(rl.resP - 4934.8022) < 0.1
  && dg.mid.dragging === true && Math.abs(dg.mid.angle - 90) <= 2 && Math.abs(parseFloat(dg.mid.slider) - 90) <= 2 && dg.mid.pos === '峰值位置' && Math.abs(parseFloat(dg.mid.e) - 314.2) < 0.6 && dg.mid.playing === false
  && dg.after.dragging === false && Math.abs(dg.after.angle - dg.mid.angle) < 0.01 && dg.after.angleVal === dg.mid.angleVal
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组'
  && tr.rows[0].join(',').includes('314.2') && tr.rows[0].join(',').includes('222.1') && tr.rows[0].join(',').includes(',20,11.1,2467.4')
  && tr.rows[1].join(',').includes(',90,') && tr.rows[1].join(',').includes('314.2') && tr.rows[1].join(',').includes('0.0000') && tr.rows[1].join(',').includes(',20,11.1,2467.4')
  && br.msg.includes('已写入实验记录本与全真数据桥') && br.count === 1 && br.last && br.last.source === 'phy-ac' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('交变电流') && br.last.summary.includes('Em=314.2 V') && br.last.summary.includes('P=2467.4 W')
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-ac'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 3 && c.csvLines[0].startsWith('次数,匝数N') && c.csvLines[0].includes('负载电阻R/Ω') && c.csvLines[0].includes('平均功率P/W') && c.csvLines[1].split(',').length === 13
  && c.switchAway.acDisplay === 'none' && c.switchAway.emOn === true && c.switchAway.playing === false
  && c.switchBack.acDisplay !== 'none' && c.switchBack.tabOn === true
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 300
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-ac-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy ac smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
