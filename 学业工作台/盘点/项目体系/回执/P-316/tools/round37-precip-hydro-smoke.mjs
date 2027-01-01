import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round37-precip-hydrolysis'));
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
const PORT = 12420 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem37-' + Date.now());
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
const waitFor = async (expr, tries = 100, gap = 200) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(gap); } return false; };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(140); };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750); await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(950); }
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
const wheel = async (dy) => { const c = await evaluate(`(function(){var r=document.querySelector('.lbw-canvas').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`); await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: Math.round(c.x), y: Math.round(c.y), deltaX: 0, deltaY: dy }); await sleep(260); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 220) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.select('${uid}');LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){
  var s=LabBenchWork.state();
  function d(u){return LabBenchWork.objData(u)||{};}
  var ids=['t1','t2','t3','t4','d_clean','b_agno3','b_nacl','b_nabr','b_ki','b_na2s','b_hno3','b_nh3','b_naoh','wash','bath','waste'];
  var o={};
  ids.forEach(function(u){var x=d(u), h={}; for(var k in x) h[k]=x[k]; o[u]=h;});
  var pos={}, models={};
  s.objects.forEach(function(x){pos[x.uid]={x:x.x,z:x.z,hidden:!!x.hidden,fixed:!!x.fixed};models[x.uid]=x.model;});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),sel:s.sel,recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,pos:pos,models:models,objects:s.objects,ops:s.ops,notebook:s.notebook};
})()`);
const badge = async () => evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var MM=LabBenchModels, tb=MM.get('testTube'), db=MM.get('dropperBottle'), wb=MM.get('waterBath');
  var col=function(x){return Array.isArray(x.color)?x.color.join():'';};
  var dp={color:[214,232,238],glass:'clear',level:0.68,dripAt:10,dripCount:24,dripDur:2.4};
  var d8=db.build(dp,8,60,true), dMid=db.build(dp,10.8,60,true), dEnd=db.build(dp,13.2,60,true);
  var tr={level:0.58,liquidColor:[214,232,238],precip:[245,199,26],precipFrom:[240,227,153],precipColorAt:10,precipColorDur:2.4,precipAt:8,precipDur:1.8};
  var tPre=tb.build(tr,10,true), tMid=tb.build(tr,11.2,true), tEnd=tb.build(tr,30,true);
  var dk={level:0.66,liquidColor:[214,232,238],precip:[13,13,10],precipFrom:[245,199,26],precipColorAt:10,precipColorDur:2.0,precipAt:8,precipDur:1.8};
  var wbOil={running:true,temp:80,actualTemp:80,noTubes:false,tubeCount:1,tubeColor:[224,96,132],oil:true,oilAt:10,oilDur:0.6,oilFadeAt:11.2,oilFadeDur:6.0,bubbles:true};
  var oilCount=function(t){return wb.build(wbOil,t,true).filter(function(x){return col(x)==='236,200,108'||col(x)==='244,214,128';}).length;};
  return {ready:${ready},models:MM.ids().length,recipes:LabBenchRecipes.ids().length,
    info16:LabBenchCatalog.info('chem-bench-precip'), info18:LabBenchCatalog.info('chem-hood-ester-hydrolysis'), info18p:LabBenchCatalog.info('chem-hood-ester'),
    dripStream:dMid.filter(function(x){return x.pos&&x.pos[1]>0.08;}).length, dripGrew:dMid.length>d8.length, dripEnd:dEnd.length>=d8.length,
    precipMid:tMid.some(function(x){var c=col(x);return c&&c!=='240,227,153'&&c!=='245,199,26';}), precipEnd:tEnd.some(function(x){return col(x)==='245,199,26';}),
    toBlack:tEnd.some(function(x){return col(x)==='245,199,26';})&&tb.build(dk,30,true).some(function(x){return col(x)==='13,13,10';}),
    oil12:oilCount(12),oil14:oilCount(14),oil18:oilCount(18),pink14:wb.build(wbOil,14,true).some(function(x){return col(x)==='224,96,132';})};
})()`);
report.states.boot = boot;
check('页面启动：70 模型 / 43 配方；HX-LAB-16=exact、HX-LAB-18=variant（制备+水解两配方）', boot.ready && boot.models === 70 && boot.recipes === 43 && boot.info16 && boot.info16.card && boot.info16.card.id === 'HX-LAB-16' && boot.info16.relation === 'exact' && boot.info18 && boot.info18.card && boot.info18.card.id === 'HX-LAB-18' && boot.info18.relation === 'variant' && boot.info18p && boot.info18p.relation === 'variant', JSON.stringify({ models: boot.models, recipes: boot.recipes, i16: boot.info16 && boot.info16.relation, i18: boot.info18 && boot.info18.relation }));
check('模型动画（页面内）：滴瓶连续液束、试管沉淀色渐变、水浴油层 6.0 s 淡出', boot.dripStream > 0 && boot.dripGrew && boot.precipMid && boot.precipEnd && boot.toBlack && boot.oil12 > 0 && boot.oil14 > 0 && boot.oil18 === 0 && boot.pink14, JSON.stringify({ drip: [boot.dripStream, boot.dripGrew], precip: [boot.precipMid, boot.precipEnd, boot.toBlack], oil: [boot.oil12, boot.oil14, boot.oil18], pink: boot.pink14 }));

