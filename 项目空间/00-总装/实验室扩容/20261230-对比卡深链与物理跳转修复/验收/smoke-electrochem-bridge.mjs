/* smoke-electrochem-bridge.mjs — 电化学记录 → 全真实验室记录可视化互链真实 Edge 冒烟
 * 用法：node smoke-electrochem-bridge.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-electro-bridge-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1200', 'about:blank'], { stdio: 'ignore' });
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
const waitFor = async (expr, timeout = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < timeout) { try { if (await evaluate(expr)) return true; } catch { /* context swap */ } await sleep(150); } return false; };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });

async function goto(name, hash, { settle = 900 } = {}) {
  await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(name) + hash });
  await waitFor(`document.readyState==='complete'`);
  await sleep(settle);
}

const report = { checks: {}, afterSave: {}, fullLab: {}, errors: {} };
await goto('化学演示.html', '#electrochem');
await evaluate(`localStorage.removeItem('wb-lab-3d-records-v1'); 1`);
await goto('化学演示.html', '#electrochem');
report.checks.panelActive = await evaluate(`!!(window.ChemElectrochem && window.ChemElectrochem.version==='1.1.0' && document.querySelector('.subtab[data-chem="electrochem"]').classList.contains('on'))`);
report.checks.fullLink = await evaluate(`(function(){ var a=document.getElementById('ecFullLink'); return { href:a?a.getAttribute('href'):'', text:a?a.textContent:'' }; })()`);
await evaluate(`document.getElementById('ecSave').click(); 1`);
await sleep(350);
report.afterSave = await evaluate(`(function(){
  var b=window.LabDataBridge;
  var recs=b&&b.records3D?b.records3D():[];
  return { records:recs.length, source:recs[0]?recs[0].source:'', subject:recs[0]?recs[0].subject:'', stationId:recs[0]?recs[0].stationId:'', experiment:recs[0]?recs[0].experiment:'', summary:recs[0]?recs[0].summary:'', rows:document.querySelectorAll('#ecRows tr').length };
})()`);
await shotTo('electrochem-saved.png');

await evaluate(`document.getElementById('ecFullLink').click(); 1`);
await waitFor(`location.hash==='#station-bench' && document.querySelector('[data-ldb="fulllab-bar"]')`, 15000);
await sleep(800);
report.fullLab = await evaluate(`(function(){
  var bar=document.querySelector('[data-ldb="fulllab-bar"]');
  var sel=bar?bar.querySelector('[data-ldb-filter-source]'):null;
  var opts=sel?Array.from(sel.options).map(function(o){return {value:o.value,text:o.textContent};}):[];
  var opt=opts.filter(function(o){return o.value==='chem-electrochem';})[0]||null;
  if(sel){ sel.value='chem-electrochem'; sel.dispatchEvent(new Event('change',{bubbles:true})); }
  var shown=bar?bar.querySelector('[data-ldb-rec-shown]'):null;
  var list=bar?bar.querySelector('[data-ldb-rec-list]'):null;
  var chart=bar?bar.querySelector('[data-ldb="fulllab-chart-wrap"]'):null;
  var map=document.getElementById('fulllabMap')||document.body;
  return { hash:location.hash, bar:!!bar, option:opt, selected:sel?sel.value:'', shown:shown?shown.textContent:'', listText:list?list.textContent:'', chartText:chart?chart.textContent:'', fullText:document.body.textContent.indexOf('电化学 · 锌铜原电池')>=0 };
})()`);
await evaluate(`(function(){ var d=document.querySelector('[data-ldb="fulllab-records"]'); if(d) d.open=true; var w=document.querySelector('[data-ldb="fulllab-chart-wrap"]'); if(w&&w.scrollIntoView) w.scrollIntoView({block:'center'}); return 1; })()`);
await sleep(300);
await shotTo('electrochem-full-lab-records.png');

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const A = report.afterSave, F = report.fullLab, L = report.checks.fullLink;
report.checks.panelActive = report.checks.panelActive === true;
report.checks.fullLink = L.href === '全真实验室.html#station-bench' && L.text.includes('全真实验室');
report.checks.savedBridgeRecord = A.records === 1 && A.source === 'chem-electrochem' && A.subject === 'chem' && A.stationId === 'bench' && A.experiment.includes('电化学 · 锌铜') && A.summary.includes('回路状态');
report.checks.fullLabBar = F.bar === true && F.hash === '#station-bench';
report.checks.sourceOption = !!F.option && F.option.text === '电化学演示';
report.checks.filterShowsRecord = F.selected === 'chem-electrochem' && F.shown === '1' && F.listText.includes('电化学 · 锌铜原电池') && F.listText.includes('电化学演示');
report.checks.chartHasSource = F.chartText.includes('电化学演示');
report.checks.noErrors = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
report.pass = Object.values(report.checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'electrochem-bridge-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
