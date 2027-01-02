import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round38-hx15-s2'));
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
const PORT = 12455 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem38-' + Date.now());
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
  await sleep(560);
  return evaluate(`(function(){var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`);
};
const dragNote = async (fromUid, to) => {
  const p2 = await evaluate(`(function(){var c=LabBenchWork.center('${to}');return c;})()`);
  if (!p2) throw new Error('missing target center ' + to);
  return dragTo(fromUid, p2);
};

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 240) => { await moveMouse(1240, 730); const r = await evaluate(`(function(){LabBenchWork.select('${uid}');LabBenchWork.act('${uid}','${id}');var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`); await sleep(wait); return r; };
const snap = async () => evaluate(`(function(){
  var s=LabBenchWork.state();
  function d(u){return LabBenchWork.objData(u)||{};}
  var ids=['beaker','power','ammeter','paper','el_pos','el_neg','b_cucl2'];
  var o={};
  ids.forEach(function(u){var x=d(u), h={}; for(var k in x) h[k]=x[k]; o[u]=h;});
  var pos={};
  s.objects.forEach(function(x){pos[x.uid]={x:x.x,z:x.z};});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),sel:s.sel,recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,readouts:s.readouts||[],objs:o,pos:pos};
})()`);
const badge = async () => evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
const reads = async () => evaluate(`(function(){return Array.prototype.map.call(document.querySelectorAll('#lbwReads .lbw-read'),function(x){return {label:x.children[0]?x.children[0].textContent:'',value:x.children[1]?x.children[1].textContent:''};});})()`);
const toastOf = async () => evaluate(`(function(){var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var mm=LabBenchModels.get('meterBox');
  var m0=mm.build({kind:'A',angle:0},1,true), m32=mm.build({kind:'A',angle:32},1,true);
  var info=LabBenchCatalog.info('chem-bench-electrolysis');
  var card=window.LAB_CATALOG && LAB_CATALOG.labs ? LAB_CATALOG.labs.filter(function(x){return x.id==='HX-LAB-15';})[0] : null;
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,
    info:info, cardSafety:card?card.safety:'', cardNote:card&&card.bench3d?card.bench3d.note:'',
    meter0:m0.length, meter32:m32.length, meterDiff:JSON.stringify(m0)!==JSON.stringify(m32)};
})()`);
report.states.boot = boot;
check('页面启动：70 模型 / 43 配方；HX-LAB-15 映射 exact', boot.ready && boot.models === 70 && boot.recipes === 43 && boot.info && boot.info.card && boot.info.card.id === 'HX-LAB-15' && boot.info.relation === 'exact', JSON.stringify({ models: boot.models, recipes: boot.recipes, relation: boot.info && boot.info.relation }));
check('目录卡 HX-LAB-15 safety 已从配方回填（重金属废液 / NaOH / 通风）且 note 含电流表与断电观察', /重金属废液/.test(boot.cardSafety) && /NaOH/.test(boot.cardSafety) && /通风/.test(boot.cardSafety) && /电流表/.test(boot.cardNote) && /断开电源/.test(boot.cardNote), JSON.stringify({ safety: boot.cardSafety.slice(0, 60), note: boot.cardNote.slice(0, 80) }));
check('电流表模型 meterBox 可构建，0° 与 0.32 A 指针位不同', boot.meter0 > 0 && boot.meter32 > 0 && boot.meterDiff, JSON.stringify({ m0: boot.meter0, m32: boot.meter32, diff: boot.meterDiff }));

