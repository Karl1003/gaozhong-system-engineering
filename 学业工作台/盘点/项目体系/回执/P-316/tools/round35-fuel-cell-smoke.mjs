import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round35-fuel-cell'));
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
const PORT = 12310 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem35-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 300000);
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
const dragTo = async (fromUid, to) => {
  const p1 = await evaluate(`LabBenchWork.center('${fromUid}')`);
  if (!p1 || !to) throw new Error('missing center ' + fromUid);
  await moveMouse(p1.x, p1.y);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(p1.x), y: Math.round(p1.y), button: 'left', buttons: 1, clickCount: 1 });
  await sleep(90);
  for (let i = 1; i <= 10; i++) {
    const x = p1.x + (to.x - p1.x) * i / 10, y = p1.y + (to.y - p1.y) * i / 10;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'left', buttons: 1 });
    await sleep(45);
  }
  await sleep(160);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(to.x), y: Math.round(to.y), button: 'left', buttons: 0, clickCount: 1 });
  await sleep(520);
  return evaluate(`(function(){var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`);
};
const drag = async (fromUid, toUid) => { const p2 = await evaluate(`LabBenchWork.center('${toUid}')`); return dragTo(fromUid, p2); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 180) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){
  var s=LabBenchWork.state();
  function d(u){return LabBenchWork.objData(u)||{};}
  var ids=['utube','b_na2so4','phenol','rod_h2','rod_o2','power','sw','meter'], o={}, pos={};
  ids.forEach(function(u){var x=d(u); o[u]={level:x.level,pinkLeft:x.pinkLeft,pinkRight:x.pinkRight,pinkLeftFrom:x.pinkLeftFrom,pinkLeftAt:x.pinkLeftAt,pinkLeftDur:x.pinkLeftDur,bubblesLeft:!!x.bubblesLeft,bubblesRight:!!x.bubblesRight,bubblesLeftIntensity:x.bubblesLeftIntensity,bubblesRightIntensity:x.bubblesRightIntensity,in:!!x.in,raiseY:x.raiseY,bubbles:!!x.bubbles,bubbleIntensity:x.bubbleIntensity,bubbleRise:x.bubbleRise,on:!!x.on,closed:!!x.closed,needle:x.needle,needleFrom:x.needleFrom,view:!!x.view};});
  s.objects.forEach(function(x){pos[x.uid]={x:x.x,z:x.z};});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,pos:pos,ops:s.ops};
})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var ut=LabBenchModels.get('uTube'), cr=LabBenchModels.get('carbonRod');
  var full=ut?ut.build({level:0.72,pinkLeft:1,pinkRight:0.1,bubblesLeft:true,bubblesRight:true,bubblesLeftIntensity:1.5,bubblesRightIntensity:0.85},30,true):[];
  var empty=ut?ut.build({level:0},30,true):[];
  var r0=cr?cr.build({lead:[34,38,42],in:false},30,false):[];
  var rb=cr?cr.build({lead:[34,38,42],in:true,raiseY:0.06,bubbles:true,bubbleIntensity:1.5,bubbleRise:0.052},30,true):[];
  var mn=function(a){var m=1e9;for(var i=0;i<a.length;i++)if(a[i].pos)m=Math.min(m,a[i].pos[1]);return m;};
  var rs=((FullLabData||{}).subjects||{}).chem.reagents||[];
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,hasU:!!ut,hasR:!!cr,info:LabBenchCatalog.info('chem-fuel-cell'),reagents:rs.length,
    full:full.length,empty:empty.length,utPink:full.filter(function(x){return Array.isArray(x.color)&&x.color[0]>180&&x.color[1]<130&&x.color[2]>90;}).length,
    utPlume:full.filter(function(x){return x.decal===3.2;}).length,utBub:full.filter(function(x){return x.decal===3.26;}).length,
    emptyPlume:empty.filter(function(x){return x.decal===3.2||x.decal===3.26;}).length,
    rod0:r0.length,rodB:rb.length,rodRaise:+(mn(rb)-mn(r0)).toFixed(3),rodBub:rb.filter(function(x){return Array.isArray(x.color)&&x.color[0]===232&&x.color[1]===246;}).length,
    canvas:(function(){var c=document.querySelector('.lbw-canvas');if(!c)return null;var r=c.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height};})()};
})()`);
report.states.boot = boot;
check('页面启动：66 个台面物件模型 + 40 个配方加载，U 形管/石墨电极模型可用', boot.ready && boot.models === 66 && boot.recipes === 40 && boot.hasU && boot.hasR, JSON.stringify({ models: boot.models, recipes: boot.recipes, hasU: boot.hasU, hasR: boot.hasR }));
check('U 形管模型：注入溶液+阴极区变红+两极气泡能生成粉红液柱、酚酞红雾与升腾气泡', boot.full > 22 && boot.full > boot.empty && boot.utPink > 0 && boot.utPlume === 6 && boot.utBub >= 8 && boot.emptyPlume === 0, JSON.stringify({ full: boot.full, empty: boot.empty, pink: boot.utPink, plume: boot.utPlume, bub: boot.utBub }));
check('石墨电极模型：bubbles+raiseY=0.06 时整体抬高 0.06 并生成上升气泡', boot.rod0 >= 8 && boot.rodB > boot.rod0 && Math.abs(boot.rodRaise - 0.06) < 0.002 && boot.rodBub >= 8, JSON.stringify({ base: boot.rod0, raised: boot.rodB, raise: boot.rodRaise, bub: boot.rodBub }));
check('试剂数据库：化学试剂 55 种（Na₂SO₄ 溶液、酚酞试液）', boot.reagents === 55, boot.reagents);
check('目录唯一底账：chem-fuel-cell 对接到 HX-LAB-14 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-14' && boot.info.relation === 'exact', JSON.stringify({ card: boot.info && boot.info.card && boot.info.card.id, relation: boot.info && boot.info.relation }));

const op = await openTask('chem-fuel-cell', 'bench');
check('打开制作简单燃料电池实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-fuel-cell', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-14 · 完整实现', /HX-LAB-14/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
const countModel = (m) => layout.filter((o) => o.model === m).length;
check('初始台面：U 形管 + Na₂SO₄ 瓶 + 酚酞瓶 + 黑/红夹石墨电极 + 6V 电源 + K₂ + 灵敏电流计（8 件）', countModel('uTube') === 1 && countModel('reagentBottle') === 1 && countModel('dropperBottle') === 1 && countModel('carbonRod') === 2 && countModel('powerSupply') === 1 && countModel('switchBox') === 1 && countModel('galvanometer') === 1 && layout.length === 8, JSON.stringify(layout.map((o) => o.uid + ':' + o.model)));
await shot('round35-01-fuel-ready');

const r0 = await snap();
check('初态：U 形管空、电极未插入、电源断开、K₂ 断开、电流计指零、9 步未完成、无现象', r0.task === 'chem-fuel-cell' && r0.objs.utube.level === 0 && !r0.objs.rod_h2.in && !r0.objs.rod_o2.in && !r0.objs.power.on && !r0.objs.sw.closed && r0.objs.meter.needle === 0 && r0.steps.length === 9 && r0.steps.every((x) => !x) && r0.phen.length === 0 && r0.result == null, JSON.stringify({ steps: r0.steps, objs: r0.objs, phen: r0.phen }));

const g1 = await act('phenol', 'dropPhenol', 300);
const g1s = await snap();
check('拦截：未注入 Na₂SO₄ 溶液先滴酚酞 → 警告并提示先注入溶液', /tone-warn/.test(g1.cls) && /还没有溶液/.test(g1.msg) && g1s.steps[0] === false && g1s.steps[1] === false, JSON.stringify(g1));
const g2 = await act('rod_h2', 'insert', 300);
const g2s = await snap();
check('拦截：未注入溶液先插石墨电极 → 警告并提示先注入 Na₂SO₄ 溶液，电极不插入', /tone-warn/.test(g2.cls) && /还没有 Na₂SO₄/.test(g2.msg) && !g2s.objs.rod_h2.in && g2s.steps[2] === false, JSON.stringify(g2));
const g3 = await act('power', 'toggle', 300);
const g3s = await snap();
check('拦截：未注入溶液先接通电源 → 警告提示先注入 Na₂SO₄ 溶液，电源保持断开', /tone-warn/.test(g3.cls) && /还没有溶液/.test(g3.msg) && !g3s.objs.power.on && g3s.steps[4] === false, JSON.stringify(g3));

const d1 = await drag('b_na2so4', 'utube');
await sleep(500);
const s1 = await snap();
check('真实拖放①：Na₂SO₄ 溶液瓶拖到 U 形管 → 注入约 1 mol·L⁻¹ 溶液，液面上升，步骤 1 完成', /tone-ok/.test(d1.cls) && /注入/.test(d1.msg) && /Na₂SO₄/.test(s1.phen.join(' ')) && s1.steps[0] === true && s1.steps[1] === false && Math.abs(s1.pos.b_na2so4.x + 0.68) < 0.01 && Math.abs(s1.pos.b_na2so4.z + 0.15) < 0.01, JSON.stringify({ msg: d1.msg, steps: s1.steps, phen: s1.phen, objs: { ut: s1.objs.utube, bottle: s1.objs.b_na2so4 }, pos: s1.pos.b_na2so4 }));
await shot('round35-02-na2so4-filled');

const d2 = await drag('phenol', 'utube');
const s2 = await snap();
check('真实拖放②：酚酞试液瓶拖到 U 形管 → 滴加 1～2 滴后溶液仍为无色（中性），步骤 2 完成', /tone-ok/.test(d2.cls) && /酚酞/.test(d2.msg) && /无色/.test(d2.msg) && s2.steps[1] === true && s2.steps[2] === false && s2.phen.some((p) => /滴有酚酞的 Na₂SO₄ 溶液呈无色/.test(p)) && Math.abs(s2.pos.phenol.x + 0.68) < 0.01, JSON.stringify({ msg: d2.msg, steps: s2.steps, phen: s2.phen, pos: s2.pos.phenol }));
await shot('round35-03-phenol-added');

const g3b = await act('power', 'toggle', 300);
const g3bs = await snap();
check('拦截：已注液滴酚酞但未插石墨电极就接通电源 → 警告“电路还没有接好”，电源保持断开', /tone-warn/.test(g3b.cls) && /电路还没有接好/.test(g3b.msg) && !g3bs.objs.power.on && g3bs.steps[4] === false, JSON.stringify(g3b));

const d3 = await drag('rod_h2', 'utube');
const s3 = await snap();
check('真实拖放③：黑夹石墨电极 A 拖到 U 形管 → 插入左侧（x=U 形管−0.058），升高 0.06，步骤 3 完成', /tone-ok/.test(d3.cls) && /黑夹/.test(d3.msg) && s3.objs.rod_h2.in && Math.abs(s3.objs.rod_h2.raiseY - 0.06) < 0.001 && Math.abs(s3.pos.rod_h2.x - (s3.pos.utube.x - 0.058)) < 0.004 && Math.abs(s3.pos.rod_h2.z - s3.pos.utube.z) < 0.004 && s3.steps[2] === true && s3.steps[3] === false, JSON.stringify({ msg: d3.msg, rod: s3.objs.rod_h2, pos: s3.pos.rod_h2, ut: s3.pos.utube, steps: s3.steps }));

const d4 = await drag('rod_o2', 'utube');
const s4 = await snap();
check('真实拖放④：红夹石墨电极 B 拖到 U 形管 → 插入右侧（x=U 形管+0.058），两根电极就位，步骤 4 完成', /tone-ok/.test(d4.cls) && /红夹/.test(d4.msg) && s4.objs.rod_o2.in && Math.abs(s4.pos.rod_o2.x - (s4.pos.utube.x + 0.058)) < 0.004 && s4.steps[3] === true && s4.steps[4] === false && s4.phen.some((p) => /两根石墨电极已插入/.test(p)), JSON.stringify({ msg: d4.msg, rod: s4.objs.rod_o2, pos: s4.pos.rod_o2, ut: s4.pos.utube, steps: s4.steps, phen: s4.phen }));
await shot('round35-04-electrodes-in');

const g4 = await act('sw', 'toggle', 300);
const g4s = await snap();
check('拦截：尚未电解水先闭合 K₂ → 警告提示先接通电源电解水，K₂ 保持断开', /tone-warn/.test(g4.cls) && /还没有电解水/.test(g4.msg) && !g4s.objs.sw.closed, JSON.stringify(g4));

const p1 = await act('power', 'toggle', 520);
const s5 = await snap();
check('真实操作⑤：接通 6V 电源电解水（中段）→ 电源 6V 接通、两极与 U 形管均冒气泡、阴极区开始变红，步骤 5 完成', /tone-ok/.test(p1.cls) && /电解水/.test(p1.msg) && s5.objs.power.on && s5.objs.rod_h2.bubbles && s5.objs.rod_o2.bubbles && s5.objs.rod_h2.bubbleIntensity > 1.2 && s5.objs.rod_o2.bubbleIntensity > 0.8 && s5.objs.utube.bubblesLeft && s5.objs.utube.bubblesRight && s5.objs.utube.pinkLeft === 1 && s5.objs.utube.pinkLeftFrom === 0 && s5.objs.utube.pinkLeftDur === 1.8 && s5.steps[4] === true && s5.steps[5] === false && s5.phen.some((p) => /阴极（接负极）：产生 H₂ 气泡/.test(p)) && s5.phen.some((p) => /阳极（接正极）：产生 O₂ 气泡/.test(p)) && s5.phen.some((p) => /6 V 电源接通：电能 → 化学能/.test(p)), JSON.stringify({ msg: p1.msg, objs: s5.objs, steps: s5.steps, phen: s5.phen }));
await shot('round35-05-electrolysis-mid');
await sleep(1500);
const s6 = await snap();
check('电解水终态：阴极区粉红明显（pinkLeft>0.9）、两极持续冒气泡、尚未断开电源不能进入放电', s6.objs.utube.pinkLeft > 0.9 && s6.objs.power.on && s6.steps[4] === true && s6.steps[5] === false && s6.steps[6] === false, JSON.stringify({ ut: s6.objs.utube, power: s6.objs.power, steps: s6.steps }));
await shot('round35-06-electrolysis-red');

const g5 = await act('sw', 'toggle', 300);
const g5s = await snap();
check('安全拦截：通电状态下闭合 K₂ → 警告“先断开电源”，K₂ 不闭合、电流计不动', /tone-warn/.test(g5.cls) && /先断开电源/.test(g5.msg) && !g5s.objs.sw.closed && g5s.objs.meter.needle === 0, JSON.stringify(g5));
const g6 = await act('rod_h2', 'takeOut', 300);
const g6s = await snap();
check('安全拦截：通电状态下取出石墨电极 → 警告先断开 6V 电源，电极仍插在 U 形管原位', /tone-warn/.test(g6.cls) && /先断开 6 V 直流电源/.test(g6.msg) && g6s.objs.rod_h2.in && Math.abs(g6s.pos.rod_h2.x - (g6s.pos.utube.x - 0.058)) < 0.004, JSON.stringify(g6));

const blank = await evaluate(`(function(){var r=document.querySelector('.lbw-canvas').getBoundingClientRect();return {x:r.left+r.width*0.5,y:r.top+r.height*0.735};})()`);
report.states.blank = blank;
const b1 = await dragTo('rod_h2', blank);
const b1s = await snap();
check('空白落点拦截：通电中把黑夹电极拖到空白台面 → 警告先断开 6V 电源并回插 U 形管，不离开电极位', /tone-warn/.test(b1.cls) && /先断开 6 V 直流电源/.test(b1.msg) && b1s.objs.rod_h2.in && Math.abs(b1s.pos.rod_h2.x - (b1s.pos.utube.x - 0.058)) < 0.004 && Math.abs(b1s.pos.rod_h2.z - b1s.pos.utube.z) < 0.004, JSON.stringify({ msg: b1.msg, cls: b1.cls, rod: b1s.objs.rod_h2, pos: b1s.pos.rod_h2, ut: b1s.pos.utube }));

const p2 = await act('power', 'toggle', 420);
const s7 = await snap();
check('真实操作⑥：断开 6V 电源（打开 K₁）→ 电源断开、两极停止冒气泡、阴极区红色保留，步骤 6 完成', /tone-ok/.test(p2.cls) && /打开 K₁、断开 6 V 直流电源/.test(p2.msg) && !s7.objs.power.on && !s7.objs.rod_h2.bubbles && !s7.objs.rod_o2.bubbles && !s7.objs.utube.bubblesLeft && !s7.objs.utube.bubblesRight && s7.objs.utube.pinkLeft > 0.9 && s7.steps[5] === true && s7.steps[6] === false && s7.phen.some((p) => /电源已断开（打开 K₁）/.test(p)), JSON.stringify({ msg: p2.msg, objs: s7.objs, steps: s7.steps, phen: s7.phen }));
await shot('round35-07-power-off');

const g7 = await act('rod_h2', 'takeOut', 300);
const g7s = await snap();
check('顺序拦截：电解后未完成放电观察就取出电极 → 警告先接入灵敏电流计完成放电观察', /tone-warn/.test(g7.cls) && /先接入灵敏电流计完成燃料电池放电观察/.test(g7.msg) && g7s.objs.rod_h2.in, JSON.stringify(g7));
const b2 = await dragTo('rod_h2', blank);
const b2s = await snap();
check('空白落点拦截：电解后未放电把黑夹电极拖到空白台面 → 同样阻止并回插，红色溶液状态不变', /tone-warn/.test(b2.cls) && /先接入灵敏电流计完成燃料电池放电观察/.test(b2.msg) && b2s.objs.rod_h2.in && b2s.objs.utube.pinkLeft > 0.9, JSON.stringify({ msg: b2.msg, cls: b2.cls, rod: b2s.objs.rod_h2 }));

const k1 = await act('sw', 'toggle', 360);
const s8 = await snap();
check('真实操作⑦：闭合 K₂ 接入灵敏电流计 → 指针偏转至 34 格、两极出现缓慢气泡、红色略变浅，步骤 7 完成', /tone-ok/.test(k1.cls) && /电流计指针明显偏转/.test(k1.msg) && /化学能直接转化为电能/.test(k1.msg) && s8.objs.sw.closed && s8.objs.meter.needle === 34 && s8.objs.rod_h2.bubbles && s8.objs.rod_h2.bubbleIntensity > 0.4 && s8.objs.rod_h2.bubbleIntensity < 0.8 && s8.objs.rod_o2.bubbles && s8.objs.utube.bubblesLeft && s8.steps[6] === true && s8.steps[7] === false && s8.phen.some((p) => /电流计指针偏转 → 有电流/.test(p)) && s8.phen.some((p) => /负极（H₂ 侧）：H₂ 失电子/.test(p)) && s8.phen.some((p) => /正极（O₂ 侧）：O₂ 得电子/.test(p)), JSON.stringify({ msg: k1.msg, objs: s8.objs, steps: s8.steps, phen: s8.phen }));
await shot('round35-08-fuel-discharge-mid');
await sleep(2100);
const s9 = await snap();
check('燃料电池放电终态：H₂ 侧红色变浅至约 0.6、指针稳定偏转 34 格、气泡仍在缓慢产生', s9.objs.sw.closed && s9.objs.meter.needle === 34 && s9.objs.utube.pinkLeft > 0.55 && s9.objs.utube.pinkLeft < 0.68 && s9.objs.rod_h2.bubbles, JSON.stringify({ ut: s9.objs.utube, meter: s9.objs.meter, sw: s9.objs.sw, rods: { a: s9.objs.rod_h2.bubbles, b: s9.objs.rod_o2.bubbles } }));
await shot('round35-09-fuel-discharge-done');

const b3 = await dragTo('rod_h2', blank);
const b3s = await snap();
check('空白落点拦截：K₂ 闭合放电中把电极拖到空白台面 → 警告先断开开关 K₂，电极留在原位', /tone-warn/.test(b3.cls) && /先断开开关 K₂/.test(b3.msg) && b3s.objs.rod_h2.in && Math.abs(b3s.pos.rod_h2.x - (b3s.pos.utube.x - 0.058)) < 0.004, JSON.stringify({ msg: b3.msg, cls: b3.cls, rod: b3s.objs.rod_h2 }));

const k2 = await act('sw', 'toggle', 420);
const s10 = await snap();
check('断开开关 K₂ → 灵敏电流计指针回零、两极停止冒气泡、已完成放电步骤不回退', /tone-ok/.test(k2.cls) && /断开开关 K₂/.test(k2.msg) && !s10.objs.sw.closed && s10.objs.meter.needle === 0 && !s10.objs.rod_h2.bubbles && !s10.objs.rod_o2.bubbles && s10.steps[6] === true && s10.phen.some((p) => /燃料电池放电完成：曾观察到电流计指针偏转，后回零/.test(p)), JSON.stringify({ msg: k2.msg, objs: s10.objs, steps: s10.steps, phen: s10.phen }));
await shot('round35-10-switch-open');

const b4 = await dragTo('rod_h2', blank);
const s11 = await snap();
check('真实空白落点：放电结束且 K₂ 断开后把黑夹电极拖到空白台面 → 从 U 形管取出并留在落点，不回原位', /tone-warn/.test(b4.cls) === false && /从 U 形管中取出并放到台面上/.test(b4.msg) && !s11.objs.rod_h2.in && s11.objs.rod_h2.raiseY == null && s11.steps[6] === true && s11.steps[7] === false && (Math.abs(s11.pos.rod_h2.x + 0.40) > 0.02 || Math.abs(s11.pos.rod_h2.z + 0.16) > 0.02), JSON.stringify({ msg: b4.msg, cls: b4.cls, rod: s11.objs.rod_h2, pos: s11.pos.rod_h2, steps: s11.steps }));
await shot('round35-11-blank-drop-held');

const td = await act('utube', 'tidy', 900);
const tf = await snap();
report.states.final = tf;
check('整理台面：K₂ 断开、红/黑夹电极全部取出归位（x=-0.40）、指针回零、红色溶液保留，步骤 8 完成', /tone-ok/.test(td.cls) && /整理台面/.test(td.msg) && !tf.objs.rod_h2.in && !tf.objs.rod_o2.in && !tf.objs.rod_h2.bubbles && !tf.objs.rod_o2.bubbles && tf.objs.rod_h2.raiseY == null && Math.abs(tf.pos.rod_h2.x + 0.40) < 0.01 && Math.abs(tf.pos.rod_h2.z + 0.16) < 0.01 && Math.abs(tf.pos.rod_o2.x + 0.40) < 0.01 && Math.abs(tf.pos.rod_o2.z - 0.10) < 0.01 && !tf.objs.sw.closed && tf.objs.meter.needle === 0 && tf.objs.utube.pinkLeft > 0.5 && tf.steps[7] === true && tf.steps.slice(0, 8).every(Boolean) && tf.phen.some((p) => /台面整理完毕，红色溶液保留对照/.test(p)), JSON.stringify({ msg: td.msg, objs: tf.objs, pos: tf.pos, steps: tf.steps, phen: tf.phen }));
await shot('round35-12-tidy-final');

const res = tf.result;
report.states.result = res;
check('终态结论：电解水（电能→化学能）与氢氧燃料电池（化学能→电能）7 行结论、电极反应式与易错点齐全', res && res.ok && res.lines.length === 7 && /非自发/.test(res.lines.join(' ')) && /2H₂O\+2e⁻=H₂↑\+2OH⁻/.test(res.sum) && /2H₂O−4e⁻=O₂↑\+4H⁺/.test(res.sum) && /H₂−2e⁻\+2OH⁻=2H₂O/.test(res.sum) && /O₂\+4e⁻\+2H₂O=4OH⁻/.test(res.sum) && /电流计指针明显偏转/.test(res.sum) && /化学能直接转化为电能/.test(res.sum) && /实质是电解水/.test(res.sum) && /接电流计前必须先断开电源/.test(res.sum), JSON.stringify(res && { lines: res.lines.length, sum: res.sum }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusionTitle:p.conclusion?p.conclusion.title:'',conclusionLines:p.conclusion?(p.conclusion.lines||[]).join(' '):'',ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;}),open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, ops: nb.ops, conclusionTitle: nb.conclusionTitle, conclusionLines: nb.conclusionLines, phen: nb.phen, steps: nb.steps };
check('记入实验记录本：目录卡 HX-LAB-14、9 步全完成、现象/操作时间线/结论齐全', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-14' && nb.catalog.relation === 'exact' && nb.steps.length === 9 && nb.steps.every(Boolean) && nb.ops >= 16 && nb.phen && nb.phen.length >= 1 && nb.phen.join(' ').includes('阴极区溶液变红') && nb.phen.join(' ').includes('电流计指针偏转') && nb.conclusionLines.includes('2H₂O + 2e⁻ = H₂↑ + 2OH⁻') && nb.conclusionLines.includes('H₂ − 2e⁻ + 2OH⁻ = 2H₂O') && nb.conclusionLines.includes('化学能 → 电能'), JSON.stringify(report.states.nb));
await shot('round35-13-notebook');

await evaluate(`try { LabBenchNotebookView.close(); } catch(e){} try { LabBenchWork.select(null); } catch(e){} true`);
await sleep(300);
await moveMouse(1240, 730);
const hide = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="utube"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),bg:c.backgroundColor};})()`);
const uc = await evaluate(`LabBenchWork.center('utube')`);
await moveMouse(uc.x, uc.y);
await sleep(220);
const hov = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="utube"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),text:e.textContent,bg:c.backgroundColor,border:c.borderTopColor};})()`);
check('注释悬浮：默认隐藏；光标悬浮 U 形管后显示名称与现状，底色透明不遮挡台面', hide && hide.display === 'none' && !hide.on && hov && hov.on && hov.display === 'block' && /U 形管/.test(hov.text) && /红色溶液保留对照/.test(hov.text) && hov.bg === 'rgba(0, 0, 0, 0)', JSON.stringify({ hide, hov }));
await shot('round35-14-hover-utube');
await moveMouse(1240, 730);
const hide2 = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="utube"]');return e?e.style.display+'|'+e.classList.contains('on'):'missing';})()`);
check('光标移出 U 形管 → 注释重新隐藏', hide2 && hide2.startsWith('none|false'), hide2);

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round35-fuel-cell-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
