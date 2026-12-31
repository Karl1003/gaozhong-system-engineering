/* round15-bench-smoke.mjs — P-316 第十五轮真实 Edge 冒烟：浓度平衡（试管/试管架）、弹簧弹力（弹簧架/钩码）、倾斜姿态、最近操作、失败归位、放回原位 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round15-bench'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 10710 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw15-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 280000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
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
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
const dragTo = async (from, to, hold) => {
  await mouse('mouseMoved', from.x, from.y, { buttons: 0 }); await sleep(60);
  await mouse('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 }); await sleep(60);
  const n = 10; for (let i = 1; i <= n; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, { buttons: 1 }); await sleep(28); }
  await sleep(140);
  if (hold) return;
  await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(520);
};
const key = async (code, k) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: k, windowsVirtualKeyCode: code === 'Escape' ? 27 : 87 }); await sleep(200); };
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };
const objPos = (uid) => evaluate(`(function(){ var o=LabBenchWork.state().objects.find(x=>x.uid==='${uid}'); return o ? {x:o.x,z:o.z} : null; })()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
report.states.boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length, env: window.LabBenchEnv ? LabBenchEnv.stations.length : 0})`);
check('页面加载 52 个物件模型 / 29 个配方 / 12 个分站环境', report.states.boot.work && report.states.boot.models === 52 && report.states.boot.recipes === 29 && report.states.boot.env === 12, JSON.stringify(report.states.boot));

/* 1. 化学中央实验台：第五张卡「浓度对化学平衡的影响」 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
let st = await evaluate(`LabBenchWork.state()`);
check('化学中央实验台：7 张实验卡（含浓度对化学平衡、酸碱中和滴定与反应速率），环境 chem|bench', st.mainOn && st.tasks.length === 7 && st.tasks.some(t => t.id === 'chem-bench-equilibrium') && st.tasks.some(t => t.id === 'chem-bench-titration') && st.tasks.some(t => t.id === 'chem-bench-rate') && st.geom.envKey === 'chem|bench', JSON.stringify(st.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="chem-bench-equilibrium"]').click(); true`); await sleep(650);
await shot('01-equil-start');

/* 2. 拖动 FeCl₃ 试剂瓶到②号试管：悬停时源瓶倾斜姿态 + 浮字提示，松手后②号变暗红、步骤 1 完成、最近操作留存 */
const ep = await evaluate(`({fecl3: LabBenchWork.center('b_fecl3'), t2: LabBenchWork.center('t2'), t1: LabBenchWork.center('t1'), t3: LabBenchWork.center('t3'), kscn: LabBenchWork.center('b_kscn'), naoh: LabBenchWork.center('b_naoh'), wash: LabBenchWork.center('wash'), rack: LabBenchWork.center('rack')})`);
await dragTo(ep.fecl3, ep.t2, true);
const hover = await evaluate(`(function(){ var h=document.querySelector('#lbwDropHint'), s=LabBenchWork.state(); return {cls:h.className, txt:h.textContent, pose:s.geom.pose}; })()`);
check('拖 FeCl₃ 瓶悬停②号试管：浮字“松手 · 滴入试管”，源瓶产生倾斜姿态（rx/rz 非零、pose.dst=t2）', /松手 · 滴入试管/.test(hover.txt) && hover.pose && hover.pose.dst === 't2' && hover.pose.src === 'b_fecl3' && hover.pose.deg >= 20 && (Math.abs(hover.pose.rx) + Math.abs(hover.pose.rz)) > 5, JSON.stringify(hover));
await shot('02-equil-drag-tilt');
await mouse('mouseReleased', ep.t2.x, ep.t2.y, { clickCount: 1, buttons: 0 }); await sleep(560);
const eq1 = await evaluate(`(function(){ var s=LabBenchWork.state(), o=LabBenchWork.state().objects.find(x=>x.uid==='b_fecl3'); var h=document.querySelector('#lbwDropHint'); return {step0:s.steps[0].done, pose:s.geom.pose, last:document.querySelector('#lbwLast').textContent, lastCls:document.querySelector('#lbwLast').className, toastOn:/on/.test(document.querySelector('#lbwToast').className), hintOn:/on/.test(h.className), feHome:o.x, reads:document.querySelector('#lbwReads').innerText}; })()`);
check('松手后：②号加 FeCl₃ 完成步骤 1、倾斜姿态清除、最近操作保留在步骤栏、暗红色读数出现', eq1.step0 && eq1.pose === null && !eq1.hintOn && /FeCl₃/.test(eq1.last) && /加深/.test(eq1.last) && /暗红/.test(eq1.reads), JSON.stringify(eq1).slice(0, 400));