const op1 = await openTask('chem-bench-precip', 'bench');
check('打开 HX-LAB-16 沉淀的生成、溶解与转化（化学中央台）', op1 && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-precip', await evaluate(`LabBenchWork.state().task`));
const badge1 = await badge(); report.states.badge1 = badge1;
check('右侧实验便签显示 HX-LAB-16 · 完整实现', /HX-LAB-16/.test(badge1) && /完整实现/.test(badge1), badge1);
const lay1 = await evaluate(`(function(){var s=LabBenchWork.state();var m={};s.objects.forEach(function(o){m[o.model]=(m[o.model]||0)+1;});return {n:s.objects.length,m:m};})()`);
report.states.layout1 = lay1;
check('HX-LAB-16 初始台面 15 件：试管架 1 + 试管 4 + 滴瓶 8 + 表面皿 1 + 烧杯 1', lay1.n === 15 && lay1.m.testTubeRack === 1 && lay1.m.testTube === 4 && lay1.m.dropperBottle === 8 && lay1.m.sampleDish === 1 && lay1.m.beaker === 1, JSON.stringify(lay1));
await shot('round37-01-precip-ready');
let s = await snap();
check('HX-LAB-16 初态：9 步未完成、无现象、无结果；T1–T3 各 1.0 mL AgNO₃，T4 空，清液滴瓶空', s.task === 'chem-bench-precip' && s.steps.length === 9 && s.steps.every((x) => !x) && s.phen.length === 0 && s.result == null && s.objs.t1.volumeMl === 1.0 && s.objs.t1.level === 0.30 && s.objs.t2.volumeMl === 1.0 && s.objs.t3.volumeMl === 1.0 && s.objs.t4.volumeMl === 0 && s.objs.d_clean.empty === true && s.objs.t1.solids.agcl === 0, JSON.stringify({ steps: s.steps, t1: s.objs.t1 }));

const g1 = await drag('b_nabr', 't1'); s = await snap();
check('拦截：未制 AgCl 先加 NaBr → 警告并回原位，T1 不变色', /tone-warn/.test(g1.cls) && /先向 T1 加 NaCl/.test(g1.msg) && !s.objs.t1.precip && !s.steps[2] && Math.abs(s.pos.b_nabr.x + 0.48) < 0.01, JSON.stringify({ msg: g1.msg, cls: g1.cls, pos: s.pos.b_nabr }));
const g2 = await drag('d_clean', 't1'); s = await snap();
check('拦截：未静置沉淀就取上层清液 → 警告，滴瓶不吸样', /tone-warn/.test(g2.cls) && /尚未静置分层/.test(g2.msg) && !s.objs.d_clean.hasSample && !s.steps[1], JSON.stringify({ msg: g2.msg, cls: g2.cls }));

const dNaCl = await drag('b_nacl', 't1'); s = await snap();
check('真实拖放①：NaCl 滴瓶拖到 T1 → 白色 AgCl 沉淀生成、振荡浑浊、24 滴连续液流动画，体积 2.2 mL', /tone-ok/.test(dNaCl.cls) && /白色 AgCl 沉淀/.test(dNaCl.msg) && s.objs.t1.solids.agcl === 0.1 && s.objs.t1.turbid === true && s.objs.t1.volumeMl === 2.2 && s.objs.t1.level === 0.42 && s.objs.t1.precip.join() === '245,245,240' && s.objs.b_nacl.dripAt != null && s.objs.b_nacl.dripCount === 24 && s.objs.b_nacl.dripDur === 2.4 && s.steps[0] === false && s.phen.some((p) => /t1:.*白色 AgCl 沉淀/.test(p)) && Math.abs(s.pos.b_nacl.x + 0.63) < 0.01, JSON.stringify({ msg: dNaCl.msg, t1: s.objs.t1, b: s.objs.b_nacl, steps: s.steps, phen: s.phen }));
await shot('round37-02-precip-agcl-turbid', 900);
const sBefore = await snap();
check('沉淀刚生成时 T1 仍浑浊（未静置），不能取液检验', sBefore.objs.t1.turbid === true && sBefore.objs.t1.settled === false && sBefore.steps[0] === false, JSON.stringify({ turbid: sBefore.objs.t1.turbid, settled: sBefore.objs.t1.settled }));

const settle1 = await act('t1', 'settle', 300); s = await snap();
check('操作②：点 T1“静置 3.0 s” → settleAt 记录、开始沉降计时', /tone-ok/.test(settle1.cls) && /静置 3.0 s/.test(settle1.msg) && s.objs.t1.settleAt != null && s.steps[0] === false, JSON.stringify({ msg: settle1.msg, settleAt: s.objs.t1.settleAt }));
const settledOk = await waitFor(`LabBenchWork.objData('t1').settled === true && LabBenchWork.objData('t1').turbid === false && LabBenchWork.state().steps[0].done === true`, 40, 200);
s = await snap();
check('静置 3.0 s 后（页面 tick 自动推进）：T1 上层清液澄清、settled=true、turbid=false、步骤 1 完成', settledOk && s.objs.t1.settled === true && s.objs.t1.turbid === false && s.steps[0] === true && s.steps[1] === false, JSON.stringify({ settledOk, t1: { settled: s.objs.t1.settled, turbid: s.objs.t1.turbid }, steps: s.steps }));
await shot('round37-03-precip-t1-settled');

const g3 = await drag('b_nabr', 't1'); s = await snap();
check('拦截：未取上层清液检验沉淀完全就加 NaBr → 警告，T1 仍为 AgCl', /tone-warn/.test(g3.cls) && /用 NaCl 检验/.test(g3.msg) && s.objs.t1.phase === 'agcl' && !s.steps[2], JSON.stringify({ msg: g3.msg, cls: g3.cls }));
const dTake = await drag('d_clean', 't1'); s = await snap();
check('真实拖放②：空滴瓶拖到 T1 → 吸取 0.5 mL 上层清液（hasSample=true），滴瓶回表面皿', /tone-ok/.test(dTake.cls) && /吸取 T1 上层清液/.test(dTake.msg) && s.objs.d_clean.hasSample === true && s.objs.d_clean.empty === false && Math.abs(s.pos.d_clean.x - 0.34) < 0.01 && s.steps[1] === false, JSON.stringify({ msg: dTake.msg, dc: s.objs.d_clean, pos: s.pos.d_clean }));
const dTrans = await drag('d_clean', 't4'); s = await snap();
check('真实拖放③：清液滴瓶拖到 T4 → 转入 0.5 mL 无色上层清液，体积/液面启动 0.5 s 动画', /tone-ok/.test(dTrans.cls) && /转入 T4/.test(dTrans.msg) && s.objs.t4.volumeMl === 0.5 && s.objs.t4.level === 0.12 && s.objs.t4.levelAt != null && s.objs.t4.levelDur === 0.5 && s.objs.d_clean.hasSample === false, JSON.stringify({ msg: dTrans.msg, t4: s.objs.t4 }));
const dTest = await drag('b_nacl', 't4'); s = await snap();
check('真实拖放④：NaCl 滴瓶拖到 T4 滴 1 滴检验 → 无浑浊，判“沉淀完全”，步骤 2 完成', /tone-ok/.test(dTest.cls) && /无浑浊/.test(dTest.msg) && /已沉淀完全/.test(dTest.msg) && s.objs.t4.testResult === 'complete' && !s.objs.t4.precip && s.steps[1] === true && s.steps[2] === false && s.phen.some((p) => /t4:.*沉淀完全/.test(p)), JSON.stringify({ msg: dTest.msg, t4: { tr: s.objs.t4.testResult, precip: s.objs.t4.precip }, steps: s.steps }));
await shot('round37-04-precip-t4-complete');

const gPar = await drag('b_nacl', 't2'); s = await snap();
check('拦截：T1 沉淀尚未转化（未加 NaBr/KI/Na₂S）就向 T2 制平行样 → 警告，T2 仍为 AgNO₃', /tone-warn/.test(gPar.cls) && /先完成 T1 的沉淀转化/.test(gPar.msg) && s.objs.t2.solids.agcl === 0 && !s.steps[5], JSON.stringify({ msg: gPar.msg, cls: gPar.cls, t2: s.objs.t2.solids }));

const dB = await drag('b_nabr', 't1'); s = await snap();
check('真实拖放⑤：NaBr 滴瓶拖到 T1 → AgCl 白→淡黄 AgBr，precipFrom/precipColorAt 渐变 2.4 s，体积 3.4 mL 液面 .50', /tone-ok/.test(dB.cls) && /淡黄色 AgBr/.test(dB.msg) && s.objs.t1.phase === 'agbr' && s.objs.t1.solids.agbr === 0.1 && s.objs.t1.solids.agcl === 0 && s.objs.t1.precip.join() === '240,227,153' && s.objs.t1.precipFrom.join() === '245,245,240' && s.objs.t1.precipColorAt != null && s.objs.t1.precipColorDur === 2.4 && s.objs.t1.precipAt != null && s.objs.t1.turbidColor.join() === '240,227,153' && s.objs.t1.volumeMl === 3.4 && s.objs.t1.level === 0.50 && s.objs.b_nabr.dripAt != null && s.objs.b_nabr.dripCount === 24 && s.steps[2] === true && s.phen.some((p) => /t1:.*淡黄色 AgBr/.test(p)), JSON.stringify({ msg: dB.msg, t1: s.objs.t1, steps: s.steps }));
await shot('round37-05-precip-agbr');
const K1 = await drag('b_ki', 't1'); s = await snap();
check('真实拖放⑥：KI 滴瓶拖到 T1 → AgBr 淡黄→黄 AgI，渐变 2.4 s，体积 4.6 mL 液面 .58', /tone-ok/.test(K1.cls) && /黄色 AgI/.test(K1.msg) && s.objs.t1.phase === 'agi' && s.objs.t1.solids.agi === 0.1 && s.objs.t1.solids.agbr === 0 && s.objs.t1.precip.join() === '245,199,26' && s.objs.t1.precipFrom.join() === '240,227,153' && s.objs.t1.precipColorDur === 2.4 && s.objs.t1.volumeMl === 4.6 && s.objs.t1.level === 0.58 && s.steps[3] === true, JSON.stringify({ msg: K1.msg, t1: s.objs.t1, steps: s.steps }));
await shot('round37-06-precip-agi');
const S1 = await drag('b_na2s', 't1'); s = await snap();
check('真实拖放⑦：Na₂S 滴瓶拖到 T1 → AgI 黄→黑 Ag₂S，渐变 2.0 s，20 滴，体积 5.6 mL 液面 .66', /tone-ok/.test(S1.cls) && /黑色 Ag₂S/.test(S1.msg) && s.objs.t1.phase === 'ag2s' && s.objs.t1.solids.ag2s === 0.05 && s.objs.t1.solids.agi === 0 && s.objs.t1.precip.join() === '13,13,10' && s.objs.t1.precipFrom.join() === '245,199,26' && s.objs.t1.precipColorDur === 2.0 && s.objs.b_na2s.dripCount === 20 && s.objs.b_na2s.dripDur === 2.0 && s.objs.t1.volumeMl === 5.6 && s.objs.t1.level === 0.66 && s.steps[4] === true && s.result == null, JSON.stringify({ msg: S1.msg, t1: s.objs.t1, steps: s.steps, result: s.result }));
await shot('round37-07-precip-ag2s-mid', 1000);

const p2 = await drag('b_nacl', 't2'); s = await snap();
check('真实拖放⑧：NaCl 滴瓶拖到 T2 → 白色 AgCl 平行样，体积 2.2 mL 液面 .42', /tone-ok/.test(p2.cls) && s.objs.t2.solids.agcl === 0.1 && s.objs.t2.precip.join() === '245,245,240' && s.objs.t2.turbid === true && s.objs.t2.volumeMl === 2.2 && s.objs.t2.level === 0.42 && s.steps[5] === false, JSON.stringify({ msg: p2.msg, t2: s.objs.t2 }));
const p3 = await drag('b_nacl', 't3'); s = await snap();
check('真实拖放⑨：NaCl 滴瓶拖到 T3 → 白色 AgCl 平行样，体积 2.2 mL 液面 .42', /tone-ok/.test(p3.cls) && s.objs.t3.solids.agcl === 0.1 && s.objs.t3.turbid === true && s.objs.t3.volumeMl === 2.2 && s.objs.t3.level === 0.42, JSON.stringify({ msg: p3.msg, t3: s.objs.t3 }));
const g5 = await drag('b_hno3', 't2'); s = await snap();
check('拦截：T2 未静置就加稀硝酸 → 警告，不加酸', /tone-warn/.test(g5.cls) && /静置 3.0 s/.test(g5.msg) && s.objs.t2.pH == null && s.objs.t2.solids.agcl === 0.1, JSON.stringify({ msg: g5.msg, cls: g5.cls }));
const g6 = await drag('b_nh3', 't2'); s = await snap();
check('拦截：氨水滴入 T2（稀硝酸对照管）→ 只在 T3 滴氨水，T2 不变', /tone-warn/.test(g6.cls) && /氨水滴入 T3/.test(g6.msg) && s.objs.t2.volumeMl === 2.2, JSON.stringify({ msg: g6.msg, cls: g6.cls }));
await act('t2', 'settle', 260); await act('t3', 'settle', 260);
const parOk = await waitFor(`LabBenchWork.objData('t2').settled === true && LabBenchWork.objData('t3').settled === true && LabBenchWork.state().steps[5].done === true`, 40, 200);
s = await snap();
check('T2、T3 分别点“静置 3.0 s”：两管上层清液澄清，步骤 6 完成', parOk && s.objs.t2.settled && s.objs.t3.settled && !s.objs.t2.turbid && !s.objs.t3.turbid && s.steps[5] === true, JSON.stringify({ parOk, t2: { settled: s.objs.t2.settled, turbid: s.objs.t2.turbid }, t3: { settled: s.objs.t3.settled, turbid: s.objs.t3.turbid }, steps: s.steps }));
const h2 = await drag('b_hno3', 't2'); s = await snap();
check('真实拖放⑩：稀硝酸滴瓶拖到 T2（4 滴）→ 白色 AgCl 不溶解、无气泡，pH≈1.1，体积 2.4 mL 液面 .45', /tone-ok/.test(h2.cls) && /不溶解/.test(h2.msg) && s.objs.t2.pH === 1.1 && s.objs.t2.solids.agcl === 0.1 && s.objs.t2.dissolveAt == null && s.objs.t2.volumeMl === 2.4 && s.objs.t2.level === 0.45 && s.objs.b_hno3.dripCount === 4 && s.objs.b_hno3.dripDur === 0.4 && s.steps[6] === true && s.phen.some((p) => /t2:.*不溶解/.test(p)), JSON.stringify({ msg: h2.msg, t2: s.objs.t2, steps: s.steps }));
const n3 = await drag('b_nh3', 't3'); s = await snap();
check('真实拖放⑪：氨水滴瓶拖到 T3（20 滴）→ 白色 AgCl 逐渐溶解，dissolveAt 启动、2.5 s，溶解 ≥95%，无色澄清 [Ag(NH₃)₂]⁺', /tone-ok/.test(n3.cls) && /逐渐溶解/.test(n3.msg) && /\[Ag\(NH₃\)₂\]⁺/.test(n3.msg) && s.objs.t3.solids.agcl === 0.002 && s.objs.t3.dissolvedAgCl === 0.098 && s.objs.t3.dissolveAt != null && s.objs.t3.dissolveDur === 2.5 && s.objs.t3.volumeMl === 3.2 && s.objs.t3.level === 0.50 && s.objs.b_nh3.dripCount === 20 && s.objs.b_nh3.dripDur === 2.0 && s.steps[7] === true && s.phen.some((p) => /t3:.*溶解/.test(p)), JSON.stringify({ msg: n3.msg, t3: s.objs.t3, steps: s.steps }));
await shot('round37-08-precip-final');
const res16 = s.result; report.states.result16 = res16;
check('HX-LAB-16 终态结论：5 行，含颜色序列、Ksp 顺序、不溶于稀硝酸/溶于氨水、沉淀完全检验、废液分类', res16 && res16.ok && res16.lines.length === 5 && /AgCl 白色→AgBr 淡黄色→AgI 黄色→Ag₂S 黑色/.test(res16.sum) && /不溶于稀硝酸/.test(res16.sum) && /氨水/.test(res16.sum) && /Ksp/.test(res16.sum) && /沉淀完全/.test(res16.sum) && /废液/.test(res16.lines.join(' ')), JSON.stringify(res16 && { lines: res16.lines.length, sum: res16.sum }));
const disp = await act('waste', 'dispose', 500); s = await snap();
check('废液处理：含银废液杯“把 T4 废液倒入废液杯” → T4 清空、含银/硫废液登记在废液杯，清液滴瓶归位', /tone-ok/.test(disp.cls) && /含银废液/.test(disp.msg) && s.objs.t4.volumeMl === 0 && s.objs.waste.contents && s.objs.waste.contents.indexOf('waste_silver') >= 0 && Math.abs(s.pos.d_clean.x - 0.34) < 0.01 && s.steps[7] === true, JSON.stringify({ msg: disp.msg, t4: s.objs.t4.volumeMl, waste: s.objs.waste.contents }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb1 = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{};return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusionTitle:p.conclusion?p.conclusion.title:'',conclusionLines:p.conclusion?(p.conclusion.lines||[]).join(' '):'',ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;})};})()`);
report.states.nb1 = { count: nb1.count, title: nb1.title, catalog: nb1.catalog, ops: nb1.ops, steps: nb1.steps };
check('HX-LAB-16 记入记录本：HX-LAB-16（exact）、9 步全完成、时间线 ≥10、含黑色 Ag₂S 与 AgCl 溶解结论', nb1.count >= 1 && nb1.catalog && nb1.catalog.id === 'HX-LAB-16' && nb1.catalog.relation === 'exact' && nb1.steps.length === 9 && nb1.steps.every(Boolean) && nb1.ops >= 10 && nb1.phen.join(' ').includes('黑色 Ag₂S') && nb1.conclusionLines.includes('AgCl 不溶于稀硝酸') && nb1.conclusionLines.includes('[Ag(NH₃)₂]⁺'), JSON.stringify(report.states.nb1));
await shot('round37-09-precip-notebook');

const op2 = await openTask('chem-hood-ester-hydrolysis', 'hood');
check('打开 HX-LAB-18 水解配方 chem-hood-ester-hydrolysis（通风柜）', op2 && (await evaluate(`LabBenchWork.state().task`)) === 'chem-hood-ester-hydrolysis', await evaluate(`LabBenchWork.state().task`));
const badge2 = await badge(); report.states.badge2 = badge2;
check('右侧实验便签显示 HX-LAB-18 · 变式实现', /HX-LAB-18/.test(badge2) && /变式实现/.test(badge2), badge2);
const lay2 = await evaluate(`(function(){var s=LabBenchWork.state();var m={};s.objects.forEach(function(o){m[o.model]=(m[o.model]||0)+1;});return {n:s.objects.length,m:m};})()`);
report.states.layout2 = lay2;
check('HX-LAB-18 水解初始台面 7 件：试管架 1 + 试管 2 + 水浴锅 1 + 滴瓶 1 + 洗瓶 1 + 烧杯 1', lay2.n === 7 && lay2.m.testTubeRack === 1 && lay2.m.testTube === 2 && lay2.m.waterBath === 1 && lay2.m.dropperBottle === 1 && lay2.m.washBottle === 1 && lay2.m.beaker === 1, JSON.stringify(lay2));
await shot('round37-10-hydro-ready');
s = await snap();
check('HX-LAB-18 水解初态：5 步未完成、无现象；T1/T2 各 0.5 mL 酯层（oil=true, oilQuiet），水浴待机 25℃/设定 80℃ 无试管', s.task === 'chem-hood-ester-hydrolysis' && s.steps.length === 5 && s.steps.every((x) => !x) && s.phen.length === 0 && s.result == null && s.objs.t1.level === 0.12 && s.objs.t1.oil === true && s.objs.t1.oilQuiet === true && s.objs.t1.volumeMl === 0.5 && s.objs.t2.level === 0.12 && s.objs.t2.oil === true && s.objs.t2.volumeMl === 0.5 && s.objs.bath.running === false && s.objs.bath.temp === 80 && s.objs.bath.actualTemp === 25 && s.objs.bath.noTubes === true, JSON.stringify({ steps: s.steps, t1: s.objs.t1, t2: s.objs.t2, bath: s.objs.bath }));

const hg1 = await drag('t1', 'bath'); s = await snap();
check('拦截：未加碱液、水浴未启动就把 T1 拖入水浴 → 警告，T1 不入浴', /tone-warn/.test(hg1.cls) && /T1 还没有加 NaOH 碱液/.test(hg1.msg) && !s.pos.t1.hidden && s.objs.bath.running === false, JSON.stringify({ msg: hg1.msg, cls: hg1.cls }));
const hg2 = await drag('wash', 't1'); s = await snap();
check('拦截：蒸馏水洗瓶拖到 T1 → 警告，水只加 T2 对照管', /tone-warn/.test(hg2.cls) && /蒸馏水只加入 T2/.test(hg2.msg) && s.objs.t1.volumeMl === 0.5, JSON.stringify({ msg: hg2.msg }));
const hg3 = await drag('b_naoh', 't2'); s = await snap();
check('拦截：NaOH 滴瓶拖到 T2 对照管 → 警告，T2 不加碱', /tone-warn/.test(hg3.cls) && /T2 是“不加碱”的对照管/.test(hg3.msg) && s.objs.t2.volumeMl === 0.5 && Math.abs(s.pos.b_naoh.x + 0.78) < 0.01, JSON.stringify({ msg: hg3.msg, t2: s.objs.t2.volumeMl }));

const na = await drag('b_naoh', 't1'); s = await snap();
check('真实拖放①：NaOH 滴瓶（含酚酞）拖到 T1 → 粉红色 224,96,132、液面 .55、体积 6.0 mL，油层仍在上层，18 滴 0.9 s 液流', /tone-ok/.test(na.cls) && /粉红色/.test(na.msg) && s.objs.t1.liquidColor.join() === '224,96,132' && s.objs.t1.level === 0.55 && s.objs.t1.volumeMl === 6.0 && s.objs.t1.oil === true && s.objs.b_naoh.dripAt != null && s.objs.b_naoh.dripCount === 18 && s.objs.b_naoh.dripDur === 0.9 && s.steps[0] === true && s.steps[1] === false && s.phen.some((p) => /t1:.*粉红色碱液/.test(p)), JSON.stringify({ msg: na.msg, t1: s.objs.t1, b: s.objs.b_naoh, steps: s.steps }));
const w2 = await drag('wash', 't2'); s = await snap();
check('真实拖放②：蒸馏水洗瓶拖到 T2 → 无色 214,232,238、液面 .55、体积 6.0 mL，油层仍在（对照），flow 动画 0.9 s', /tone-ok/.test(w2.cls) && /5.5 mL 蒸馏水/.test(w2.msg) && s.objs.t2.liquidColor.join() === '214,232,238' && s.objs.t2.level === 0.55 && s.objs.t2.volumeMl === 6.0 && s.objs.t2.oil === true && s.objs.wash.flowAt != null && s.objs.wash.flowDur === 0.9 && s.steps[1] === true && s.steps[2] === false && s.phen.some((p) => /t2:.*油状酯层/.test(p)), JSON.stringify({ msg: w2.msg, t2: s.objs.t2, wash: s.objs.wash, steps: s.steps }));
await shot('round37-11-hydro-ready-mix');

const hg4 = await drag('t1', 'bath'); s = await snap();
check('拦截：水浴未启动就把 T1 拖入 → 警告，T1 不入浴', /tone-warn/.test(hg4.cls) && /水浴尚未启动/.test(hg4.msg) && !s.pos.t1.hidden && !s.steps[3], JSON.stringify({ msg: hg4.msg, cls: hg4.cls }));
const st = await act('bath', 'start', 500); s = await snap();
check('操作③：启动恒温水浴锅 80 ℃ → running=true、actualTemp=80、水面冒泡、步骤 3 完成', /tone-ok/.test(st.cls) && /80 ℃/.test(st.msg) && s.objs.bath.running === true && s.objs.bath.actualTemp === 80 && s.objs.bath.bubbles === true && s.steps[2] === true && s.phen.some((p) => /bath:.*水浴 80 ℃ 恒温/.test(p)), JSON.stringify({ msg: st.msg, bath: s.objs.bath, steps: s.steps }));
await shot('round37-12-hydro-bath-running');
const hg5 = await drag('t2', 'bath'); s = await snap();
check('拦截：把 T2 空白对照管拖入水浴 → 警告并回架，T2 不隐藏、水浴仍 0 支试管', /tone-warn/.test(hg5.cls) && /空白对照管，不能放入水浴/.test(hg5.msg) && !s.pos.t2.hidden && s.objs.bath.noTubes === true && s.objs.bath.tubeCount === 0, JSON.stringify({ msg: hg5.msg, cls: hg5.cls, bath: s.objs.bath }));

const b1 = await drag('t1', 'bath'); s = await snap();
check('真实拖放③：T1 拖入 80 ℃ 水浴 → T1 隐藏、水浴 tubeCount=1、粉红管色、oil 开始淡出（oilFadeAt/oilFadeDur=6.0），步骤 4 未完成', /tone-ok/.test(b1.cls) && /浸入 80 ℃ 水浴/.test(b1.msg) && (!s.pos.t1 || s.pos.t1.hidden === true) && s.objs.bath.noTubes === false && s.objs.bath.tubeCount === 1 && s.objs.bath.tubeColor.join() === '224,96,132' && s.objs.bath.oil === true && s.objs.bath.oilFadeAt != null && s.objs.bath.oilFadeDur === 6.0 && s.steps[3] === false && s.phen.some((p) => /bath:.*油层逐渐变薄/.test(p)), JSON.stringify({ msg: b1.msg, pos: s.pos.t1, bath: s.objs.bath, steps: s.steps }));
await shot('round37-13-hydro-oil-fading', 2600);
const midS = await snap();
check('水浴加热中：T1 油层正在变薄（bath.oil 仍 true、未水解），T2 油层仍在', midS.objs.bath.oil === true && midS.steps[3] === false && midS.objs.t2.oil === true && midS.phen.some((p) => /t2:.*油状酯层/.test(p)), JSON.stringify({ oil: midS.objs.bath.oil, steps: midS.steps }));
const hydOk = await waitFor(`LabBenchWork.state().steps[3].done === true && LabBenchWork.objData('bath').oil === false`, 50, 200);
s = await snap();
check('约 7.2 s 后（oilFadeAt+6.0 s）：T1 酯层消失、bath.oil=false、粉红色不褪，步骤 4 完成，T2 对照油层仍在', hydOk && s.objs.bath.oil === false && s.objs.bath.tubeColor.join() === '224,96,132' && s.steps[3] === true && s.phen.some((p) => /bath:.*油层消失/.test(p)) && s.phen.some((p) => /t2:.*油状酯层/.test(p)), JSON.stringify({ hydOk, bath: { oil: s.objs.bath.oil, tc: s.objs.bath.tubeColor }, steps: s.steps, phen: s.phen }));
await shot('round37-14-hydro-done');
const res18 = s.result; report.states.result18 = res18;
check('HX-LAB-18 水解终态结论：5 行，含皂化方程式、T2 对照、碱过量与酚酞不褪、体积 6.0 mL', res18 && res18.ok && res18.lines.length === 5 && /CH₃COOC₂H₅ \+ NaOH/.test(res18.sum) && /油层消失/.test(res18.sum) && /酚酞/.test(res18.sum) && /对照/.test(res18.lines.join(' ')) && /碱过量/.test(res18.sum) && /6\.0 mL/.test(res18.lines.join(' ')), JSON.stringify(res18 && { lines: res18.lines.length, sum: res18.sum }));
const stp = await act('bath', 'stop', 400); s = await snap();
check('操作：水浴水解完成后停止加热 → running=false、actualTemp=25、bubbles=false，T1 步骤仍保持水解完成', /tone-ok/.test(stp.cls) && /停止加热/.test(stp.msg) && s.objs.bath.running === false && s.objs.bath.actualTemp === 25 && !s.objs.bath.bubbles && !s.objs.bath.oil && s.steps[3] === true, JSON.stringify({ msg: stp.msg, bath: s.objs.bath, steps: s.steps }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb2 = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{};return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusionTitle:p.conclusion?p.conclusion.title:'',conclusionLines:p.conclusion?(p.conclusion.lines||[]).join(' '):'',ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;})};})()`);
report.states.nb2 = { count: nb2.count, title: nb2.title, catalog: nb2.catalog, ops: nb2.ops, steps: nb2.steps };
check('HX-LAB-18 水解记入记录本：HX-LAB-18（variant）、5 步全完成、时间线 ≥5、含酚酞与皂化方程式', nb2.count >= 2 && nb2.catalog && nb2.catalog.id === 'HX-LAB-18' && nb2.catalog.relation === 'variant' && nb2.steps.length === 5 && nb2.steps.every(Boolean) && nb2.ops >= 5 && nb2.phen.join(' ').includes('油层') && nb2.conclusionLines.includes('CH₃COOC₂H₅') && nb2.conclusionLines.includes('酚酞'), JSON.stringify(report.states.nb2));
await shot('round37-15-hydro-notebook');

await evaluate(`try { LabBenchNotebookView.close(); } catch(e){} try { LabBenchWork.select(null); } catch(e){} true`);
await sleep(300);
await moveMouse(1240, 730);
const hide = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="t2"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),bg:c.backgroundColor};})()`);
const rc = await evaluate(`LabBenchWork.center('t2')`);
await moveMouse(rc.x, rc.y); await sleep(260);
const hov = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="t2"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),text:e.textContent,bg:c.backgroundColor};})()`);
check('注释悬浮：T2 对照管注释默认隐藏；悬浮显示“蒸馏水 + 油层（空白对照）”且透明底', hide && hide.display === 'none' && !hide.on && hov && hov.on && hov.display === 'block' && /T2/.test(hov.text) && /空白对照/.test(hov.text) && hov.bg === 'rgba(0, 0, 0, 0)', JSON.stringify({ hide, hov }));
await shot('round37-16-hydro-hover-t2');
await moveMouse(1240, 730);

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round37-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
