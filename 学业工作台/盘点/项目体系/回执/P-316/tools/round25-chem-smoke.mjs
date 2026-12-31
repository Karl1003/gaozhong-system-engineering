/* round25-chem-smoke.mjs — P-316 第二十五轮真实 Edge 冒烟：仪器屏幕读数、玻璃棒搅拌、滴定管逐滴/半滴与数字刻度 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round25-chem'));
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
const PORT = 11800 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-chem25-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
let closed = false;
const cleanup = () => { if (closed) return; closed = true; try { edge.kill(); } catch {} try { server.close(); } catch {} };
const timer = setTimeout(() => { console.error('watchdog timeout'); cleanup(); process.exit(3); }, 260000);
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
const moveMouse = async (x, y) => { await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: Math.round(x), y: Math.round(y), button: 'none', buttons: 0 }); await sleep(160); };
const screenTexts = async (model, uid) => evaluate(`(function(){var d=LabBenchWork.objData('${uid}')||{};var fn=LabBenchModels.get('${model}').screen;if(!fn)return [];var l=fn(d,Date.now()/1000);return (Array.isArray(l)?l:[l]).map(function(x){return x.text;});})()`);

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : String(detail) }; if (!cond) fail.push(name); }
const act = async (uid, id, wait = 160) => { await moveMouse(1240, 730); await evaluate(`LabBenchWork.act('${uid}','${id}'); true`); await sleep(wait); };
const openTask = async (id, station) => {
  await evaluate(`try { LabBenchWork.leave(); } catch(e){} try { FullLabFP3D.openStation('${station}'); } catch(e){} true`);
  await sleep(750);
  await clickGate();
  const ok = await waitFor(`!!document.querySelector('[data-task="${id}"]')`, 60);
  if (ok) { await evaluate(`document.querySelector('[data-task="${id}"]').click(); true`); await sleep(850); }
  return ok;
};

await send('Page.navigate', { url: BASE + '/学业工作台/应用/zones/lab/全真实验室.html' });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, models: window.LabBenchModels && LabBenchModels.ids().length, recipes: window.LabBenchRecipes && LabBenchRecipes.ids().length, work: window.LabBenchWork && LabBenchWork.version})`);
report.states.boot = boot;
check('页面启动：54 个台面物件模型 + 31 个配方加载', boot.ready && boot.models === 54 && boot.recipes === 31, JSON.stringify(boot));

const opPh = await openTask('chem-instrument-ph', 'instrument');
check('打开 pH 计测定实验台（仪器分析室）', opPh && (await evaluate(`LabBenchWork.state().task`)) === 'chem-instrument-ph', await evaluate(`LabBenchWork.state().task`));
check('pH 计初始屏显：pH --', (await screenTexts('phMeter', 'meter'))[0] === 'pH --', JSON.stringify(await screenTexts('phMeter', 'meter')));
await act('b_hcl', 'pour', 180);
await act('electrode', 'toBuffer', 180);
await act('meter', 'calibrate', 220);
const phCal = await evaluate(`(function(){var m=LabBenchWork.objData('meter');return {display:m.display,displayFrom:m.displayFrom,displayAt:m.displayAt,displayDur:m.displayDur,calibrated:m.calibrated};})()`);
report.states.phCal = phCal;
check('pH 计校准：屏幕由 -- 切到 4.00，写 displayFrom/At/Dur 过渡字段', phCal.display === '4.00' && phCal.displayFrom === '--' && typeof phCal.displayAt === 'number' && phCal.displayDur === 0.7 && phCal.calibrated === true, JSON.stringify(phCal));
check('pH 计校准后物理屏显 pH 4.00', (await screenTexts('phMeter', 'meter'))[0] === 'pH 4.00', JSON.stringify(await screenTexts('phMeter', 'meter')));
await shot('round25-01-ph-calibrated');
await act('electrode', 'rinse', 180);
await act('electrode', 'toSample', 260);
const phMid = await evaluate(`(function(){var m=LabBenchWork.objData('meter');return {display:m.display,displayFrom:m.displayFrom,displayAt:m.displayAt,displayDur:m.displayDur};})()`);
const phMidText = (await screenTexts('phMeter', 'meter'))[0];
report.states.phMid = { ...phMid, text: phMidText };
check('pH 计测样：读数由 4.00 向 1.00 滚动过渡（中段非终值）', phMid.display === '1.00' && phMid.displayFrom === '4.00' && phMid.displayDur === 0.9 && phMidText !== 'pH 4.00' && phMidText !== 'pH 1.00', JSON.stringify(report.states.phMid));
await shot('round25-02-ph-read-mid');
await sleep(950);
check('pH 计读数稳定为 pH 1.00', (await screenTexts('phMeter', 'meter'))[0] === 'pH 1.00', JSON.stringify(await screenTexts('phMeter', 'meter')));
await shot('round25-03-ph-read-final');

const opBal = await openTask('chem-instrument-balance', 'instrument');
check('打开电子天平称量实验台', opBal && (await evaluate(`LabBenchWork.state().task`)) === 'chem-instrument-balance', await evaluate(`LabBenchWork.state().task`));
await act('bal', 'level', 180);
await act('paper', 'put', 180);
await act('bal', 'tare', 180);
check('天平调平后屏显状态 OK', JSON.stringify(await screenTexts('balance', 'bal')) === JSON.stringify(['0.00 g', 'OK']), JSON.stringify(await screenTexts('balance', 'bal')));
await act('dish_nacl', 'take', 300);
const balMid = await evaluate(`(function(){var b=LabBenchWork.objData('bal');return {display:b.display,displayFrom:b.displayFrom,displayAt:b.displayAt,displayDur:b.displayDur};})()`);
const balMidTexts = await screenTexts('balance', 'bal');
report.states.balMid = { ...balMid, texts: balMidTexts };
check('天平称量：读数从 0.00 g 向 2.35 g 滚动，屏显中段为过渡值', balMid.display === '2.35' && balMid.displayFrom === '0.00' && balMid.displayDur === 1.0 && balMidTexts[0] !== '0.00 g' && balMidTexts[0] !== '2.35 g', JSON.stringify(report.states.balMid));
await shot('round25-04-balance-mid');
await sleep(1050);
check('天平读数稳定为 2.35 g', (await screenTexts('balance', 'bal'))[0] === '2.35 g', JSON.stringify(await screenTexts('balance', 'bal')));
await evaluate(`LabBenchWork.select('bal'); true`);
await sleep(350);
await shot('round25-05-balance-final');

const opPl = await openTask('chem-bench-plating', 'bench');
check('打开电镀铜实验台', opPl && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-plating', await evaluate(`LabBenchWork.state().task`));
check('电源断开屏显：-- V / 0.00 A', JSON.stringify(await screenTexts('powerSupply', 'power')) === JSON.stringify(['-- V', '0.00 A']), JSON.stringify(await screenTexts('powerSupply', 'power')));
await act('b_cuso4', 'pour', 180);
await act('el_nail', 'insert', 180);
await act('el_cu', 'insert', 180);
await act('power', 'toggle', 240);
const pwMid = await evaluate(`(function(){var p=LabBenchWork.objData('power');return {on:p.on,voltage:p.voltage,current:p.current,onAt:p.onAt,onDur:p.onDur};})()`);
const pwMidTexts = await screenTexts('powerSupply', 'power');
report.states.pwMid = { ...pwMid, texts: pwMidTexts };
check('直流电源接通：电压 2.50 V，电流由 0 向 0.18 A 渐升（屏显中段非终值）', pwMid.on === true && typeof pwMid.onAt === 'number' && pwMid.onDur === 1.15 && pwMidTexts[0] === '2.50 V' && pwMidTexts[1] !== '0.00 A' && pwMidTexts[1] !== '0.18 A', JSON.stringify(report.states.pwMid));
await shot('round25-06-plating-power-mid');
await sleep(1050);
const pwEndTexts = await screenTexts('powerSupply', 'power');
check('直流电源屏显稳定：2.50 V / 0.18 A', JSON.stringify(pwEndTexts) === JSON.stringify(['2.50 V', '0.18 A']), JSON.stringify(pwEndTexts));
await shot('round25-07-plating-power-final');

const opMix = await openTask('chem-bench-mix', 'bench');
check('打开试剂混合实验台', opMix && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-mix', await evaluate(`LabBenchWork.state().task`));
await act('b_hcl', 'pour', 180);
await act('b_naoh', 'pour', 180);
await act('rod', 'stir', 380);
const mixStir = await evaluate(`(function(){var s=LabBenchWork.state(),r=s.objects.filter(function(o){return o.uid==='rod';})[0],b=s.objects.filter(function(o){return o.uid==='beaker';})[0],rd=LabBenchWork.objData('rod'),bd=LabBenchWork.objData('beaker');return {rod:r,beaker:b,stirAt:rd.stirAt,stirDur:rd.stirDur,swirlAt:bd.swirlAt,swirlDur:bd.swirlDur};})()`);
report.states.mixStir = mixStir;
check('玻璃棒搅拌：落位到烧杯内（x=烧杯x-0.084）、写 stirAt/stirDur 并驱动杯内旋纹', typeof mixStir.stirAt === 'number' && mixStir.stirDur === 1.5 && Math.abs(mixStir.rod.x - (mixStir.beaker.x - 0.084)) < 0.002 && Math.abs(mixStir.rod.z - mixStir.beaker.z) < 0.002 && typeof mixStir.swirlAt === 'number', JSON.stringify(mixStir));
await shot('round25-08-mix-stir-mid');
await sleep(1450);
await shot('round25-09-mix-stir-end');

const opTi = await openTask('chem-bench-titration', 'bench');
check('打开酸碱滴定实验台', opTi && (await evaluate(`LabBenchWork.state().task`)) === 'chem-bench-titration', await evaluate(`LabBenchWork.state().task`));
await act('flask', 'place', 180);
const placed = await evaluate(`(function(){var s=LabBenchWork.state();return {steps:s.steps.map(function(x){return x.done;}),objs:s.objects.filter(function(o){return o.uid==='flask'||o.uid==='stand';})};})()`);
check('滴定锥形瓶可通过按钮放到滴定台（拖放/按钮双通道）', placed.steps[0] === true, JSON.stringify(placed));
check('滴定管数字刻度（50/40/30/20/10/0）由模型屏显函数输出', JSON.stringify((await evaluate(`(function(){var l=LabBenchModels.get('burette').screen({},1);return l.map(function(x){return x.text;});})()`))) === JSON.stringify(['50', '40', '30', '20', '10', '0']), JSON.stringify(await evaluate(`(function(){var l=LabBenchModels.get('burette').screen({},1);return l.map(function(x){return x.text;});})()`)));
await act('burette', 'check', 150);
await act('burette', 'zero', 150);
await act('phenol', 'drop', 180);
await act('burette', 'fast', 230);
const tiFast = await evaluate(`(function(){var b=LabBenchWork.objData('burette');return {reading:b.reading,dripAt:b.dripAt,dripMode:b.dripMode,dripCount:b.dripCount,dripDur:b.dripDur,items:LabBenchWork.state().geom.items};})()`);
report.states.tiFast = tiFast;
check('滴定逐滴加入：读数 19.00 mL，连续 6 滴先胀大后加速下落', tiFast.reading === 19 && typeof tiFast.dripAt === 'number' && tiFast.dripMode === 'fast' && tiFast.dripCount === 6 && tiFast.dripDur === 1.15, JSON.stringify(tiFast));
await shot('round25-10-titration-fast-drops');
await sleep(1000);
for (let i = 0; i < 4; i++) await act('burette', 'slow', 170);
const tiSlow = await evaluate(`(function(){var b=LabBenchWork.objData('burette');return {reading:b.reading,dripAt:b.dripAt,dripMode:b.dripMode,dripCount:b.dripCount,dripDur:b.dripDur};})()`);
report.states.tiSlow = tiSlow;
check('缓慢逐滴加入至 20.00 mL：5 滴连发', Math.abs(tiSlow.reading - 20) < 1e-6 && tiSlow.dripMode === 'slow' && tiSlow.dripCount === 5 && tiSlow.dripDur === 1.1, JSON.stringify(tiSlow));
await shot('round25-11-titration-slow-drops');
await sleep(950);
await act('burette', 'half', 320);
const tiHalf = await evaluate(`(function(){var b=LabBenchWork.objData('burette');var s=LabBenchWork.state();return {reading:b.reading,dripAt:b.dripAt,dripMode:b.dripMode,dripCount:b.dripCount,dripDur:b.dripDur,endpoint:s.steps[4].done,items:s.geom.items};})()`);
report.states.tiHalf = tiHalf;
check('半滴加入：读数 20.04 mL，尖嘴悬挂半滴后靠壁入瓶（half 模式 1.3 s）', Math.abs(tiHalf.reading - 20.04) < 1e-6 && tiHalf.dripMode === 'half' && tiHalf.dripCount === 1 && tiHalf.dripDur === 1.3 && tiHalf.endpoint === true, JSON.stringify(tiHalf));
await shot('round25-12-titration-half-drop');
await sleep(1250);
await shot('round25-13-titration-final');

report.errors = errors;
report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
const passed = Object.values(report.checks).filter((c) => c.pass).length;
report.summary = { checks: passed, total: Object.keys(report.checks).length, jsErrors: errors.length };
fs.writeFileSync(path.join(OUT, 'round25-chem-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) if (!v.pass) console.log('FAIL ' + k + ' :: ' + v.detail);
if (errors.length) console.log('JS ERRORS ' + JSON.stringify(errors.slice(0, 5)));
if (!report.pass) process.exitCode = 1;
clearTimeout(timer);
try { ws.close(); } catch {}
cleanup();
console.log(report.pass ? 'ALL PASS · ' + report.summary.total + ' 项' : 'FAILED · ' + fail.length + ' 项');
process.exit(report.pass ? 0 : 1);
