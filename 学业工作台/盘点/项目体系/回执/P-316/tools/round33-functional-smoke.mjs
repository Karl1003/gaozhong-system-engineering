import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round33-functional'));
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
const PORT = 12230 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem33-' + Date.now());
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
  var ids=['t1','t2','t3','t4','t5','t6','bath','na_piece','b_bromine','b_fecl3','b_agnh3','b_cuoh2','b_litmus','b_na2co3','b_ethanol'], o={}, hid={};
  ids.forEach(function(u){var x=d(u); o[u]={level:x.level,liquidColor:x.liquidColor,precip:x.precip||null,precipKind:x.precipKind||null,precipAt:x.precipAt==null?null:x.precipAt,turbid:!!x.turbid,turbidColor:x.turbidColor||null,turbidAt:x.turbidAt==null?null:x.turbidAt,silver:!!x.silver,silverAt:x.silverAt==null?null:x.silverAt,gas:!!x.gas,gasIntensity:x.gasIntensity||0,gasAt:x.gasAt==null?null:x.gasAt,foam:!!x.foam,metal:x.metal||null,metalDissolveAt:x.metalDissolveAt==null?null:x.metalDissolveAt,dripAt:x.dripAt==null?null:x.dripAt,running:x.running,temp:x.temp,tubeCount:x.tubeCount,noTubes:x.noTubes,tubeSlots:x.tubeSlots||[]};});
  var vis={}; s.objects.forEach(function(x){vis[x.uid]=true;});
  ids.forEach(function(u){hid[u]=!vis[u];});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,hidden:hid};
})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var tt=LabBenchModels.get('testTube'), sp=LabBenchModels.get('sodiumPiece');
  var white=tt.build({level:0.34,liquidColor:[232,224,196],precip:[244,243,236],precipAt:0.2,precipDur:1.6,turbid:true,turbidColor:[248,247,242],turbidAt:0.2,turbidDur:1.5},30,true).filter(function(x){return Array.isArray(x.color)&&x.color.join()==='244,243,236';}).length;
  var naTube=tt.build({level:0.38,liquidColor:[226,238,242],metal:'na',metalDissolveAt:30,metalDissolveDur:2.8,gas:true,gasAt:30,gasDur:3.8,gasIntensity:1.35,foam:false},34,true).length;
  var naMid=tt.build({level:0.38,liquidColor:[226,238,242],metal:'na',metalDissolveAt:30,metalDissolveDur:2.8,gas:true,gasAt:30,gasDur:3.8,gasIntensity:1.35,foam:false},31.2,true);
  var sodium=sp.build({},30,true);
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,info:LabBenchCatalog.info('chem-functional-groups'),white:white,naTube:naTube,naMid:naMid.length,sodium:sodium.length};
})()`);
report.states.boot = boot;
check('页面启动：62 个台面物件模型 + 38 个配方加载，金属钠/试管钠块/白色沉淀模型可用', boot.ready && boot.models === 62 && boot.recipes === 38 && boot.white > 0 && boot.naTube > 0 && boot.naMid > 0 && boot.sodium >= 8, JSON.stringify({ models: boot.models, recipes: boot.recipes, white: boot.white, naTube: boot.naTube, naMid: boot.naMid, sodium: boot.sodium }));
check('目录唯一底账：chem-functional-groups 对接到 HX-LAB-19 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-19' && boot.info.relation === 'exact', JSON.stringify({ card: boot.info && boot.info.card, relation: boot.info && boot.info.relation }));

const op = await openTask('chem-functional-groups', 'bench');
check('打开有机化合物中常见官能团的检验实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-functional-groups', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-19 · 完整实现', /HX-LAB-19/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
check('初始台面：四孔架 + 三孔架 + 六支试管 + 65℃ 水浴锅 + 5 个滴瓶 + 4 个试剂瓶 + 金属钠小碟', layout.filter(o => o.model === 'testTube').length === 6 && layout.filter(o => o.model === 'testTubeRack').length === 2 && layout.filter(o => o.model === 'waterBath').length === 1 && layout.filter(o => o.model === 'dropperBottle').length === 5 && layout.filter(o => o.model === 'reagentBottle').length === 4 && layout.filter(o => o.model === 'sodiumPiece').length === 1, JSON.stringify(layout.map(o => o.uid + ':' + o.model)));
await shot('round33-01-functional-ready');

const r0 = await snap();
check('初态：①号苯酚、②号苯酚、③④号乙醛、⑤号乙酸、⑥号乙醇，水浴 65℃ 空锅，全部步骤未完成', r0.task === 'chem-functional-groups' && r0.objs.t1.liquidColor.join() === '238,234,226' && r0.objs.t2.liquidColor.join() === '238,234,226' && r0.objs.t3.liquidColor.join() === '230,238,240' && r0.objs.t4.liquidColor.join() === '230,238,240' && r0.objs.t5.liquidColor.join() === '232,238,240' && r0.objs.t6.liquidColor.join() === '226,238,242' && r0.objs.bath.running && Number(r0.objs.bath.temp) === 65 && r0.objs.bath.tubeCount === 0 && r0.objs.bath.noTubes && r0.phen.length === 0 && r0.steps.length === 10 && r0.steps.every(x => !x), JSON.stringify({ t1: r0.objs.t1.liquidColor, t3: r0.objs.t3.liquidColor, t5: r0.objs.t5.liquidColor, t6: r0.objs.t6.liquidColor, bath: r0.objs.bath, steps: r0.steps }));

const w1 = await act('b_cuoh2', 'to-t4', 220);
const w1s = await snap();
check('拦截：未完成银镜反应先向④号加新制 Cu(OH)₂ 给出警告，④号仍为乙醛溶液', /tone-warn/.test(w1.cls) && /银镜检验|银氨溶液/.test(w1.msg) && !w1s.objs.t4.turbid && w1s.objs.t4.liquidColor.join() === '230,238,240', JSON.stringify(w1));
const w2 = await act('b_na2co3', 'to-t5', 220);
const w2s = await snap();
check('拦截：⑤号未滴石蕊就加饱和 Na₂CO₃ 给出警告，不产生气泡', /tone-warn/.test(w2.cls) && /石蕊/.test(w2.msg) && !w2s.objs.t5.gas && w2s.objs.t5.liquidColor.join() === '232,238,240', JSON.stringify(w2));
const w3 = await act('t3', 'to-bath', 220);
const w3s = await snap();
check('拦截：③号未加银氨溶液就放入水浴给出警告，试管留在架内', /tone-warn/.test(w3.cls) && /银氨溶液/.test(w3.msg) && !w3s.hidden.t3 && w3s.objs.bath.tubeCount === 0, JSON.stringify(w3));

const s1 = await act('b_bromine', 'to-t1', 2200);
await shot('round33-02-bromine-white');
const a1 = await snap();
check('①号苯酚滴加溴水：立即生成白色沉淀（2,4,6-三溴苯酚）并浑浊，步骤 1 完成', /tone-ok/.test(s1.cls) && a1.objs.t1.liquidColor.join() === '232,224,196' && !!a1.objs.t1.precip && a1.objs.t1.precip.join() === '244,243,236' && a1.objs.t1.precipAt != null && a1.objs.t1.turbid && a1.objs.t1.turbidAt != null && a1.objs.b_bromine.dripAt != null && a1.steps[0] === true && a1.steps[1] === false && /t1:.*白色沉淀/.test(a1.phen.join(' ')), JSON.stringify({ msg: s1.msg, t1: a1.objs.t1, phen: a1.phen }));

const s2 = await act('b_fecl3', 'to-t2', 1900);
await shot('round33-03-fecl3-purple');
const a2 = await snap();
check('②号苯酚滴加 FeCl₃ 溶液：溶液显紫色，步骤 2 完成', /tone-ok/.test(s2.cls) && a2.objs.t2.liquidColor.join() === '132,62,158' && a2.objs.b_fecl3.dripAt != null && a2.steps[1] === true && a2.steps[2] === false && /t2:.*紫色/.test(a2.phen.join(' ')), JSON.stringify({ msg: s2.msg, t2: a2.objs.t2.liquidColor, phen: a2.phen }));

const s3 = await act('b_agnh3', 'to-t3', 1700);
const a3 = await snap();
check('③号乙醛加银氨溶液：溶液澄清、暂未析银，步骤 3 完成', /tone-ok/.test(s3.cls) && a3.objs.t3.liquidColor.join() === '232,238,242' && !a3.objs.t3.silver && a3.objs.b_agnh3.dripAt != null && a3.steps[2] === true && a3.steps[3] === false && /t3:.*银氨溶液/.test(a3.phen.join(' ')), JSON.stringify({ msg: s3.msg, t3: a3.objs.t3, phen: a3.phen }));
await shot('round33-04-silver-ready');

const s4 = await act('t3', 'to-bath', 500);
const a4 = await snap();
check('③号放入 65℃ 水浴：试管隐藏，水浴槽位 1 支显示无色乙醛银氨液', /tone-ok/.test(s4.cls) && a4.hidden.t3 && a4.objs.bath.tubeCount === 1 && a4.objs.bath.noTubes === false && a4.objs.bath.tubeSlots.length === 1 && a4.objs.bath.tubeSlots[0].uid === 't3' && !a4.objs.bath.tubeSlots[0].silver, JSON.stringify({ msg: s4.msg, hidden: a4.hidden, slots: a4.objs.bath.tubeSlots }));
await shot('round33-05-silver-bath');

const s5 = await act('bath', 'silverHeat', 900);
await shot('round33-06-silver-mid', 250);
await sleep(1900);
await shot('round33-07-silver-done');
const a5 = await snap();
check('65℃ 水浴加热：③号槽位出现银镜（silver=true / silverAt 触发），步骤 4 待取出', /tone-ok/.test(s5.cls) && a5.objs.bath.tubeSlots.length === 1 && a5.objs.bath.tubeSlots[0].silver && a5.objs.bath.tubeSlots[0].silverAt != null && a5.steps[3] === false && /bath:.*银镜/.test(a5.phen.join(' ')), JSON.stringify({ msg: s5.msg, slots: a5.objs.bath.tubeSlots, steps: a5.steps, phen: a5.phen }));

const s6 = await act('bath', 'takeOut', 2000);
const a6 = await snap();
check('取出③号：试管回到试管架，管壁银镜可见，步骤 4 完成', /tone-ok/.test(s6.cls) && !a6.hidden.t3 && a6.objs.bath.tubeCount === 0 && a6.objs.bath.noTubes === true && a6.objs.t3.silver && a6.objs.t3.silverAt != null && a6.steps[3] === true && a6.steps[4] === false && /t3:.*银镜/.test(a6.phen.join(' ')), JSON.stringify({ msg: s6.msg, hidden: a6.hidden.t3, t3: a6.objs.t3, steps: a6.steps, phen: a6.phen }));
await shot('round33-08-silver-tube');

const s7 = await act('b_cuoh2', 'to-t4', 1800);
await shot('round33-09-cuoh2-blue');
const a7 = await snap();
check('④号乙醛加新制 Cu(OH)₂ 悬浊液：形成蓝色悬浊液（turbid + 92,164,222），步骤 5 完成', /tone-ok/.test(s7.cls) && a7.objs.t4.liquidColor.join() === '92,164,222' && a7.objs.t4.turbid && a7.objs.t4.turbidAt != null && a7.steps[4] === true && a7.steps[5] === false && /t4:.*Cu\(OH\)₂/.test(a7.phen.join(' ')), JSON.stringify({ msg: s7.msg, t4: a7.objs.t4, phen: a7.phen }));

const w4 = await act('t4', 'to-bath', 220);
const w4s = await snap();
check('拦截：水浴仍为 65℃ 时④号不能放入，提示先调温至 80℃', /tone-warn/.test(w4.cls) && /80℃/.test(w4.msg) && !w4s.hidden.t4 && w4s.objs.bath.tubeCount === 0 && Number(w4s.objs.bath.temp) === 65, JSON.stringify(w4));

const s8 = await act('bath', 'temp80', 600);
const a8 = await snap();
check('水浴锅调温：65℃ → 80℃（清空水浴后），屏幕设定 80℃', /tone-ok/.test(s8.cls) && Number(a8.objs.bath.temp) === 80 && a8.objs.bath.tubeCount === 0, JSON.stringify({ temp: a8.objs.bath.temp, msg: s8.msg }));

const s9 = await act('t4', 'to-bath', 500);
const a9 = await snap();
check('④号放入 80℃ 水浴：试管隐藏，水浴槽位 1 支显示蓝色悬浊液', /tone-ok/.test(s9.cls) && a9.hidden.t4 && a9.objs.bath.tubeCount === 1 && a9.objs.bath.noTubes === false && a9.objs.bath.tubeSlots.length === 1 && a9.objs.bath.tubeSlots[0].uid === 't4' && a9.objs.bath.tubeSlots[0].turbid && a9.objs.bath.tubeSlots[0].color.join() === '92,164,222', JSON.stringify({ msg: s9.msg, hidden: a9.hidden, slots: a9.objs.bath.tubeSlots }));
await shot('round33-10-brick-bath');

const s10 = await act('bath', 'brickHeat', 900);
await shot('round33-11-brick-mid', 250);
await sleep(2000);
await shot('round33-12-brick-done');
const a10 = await snap();
check('80℃ 水浴加热：④号槽位出现砖红色 Cu₂O 沉淀，步骤 6 待取出', /tone-ok/.test(s10.cls) && a10.objs.bath.tubeSlots.length === 1 && !!a10.objs.bath.tubeSlots[0].precip && a10.objs.bath.tubeSlots[0].precip.join() === '190,74,42' && a10.steps[5] === false && /bath:.*砖红色/.test(a10.phen.join(' ')), JSON.stringify({ msg: s10.msg, slots: a10.objs.bath.tubeSlots, steps: a10.steps, phen: a10.phen }));

const s11 = await act('bath', 'takeOut', 2300);
await shot('round33-13-brick-tube');
const a11 = await snap();
check('取出④号：管底砖红色 Cu₂O 沉淀、上层近无色，步骤 6 完成', /tone-ok/.test(s11.cls) && !a11.hidden.t4 && a11.objs.bath.tubeCount === 0 && a11.objs.bath.noTubes === true && a11.objs.t4.precipKind === 'brick' && a11.objs.t4.precip.join() === '190,74,42' && a11.objs.t4.liquidColor.join() === '232,240,242' && !a11.objs.t4.turbid && !a11.objs.t4.silver && a11.steps[5] === true && a11.steps[6] === false && /t4:.*砖红色/.test(a11.phen.join(' ')), JSON.stringify({ msg: s11.msg, hidden: a11.hidden.t4, t4: a11.objs.t4, steps: a11.steps, phen: a11.phen }));

const s12 = await act('b_litmus', 'to-t5', 1800);
await shot('round33-14-litmus-red');
const a12 = await snap();
check('⑤号乙酸滴入石蕊试液：溶液变红，步骤 7 完成', /tone-ok/.test(s12.cls) && a12.objs.t5.liquidColor.join() === '208,72,76' && a12.objs.b_litmus.dripAt != null && a12.steps[6] === true && a12.steps[7] === false && /t5:.*石蕊变红/.test(a12.phen.join(' ')), JSON.stringify({ msg: s12.msg, t5: a12.objs.t5.liquidColor, phen: a12.phen }));

const s13 = await act('b_na2co3', 'to-t5', 2000);
await shot('round33-15-co2-bubbles');
const a13 = await snap();
check('⑤号乙酸加饱和 Na₂CO₃：产生大量气泡（gas=true / 1.55 / 不设泡沫），溶液红色变浅，步骤 8 完成', /tone-ok/.test(s13.cls) && a13.objs.t5.liquidColor.join() === '196,152,204' && a13.objs.t5.gas && a13.objs.t5.gasIntensity === 1.55 && a13.objs.t5.gasAt != null && !a13.objs.t5.foam && a13.steps[7] === true && a13.steps[8] === false && /t5:.*气泡/.test(a13.phen.join(' ')), JSON.stringify({ msg: s13.msg, t5: a13.objs.t5, phen: a13.phen }));

const s14 = await act('na_piece', 'to-t6', 1800);
await shot('round33-16-sodium-react');
await sleep(1700);
await shot('round33-17-sodium-done');
const a14 = await snap();
check('⑥号乙醇加金属钠：钠块溶解、产生大量气泡（H₂），溶液保持澄清，步骤 9 完成', /tone-ok/.test(s14.cls) && a14.hidden.na_piece && a14.objs.t6.metal === 'na' && a14.objs.t6.metalDissolveAt != null && a14.objs.t6.gas && a14.objs.t6.gasIntensity === 1.35 && !a14.objs.t6.foam && a14.objs.t6.liquidColor.join() === '226,238,242' && a14.steps[8] === true && a14.steps[9] === false && /t6:.*气泡/.test(a14.phen.join(' ')), JSON.stringify({ msg: s14.msg, t6: a14.objs.t6, hiddenNa: a14.hidden.na_piece, phen: a14.phen }));

const res = a14.result;
report.states.result = res;
check('终态结论：苯酚遇溴水白色沉淀、遇 FeCl₃ 显紫色，乙醛银镜与砖红色 Cu₂O，乙酸使石蕊变红并放出 CO₂，乙醇与钠放出 H₂', res && res.ok && /2,4,6-三溴苯酚/.test(res.sum) && /紫色/.test(res.sum) && /银镜/.test(res.sum) && /砖红色 Cu₂O/.test(res.sum) && /CO₂/.test(res.sum) && /H₂/.test(res.sum) && /官能团的检验/.test(res.sum) && res.lines.length === 8, JSON.stringify(res && res.sum));

const w5 = await act('bath', 'temp65', 300);
const w5s = await snap();
check('拦截：全部加热完成后不再允许把水浴调回 65℃', /tone-warn/.test(w5.cls) && Number(w5s.objs.bath.temp) === 80, JSON.stringify(w5));

const initPos = {};
for (const o of layout) initPos[o.uid] = { x: o.x, z: o.z };
const s15 = await act('rackA', 'tidy', 700);
const tidy = await evaluate(`(function(){var s=LabBenchWork.state(),r={};s.objects.forEach(function(o){r[o.uid]={x:o.x,z:o.z};});return r;})()`);
const movable = ['t1', 't2', 't3', 't4', 't5', 't6', 'b_bromine', 'b_phenol', 'b_acetaldehyde', 'b_fecl3', 'b_litmus', 'b_agnh3', 'b_cuoh2', 'b_na2co3', 'b_ethanol'];
check('整理台面：六支试管与所有试剂瓶全部回到初始位置（金属钠已反应，保持隐藏）', /tone-ok/.test(s15.cls) && movable.every(u => tidy[u] && Math.abs(tidy[u].x - initPos[u].x) < 1e-6 && Math.abs(tidy[u].z - initPos[u].z) < 1e-6) && !tidy.na_piece, JSON.stringify({ msg: s15.msg, bad: movable.filter(u => !tidy[u] || Math.abs(tidy[u].x - initPos[u].x) >= 1e-6 || Math.abs(tidy[u].z - initPos[u].z) >= 1e-6) }));
await shot('round33-18-final');

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusion:p.conclusion,ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;}),open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, ops: nb.ops, conclusion: nb.conclusion, phen: nb.phen, steps: nb.steps };
check('记入实验记录本：目录卡 HX-LAB-19、10 步全完成、结论含关键方程式/现象、现象与操作时间线完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-19' && nb.catalog.relation === 'exact' && nb.steps.length === 10 && nb.steps.every(Boolean) && nb.ops >= 12 && nb.phen && nb.phen.length >= 7 && nb.conclusion && nb.conclusion.lines.join(' ').includes('2,4,6-三溴苯酚') && nb.conclusion.lines.join(' ').includes('银镜') && nb.conclusion.lines.join(' ').includes('砖红色 Cu₂O') && nb.conclusion.lines.join(' ').includes('CO₂') && nb.conclusion.lines.join(' ').includes('H₂') && nb.conclusion.lines.join(' ').includes('乙醇呈中性'), JSON.stringify(report.states.nb));
await shot('round33-19-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round33-functional-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
