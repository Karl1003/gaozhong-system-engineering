/* smoke-phy-transformer.mjs — 物理演示「变压器与输电」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-transformer.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-tf-' + Date.now());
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

const report = { page: '物理演示.html#transformer', checks: {}, run: {}, modes: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#transformer' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1200);

report.checks.hasPhyTransformer = await evaluate(`!!(window.PhyTransformer && document.getElementById('phy-transformer'))`);
report.checks.version = await evaluate(`window.PhyTransformer ? window.PhyTransformer.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="transformer"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-transformer')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('tfCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.initial = await evaluate(`(function(){ return { caseText:document.getElementById('tfCase').textContent, u2:document.getElementById('tfMU2').textContent, i:document.getElementById('tfMI').textContent, loss:document.getElementById('tfMLoss').textContent, eff:document.getElementById('tfMEff').textContent, use:document.getElementById('tfMUse').textContent, pUse:document.getElementById('tfMPUse').textContent, deltaU:document.getElementById('tfMDeltaU').textContent, conclusion:document.getElementById('tfConclusion').textContent, formula:document.getElementById('tfFormula').textContent, compareLow:document.getElementById('tfCompareLow').textContent, compareHigh:document.getElementById('tfCompareHigh').textContent, warn:document.getElementById('tfWarn').textContent }; })()`);
await evaluate(`(document.getElementById('phy-transformer').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-transformer-initial.png');

await evaluate(`document.getElementById('tfRun').click(), 1`);
await sleep(700);
report.run.mid = await evaluate(`({playing:PhyTransformer.state.playing,phase:PhyTransformer.state.phase,runLabel:document.getElementById('tfRun').textContent})`);
await shotTo('phy-transformer-running.png');
await evaluate(`document.getElementById('tfRun').click(), 1`);
await sleep(200);
report.run.paused = await evaluate(`({playing:PhyTransformer.state.playing,runLabel:document.getElementById('tfRun').textContent})`);

await evaluate(`document.getElementById('tfRecord').click(), 1`);
await sleep(250);
await evaluate(`(function(){
  var n1=document.getElementById('tfN1'); n1.value='1000'; n1.dispatchEvent(new Event('input',{bubbles:true}));
  var n2=document.getElementById('tfN2'); n2.value='100'; n2.dispatchEvent(new Event('input',{bubbles:true}));
  var u1=document.getElementById('tfU1'); u1.value='110'; u1.dispatchEvent(new Event('input',{bubbles:true}));
  var p=document.getElementById('tfP'); p.value='10'; p.dispatchEvent(new Event('input',{bubbles:true}));
  var r=document.getElementById('tfR'); r.value='5'; r.dispatchEvent(new Event('input',{bubbles:true}));
  return 1;
})()`);
await sleep(350);
report.modes.downInfeasible = await evaluate(`({caseText:document.getElementById('tfCase').textContent,u2:document.getElementById('tfMU2').textContent,eff:document.getElementById('tfMEff').textContent,warn:document.getElementById('tfWarn').textContent,conclusion:document.getElementById('tfConclusion').textContent,use:document.getElementById('tfMUse').textContent,playing:PhyTransformer.state.playing})`);
await shotTo('phy-transformer-infeasible.png');
await evaluate(`document.getElementById('tfRecord').click(), 1`);
await sleep(250);

await evaluate(`document.getElementById('tfReset').click(), 1`);
await sleep(250);
report.run.afterReset = await evaluate(`({n1:PhyTransformer.state.n1,n2:PhyTransformer.state.n2,u1:PhyTransformer.state.u1,p:PhyTransformer.state.p,r:PhyTransformer.state.r,phase:PhyTransformer.state.phase,runLabel:document.getElementById('tfRun').textContent,caseText:document.getElementById('tfCase').textContent})`);
await evaluate(`(function(){
  var n2=document.getElementById('tfN2'); n2.value='2000'; n2.dispatchEvent(new Event('input',{bubbles:true}));
  var p=document.getElementById('tfP'); p.value='100'; p.dispatchEvent(new Event('input',{bubbles:true}));
  var r=document.getElementById('tfR'); r.value='5'; r.dispatchEvent(new Event('input',{bubbles:true}));
  return 1;
})()`);
await sleep(300);
report.modes.highPower = await evaluate(`({u2:document.getElementById('tfMU2').textContent,i:document.getElementById('tfMI').textContent,loss:document.getElementById('tfMLoss').textContent,eff:document.getElementById('tfMEff').textContent,caseText:document.getElementById('tfCase').textContent})`);
await evaluate(`document.getElementById('tfReset').click(), 1`);
await sleep(250);

report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#tfRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('tfCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyTransformer.state.trials.length}; })()`);

await evaluate(`document.getElementById('tfSave').click(), 1`);
await sleep(400);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('tfSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('变压器与输电')};
})()`);
report.checks.csvLines = await evaluate(`PhyTransformer.csvOf(PhyTransformer.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="em"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({tfDisplay:getComputedStyle(document.getElementById('phy-transformer')).display,emOn:!!document.querySelector('.subtab[data-phy="em"].on'),playing:PhyTransformer.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="transformer"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({tfDisplay:getComputedStyle(document.getElementById('phy-transformer')).display,tabOn:!!document.querySelector('.subtab[data-phy="transformer"].on'),playing:PhyTransformer.state.playing})`);

await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 1100, deviceScaleFactor: 1, mobile: false });
await sleep(600);
await evaluate(`(document.getElementById('phy-transformer').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-transformer'); var c=document.getElementById('tfCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),caseText:document.getElementById('tfCase').textContent};
})()`);
await shotTo('phy-transformer-narrow.png');

report.errors = events;
const c = report.checks, run = report.run, modes = report.modes, tr = report.trials, br = report.bridge, nr = report.narrow;
report.pass = c.hasPhyTransformer && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 200 && c.canvasBox.h >= 300
  && c.initial.caseText === '升压 1:10' && c.initial.u2 === '2200 V' && c.initial.i === '22.73 A'
  && c.initial.loss === '5.17 kW' && c.initial.eff === '89.7%' && c.initial.use === '1973 V'
  && c.initial.pUse === '44.83 kW' && c.initial.deltaU === '227 V'
  && c.initial.conclusion.includes('1:10') && c.initial.conclusion.includes('89.7%')
  && c.initial.formula.includes('U₂ = U₁·n₂/n₁') && c.initial.compareLow.includes('不可行')
  && c.initial.compareHigh.includes('当前 升压 1:10') && c.initial.warn.includes('高压输电')
  && run.mid.playing === true && run.mid.phase > 0.05 && run.mid.runLabel.includes('暂停')
  && run.paused.playing === false && run.paused.runLabel.includes('继续')
  && run.afterReset.n1 === 100 && run.afterReset.n2 === 1000 && run.afterReset.u1 === 220 && run.afterReset.p === 50 && run.afterReset.r === 10
  && run.afterReset.phase === 0 && run.afterReset.caseText === '升压 1:10'
  && modes.downInfeasible.caseText === '降压 10:1' && modes.downInfeasible.u2 === '11 V'
  && modes.downInfeasible.eff === '供电不足' && modes.downInfeasible.warn.includes('线损过大')
  && modes.downInfeasible.conclusion.includes('无法正常输电') && modes.downInfeasible.use === '不足'
  && modes.downInfeasible.playing === false
  && modes.highPower.u2 === '4400 V' && modes.highPower.i === '22.73 A'
  && modes.highPower.loss === '2.58 kW' && modes.highPower.eff === '97.4%'
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组'
  && tr.rows[0].includes('100') && tr.rows[0].includes('1000') && tr.rows[0].includes('1:10') && tr.rows[0].includes('2200.0') && tr.rows[0].includes('5.17') && tr.rows[0].includes('89.7')
  && tr.rows[1].includes('1000') && tr.rows[1].includes('100') && tr.rows[1].includes('10:1') && tr.rows[1].includes('不足')
  && br.msg.includes('已写入实验记录本与全真数据桥') && br.count === 1 && br.last && br.last.source === 'phy-transformer' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment === '变压器与输电 · 升压 1:10'
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-transformer'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 3 && c.csvLines[0].startsWith('次数,原线圈n1')
  && c.switchAway.tfDisplay === 'none' && c.switchAway.emOn === true && c.switchAway.playing === false
  && c.switchBack.tfDisplay !== 'none' && c.switchBack.tabOn === true
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 300
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-transformer-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy transformer smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
