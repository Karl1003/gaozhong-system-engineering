/* smoke-terminal-backlink.mjs — 全真实验室电子终端展示 phy-em/phy-transformer 记录并回跳物理演示复验
 * 用法：node smoke-terminal-backlink.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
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
    const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9700 + Math.floor(Math.random() * 300);
const PROFILE = path.join(os.tmpdir(), 'edge-terminal-back-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 20000); pending.set(id, (m) => { clearTimeout(timer); m.error ? reject(new Error(method + ' ' + JSON.stringify(m.error))) : resolve(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const goto = async (file) => { await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(file) }); for (let i = 0; i < 100; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; } await sleep(1000); };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

await goto('全真实验室.html');
await evaluate(`(function(){
  localStorage.clear();
  localStorage.setItem('wb-lab-3d-records-v1', JSON.stringify([
    { time:'2026-12-31T08:40:00.000Z', source:'phy-transformer', subject:'phy', stationId:'elec', experiment:'变压器与输电 · 升压 1:10', summary:'n₁:n₂=1:10；U₂=2200.0 V；I=22.73 A；P损=5.17 kW；U用=1972.7 V；η=89.7%' },
    { time:'2026-12-31T08:35:00.000Z', source:'phy-em', subject:'phy', stationId:'elec', experiment:'电磁感应 · 插入', summary:'N=200 匝；v=0.60 m/s；E峰=1.18 V；感应电流：逆时针（从磁铁侧看）' }
  ]));
  return 1;
})()`);
await goto('全真实验室.html');
report.checks.terminalButton = await evaluate(`!!document.getElementById('flTerminalOpen')`);
await evaluate(`document.getElementById('flTerminalOpen').click(), 1`);
await sleep(500);
await evaluate(`(function(){
  var p=document.querySelector('[data-flterm-subject="phy"]'); if(p) p.click();
  return 1;
})()`);
await sleep(300);
await evaluate(`(function(){
  var s=document.querySelector('[data-flterm-station="elec"]'); if(s) s.click();
  return 1;
})()`);
await sleep(500);
report.checks.terminal = await evaluate(`(function(){
  var panel=document.getElementById('flTerminal');
  var open=panel&&panel.classList.contains('open');
  var rows=Array.from(document.querySelectorAll('#flTerminal .flterm-rec')).map(function(li){
    var a=li.querySelector('.flterm-rec-back');
    return { text:li.textContent.slice(0,180), source:(li.querySelector('.flterm-rec-src')||{}).textContent, backHref:a?a.getAttribute('href'):'', backText:a?a.textContent:'' };
  });
  var backAll=Array.from(document.querySelectorAll('#flTerminal .flterm-rec-back')).map(function(a){ return { href:a.getAttribute('href'), text:a.textContent, source:a.getAttribute('data-flterm-back') }; });
  return { open:open, recCount:rows.length, rows:rows, backAll:backAll, hasStationLabel:document.getElementById('flTerminal').textContent.includes('变压器与输电') && document.getElementById('flTerminal').textContent.includes('电磁感应') };
})()`);
await evaluate(`(function(){ var rec=document.querySelector('#flTerminal .flterm-rec'); if(rec) rec.scrollIntoView({block:'center'}); return 1; })()`);
await sleep(250);
await shot('terminal-phy-elec-records.png');

await evaluate(`(function(){
  var a=document.querySelector('#flTerminal .flterm-rec-back[data-flterm-back="phy-em"]');
  if(a) a.click(); return !!a;
})()`);
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(900);
report.checks.backToEm = await evaluate(`(function(){
  return { url:decodeURIComponent(location.pathname.split('/').pop())+location.hash, emOn:!!document.querySelector('.subtab[data-phy="em"].on'), emShown:getComputedStyle(document.getElementById('phy-em')).display, hasPhyEM:!!window.PhyEM };
})()`);
await shot('terminal-back-phy-em.png');

await goto('全真实验室.html');
await evaluate(`document.getElementById('flTerminalOpen').click(), 1`);
await sleep(500);
await evaluate(`(function(){ var p=document.querySelector('[data-flterm-subject="phy"]'); if(p) p.click(); return 1; })()`);
await sleep(300);
await evaluate(`(function(){ var s=document.querySelector('[data-flterm-station="elec"]'); if(s) s.click(); return 1; })()`);
await sleep(500);
await evaluate(`(function(){ var a=document.querySelector('#flTerminal .flterm-rec-back[data-flterm-back="phy-transformer"]'); if(a) a.click(); return !!a; })()`);
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(900);
report.checks.backToTransformer = await evaluate(`(function(){
  return { url:decodeURIComponent(location.pathname.split('/').pop())+location.hash, tabOn:!!document.querySelector('.subtab[data-phy="transformer"].on'), panelShown:getComputedStyle(document.getElementById('phy-transformer')).display, hasPhyTransformer:!!window.PhyTransformer, caseText:document.getElementById('tfCase').textContent };
})()`);
await shot('terminal-back-phy-transformer.png');

report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
const c = report.checks;
report.pass = c.terminalButton && c.terminal.open && c.terminal.recCount === 2 && c.terminal.hasStationLabel
  && c.terminal.backAll.length === 2
  && c.terminal.backAll.some((x) => x.source === 'phy-transformer' && x.href === '物理演示.html#transformer')
  && c.terminal.backAll.some((x) => x.source === 'phy-em' && x.href === '物理演示.html#em')
  && c.terminal.backAll.some((x) => x.text.includes('回演示复验 · 物理演示 #transformer'))
  && c.backToEm.url === '物理演示.html#em' && c.backToEm.emOn && c.backToEm.emShown !== 'none' && c.backToEm.hasPhyEM
  && c.backToTransformer.url === '物理演示.html#transformer' && c.backToTransformer.tabOn && c.backToTransformer.panelShown !== 'none' && c.backToTransformer.hasPhyTransformer && c.backToTransformer.caseText === '升压 1:10'
  && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(RESULT_DIR, 'terminal-backlink-smoke.json'), JSON.stringify(report, null, 2));
console.log('terminal backlink smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } process.exit(report.pass ? 0 : 1); }, 600);
