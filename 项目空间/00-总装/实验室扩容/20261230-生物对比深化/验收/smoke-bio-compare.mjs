/* smoke-bio-compare.mjs — 生物演示「单位组装与对比」新增 6 组对比与自测模式真实 Edge 冒烟
 * 用法：node smoke-bio-compare.mjs <zones/lab 目录> <输出目录>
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
const PROFILE = path.join(os.tmpdir(), 'edge-bio-compare-' + Date.now());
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
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1200, deviceScaleFactor: 1, mobile: false });

const report = { page: '生物演示.html#units', checks: {}, compare: {}, quiz: {}, bridge: {}, errors: {} };
await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent('生物演示.html') + '#units' });
for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } }
await sleep(1000);

report.checks.hasBioUnits = await evaluate(`!!(window.BioUnits && document.getElementById('bio-units-host'))`);
report.checks.chipCount = await evaluate(`document.querySelectorAll('#bio-units-host [data-lu-compare]').length`);
report.checks.chipTitles = await evaluate(`Array.from(document.querySelectorAll('#bio-units-host [data-lu-compare]')).map(function(b){return b.textContent.trim();})`);
report.checks.quizButtonExists = await evaluate(`!!document.querySelector('#bio-units-host [data-lu-action="quiz"]')`);

await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-respiration"]')||{click:function(){}}).click(); 1`);
await sleep(500);
report.compare.respiration = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  return { cards: host.querySelectorAll('.lu-bio-card').length,
    firstCard: (host.querySelector('.lu-bio-card')||{}).innerText||'',
    verdict: (host.querySelector('.lu-cmp-verdict')||{}).innerText||'',
    unitChips: host.querySelectorAll('.lu-cmp-units span').length,
    quizOn: host.classList.contains('lu-quiz-on') };
})()`);

await evaluate(`(function(){ var c=document.querySelector('#bio-units-host .lu-bio-card'); if(c) c.scrollIntoView({block:'center'}); })(); 1`);
await sleep(350);
await shotTo('bio-compare-respiration.png');

await evaluate(`(document.querySelector('#bio-units-host [data-lu-action="quiz"]')||{click:function(){}}).click(); 1`);
await sleep(400);
report.quiz.on = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  var side=host.querySelector('.lu-b-side');
  var btn=host.querySelector('[data-lu-action="quiz"]');
  return { hostQuiz: host.classList.contains('lu-quiz-on'), btnText:(btn||{}).textContent||'',
    pressed:(btn||{}).getAttribute ? btn.getAttribute('aria-pressed') : '',
    sideFilter: side ? getComputedStyle(side).filter : '',
    verdictFilter: (function(){var v=host.querySelector('.lu-cmp-verdict'); return v?getComputedStyle(v).filter:'';})() };
})()`);
await shotTo('bio-compare-respiration-quiz.png');
await evaluate(`(document.querySelector('#bio-units-host [data-lu-action="quiz"]')||{click:function(){}}).click(); 1`);
await sleep(350);
report.quiz.off = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host'); var btn=host.querySelector('[data-lu-action="quiz"]');
  return { hostQuiz: host.classList.contains('lu-quiz-on'), btnText:(btn||{}).textContent||'' };
})()`);

await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-transform-phage"]')||{click:function(){}}).click(); 1`);
await sleep(400);
report.compare.transformPhage = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  return { cards: host.querySelectorAll('.lu-bio-card').length, text: host.querySelector('.lu-bio-cards').innerText, verdict:(host.querySelector('.lu-cmp-verdict')||{}).innerText||'' };
})()`);
await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-mitosis-meiosis"]')||{click:function(){}}).click(); 1`);
await sleep(400);
report.compare.mitosisMeiosis = await evaluate(`(function(){
  var host=document.getElementById('bio-units-host');
  return { cards: host.querySelectorAll('.lu-bio-card').length, text: host.querySelector('.lu-bio-cards').innerText };
})()`);

await evaluate(`(document.querySelector('#bio-units-host [data-lu-compare="bio-cmp-respiration"]')||{click:function(){}}).click(); 1`);
await sleep(350);
await evaluate(`(document.querySelector('#bio-units-host [data-lu-action="auto"]')||{click:function(){}}).click(); 1`);
await sleep(450);
report.bridge.autoVerdict = await evaluate(`(document.querySelector('#bio-units-host [data-lu-verdict]')||{}).textContent||''`);
await evaluate(`(document.querySelector('#bio-units-host [data-lu-action="record3d"]')||{click:function(){}}).click(); 1`);
await sleep(500);
report.bridge.message = await evaluate(`(document.querySelector('#bio-units-host [data-lu-bridge-msg]')||{}).textContent||''`);
report.bridge.recordCount = await evaluate(`(function(){ try { return JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]').length; } catch(e){ return -1; } })()`);
report.bridge.recordLast = await evaluate(`(function(){ try { var a=JSON.parse(localStorage.getItem('wb-lab-3d-records-v1')||'[]'); return a[0] ? {source:a[0].source, subject:a[0].subject, station:a[0].station, title:a[0].title} : null; } catch(e){ return null; } })()`);

report.checks.noHorizontalOverflow = await evaluate(`(function(){ var h=document.getElementById('bio-units-host'); return h.scrollWidth <= h.clientWidth + 1; })()`);
report.errors = events;
report.pass = report.checks.hasBioUnits && report.checks.chipCount === 11 && report.compare.respiration.cards === 6
  && report.compare.respiration.verdict.includes('有氧彻底') && report.quiz.on.hostQuiz === true && report.quiz.on.sideFilter.includes('blur')
  && report.quiz.off.hostQuiz === false && report.compare.transformPhage.text.includes('³⁵S') && report.compare.transformPhage.text.includes('³²P')
  && report.compare.mitosisMeiosis.text.includes('减Ⅱ后期') === true
  && report.compare.mitosisMeiosis.text.includes('联会') && report.bridge.message.length > 0 && report.bridge.recordCount >= 1
  && report.checks.noHorizontalOverflow && events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'bio-compare-smoke.json'), JSON.stringify(report, null, 2));
console.log('bio compare smoke:', report.pass ? 'PASS' : 'FAIL');
console.log(JSON.stringify({ checks: report.checks, quiz: report.quiz, bridge: report.bridge, errors: report.errors }, null, 2));
ws.close(); edge.kill(); server.close();
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ } process.exit(report.pass ? 0 : 1); }, 600);
