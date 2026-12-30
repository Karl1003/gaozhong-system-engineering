/* smoke-model-bridge.mjs — 模型演示 ↔ 全真实验室数据互鉴真实 Edge 冒烟
 * 用法：node smoke-model-bridge.mjs <zones/lab 目录> <输出目录>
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
    const fp = rel.startsWith('zones/toolbox/')
      ? path.join(APP, 'desktop', 'build', 'web-runtime', rel)
      : path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    const data = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9300 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-model-bridge-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1100', 'about:blank'], { stdio: 'ignore' });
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
const nav = async (page) => {
  const parts = page.split('#');
  const url = BASE + '/zones/lab/' + encodeURIComponent(parts[0]) + (parts.length > 1 ? '#' + parts.slice(1).join('#') : '');
  await send('Page.navigate', { url });
  for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
  await sleep(900);
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

const report = { page: '模型演示.html', checks: {}, kit: {}, pages: {}, afterReload: {}, errors: {} };

await nav('模型演示.html');
report.checks.modelBar = await evaluate(`!!document.querySelector('[data-ldb="model-bar"]')`);
report.checks.modelBarText = await evaluate(`(document.querySelector('[data-ldb="model-text"]')||{}).textContent||''`);
await evaluate(`document.getElementById('modelTabKit').click(); 1`);
await sleep(400);
report.checks.kitVisible = await evaluate(`document.getElementById('modelKit').style.display !== 'none'`);
report.checks.templateButtons = await evaluate(`document.querySelectorAll('#mkTemplates [data-tpl]').length`);
report.checks.filterButtons = await evaluate(`document.querySelectorAll('#mkTemplates [data-tplfilter]').length`);
await evaluate(`(document.querySelector('#mkTemplates [data-tplfilter="ion"]')||{click:function(){}}).click(); 1`);
await sleep(300);
report.checks.ionTemplateButtons = await evaluate(`document.querySelectorAll('#mkTemplates [data-tpl]').length`);
report.checks.ionHasCscl = await evaluate(`!!document.querySelector('#mkTemplates [data-tpl="cscl"]') && !document.querySelector('#mkTemplates [data-tpl="h2o"]')`);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="cscl"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.kitIon = await evaluate(`(function(){
  return { formula: (document.getElementById('mkFormula')||{}).textContent||'', atoms: (document.getElementById('mkAtoms')||{}).textContent||'',
    bonds: (document.getElementById('mkBonds')||{}).textContent||'', status: (document.getElementById('mkStatus')||{}).textContent||'' };
})()`);
await sleep(250);
await evaluate(`document.getElementById('mkTemplates').scrollIntoView({block:'center'}); 1`);
await sleep(300);
let shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-cscl.png'), Buffer.from(shot.data, 'base64'));
await evaluate(`(document.querySelector('#mkTemplates [data-tplfilter="lattice"]')||{click:function(){}}).click(); 1`);
await sleep(300);
report.checks.latticeFilterButtons = await evaluate(`document.querySelectorAll('#mkTemplates [data-tpl]').length`);
report.checks.latticeHasNaclCell = await evaluate(`!!document.querySelector('#mkTemplates [data-tpl="nacl-cell"]') && !!document.querySelector('#mkTemplates [data-tpl="cscl-cell"]')`);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="nacl-cell"]')||{click:function(){}}).click(); 1`);
await sleep(400);
report.kitLattice = await evaluate(`(function(){
  return { formula: (document.getElementById('mkFormula')||{}).textContent||'', atoms: (document.getElementById('mkAtoms')||{}).textContent||'',
    bonds: (document.getElementById('mkBonds')||{}).textContent||'', status: (document.getElementById('mkStatus')||{}).textContent||'',
    valence: (document.getElementById('mkValence')||{}).textContent||'' };
})()`);
await evaluate(`document.getElementById('mkCanvas').scrollIntoView({block:'center'}); 1`);
await sleep(350);
shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-nacl-cell.png'), Buffer.from(shot.data, 'base64'));
report.checks.superBtnVisibleOnLattice = await evaluate(`getComputedStyle(document.getElementById('mkSuper')).display !== 'none' && document.getElementById('mkSuper').textContent === '超胞 2×2×2'`);
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(550);
report.kitSuper = await evaluate(`(function(){
  return { formula: (document.getElementById('mkFormula')||{}).textContent||'', atoms: (document.getElementById('mkAtoms')||{}).textContent||'',
    bonds: (document.getElementById('mkBonds')||{}).textContent||'', status: (document.getElementById('mkStatus')||{}).textContent||'',
    btn: (document.getElementById('mkSuper')||{}).textContent||'', valence: (document.getElementById('mkValence')||{}).textContent||'' };
})()`);
await evaluate(`document.getElementById('mkCanvas').scrollIntoView({block:'center'}); 1`);
await sleep(350);
shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-nacl-supercell.png'), Buffer.from(shot.data, 'base64'));
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(450);
report.kitSuperBack = await evaluate(`(function(){
  return { atoms: (document.getElementById('mkAtoms')||{}).textContent||'', bonds: (document.getElementById('mkBonds')||{}).textContent||'',
    status: (document.getElementById('mkStatus')||{}).textContent||'', btn: (document.getElementById('mkSuper')||{}).textContent||'' };
})()`);
await evaluate(`(document.querySelector('#mkTemplates [data-tplfilter="all"]')||{click:function(){}}).click(); 1`);
await sleep(300);
report.checks.templateButtonsAfterFilter = await evaluate(`document.querySelectorAll('#mkTemplates [data-tpl]').length`);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="h2o2"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.checks.superBtnHiddenOnMolecule = await evaluate(`getComputedStyle(document.getElementById('mkSuper')).display === 'none'`);
report.kit = await evaluate(`(function(){
  return { formula: (document.getElementById('mkFormula')||{}).textContent||'', atoms: (document.getElementById('mkAtoms')||{}).textContent||'',
    bonds: (document.getElementById('mkBonds')||{}).textContent||'', valence: (document.getElementById('mkValence')||{}).textContent||'',
    note: (document.getElementById('mkHint')||{}).textContent||'' };
})()`);
await evaluate(`document.getElementById('mkSave').click(); 1`);
await sleep(500);
report.checks.status = await evaluate(`(document.getElementById('mkStatus')||{}).textContent||''`);
report.checks.records = await evaluate(`(function(){
  try { var a = JSON.parse(localStorage.getItem('wb-lab-3d-records-v1') || '[]'); return { count:a.length, first:a[0]||null }; } catch(e){ return { count:-1, error:String(e) }; }
})()`);
report.checks.barAfterSave = await evaluate(`(document.querySelector('[data-ldb="model-text"]')||{}).textContent||''`);
report.checks.modelChart = await evaluate(`(function(){ var w = document.querySelector('[data-ldb="model-chart-wrap"]'); return { chart: !!(w && w.querySelector('[data-ldb="record-chart"]')), rows: w ? w.querySelectorAll('[data-ldb-chart-row]').length : 0, hasKitBar: !!(w && w.querySelector('[data-ldb-chart-row="model-kit"]')), hasSubject: !!(w && w.querySelector('[data-ldb-subject-summary]')) }; })()`);

await sleep(300);
let metrics = await send('Page.getLayoutMetrics');
let cs = metrics.cssContentSize || metrics.contentSize;
shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: Math.min(1440, Math.ceil(cs.width)), height: Math.ceil(cs.height), scale: 1 } });
fs.writeFileSync(path.join(OUT, 'model-kit-h2o2.png'), Buffer.from(shot.data, 'base64'));

await nav('全真实验室.html');
report.pages.fulllab = await evaluate(`(function(){
  var t = document.querySelector('[data-ldb="fulllab-text"]');
  var recs = (function(){ try { return JSON.parse(localStorage.getItem('wb-lab-3d-records-v1') || '[]'); } catch(e){ return []; } })();
  return { bar: !!document.querySelector('[data-ldb="fulllab-bar"]'), text: t ? t.textContent : '', recordCount: recs.length,
    hasModelKit: recs.some(function(r){ return r.source === 'model-kit'; }) };
})()`);
report.checks.fulllabFilters = await evaluate(`(function(){
  var d = document.querySelector('[data-ldb="fulllab-records"]'); if(!d) return {error:'no details'};
  d.open = true;
  var s = document.querySelector('[data-ldb-filter-source]'), st = document.querySelector('[data-ldb-filter-station]');
  var cw = document.querySelector('[data-ldb="fulllab-chart-wrap"]');
  var out = {sourceOptions: s ? s.options.length : 0, stationOptions: st ? st.options.length : 0, chartRows: cw ? cw.querySelectorAll('[data-ldb-chart-row]').length : 0, chartHasModelKit: !!(cw && cw.querySelector('[data-ldb-chart-row="model-kit"]')), chartHasSubject: !!(cw && cw.querySelector('[data-ldb-subject-summary]'))};
  if(s && st){
    s.value = 'model'; s.dispatchEvent(new Event('change',{bubbles:true}));
    out.modelShown = Number((document.querySelector('[data-ldb-rec-shown]')||{}).textContent||-1);
    out.modelHasBadge = (document.querySelector('[data-ldb-rec-list]')||{}).textContent.indexOf('粒子积木') >= 0;
    st.value = 'bench'; st.dispatchEvent(new Event('change',{bubbles:true}));
    out.benchShown = Number((document.querySelector('[data-ldb-rec-shown]')||{}).textContent||-1);
    st.value = 'mech'; st.dispatchEvent(new Event('change',{bubbles:true}));
    out.mechShown = Number((document.querySelector('[data-ldb-rec-shown]')||{}).textContent||-1);
    st.value = 'all'; s.value = 'all'; s.dispatchEvent(new Event('change',{bubbles:true}));
    out.allShown = Number((document.querySelector('[data-ldb-rec-shown]')||{}).textContent||-1);
  }
  return out;
})()`);
await nav('全真实验室.html#station-bench');
await sleep(2600);
report.checks.deepLink = await evaluate(`(function(){
  try { var st = window.FullLabFP3D && window.FullLabFP3D.state ? window.FullLabFP3D.state() : null; return st ? {open:!!st.open, subject:st.subject, stationOpen:st.stationOpen} : {error:'no state'}; }
  catch(e){ return {error:String(e)}; }
})()`);

for (const p of ['数学演示.html', '化学演示.html', '生物演示.html']) {
  await nav(p);
  report.pages[p] = await evaluate(`(function(){
    var t = document.querySelector('[data-ldb="model-text"]');
    return { bar: !!document.querySelector('[data-ldb="model-bar"]'), text: t ? t.textContent : '', overflowX: document.documentElement.scrollWidth > window.innerWidth + 1 };
  })()`);
}

await nav('模型演示.html');
report.afterReload = await evaluate(`(function(){
  var recs = (function(){ try { return JSON.parse(localStorage.getItem('wb-lab-3d-records-v1') || '[]'); } catch(e){ return []; } })();
  var t = document.querySelector('[data-ldb="model-text"]');
  return { bar: !!document.querySelector('[data-ldb="model-bar"]'), text: t ? t.textContent : '', recordCount: recs.length,
    latestSource: recs[0] && recs[0].source, latestExperiment: recs[0] && recs[0].experiment,
    backLink: !!document.querySelector('[data-ldb="model-bar"] a[href="全真实验室.html#station-bench"]'),
    sourceBadge: !!document.querySelector('[data-ldb="model-bar"] [data-ldb-source="model-kit"]') };
})()`);
report.checks.allBars = Object.values(report.pages).every((x) => x.bar) && report.checks.modelBar && report.afterReload.bar;
report.checks.noOverflow = Object.values(report.pages).every((x) => !x.overflowX);
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const ff = report.checks.fulllabFilters || {}, dl = report.checks.deepLink || {};
report.pass = !!(report.checks.modelBar && report.checks.templateButtons === 31 && report.checks.filterButtons === 5 && report.checks.ionTemplateButtons === 9 && report.checks.ionHasCscl && report.kitIon.formula === 'CsCl' && report.kitIon.atoms === '2' && report.kitIon.bonds === '1' && report.checks.latticeFilterButtons === 2 && report.checks.latticeHasNaclCell && report.kitLattice.formula === 'NaCl' && report.kitLattice.atoms === '27' && report.kitLattice.bonds === '54' && report.checks.superBtnVisibleOnLattice && report.kitSuper.formula === 'NaCl' && report.kitSuper.atoms === '125' && report.kitSuper.bonds === '300' && report.kitSuper.status === '超胞 · NaCl' && report.kitSuper.btn === '返回晶胞' && report.kitSuperBack.atoms === '27' && report.kitSuperBack.bonds === '54' && report.kitSuperBack.status === '晶胞 · NaCl' && report.kitSuperBack.btn === '超胞 2×2×2' && report.checks.superBtnHiddenOnMolecule && report.checks.templateButtonsAfterFilter === 31 && report.kit.atoms === '4' && report.kit.bonds === '3' && report.checks.records.count >= 1 && report.checks.records.first.source === 'model-kit' && report.checks.modelChart.chart && report.checks.modelChart.rows >= 1 && report.checks.modelChart.hasKitBar && report.checks.modelChart.hasSubject && report.pages.fulllab.hasModelKit && ff.modelShown === 1 && ff.modelHasBadge && ff.benchShown === 1 && ff.mechShown === 0 && ff.allShown === 1 && ff.chartRows >= 1 && ff.chartHasModelKit && ff.chartHasSubject && dl.open && dl.subject === 'chem' && dl.stationOpen === 'bench' && report.afterReload.backLink && report.afterReload.sourceBadge && report.checks.allBars && report.checks.noOverflow && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0);
fs.writeFileSync(path.join(OUT, 'smart-model-bridge-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill();
try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1500);
