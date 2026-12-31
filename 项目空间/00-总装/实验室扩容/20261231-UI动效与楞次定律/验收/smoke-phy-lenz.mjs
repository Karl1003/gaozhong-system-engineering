/* smoke-phy-lenz.mjs — 物理演示「楞次定律 · 动态磁通」交互实验真实 Edge 冒烟
 * 用法：node smoke-phy-lenz.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-phy-lenz-' + Date.now());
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

const report = { page: '物理演示.html#lenz', checks: {}, run: {}, rules: {}, open: {}, drag: {}, trials: {}, bridge: {}, narrow: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('物理演示.html') + '#lenz' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1300);

report.checks.hasPhyLenz = await evaluate(`!!(window.PhyLenz && document.getElementById('phy-lenz'))`);
report.checks.version = await evaluate(`window.PhyLenz ? window.PhyLenz.VERSION : ''`);
report.checks.tabOn = await evaluate(`!!document.querySelector('.subtab[data-phy="lenz"].on')`);
report.checks.panelShown = await evaluate(`getComputedStyle(document.getElementById('phy-lenz')).display`);
report.checks.canvasBox = await evaluate(`(function(){ var c=document.getElementById('lzCanvas'); var r=c.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),bw:c.width,bh:c.height}; })()`);
report.checks.picker = await evaluate(`(function(){ var b=document.querySelector('.subtab[data-phy="lenz"].lbp-card'); return {card:!!b,book:b?b.dataset.bookKey:'',title:b?b.querySelector('.lbp-card-title').textContent:'',meta:b?b.querySelector('.lbp-card-meta').textContent:'',activeBook:window.LabBookPicker?LabBookPicker.getActiveBook():''}; })()`);
report.checks.initial = await evaluate(`(function(){ return { emf:document.getElementById('lzMEmf').textContent, phi:document.getElementById('lzMPhi').textContent, dphi:document.getElementById('lzMDPhi').textContent, dir:document.getElementById('lzMDir').textContent, trend:document.getElementById('lzMTrend').textContent, circuit:document.getElementById('lzMCircuit').textContent, pointer:document.getElementById('lzMPointer').textContent, state:document.getElementById('lzState').textContent, warn:document.getElementById('lzWarn').textContent, formula:document.getElementById('lzFormula').textContent, caption:document.getElementById('lzCaption').textContent, x:PhyLenz.state.x, playing:PhyLenz.state.playing }; })()`);
await evaluate(`(document.getElementById('phy-lenz').scrollIntoView({block:'start'}), window.scrollBy(0,-16), 1)`);
await sleep(300);
await shotTo('phy-lenz-initial.png');

await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(700);
report.run.mid = await evaluate(`({playing:PhyLenz.state.playing,x:PhyLenz.state.x,v:PhyLenz.state.vCmS,runLabel:document.getElementById('lzRun').textContent,emf:document.getElementById('lzMEmf').textContent,dphi:document.getElementById('lzMDPhi').textContent,trend:document.getElementById('lzMTrend').textContent,dir:document.getElementById('lzMDir').textContent,pointer:document.getElementById('lzMPointer').textContent,rowOn:(document.querySelector('#phy-lenz tr.on')||{}).dataset ? document.querySelector('#phy-lenz tr.on').dataset.lenzRow : '',history:PhyLenz.state.history.length,warn:document.getElementById('lzWarn').textContent})`);
await shotTo('phy-lenz-running.png');
await evaluate(`document.getElementById('lzRecord').click(), 1`);
await sleep(200);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(200);
report.run.paused = await evaluate(`({playing:PhyLenz.state.playing,runLabel:document.getElementById('lzRun').textContent,dir:document.getElementById('lzMDir').textContent})`);
await evaluate(`(function(){ var m=document.getElementById('lzMode'); m.value='recede'; m.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await sleep(150);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(500);
report.rules.recede = await evaluate(`({x:PhyLenz.state.x,v:PhyLenz.state.vCmS,trend:document.getElementById('lzMTrend').textContent,dir:document.getElementById('lzMDir').textContent,pointer:document.getElementById('lzMPointer').textContent,rowOn:(document.querySelector('#phy-lenz tr.on')||{}).dataset ? document.querySelector('#phy-lenz tr.on').dataset.lenzRow : '',emf:document.getElementById('lzMEmf').textContent})`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(150);
await shotTo('phy-lenz-recede.png');

await evaluate(`document.getElementById('lzReset').click(), 1`);
await sleep(200);
await evaluate(`(function(){ var p=document.getElementById('lzPole'); p.value='S'; p.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(500);
report.rules.southIn = await evaluate(`({trend:document.getElementById('lzMTrend').textContent,dir:document.getElementById('lzMDir').textContent,pointer:document.getElementById('lzMPointer').textContent,rowOn:(document.querySelector('#phy-lenz tr.on')||{}).dataset ? document.querySelector('#phy-lenz tr.on').dataset.lenzRow : '',emf:document.getElementById('lzMEmf').textContent})`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(150);

await evaluate(`document.getElementById('lzReset').click(), 1`);
await sleep(200);
await evaluate(`(function(){ var c=document.getElementById('lzClosed'); c.checked=false; c.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(500);
report.open = await evaluate(`({playing:PhyLenz.state.playing,emf:document.getElementById('lzMEmf').textContent,dir:document.getElementById('lzMDir').textContent,pointer:document.getElementById('lzMPointer').textContent,circuit:document.getElementById('lzMCircuit').textContent,rowOn:(document.querySelector('#phy-lenz tr.on')||{}).dataset ? document.querySelector('#phy-lenz tr.on').dataset.lenzRow : '',warn:document.getElementById('lzWarn').textContent})`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(200);
await shotTo('phy-lenz-open.png');

await evaluate(`document.getElementById('lzReset').click(), 1`);
await sleep(200);
await evaluate(`(function(){ var m=document.getElementById('lzMode'); m.value='rest'; m.dispatchEvent(new Event('change',{bubbles:true})); return 1; })()`);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(200);
report.rules.rest = await evaluate(`({playing:PhyLenz.state.playing,emf:document.getElementById('lzMEmf').textContent,dir:document.getElementById('lzMDir').textContent,warn:document.getElementById('lzWarn').textContent,rowOn:(document.querySelector('#phy-lenz tr.on')||{}).dataset ? document.querySelector('#phy-lenz tr.on').dataset.lenzRow : ''})`);
await evaluate(`document.getElementById('lzReset').click(), 1`);
await sleep(200);

report.drag = await evaluate(`(function(){ return new Promise(function(resolve){ setTimeout(function(){ resolve({x:PhyLenz.state.x}); }, 60); }, 0); })()`);
await evaluate(`(function(){
  var c=document.getElementById('lzCanvas'), r=c.getBoundingClientRect();
  window.__lzPt = {x1:r.left+r.width*0.20,x2:r.left+r.width*0.29,y:r.top+r.height*0.48};
  c.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1,clientX:window.__lzPt.x1,clientY:window.__lzPt.y}));
  return 1;
})()`);
await sleep(60);
await evaluate(`(function(){
  var c=document.getElementById('lzCanvas');
  c.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:1,clientX:window.__lzPt.x2,clientY:window.__lzPt.y}));
  return 1;
})()`);
await sleep(120);
report.drag.mid = await evaluate(`({dragging:PhyLenz.state.dragging,x:PhyLenz.state.x,dragV:PhyLenz.state.dragV,emf:document.getElementById('lzMEmf').textContent,dir:document.getElementById('lzMDir').textContent,history:PhyLenz.state.history.length})`);
await shotTo('phy-lenz-drag.png');
await evaluate(`(function(){ var c=document.getElementById('lzCanvas'); c.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1,clientX:window.__lzPt.x2,clientY:window.__lzPt.y})); return 1; })()`);
await sleep(150);
report.drag.after = await evaluate(`({dragging:PhyLenz.state.dragging,x:PhyLenz.state.x,emf:document.getElementById('lzMEmf').textContent,dir:document.getElementById('lzMDir').textContent})`);

await evaluate(`document.getElementById('lzRecord').click(), 1`);
await sleep(200);
report.trials = await evaluate(`(function(){ var rows=Array.from(document.querySelectorAll('#lzRows tr')).map(function(tr){return Array.from(tr.children).map(function(td){return td.textContent.trim();});}); return {count:document.getElementById('lzCount').textContent,rowCount:rows.length,rows:rows,stateTrials:PhyLenz.state.trials.length}; })()`);

await evaluate(`document.getElementById('lzReset').click(), 1`);
await sleep(200);
await evaluate(`document.getElementById('lzRun').click(), 1`);
await sleep(450);
await evaluate(`document.getElementById('lzSave').click(), 1`);
await sleep(450);
report.bridge = await evaluate(`(function(){
  var msg=document.getElementById('lzSaveMsg').textContent;
  var a=[]; try{ a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); }catch(e){}
  var last=a[0]||null;
  var snap=window.LabDataBridge&&LabDataBridge.snapshot?LabDataBridge.snapshot():null;
  var mh=window.LabDataBridge&&LabDataBridge.modelBarHtml?LabDataBridge.modelBarHtml(localStorage):'';
  return {msg:msg,count:a.length,last:last?{source:last.source,subject:last.subject,stationId:last.stationId,experiment:last.experiment,summary:last.summary}:null,snap:snap?{records3D:snap.records3D,recordsModel:snap.recordsModel,bySource:snap.bySource}:null,nonModelNote:mh.includes('楞次定律')};
})()`);
report.checks.csvLines = await evaluate(`PhyLenz.csvOf(PhyLenz.state.trials)`);

await evaluate(`(function(){ document.querySelector('.subtab[data-phy="em"]').click(); return 1; })()`);
await sleep(250);
report.checks.switchAway = await evaluate(`({lenzDisplay:getComputedStyle(document.getElementById('phy-lenz')).display,emOn:!!document.querySelector('.subtab[data-phy="em"].on'),playing:PhyLenz.state.playing})`);
await evaluate(`(function(){ document.querySelector('.subtab[data-phy="lenz"]').click(); return 1; })()`);
await sleep(300);
report.checks.switchBack = await evaluate(`({lenzDisplay:getComputedStyle(document.getElementById('phy-lenz')).display,tabOn:!!document.querySelector('.subtab[data-phy="lenz"].on'),playing:PhyLenz.state.playing})`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await sleep(700);
await evaluate(`(document.getElementById('phy-lenz').scrollIntoView({block:'start'}), window.scrollBy(0,-12), 1)`);
await sleep(300);
report.narrow = await evaluate(`(function(){
  var p=document.getElementById('phy-lenz'); var c=document.getElementById('lzCanvas'); var r=c.getBoundingClientRect();
  return {panelOverflow:p.scrollWidth<=p.clientWidth+1,docOverflow:document.documentElement.scrollWidth<=window.innerWidth+1,canvasW:Math.round(r.width),canvasH:Math.round(r.height),docW:document.documentElement.scrollWidth,innerW:window.innerWidth};
})()`);
await shotTo('phy-lenz-narrow-390.png');

report.errors = events;
const c = report.checks, run = report.run, rules = report.rules, open = report.open, drag = report.drag, tr = report.trials, br = report.bridge, nr = report.narrow;
report.pass = c.hasPhyLenz && c.version === '1.0.0' && c.tabOn && c.panelShown !== 'none'
  && c.canvasBox.w > 200 && c.canvasBox.h >= 300
  && c.picker.card && c.picker.book === 'x2' && c.picker.meta.includes('第二章') && c.picker.activeBook === 'x2'
  && c.initial.emf === '0.00 V' && c.initial.phi === '0.0021 Wb' && c.initial.dphi === '0.00000 Wb/s' && c.initial.dir === '无电流'
  && c.initial.trend === '磁通量不变' && c.initial.circuit === '闭合' && c.initial.pointer === '不偏转'
  && c.initial.state.includes('N 极') && c.initial.warn.includes('磁通量不变') && c.initial.formula.includes('N·|ΔΦ/Δt|')
  && c.initial.caption.includes('x=-30 cm') && c.initial.caption.includes('N=200')
  && c.initial.x === -30 && c.initial.playing === false
  && run.mid.playing === true && run.mid.x > -29 && run.mid.runLabel.includes('暂停')
  && run.mid.trend === '磁通量增大' && run.mid.dir === '逆时针' && run.mid.pointer === '左偏' && run.mid.rowOn === 'N-in' && run.mid.history > 3 && run.mid.warn.includes('来拒')
  && run.paused.playing === false && run.paused.runLabel.includes('继续') && run.paused.dir === '无电流'
  && rules.recede.v < 0 && rules.recede.trend === '磁通量减小' && rules.recede.dir === '顺时针' && rules.recede.pointer === '右偏' && rules.recede.rowOn === 'N-out'
  && rules.southIn.trend === '磁通量增大' && rules.southIn.dir === '顺时针' && rules.southIn.pointer === '右偏' && rules.southIn.rowOn === 'S-in'
  && open.playing === true && parseFloat(open.emf) > 0 && open.dir === '无电流' && open.pointer === '不偏转（断开）' && open.circuit === '断开' && open.rowOn === 'open' && open.warn.includes('回路断开')
  && rules.rest.playing === false && rules.rest.emf === '0.00 V' && rules.rest.dir === '无电流' && rules.rest.rowOn === 'rest' && rules.rest.warn.includes('静止模式')
  && drag.mid.dragging === true && drag.mid.x > -30 && drag.mid.history >= 2
  && drag.after.dragging === false && drag.after.x > -30 && drag.after.emf === '0.00 V' && drag.after.dir === '无电流'
  && tr.rowCount === 2 && tr.stateTrials === 2 && tr.count === '2 组'
  && tr.rows[0].join(',').includes('逆时针') && tr.rows[1].join(',').includes('磁通量不变')
  && br.msg.includes('已写入实验记录本与全真数据桥') && br.count === 1 && br.last && br.last.source === 'phy-lenz' && br.last.subject === 'phy' && br.last.stationId === 'elec' && br.last.experiment.includes('楞次定律') && br.last.summary.includes('感应电流方向：逆时针')
  && br.snap && br.snap.records3D === 1 && br.snap.recordsModel === 0 && br.snap.bySource['phy-lenz'] === 1 && br.nonModelNote === true
  && Array.isArray(c.csvLines) && c.csvLines.length === 3 && c.csvLines[0].startsWith('次数,磁极')
  && c.switchAway.lenzDisplay === 'none' && c.switchAway.emOn === true && c.switchAway.playing === false
  && c.switchBack.lenzDisplay !== 'none' && c.switchBack.tabOn === true
  && nr.panelOverflow && nr.docOverflow && nr.canvasH >= 300
  && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'phy-lenz-smoke.json'), JSON.stringify(report, null, 2));
console.log('phy lenz smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
