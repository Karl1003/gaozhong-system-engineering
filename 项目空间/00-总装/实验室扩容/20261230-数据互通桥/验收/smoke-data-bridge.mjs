/* smoke-data-bridge.mjs — 切片 ↔ 全真实验室数据互通桥真实 Edge 冒烟
 * 用法：node smoke-data-bridge.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' }); res.end(fs.readFileSync(fp)); } catch { res.writeHead(404); res.end('not found'); } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9600 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-ldb-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const timer = setTimeout(() => { pending.delete(id); rej(new Error('CDP timeout: ' + method)); }, 20000); pending.set(id, (m) => { clearTimeout(timer); m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const goto = async (page) => { console.error('[goto]', page); await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(page) }); for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; } await sleep(800); console.error('[loaded]', page); };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

/* 1. 物理演示：播种两条真实形状切片会话，页面状态条应自动统计 */
await goto('物理演示.html');
await evaluate(`(function(){
  localStorage.clear();
  function mk(obs, code, pass){ return JSON.stringify({ schema:'lab/saved-session/v2', savedAt:'2026-12-30T10:00:00.000Z', session:{ schema:'lab/session/v2', id:'seed-'+code, definitionId:'seed', state:{}, events:[], observations:new Array(obs).fill({metricId:'seed.metric',value:1}), closure:{ verdict:{ code:code, pass:pass } }, evidence:{ masteryEligible:false, grade:'B' } } }); }
  localStorage.setItem('wb-lab-slice-chem-titration-v1', mk(2,'titration-ok',true));
  localStorage.setItem('wb-lab-slice-bio-plasmolysis-v1', mk(2,'plasmolysis-ok',true));
  return 1;
})()`);
await goto('物理演示.html');
report.checks.phyBridgeLoaded = await evaluate(`!!window.LabDataBridge && !!document.querySelector('[data-ldb="phy-bar"]')`);
report.checks.phyBarText = await evaluate(`document.querySelector('[data-ldb="phy-text"]').textContent`);
report.checks.phyBarStats = await evaluate(`(function(){ var s=LabDataBridge.snapshot(); return { total:s.total, done:s.done, passed:s.passed, obs:s.observations, recs:s.records3D, sliceRows:document.querySelectorAll('[data-ldb="phy-slices"] [data-ldb-slice]').length, hrefOk:!!document.querySelector('[data-ldb-slice="wl-pendulum-g"] a[href="物理演示.html#wl-b5"]') }; })()`);
await shot('data-bridge-phy.png');

/* 2. 全真实验室：状态条出现、按工位汇总正确；真实 3D 内核记录写入并回显 */
await goto('全真实验室.html');
report.checks.fulllabBridgeLoaded = await evaluate(`!!window.LabDataBridge && !!document.querySelector('[data-ldb="fulllab-bar"]')`);
report.checks.fulllabStations = await evaluate(`(function(){ var o={}; document.querySelectorAll('[data-ldb-station]').forEach(function(li){ o[li.getAttribute('data-ldb-station')] = li.textContent; }); return o; })()`);
report.checks.fullLabDetails = await evaluate(`(function(){ return { sliceRows:document.querySelectorAll('[data-ldb="fulllab-slices"] [data-ldb-slice]').length, open3dBench:!!document.querySelector('[data-ldb-open3d="bench"]') }; })()`);

/* 2a. 从全真页工位行「进 3D 工位」→ 3D 内核直接打开化学台，面板内出现切片互鉴块（含直链） */
await evaluate(`document.querySelector('[data-ldb-open3d="bench"]').click(); 1`);
await sleep(1200);
report.checks.open3dBench = await evaluate(`(function(){ try { var st=FullLabFP3D.state(); var box=document.querySelector('#f3dOverlay #f3dStationBridge'); var txt=box?box.textContent:''; var a=box?box.querySelector('a[href="化学演示.html"]'):null; return { open:st.open, subject:st.subject, stationOpen:st.stationOpen, scopedBox:!!box, text:txt.slice(0,220), hasTitration:txt.includes('titration-ok'), hasCount:txt.includes('已做 1/1'), hasLink:!!a, panelInOverlay:!!document.querySelector('#f3dOverlay #fpPanelBody #f3dStationBridge') }; } catch(e){ return { error:e.message }; } })()`);
await shot('data-bridge-open3d-bench.png');
await evaluate(`(function(){ try { FullLabFP3D.close(); } catch(e){} return 1; })()`);
await sleep(300);

