import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round31-chem'));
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
const PORT = 12145 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem31-' + Date.now());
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
const snap = async () => evaluate(`(function(){
  var s=LabBenchWork.state();
  function d(u){return LabBenchWork.objData(u)||{};}
  var ids=['t1','t2','t3','t4','t5','b_fecl3','b_ki','b_starch','b_feso4','b_kscn','ironWire','copperPieces','zincGranules'], o={}, hid={};
  ids.forEach(function(u){var x=d(u); o[u]={level:x.level,liquidColor:x.liquidColor,metal:x.metal||null,metalCoatedAt:x.metalCoatedAt==null?null:x.metalCoatedAt,metalDissolveAt:x.metalDissolveAt==null?null:x.metalDissolveAt,iodine:!!x.iodine,iodineAt:x.iodineAt==null?null:x.iodineAt,dripAt:x.dripAt==null?null:x.dripAt,swirlAt:x.swirlAt==null?null:x.swirlAt};});
  s.objects.forEach(function(x){hid[x.uid]=!!x.hidden;});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:!!s.result,phen:s.geom.phenomena,objs:o,hidden:hid};
})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var names={}; ['ironWire','copperPieces','zincGranules'].forEach(function(id){var m=LabBenchModels.get(id);names[id]=m?{name:m.name,n:m.build({},1,true).length}:null;});
  var r3=LabBenchModels.get('testTubeRack').build({holes:3},1,true).length, r5=LabBenchModels.get('testTubeRack').build({holes:5},1,true).length;
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,info:LabBenchCatalog.info('chem-iron-conversion'),old:LabBenchCatalog.info('chem-bench-iron'),names:names,rack3:r3,rack5:r5};
})()`);
report.states.boot = boot;
check('页面启动：61 个台面物件模型 + 36 个配方加载，新增铁丝/铜片/锌粒与五孔试管架', boot.ready && boot.models === 61 && boot.recipes === 36 && boot.names.ironWire && boot.names.ironWire.name === '铁丝' && boot.names.copperPieces.name === '铜片' && boot.names.zincGranules.name === '锌粒' && boot.names.ironWire.n > 0 && boot.rack5 > boot.rack3, JSON.stringify({ models: boot.models, recipes: boot.recipes, names: boot.names, rack: [boot.rack3, boot.rack5] }));
check('目录唯一底账：chem-iron-conversion 与 chem-bench-iron 均对接到 HX-LAB-2 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-2' && boot.info.relation === 'exact' && boot.old && boot.old.relation === 'exact', JSON.stringify({ a: boot.info && boot.info.card, b: boot.old && boot.old.relation }));

const op = await openTask('chem-iron-conversion', 'bench');
check('打开铁及其化合物的性质 · 多组转化实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-iron-conversion', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-2 · 完整实现', /HX-LAB-2/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：五孔试管架 + 5 支预置试管 + 4 只试剂细口瓶 + 1 只淀粉滴瓶 + 铁丝/铜片/锌粒', layout.filter(o => o.model === 'testTube').length === 5 && layout.filter(o => o.model === 'reagentBottle').length === 4 && layout.filter(o => o.model === 'dropperBottle').length === 1 && layout.filter(o => o.model === 'ironWire').length === 1 && layout.filter(o => o.model === 'copperPieces').length === 1 && layout.filter(o => o.model === 'zincGranules').length === 1 && layout.some(o => o.model === 'testTubeRack'), JSON.stringify(layout.map(o => o.uid)));
await shot('round31-01-iron-ready');

const r0 = await snap();
check('初态五管颜色：①蓝 CuSO₄、②黄 FeCl₃、③无色水、④浅绿 FeCl₂、⑤紫红 KMnO₄', r0.objs.t1.liquidColor.join() === '74,152,214' && r0.objs.t2.liquidColor.join() === '232,198,86' && r0.objs.t3.liquidColor.join() === '210,232,240' && r0.objs.t4.liquidColor.join() === '168,206,174' && r0.objs.t5.liquidColor.join() === '126,44,146' && r0.phen.length === 0, JSON.stringify({ t1: r0.objs.t1.liquidColor, t2: r0.objs.t2.liquidColor, t3: r0.objs.t3.liquidColor, t4: r0.objs.t4.liquidColor, t5: r0.objs.t5.liquidColor }));

