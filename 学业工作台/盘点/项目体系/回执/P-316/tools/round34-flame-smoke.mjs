import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round34-flame'));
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
const PORT = 12280 + Math.floor(Math.random() * 35);
const PROFILE = path.join(os.tmpdir(), 'edge-chem34-' + Date.now());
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
const drag = async (fromUid, toUid) => {
  const p1 = await evaluate(`LabBenchWork.center('${fromUid}')`);
  const p2 = await evaluate(`LabBenchWork.center('${toUid}')`);
  if (!p1 || !p2) throw new Error('missing center ' + fromUid + '→' + toUid);
  await moveMouse(p1.x, p1.y);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: Math.round(p1.x), y: Math.round(p1.y), button: 'left', buttons: 1, clickCount: 1 });
  await sleep(90);
  for (let i = 1; i <= 10; i++) {
    const x = p1.x + (p2.x - p1.x) * i / 10, y = p1.y + (p2.y - p1.y) * i / 10;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'left', buttons: 1 });
    await sleep(45);
  }
  await sleep(160);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: Math.round(p2.x), y: Math.round(p2.y), button: 'left', buttons: 0, clickCount: 1 });
  await sleep(520);
  return evaluate(`(function(){var t=document.querySelector('#lbwToast');return {msg:t?t.textContent:'',cls:t?t.className:''};})()`);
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
  var ids=['burner','cglass','wire','wash','b_na2co3','b_k2co3','b_cacl2','b_srcl2','b_bacl2','b_cuso4'], o={}, pos={};
  ids.forEach(function(u){var x=d(u); o[u]={lit:!!x.lit,flameKey:x.flameKey||null,flameColor:Array.isArray(x.flameColor)?x.flameColor.slice():null,flameColorFrom:Array.isArray(x.flameColorFrom)?x.flameColorFrom.slice():null,viewing:!!x.viewing,sample:!!x.sample,sampleColor:Array.isArray(x.sampleColor)?x.sampleColor.slice():null,wet:!!x.wet,inFlame:!!x.inFlame,level:x.level,liquidColor:x.liquidColor||null};});
  s.objects.forEach(function(x){pos[x.uid]={x:x.x,z:x.z};});
  return {task:s.task,steps:s.steps.map(function(x){return x.done;}),recorded:s.recorded,result:s.result?{ok:s.result.ok,title:s.result.title,sum:s.result.sum,lines:s.result.lines}:null,phen:s.geom.phenomena,objs:o,pos:pos};
})()`);

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`(function(){
  var fl=LabBenchModels.get('flameLamp'), pw=LabBenchModels.get('platinumWire'), cg=LabBenchModels.get('cobaltGlass');
  var flame=fl?fl.build({lit:true,flameKey:'na',flameColor:[255,206,70]},30,true):[];
  var wire=pw?pw.build({inFlame:true,sample:true,sampleColor:[240,238,228]},30,true):[];
  var glass=cg?cg.build({viewing:true},30,true):[];
  var rs=((FullLabData||{}).subjects||{}).chem.reagents||[];
  return {ready:${ready},models:LabBenchModels.ids().length,recipes:LabBenchRecipes.ids().length,info:LabBenchCatalog.info('chem-flame-test'),reagents:rs.length,reagentIds:rs.map(function(r){return r.id;}),flame:flame.length,flameColored:flame.filter(function(x){return Array.isArray(x.color)&&x.color.join()==='255,206,70';}).length,wire:wire.length,wireRaised:wire.some(function(x){return x.pos&&x.pos[1]>0.14;}),wireBead:wire.filter(function(x){return Array.isArray(x.color)&&x.color.join()==='240,238,228';}).length,glass:glass.length,glassView:glass.filter(function(x){return x.decal===3.45&&Number(x.alpha)<0.5;}).length};
})()`);
report.states.boot = boot;
check('页面启动：71 个台面物件模型 + 45 个配方加载，焰色灯/铂丝/钴玻璃模型可用', boot.ready && boot.models === 71 && boot.recipes === 45 && boot.flame > 0 && boot.flameColored > 0 && boot.wire >= 8 && boot.wireRaised && boot.wireBead > 0 && boot.glass >= 8 && boot.glassView > 0, JSON.stringify({ models: boot.models, recipes: boot.recipes, flame: boot.flame, flameColored: boot.flameColored, wire: boot.wire, wireRaised: boot.wireRaised, wireBead: boot.wireBead, glass: boot.glass, glassView: boot.glassView }));
check('试剂数据库：新增 6 种焰色固体试样（共 56 种化学试剂）', boot.reagents === 56 && ['na2co3Solid', 'k2co3Solid', 'cacl2Solid', 'srcl2Solid', 'bacl2Solid', 'cuso4Solid'].every((id) => boot.reagentIds.includes(id)), JSON.stringify({ count: boot.reagents, ids: boot.reagentIds.filter((id) => /Solid$/.test(id)) }));
check('目录唯一底账：chem-flame-test 对接到 HX-LAB-2.6 完整实现', boot.info && boot.info.mapped && boot.info.card && boot.info.card.id === 'HX-LAB-2.6' && boot.info.relation === 'exact', JSON.stringify({ card: boot.info && boot.info.card && boot.info.card.id, relation: boot.info && boot.info.relation }));

const op = await openTask('chem-flame-test', 'bench');
check('打开焰色试验实验台（化学中央台）', op && (await evaluate(`LabBenchWork.state().task`)) === 'chem-flame-test', await evaluate(`LabBenchWork.state().task`));
const badge = await evaluate(`(function(){var e=document.querySelector('#lbwNote .lbw-cat');return e?e.innerText:'';})()`);
report.states.badge = badge;
check('右侧实验便签显示目录卡徽标：HX-LAB-2.6 · 完整实现', /HX-LAB-2\.6/.test(badge) && /完整实现/.test(badge), badge);
const layout = await evaluate(`(function(){var s=LabBenchWork.state();return s.objects.map(function(o){return {uid:o.uid,model:o.model,x:o.x,z:o.z};});})()`);
report.states.layout = layout;
const countModel = (m) => layout.filter((o) => o.model === m).length;
check('初始台面：1 盏焰色灯 + 1 片蓝色钴玻璃 + 1 支铂丝 + 1 个稀盐酸烧杯 + 6 瓶固体试样', countModel('flameLamp') === 1 && countModel('cobaltGlass') === 1 && countModel('platinumWire') === 1 && countModel('beaker') === 1 && countModel('reagentBottle') === 6 && layout.length === 10, JSON.stringify(layout.map((o) => o.uid + ':' + o.model)));
await shot('round34-01-flame-ready');

const r0 = await snap();
check('初态：焰色灯未点燃、铂丝未蘸样、钴玻璃平放、步骤全未完成、无现象', r0.task === 'chem-flame-test' && !r0.objs.burner.lit && r0.objs.burner.flameKey === 'base' && !r0.objs.wire.sample && !r0.objs.wire.wet && !r0.objs.wire.inFlame && !r0.objs.cglass.viewing && r0.steps.length === 10 && r0.steps.every((x) => !x) && r0.phen.length === 0 && r0.result == null, JSON.stringify({ steps: r0.steps, burner: r0.objs.burner, wire: r0.objs.wire, phen: r0.phen }));

const i1 = await act('burner', 'ignite', 650);
const a1 = await snap();
check('点燃焰色灯：外焰稳定燃烧，步骤 1 完成', /tone-ok/.test(i1.cls) && a1.objs.burner.lit && a1.objs.burner.flameKey === 'base' && a1.objs.burner.flameColor.join() === '255,180,64' && a1.steps[0] === true && a1.steps[1] === false && a1.phen.some((p) => /已点燃/.test(p)), JSON.stringify({ msg: i1.msg, burner: a1.objs.burner, steps: a1.steps }));
await shot('round34-02-ignited');

const w1 = await act('wire', 'toFlame', 300);
const w1s = await snap();
check('拦截：铂丝未蘸稀盐酸直接伸入外焰给出警告，不进入焰心', /tone-warn/.test(w1.cls) && /稀盐酸/.test(w1.msg) && !w1s.objs.wire.inFlame && w1s.steps[1] === false, JSON.stringify(w1));
const w2 = await act('b_na2co3', 'load', 300);
const w2s = await snap();
check('拦截：铂丝未洗净灼烧前不能用 Na₂CO₃ 瓶蘸样', /tone-warn/.test(w2.cls) && /尚未洗净灼烧/.test(w2.msg) && !w2s.objs.wire.sample && w2s.steps[2] === false, JSON.stringify(w2));

const d1 = await drag('wire', 'wash');
const s1 = await snap();
check('真实拖放①：把铂丝拖到稀盐酸烧杯 → 蘸取稀盐酸洗涤（wet=true），尚未灼烧', /tone-ok/.test(d1.cls) && /稀盐酸/.test(d1.msg) && s1.objs.wire.wet && !s1.objs.wire.sample && s1.steps[1] === false && s1.phen.some((p) => /蘸有稀盐酸/.test(p)), JSON.stringify({ msg: d1.msg, wire: s1.objs.wire, steps: s1.steps }));
await shot('round34-03-wire-washed');

const d2 = await drag('wire', 'burner');
const s2 = await snap();
check('真实拖放②：把蘸酸铂丝拖到外焰上灼烧至无色（cleanedOnce，步骤 2 完成）', /tone-ok/.test(d2.cls) && /无色/.test(d2.msg) && !s2.objs.wire.wet && s2.objs.wire.inFlame && s2.objs.burner.flameKey === 'base' && s2.objs.burner.flameColor.join() === '255,180,64' && s2.steps[1] === true && s2.steps[2] === false, JSON.stringify({ msg: d2.msg, wire: s2.objs.wire, burner: s2.objs.burner, steps: s2.steps }));
await shot('round34-04-clean-burn');

const d3 = await drag('wire', 'b_na2co3');
const s3 = await snap();
check('真实拖放③：把洁净铂丝拖到 Na₂CO₃ 瓶 → 铂丝环蘸取白色试样（sampleColor=240,238,228）', /tone-ok/.test(d3.cls) && /Na₂CO₃/.test(d3.msg) && s3.objs.wire.sample && s3.objs.wire.sampleColor.join() === '240,238,228' && !s3.objs.wire.inFlame && s3.steps[2] === false, JSON.stringify({ msg: d3.msg, wire: s3.objs.wire, steps: s3.steps }));
await shot('round34-05-na-loaded');

const d4 = await drag('wire', 'burner');
const s4 = await snap();
check('真实拖放④：把蘸 Na₂CO₃ 的铂丝拖入外焰 → 火焰呈黄色（255,206,70），步骤 3 完成', /tone-ok/.test(d4.cls) && /黄色/.test(d4.msg) && s4.objs.wire.inFlame && s4.objs.burner.flameKey === 'na' && s4.objs.burner.flameColor.join() === '255,206,70' && s4.steps[2] === true && s4.steps[3] === false && s4.phen.some((p) => /钠（Na₂CO₃）：黄色火焰/.test(p)), JSON.stringify({ msg: d4.msg, burner: s4.objs.burner, steps: s4.steps, phen: s4.phen }));
await shot('round34-06-na-yellow');

const d5 = await drag('wire', 'b_k2co3');
const s5 = await snap();
check('拦截：钠焰后不洗涤直接拖到 K₂CO₃ 瓶 → 警告残留并归位，仍保留 Na₂CO₃ 试样', /tone-warn/.test(d5.cls) && /还残留/.test(d5.msg) && s5.objs.wire.sample && s5.objs.wire.sampleColor.join() === '240,238,228' && !s5.objs.wire.inFlame && s5.objs.burner.flameKey === 'base' && s5.steps[3] === false, JSON.stringify({ msg: d5.msg, wire: s5.objs.wire, burner: s5.objs.burner }));
const w3 = await act('burner', 'tidy', 300);
const w3s = await snap();
check('拦截：六种试样未做完时整理台面 → 提示还缺钾/钙/锶/钡/铜，不提前收台', /tone-warn/.test(w3.cls) && /钾、钙、锶、钡、铜/.test(w3.msg) && w3s.steps[8] === false && w3s.objs.burner.lit, JSON.stringify(w3));

await act('wire', 'washWire', 500);
await act('wire', 'toFlame', 650);
await act('b_k2co3', 'load', 500);
const d6 = await act('wire', 'toFlame', 950);
const s6 = await snap();
check('未加蓝色钴玻璃灼烧 K₂CO₃：按真实情况显示钠黄光掩盖的黄色（255,196,88）并警告，K 步骤不完成', /tone-warn/.test(d6.cls) && /蓝色钴玻璃/.test(d6.msg) && s6.objs.burner.flameKey === 'kMask' && s6.objs.burner.flameColor.join() === '255,196,88' && s6.steps[3] === false && s6.phen.some((p) => /黄色/.test(p) && /掩盖/.test(p)), JSON.stringify({ msg: d6.msg, burner: s6.objs.burner, steps: s6.steps, phen: s6.phen }));
await shot('round34-07-k-masked');

const d7 = await drag('cglass', 'burner');
const s7 = await snap();
check('真实拖放⑤：把蓝色钴玻璃拖到焰色灯前 → 竖立滤光，K 焰变紫色（172,82,220），步骤 4 完成', /tone-ok/.test(d7.cls) && /紫色/.test(d7.msg) && s7.objs.cglass.viewing && s7.objs.burner.flameKey === 'k' && s7.objs.burner.flameColor.join() === '172,82,220' && s7.steps[3] === true && s7.steps[4] === false && s7.phen.some((p) => /紫色/.test(p)) && s7.phen.some((p) => /蓝色钴玻璃/.test(p)) && Math.abs(s7.pos.cglass.x - s7.pos.burner.x) < 0.006 && Math.abs(s7.pos.cglass.z - s7.pos.burner.z - 0.145) < 0.006, JSON.stringify({ msg: d7.msg, burner: s7.objs.burner, glass: s7.objs.cglass, pos: s7.pos, steps: s7.steps, phen: s7.phen }));
await shot('round34-08-k-purple-glass');

const rc1 = await act('cglass', 'removeGlass', 550);
const s8 = await snap();
check('移开蓝色钴玻璃：K 焰立即恢复黄色（钠黄光掩盖），已完成的 K 观察不撤回，钴玻璃平放归位', /tone-warn/.test(rc1.cls) && !s8.objs.cglass.viewing && s8.objs.burner.flameKey === 'kMask' && s8.objs.burner.flameColor.join() === '255,196,88' && s8.steps[3] === true && Math.abs(s8.pos.cglass.x - 0.26) < 0.01 && Math.abs(s8.pos.cglass.z - 0.17) < 0.01, JSON.stringify({ msg: rc1.msg, burner: s8.objs.burner, glass: s8.objs.cglass, pos: s8.pos }));
await shot('round34-09-k-masked-again');

const d8 = await drag('cglass', 'burner');
const s9 = await snap();
check('真实拖放⑥：再次把钴玻璃拖到灯前 → K 焰恢复紫色（透过钴玻璃观察）', /tone-ok/.test(d8.cls) && s9.objs.cglass.viewing && s9.objs.burner.flameKey === 'k' && s9.objs.burner.flameColor.join() === '172,82,220' && s9.steps[3] === true, JSON.stringify({ msg: d8.msg, burner: s9.objs.burner, glass: s9.objs.cglass, steps: s9.steps }));
await shot('round34-10-k-purple-restored');

await act('wire', 'washWire', 550);
const s10 = await snap();
check('洗涤铂丝离开 K 焰：钴玻璃自动移回台面平放，火焰回到无色底焰，待下一种试样', !s10.objs.cglass.viewing && Math.abs(s10.pos.cglass.x - 0.26) < 0.01 && s10.objs.burner.flameKey === 'base' && s10.objs.wire.wet && !s10.objs.wire.sample, JSON.stringify({ glass: s10.objs.cglass, pos: s10.pos.cglass, burner: s10.objs.burner, wire: s10.objs.wire }));
await act('wire', 'toFlame', 650);

const samples = [
  { key: 'ca', bottle: 'b_cacl2', step: 4, color: '228,92,64', powder: '238,236,228', name: 'CaCl₂', phen: /钙（CaCl₂）：砖红色火焰/, label: '砖红色', shot: 'round34-11-ca-brick' },
  { key: 'sr', bottle: 'b_srcl2', step: 5, color: '224,66,116', powder: '242,240,236', name: 'SrCl₂', phen: /锶（SrCl₂）：洋红色火焰/, label: '洋红色', shot: 'round34-12-sr-magenta' },
  { key: 'ba', bottle: 'b_bacl2', step: 6, color: '186,224,76', powder: '238,236,230', name: 'BaCl₂', phen: /钡（BaCl₂）：黄绿色火焰/, label: '黄绿色', shot: 'round34-13-ba-yellowgreen' },
  { key: 'cu', bottle: 'b_cuso4', step: 7, color: '84,210,122', powder: '86,154,220', name: 'CuSO₄', phen: /铜（CuSO₄）：绿色火焰/, label: '绿色', shot: 'round34-14-cu-green' }
];
for (const sp of samples) {
  const l = await act(sp.bottle, 'load', 520);
  const ls = await snap();
  const okLoad = /tone-ok/.test(l.cls) && ls.objs.wire.sample && ls.objs.wire.sampleColor.join() === sp.powder && ls.steps[sp.step] === false;
  const b = await act('wire', 'toFlame', 950);
  const bs = await snap();
  check('第 ' + (sp.step + 1) + ' 种试样 ' + sp.name + '：蘸样后伸入外焰 → ' + sp.label + '火焰，步骤 ' + (sp.step + 1) + ' 完成', okLoad && /tone-ok/.test(b.cls) && bs.objs.burner.flameKey === sp.key && bs.objs.burner.flameColor.join() === sp.color && bs.steps[sp.step] === true && bs.phen.some((p) => sp.phen.test(p)), JSON.stringify({ load: l.msg, burn: b.msg, wire: ls.objs.wire, burner: bs.objs.burner, steps: bs.steps, phen: bs.phen }));
  await shot(sp.shot);
  await act('wire', 'washWire', 480);
  const ws = await snap();
  if (!(ws.objs.wire.wet && !ws.objs.wire.sample && ws.objs.burner.flameKey === 'base')) fail.push('wash ' + sp.name + ' state wrong');
  await act('wire', 'toFlame', 600);
}

const preTidy = await snap();
check('六种金属焰色全部观察完成，未整理前尚未生成结论', preTidy.steps.slice(0, 8).every(Boolean) && preTidy.steps[8] === false && preTidy.steps[9] === false && preTidy.result == null && preTidy.objs.burner.flameKey === 'base', JSON.stringify({ steps: preTidy.steps, result: preTidy.result && preTidy.result.ok, burner: preTidy.objs.burner }));

const td = await act('burner', 'tidy', 1000);
const tf = await snap();
report.states.final = tf;
check('整理台面：熄灭焰色灯，铂丝/钴玻璃/试剂全部归位，步骤 9 完成', /tone-ok/.test(td.cls) && !tf.objs.burner.lit && tf.objs.burner.flameKey === 'base' && !tf.objs.wire.inFlame && !tf.objs.wire.sample && !tf.objs.wire.wet && !tf.objs.cglass.viewing && Math.abs(tf.pos.cglass.x - 0.26) < 0.01 && Math.abs(tf.pos.wire.x + 0.20) < 0.01 && tf.steps[8] === true && tf.phen.some((p) => /焰色试验完成/.test(p)) && tf.phen.some((p) => /焰色灯已熄灭/.test(p)), JSON.stringify({ msg: td.msg, burner: tf.objs.burner, wire: tf.objs.wire, glass: tf.objs.cglass, pos: tf.pos, steps: tf.steps, phen: tf.phen }));
await shot('round34-15-tidy-final');

const res = tf.result;
report.states.result = res;
check('终态结论：Na 黄、K 紫（蓝色钴玻璃）、Ca 砖红、Sr 洋红、Ba 黄绿、Cu 绿，焰色是元素本身性质、属物理变化', res && res.ok && res.lines.length === 6 && /物理变化/.test(res.sum) && /黄色/.test(res.sum) && /紫色/.test(res.sum) && /蓝色钴玻璃/.test(res.sum) && /砖红色/.test(res.sum) && /洋红色/.test(res.sum) && /黄绿色/.test(res.sum) && /绿色/.test(res.sum) && /不能用玻璃棒代替铂丝/.test(res.sum), JSON.stringify(res && { lines: res.lines.length, sum: res.sum }));

await evaluate(`LabBenchWork.record(); true`);
await sleep(1000);
const nb = await evaluate(`(function(){var l=LabBenchNotebook.list(),p=l[0]||{},st=LabBenchWork.state();return {count:l.length,title:p.title,catalog:p.catalog,phen:p.phenomena,conclusionTitle:p.conclusion?p.conclusion.title:'',conclusionLines:p.conclusion?(p.conclusion.lines||[]).join(' '):'',ops:(p.ops||[]).length,steps:(p.steps||[]).map(function(x){return x.done;}),open:st.notebook.open,page:st.notebook.page};})()`);
report.states.nb = { count: nb.count, title: nb.title, catalog: nb.catalog, ops: nb.ops, conclusionTitle: nb.conclusionTitle, conclusionLines: nb.conclusionLines, phen: nb.phen, steps: nb.steps };
check('记入实验记录本：目录卡 HX-LAB-2.6、10 步全完成、结论含六种焰色与物理变化、现象与操作记录完整', nb.count >= 1 && nb.catalog && nb.catalog.id === 'HX-LAB-2.6' && nb.catalog.relation === 'exact' && nb.steps.length === 10 && nb.steps.every(Boolean) && nb.ops >= 16 && nb.phen && nb.phen.length >= 1 && nb.phen.join(' ').includes('铜（CuSO₄）：绿色火焰') && nb.phen.join(' ').includes('蓝色钴玻璃') && nb.conclusionLines.includes('物理变化') && nb.conclusionLines.includes('紫色') && nb.conclusionLines.includes('蓝色钴玻璃') && nb.conclusionLines.includes('砖红色') && nb.conclusionLines.includes('黄绿色'), JSON.stringify(report.states.nb));
await shot('round34-16-notebook');

report.errors = errors; report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round34-flame-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer); try { ws.close(); } catch {} cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
