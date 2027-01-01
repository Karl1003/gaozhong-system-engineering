import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round36-ethacid'));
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
const PORT = 12360 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem36-' + Date.now());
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
const wheel = async (dy) => { const c = await evaluate(`(function(){var r=document.querySelector('.lbw-canvas').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`); await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: Math.round(c.x), y: Math.round(c.y), deltaX: 0, deltaY: dy }); await sleep(260); };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 200) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.select('${uid}');LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){
  var s=LabBenchWork.state();
  function d(u){return LabBenchWork.objData(u)||{};}
  var ids=['combDish','beaker','lamp','wire','tAc','tOx','tEst','recv','esterTube','chips','b_caoh2','b_litmus','b_na2co3','b_ethanol','b_glacial','b_h2so4c','b_acetic'], o={}, pos={}, models={};
  ids.forEach(function(u){var x=d(u); o[u]={level:x.level,liquidColor:x.liquidColor,liquidFrom:x.liquidFrom,liquidAt:x.liquidAt,liquidDur:x.liquidDur,turbid:!!x.turbid,turbidAt:x.turbidAt,turbidDur:x.turbidDur,mist:!!x.mist,mistAt:x.mistAt,mistDur:x.mistDur,lit:!!x.lit,burned:!!x.burned,liquid:x.liquid,oxidized:x.oxidized,oxidizedFrom:x.oxidizedFrom,oxidizedAt:x.oxidizedAt,oxidizedDur:x.oxidizedDur,inFlame:!!x.inFlame,inTube:!!x.inTube,vapor:!!x.vapor,raiseY:x.raiseY,gas:!!x.gas,gasAt:x.gasAt,gasDur:x.gasDur,gasIntensity:x.gasIntensity,swirlAt:x.swirlAt,chips:!!x.chips,boiling:!!x.boiling,boilAt:x.boilAt,boilDur:x.boilDur,lift:x.lift,ester:!!x.ester,esterAt:x.esterAt,esterDur:x.esterDur,rig:!!x.rig,dip:!!x.dip,flow:!!x.flow,taken:!!x.taken,takenAt:x.takenAt,takenDur:x.takenDur};});
  s.objects.forEach(function(x){pos[x.uid]={x:x.x,z:x.z,fixed:!!x.fixed};models[x.uid]=x.model;});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),sel:s.sel,recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,pos:pos,models:models,objects:s.objects,ops:s.ops,notebook:s.notebook};
})()`);
async function blankPoint() {
  const p = await evaluate(`(function(){
    var r=document.querySelector('.lbw-canvas').getBoundingClientRect(), st=LabBenchWork.state(), C=FullLab3DCore;
    var w=st.geom.w, h=st.geom.h, aspect=w/Math.max(1,h), tan=Math.tan(19*Math.PI/180);
    var fit=Math.max(1.56,1.02/(tan*Math.max(0.55,aspect))), dist=fit*1.0, yaw=-Math.PI/2+0.36, pitch=-0.52;
    var cp=Math.cos(pitch), fx=cp*Math.cos(yaw), fy=Math.sin(pitch), fz=cp*Math.sin(yaw), tgt=[-0.07,0.98,0.0];
    var cam=C.makeCamera({x:tgt[0]-fx*dist,y:tgt[1]-fy*dist,z:tgt[2]-fz*dist,yaw:yaw,pitch:pitch,fov:38,w:w,h:h,near:0.05,far:40});
    var B=C.cameraBasis(cam), objs=st.objects;
    function md(x,z){var m=1e9;for(var i=0;i<objs.length;i++){var dx=objs[i].x-x,dz=objs[i].z-z,d=Math.sqrt(dx*dx+dz*dz);if(d<m)m=d;}return m;}
    var best=null;
    for(var x=-0.90;x<=0.9001;x+=0.04) for(var z=0.02;z<=0.3501;z+=0.02){
      var d=md(x,z); if(d<0.34) continue;
      var q=C.projectPoint(B,cam,[x,0.885,z]); if(!q) continue;
      var px=q.x/w*r.width, py=q.y/h*r.height;
      if(px<30||px>r.width-30||py<100||py>r.height-135) continue;
      if(!best||d>best.md) best={wx:+x.toFixed(2),wz:+z.toFixed(2),md:+d.toFixed(3),x:r.left+px,y:r.top+py};
    }
    return best;
  })()`);
  report.states.blankInfo = p;
  return p;
}

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var MM=LabBenchModels;
  var tb=MM.get('testTube'), bw=MM.get('beaker'), cw=MM.get('copperWire'), cd=MM.get('combustionDish'), cs=MM.get('tubeClampStand'), ed=MM.get('esterDeliveryTube');
  var tBase=tb.build({level:0.42,liquidColor:[212,226,232]},30,true);
  var tExt=tb.build({level:0.42,liquidColor:[212,226,232],lift:0.085,chips:true,boiling:true,boilAt:10,boilDur:1.4,ester:true,esterAt:10,esterDur:3.4},30,true);
  var tMid=tb.build({level:0.42,liquidColor:[212,226,232],lift:0.085,chips:true,boiling:true,boilAt:10,boilDur:1.4,ester:true,esterAt:10,esterDur:3.4},11.2,true);
  var bwMist=bw.build({level:0,mist:true,mistAt:10,mistDur:1.1,turbid:true,turbidAt:10,turbidDur:1.3,liquidColor:[236,238,230]},30,true);
  var col=function(x){return Array.isArray(x.color)?x.color.join():'';};
  var cw0=cw.build({oxidized:false},30,true), cw1=cw.build({oxidized:true},30,true), cwF=cw.build({oxidized:true,inFlame:true},30,true), cwT=cw.build({oxidized:false,inTube:true,vapor:true,raiseY:0.058},30,true);
  var cd0=cd.build({liquid:true,lit:false},30,true), cd1=cd.build({liquid:true,lit:true},30,true), cdB=cd.build({liquid:false,burned:true},30,true);
  var csI=cs.build({},30,true);
  var edI=ed.build({rig:false},30,true), edU=ed.build({rig:true,dip:false,flow:false},30,true), edD=ed.build({rig:true,dip:true,flow:false},30,true), edF=ed.build({rig:true,dip:false,flow:true},30,true);
  var mn=function(a){var m=1e9;for(var i=0;i<a.length;i++)if(a[i].pos)m=Math.min(m,a[i].pos[1]);return m;};
  var mnAll=function(a){var m=1e9;for(var i=0;i<a.length;i++)m=Math.min(m,FullLab3DCore.itemBounds(a[i]).min[1]);return m;};
  var rs=((FullLabData||{}).subjects||{}).chem.reagents||[];
  return {ready:${ready},models:MM.ids().length,recipes:LabBenchRecipes.ids().length,hasCw:!!cw,hasCd:!!cd,hasCs:!!cs,hasEd:!!ed,info:LabBenchCatalog.info('chem-ethanol-acetic'),reagents:rs.length,glacial:rs.filter(function(r){return r.id==='ch3coohGlacial';}).length,
    lift:+(tExt[0].pos[1]-tBase[0].pos[1]).toFixed(3),chips:tExt.filter(function(x){return x.decal===3.14;}).length,ester:tExt.filter(function(x){return x.decal===3.16;}).length,esterTop:tExt.filter(function(x){return x.decal===3.17;}).length,esterDrop:tMid.filter(function(x){return x.decal===3.18;}).length,boil:tExt.filter(function(x){return x.decal===3.24;}).length,vapor:tExt.filter(function(x){return x.decal===3.22;}).length,
    mist:bwMist.filter(function(x){return x.decal===3.08;}).length,mistSoft:bwMist.filter(function(x){return x.decal===3.07;}).length,
    cw0Len:cw0.length,cw1Len:cw1.length,cwFLen:cwF.length,cwTLen:cwT.length,cwCopper:cw0.some(function(x){return col(x)==='192,106,62';}),cwBlack:cw1.some(function(x){return col(x)==='43,39,40';}),cwVapor:cwT.filter(function(x){return x.decal===3.22;}).length,
    cd0:cd0.length,cd1:cd1.length,cdB:cdB.length,cdEm:cd1.filter(function(x){return x.emissive&&x.alpha>0.5;}).length,
    cs:csI.length,csMin:+mnAll(csI).toFixed(4),edI:edI.length,edU:edU.length,edD:edD.length,edF:edF.length,edDipDown:+(mn(edD)-mn(edU)).toFixed(3),
    canvas:(function(){var c=document.querySelector('.lbw-canvas');if(!c)return null;var r=c.getBoundingClientRect();return {l:r.left,t:r.top,w:r.width,h:r.height};})()};
})()`);
report.states.boot = boot;
check('页面启动：70 个台面物件模型 + 41 个配方加载，4 个新模型与化学试剂 56 种（含冰醋酸）', boot.ready && boot.models === 70 && boot.recipes === 41 && boot.hasCw && boot.hasCd && boot.hasCs && boot.hasEd && boot.reagents === 56 && boot.glacial === 1, JSON.stringify({ models: boot.models, recipes: boot.recipes, reagents: boot.reagents, glacial: boot.glacial }));
check('目录唯一底账：chem-ethanol-acetic 对接到 HX-LAB-9 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-9' && boot.info.relation === 'exact', JSON.stringify({ card: boot.info && boot.info.card && boot.info.card.id, relation: boot.info && boot.info.relation }));
check('试管模型扩展：lift 抬升 0.085、5 块碎瓷片、沸腾气泡与 4 缕蒸气、油状酯层与下落酯滴', Math.abs(boot.lift - 0.085) < 1e-6 && boot.chips === 5 && boot.ester === 1 && boot.esterTop >= 5 && boot.esterDrop === 5 && boot.boil >= 8 && boot.vapor === 4, JSON.stringify({ lift: boot.lift, chips: boot.chips, ester: boot.ester, top: boot.esterTop, drops: boot.esterDrop, boil: boot.boil, vapor: boot.vapor }));
check('烧杯水雾模型：9 颗内壁水雾珠 + 3 团软雾', boot.mist === 9 && boot.mistSoft === 3, JSON.stringify({ mist: boot.mist, soft: boot.mistSoft }));
check('铜丝模型：红色铜丝↔黑色 CuO、外焰光晕、插入乙醇 4 缕蒸气', boot.cwCopper && boot.cwBlack && boot.cwFLen > boot.cw0Len && boot.cwTLen > boot.cw0Len && boot.cwVapor === 4, JSON.stringify({ copper: boot.cwCopper, black: boot.cwBlack, lens: [boot.cw0Len, boot.cw1Len, boot.cwFLen, boot.cwTLen], vapor: boot.cwVapor }));
check('燃烧皿/铁架台/导管模型：点亮火焰与余烬、底座落地、rig/dip/flow 差异', boot.cd1 > boot.cd0 + 2 && boot.cdEm >= 1 && boot.cdB >= 8 && boot.cs >= 8 && boot.csMin >= -0.001 && boot.edU > boot.edI && boot.edF > boot.edU && boot.edDipDown < -0.1, JSON.stringify({ cd: [boot.cd0, boot.cd1, boot.cdB, boot.cdEm], cs: [boot.cs, boot.csMin], ed: [boot.edI, boot.edU, boot.edF], dip: boot.edDipDown }));