const wrong = await act('b_starch', 'to-t3', 250);
const wrongSnap = await snap();
check('拦截：未先加 KI 就滴淀粉给出“顺序不能反”警告，③号不变蓝', /tone-warn/.test(wrong.cls) && /顺序不能反/.test(wrong.msg) && wrongSnap.objs.t3.liquidColor.join() === '210,232,240' && wrongSnap.steps[4] === false && !wrongSnap.objs.t3.iodine, JSON.stringify(wrong));

const s1 = await act('ironWire', 'to-t1', 1700);
await shot('round31-02-iron-copper-deposit', 150);
const a1 = await snap();
check('①号铁丝放入 CuSO₄：铁丝表面析出红色铜（金属丝变色）、蓝色溶液变浅绿，步骤 1 完成', /tone-ok/.test(s1.cls) && a1.objs.t1.metal === 'fe' && a1.objs.t1.metalCoatedAt != null && a1.objs.t1.liquidColor.join() === '150,198,170' && a1.steps[0] === true && a1.steps[1] === false && /t1:.*红色铜/.test(a1.phen.join(' ')), JSON.stringify({ msg: s1.msg, t1: a1.objs.t1, phen: a1.phen }));

const s2 = await act('copperPieces', 'to-t2', 1500);
await shot('round31-03-copper-dissolve', 150);
const a2 = await snap();
check('②号铜片放入 FeCl₃ 稀溶液：铜片开始溶解、黄色溶液变蓝绿，步骤 2 完成', /tone-ok/.test(s2.cls) && a2.objs.t2.metal === 'cu' && a2.objs.t2.metalDissolveAt != null && a2.objs.t2.liquidColor.join() === '66,152,140' && a2.steps[1] === true && a2.steps[2] === false && /t2:.*蓝绿色/.test(a2.phen.join(' ')), JSON.stringify({ msg: s2.msg, t2: a2.objs.t2, phen: a2.phen }));

await act('b_fecl3', 'to-t3', 700);
const a3 = await snap();
await shot('round31-04-t3-fecl3');
check('③号滴加 FeCl₃ 稀溶液：溶液变浅黄（含 Fe³⁺），步骤 3 完成', a3.objs.t3.liquidColor.join() === '232,198,86' && a3.steps[2] === true && a3.steps[3] === false, JSON.stringify(a3.objs.t3));

await act('b_ki', 'to-t3', 850);
const a4 = await snap();
await shot('round31-05-t3-iodine-brown');
check('③号滴加 KI 溶液：浅黄变棕黄（生成 I₂），步骤 4 完成', a4.objs.t3.liquidColor.join() === '188,146,62' && a4.steps[3] === true && a4.steps[4] === false && /t3:.*棕黄/.test(a4.phen.join(' ')), JSON.stringify({ t3: a4.objs.t3, phen: a4.phen }));

await act('b_starch', 'to-t3', 1300);
await shot('round31-06-t3-deep-blue', 200);
const a5 = await snap();
check('③号滴加淀粉溶液：溶液变深蓝，I₂ 蓝点出现，滴瓶 dripAt 触发，步骤 5 完成', a5.objs.t3.liquidColor.join() === '42,58,160' && a5.objs.t3.iodine && a5.objs.t3.iodineAt != null && a5.objs.b_starch.dripAt != null && a5.steps[4] === true && a5.steps[5] === false && /t3:.*深蓝/.test(a5.phen.join(' ')), JSON.stringify({ t3: a5.objs.t3, b_starch: a5.objs.b_starch, phen: a5.phen }));

const s6 = await act('zincGranules', 'to-t4', 1600);
await shot('round31-07-zinc-fecl2', 150);
const a6 = await snap();
check('④号锌粒放入 FeCl₂ 溶液：锌粒溶解并变暗、浅绿色变浅，步骤 6 完成', /tone-ok/.test(s6.cls) && a6.objs.t4.metal === 'zn' && a6.objs.t4.metalDissolveAt != null && a6.objs.t4.liquidColor.join() === '204,226,214' && a6.steps[5] === true && a6.steps[6] === false && /t4:.*锌粒溶解/.test(a6.phen.join(' ')), JSON.stringify({ msg: s6.msg, t4: a6.objs.t4, phen: a6.phen }));

