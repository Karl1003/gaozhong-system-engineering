/* smoke-phy-em.mjs — 物理演示「电磁感应」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-em.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-em-' + Date.now());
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

const report = { page: '物理演示.html#em', checks: {}, run: {}, drag: {}, modes: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#em' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1200);

report.checks.hasPhyEM = await evaluate(`!!(window.PhyEM && document.getElementById('phy-em'))`);
report.checks.version = await evaluate(`window.PhyEM ? window.PhyEM.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="em"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-em')).display`);
report.checks.ruleRows = await evaluate(`document.querySelectorAll('#phy-em .em-rule-table tr[data-em-row]').length`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('emCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.initial = await evaluate(`(function(){ return { caseText:document.getElementById('emCase').textContent, mEmf:document.getElementById('emMEmf').textContent, mDir:document.getElementById('emMDir').textContent, conclusion:document.getElementById('emConclusion').textContent, formula:document.getElementById('emFormula').textContent, activeRow:(document.querySelector('#phy-em .em-rule-table tr.on')||{}).getAttribute ? document.querySelector('#phy-em .em-rule-table tr.on').getAttribute('data-em-row') : '' }; })()`);
await evaluate(`(document.getElementById('phy-em').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-em-initial.png');

await evaluate(`document.getElementById('emRun').click(), 1`);
await sleep(800);
report.run.mid = await evaluate(`({playing:PhyEM.state.playing,t:PhyEM.state.t,dir:document.getElementById('emMDir').textContent,runLabel:document.getElementById('emRun').textContent})`);
await shotTo('phy-em-running.png');
await evaluate(`document.getElementById('emRun').click(), 1`);
await sleep(200);
report.run.paused = await evaluate(`({playing:PhyEM.state.playing,runLabel:document.getElementById('emRun').textContent})`);

await evaluate(`(function(){
  var c=document.getElementById('emCanvas'); var r=c.getBoundingClientRect();
  var px=r.left+r.width*0.31, py=r.top+r.height*0.42;
  c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,pointerId:7,clientX:px,clientY:py}));
  c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:7,clientX:px+4,clientY:py}));
  c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,clientX:px+4,clientY:py}));
  return 1;
})()`);
await sleep(250);
report.drag = await evaluate(`({t:PhyEM.state.t,playing:PhyEM.state.playing,flux:document.getElementById('emMFlux').textContent})`);

await evaluate(`document.getElementById('emReset').click(), 1`);
await sleep(250);
report.run.afterReset = await evaluate(`({mode:PhyEM.state.mode,pole:PhyEM.state.pole,turns:PhyEM.state.turns,speed:PhyEM.state.speed,t:PhyEM.state.t})`);

await evaluate(`(function(){
  var t=document.getElementById('emTurns'); t.value='400'; t.dispatchEvent(new Event('input',{bubbles:true}));
  var s=document.getElementById('emSpeed'); s.value='1.2'; s.dispatchEvent(new Event('input',{bubbles:true}));
  var p=document.getElementById('emPole'); p.value='S'; p.dispatchEvent(new Event('change',{bubbles:true}));
  var m=document.getElementById('emMode'); m.value='out'; m.dispatchEvent(new Event('change',{bubbles:true}));
  return 1;
})()`);
await sleep(450);
report.modes.outS = await evaluate(`({mode:PhyEM.state.mode,pole:PhyEM.state.pole,playing:PhyEM.state.playing,turnsVal:document.getElementById('emTurnsVal').textContent,speedVal:document.getElementById('emSpeedVal').textContent,mEmf:document.getElementById('emMEmf').textContent,mDir:document.getElementById('emMDir').textContent,caseText:document.getElementById('emCase').textContent,activeRow:(document.querySelector('#phy-em .em-rule-table tr.on')||{}).getAttribute ? document.querySelector('#phy-em .em-rule-table tr.on').getAttribute('data-em-row'):''})`);
await evaluate(`document.getElementById('emRecord').click(), 1`);
await sleep(250);
await evaluate(`document.getElementById('emReset').click(), 1`);
await sleep(250);
await evaluate(`document.getElementById('emRecord').click(), 1`);
await sleep(250);
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#emRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('emCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyEM.state.trials.length}; })()`);

await evaluate(`document.getElementById('emSave').click(), 1`);
await sleep(400);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('emSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('电磁感应')};
})()`);

await evaluate(`(function(){ var m=document.getElementById('emMode'); m.value='rest'; m.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await sleep(350);
report.modes.rest = await evaluate(`({mode:PhyEM.state.mode,playing:PhyEM.state.playing,mDir:document.getElementById('emMDir').textContent,caseText:document.getElementById('emCase').textContent,conclusion:document.getElementById('emConclusion').textContent,activeRow:(document.querySelector('#phy-em .em-rule-table tr.on')||{}).getAttribute ? document.querySelector('#phy-em .em-rule-table tr.on').getAttribute('data-em-row'):''})`);
await shotTo('phy-em-rest.png');

await evaluate(`(function(){ var m=document.getElementById('emMode'); m.value='osc'; m.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await sleep(500);
report.modes.osc = await evaluate(`({mode:PhyEM.state.mode,playing:PhyEM.state.playing,t:PhyEM.state.t,mDir:document.getElementById('emMDir').textContent,conclusion:document.getElementById('emConclusion').textContent,formula:document.getElementById('emFormula').textContent})`);
await shotTo('phy-em-osc.png');
await evaluate(`document.getElementById('emReset').click(), 1`);
await sleep(250);
report.checks.csvLines = await evaluate(`PhyEM.csvOf(PhyEM.state.trials)`);

await send('Emulation.setDeviceMetricsOverride', { width: 640, height: 1100, deviceScaleFactor: 1, mobile: false });
await sleep(600);
await evaluate(`(document.getElementById('phy-em').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-em'); var c=document.getElementById('emCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),caseText:document.getElementById('emCase').textContent};
})()`);
await shotTo('phy-em-narrow.png');

report.errors = events;
const c = report.checks, run = report.run, modes = report.modes, tr = report.trials, br = report.bridge, nr = report.narrow;
report.pass = c.hasPhyEM && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none' && c.ruleRows === 6
  && c.canvasBox.w > 200 && c.canvasBox.h >= 300
  && c.initial.caseText === '插入' && c.initial.mEmf.includes('1.18 V') && c.initial.mDir.includes('逆时针') && c.initial.conclusion.includes('楞次定律') && c.initial.activeRow === 'N-in'
  && run.mid.playing === true && run.mid.t > 0.1 && run.mid.dir.includes('逆时针')
  && run.paused.playing === false && run.paused.runLabel.includes('继续')
  && report.drag.playing === false && report.drag.t > 0.3 && report.drag.t < 0.9 && report.drag.flux.includes('mWb')
  && run.afterReset.mode === 'in' && run.afterReset.pole === 'N' && run.afterReset.turns === 200 && run.afterReset.speed === 0.6
  && modes.outS.mode === 'out' && modes.outS.pole === 'S' && modes.outS.playing === true && modes.outS.mEmf === '4.71 V' && modes.outS.mDir.includes('逆时针') && modes.outS.activeRow === 'S-out'
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组'
  && tr.rows[0].includes('S 极') && tr.rows[0].includes('拔出') && tr.rows[0].includes('400') && tr.rows[0].includes('4.71') && tr.rows[0].join(',').includes('逆时针')
  && tr.rows[1].includes('N 极') && tr.rows[1].includes('插入') && tr.rows[1].includes('200') && tr.rows[1].includes('1.18')
  && br.msg.includes('已写入实验记录本与全真数据桥') && br.count === 1 && br.last && br.last.source === 'phy-em' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment === '电磁感应 · 插入'
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-em'] === 1 && br.nonModelNote === true
  && modes.rest.mode === 'rest' && modes.rest.playing === false && modes.rest.mDir === '无感应电流' && modes.rest.caseText === '静止' && modes.rest.conclusion.includes('Φ 不变') && modes.rest.activeRow === 'rest'
  && modes.osc.mode === 'osc' && modes.osc.playing === true && modes.osc.conclusion.includes('交流电') && modes.osc.formula.includes('周期反向')
  && Array.isArray(c.csvLines) && c.csvLines.length === 3 && c.csvLines[0].startsWith('次数,磁极')
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 300
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'phy-em-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy em smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
