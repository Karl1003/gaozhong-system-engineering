import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round30-chem'));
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
const PORT = 12095 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem30-' + Date.now());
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
const act = async (uid, id, wait = 180) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){var s=LabBenchWork.state();function d(u){return LabBenchWork.objData(u)||{};}var t1=d('t1'),t2=d('t2'),t3=d('t3'),sp=d('spatula'),bh=d('b_h2o2'),spat=null;for(var i=0;i<s.objects.length;i++){if(s.objects[i].uid==='spatula')spat=s.objects[i];}return {steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:!!s.result,phen:s.geom.phenomena,t1:{level:t1.level,liquidColor:t1.liquidColor,gas:!!t1.gas},t2:{level:t2.level,liquidColor:t2.liquidColor,gas:!!t2.gas,gasIntensity:t2.gasIntensity,foam:!!t2.foam},t3:{level:t3.level,liquidColor:t3.liquidColor,gas:!!t3.gas,gasIntensity:t3.gasIntensity,foam:!!t3.foam,powder:!!t3.powder,powderAt:t3.powderAt,powderDur:t3.powderDur},spatula:{powder:!!sp.powder,powderAt:sp.powderAt,powderDur:sp.powderDur,x:spat?spat.x:null},bH2O2:{level:bh.level}};})()`);
const partsInfo = async (uid) => evaluate(`(function(){var d=LabBenchWork.objData('${uid}')||{};var parts=LabBenchModels.get(${(uid === 'spatula' ? '"spatula"' : '"testTube"')}).build(d,Date.now()/1000,true);var cnt={};parts.forEach(function(p){var c=(p.color||[]).join(',');cnt[c]=(cnt[c]||0)+1;});return {n:parts.length,bubbles:cnt['249,252,255']||0,foam:cnt['250,251,249']||0,powder:cnt['42,44,50']||0,total:cnt};})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, info: window.LabBenchCatalog && LabBenchCatalog.info('chem-rate-catalyst'), rate: window.LabBenchCatalog && LabBenchCatalog.info('chem-bench-rate')})`);
report.states.boot = { ready: boot.ready, models: boot.models, recipes: boot.recipes, info: boot.info, rate: boot.rate };
check('页面启动：58 个台面物件模型 + 35 个配方加载', boot.ready && boot.models === 58 && boot.recipes === 35, JSON.stringify({ models: boot.models, recipes: boot.recipes }));
check('目录唯一底账：chem-rate-catalyst 与 chem-bench-rate 均对接到 HX-LAB-7 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-7' && boot.info.relation === 'exact' && boot.rate && boot.rate.relation === 'exact', JSON.stringify({ a: boot.info && boot.info.card, b: boot.rate && boot.rate.card }));

const op = await openTask('chem-rate-catalyst', 'bench');
check('打开探究催化剂对过氧化氢分解速率的影响实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-rate-catalyst', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-7 · 完整实现', /HX-LAB-7/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：三孔试管架 + 3 支空试管 + 10% H₂O₂ 瓶 + MnO₂ 广口瓶 + FeCl₃ 滴瓶 + 药匙', layout.filter(o => o.model === 'testTube').length === 3 && layout.filter(o => o.model === 'reagentBottle').length === 2 && layout.filter(o => o.model === 'dropperBottle').length === 1 && layout.some(o => o.model === 'spatula') && layout.some(o => o.model === 'testTubeRack'), JSON.stringify(layout.map(o => o.uid)));
await shot('round30-01-catalyst-ready');

const g1 = await act('b_h2o2', 'to-t1', 260);
const g2 = await act('b_h2o2', 'to-t2', 260);
const g3 = await act('b_h2o2', 'to-t3', 900);
const filled = await snap();
report.states.filled = filled;
check('向①②③号试管各加约 2 mL 10% H₂O₂：液位 0.36、液面相同，试剂瓶液位下降，步骤 1 完成', filled.t1.level === 0.36 && filled.t2.level === 0.36 && filled.t3.level === 0.36 && filled.t1.liquidColor.join() === '208,230,238' && filled.steps[0] === true && filled.steps[1] === false && Math.abs(filled.bH2O2.level - 0.54) < 1e-6, JSON.stringify(filled));
await shot('round30-02-h2o2-filled');

const early = await act('t1', 'observe', 950);
const obs = await snap();
report.states.obs = obs;
check('①号空白对照静置观察：几乎无气泡（gas=false），步骤 2 完成', /tone-ok/.test(early.cls) && obs.steps[1] === true && obs.steps[2] === false && !obs.t1.gas && /几乎无气泡/.test(obs.phen.join(' ')), JSON.stringify({ early, t1: obs.t1, phen: obs.phen }));
await shot('round30-03-blank-control');

const noFe = await act('b_mno2', 'take', 200);
const noFeSnap = await snap();
check('拦截：未完成 FeCl₃ 对照时取 MnO₂ 给出警告且不装药匙', /tone-warn/.test(noFe.cls) && /FeCl₃/.test(noFe.msg) && !noFeSnap.spatula.powder && noFeSnap.steps[3] === false, JSON.stringify(noFe));

await act('b_fecl3', 'to-t2', 450);
await shot('round30-04-fe-bubbles', 350);
await sleep(1150);
const fe = await snap();
const p2 = await partsInfo('t2');
report.states.fe = { snap: fe, parts: p2 };
check('②号滴入 FeCl₃：立即持续冒较多气泡（gasIntensity=1.35，5 个气泡），溶液略带浅黄，步骤 3 完成', fe.steps[2] === true && fe.steps[3] === false && fe.t2.gas && fe.t2.gasIntensity === 1.35 && !fe.t2.foam && fe.t2.liquidColor.join() === '226,220,172' && p2.bubbles === 5 && /t2:.*较多气泡/.test(fe.phen.join(' ')), JSON.stringify({ t2: fe.t2, parts: p2, phen: fe.phen }));

await act('b_mno2', 'take', 450);
const loaded = await snap();
const psp = await partsInfo('spatula');
report.states.loaded = { snap: loaded, parts: psp };
check('药匙从 MnO₂ 广口瓶取少量黑色粉末：药匙 powder=true，药匙模型出现黑色药粉，步骤 4 完成', loaded.steps[3] === true && loaded.steps[4] === false && loaded.spatula.powder && psp.powder >= 4 && /tone-ok/.test((await evaluate(`document.querySelector('#lbwToast').className`))), JSON.stringify({ spatula: loaded.spatula, parts: psp }));
await shot('round30-05-spatula-loaded');

await act('spatula', 'to-t3', 300);
await shot('round30-06-mno2-adding', 120);
const mid = await snap();
const p3m = await partsInfo('t3');
report.states.mnoMid = { snap: mid, parts: p3m };
check('把 MnO₂ 送入③号试管（中段）：黑色粉末颗粒下落翻腾，t3 开始大量冒泡，步骤 5 完成且粉末仍在翻腾中', mid.t3.powder && mid.t3.gas && mid.t3.gasIntensity === 2.35 && mid.t3.foam && !mid.spatula.powder && mid.steps[4] === true && p3m.powder > 6, JSON.stringify({ t3: mid.t3, parts: p3m }));

await sleep(1250);
await shot('round30-07-mno2-vigorous');
await sleep(900);
const fin = await snap();
const p3 = await partsInfo('t3');
const psp2 = await partsInfo('spatula');
report.states.mnoFinal = { snap: fin, parts: p3, spatulaParts: psp2 };
check('③号 MnO₂ 催化终态：大量气泡（12 个，明显多于②号 5 个）+ 白色泡沫层 + 管底黑色 MnO₂ 沉降，药匙已空', fin.steps[4] === true && fin.steps[5] === false && fin.t3.powder && fin.t3.foam && fin.t3.gasIntensity === 2.35 && p3.bubbles === 12 && p3.foam >= 1 && p3.powder >= 5 && !fin.spatula.powder && psp2.powder === 0 && /t3:.*泡沫/.test(fin.phen.join(' ')) && /rack:.*气泡快慢：③＞②＞①/.test(fin.phen.join(' ')), JSON.stringify({ t3: fin.t3, parts: p3, spat: fin.spatula, phen: fin.phen }));

const res = await evaluate(`(function(){var r=LabBenchWork.state().result;return r?{ok:r.ok,title:r.title,sum:r.sum,lines:r.lines}:null;})()`);
report.states.result = res;
check('终态结论：含 ③号＞②号＞①号、Fe³⁺、MnO₂、活化能、质量和化学性质不变', res && res.ok && /③号＞②号＞①号/.test(res.sum) && /Fe³⁺/.test(res.sum) && /MnO₂/.test(res.sum) && /活化能/.test(res.sum) && /质量和化学性质不变/.test(res.sum), JSON.stringify(res && res.sum));

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, phen: nb.phen };
check('记入实验记录本：目录卡 HX-LAB-7、结论含 MnO₂/Fe³⁺ 与活化能、现象与操作时间线完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-7' && nb.catalog.relation === 'exact' && nb.conclusion && nb.conclusion.lines.join(' ').includes('MnO₂') && nb.conclusion.lines.join(' ').includes('活化能') && nb.phen && nb.phen.length >= 3, JSON.stringify(report.states.nb));
await shot('round30-08-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round30-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
