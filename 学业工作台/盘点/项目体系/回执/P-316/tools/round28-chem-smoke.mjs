/* round28-chem-smoke.mjs — P-316 第二十八轮真实 Edge 冒烟：简单配合物的形成（Cu²⁺ 与 NH₃ · Fe³⁺ 与 SCN⁻） */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round28-chem'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 12020 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem28-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 180000);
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
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(140); };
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
const act = async (uid, id, wait = 180) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){var r=LabBenchWork.act('${uid}','${id}');return r||null;})()`); await sleep(wait); return r; };
const snap2 = async () => evaluate(`(function(){var s=LabBenchWork.state(),t2=LabBenchWork.objData('t2')||{},t4=LabBenchWork.objData('t4')||{};return {steps:s.steps.map(function(x){return x.done;}),result:!!s.result,phen:s.geom.phenomena,t2:{level:t2.level,liquidColor:t2.liquidColor,precip:t2.precip,precipAt:t2.precipAt,precipDur:t2.precipDur,dissolveAt:t2.dissolveAt,dissolveDur:t2.dissolveDur,swirlAt:t2.swirlAt},t4:{level:t4.level,liquidColor:t4.liquidColor}};})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, info: window.LabBenchCatalog && LabBenchCatalog.info('chem-bench-complex')})`);
report.states.boot = { ready: boot.ready, models: boot.models, recipes: boot.recipes, info: boot.info };
check('页面启动：56 个台面物件模型 + 33 个配方加载', boot.ready && boot.models === 56 && boot.recipes === 33, JSON.stringify({ models: boot.models, recipes: boot.recipes }));
check('目录唯一底账：chem-bench-complex 对接到 HX-LAB-17 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-17' && boot.info.relation === 'exact', JSON.stringify(boot.info && boot.info.card));

const op = await openTask('chem-bench-complex', 'bench');
check('打开简单配合物的形成实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-complex', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-17 · 简单配合物的形成 · 完整实现', /HX-LAB-17/.test(badge) && /简单配合物的形成/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：4 支试管 + 6 只试剂瓶（含浓氨水滴瓶、乙醇瓶）', layout.filter(o => o.model === 'testTube').length === 4 && layout.filter(o => o.model === 'reagentBottle').length === 5 && layout.filter(o => o.model === 'dropperBottle').length === 1, JSON.stringify(layout.map(o => o.uid)));
await shot('round28-01-complex-ready');

await act('b_cuso4', 'to-t1', 260);
await act('b_cuso4', 'to-t2', 320);
const cuso = await evaluate(`(function(){var s=LabBenchWork.state(),t1=LabBenchWork.objData('t1'),t2=LabBenchWork.objData('t2');return {steps:s.steps.map(function(x){return x.done;}),t1:{level:t1.level,color:t1.liquidColor,precip:t1.precip},t2:{level:t2.level,color:t2.liquidColor,precip:t2.precip},phen:s.geom.phenomena};})()`);
report.states.cuso = cuso;
check('CuSO₄ 加入①、②号：蓝色 [58,132,188]、液位 0.38，步骤 1 完成', cuso.t1.color.join() === '58,132,188' && cuso.t2.color.join() === '58,132,188' && cuso.t1.level === 0.38 && cuso.t2.level === 0.38 && cuso.steps[0] === true && !cuso.t1.precip, JSON.stringify(cuso));

await act('b_naoh', 'to-t2', 320);
const pptMid = await evaluate(`(function(){var t2=LabBenchWork.objData('t2');return {precip:t2.precip,precipAt:t2.precipAt,precipDur:t2.precipDur,color:t2.liquidColor,level:t2.level};})()`);
await sleep(1500);
const ppt = await evaluate(`(function(){var s=LabBenchWork.state(),t2=LabBenchWork.objData('t2');return {steps:s.steps.map(function(x){return x.done;}),precip:t2.precip,precipFrom:t2.precipFrom,color:t2.liquidColor,level:t2.level,phen:s.geom.phenomena};})()`);
report.states.ppt = { mid: pptMid, end: ppt };
check('②号滴入 NaOH：蓝色絮状 Cu(OH)₂ 沉淀 [70,146,212] 渐显、液位 0.46，步骤 2 完成', ppt.precip && ppt.precip.join() === '70,146,212' && typeof pptMid.precipAt === 'number' && pptMid.precipDur === 1.8 && ppt.color.join() === '128,182,224' && ppt.level === 0.46 && ppt.steps[1] === true && ppt.phen.some(x => /Cu\(OH\)₂/.test(x)), JSON.stringify(ppt));
await shot('round28-02-cuoh2-precip');

await act('b_nh3', 'to-t2', 240);
const disMid = await snap2();
await shot('round28-03-nh3-dissolving', 600);
await sleep(1500);
const disEnd = await snap2();
report.states.dis = { mid: disMid, end: disEnd };
check('②号滴加浓氨水：Cu(OH)₂ 渐溶、溶液变深蓝色 [20,64,166]、液位 0.52，步骤 3 完成', disMid.t2.liquidColor.join() === '20,64,166' && typeof disMid.t2.dissolveAt === 'number' && disMid.t2.dissolveDur === 1.9 && disMid.t2.precip && disMid.t2.precip.join() === '70,146,212' && disMid.t2.level === 0.52 && disMid.steps[2] === true && disEnd.phen.some(x => /\[Cu\(NH₃\)₄\]²⁺/.test(x)), JSON.stringify(disMid.t2));
await shot('round28-04-deep-blue');

await act('b_fecl3', 'to-t3', 260);
await act('b_fecl3', 'to-t4', 320);
const fe = await evaluate(`(function(){var s=LabBenchWork.state(),t3=LabBenchWork.objData('t3'),t4=LabBenchWork.objData('t4');return {steps:s.steps.map(function(x){return x.done;}),t3:{color:t3.liquidColor,level:t3.level},t4:{color:t4.liquidColor,level:t4.level}};})()`);
report.states.fe = fe;
check('FeCl₃ 加入③、④号：黄色 [232,196,92]、液位 0.38，步骤 4 完成', fe.t3.color.join() === '232,196,92' && fe.t4.color.join() === '232,196,92' && fe.t3.level === 0.38 && fe.t4.level === 0.38 && fe.steps[3] === true, JSON.stringify(fe));
await act('b_kscn', 'to-t4', 300);
await sleep(1700);
const red = await evaluate(`(function(){var s=LabBenchWork.state(),t3=LabBenchWork.objData('t3'),t4=LabBenchWork.objData('t4');var now=Date.now()/1000;var parts=LabBenchModels.get('testTube').build(t4,now,true);return {steps:s.steps.map(function(x){return x.done;}),t3:{color:t3.liquidColor},t4:{color:t4.liquidColor,level:t4.level,precip:t4.precip,liquidAt:t4.liquidAt,liquidDur:t4.liquidDur,liquidColorFrom:t4.liquidColorFrom,levelFrom:t4.levelFrom,levelAt:t4.levelAt,levelDur:t4.levelDur,swirlAt:t4.swirlAt},redParts:parts.filter(function(p){return p.color&&p.color.join()==='176,28,22';}).length,phen:s.geom.phenomena};})()`);
report.states.red = red;
check('④号滴入 KSCN：变血红色 [176,28,22]、不是沉淀，③号对照仍黄色，步骤 5 完成', red.t4.color.join() === '176,28,22' && red.t4.level === 0.46 && !red.t4.precip && red.t3.color.join() === '232,196,92' && red.steps[4] === true && red.phen.some(x => /血红色/.test(x) && /不是沉淀/.test(x)), JSON.stringify(red));
await shot('round28-05-fescn-red');

await act('b_nh3', 'to-t2', 260);
const extra = await snap2();
check('②号继续滴加浓氨水至过量：深蓝色保持，步骤 6 尚未完成（还差乙醇）', extra.t2.liquidColor.join() === '20,64,166' && extra.t2.dissolveAt != null && extra.steps[5] === false && extra.result === false, JSON.stringify(extra.t2));
await act('b_etoh', 'to-t2', 320);
const crystMid = await snap2();
await sleep(2000);
const cryst = await evaluate(`(function(){var s=LabBenchWork.state(),t2=LabBenchWork.objData('t2');return {steps:s.steps.map(function(x){return x.done;}),result:!!s.result,t2:{precip:t2.precip,precipAt:t2.precipAt,precipDur:t2.precipDur,dissolveAt:t2.dissolveAt,liquidColor:t2.liquidColor,level:t2.level},t4:LabBenchWork.objData('t4').liquidColor,phen:s.geom.phenomena};})()`);
report.states.crystal = { mid: crystMid, end: cryst };
check('②号加入乙醇：析出深蓝色晶体 [24,62,174]、液位 0.62、沉淀重新生长 2.2 s，步骤 6 完成', cryst.t2.precip && cryst.t2.precip.join() === '24,62,174' && typeof cryst.t2.precipAt === 'number' && cryst.t2.precipDur === 2.2 && cryst.t2.dissolveAt == null && cryst.t2.level === 0.62 && cryst.steps[5] === true && cryst.steps[6] === false && cryst.phen.some(x => /深蓝色晶体/.test(x) && /\[Cu\(NH₃\)₄\]SO₄·H₂O/.test(x)), JSON.stringify(cryst.t2));
await shot('round28-06-etoh-crystal');

const res = await evaluate(`(function(){var r=LabBenchWork.state().result;return r?{ok:r.ok,title:r.title,sum:r.sum,lines:r.lines}:null;})()`);
report.states.result = res;
check('终态结论：含 [Cu(NH₃)₄]²⁺ 配位数 4、深蓝色晶体与血红色 Fe(SCN)₃', res && res.ok && /\[Cu\(NH₃\)₄\]²⁺/.test(res.sum) && /配位数4/.test(res.sum) && /血红色/.test(res.sum) && res.lines.join('').includes('不是沉淀'), JSON.stringify(res && res.sum));

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, phen: nb.phen, open: nb.open };
check('记入实验记录本：目录卡 HX-LAB-17、结论含铜氨配离子与血红色 Fe(SCN)₃', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-17' && nb.catalog.relation === 'exact' && nb.conclusion && nb.conclusion.lines.join(' ').includes('[Cu(NH₃)₄]²⁺') && nb.conclusion.lines.join(' ').includes('Fe(SCN)₃') && nb.conclusion.lines.join(' ').includes('配位数'), JSON.stringify(report.states.nb));
await shot('round28-07-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round28-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