const opened = await openTask('chem-bench-electrolysis', 'bench');
check('打开电解氯化铜溶液实验台（化学中央台）', opened && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-electrolysis', await evaluate(`LabBenchWork.state().task`));
const badgeText = await badge();
report.states.badge = badgeText;
check('右侧实验便签显示 HX-LAB-15 完整实现徽标', /HX-LAB-15/.test(badgeText) && /电解氯化铜溶液/.test(badgeText) && /完整实现/.test(badgeText), badgeText);
await shot('round38-01-hx15-ready');
let s0 = await snap(); const r0 = await reads();
report.states.init = { steps: s0.steps, power: s0.objs.power, ammeter: s0.objs.ammeter, readouts: r0 };
check('初态：串联电流表存在（kind=A，指针 0°），读数 0.00 A（断开），6 步未开始', s0.objs.ammeter && s0.objs.ammeter.kind === 'A' && s0.objs.ammeter.angle === 0 && r0.some(x => /电流表/.test(x.label) && /0\.00 A/.test(x.value)) && s0.steps.filter(Boolean).length === 0, JSON.stringify({ am: s0.objs.ammeter, readouts: r0 }));

const pour = await act('b_cucl2', 'pour', 320);
let s1 = await snap();
check('倒入 CuCl₂ 溶液：蓝绿色 [58,142,178]、液位 0.55、步骤 1 完成', pour && /倒入/.test(pour.msg) && s1.objs.beaker.contents && s1.objs.beaker.contents[0] === 'cucl2' && s1.objs.beaker.liquidColor.join() === '58,142,178' && s1.objs.beaker.level === 0.55 && s1.steps[0] === true, JSON.stringify({ color: s1.objs.beaker.liquidColor, level: s1.objs.beaker.level, steps: s1.steps }));
await act('el_pos', 'insert', 260);
await act('el_neg', 'insert', 280);
let s2 = await snap();
check('两根石墨电极插入：阳极 x−0.042 红夹、阴极 x+0.042 黑夹，步骤 2 完成', s2.objs.el_pos.in && s2.objs.el_neg.in && Math.abs(s2.pos.el_pos.x - (s2.pos.beaker.x - 0.042)) < 0.002 && Math.abs(s2.pos.el_neg.x - (s2.pos.beaker.x + 0.042)) < 0.002 && s2.objs.el_pos.lead.join() === '196,62,52' && s2.objs.el_neg.lead.join() === '34,38,42' && s2.steps[1] === true, JSON.stringify({ pos: s2.pos.el_pos, neg: s2.pos.el_neg, beaker: s2.pos.beaker }));
await shot('round38-02-rods-inserted');

const on = await act('power', 'toggle', 1300);
let s3 = await snap(); const r3 = await reads();
report.states.running = { steps: s3.steps, power: s3.objs.power, ammeter: s3.objs.ammeter, phen: s3.phen, readouts: r3 };
check('接通电源：电流表 32°（0.32 A）、两极现象与蓝色变浅、步骤 3 完成、通电时 result 为空', s3.objs.power.on === true && s3.objs.ammeter.angle === 32 && r3.some(x => /电流表/.test(x.label) && x.value === '0.32 A') && s3.objs.el_pos.bubbles === true && s3.objs.el_neg.coated === true && s3.objs.beaker.liquidColor[0] === 198 && s3.steps[2] === true && s3.result === null && s3.phen.some(p => /ammeter:.*0\.32 A/.test(p)), JSON.stringify({ am: s3.objs.ammeter, readouts: r3, result: s3.result }));
await shot('round38-03-running-ammeter');

const takeOn = await act('el_neg', 'takeOut', 260);
let s4 = await snap();
const insOn = await act('el_pos', 'insert', 260);
let s5 = await snap();
check('通电时取/插电极均被拦截：warn、电极仍在溶液、电源与铜层/气泡状态不复位', /断开电源/.test(takeOn.msg) && /断开电源/.test(insOn.msg) && s4.objs.el_neg.in === true && s4.objs.power.on === true && s4.objs.el_neg.coated === true && s4.objs.el_pos.bubbles === true && s5.objs.el_pos.in === true, JSON.stringify({ take: takeOn.msg, ins: insOn.msg, in: s5.objs.el_pos.in }));

const paperBeaker = await dragNote('paper', 'beaker');
let s6 = await snap();
report.states.paperBeaker = { toast: paperBeaker, paper: s6.objs.paper, pos: s6.pos.paper, steps: s6.steps };
check('试纸拖入烧杯被拦截：warn 提示不接触溶液，试纸未变蓝、未标记检验、纸仍湿并弹回原位，步骤 4 未完成', /不得接触|伸入溶液/.test(paperBeaker.msg) && s6.objs.paper.blue === false && s6.objs.paper.wet === true && s6.steps[3] === false && Math.abs(s6.pos.paper.x - 0.68) < 0.01 && Math.abs(s6.pos.paper.z - 0.27) < 0.01, JSON.stringify(report.states.paperBeaker));
await shot('round38-04-paper-beaker-blocked');

const off1 = await act('power', 'toggle', 1200);
let s7 = await snap(); const r7 = await reads();
report.states.offBeforeTest = { steps: s7.steps, power: s7.objs.power, ammeter: s7.objs.ammeter, readouts: r7, result: s7.result };
check('先断电未检验：电流表回 0° / 0.00 A、气泡停止、铜层保留、步骤 5 未完成、result 仍为空', off1 && s7.objs.power.on === false && s7.objs.ammeter.angle === 0 && s7.objs.el_pos.bubbles === false && s7.objs.el_neg.coated === true && r7.some(x => /电流表/.test(x.label) && /0\.00 A/.test(x.value)) && s7.steps[4] === false && s7.result === null, JSON.stringify({ am: s7.objs.ammeter, steps: s7.steps, result: s7.result }));
await shot('round38-05-off-copper-observed');

const offTest = await dragNote('paper', 'el_pos');
let s8 = await snap();
check('断电后拖试纸到阳极被拦截：warn 提示先接通电源，试纸未变蓝、步骤 4 未完成', /没有接通电源|先接通/.test(offTest.msg) && s8.objs.paper.blue === false && s8.steps[3] === false, JSON.stringify({ toast: offTest.msg, blue: s8.objs.paper.blue }));

await act('power', 'toggle', 900);
const testDrop = await dragNote('paper', 'el_pos');
await sleep(900);
let s9 = await snap();
report.states.tested = { toast: testDrop, paper: s9.objs.paper, pos: s9.pos.paper, posAnode: s9.pos.el_pos, steps: s9.steps, phen: s9.phen };
check('重新接通后拖试纸到阳极上方：试纸变蓝、移到阳极左侧、步骤 4 完成，现象含 Cl₂', /变蓝|Cl₂/.test(testDrop.msg) && s9.objs.paper.blue === true && typeof s9.objs.paper.blueAt === 'number' && s9.pos.paper.x < s9.pos.el_pos.x && s9.steps[3] === true && s9.phen.some(p => /Cl₂/.test(p) && /试纸/.test(p)), JSON.stringify({ toast: testDrop.msg, paper: s9.objs.paper, steps: s9.steps }));
await shot('round38-06-paper-blue', 1400);

const off2 = await act('power', 'toggle', 1000);
let s10 = await snap();
report.states.final = { steps: s10.steps, ammeter: s10.objs.ammeter, readouts: s10.readouts, phen: s10.phen, result: s10.result };
check('检验后断开电源：电流表回零 0.00 A、气泡停止、铜层保留、步骤 5 完成、result 可生成且含 0.32 A / 0.00 A', off2 && s10.objs.power.on === false && s10.objs.ammeter.angle === 0 && s10.objs.el_pos.bubbles === false && s10.objs.el_neg.coated === true && s10.steps[4] === true && s10.result && /0\.32 A/.test(s10.result.sum) && /0\.00 A/.test(s10.result.sum) && s10.phen.some(p => /ammeter:.*回零/.test(p)), JSON.stringify({ steps: s10.steps, am: s10.objs.ammeter, sum: s10.result && s10.result.sum.slice(0, 90) }));
await shot('round38-07-final-off');

await evaluate(`LabBenchWork.record(); true`);
await sleep(950);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,conclusion:p.conclusion,phen:p.phenomena,open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, conclusion: nb.conclusion, open: nb.open };
const cl = nb.conclusion && nb.conclusion.lines ? nb.conclusion.lines.join(' ') : '';
check('记入实验记录本：HX-LAB-15 exact、结论含电流表 0.32 A / 回零 0.00 A / 电极反应 / 总反应', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-15' && nb.catalog.relation === 'exact' && /0\.32 A/.test(cl) && /0\.00 A/.test(cl) && /Cu²⁺ \+ 2e⁻ = Cu/.test(cl) && /Cu \+ Cl₂↑/.test(cl) && /淀粉碘化钾/.test(cl), JSON.stringify(report.states.nb));
await shot('round38-08-notebook');

const allDone = await evaluate(`LabBenchWork.state().steps.every(function(x){return x.done;})`);
check('六步全部完成（步骤 6/6）', allDone === true, String(allDone));

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round38-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
