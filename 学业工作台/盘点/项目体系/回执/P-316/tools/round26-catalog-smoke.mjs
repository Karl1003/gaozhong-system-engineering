import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round26-catalog'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    const fp = path.join(ROOT, decodeURIComponent(u.pathname.replace(/^\/+/, '')));
    if (!fp.startsWith(path.resolve(ROOT))) { res.writeHead(403); res.end(); return; }
    const body = fs.readFileSync(fp);
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 11900 + Math.floor(Math.random() * 60);
const PROFILE = path.join(os.tmpdir(), 'edge-cat26-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 120000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { cleanup(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = [];
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 80) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(850); }
  return ok;
};
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const stats = await evaluate(`({ready:${ready}, stats: window.LabBenchCatalog && LabBenchCatalog.stats(), card: LabBenchCatalog.info('chem-bench-titration'), ext: LabBenchCatalog.info('chem-instrument-ph'), phy: LabBenchCatalog.label('phy-mech-spring'), bio: LabBenchCatalog.label('bio-micro-plasmolysis')})`);
report.states.stats = stats;
check('页面启动：目录 103 卡 + 通道 2D/2.5D 与 3D 并存', stats.ready && stats.stats.cards === 103 && stats.stats.demoDimension === '2D/2.5D' && stats.stats.bench3dDimension === '3D', JSON.stringify(stats.stats));
check('目录卡映射：19 张已映射、10 个拓展/仪器配方', stats.stats.mappedCards === 19 && stats.stats.extensions === 10, JSON.stringify(stats.stats));
check('滴定映射：chem-bench-titration → HX-LAB-11 · 变式实现', stats.card && stats.card.card && stats.card.card.id === 'HX-LAB-11' && stats.card.relation === 'variant' && /NaOH/.test(stats.card.note), JSON.stringify(stats.card));
check('pH 计为拓展仪器：无目录卡对应', stats.ext && !stats.ext.mapped && stats.ext.extension && stats.ext.extension.kind === 'instrument', JSON.stringify(stats.ext && stats.ext.extension));
check('物理/生物映射标签：WL-04 完整实现、SW-08 完整实现', /WL-04.*完整实现/.test(stats.phy) && /SW-08.*完整实现/.test(stats.bio), stats.phy + ' | ' + stats.bio);

const okTi = await openTask('chem-bench-titration', 'bench');
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('开台面：右侧实验目的下显示目录卡徽标（编号、卡名、变式、差异说明）', okTi && /HX-LAB-11/.test(badge) && /强酸与强碱的中和滴定/.test(badge) && /变式实现/.test(badge) && /酚酞红→无色/.test(badge), badge);
await shot('round26-01-titration-catalog-badge');

const okPh = await openTask('chem-instrument-ph', 'instrument');
const extBadge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat.ext');return e?e.innerText:'';})()`);
report.states.extBadge = extBadge;
check('拓展仪器：右侧显示「拓展实验 · 目录暂无对应卡」', okPh && /拓展实验/.test(extBadge) && /目录暂无对应卡/.test(extBadge), extBadge);

const nb = await evaluate(`(function(){try{LabBenchNotebook.clear();var e=LabBenchNotebook.add({title:'互测',catalog:{id:'HX-LAB-11',title:'强酸与强碱的中和滴定',relation:'variant',relationLabel:'变式实现'},steps:[],phenomena:[],readouts:[],ops:[]});var md=LabBenchNotebook.markdown(),csv=LabBenchNotebook.csv();LabBenchNotebook.remove(e.id);return {md:md.indexOf('实验目录卡：HX-LAB-11')>=0,csv:csv.indexOf('目录卡')>=0&&csv.indexOf('HX-LAB-11')>=0};}catch(err){return {err:String(err)};}})()`);
report.states.notebook = nb;
check('实验记录本：Markdown 与 CSV 导出带目录卡号', nb.md && nb.csv, JSON.stringify(nb));

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round26-catalog-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