/* 2b. 真实 3D 内核记录写入并回显；打开力学台看互鉴块实时更新与截屏 */
await evaluate(`document.querySelector('#fl3dOpen').click(); 1`);
await sleep(1500);
report.checks.recordVia3dCore = await evaluate(`(function(){ try { FullLabFP3D.switch('phy'); FullLabFP3D.api().record({ id:'mech' }, '3D 力学台 · 斜面小车实验', 'a=0.513 m/s² · v=0.72 m/s'); var r=LabDataBridge.records3D(); return { count:r.length, station:r[0]&&r[0].stationId, exp:r[0]&&r[0].experiment, openStation:FullLabFP3D.openStation('mech') }; } catch(e){ return { error:e.message }; } })()`);
await sleep(400);
report.checks.mechStationPanel = await evaluate(`(function(){ var box=document.querySelector('#f3dOverlay #f3dStationBridge'); var txt=box?box.textContent:''; return { text:txt.slice(0,280), hasCount:txt.includes('本工位 3D 记录 1 条'), hasRecord:txt.includes('3D 力学台'), hasCompare:txt.includes('互鉴对照'), hasLink:!!(box&&box.querySelector('a.js-link, a[href="物理演示.html#wl-kinematics"]')), hrefs:box?Array.from(box.querySelectorAll('a')).map(function(a){return a.getAttribute('href');}).slice(0,8):[] }; })()`);
await shot('data-bridge-station-panel.png');
report.checks.fulllabBarAfterRecord = await evaluate(`(document.querySelector('[data-ldb="fulllab-text"]').textContent)`);
report.checks.fulllabStationsAfterRecord = await evaluate(`(function(){ var o={}; document.querySelectorAll('[data-ldb-station]').forEach(function(li){ o[li.getAttribute('data-ldb-station')] = li.textContent; }); return o; })()`);
await evaluate(`(function(){ try { FullLabFP3D.close(); } catch(e){} return 1; })()`);
await sleep(300);
await shot('data-bridge-fulllab.png');

/* 3. 回物理演示：记录条数同步为 1 且最近记录可见（双向互鉴） */
await goto('物理演示.html');
report.checks.phyBarAfter3d = await evaluate(`document.querySelector('[data-ldb="phy-text"]').textContent`);
report.checks.phyDetailsAfter3d = await evaluate(`(function(){ return { recRows:document.querySelectorAll('[data-ldb="phy-records"] li').length, text:document.querySelector('[data-ldb="phy-records"]').textContent.slice(0,160) }; })()`);
report.checks.crossSnapshot = await evaluate(`(function(){ var s=LabDataBridge.snapshot(); return { done:s.done, passed:s.passed, obs:s.observations, recs:s.records3D, latest:s.latestRecord3D&&s.latestRecord3D.experiment, benchDone:s.byStation.bench.done, microDone:s.byStation.micro.done }; })()`);
report.pass = report.checks.phyBridgeLoaded && report.checks.fulllabBridgeLoaded && report.checks.phyBarStats.done === 2 && report.checks.phyBarStats.passed === 2 && report.checks.phyBarStats.sliceRows === 25 && report.checks.phyBarStats.hrefOk && report.checks.fullLabDetails.sliceRows === 25 && report.checks.fullLabDetails.open3dBench && report.checks.open3dBench.open === true && report.checks.open3dBench.subject === 'chem' && report.checks.open3dBench.stationOpen === 'bench' && report.checks.open3dBench.scopedBox && report.checks.open3dBench.panelInOverlay && report.checks.open3dBench.hasTitration && report.checks.open3dBench.hasCount && report.checks.open3dBench.hasLink && report.checks.recordVia3dCore.count === 1 && report.checks.recordVia3dCore.openStation === true && report.checks.mechStationPanel.hasCount && report.checks.mechStationPanel.hasRecord && report.checks.mechStationPanel.hasLink && report.checks.crossSnapshot.recs === 1 && /3D 力学台/.test(report.checks.phyBarAfter3d) && /3D 力学台/.test(report.checks.phyDetailsAfter3d.text) && report.checks.phyBarText.includes('全真 3D 实验记录 0 条') && /全真 3D 实验记录 1 条/.test(report.checks.fulllabBarAfterRecord) && /3D 实验记录 1 条/.test(report.checks.fulllabStationsAfterRecord.mech || '');
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.pass = report.pass && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-data-bridge.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);