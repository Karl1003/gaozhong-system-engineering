import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round32-sugar'));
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
const PORT = 12190 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem32-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 240000);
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
  var ids=['t1','t2','t3','t4','t5','dish','bath','b_iodine','b_agnh3','b_h2so4','b_naoh','b_cuoh2'], o={}, hid={};
  ids.forEach(function(u){var x=d(u); o[u]={level:x.level,liquidColor:x.liquidColor,turbid:!!x.turbid,turbidAt:x.turbidAt==null?null:x.turbidAt,precip:x.precip||null,precipKind:x.precipKind||null,precipAt:x.precipAt==null?null:x.precipAt,iodine:!!x.iodine,iodineAt:x.iodineAt==null?null:x.iodineAt,silver:!!x.silver,silverAt:x.silverAt==null?null:x.silverAt,hydrolyzed:!!x.hydrolyzed,swirlAt:x.swirlAt==null?null:x.swirlAt,dripAt:x.dripAt==null?null:x.dripAt,running:x.running,temp:x.temp,tubeCount:x.tubeCount,noTubes:x.noTubes,tubeSlots:x.tubeSlots||[]};});
  var vis={}; s.objects.forEach(function(x){vis[x.uid]=true;});
  ids.forEach(function(u){hid[u]=!vis[u];});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,hidden:hid};
})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var tt=LabBenchModels.get('testTube'), ds=LabBenchModels.get('sampleDish'), wb=LabBenchModels.get('waterBath');
  var silver=tt.build({level:0.36,liquidColor:[232,238,242],silver:true,silverAt:0.2,silverDur:2.8},30,true), brick=tt.build({level:0.46,liquidColor:[232,240,242],precip:[190,74,42],precipKind:'brick',precipAt:0.2,precipDur:2.3},30,true);
  var dish=ds.build({liquid:true,liquidColor:[22,40,114],iodine:true,iodineAt:0.2,iodineDur:1.6},30,true);
  var w3=wb.build({running:true,temp:80,tubeCount:3,tubeSlots:[{uid:'t1',color:[92,164,222],turbid:true,turbidColor:[92,164,222],precip:[190,74,42],precipAt:0.2,precipDur:2.3},{uid:'t3',color:[92,164,222],turbid:true,turbidColor:[92,164,222],precip:[190,74,42],precipAt:0.2,precipDur:2.3},{uid:'t4',color:[92,164,222],turbid:true,turbidColor:[92,164,222]}]},30,true);
  var w2=wb.build({running:true,temp:65,tubeCount:2,tubeSlots:[{uid:'t2',color:[232,238,242],silver:true,silverAt:0.2,silverDur:2.8},{uid:'t5',color:[232,238,242],silver:true,silverAt:0.2,silverDur:2.8}]},30,true);
  function has(arr,cols){return arr.filter(function(x){return Array.isArray(x.color)&&cols.indexOf(x.color.join())>=0;}).length;}
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,info:LabBenchCatalog.info('chem-sugar'),silver:silver.length,brick:has(brick,['204,88,48','182,66,36','214,104,58']),dish:has(dish,['18,34,106','26,46,126']),w3red:has(w3,['190,74,42']),w3blue:has(w3,['92,164,222']),w2silver:w2.length};
})()`);
report.states.boot = boot;
check('页面启动：61 个台面物件模型 + 37 个配方加载，银镜/砖红沉淀/碘蓝斑点/三管水浴槽位模型可用', boot.ready && boot.models === 61 && boot.recipes === 37 && boot.silver > 0 && boot.brick === 11 && boot.dish === 7 && boot.w3red >= 2 && boot.w3blue >= 1 && boot.w2silver > 0, JSON.stringify({ models: boot.models, recipes: boot.recipes, silver: boot.silver, brick: boot.brick, dish: boot.dish, w3red: boot.w3red, w3blue: boot.w3blue, w2silver: boot.w2silver }));
check('目录唯一底账：chem-sugar 对接到 HX-LAB-20 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-20' && boot.info.relation === 'exact', JSON.stringify({ card: boot.info && boot.info.card, relation: boot.info && boot.info.relation }));

const op = await openTask('chem-sugar', 'bench');
check('打开糖类的性质实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-sugar', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-20 · 完整实现', /HX-LAB-20/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：五孔架五管 + 表面皿 + 80℃ 水浴锅 + 碘水/银氨滴瓶 + 稀硫酸/NaOH/Cu(OH)₂ 试剂瓶', layout.filter(o => o.model === 'testTube').length === 5 && layout.filter(o => o.model === 'sampleDish').length === 1 && layout.filter(o => o.model === 'waterBath').length === 1 && layout.filter(o => o.model === 'dropperBottle').length === 2 && layout.filter(o => o.model === 'reagentBottle').length === 3 && layout.some(o => o.model === 'testTubeRack'), JSON.stringify(layout.map(o => o.uid)));
await shot('round32-01-sugar-ready');

const r0 = await snap();
check('初态：①②③④⑤号分别装淀粉/葡萄糖/葡萄糖/蔗糖/蔗糖溶液，水浴 80℃ 空锅，全部步骤未完成', r0.objs.bath.running && Number(r0.objs.bath.temp) === 80 && r0.objs.bath.tubeCount === 0 && r0.objs.bath.noTubes && r0.objs.dish.liquidColor.join() === '214,232,238' && r0.objs.t2.liquidColor.join() === '222,236,240' && r0.objs.t4.liquidColor.join() === '226,236,240' && r0.phen.length === 0 && r0.steps.every(x => !x), JSON.stringify({ bath: r0.objs.bath, t1: r0.objs.t1.liquidColor, t2: r0.objs.t2.liquidColor, t4: r0.objs.t4.liquidColor, steps: r0.steps }));

const w1 = await act('b_iodine', 'to-t1', 220);
const w1s = await snap();
check('拦截：未水解先向①号滴碘水给出警告，①号状态不变', /tone-warn/.test(w1.cls) && /先.*水解|水解.*再/.test(w1.msg) && !w1s.objs.t1.iodine && w1s.objs.t1.liquidColor.join() === '214,232,238', JSON.stringify(w1));
const w2 = await act('b_agnh3', 'to-t5', 220);
const w2s = await snap();
check('拦截：⑤号未完成水解/未中和就滴银氨溶液给出警告，不产生银镜', /tone-warn/.test(w2.cls) && /水解|中和/.test(w2.msg) && !w2s.objs.t5.silver && w2s.objs.t5.liquidColor.join() === '226,236,240', JSON.stringify(w2));

const s1 = await act('b_iodine', 'to-dish', 2200);
await shot('round32-02-dish-iodine-blue');
const a1 = await snap();
check('表面皿：淀粉溶液滴碘水变深蓝色，碘蓝斑点出现，步骤 1 完成', /tone-ok/.test(s1.cls) && a1.objs.dish.liquidColor.join() === '22,40,114' && a1.objs.dish.iodine && a1.objs.dish.iodineAt != null && a1.objs.b_iodine.dripAt != null && a1.steps[0] === true && a1.steps[1] === false && /dish:.*深蓝/.test(a1.phen.join(' ')), JSON.stringify({ msg: s1.msg, dish: a1.objs.dish, phen: a1.phen }));

await act('b_h2so4', 'to-t1', 1500);
const s2 = await act('b_h2so4', 'to-t5', 1500);
const a2 = await snap();
check('①⑤号各加稀硫酸：两管溶液变为酸性待水解状态，步骤 2 完成', /tone-ok/.test(s2.cls) && a2.objs.t1.liquidColor.join() === '242,236,214' && a2.objs.t5.liquidColor.join() === '242,236,214' && a2.steps[1] === true && a2.steps[2] === false, JSON.stringify({ t1: a2.objs.t1.liquidColor, t5: a2.objs.t5.liquidColor, steps: a2.steps }));

await act('t1', 'to-bath', 500);
await act('t5', 'to-bath', 500);
const a3 = await snap();
await shot('round32-03-hydrolysis-bath');
check('①⑤号拖入 80℃ 水浴：两管隐藏、水浴槽位 2 支显示各自颜色', a3.hidden.t1 && a3.hidden.t5 && a3.objs.bath.tubeCount === 2 && a3.objs.bath.noTubes === false && a3.objs.bath.tubeSlots.length === 2 && a3.objs.bath.tubeSlots[0].uid === 't1' && a3.objs.bath.tubeSlots[1].uid === 't5' && a3.objs.bath.tubeSlots[0].color.join() === '242,236,214', JSON.stringify({ hidden: a3.hidden, bath: a3.objs.bath }));

const s3 = await act('bath', 'hydrolyze', 900);
await shot('round32-04-hydrolysis-done', 300);
const a4 = await snap();
check('80℃ 水浴加热 5 min：①⑤号水解完成，槽位颜色变为水解液色，步骤 3 完成', /tone-ok/.test(s3.cls) && a4.objs.bath.tubeSlots.length === 2 && a4.objs.bath.tubeSlots.every(s => s.color.join() === '242,235,206') && a4.steps[2] === true && a4.steps[3] === false && /bath:.*水解/.test(a4.phen.join(' ')), JSON.stringify({ msg: s3.msg, slots: a4.objs.bath.tubeSlots, steps: a4.steps, phen: a4.phen }));

const s4 = await act('bath', 'takeOut', 1300);
const a5 = await snap();
check('取出①⑤号冷却：两管回到试管架、可见，cooled 状态生效，步骤 4 待做', /tone-ok/.test(s4.cls) && !a5.hidden.t1 && !a5.hidden.t5 && a5.objs.bath.tubeCount === 0 && a5.objs.bath.noTubes === true && a5.steps[2] === true && a5.steps[3] === false && a5.objs.t1.liquidColor.join() === '242,235,206', JSON.stringify({ hidden: a5.hidden, bath: a5.objs.bath, t1: a5.objs.t1.liquidColor }));

await act('b_iodine', 'to-t1', 1900);
await shot('round32-05-t1-iodine-no-blue');
const a6 = await snap();
check('①号冷却后滴碘水：不显蓝色（浅黄碘色），t1Iodine 触发，证明淀粉完全水解，步骤 4 完成', a6.objs.t1.liquidColor.join() === '240,232,198' && !a6.objs.t1.iodine && a6.steps[3] === true && a6.steps[4] === false && /t1:.*不变蓝|t1:.*完全水解/.test(a6.phen.join(' ')), JSON.stringify({ t1: a6.objs.t1, steps: a6.steps, phen: a6.phen }));

await act('b_naoh', 'to-t1', 1700);
const s5 = await snap();
check('①号加 NaOH 中和至碱性：液体转为近无色，t1Neutral 生效', s5.objs.t1.liquidColor.join() === '232,240,238' && s5.steps[4] === false, JSON.stringify(s5.objs.t1.liquidColor));
await act('b_cuoh2', 'to-t1', 1700);
const a7 = await snap();
check('①号加新制 Cu(OH)₂：形成蓝色悬浊液（turbid + CU_BLUE），步骤 5 完成', a7.objs.t1.liquidColor.join() === '92,164,222' && a7.objs.t1.turbid && a7.objs.t1.turbidAt != null && a7.objs.t1.level === 0.46 && a7.steps[4] === true && a7.steps[5] === false, JSON.stringify({ t1: a7.objs.t1, steps: a7.steps }));

await act('b_cuoh2', 'to-t3', 1500);
const s6 = await act('b_cuoh2', 'to-t4', 1500);
await shot('round32-06-cuoh2-three-tubes');
const a8 = await snap();
check('③葡萄糖、④蔗糖各加新制 Cu(OH)₂：两管均为蓝色悬浊液，步骤 6 完成', /tone-ok/.test(s6.cls) && a8.objs.t3.liquidColor.join() === '92,164,222' && a8.objs.t3.turbid && a8.objs.t4.liquidColor.join() === '92,164,222' && a8.objs.t4.turbid && a8.steps[5] === true && a8.steps[6] === false, JSON.stringify({ t3: a8.objs.t3, t4: a8.objs.t4, steps: a8.steps }));

await act('t1', 'to-bath', 400); await act('t3', 'to-bath', 400); await act('t4', 'to-bath', 400);
const s7 = await snap();
check('①③④号三支同时放入 80℃ 水浴：水浴槽位 3 支分别显示各自状态', s7.hidden.t1 && s7.hidden.t3 && s7.hidden.t4 && s7.objs.bath.tubeCount === 3 && s7.objs.bath.tubeSlots.length === 3 && s7.objs.bath.tubeSlots.every(x => x.uid && x.color.join() === '92,164,222'), JSON.stringify({ hidden: s7.hidden, slots: s7.objs.bath.tubeSlots }));
await shot('round32-07-brick-bath-three');

const s8 = await act('bath', 'brickHeat', 900);
await shot('round32-08-brick-mid', 200);
await sleep(1900);
await shot('round32-09-brick-done');
const a9 = await snap();
check('80℃ 水浴加热：①③槽位出现砖红色 Cu₂O 沉淀，④号槽位仍为蓝色悬浊液（无沉淀），步骤 7 完成', /tone-ok/.test(s8.cls) && a9.objs.bath.tubeSlots.length === 3 && !!a9.objs.bath.tubeSlots[0].precip && a9.objs.bath.tubeSlots[0].precip.join() === '190,74,42' && !!a9.objs.bath.tubeSlots[1].precip && !a9.objs.bath.tubeSlots[2].precip && a9.steps[6] === true && a9.steps[7] === false && /bath:.*砖红色/.test(a9.phen.join(' ')), JSON.stringify({ slots: a9.objs.bath.tubeSlots, steps: a9.steps, phen: a9.phen }));

const s9 = await act('bath', 'takeOut', 2200);
await shot('round32-10-brick-tubes');
const a10 = await snap();
check('取出①③④号：①③管底砖红色沉淀、④号蓝色无沉淀（蔗糖非还原糖），步骤 8 完成', /tone-ok/.test(s9.cls) && !a10.hidden.t1 && !a10.hidden.t3 && !a10.hidden.t4 && a10.objs.bath.tubeCount === 0 && a10.objs.t1.precipKind === 'brick' && a10.objs.t1.liquidColor.join() === '232,240,242' && a10.objs.t3.precipKind === 'brick' && !a10.objs.t4.precip && a10.objs.t4.liquidColor.join() === '92,164,222' && a10.steps[7] === true && a10.steps[8] === false && /t1:.*砖红色/.test(a10.phen.join(' ')) && /t3:.*砖红色/.test(a10.phen.join(' ')) && /t4:.*非还原糖/.test(a10.phen.join(' ')), JSON.stringify({ hidden: { t1: a10.hidden.t1, t3: a10.hidden.t3, t4: a10.hidden.t4 }, t1: a10.objs.t1, t3: a10.objs.t3, t4: a10.objs.t4, steps: a10.steps, phen: a10.phen }));

const w3 = await act('b_agnh3', 'to-t5', 220);
const w3s = await snap();
check('拦截：⑤号水解液未加 NaOH 中和就滴银氨溶液给出警告，不生成银镜', /tone-warn/.test(w3.cls) && /中和/.test(w3.msg) && !w3s.objs.t5.silver && w3s.objs.t5.liquidColor.join() === '242,235,206', JSON.stringify(w3));

await act('b_agnh3', 'to-t2', 1400);
await act('b_naoh', 'to-t5', 1500);
const s10 = await act('b_agnh3', 'to-t5', 1400);
const a11 = await snap();
check('银镜准备：②号葡萄糖加银氨溶液；⑤号先 NaOH 中和再加银氨溶液，三管待水浴、暂未析银，步骤 9 完成', /tone-ok/.test(s10.cls) && a11.objs.t2.liquidColor.join() === '232,238,242' && !a11.objs.t2.silver && a11.objs.t5.liquidColor.join() === '232,238,242' && !a11.objs.t5.silver && a11.steps[8] === true && a11.steps[9] === false, JSON.stringify({ t2: a11.objs.t2, t5: a11.objs.t5, steps: a11.steps }));

const s11 = await act('bath', 'temp65', 600);
const a12 = await snap();
check('水浴锅调温：80℃ → 65℃（清空水浴后），屏幕设定 65℃', /tone-ok/.test(s11.cls) && Number(a12.objs.bath.temp) === 65 && a12.objs.bath.tubeCount === 0, JSON.stringify({ temp: a12.objs.bath.temp, msg: s11.msg }));
await act('t2', 'to-bath', 500);
await act('t5', 'to-bath', 500);
const a13 = await snap();
await shot('round32-11-silver-bath-ready');
check('②⑤号放入 65℃ 水浴：水浴槽位 2 支，步骤 10 完成', a13.hidden.t2 && a13.hidden.t5 && a13.objs.bath.tubeCount === 2 && a13.objs.bath.tubeSlots.length === 2 && a13.objs.bath.tubeSlots[0].uid === 't2' && a13.objs.bath.tubeSlots[1].uid === 't5' && a13.steps[9] === true && a13.steps[10] === false, JSON.stringify({ hidden: { t2: a13.hidden.t2, t5: a13.hidden.t5 }, slots: a13.objs.bath.tubeSlots, steps: a13.steps }));

const s12 = await act('bath', 'silverHeat', 1000);
await shot('round32-12-silver-mid', 300);
await sleep(2200);
await shot('round32-13-silver-done');
const a14 = await snap();
check('65℃ 水浴银镜反应：②⑤槽位出现银镜（silver=true / silverAt 触发），步骤 11 待取出', /tone-ok/.test(s12.cls) && a14.objs.bath.tubeSlots.length === 2 && a14.objs.bath.tubeSlots[0].silver && a14.objs.bath.tubeSlots[1].silver && a14.objs.bath.tubeSlots[0].silverAt != null && a14.steps[10] === false && /bath:.*银镜/.test(a14.phen.join(' ')), JSON.stringify({ slots: a14.objs.bath.tubeSlots, steps: a14.steps, phen: a14.phen }));

const s13 = await act('bath', 'takeOut', 3300);
await shot('round32-14-silver-tubes');
const a15 = await snap();
check('取出②⑤号：两管内壁银镜可见，葡萄糖和水解后的蔗糖均为还原糖，步骤 11 完成', /tone-ok/.test(s13.cls) && !a15.hidden.t2 && !a15.hidden.t5 && a15.objs.bath.tubeCount === 0 && a15.objs.t2.silver && a15.objs.t2.silverAt != null && a15.objs.t5.silver && a15.objs.t5.silverAt != null && a15.steps[10] === true && a15.steps[11] === false && /t2:.*银镜/.test(a15.phen.join(' ')) && /t5:.*银镜/.test(a15.phen.join(' ')) && /rack:.*糖类性质检验完成/.test(a15.phen.join(' ')), JSON.stringify({ hidden: { t2: a15.hidden.t2, t5: a15.hidden.t5 }, t2: a15.objs.t2, t5: a15.objs.t5, steps: a15.steps, phen: a15.phen }));

const res = a15.result;
report.states.result = res;
check('终态结论：涵盖碘变蓝、完全水解、NaOH 中和、砖红色 Cu₂O、银镜、非还原糖与蔗糖水解生成葡萄糖和果糖', res && res.ok && /深蓝色/.test(res.sum) && /完全水解/.test(res.sum) && /NaOH 中和/.test(res.sum) && /砖红色/.test(res.sum) && /银镜/.test(res.sum) && /非还原糖/.test(res.sum) && /葡萄糖和果糖/.test(res.sum) && res.lines.length === 8, JSON.stringify(res && res.sum));

const initPos = {};
for (const o of layout) initPos[o.uid] = { x: o.x, z: o.z };
const s14 = await act('rack', 'tidy', 600);
const tidy = await evaluate(`(function(){var s=LabBenchWork.state(),r={};s.objects.forEach(function(o){if(['t1','t2','t3','t4','t5','dish','b_iodine','b_agnh3','b_h2so4','b_naoh','b_cuoh2'].indexOf(o.uid)>=0)r[o.uid]={x:o.x,z:o.z};});return r;})()`);
const movable = ['t1', 't2', 't3', 't4', 't5', 'dish', 'b_iodine', 'b_agnh3', 'b_h2so4', 'b_naoh', 'b_cuoh2'];
check('整理台面：五支试管、表面皿与试剂瓶全部回到初始位置', /tone-ok/.test(s14.cls) && movable.every(u => tidy[u] && Math.abs(tidy[u].x - initPos[u].x) < 1e-6 && Math.abs(tidy[u].z - initPos[u].z) < 1e-6), JSON.stringify({ msg: s14.msg, init: initPos, after: tidy }));
await shot('round32-15-final');

await evaluate(`LabBenchWork.record(); true`);
await sleep(900);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;}),open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, ops: nb.ops, conclusion: nb.conclusion, phen: nb.phen, steps: nb.steps };
check('记入实验记录本：目录卡 HX-LAB-20、12 步全完成、结论含关键方程式/现象、现象与操作时间线完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-20' && nb.catalog.relation === 'exact' && nb.steps.length === 12 && nb.steps.every(Boolean) && nb.ops >= 12 && nb.phen && nb.phen.length >= 6 && nb.conclusion && nb.conclusion.lines.join(' ').includes('砖红色 Cu₂O') && nb.conclusion.lines.join(' ').includes('银镜') && nb.conclusion.lines.join(' ').includes('非还原糖') && nb.conclusion.lines.join(' ').includes('葡萄糖和果糖'), JSON.stringify(report.states.nb));
await shot('round32-16-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round32-sugar-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
