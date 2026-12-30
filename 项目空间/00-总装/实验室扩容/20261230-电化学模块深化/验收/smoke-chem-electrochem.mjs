import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2] || 'E:/高中系统工程/学业工作台/应用/zones/lab');
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3] || path.join(LAB, '..', '..', '..', '..', '项目空间', '00-总装', '实验室扩容', '20261230-电化学模块深化', '验收'));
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
const PORT = 9500 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-chem-electrochem-' + Date.now());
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
  await sleep(1000);
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

const report = { page: '化学演示.html#electrochem', checks: {}, cells: [], layout: {}, errors: {} };

await nav('化学演示.html');
await evaluate(`document.querySelector('.subtab[data-chem="electrochem"]').click(); 1`);
await sleep(600);

report.checks.subtabActive = await evaluate(`document.querySelector('.subtab[data-chem="electrochem"]').classList.contains('on')`);
report.checks.panelVisible = await evaluate(`getComputedStyle(document.getElementById('chem-electrochem')).display !== 'none'`);
report.checks.moduleReady = await evaluate(`!!window.ChemElectrochem && window.ChemElectrochem.version === '1.1.0'`);
report.checks.chipCount = await evaluate(`document.querySelectorAll('#ecChips [data-ec]').length`);
report.checks.initialState = await evaluate(`({type:(document.getElementById('ecType')||{}).textContent||'',state:(document.getElementById('ecState')||{}).textContent||'',electron:(document.getElementById('ecElectron')||{}).textContent||'',toggle:(document.getElementById('ecToggle')||{}).textContent||'',anode:(document.getElementById('ecAnodeEq')||{}).textContent||'',cathode:(document.getElementById('ecCathodeEq')||{}).textContent||''})`);
report.checks.canvasSize = await evaluate(`(function(){var c=document.getElementById('ecCanvas');return {w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight};})()`);

const cells = await evaluate(`Array.from(document.querySelectorAll('#ecChips [data-ec]')).map(b=>b.getAttribute('data-ec'))`);
for (const key of cells) {
  await evaluate(`(document.querySelector('#ecChips [data-ec="${key}"]')||{click:function(){}}).click(); 1`);
  await sleep(250);
  const before = await evaluate(`({name:(document.getElementById('ecName')||{}).textContent||'',state:(document.getElementById('ecState')||{}).textContent||'',toggle:(document.getElementById('ecToggle')||{}).textContent||'',eq:(document.getElementById('ecTotalEq')||{}).textContent||''})`);
  await evaluate(`document.getElementById('ecToggle').click(); 1`);
  await sleep(450);
  const on = await evaluate(`({state:(document.getElementById('ecState')||{}).textContent||'',toggle:(document.getElementById('ecToggle')||{}).textContent||'',electron:(document.getElementById('ecElectron')||{}).textContent||'',tag:(document.getElementById('ecTag')||{}).textContent||'',phen:(document.getElementById('ecPhen')||{}).textContent||''})`);
  const pixels = await evaluate(`(function(){var c=document.getElementById('ecCanvas'),x=c.getContext('2d'),d=x.getImageData(0,0,Math.min(c.width,640),Math.min(c.height,360)).data;var n=0;for(var i=3;i<d.length;i+=4*97)if(d[i]>0)n++;return n;})()`);
  await evaluate(`document.getElementById('ecToggle').click(); 1`);
  await sleep(180);
  const off = await evaluate(`({state:(document.getElementById('ecState')||{}).textContent||'',toggle:(document.getElementById('ecToggle')||{}).textContent||'',electron:(document.getElementById('ecElectron')||{}).textContent||''})`);
  report.cells.push({ key, before, on, off, nonTransparentSamples: pixels });
  if (key === 'zn-h2so4' || key === 'nacl-electrolysis') {
    await evaluate(`document.getElementById('ecToggle').click(); 1`);
    await sleep(450);
    await evaluate(`document.getElementById('ecCanvas').scrollIntoView({block:'center'}); 1`);
    await sleep(260);
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, 'chem-electrochem-' + key + '.png'), Buffer.from(shot.data, 'base64'));
    await evaluate(`document.getElementById('ecToggle').click(); 1`);
    await sleep(150);
  }
}

await evaluate(`(document.querySelector('#ecChips [data-ec="zn-cuso4"]')||{click:function(){}}).click(); 1`);
await sleep(200);
await evaluate(`document.getElementById('ecToggle').click(); 1`);
await sleep(350);
await evaluate(`document.getElementById('ecSave').click(); 1`);
await sleep(250);
report.checks.afterSave = await evaluate(`({rows:document.querySelectorAll('#ecRows tr').length,count:(document.getElementById('ecCount')||{}).textContent||'',first:(document.querySelector('#ecRows tr td:nth-child(2)')||{}).textContent||'',notebook:!!window.LabNotebook})`);
await evaluate(`document.getElementById('ecReset').click(); 1`);
await sleep(200);
report.checks.afterReset = await evaluate(`({state:(document.getElementById('ecState')||{}).textContent||'',toggle:(document.getElementById('ecToggle')||{}).textContent||''})`);
report.checks.noOverflow1440 = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(500);
await evaluate(`document.getElementById('chem-electrochem').scrollIntoView({block:'start'}); 1`);
await sleep(400);
report.layout.narrow = await evaluate(`(function(){var p=document.getElementById('chem-electrochem'),r=p.getBoundingClientRect();return {innerWidth:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,panelW:Math.round(r.width),canvasW:document.getElementById('ecCanvas').clientWidth,canvasH:document.getElementById('ecCanvas').clientHeight};})()`);
report.checks.noOverflow390 = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
let shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'chem-electrochem-390.png'), Buffer.from(shot.data, 'base64'));
await send('Emulation.clearDeviceMetricsOverride');

const all = report.cells;
report.checks.allCellsBeforeOff = all.every(c => c.before.state.includes('未') && c.before.toggle.includes('闭合') || c.before.toggle.includes('接通'));
report.checks.allCellsOn = all.every(c => (c.on.state.includes('放电中') || c.on.state.includes('电解进行中')) && c.on.electron.length > 2 && c.on.phen.length > 5);
report.checks.allCellsOff = all.every(c => c.off.state.includes('未') && c.off.electron.includes('未形成'));
report.checks.allCanvasDrawn = all.every(c => c.nonTransparentSamples > 0);
report.checks.saveAndReset = report.checks.afterSave.rows >= 1 && report.checks.afterSave.count.includes('条') && report.checks.afterReset.state.includes('未');
report.checks.noPageOverflow = report.checks.noOverflow1440 && report.checks.noOverflow390;
report.errors = events;
report.pass = report.checks.subtabActive && report.checks.panelVisible && report.checks.moduleReady && report.checks.chipCount === 4 && report.checks.allCellsOn && report.checks.allCellsOff && report.checks.allCanvasDrawn && report.checks.saveAndReset && report.checks.noPageOverflow && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'chem-electrochem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, narrow: report.layout.narrow, cells: report.cells.map(c => ({ key: c.key, before: c.before.state, on: c.on.state, off: c.off.state, samples: c.nonTransparentSamples })), errors: { exceptions: events.exceptions.length, console: events.consoleErrors.length, log: events.logErrors.length } }, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