/* 3. 错误目标：把 KSCN 拖到①号试管（应为 warn 拒绝并弹回原位） */
const kBefore = await objPos('b_kscn');
await dragTo(ep.kscn, ep.t1);
const wrong = await evaluate(`(function(){ var s=LabBenchWork.state(), o=s.objects.find(x=>x.uid==='b_kscn'); return {x:o.x,z:o.z, step1:s.steps[1].done, last:document.querySelector('#lbwLast').textContent, lastCls:document.querySelector('#lbwLast').className, t1:document.querySelector('#lbwReads').innerText.slice(0,60)}; })()`);
check('KSCN 拖错到①号试管：拒绝并提示，试剂瓶弹回原位，步骤 2 未完成', !wrong.step1 && /应滴入③号/.test(wrong.last) && /warn/.test(wrong.lastCls) && Math.abs(wrong.x - kBefore.x) < 0.01 && Math.abs(wrong.z - kBefore.z) < 0.01, JSON.stringify(wrong).slice(0, 300));
await shot('03-equil-wrong-bounce');

/* 4. 完成③号 KSCN、①号 NaOH：用动作按钮（与拖放共用同一处理函数） */
await evaluate(`LabBenchWork.act('b_kscn','dropT3'); true`); await sleep(260);
await evaluate(`LabBenchWork.act('b_naoh','dropT1'); true`); await sleep(380);
const eq2 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, res:document.querySelector('#lbwResult').innerText, reads:document.querySelector('#lbwReads').innerText, last:document.querySelector('#lbwLast').textContent}; })()`);
check('三步加样完成：①变浅黄并出现红褐色沉淀、②③加深，结论含勒夏特列原理与平衡移动方向', !!(eq2.st.result && eq2.st.result.ok) && /勒夏特列/.test(eq2.res) && /红褐色沉淀/.test(eq2.reads) && /逆反应/.test(eq2.res) && /正反应/.test(eq2.res) && eq2.st.steps.slice(0, 3).every(x => x.done) && !eq2.st.steps[3].done, JSON.stringify({ sum: eq2.st.result && eq2.st.result.sum, last: eq2.last }));
await shot('04-equil-done');
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(520);
await evaluate(`(window.LabBenchNotebookView && LabBenchNotebookView.isOpen()) ? (LabBenchNotebookView.close(), true) : true`); await sleep(260);
const eqRec = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, recorded:s.recorded, res:document.querySelector('#lbwResult').innerText}; })()`);
check('平衡实验记入记录本：全部 4 步完成并显示已记录', eqRec.recorded && eqRec.st.steps.every(x => x.done), JSON.stringify(eqRec).slice(0, 160));
await shot('05-equil-recorded');

/* 5. 拖试管到空桌面 → 选中出现“放回原位”按钮 → 点击归位；再拖回试管架 */
const before = await objPos('t3');
const away = { x: ep.t3.x + 150, y: ep.t3.y + 70 };
await dragTo(ep.t3, away);
const moved = await objPos('t3');
await evaluate(`LabBenchWork.select('t3'); true`); await sleep(260);
const homeBtn = await evaluate(`(function(){ var b=document.querySelector('#lbwSelBody [data-lbw="home"]'); return b ? b.textContent : null; })()`);
check('试管拖到空白台面可摆放，选中后右栏出现“放回原位”按钮', (Math.abs(moved.x - before.x) > 0.03 || Math.abs(moved.z - before.z) > 0.03) && homeBtn === '放回原位', JSON.stringify({ before, moved, homeBtn }));
await shot('06-home-button');
await evaluate(`document.querySelector('#lbwSelBody [data-lbw="home"]').click(); true`); await sleep(420);
const back = await objPos('t3');
check('点“放回原位”后③号试管回到试管架孔位（与 home 坐标一致）', Math.abs(back.x - before.x) < 0.002 && Math.abs(back.z - before.z) < 0.002, JSON.stringify({ before, back }));

/* 6. 洗瓶拖到试管：拒绝加蒸馏水并弹回；顶部“物件归位”整理台面 */
await dragTo(ep.wash, ep.t1);
const washRes = await evaluate(`(function(){ var s=LabBenchWork.state(), w=s.objects.find(x=>x.uid==='wash'); return {x:w.x,z:w.z,last:document.querySelector('#lbwLast').textContent}; })()`);
check('洗瓶拖到试管：安全/科学性拦截（稀释不能作增大浓度对照），洗瓶弹回原位', /蒸馏水/.test(washRes.last) && /不能与增大浓度对照/.test(washRes.last) && Math.abs(washRes.x - 0.56) < 0.01, JSON.stringify(washRes));
const mvp = await objPos('b_fecl3');
const freshFe = await evaluate(`LabBenchWork.center('b_fecl3')`);
await dragTo(freshFe, { x: freshFe.x + 115, y: freshFe.y + 95 });
const movedB = await objPos('b_fecl3');
await evaluate(`document.querySelector('[data-lbw="tidy"]').click(); true`); await sleep(420);
const tidyB = await objPos('b_fecl3');
const tidyLast = await evaluate(`document.querySelector('#lbwLast').textContent`);
check('拖走 FeCl₃ 瓶后点顶部“物件归位”：移位物件全部回到原位，状态不丢', (Math.abs(movedB.x - mvp.x) > 0.03) && Math.abs(tidyB.x - mvp.x) < 0.002 && /放回原位/.test(tidyLast), JSON.stringify({ mvp, movedB, tidyB, tidyLast }));
await shot('07-equil-tidy');
await key('Escape', 'Escape'); await sleep(480);

