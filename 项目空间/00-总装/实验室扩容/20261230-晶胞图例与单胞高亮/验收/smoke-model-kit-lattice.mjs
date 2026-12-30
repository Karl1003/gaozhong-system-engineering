import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2] || 'E:/高中系统工程/学业工作台/应用/zones/lab');
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3] || path.join(LAB, '..', '..', '..', '..', '项目空间', '00-总装', '实验室扩容', '20261230-晶胞图例与单胞高亮', '验收'));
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
const PORT = 9600 + Math.floor(Math.random() * 300);
const PROFILE = path.join(os.tmpdir(), 'edge-mk-lattice-' + Date.now());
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
  const url = BASE + '/zones/lab/' + encodeURIComponent(page);
  await send('Page.navigate', { url });
  for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
  await sleep(900);
};
const overlayPixels = () => evaluate(`(function(){var c=document.getElementById('mkLatticeOverlay');if(!c)return 0;var x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height).data,n=0;for(var i=3;i<d.length;i+=4*5)if(d[i]>0)n++;return n;})()`);
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

const report = { page: '模型演示.html#kit', checks: {}, states: {}, layout: {}, errors: {} };
await nav('模型演示.html');
await evaluate(`document.getElementById('modelTabKit').click(); 1`);
await sleep(500);
report.checks.moduleReady = await evaluate(`!!window.ModelKitLatticeOverlay && window.ModelKitLatticeOverlay.version === '1.0.0'`);
report.checks.initialLegendHidden = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');return !l || l.hidden;})()`);
await evaluate(`(document.querySelector('#mkTemplates [data-tplfilter="lattice"]')||{click:function(){}}).click(); 1`);
await sleep(300);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="nacl-cell"]')||{click:function(){}}).click(); 1`);
await sleep(600);
report.states.naclSingle = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');return {hidden:l.hidden,text:l.textContent.replace(/\\s+/g,' ').trim().slice(0,260),atoms:(document.getElementById('mkAtoms')||{}).textContent||'',status:(document.getElementById('mkStatus')||{}).textContent||'',canvas:!!document.getElementById('mkLatticeOverlay')};})()`);
const pixSingle = await overlayPixels();
report.states.naclSingle.overlayPixels = pixSingle;
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(650);
report.states.naclSuper = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');return {text:l.textContent.replace(/\\s+/g,' ').trim().slice(0,320),atoms:(document.getElementById('mkAtoms')||{}).textContent||'',bonds:(document.getElementById('mkBonds')||{}).textContent||'',status:(document.getElementById('mkStatus')||{}).textContent||'',btn:(document.getElementById('mkSuper')||{}).textContent||'',boxBtn:(document.getElementById('mkLatticeBoxBtn')||{}).textContent||'',boxPressed:(document.getElementById('mkLatticeBoxBtn')||{}).getAttribute('aria-pressed')};})()`);
report.states.naclSuper.overlayPixels = await overlayPixels();
await evaluate(`document.getElementById('mkLatticeBoxBtn').click(); 1`);
await sleep(300);
report.states.boxOff = await evaluate(`({text:(document.getElementById('mkLatticeBoxBtn')||{}).textContent||'',pressed:(document.getElementById('mkLatticeBoxBtn')||{}).getAttribute('aria-pressed')||''})`);
report.states.boxOff.overlayPixels = await overlayPixels();
await evaluate(`document.getElementById('mkLatticeBoxBtn').click(); 1`);
await sleep(300);
report.states.boxOn = await evaluate(`({text:(document.getElementById('mkLatticeBoxBtn')||{}).textContent||'',pressed:(document.getElementById('mkLatticeBoxBtn')||{}).getAttribute('aria-pressed')||''})`);
report.states.boxOn.overlayPixels = await overlayPixels();
await evaluate(`document.getElementById('mkCanvas').scrollIntoView({block:'center'}); 1`);
await sleep(400);
let shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-lattice-nacl-supercell.png'), Buffer.from(shot.data, 'base64'));
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="cscl-cell"]')||{click:function(){}}).click(); 1`);
await sleep(600);
report.states.csclSingle = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');return {text:l.textContent.replace(/\\s+/g,' ').trim().slice(0,280),atoms:(document.getElementById('mkAtoms')||{}).textContent||'',status:(document.getElementById('mkStatus')||{}).textContent||''};})()`);
report.states.csclSingle.overlayPixels = await overlayPixels();
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(650);
report.states.csclSuper = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');return {text:l.textContent.replace(/\\s+/g,' ').trim().slice(0,320),atoms:(document.getElementById('mkAtoms')||{}).textContent||'',bonds:(document.getElementById('mkBonds')||{}).textContent||'',status:(document.getElementById('mkStatus')||{}).textContent||''};})()`);
report.states.csclSuper.overlayPixels = await overlayPixels();
await evaluate(`document.getElementById('mkCanvas').scrollIntoView({block:'center'}); 1`);
await sleep(400);
shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-lattice-cscl-supercell.png'), Buffer.from(shot.data, 'base64'));
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(450);
report.checks.backToSingle = await evaluate(`(document.getElementById('mkAtoms')||{}).textContent === '9' && !document.getElementById('mkLatticeBoxBtn').textContent.includes('显示单胞框') ? true : document.getElementById('mkAtoms').textContent`);
await evaluate(`(document.querySelector('#mkTemplates [data-tplfilter="molecule"]')||{click:function(){}}).click(); 1`);
await sleep(250);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="h2o"]')||{click:function(){}}).click(); 1`);
await sleep(450);
report.checks.nonLatticeHidesLegend = await evaluate(`document.getElementById('mkLatticeLegend').hidden === true`);
report.states.nonLatticePixels = await overlayPixels();
report.checks.noOverflow1440 = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await evaluate(`document.querySelector('#mkTemplates [data-tplfilter="lattice"]').click(); 1`);
await sleep(250);
await evaluate(`(document.querySelector('#mkTemplates [data-tpl="nacl-cell"]')||{click:function(){}}).click(); 1`);
await sleep(500);
await evaluate(`document.getElementById('mkSuper').click(); 1`);
await sleep(600);
await evaluate(`document.getElementById('mkCanvas').scrollIntoView({block:'start'}); 1`);
await sleep(400);
report.layout.narrow = await evaluate(`(function(){var l=document.getElementById('mkLatticeLegend');var r=l.getBoundingClientRect();return {innerWidth:window.innerWidth,scrollWidth:document.documentElement.scrollWidth,legendW:Math.round(r.width),legendH:Math.round(r.height),legendHidden:l.hidden};})()`);
report.checks.noOverflow390 = await evaluate(`document.documentElement.scrollWidth <= window.innerWidth + 1`);
shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(path.join(OUT, 'model-kit-lattice-390.png'), Buffer.from(shot.data, 'base64'));
await send('Emulation.clearDeviceMetricsOverride');
report.errors = events;
const s = report.states;
report.checks.naclLegendOk = s.naclSingle.hidden === false && s.naclSingle.text.includes('NaCl 晶胞') && s.naclSingle.text.includes('6 : 6') && s.naclSingle.text.includes('4 个 NaCl') && s.naclSuper.text.includes('125 离子') && s.naclSuper.text.includes('300 根');
report.checks.superStatsOk = s.naclSuper.atoms === '125' && s.naclSuper.bonds === '300' && s.csclSuper.atoms === '35' && s.csclSuper.bonds === '64';
report.checks.csclLegendOk = s.csclSingle.text.includes('CsCl 晶胞') && s.csclSingle.text.includes('8 : 8') && s.csclSuper.text.includes('35 离子') && s.csclSuper.text.includes('64 根');
report.checks.overlayDrawn = s.naclSingle.overlayPixels > 0 && s.naclSuper.overlayPixels > 0 && s.csclSingle.overlayPixels > 0 && s.csclSuper.overlayPixels > 0;
report.checks.boxToggleWorks = s.boxOff.pressed === 'false' && s.boxOff.text.includes('显示单胞框') && s.boxOff.overlayPixels === 0 && s.boxOn.pressed === 'true' && s.boxOn.text.includes('隐藏单胞框') && s.boxOn.overlayPixels > 0;
report.checks.nonLatticeClears = report.checks.nonLatticeHidesLegend && s.nonLatticePixels === 0;
report.checks.backToSingle = report.checks.backToSingle === true;
report.checks.narrowLegendOk = report.layout.narrow.legendHidden === false && report.layout.narrow.scrollWidth <= report.layout.narrow.innerWidth + 1;
report.pass = report.checks.moduleReady && report.checks.initialLegendHidden && report.checks.naclLegendOk && report.checks.csclLegendOk && report.checks.superStatsOk && report.checks.overlayDrawn && report.checks.boxToggleWorks && report.checks.nonLatticeClears && report.checks.backToSingle && report.checks.noOverflow390 && report.checks.narrowLegendOk && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'model-kit-lattice-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, states: { naclSingle: { text: s.naclSingle.text, pixels: s.naclSingle.overlayPixels }, naclSuper: { atoms: s.naclSuper.atoms, bonds: s.naclSuper.bonds, pixels: s.naclSuper.overlayPixels }, boxOffPixels: s.boxOff.overlayPixels, boxOnPixels: s.boxOn.overlayPixels, csclSuper: { atoms: s.csclSuper.atoms, bonds: s.csclSuper.bonds, pixels: s.csclSuper.overlayPixels } }, narrow: report.layout.narrow, errors: { exceptions: events.exceptions.length, console: events.consoleErrors.length, log: events.logErrors.length } }, null, 2));
ws.close(); edge.kill(); server.close();
process.exit(report.pass ? 0 : 1);
