/* terminal-p2-smoke.mjs — P-316 电子终端 P2 真实 Edge 冒烟（3D 壁挂终端拾取 + 真实模型读数卡）
 * 用法：node terminal-p2-smoke.mjs <输出目录>
 * 输出：terminal-3d-wall.png、terminal-3d-chem.png、terminal-3d-elec.png、terminal-3d-elec-mobile.png、terminal-p2-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/terminal-p2'));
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
const PORT = 10050 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-termp2-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 180000);
let wsUrl = null;
for (let i = 0; i < 80 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {} }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const errors = []; const netFailures = []; const requests = new Map();
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console: ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('log: ' + m.params.entry.text);
  if (m.method === 'Network.requestWillBeSent') requests.set(m.params.requestId, m.params.request.url);
  if (m.method === 'Network.loadingFailed') netFailures.push({ url: requests.get(m.params.requestId) || '', error: m.params.errorText, blocked: m.params.blockedReason || '' });
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };

await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable'); await send('Page.enable');
const PAGE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: PAGE });
await waitFor('document.readyState === "complete" && !!(window.LabDataBridge && window.FullLab && window.FullLabFP3D && document.getElementById("fl3dOpen") && document.getElementById("flTerminalOpen"))');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
await evaluate(`(function(){
  function sess(obs, code, pass){ return JSON.stringify({ schema:'lab/saved-session/v2', savedAt:'2026-12-30T10:00:00.000Z', session:{ observations:new Array(obs).fill({}), closure:{ verdict:{ code:code, pass:pass } } } }); }
  localStorage.setItem('wb-lab-slice-chem-titration-v1', sess(3, 'titration-ok', true));
  localStorage.setItem('wb-lab-slice-wl-multimeter-v1', sess(2, 'not-zeroed', false));
  return true;
})()`);
await send('Page.reload', { ignoreCache: true });
await waitFor('document.readyState === "complete" && !!(window.LabDataBridge && window.FullLab && window.FullLabFP3D && document.getElementById("fl3dOpen"))');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);

const report = { time: new Date().toISOString(), page: PAGE, checks: {}, states: {}, errors: [], netFailures: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }

await evaluate(`(function(){ if (window.FullLab && FullLab.state().subject !== 'chem') FullLab.switch('chem'); document.getElementById('fl3dOpen').click(); return true; })()`);
const opened = await waitFor('window.FullLabFP3D && FullLabFP3D.state().open === true && document.querySelector("#f3dOverlay.open")', 120);
check('全真漫游可打开（化学）', opened, await evaluate(`JSON.stringify(FullLabFP3D.state())`));

// 走到入口壁挂电子终端前并抬头对准（x=5.6, z=8.8, 面向 +z）
await evaluate(`(function(){ FullLabFP3D.teleport(5.6, 8.8, Math.PI/2, -0.015); return true; })()`);
await sleep(450);
const wallState = await evaluate(`(function(){ var s=FullLabFP3D.state(); var p=document.getElementById('f3dPrompt'); return { state:s, prompt:(p?p.textContent:'').replace(/\\s+/g,' ').trim(), promptOn:!!(p&&p.classList.contains('on')) }; })()`);
report.states.wall = wallState;
check('准星对准入口壁挂终端：target=terminal，提示“电子终端”，终端位置登记', wallState.state.target === 'terminal' && wallState.promptOn && /电子终端/.test(wallState.prompt) && wallState.state.terminal && wallState.state.terminal.x === 5.6 && wallState.state.terminal.z === 10.76, JSON.stringify({ target: wallState.state.target, prompt: wallState.prompt, terminal: wallState.state.terminal }));
await shot('terminal-3d-wall');

// 空格打开终端（3D 上层）
await evaluate(`(function(){ FullLabFP3D.interact(); return true; })()`);
await sleep(500);
const collectExpr = `(function(){
  var shell=document.getElementById('flTerminal'); if(!shell) return {missing:true};
  var panel=shell.querySelector('.flterm-panel'), sc=shell.querySelector('.flterm-scroll');
  function clean(s){ return String(s||'').replace(/\\s+/g,' ').trim(); }
  function txt(sel){ var el=shell.querySelector(sel); return el?clean(el.textContent):''; }
  function parseColor(str){
    var m=str.match(/^rgba?\\(([^)]+)\\)$/);
    if(m){ var p=m[1].split(/[\\s,\\/]+/).filter(Boolean).map(Number); return [p[0],p[1],p[2],p.length>3?p[3]:1]; }
    m=str.match(/^color\\(srgb\\s+([^)]+)\\)$/);
    if(m){ var q=m[1].split(/[\\s\\/]+/).filter(Boolean).map(Number); return [q[0]*255,q[1]*255,q[2]*255,q.length>3?q[3]:1]; }
    return [0,0,0,0];
  }
  function bgOf(el){
    var layers=[];
    for(var n=el;n&&n.nodeType===1;n=n.parentElement){ var c=parseColor(getComputedStyle(n).backgroundColor); if(c[3]>0){ layers.push(c); if(c[3]>=0.999) break; } }
    var base=[255,255,255,1];
    for(var i=layers.length-1;i>=0;i--){ var l=layers[i]; base=[l[0]*l[3]+base[0]*(1-l[3]), l[1]*l[3]+base[1]*(1-l[3]), l[2]*l[3]+base[2]*(1-l[3]), 1]; }
    return base;
  }
  function ratio(el){
    if(!el) return null;
    var fg=parseColor(getComputedStyle(el).color), bg=bgOf(el);
    var c=[fg[0]*fg[3]+bg[0]*(1-fg[3]), fg[1]*fg[3]+bg[1]*(1-fg[3]), fg[2]*fg[3]+bg[2]*(1-fg[3])];
    function L(v){ v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4); }
    var l1=L(c[0])*0.2126+L(c[1])*0.7152+L(c[2])*0.0722, l2=L(bg[0])*0.2126+L(bg[1])*0.7152+L(bg[2])*0.0722;
    return Math.round(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05))*100)/100;
  }
  var contrast={};
  ['.flterm-readout span','.flterm-readout b','.flterm-readout-src b','.flterm-readout-src span','.flterm-readout-warn','.flterm-badge.ok','.flterm-badge.warn'].forEach(function(sel){ var el=shell.querySelector(sel); contrast[sel]=el?ratio(el):null; });
  var rect=panel.getBoundingClientRect(), ro=shell.querySelector('.flterm-readouts');
  var zTerm=Number(getComputedStyle(shell).zIndex)||0, z3d=Number(getComputedStyle(document.getElementById('f3dOverlay')||document.body).zIndex)||0;
  return {
    open:shell.classList.contains('open'), top:shell.classList.contains('top'), zTerm:zTerm, z3d:z3d,
    rect:{w:Math.round(rect.width),h:Math.round(rect.height)},
    overflow:{panel:panel.scrollWidth>panel.clientWidth+1,scroll:sc.scrollWidth>sc.clientWidth+1,doc:document.documentElement.scrollWidth>document.documentElement.clientWidth+1},
    current:txt('[data-flterm="current-station"]'),
    readout:{badge:txt('[data-flterm="readouts"] .flterm-badge'),status:txt('.flterm-readout-src b'),source:txt('.flterm-readout-src span'),items:[].map.call(shell.querySelectorAll('[data-flterm-readout="1"]'),function(x){return clean(x.textContent);}),warn:txt('.flterm-readout-warn')},
    readoutCols:ro?getComputedStyle(ro).gridTemplateColumns.split(' ').length:0,
    contrast:contrast,
    active:document.activeElement?document.activeElement.getAttribute('data-flterm-action'):null,
    threeD:{open:FullLabFP3D.state().open, subject:FullLabFP3D.state().subject, target:FullLabFP3D.state().target}
  };
})()`;
const collect = () => evaluate(collectExpr);
const minContrast = (c) => Math.min.apply(null, Object.values(c).filter((v) => typeof v === 'number'));

const chem = await collect();
report.states.chem3d = chem;
await shot('terminal-3d-chem');
check('从 3D 拾取打开终端：浮层在上层（z=220>160）、焦点关闭、无横向溢出', chem.open && chem.top && chem.zTerm === 220 && chem.z3d === 160 && chem.active === 'close' && !chem.overflow.panel && !chem.overflow.scroll && !chem.overflow.doc, JSON.stringify({ open: chem.open, top: chem.top, zTerm: chem.zTerm, z3d: chem.z3d, active: chem.active, overflow: chem.overflow }));
check('3D 状态下化学读数卡接真实模型：来源为 FullLabFP3D.model(bench)，非“未接入”', chem.readout.source.includes('FullLab3DPhysics') && chem.readout.source.includes('FullLabFP3D.model(bench)') && chem.readout.items.length >= 1 && chem.readout.badge !== '未接入', JSON.stringify(chem.readout));
check('读数卡文字对比度 ≥ 4.5', minContrast(chem.contrast) >= 4.5, JSON.stringify(chem.contrast));

// 关闭终端 → 3D 切物理（重置位置）→ 回到入口终端前重新打开，验证物理默认力学读数
await evaluate(`(function(){ document.querySelector('#flTerminal .flterm-close').click(); return true; })()`);
await sleep(250);
check('关闭终端后 3D 仍打开', await evaluate(`!document.getElementById('flTerminal').classList.contains('open') && FullLabFP3D.state().open === true`));
await evaluate(`(function(){ FullLabFP3D.switch('phy'); return true; })()`);
await sleep(600);
await evaluate(`(function(){ FullLabFP3D.teleport(5.6, 8.8, Math.PI/2, -0.015); return true; })()`);
await sleep(400);
const phyWall = await evaluate(`(function(){ var s=FullLabFP3D.state(); return { subject:s.subject, target:s.target, prompt:(document.getElementById('f3dPrompt').textContent||'').replace(/\\s+/g,' ').trim() }; })()`);
report.states.phyWall = phyWall;
check('3D 切物理后入口终端仍可拾取', phyWall.subject === 'phy' && phyWall.target === 'terminal' && /电子终端/.test(phyWall.prompt), JSON.stringify(phyWall));
await evaluate(`(function(){ FullLabFP3D.interact(); return true; })()`);
await sleep(500);
const mech = await collect();
report.states.phyMech3d = mech;
check('切物理默认力学：读数来源 model(mech)，3 项读数（a/v/Δt）', /当前工位\s*力学实验区/.test(mech.current) && mech.readout.source.includes('FullLabFP3D.model(mech)') && mech.readout.items.length === 3 && /加速度 a/.test(mech.readout.items.join(' ')) && /挡光时间 Δt/.test(mech.readout.items.join(' ')), JSON.stringify({ current: mech.current, readout: mech.readout }));

await evaluate(`(function(){ document.querySelector('#flTerminal [data-flterm-station="elec"]').click(); return true; })()`);
await sleep(950);
const elec0 = await collect();
report.states.phyElec3dOff = elec0;
check('切电磁学默认断开：读数 0.000 A / 0.00 V / 0.000 W 且显示模型警告', elec0.readout.source.includes('FullLabFP3D.model(elec)') && /0\.000\s*A/.test(elec0.readout.items.join(' ')) && /0\.00\s*V/.test(elec0.readout.items.join(' ')) && /0\.000\s*W/.test(elec0.readout.items.join(' ')) && /开关断开/.test(elec0.readout.warn), JSON.stringify(elec0.readout));

await evaluate(`(function(){ FullLabFP3D.setSim('elec', { u: 3, r: 10, closed: true }); return true; })()`);
await sleep(1300);
const elec1 = await collect();
report.states.phyElec3dOn = elec1;
await shot('terminal-3d-elec');
check('真实模型实时刷新（未重开终端、不写切片）：3 V/10 Ω → 0.300 A、3.00 V、0.900 W', elec1.open && /0\.300\s*A/.test(elec1.readout.items.join(' ')) && /3\.00\s*V/.test(elec1.readout.items.join(' ')) && /0\.900\s*W/.test(elec1.readout.items.join(' ')) && elec1.readout.warn === '', JSON.stringify(elec1.readout));
check('电磁学读数卡对比度 ≥ 4.5', minContrast(elec1.contrast) >= 4.5, JSON.stringify(elec1.contrast));

// 390 窄屏：读数两列、面板满宽、无溢出
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(450);
const mobile = await collect();
report.states.mobile3d = mobile;
await shot('terminal-3d-elec-mobile');
check('390 窄屏终端：面板 390、读数两列、无横向溢出、读数仍为 0.300 A', mobile.rect.w === 390 && mobile.readoutCols === 2 && !mobile.overflow.panel && !mobile.overflow.scroll && !mobile.overflow.doc && /0\.300\s*A/.test(mobile.readout.items.join(' ')), JSON.stringify({ rect: mobile.rect, readoutCols: mobile.readoutCols, overflow: mobile.overflow, items: mobile.readout.items }));
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await sleep(300);

// Esc：先关终端、3D 保持；再开→关闭按钮；最后 Esc 退出 3D
await evaluate(`(function(){ document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); return true; })()`);
await sleep(250);
const afterEsc = await evaluate(`({ terminalOpen: document.getElementById('flTerminal').classList.contains('open'), threeD: FullLabFP3D.state().open, target: FullLabFP3D.state().target })`);
report.states.afterEsc = afterEsc;
check('3D 上层终端按 Esc：只关终端，3D 仍打开', !afterEsc.terminalOpen && afterEsc.threeD === true, JSON.stringify(afterEsc));

await evaluate(`(function(){ FullLabFP3D.interact(); return true; })()`);
await sleep(300);
check('终端由 3D 重新打开（同一交互入口）', await evaluate(`document.getElementById('flTerminal').classList.contains('open')`));
await evaluate(`(function(){ document.querySelector('#flTerminal .flterm-close').click(); return true; })()`);
await sleep(200);
check('关闭按钮关闭终端且 3D 保持打开', await evaluate(`!document.getElementById('flTerminal').classList.contains('open') && FullLabFP3D.state().open === true`));
await evaluate(`(function(){ document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })); return true; })()`);
await sleep(250);
const afterEsc3d = await evaluate(`({ terminalOpen: document.getElementById('flTerminal').classList.contains('open'), threeD: FullLabFP3D.state().open, overlayOpen: document.getElementById('f3dOverlay').classList.contains('open') })`);
report.states.afterEsc3d = afterEsc3d;
check('关闭终端后再按 Esc：正常退出 3D 漫游', !afterEsc3d.threeD && !afterEsc3d.overlayOpen, JSON.stringify(afterEsc3d));

report.errors = errors;
report.netFailures = netFailures;
const jsErrors = errors.filter((e) => !/ERR_CONNECTION_REFUSED|Failed to load resource/.test(e));
report.jsErrorCount = jsErrors.length;
report.failed = fail;
report.pass = fail.length === 0 && jsErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'terminal-p2-smoke.json'), JSON.stringify(report, null, 2));
clearTimeout(timer);
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
server.close();
console.log(JSON.stringify({ pass: report.pass, failed: report.failed, jsErrorCount: report.jsErrorCount, checks: Object.keys(report.checks).length, wall: report.states.wall, chem3d: report.states.chem3d && { current: report.states.chem3d.current, readout: report.states.chem3d.readout, zTerm: report.states.chem3d.zTerm, z3d: report.states.chem3d.z3d }, mech: report.states.phyMech3d && report.states.phyMech3d.readout, elecOn: report.states.phyElec3dOn && report.states.phyElec3dOn.readout, mobile: report.states.mobile3d && { rect: report.states.mobile3d.rect, readoutCols: report.states.mobile3d.readoutCols, overflow: report.states.mobile3d.overflow }, afterEsc: report.states.afterEsc, afterEsc3d: report.states.afterEsc3d }, null, 2));
process.exit(report.pass ? 0 : 1);