/* 7. 物理力学工位：第二张卡「探究弹簧弹力与形变量的关系」 */
await evaluate(`FullLabFP3D.switch('phy'); true`);
await waitFor('FullLabFP3D.state().subject === "phy" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('mech'); true`); await sleep(800);
await clickGate();
const ms = await evaluate(`LabBenchWork.state()`);
check('物理力学工位：2 张实验卡（新增探究弹簧弹力与形变量的关系），环境 phy|mech', ms.mainOn && ms.tasks.length === 2 && ms.tasks.some(t => t.id === 'phy-mech-spring') && ms.geom.envKey === 'phy|mech', JSON.stringify(ms.tasks.map(t => t.id)));
await evaluate(`document.querySelector('[data-task="phy-mech-spring"]').click(); true`); await sleep(650);
await shot('08-spring-start');

/* 8. 未记录原长前拖钩码：warn 拒绝、不挂钩；点“记录原长”→ 拖钩码挂 1 个 → 再点加挂到 4 个 */
const sp = await evaluate(`({weights: LabBenchWork.center('weights'), spring: LabBenchWork.center('spring')})`);
await dragTo(sp.weights, sp.spring);
const sNoZero = await evaluate(`(function(){ var s=LabBenchWork.state(), l=document.querySelector('#lbwLast').textContent; return {last:l, step1:s.steps[1].done, reads:document.querySelector('#lbwReads').innerText}; })()`);
check('未记录原长先挂码：提示先记原长 x₀，钩码不挂上（拉力仍 0 N）', /先把未挂钩码/.test(sNoZero.last) && !sNoZero.step1 && /0 N/.test(sNoZero.reads), JSON.stringify(sNoZero).slice(0, 220));
await evaluate(`LabBenchWork.act('spring','zero'); true`); await sleep(300);
await dragTo(sp.weights, sp.spring);
const s1 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {step1:s.steps[1].done, reads:document.querySelector('#lbwReads').innerText, last:document.querySelector('#lbwLast').textContent}; })()`);
check('记录原长后拖钩码到弹簧架：挂上 1 个 50 g 钩码，F=0.49 N、Δx=2.00 cm', s1.step1 && /0\.49 N/.test(s1.reads) && /2\.00 cm/.test(s1.reads) && /2\.00 cm/.test(s1.last), JSON.stringify(s1).slice(0, 260));
for (let i = 0; i < 3; i++) { await evaluate(`LabBenchWork.act('spring','add'); true`); await sleep(240); }
const s4 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {st:s, reads:document.querySelector('#lbwReads').innerText, res:document.querySelector('#lbwResult').innerText}; })()`);
check('挂满 4 个钩码：F=1.96 N、Δx=8.00 cm、k=24.5 N/m，结论含胡克定律 F=kΔx', !!(s4.st.result && s4.st.result.ok) && /1\.96 N/.test(s4.reads) && /8\.00 cm/.test(s4.reads) && /24\.5/.test(s4.reads) && /胡克定律/.test(s4.res) && /24\.5/.test(s4.st.result.sum), JSON.stringify({ sum: s4.st.result && s4.st.result.sum }));
await shot('09-spring-4weights');
await evaluate(`LabBenchWork.act('spring','add'); true`); await sleep(320);
const s5 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {last:document.querySelector('#lbwLast').textContent, reads:document.querySelector('#lbwReads').innerText, steps:s.steps}; })()`);
check('第 5 次加挂：弹性限度提示拦截，钩码数量保持 4 个（1.96 N 不变）', /弹性限度/.test(s5.last) && /4 个/.test(s5.reads) && /1\.96 N/.test(s5.reads), JSON.stringify(s5.last));
await evaluate(`document.querySelector('[data-lbw="record"]').click(); true`); await sleep(500);
const sRec = await evaluate(`LabBenchWork.state()`);
check('弹簧实验记入记录本：全部 4 步完成并已记录', sRec.recorded && sRec.steps.every(x => x.done), JSON.stringify({ recorded: sRec.recorded, steps: sRec.steps.map(x => x.done) }));
await evaluate(`(window.LabBenchNotebookView && LabBenchNotebookView.isOpen()) ? (LabBenchNotebookView.close(), true) : true`); await sleep(260);
await shot('10-spring-recorded');
await evaluate(`LabBenchWork.leave(); true`); await sleep(450);

const pngs = fs.readdirSync(OUT).filter(f => f.endsWith('.png'));
report.errors = errors.slice(); report.jsErrorCount = errors.length;
check('全程零 JS 错误 / 零未捕获异常', errors.length === 0, JSON.stringify(errors.slice(0, 6)));
check('实拍脚本记录 10 张过程截图', pngs.length >= 10, pngs.join(', '));
report.fail = fail; report.pass = fail.length === 0;
fs.writeFileSync(path.join(OUT, 'round15-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log((report.pass ? 'PASS' : 'FAIL') + ' ' + (Object.keys(report.checks).length - fail.length) + '/' + Object.keys(report.checks).length + ' · jsError ' + errors.length + (fail.length ? '\nFAILED: ' + fail.join(' | ') : ''));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
clearTimeout(timer);
process.exit(report.pass ? 0 : 1);
