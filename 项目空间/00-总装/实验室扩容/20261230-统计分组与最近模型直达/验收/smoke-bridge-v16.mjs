/* smoke-bridge-v16.mjs — 统计图按学科分组 / 最近模型直达 / 非模型来源单列 真实 Edge 冒烟
 * 用法：node smoke-bridge-v16.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-bridge-v16-' + Date.now());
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

const report = { checks: {}, bar: {}, errors: {} };
await goto('模型演示.html', '#kit');
await evaluate(`localStorage.removeItem('wb-lab-3d-records-v1'); 1`);
await goto('模型演示.html', '#kit');
report.bar.seed = await evaluate(`(function(){
  var B=window.LabDataBridge;
  if(!B) return {ok:false};
  B.record3D({ source:'chem-electrochem', subject:'chem', stationId:'bench', experiment:'电化学 · 锌铜原电池（稀硫酸）', summary:'Zn + 2H⁺；回路状态：已接通' });
  B.record3D({ source:'full-lab-fp', subject:'phy', stationId:'mech', experiment:'全真第一人称 · 斜面', summary:'a=0.51 m/s²' });
  B.record3D({ source:'shuli-lab', subject:'SX', stationId:'', experiment:'数理深潜 · 指数函数', summary:'A=2' });
  B.record3D({ source:'model-kit', subject:'chem', stationId:'bench', experiment:'粒子积木 · NaCl 晶胞', summary:'27 个模块、54 条球棍' });
  B.record3D({ source:'model-kit', subject:'chem', stationId:'bench', experiment:'粒子积木 · 水 H₂O', summary:'3 个模块、2 条球棍' });
  window.dispatchEvent(new Event('ldb:changed'));
  var sn=B.snapshot();
  return { records3D:sn.records3D, recordsModel:sn.recordsModel, modelBySubject:sn.modelBySubject, recordsBySubject:sn.recordsBySubject, modelRecords:B.modelRecords().length };
})()`);
await waitFor(`document.querySelector('[data-ldb="model-bar"]')`, 5000);
await sleep(300);
report.bar.view = await evaluate(`(function(){
  var bar=document.querySelector('[data-ldb="model-bar"]');
  var chart=bar?bar.querySelector('[data-ldb="model-chart-wrap"]'):null;
  var subjects=bar?Array.from(bar.querySelectorAll('[data-ldb-chart-subject]')).map(function(el){return {subject:el.getAttribute('data-ldb-chart-subject'),count:el.getAttribute('data-count'),text:el.textContent};}):[];
  var latest=bar?bar.querySelector('[data-ldb="model-latest"]'):null;
  var latestLink=bar?bar.querySelector('[data-ldb="model-latest-link"]'):null;
  var other=bar?bar.querySelector('[data-ldb="model-other-note"]'):null;
  var srows=bar?Array.from(bar.querySelectorAll('[data-ldb-chart-srow]')).map(function(el){return {source:el.getAttribute('data-ldb-chart-srow'),count:el.getAttribute('data-count')};}):[];
  return { chartText:chart?chart.textContent:'', chartHtml:chart?chart.innerHTML:'', subjects:subjects, srows:srows, latestText:latest?latest.textContent:'', latestHref:latestLink?latestLink.getAttribute('href'):'', latestTextLink:latestLink?latestLink.textContent:'', otherText:other?other.textContent:'', otherHref:other&&other.querySelector('a')?other.querySelector('a').getAttribute('href'):'' };
})()`);
await evaluate(`(function(){ var d=document.querySelector('[data-ldb="model-records"]'); if(d) d.open=true; var w=document.querySelector('[data-ldb="model-chart-wrap"]'); if(w&&w.scrollIntoView) w.scrollIntoView({block:'center'}); return 1; })()`);
await sleep(300);
await shotTo('bridge-v16-subject-groups.png');

await evaluate(`document.querySelector('[data-ldb="model-latest-link"]').click(); 1`);
report.checks.clickNavigated = await waitFor(`location.hash==='#kit-h2o' && window.ModelKit && window.ModelKit.view && window.ModelKit.view.state.model && window.ModelKit.view.state.model.key==='h2o' && getComputedStyle(document.getElementById('modelKit')).display!=='none'`, 12000);
await sleep(600);
report.bar.afterClick = await evaluate(`({ hash:location.hash, key:(window.ModelKit&&window.ModelKit.view&&window.ModelKit.view.state.model&&window.ModelKit.view.state.model.key)||'', kitVisible:getComputedStyle(document.getElementById('modelKit')).display, tabOn:document.getElementById('modelTabKit').classList.contains('on') })`);
await shotTo('bridge-v16-latest-h2o.png');

await goto('全真实验室.html', '#station-bench');
await waitFor(`document.querySelector('[data-ldb="fulllab-bar"]')`, 10000);
await sleep(500);
report.bar.fullLab = await evaluate(`(function(){
  var bar=document.querySelector('[data-ldb="fulllab-bar"]');
  var subjects=bar?Array.from(bar.querySelectorAll('[data-ldb-chart-subject]')).map(function(el){return {subject:el.getAttribute('data-ldb-chart-subject'),count:el.getAttribute('data-count')};}):[];
  return { subtitle:bar?bar.textContent.indexOf('按学科分组')>=0:false, subjects:subjects, hasElectro:bar?bar.textContent.indexOf('电化学演示')>=0:false };
})()`);
await evaluate(`(function(){ var d=document.querySelector('[data-ldb="fulllab-records"]'); if(d) d.open=true; var w=document.querySelector('[data-ldb="fulllab-chart-wrap"]'); if(w&&w.scrollIntoView) w.scrollIntoView({block:'center'}); return 1; })()`);
await sleep(300);
await shotTo('bridge-v16-fulllab-subject-groups.png');

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const S = report.bar.seed, V = report.bar.view, F = report.bar.fullLab, A = report.bar.afterClick;
report.checks.seed = S.records3D === 5 && S.recordsModel === 3 && S.modelRecords === 3 && S.modelBySubject.chem === 2 && S.modelBySubject.SX === 1 && S.recordsBySubject.phy === 1;
report.checks.chartGroups = V.subjects.length === 2 && V.subjects[0].subject === 'chem' && V.subjects[0].count === '2' && V.subjects[1].subject === 'SX' && V.subjects[1].count === '1';
report.checks.chartSrow = V.srows.some((x) => x.source === 'model-kit' && x.count === '2') && V.subjects[0].text.includes('粒子积木');
report.checks.chartText = V.chartText.includes('按学科分组') && V.chartText.includes('化学') && V.chartText.includes('数学') && V.chartText.includes('学科分布：化学 2 · 数学 1');
report.checks.latestLink = V.latestHref === '模型演示.html#kit-h2o' && V.latestTextLink === '粒子积木 · 水 H₂O' && V.latestText.includes('最近模型直达');
report.checks.otherNote = V.otherText.includes('非模型来源记录 2 条') && V.otherText.includes('电化学演示') && V.otherHref === '全真实验室.html#station-bench';
report.checks.clickNavigated = report.checks.clickNavigated === true && A.hash === '#kit-h2o' && A.key === 'h2o' && A.kitVisible !== 'none' && A.tabOn === true;
report.checks.fullLabGroups = F.subtitle === true && F.subjects.length === 3 && F.subjects[0].subject === 'chem' && F.subjects[0].count === '3' && F.subjects[1].subject === 'phy' && F.subjects[2].subject === 'SX' && F.hasElectro === true;
report.checks.noErrors = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
report.pass = Object.values(report.checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'bridge-v16-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