const op = await openTask('chem-ethanol-acetic', 'bench');
check('打开乙醇、乙酸的主要性质实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-ethanol-acetic', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-9 · 完整实现', /HX-LAB-9/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z,fixed:!!o.fixed};});})()`);
report.states.layout = layout;
const lm = {}; layout.forEach((o) => { lm[o.model] = (lm[o.model] || 0) + 1; });
check('初始台面 20 件：试管架 2 + 试管 4 + 铁架台 1 + 玻璃导管 1 + 燃烧皿 1 + 烧杯 1 + 酒精灯 1 + 铜丝 1 + 碎瓷片 1 + 试剂瓶 6 + 滴瓶 1', layout.length === 20 && lm.testTubeRack === 2 && lm.testTube === 4 && lm.tubeClampStand === 1 && lm.esterDeliveryTube === 1 && lm.combustionDish === 1 && lm.beaker === 1 && lm.alcoholLamp === 1 && lm.copperWire === 1 && lm.sampleDish === 1 && lm.reagentBottle === 6 && lm.dropperBottle === 1, JSON.stringify(lm));
await shot('round36-01-ethacid-ready');

const s0 = await snap();
check('初态：11 步未完成、无现象、结果为空；①号乙酸/②号乙醇/接收管预装饱和 Na₂CO₃，反应管空，导管/铜丝/灯未用', s0.task === 'chem-ethanol-acetic' && s0.steps.length === 11 && s0.steps.every((x) => !x) && s0.phen.length === 0 && s0.result == null && Math.abs(s0.objs.tAc.level - 0.34) < 1e-6 && Math.abs(s0.objs.tOx.level - 0.32) < 1e-6 && Math.abs(s0.objs.recv.level - 0.32) < 1e-6 && s0.objs.tEst.level === 0 && !s0.objs.esterTube.rig && !s0.objs.lamp.lit && !s0.objs.wire.inFlame && !s0.objs.wire.inTube && s0.objs.combDish.liquid && !s0.objs.combDish.lit, JSON.stringify({ steps: s0.steps, phen: s0.phen, tAc: s0.objs.tAc, tEst: s0.objs.tEst, recv: s0.objs.recv }));

await wheel(-330); await shot('zoom-01-ready'); await wheel(330);

const g1 = await act('combDish', 'light', 260); const sG1 = await snap();
check('拦截：未扇闻观察乙醇直接点燃 → 警告并提示先观察色态气味', /tone-warn/.test(g1.cls) && /先扇闻/.test(g1.msg) && !sG1.objs.combDish.lit && !sG1.steps[0], JSON.stringify(g1));
const g2 = await act('lamp', 'lightLamp', 260); const sG2 = await snap();
check('拦截：未盖灭乙醇燃烧皿就点燃酒精灯 → 警告，酒精灯保持未点燃', /tone-warn/.test(g2.cls) && /先完成乙醇燃烧产物检验/.test(g2.msg) && !sG2.objs.lamp.lit, JSON.stringify(g2));
const g3 = await act('wire', 'heatWire', 260); const sG3 = await snap();
check('拦截：酒精灯未点燃就灼烧铜丝 → 警告，铜丝不进入外焰', /tone-warn/.test(g3.cls) && /先点燃酒精灯/.test(g3.msg) && !sG3.objs.wire.inFlame && !sG3.steps[1], JSON.stringify(g3));
const g4 = await act('wire', 'insertTube', 260); const sG4 = await snap();
check('拦截：铜丝未灼烧变黑就插入②号乙醇 → 警告，铜丝不入管', /tone-warn/.test(g4.cls) && /没有生成 CuO|先把它放在酒精灯外焰/.test(g4.msg) && !sG4.objs.wire.inTube && !sG4.steps[1], JSON.stringify(g4));
const g5 = await act('lamp', 'heatEster', 260); const sG5 = await snap();
check('拦截：未配反应液、未装导管就按“加热酯化” → 警告，接收管无酯层', /tone-warn/.test(g5.cls) && /配好反应液/.test(g5.msg) && !sG5.objs.recv.ester && !sG5.objs.tEst.boiling, JSON.stringify(g5));

const a1 = await act('combDish', 'observe', 260); const sA1 = await snap();
check('操作①：扇闻并观察乙醇 → 无色液体、有特殊香味、易挥发；步骤 1 仍未完成', /tone-ok/.test(a1.cls) && /无色透明液体/.test(a1.msg) && /特殊香味/.test(a1.msg) && sA1.steps[0] === false, JSON.stringify(a1));
const a2 = await act('combDish', 'light', 420); const sA2 = await snap();
check('操作①-2：点燃燃烧皿中的少量乙醇 → combDish.lit=true，淡蓝色火焰现象出现', /tone-ok/.test(a2.cls) && /淡蓝色火焰/.test(a2.msg) && sA2.objs.combDish.lit && sA2.phen.some((p) => /combDish:.*淡蓝色火焰/.test(p)), JSON.stringify({ msg: a2.msg, phen: sA2.phen }));
await shot('round36-02-ethanol-flame');
const g6 = await act('combDish', 'putOut', 260); const sG6 = await snap();
check('拦截：未罩干冷烧杯/未验 CO₂ 就盖灭 → 警告，乙醇继续燃烧', /tone-warn/.test(g6.cls) && /先.*干冷烧杯/.test(g6.msg) && sG6.objs.combDish.lit && !sG6.objs.combDish.burned, JSON.stringify(g6));
const dLime0 = await drag('b_caoh2', 'beaker'); const sL0 = await snap();
check('拦截：未罩干冷烧杯收集水雾就把澄清石灰水滴入烧杯 → 警告并回原位，烧杯不变浑浊', /tone-warn/.test(dLime0.cls) && /先点燃乙醇并用干冷烧杯/.test(dLime0.msg) && !sL0.objs.beaker.turbid && Math.abs(sL0.pos.b_caoh2.x - 0.11) < 0.01, JSON.stringify({ msg: dLime0.msg, cls: dLime0.cls, pos: sL0.pos.b_caoh2 }));

const a3 = await act('combDish', 'cover', 520); const sA3 = await snap();
check('操作①-3：干冷烧杯罩在火焰上方 → 内壁出现水雾（beaker.mist 启动动画）', /tone-ok/.test(a3.cls) && /水雾/.test(a3.msg) && sA3.objs.beaker.mist && sA3.objs.beaker.mistAt != null && sA3.objs.beaker.mistDur === 1.1 && sA3.phen.some((p) => /beaker:.*水雾/.test(p)), JSON.stringify({ msg: a3.msg, beaker: sA3.objs.beaker, phen: sA3.phen }));
await shot('round36-03-beaker-mist');

const dLime = await drag('b_caoh2', 'beaker'); const sL1 = await snap();
check('真实拖放①：澄清石灰水瓶拖入干冷烧杯 → 石灰水变浑浊（CO₂），液面回落，瓶回原位，步骤 1 未完成（待盖灭）', /tone-ok/.test(dLime.cls) && /变浑浊/.test(dLime.msg) && sLimeOk(sL1), JSON.stringify({ msg: dLime.msg, beaker: sL1.objs.beaker, pos: sL1.pos.b_caoh2, steps: sL1.steps }));
function sLimeOk(s) { return s.objs.beaker.turbid && s.objs.beaker.level === 0.18 && s.objs.beaker.turbidAt != null && s.objs.beaker.turbidDur === 1.3 && Math.abs(s.pos.b_caoh2.x - 0.11) < 0.01 && s.steps[0] === false; }
const a4 = await act('combDish', 'putOut', 420); const sA4 = await snap();
check('操作①-4：用玻璃片盖灭乙醇 → 燃烧停止、burned=true，步骤 1 完成，步骤 2 未完成', /tone-ok/.test(a4.cls) && /盖灭/.test(a4.msg) && !sA4.objs.combDish.lit && sA4.objs.combDish.burned && sA4.steps[0] === true && sA4.steps[1] === false && sA4.phen.some((p) => /combDish:.*产物检验完成/.test(p)), JSON.stringify({ msg: a4.msg, comb: sA4.objs.combDish, steps: sA4.steps, phen: sA4.phen }));
await shot('round36-04-combustion-done');

const l1 = await act('lamp', 'lightLamp', 360); const sLamp1 = await snap();
check('操作②-1：点燃酒精灯（外焰加热）→ lamp.lit=true', /tone-ok/.test(l1.cls) && /外焰/.test(l1.msg) && sLamp1.objs.lamp.lit, JSON.stringify(l1));
const w1 = await act('wire', 'heatWire', 520); const sW1 = await snap();
check('操作②-2：螺旋铜丝在酒精灯外焰灼烧 → 铜丝移到外焰（lamp.x−0.08）、抬高 0.14、表面变黑（oxidized=true）', /tone-ok/.test(w1.cls) && /变黑/.test(w1.msg) && sW1.objs.wire.inFlame && sW1.objs.wire.oxidized === true && sW1.objs.wire.raiseY === 0.14 && Math.abs(sW1.pos.wire.x - (sW1.pos.lamp.x - 0.08)) < 0.004 && sW1.phen.some((p) => /wire:.*变黑/.test(p)) && sW1.steps[1] === false, JSON.stringify({ msg: w1.msg, wire: sW1.objs.wire, pos: { wire: sW1.pos.wire, lamp: sW1.pos.lamp }, phen: sW1.phen }));
await shot('round36-05-copper-flame');

const dCu1 = await drag('wire', 'tOx'); const sW2 = await snap();
check('真实拖放②：灼烧变黑的铜丝拖入②号乙醇试管 → 由黑变红（oxidized 过渡到 false）、液面下移 0.058、产生蒸气与漩涡，步骤 2 未完成（需 2 次）', /tone-ok/.test(dCu1.cls) && /由黑变红/.test(dCu1.msg) && /乙醛/.test(dCu1.msg) && sW2.objs.wire.inTube && !sW2.objs.wire.inFlame && sW2.objs.wire.oxidized === false && sW2.objs.wire.vapor && sW2.objs.wire.raiseY === 0.058 && sW2.objs.wire.oxidizedFrom === true && sW2.objs.wire.oxidizedAt != null && sW2.objs.wire.oxidizedDur === 0.8 && Math.abs(sW2.pos.wire.x - (sW2.pos.tOx.x - 0.08)) < 0.004 && sW2.objs.tOx.swirlAt != null && sW2.steps[1] === false && sW2.phen.some((p) => /wire:.*由黑变红/.test(p)), JSON.stringify({ msg: dCu1.msg, wire: sW2.objs.wire, tOx: sW2.objs.tOx, pos: sW2.pos.wire, steps: sW2.steps }));
await shot('round36-06-copper-in-ethanol');
await wheel(-330); await shot('zoom-02-copper-tube'); await wheel(330);

const tw1 = await act('wire', 'takeWire', 360); const sW3 = await snap();
check('操作②-3：夹出铜丝放回台面 → 表面已变回红色铜、wire.inTube=false 并回原位', /tone-ok/.test(tw1.cls) && /夹出/.test(tw1.msg) && !sW3.objs.wire.inTube && sW3.objs.wire.oxidized === false && sW3.objs.wire.raiseY == null && Math.abs(sW3.pos.wire.x + 0.14) < 0.01 && sW3.steps[1] === false, JSON.stringify({ msg: tw1.msg, wire: sW3.objs.wire, pos: sW3.pos.wire, steps: sW3.steps }));

const w2 = await act('wire', 'heatWire', 420);
const dCu2 = await drag('wire', 'tOx'); const sW4 = await snap();
const blank = await blankPoint(); report.states.blank = blank;
const bW = await dragTo('wire', blank); const sW5 = await snap();
check('真实空白落点：把插入②号乙醇的铜丝拖到空白台面 → 夹出并留在落点、不回原位、保持红色；反复 2 次后步骤 2 完成', /tone-warn/.test(bW.cls) === false && /夹出/.test(bW.msg) && !sW5.objs.wire.inTube && sW5.objs.wire.oxidized === false && sW5.steps[1] === true && sW5.steps[2] === false && sW5.phen.some((p) => /tOx:.*反复 2 次/.test(p)) && (Math.abs(sW5.pos.wire.x - sW5.pos.tOx.x) > 0.02 || Math.abs(sW5.pos.wire.z - sW5.pos.tOx.z) > 0.02) && Math.abs(sW5.pos.wire.x + 0.14) > 0.02, JSON.stringify({ msg: bW.msg, cls: bW.cls, wire: sW5.objs.wire, pos: sW5.pos.wire, steps: sW5.steps, phen: sW5.phen }));
await shot('round36-07-copper-blank-drop');
await evaluate(`LabBenchWork.act('wire','takeWire'); true`); await sleep(300);
const sW6 = await snap();
check('铜丝归位：台面空白处铜丝通过 takeWire 复位到 x=−0.14，循环次数保持 2 次', Math.abs(sW6.pos.wire.x + 0.14) < 0.01 && sW6.steps[1] === true, JSON.stringify(sW6.pos.wire));

const dNa0 = await drag('b_na2co3', 'tAc'); const sNa0 = await snap();
check('拦截：未滴紫色石蕊先加饱和 Na₂CO₃ 到①号乙酸 → 警告并回原位，不产生气泡', /tone-warn/.test(dNa0.cls) && /先用紫色石蕊/.test(dNa0.msg) && !sNa0.objs.tAc.gas && Math.abs(sNa0.pos.b_na2co3.x + 0.04) < 0.01 && sNa0.steps[2] === false, JSON.stringify({ msg: dNa0.msg, cls: dNa0.cls, gas: sNa0.objs.tAc.gas, pos: sNa0.pos.b_na2co3 }));
const dLit = await drag('b_litmus', 'tAc'); const sAc1 = await snap();
check('真实拖放③：紫色石蕊试液滴入①号乙酸试管 → 溶液变红（212,78,92），步骤 3 未完成', /tone-ok/.test(dLit.cls) && /变红/.test(dLit.msg) && sAc1.objs.tAc.liquidColor && sAc1.objs.tAc.liquidColor.join() === '212,78,92' && sAc1.objs.tAc.liquidAt != null && sAc1.objs.tAc.liquidDur === 0.8 && sAc1.steps[2] === false && sAc1.phen.some((p) => /tAc:.*石蕊变红/.test(p)), JSON.stringify({ msg: dLit.msg, tAc: sAc1.objs.tAc, phen: sAc1.phen }));
const dNa1 = await drag('b_na2co3', 'tAc'); const sAc2 = await snap();
check('真实拖放④：饱和 Na₂CO₃ 溶液加入①号乙酸 → 产生大量气泡（gasAt/gasIntensity=1.35），溶液变浅，步骤 3 完成', /tone-ok/.test(dNa1.cls) && /大量气泡/.test(dNa1.msg) && sAc2.objs.tAc.gas && sAc2.objs.tAc.gasAt != null && sAc2.objs.tAc.gasDur === 2.7 && sAc2.objs.tAc.gasIntensity === 1.35 && sAc2.objs.tAc.liquidColor.join() === '218,224,214' && sAc2.steps[2] === true && sAc2.steps[3] === false && sAc2.phen.some((p) => /tAc:.*气泡/.test(p)), JSON.stringify({ msg: dNa1.msg, tAc: sAc2.objs.tAc, steps: sAc2.steps, phen: sAc2.phen }));
await shot('round36-08-acid-gas');

const dGl0 = await drag('b_glacial', 'tEst'); const sE0 = await snap();
check('拦截：酯化加料顺序错误（先冰醋酸）→ 警告正确顺序，反应管仍空，瓶回原位', /tone-warn/.test(dGl0.cls) && /加料顺序不对/.test(dGl0.msg) && /先加入「乙醇」/.test(dGl0.msg) && sE0.objs.tEst.level === 0 && !sE0.objs.tEst.chips && Math.abs(sE0.pos.b_glacial.x + 0.34) < 0.01 && sE0.steps[3] === false, JSON.stringify({ msg: dGl0.msg, tEst: sE0.objs.tEst, pos: sE0.pos.b_glacial }));
const dEt = await drag('b_ethanol', 'tEst'); const sE1 = await snap();
check('真实拖放⑤：乙醇瓶拖入酯化反应管 → 液面 0.26，步骤 4 完成', /tone-ok/.test(dEt.cls) && /乙醇/.test(dEt.msg) && sE1.objs.tEst.level === 0.26 && sE1.steps[3] === true && sE1.steps[4] === false && Math.abs(sE1.pos.b_ethanol.x + 0.64) < 0.01, JSON.stringify({ msg: dEt.msg, level: sE1.objs.tEst.level, steps: sE1.steps, pos: sE1.pos.b_ethanol }));
const dH0 = await drag('b_h2so4c', 'tEst'); const sE2 = await snap();
check('拦截：未加碎瓷片先加浓硫酸 → 警告应先加碎瓷片，液面保持 0.26', /tone-warn/.test(dH0.cls) && /应先加入「碎瓷片」/.test(dH0.msg) && sE2.objs.tEst.level === 0.26 && !sE2.objs.tEst.chips && sE2.steps[4] === false, JSON.stringify({ msg: dH0.msg, tEst: { level: sE2.objs.tEst.level, chips: sE2.objs.tEst.chips } }));
const dCh = await drag('chips', 'tEst'); const sE3 = await snap();
check('真实拖放⑥：碎瓷片拖入酯化反应管 → chips=true、碎瓷片表面皿 taken 减少，步骤 5 完成', /tone-ok/.test(dCh.cls) && /碎瓷片/.test(dCh.msg) && /暴沸/.test(dCh.msg) && sE3.objs.tEst.chips && sE3.objs.tEst.level === 0.26 && sE3.objs.chips.taken && sE3.objs.chips.takenAt != null && sE3.steps[4] === true && sE3.steps[5] === false && Math.abs(sE3.pos.chips.x - 0.36) < 0.01, JSON.stringify({ msg: dCh.msg, tEst: { chips: sE3.objs.tEst.chips, level: sE3.objs.tEst.level }, chips: sE3.objs.chips, steps: sE3.steps }));
const dH1 = await drag('b_h2so4c', 'tEst'); const sE4 = await snap();
check('真实拖放⑦：浓硫酸瓶拖入酯化反应管 → 液面 0.34，浓硫酸瓶液面下降，步骤 6 完成', /tone-ok/.test(dH1.cls) && /缓慢加入浓硫酸/.test(dH1.msg) && sE4.objs.tEst.level === 0.34 && sE4.objs.b_h2so4c.level < 0.64 && sE4.steps[5] === true && sE4.steps[6] === false && Math.abs(sE4.pos.b_h2so4c.x + 0.19) < 0.01, JSON.stringify({ msg: dH1.msg, tEst: sE4.objs.tEst.level, h2: sE4.objs.b_h2so4c.level, steps: sE4.steps }));
const dAce = await drag('b_acetic', 'tEst'); const sE5 = await snap();
check('拦截：把 0.1 mol·L⁻¹ 乙酸溶液倒进酯化反应管 → 警告应使用冰醋酸（≥99%），瓶回原位，步骤 7 未完成', /tone-warn/.test(dAce.cls) && /冰醋酸/.test(dAce.msg) && sE5.objs.tEst.level === 0.34 && sE5.steps[6] === false && Math.abs(sE5.pos.b_acetic.x + 0.49) < 0.01, JSON.stringify({ msg: dAce.msg, pos: sE5.pos.b_acetic, steps: sE5.steps }));
const dGl1 = await drag('b_glacial', 'tEst'); const sE6 = await snap();
check('真实拖放⑧：冰醋酸瓶拖入酯化反应管 → 液面 0.42，反应液配好（4/4），步骤 7 完成', /tone-ok/.test(dGl1.cls) && /冰醋酸/.test(dGl1.msg) && /4\/4/.test(dGl1.msg) && sE6.objs.tEst.level === 0.42 && sE6.steps[6] === true && sE6.steps[7] === false && Math.abs(sE6.pos.b_glacial.x + 0.34) < 0.01, JSON.stringify({ msg: dGl1.msg, level: sE6.objs.tEst.level, steps: sE6.steps }));
await shot('round36-09-stage4');

const dTube = await drag('esterTube', 'tEst'); const sM0 = await snap();
check('真实拖放⑨：带橡胶塞的玻璃导管拖到反应管口 → rig=true、dip=false、吸附到反应管坐标并固定，步骤 8 完成', /tone-ok/.test(dTube.cls) && /安装到反应管口/.test(dTube.msg) && sM0.objs.esterTube.rig && !sM0.objs.esterTube.dip && Math.abs(sM0.pos.esterTube.x - sM0.pos.tEst.x) < 0.002 && Math.abs(sM0.pos.esterTube.z - sM0.pos.tEst.z) < 0.002 && sM0.pos.esterTube.fixed && sM0.steps[7] === true && sM0.steps[8] === false, JSON.stringify({ msg: dTube.msg, tube: sM0.objs.esterTube, pos: { tube: sM0.pos.esterTube, tEst: sM0.pos.tEst }, steps: sM0.steps }));
await shot('round36-10-delivery-mounted');
await wheel(-330); await shot('zoom-03-mounted'); await wheel(330);

const dip0 = await act('esterTube', 'dip', 260); const sD0 = await snap();
check('错误示范：导管口浸入饱和 Na₂CO₃ 液面下 → 警告倒吸危险，dip=true', /tone-bad/.test(dip0.cls) && /倒吸/.test(dip0.msg) && sD0.objs.esterTube.dip && sD0.phen.some((p) => /esterTube:.*倒吸/.test(p)), JSON.stringify({ msg: dip0.msg, cls: dip0.cls, dip: sD0.objs.esterTube.dip, phen: sD0.phen }));
const heatBad = await act('lamp', 'heatEster', 300); const sD1 = await snap();
check('安全拦截：导管口浸在液面下时按加热 → 拒绝（倒吸警告），不加热、无油层，步骤 9 未完成', /tone-bad/.test(heatBad.cls) && /倒吸/.test(heatBad.msg) && !sD1.objs.tEst.boiling && !sD1.objs.recv.ester && sD1.steps[8] === false, JSON.stringify({ msg: heatBad.msg, cls: heatBad.cls, steps: sD1.steps }));
const up0 = await act('esterTube', 'up', 260); const sD2 = await snap();
check('纠正导管位置：导管口置于液面上方 → dip=false，倒吸警告消失，出现防倒吸正常提示', /tone-ok/.test(up0.cls) && /液面上方/.test(up0.msg) && !sD2.objs.esterTube.dip && !sD2.phen.some((p) => /导管口浸入液面下/.test(p)) && sD2.phen.some((p) => /防倒吸/.test(p)), JSON.stringify({ msg: up0.msg, dip: sD2.objs.esterTube.dip, phen: sD2.phen }));

const heat0 = await act('lamp', 'heatEster', 520); const sH0 = await snap();
check('操作⑨-1：点燃/移动酒精灯到反应管下方加热 → lamp 坐标=反应管、tEst.boiling=true、导管 flowing、接收管开始生成油状酯层（esterAt/esterDur=3.4），步骤 9 完成', /tone-ok/.test(heat0.cls) && /油状乙酸乙酯层/.test(heat0.msg) && /果香味/.test(heat0.msg) && sH0.objs.lamp.lit && Math.abs(sH0.pos.lamp.x - sH0.pos.tEst.x) < 0.004 && Math.abs(sH0.pos.lamp.z - sH0.pos.tEst.z) < 0.004 && sH0.objs.tEst.boiling && sH0.objs.tEst.boilAt != null && sH0.objs.tEst.boilDur === 1.4 && sH0.objs.esterTube.flow && sH0.objs.recv.ester && sH0.objs.recv.esterAt != null && sH0.objs.recv.esterDur === 3.4 && sH0.steps[8] === true && sH0.steps[9] === false && sH0.phen.some((p) => /tEst:.*沸腾/.test(p)) && sH0.phen.some((p) => /recv:.*油状乙酸乙酯层/.test(p)), JSON.stringify({ msg: heat0.msg, lamp: sH0.objs.lamp, tEst: sH0.objs.tEst, tube: sH0.objs.esterTube, recv: sH0.objs.recv, pos: { lamp: sH0.pos.lamp, tEst: sH0.pos.tEst }, steps: sH0.steps, phen: sH0.phen }));
await shot('round36-11-heat-mid');
await wheel(-330); await shot('zoom-04-heat-mid'); await wheel(330);
await sleep(3800);
const sH1 = await snap();
check('操作⑨-2：加热 4 秒后接收管油状酯层稳定（ester 仍为 true、esterAt/Dur 保留），反应管沸腾与导管流动持续', sH1.objs.recv.ester && sH1.objs.recv.esterDur === 3.4 && sH1.objs.tEst.boiling && sH1.objs.esterTube.flow && sH1.objs.lamp.lit && sH1.steps[8] === true && sH1.steps[9] === false, JSON.stringify({ recv: sH1.objs.recv, tEst: sH1.objs.tEst, steps: sH1.steps }));
await shot('round36-12-heat-done');
await wheel(-330); await shot('zoom-05-heat-done'); await wheel(330);

const tidy0 = await act('tEst', 'tidy', 900); const sT = await snap();
check('操作⑩：整理台面 → 熄灭酒精灯、停止沸腾与导管流动并回原位，试剂瓶/铜丝/碎瓷片/燃烧皿/烧杯归位；保留碎瓷片与接收管酯层，步骤 10 完成', /tone-ok/.test(tidy0.cls) && /熄灭酒精灯/.test(tidy0.msg) && !sT.objs.lamp.lit && Math.abs(sT.pos.lamp.x - 0.18) < 0.01 && Math.abs(sT.pos.lamp.z - 0.20) < 0.01 && !sT.objs.tEst.boiling && !sT.objs.esterTube.flow && sT.objs.tEst.chips && sT.objs.recv.ester && sT.steps[9] === true && sT.steps[10] === false && sT.phen.some((p) => /tEst:.*整理完毕/.test(p)) && Math.abs(sT.pos.wire.x + 0.14) < 0.01 && Math.abs(sT.pos.chips.x - 0.36) < 0.01 && Math.abs(sT.pos.beaker.x + 0.42) < 0.01 && Math.abs(sT.pos.combDish.x + 0.62) < 0.01 && Math.abs(sT.pos.b_ethanol.x + 0.64) < 0.01 && Math.abs(sT.pos.b_glacial.x + 0.34) < 0.01 && Math.abs(sT.pos.b_h2so4c.x + 0.19) < 0.01 && Math.abs(sT.pos.b_na2co3.x + 0.04) < 0.01 && Math.abs(sT.pos.b_caoh2.x - 0.11) < 0.01 && Math.abs(sT.pos.b_litmus.x - 0.26) < 0.01 && Math.abs(sT.pos.b_acetic.x + 0.49) < 0.01, JSON.stringify({ msg: tidy0.msg, objs: { lamp: sT.objs.lamp, tEst: sT.objs.tEst, tube: sT.objs.esterTube, recv: sT.objs.recv }, pos: sT.pos, steps: sT.steps, phen: sT.phen }));
await shot('round36-13-tidy-final');

const res = sT.result; report.states.result = res;
check('终态结论：8 行结论覆盖乙醇燃烧、铜丝催化氧化、乙酸酸性、酯化加料/导管/油层、Na₂CO₃ 作用、易错点与方程式', res && res.ok && res.lines.length === 8 && /C₂H₅OH\+3O₂/.test(res.sum) && /2Cu\+O₂/.test(res.sum) && /CH₃CHO/.test(res.sum) && /乙酸酸性强于碳酸/.test(res.sum) && /导管口在饱和 Na₂CO₃ 液面上方/.test(res.sum) && /CH₃COOC₂H₅/.test(res.sum) && /不能用 NaOH/.test(res.sum) && /碎瓷片/.test(res.sum) && /铜丝作催化剂/.test(res.sum), JSON.stringify(res && { lines: res.lines.length, sum: res.sum }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusionTitle:p.conclusion?p.conclusion.title:'',conclusionLines:p.conclusion?(p.conclusion.lines||[]).join(' '):'',ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;}),open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, ops: nb.ops, conclusionTitle: nb.conclusionTitle, phen: nb.phen, steps: nb.steps };
check('记入实验记录本：目录卡 HX-LAB-9（exact）、11 步全完成、现象与操作时间线及 8 行结论齐全', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-9' && nb.catalog.relation === 'exact' && nb.steps.length === 11 && nb.steps.every(Boolean) && nb.ops >= 25 && nb.phen && nb.phen.join(' ').includes('淡蓝色火焰') && nb.phen.join(' ').includes('先变黑后变红') && nb.phen.join(' ').includes('油状乙酸乙酯层') && nb.conclusionLines.includes('C₂H₅OH + 3O₂') && nb.conclusionLines.includes('CH₃COOC₂H₅') && nb.conclusionLines.includes('2CH₃COOH + Na₂CO₃'), JSON.stringify(report.states.nb));
await shot('round36-14-notebook');

await evaluate(`try { LabBenchNotebookView.close(); } catch(e){} try { LabBenchWork.select(null); } catch(e){} true`);
await sleep(300);
await moveMouse(1240, 730);
const hide = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="recv"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),bg:c.backgroundColor};})()`);
const rc = await evaluate(`LabBenchWork.center('recv')`);
await moveMouse(rc.x, rc.y);
await sleep(240);
const hov = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="recv"]');if(!e)return null;var c=getComputedStyle(e);return {display:c.display,on:e.classList.contains('on'),text:e.textContent,bg:c.backgroundColor,border:c.borderTopColor};})()`);
check('注释悬浮：接收管注释默认隐藏；光标悬浮后显示名称与“油状乙酸乙酯层（果香味）”，底色透明不遮挡台面', hide && hide.display === 'none' && !hide.on && hov && hov.on && hov.display === 'block' && /接收管/.test(hov.text) && /油状乙酸乙酯层/.test(hov.text) && /果香味/.test(hov.text) && hov.bg === 'rgba(0, 0, 0, 0)', JSON.stringify({ hide, hov }));
await shot('round36-15-hover-recv');
await moveMouse(1240, 730);
const hide2 = await evaluate(`(function(){var e=document.querySelector('.lbw-tag[data-tag="recv"]');return e?e.style.display+'|'+e.classList.contains('on'):'missing';})()`);
check('光标移出接收管 → 注释重新隐藏', hide2 && hide2.startsWith('none|false'), hide2);

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round36-ethacid-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
