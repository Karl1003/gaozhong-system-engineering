/* smoke-compare-links.mjs — 对比卡演示深链与物理页锚点修复真实 Edge 冒烟
 * 用法：node smoke-compare-links.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-compare-links-' + Date.now());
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
const waitFor = async (expr, timeout = 12000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { if (await evaluate(expr)) return true; } catch { /* context swapping */ }
    await sleep(150);
  }
  return false;
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });

async function goto(name, hash, { settle = 900 } = {}) {
  await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(name) + hash });
  await waitFor(`document.readyState==='complete'`);
  await sleep(settle);
}

const report = { checks: {}, links: {}, routes: {}, mobile: {}, errors: {} };
await goto('生物演示.html', '#units');

report.checks.bioUnitsLoaded = await evaluate(`!!(window.LabUnits && window.LabUnitsView && document.getElementById('bio-units-host'))`);
report.checks.unitsVersion = await evaluate(`window.LabUnits.version + '/' + window.LabUnitsView.version`);
await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-respiration"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.links.bioRespiration = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  var row=host.querySelector('.lu-cmp-links');
  return { has:!!row, text:row?row.innerText:'', hrefs:row?Array.from(row.querySelectorAll('a')).map(function(a){return a.getAttribute('href');}):[] };
})()`);
await shotTo('compare-links-bio-respiration.png');

await evaluate(`(document.querySelector('#bio-units-host .lu-cmp-links a[href="模型演示.html#compare-respiration"]')||{click:function(){}}).click(); 1`);
report.checks.bioClickModelCompareNavigated = await waitFor(`location.pathname.indexOf('%E6%A8%A1%E5%9E%8B%E6%BC%94%E7%A4%BA')>=0 || location.pathname.indexOf('模型演示')>=0 ? (location.hash==='#compare-respiration' && !!(window.ModelCompare && window.ModelCompare.state.topic==='respiration')) : false`, 12000);
await sleep(700);
report.routes.modelCompareRespiration = await evaluate(`({ hash:location.hash, topic:(window.ModelCompare&&window.ModelCompare.state.topic)||'', visible:getComputedStyle(document.getElementById('modelCompare')).display, tabOn:document.getElementById('modelTabCompare').classList.contains('on') })`);
await shotTo('compare-links-model-compare.png');

await goto('生物演示.html', '#bio-exam@biomitosis');
report.routes.bioExamMitosis = await evaluate(`({ tab:(window.BioTabs&&window.BioTabs.active())||'', mode:(window.BioExam&&window.BioExam.mode())||'', visible:getComputedStyle(document.getElementById('bio-exam')).display })`);

await goto('生物演示.html', '#respiration');
report.routes.bioRespiration = await evaluate(`({ tab:(window.BioTabs&&window.BioTabs.active())||'', visible:getComputedStyle(document.getElementById('bio-respiration')||document.body).display })`);

await goto('化学演示.html', '#units');
report.checks.chemUnitsLoaded = await evaluate(`!!(window.LabUnitsEmbed && window.LabUnitsEmbed.subject==='chem' && document.querySelectorAll('#chem-units-host [data-lu-compare]').length===4)`);
await evaluate(`(document.querySelector('#chem-units-host [data-lu-compare="chem-cmp-crystal"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.links.chemCrystal = await evaluate(`(function(){
  var host=document.getElementById('chem-units-host');
  var row=host.querySelector('.lu-cmp-links');
  return { text:row?row.innerText:'', hrefs:row?Array.from(row.querySelectorAll('a')).map(function(a){return a.getAttribute('href');}):[] };
})()`);
await shotTo('compare-links-chem-crystal.png');
await evaluate(`(document.querySelector('#chem-units-host .lu-cmp-links a[href="化学演示.html#electrochem"]')||{click:function(){}}).click(); 1`);
await waitFor(`location.hash==='#electrochem' && document.querySelector('.subtab[data-chem="electrochem"]') && document.querySelector('.subtab[data-chem="electrochem"]').classList.contains('on')`, 12000);
await sleep(500);
report.routes.chemElectrochem = await evaluate(`({ hash:location.hash, tabOn:document.querySelector('.subtab[data-chem="electrochem"]').classList.contains('on'), visible:getComputedStyle(document.getElementById('chem-electrochem')).display })`);

await goto('化学演示.html', '#chem-exam@hxion');
report.routes.chemExamIon = await evaluate(`({ tabOn:document.querySelector('.subtab[data-chem="chem-exam"]').classList.contains('on'), mode:(window.ChemExam&&window.ChemExam.mode())||'', visible:getComputedStyle(document.getElementById('chem-exam')).display })`);

await goto('物理演示.html', '#units');
report.checks.phyUnitsLoaded = await evaluate(`!!(window.LabUnitsEmbed && window.LabUnitsEmbed.subject==='phy' && document.querySelectorAll('#phy-units-host [data-lu-compare]').length===3)`);
report.links.phyRecipeExt = await evaluate(`Array.from(document.querySelectorAll('#phy-units-host .lu-ext-links a')).map(function(a){return a.getAttribute('href');})`);
await evaluate(`(document.querySelector('#phy-units-host [data-lu-compare="phy-cmp-series-parallel"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.links.phySeries = await evaluate(`(function(){
  var host=document.getElementById('phy-units-host');
  var row=host.querySelector('.lu-cmp-links');
  return { hrefs:row?Array.from(row.querySelectorAll('a')).map(function(a){return a.getAttribute('href');}):[] };
})()`);
await shotTo('compare-links-phy-units.png');
await evaluate(`(document.querySelector('#phy-units-host .lu-cmp-links a[href="物理演示.html#circuit"]')||{click:function(){}}).click(); 1`);
await waitFor(`location.hash==='#circuit' && document.querySelector('.subtab[data-phy="circuit"]') && document.querySelector('.subtab[data-phy="circuit"]').classList.contains('on')`, 12000);
await sleep(600);
report.routes.phyCircuit = await evaluate(`({ hash:location.hash, tabOn:document.querySelector('.subtab[data-phy="circuit"]').classList.contains('on'), visible:getComputedStyle(document.getElementById('phy-circuit')).display })`);
await shotTo('compare-links-phy-circuit.png');

await goto('物理演示.html', '#phy-circuit');
report.routes.phyCircuitAlias = await evaluate(`({ tabOn:document.querySelector('.subtab[data-phy="circuit"]').classList.contains('on'), visible:getComputedStyle(document.getElementById('phy-circuit')).display })`);
await goto('物理演示.html', '#wl-incline');
report.routes.phyInclineAlias = await evaluate(`({ tabOn:document.querySelector('.subtab[data-phy="incline"]').classList.contains('on'), visible:getComputedStyle(document.getElementById('phy-incline')).display })`);
await goto('物理演示.html', '#wl-b6');
report.routes.phyWlb6 = await evaluate(`({ tabOn:document.querySelector('.subtab[data-phy="wl-b6"]').classList.contains('on'), visible:getComputedStyle(document.getElementById('phy-wl-b6')).display })`);

await goto('模型演示.html', '#kit-nacl');
report.routes.modelKitNacl = await evaluate(`({ key:(window.ModelKit&&window.ModelKit.view&&window.ModelKit.view.state.model&&window.ModelKit.view.state.model.key)||'', visible:getComputedStyle(document.getElementById('modelKit')).display, tabOn:document.getElementById('modelTabKit').classList.contains('on') })`);
await goto('模型演示.html', '#kit-h2o');
report.routes.modelKitH2o = await evaluate(`({ key:(window.ModelKit&&window.ModelKit.view&&window.ModelKit.view.state.model&&window.ModelKit.view.state.model.key)||'', visible:getComputedStyle(document.getElementById('modelKit')).display, tabOn:document.getElementById('modelTabKit').classList.contains('on') })`);
await goto('模型演示.html', '#compare-plantanimal');
report.routes.modelComparePlantanimal = await evaluate(`({ topic:(window.ModelCompare&&window.ModelCompare.state.topic)||'', visible:getComputedStyle(document.getElementById('modelCompare')).display, tabOn:document.getElementById('modelTabCompare').classList.contains('on') })`);

await goto('数学演示.html', '#family', { settle: 1300 });
report.routes.mathFamily = await evaluate(`({ on:!!(document.getElementById('math-family') && document.getElementById('math-family').classList.contains('on')), tabOn:!!(document.getElementById('mathTabFamily') && document.getElementById('mathTabFamily').classList.contains('on')) })`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true });
await goto('生物演示.html', '#units');
await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-photo-resp"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.mobile = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  var row=host.querySelector('.lu-cmp-links');
  return { innerWidth:innerWidth, scrollWidth:document.documentElement.scrollWidth, links:row?row.querySelectorAll('a').length:0, text:row?row.innerText:'' };
})()`);
await shotTo('compare-links-390.png');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const L = report.links, R = report.routes, M = report.mobile;
report.checks.bioLinks = L.bioRespiration.has === true && L.bioRespiration.hrefs.length === 2 && L.bioRespiration.hrefs.includes('模型演示.html#compare-respiration') && L.bioRespiration.hrefs.includes('生物演示.html#respiration');
report.checks.modelCompareOpened = report.routes.modelCompareRespiration.topic === 'respiration' && report.routes.modelCompareRespiration.visible !== 'none' && report.routes.modelCompareRespiration.tabOn === true;
report.checks.bioExamRoute = R.bioExamMitosis.tab === 'bio-exam' && R.bioExamMitosis.mode === 'biomitosis' && R.bioExamMitosis.visible !== 'none';
report.checks.bioRespirationRoute = R.bioRespiration.tab === 'respiration' && R.bioRespiration.visible !== 'none';
report.checks.chemLinks = L.chemCrystal.hrefs.length === 2 && L.chemCrystal.hrefs.includes('模型演示.html#kit-nacl') && L.chemCrystal.hrefs.includes('化学演示.html#electrochem');
report.checks.chemElectrochemRoute = R.chemElectrochem.tabOn === true && R.chemElectrochem.visible !== 'none';
report.checks.chemExamRoute = R.chemExamIon.tabOn === true && R.chemExamIon.mode === 'hxion' && R.chemExamIon.visible !== 'none';
report.checks.phyRecipeLinkFixed = L.phyRecipeExt.includes('物理演示.html#circuit') && !L.phyRecipeExt.includes('物理演示.html#phy-circuit');
report.checks.phyCompareLinks = L.phySeries.hrefs.length === 2 && L.phySeries.hrefs.includes('物理演示.html#circuit') && L.phySeries.hrefs.includes('物理演示.html#wl-b6');
report.checks.phyCircuitRoute = R.phyCircuit.tabOn === true && R.phyCircuit.visible !== 'none' && R.phyCircuit.hash === '#circuit';
report.checks.phyAliases = R.phyCircuitAlias.tabOn === true && R.phyInclineAlias.tabOn === true;
report.checks.phyWlb6Route = R.phyWlb6.tabOn === true && R.phyWlb6.visible !== 'none';
report.checks.modelKitRoutes = R.modelKitNacl.key === 'nacl' && R.modelKitNacl.visible !== 'none' && R.modelKitH2o.key === 'h2o' && R.modelKitH2o.visible !== 'none';
report.checks.modelComparePlantanimal = R.modelComparePlantanimal.topic === 'plantanimal' && R.modelComparePlantanimal.visible !== 'none' && R.modelComparePlantanimal.tabOn === true;
report.checks.mathFamilyRoute = R.mathFamily.on === true && R.mathFamily.tabOn === true;
report.checks.mobile = M.innerWidth === 390 && M.scrollWidth <= M.innerWidth + 1 && M.links === 3;
report.checks.noErrors = events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
report.pass = Object.values(report.checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'compare-links-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