await act('b_feso4', 'to-t5', 1300);
await shot('round31-08-t5-purple-gone', 150);
const a7 = await snap();
check('⑤号滴加 FeSO₄ 溶液：紫红色褪去，溶液变浅黄（生成 Fe³⁺），步骤 7 完成', a7.objs.t5.liquidColor.join() === '232,220,188' && a7.steps[6] === true && a7.steps[7] === false && /t5:.*紫色褪去/.test(a7.phen.join(' ')), JSON.stringify({ t5: a7.objs.t5, phen: a7.phen }));

await act('b_kscn', 'to-t5', 1100);
await shot('round31-09-t5-blood-red', 150);
const a8 = await snap();
check('⑤号滴加 KSCN 溶液：溶液变血红色，五组转化全部完成，步骤 8 完成', a8.objs.t5.liquidColor.join() === '176,28,22' && a8.steps[7] === true && a8.steps[8] === false && /t5:.*血红色/.test(a8.phen.join(' ')) && /rack:.*五组转化完成/.test(a8.phen.join(' ')), JSON.stringify({ t5: a8.objs.t5, steps: a8.steps, phen: a8.phen }));

const res = await evaluate(`(function(){var r=LabBenchWork.state().result;return r?{ok:r.ok,title:r.title,sum:r.sum,lines:r.lines}:null;})()`);
report.states.result = res;
check('终态结论：含五组离子方程式、血红色检验、氧化性/还原性顺序', res && res.ok && /Fe\+Cu²⁺=Fe²⁺\+Cu/.test(res.sum) && /2Fe³⁺\+Cu=2Fe²⁺\+Cu²⁺/.test(res.sum) && /2Fe³⁺\+2I⁻=2Fe²⁺\+I₂/.test(res.sum) && /Zn\+Fe²⁺=Zn²⁺\+Fe/.test(res.sum) && /5Fe²⁺\+MnO₄⁻\+8H⁺=5Fe³⁺\+Mn²⁺\+4H₂O/.test(res.sum) && /血红色/.test(res.sum) && /Zn＞Fe＞Cu＞Fe²⁺/.test(res.sum) && /MnO₄⁻\(H⁺\)＞Cl₂＞Fe³⁺＞Cu²⁺＞Fe²⁺/.test(res.sum) && res.lines.length === 6, JSON.stringify(res && res.sum));
await shot('round31-10-final');

const initPos = {};
for (const o of layout) if (/^t[1-5]$/.test(o.uid)) initPos[o.uid] = { x: o.x, z: o.z };
await act('rack', 'tidy', 500);
const tidy = await evaluate(`(function(){var s=LabBenchWork.state(),r={};['t1','t2','t3','t4','t5'].forEach(function(u){var o=s.objects.filter(function(x){return x.uid===u;})[0];r[u]=o?{x:o.x,z:o.z}:null;});return r;})()`);
check('五孔试管架动作：五支试管回到各自孔位', ['t1', 't2', 't3', 't4', 't5'].every(u => tidy[u] && Math.abs(tidy[u].x - initPos[u].x) < 1e-6 && Math.abs(tidy[u].z - initPos[u].z) < 1e-6), JSON.stringify({ init: initPos, after: tidy }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, phen: nb.phen };
check('记入实验记录本：目录卡 HX-LAB-2、结论含五组反应与血红色、现象与操作时间线完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-2' && nb.catalog.relation === 'exact' && nb.conclusion && nb.conclusion.lines.join(' ').includes('Fe + Cu²⁺ = Fe²⁺ + Cu') && nb.conclusion.lines.join(' ').includes('血红色') && nb.conclusion.lines.join(' ').includes('MnO₄⁻') && nb.phen && nb.phen.length >= 5, JSON.stringify(report.states.nb));
await shot('round31-11-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round31-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
