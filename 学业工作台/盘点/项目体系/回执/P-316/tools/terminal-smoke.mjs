/* terminal-smoke.mjs — P-316 电子终端 P1 真实 Edge 冒烟
 * 用法：node terminal-smoke.mjs <输出目录>
 * 输出：terminal-chem.png、terminal-phy-elec.png、terminal-mobile.png、terminal-entry.png、terminal-smoke.json
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/terminal-p1'));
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
const PORT = 9950 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-termsmoke-' + Date.now());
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
const waitFor = async (expr, tries = 80) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };

await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable'); await send('Page.enable');
const PAGE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: PAGE });
await waitFor('document.readyState === "complete" && !!(window.LabDataBridge && window.FullLabFP3D && document.getElementById("flTerminalOpen"))');
await sleep(900);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);

await evaluate(`(function(){
  function sess(obs, code, pass){ return JSON.stringify({ schema:'lab/saved-session/v2', savedAt:'2026-12-30T10:00:00.000Z', session:{ observations:new Array(obs).fill({}), closure:{ verdict:{ code:code, pass:pass } } } }); }
  localStorage.setItem('wb-lab-slice-chem-titration-v1', sess(3, 'titration-ok', true));
  localStorage.setItem('wb-lab-slice-wl-pendulum-g-v1', sess(2, 'g-measured', true));
  localStorage.setItem('wb-lab-slice-wl-gas-law-v1', sess(2, 'isotherm-verified', true));
  localStorage.setItem('wb-lab-slice-wl-multimeter-v1', sess(2, 'not-zeroed', false));
  localStorage.setItem('wb-lab-3d-records-v1', JSON.stringify([
    { time:'2026-12-30T12:04:00.000Z', source:'model-builder', subject:'HX', stationId:'bench', experiment:'chem-rec-4', summary:'第 4 条滴定' },
    { time:'2026-12-30T12:03:00.000Z', source:'model-kit', subject:'HX', stationId:'bench', experiment:'chem-rec-3', summary:'第 3 条滴定' },
    { time:'2026-12-30T12:02:00.000Z', source:'lab-units', subject:'HX', stationId:'bench', experiment:'chem-rec-2', summary:'第 2 条滴定' },
    { time:'2026-12-30T12:01:00.000Z', source:'fulllab', subject:'HX', stationId:'bench', experiment:'chem-rec-1', summary:'第 1 条滴定' },
    { time:'2026-12-30T12:00:00.000Z', source:'fulllab', subject:'WL', stationId:'mech', experiment:'mech-rec-1', summary:'单摆 g 测量' }
  ]));
  return true;
})()`);
await send('Page.reload', { ignoreCache: true });
await waitFor('document.readyState === "complete" && !!(window.LabDataBridge && window.FullLabFP3D && document.getElementById("flTerminalOpen"))');
await sleep(1000);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
await evaluate(`(function(){ if (window.FullLabFP3D && FullLabFP3D.state().open) FullLabFP3D.close(); document.getElementById('flTerminalOpen').click(); return true; })()`);
await sleep(350);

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
  ['.flterm-now b','.flterm-stat b','.flterm-stat span','.flterm-model span','.flterm-model em','.flterm-tag','.flterm-badge.ok','.flterm-badge.warn','.flterm-readout span','.flterm-readout b','.flterm-readout-src b','.flterm-readout-src span','.flterm-rec p','.flterm-foot p'].forEach(function(sel){
    var el=shell.querySelector(sel); contrast[sel]=el?ratio(el):null;
  });
  var rect=panel.getBoundingClientRect();
  return {
    open:shell.classList.contains('open'), ariaHidden:shell.getAttribute('aria-hidden'),
    rect:{w:Math.round(rect.width),h:Math.round(rect.height),left:Math.round(rect.left),top:Math.round(rect.top),right:Math.round(rect.right)},
    overflow:{panelScrollW:panel.scrollWidth,panelClientW:panel.clientWidth,scrollScrollW:sc.scrollWidth,scrollClientW:sc.clientWidth,docScrollW:document.documentElement.scrollWidth,docClientW:document.documentElement.clientWidth},
    current:txt('[data-flterm="current-station"]'),
    stats:txt('.flterm-stats'),
    progress:shell.querySelector('.flterm-meter')?shell.querySelector('.flterm-meter').getAttribute('aria-valuenow'):null,
    sliceCount:(shell.querySelectorAll('[data-flterm-slice]')||[]).length,
    recCount:(shell.querySelectorAll('[data-flterm-rec="1"]')||[]).length,
    recs:[].map.call(shell.querySelectorAll('[data-flterm-rec="1"]'),function(x){return clean(x.textContent);}),
    recordTag:txt('[data-flterm="records"] .flterm-tag'), slicesTag:txt('[data-flterm="slices"] .flterm-tag'),
    links:[].map.call(shell.querySelectorAll('.flterm-model'),function(a){return {key:a.getAttribute('data-flterm-link'),href:a.getAttribute('href'),text:clean(a.textContent)};}),
    stBtns:[].map.call(shell.querySelectorAll('[data-flterm-station]'),function(b){return {id:b.getAttribute('data-flterm-station'),text:clean(b.textContent),on:b.classList.contains('on')};}),
    subjBtns:[].map.call(shell.querySelectorAll('[data-flterm-subject]'),function(b){return {id:b.getAttribute('data-flterm-subject'),text:clean(b.textContent),on:b.classList.contains('on')};}),
    sliceRows:[].map.call(shell.querySelectorAll('[data-flterm-slice]'),function(x){return clean(x.textContent);}),
    sliceLinks:[].map.call(shell.querySelectorAll('.flterm-slice-link'),function(a){return {href:a.getAttribute('href'),text:clean(a.textContent)};}),
    readout:{badge:txt('[data-flterm="readouts"] .flterm-badge'),status:txt('.flterm-readout-src b'),source:txt('.flterm-readout-src span'),items:[].map.call(shell.querySelectorAll('[data-flterm-readout="1"]'),function(x){return clean(x.textContent);}),warn:txt('.flterm-readout-warn')},
    foot:txt('.flterm-foot'),
    statsCols:getComputedStyle(shell.querySelector('.flterm-stats')).gridTemplateColumns.split(' ').length,
    modelCols:getComputedStyle(shell.querySelector('.flterm-models')).gridTemplateColumns.split(' ').length,
    contrast:contrast,
    active:document.activeElement?document.activeElement.getAttribute('data-flterm-action'):null
  };
})()`;
const collect = () => evaluate(collectExpr);

const report = { time: new Date().toISOString(), page: PAGE, checks: {}, states: {}, errors: [], netFailures: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
function positiveOverflow(o) { return o.panelScrollW <= o.panelClientW + 1 && o.scrollScrollW <= o.scrollClientW + 1 && o.docScrollW <= o.docClientW + 1; }
function minContrast(c) { return Math.min.apply(null, Object.values(c).filter((v) => typeof v === 'number')); }

const chem = await collect();
report.states.chem = chem;
await shot('terminal-chem');
check('默认打开且 aria-hidden=false', chem.open && chem.ariaHidden === 'false');
check('当前工位=岛式中央实验台 bench（由页面学科解析）', /当前工位\s*岛式中央实验台/.test(chem.current) && /工位 bench/.test(chem.current) && /本工位切片 1\/1/.test(chem.current) && /3D 记录 4 条/.test(chem.current), chem.current);
check('全局统计 4/25 已做、3 通过、9 观测、5 条 3D 记录', /切片已做\s*4\/25/.test(chem.stats) && /闭环通过\s*3/.test(chem.stats) && /累计观测\s*9/.test(chem.stats) && /3D 记录\s*5/.test(chem.stats), chem.stats);
check('本工位切片 1 行、进度 100、HX 已通过', chem.sliceCount === 1 && chem.progress === '100' && chem.sliceRows.some((r) => /HX/.test(r) && /titration-ok · 通过/.test(r)), chem.sliceRows.join(' | '));
check('最近 3 条记录=chem-rec-4/3/2 倒序，排除 chem-rec-1 与 mech-rec-1', chem.recCount === 3 && /chem-rec-4/.test(chem.recs[0]) && /chem-rec-3/.test(chem.recs[1]) && /chem-rec-2/.test(chem.recs[2]) && !chem.recs.join(' ').includes('chem-rec-1') && !chem.recs.join(' ').includes('mech-rec-1'), chem.recs.join(' | '));
check('记录区标明当前工位共 4 条', /当前工位 · 共 4 条/.test(chem.recordTag), chem.recordTag);
const linkMap = Object.fromEntries(chem.links.map((l) => [l.key, l.href]));
check('6 个模型直达链接指向正确锚点', linkMap.units === '模型演示.html#units' && linkMap.kit === '模型演示.html#kit' && linkMap.build === '模型演示.html#build' && linkMap.family === '数学演示.html#family' && linkMap.shuli === '数学演示.html#shuli' && linkMap['shuli-adv'] === '数学演示.html#shuli-adv', JSON.stringify(linkMap));
check('当前工位切片直达=化学演示.html', chem.sliceLinks.length === 1 && chem.sliceLinks[0].href === '化学演示.html', JSON.stringify(chem.sliceLinks));
check('3D 关闭时读数卡显示未接入（不造数），只读口径明示', chem.readout.badge === '未接入' && /3D 漫游未打开/.test(chem.readout.status) && chem.readout.items.length === 0 && /未接入\/待测/.test(chem.foot) && /不显示假数据/.test(chem.foot) && /LabDataBridge\.snapshot\(\)/.test(chem.foot) && /FullLabFP3D\.model\(\)/.test(chem.foot), JSON.stringify({ readout: chem.readout, foot: chem.foot.slice(0, 80) }));
check('桌面 1280 面板宽 448、无横向溢出、焦点落关闭按钮', chem.rect.w === 448 && positiveOverflow(chem.overflow) && chem.active === 'close', JSON.stringify({ rect: chem.rect, overflow: chem.overflow, active: chem.active }));
check('关键文字对比度 ≥ 4.5', minContrast(chem.contrast) >= 4.5, JSON.stringify(chem.contrast));

await evaluate(`(function(){ document.querySelector('#flTerminal [data-flterm-subject="phy"]').click(); return true; })()`);
await sleep(200);
const phy = await collect();
report.states.phyMech = phy;
check('切物理后默认工位=力学实验区，4 个工位按钮，13 张切片', /当前工位\s*力学实验区/.test(phy.current) && phy.stBtns.length === 4 && phy.sliceCount === 13 && phy.stBtns.find((b) => b.on)?.id === 'mech', JSON.stringify({ current: phy.current, st: phy.stBtns, cnt: phy.sliceCount }));
check('力学当前工位 1 条记录（mech-rec-1），非全库回退', phy.recCount === 1 && /mech-rec-1/.test(phy.recs[0]) && /当前工位 · 共 1 条/.test(phy.recordTag), JSON.stringify({ recs: phy.recs, tag: phy.recordTag }));

await evaluate(`(function(){ document.querySelector('#flTerminal [data-flterm-station="elec"]').click(); return true; })()`);
await sleep(200);
const elec = await collect();
report.states.phyElec = elec;
await shot('terminal-phy-elec');
check('切电磁学实验区：7 张切片、1/7 已做未通过、进度 14、切片链接 wl-b6', /当前工位\s*电磁学实验区/.test(elec.current) && elec.sliceCount === 7 && elec.progress === '14' && elec.sliceRows.some((r) => /WL-14/.test(r) && /not-zeroed · 未通过/.test(r)) && elec.sliceLinks.some((l) => l.href === '物理演示.html#wl-b6'), JSON.stringify({ current: elec.current, progress: elec.progress, links: elec.sliceLinks }));
check('电磁学无本工位记录时回退全库最近 3 条', elec.recCount === 3 && /当前工位暂无 · 全库 5 条/.test(elec.recordTag), JSON.stringify({ recs: elec.recs, tag: elec.recordTag }));
check('电磁学含未通过徽标，关键文字对比度 ≥ 4.5', elec.contrast['.flterm-badge.warn'] >= 4.5 && minContrast(elec.contrast) >= 4.5, JSON.stringify(elec.contrast));

await evaluate(`(function(){ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return true; })()`);
await sleep(150);
check('Esc 关闭终端', await evaluate(`!document.getElementById('flTerminal').classList.contains('open')`));
await evaluate(`document.getElementById('flTerminalOpen').click(); true`);
await sleep(150);
await evaluate(`document.querySelector('#flTerminal .flterm-mask').click(); true`);
await sleep(150);
check('点遮罩关闭终端', await evaluate(`!document.getElementById('flTerminal').classList.contains('open')`));
await evaluate(`document.getElementById('flTerminalOpen').click(); true`);
await sleep(180);
const refreshed = await collect();
check('重开后当前工位回到页面学科默认（岛式中央实验台）', /当前工位\s*岛式中央实验台/.test(refreshed.current), refreshed.current);
await evaluate(`document.querySelector('#flTerminal [data-flterm-action="refresh"]').click(); true`);
await sleep(120);
check('刷新按钮保持打开且数据不变', await evaluate(`document.getElementById('flTerminal').classList.contains('open') && document.querySelectorAll('#flTerminal [data-flterm-rec="1"]').length===3`));
await evaluate(`document.querySelector('#flTerminal [data-flterm-action="close"]').click(); true`);
await sleep(120);

await evaluate(`(function(){ if (FullLabFP3D.state().subject !== 'bio') FullLabFP3D.switch('bio'); document.getElementById('flTerminalOpen').click(); return true; })()`);
await sleep(250);
const bio = await collect();
report.states.bio = bio;
check('页面切生物后打开终端自动认到显微镜室', /当前工位\s*显微镜室/.test(bio.current) && bio.sliceCount === 1 && bio.stBtns.length === 1, JSON.stringify({ current: bio.current, cnt: bio.sliceCount }));
check('显微镜室无记录回退全库且切片链接=生物演示.html', bio.recCount === 3 && /当前工位暂无 · 全库 5 条/.test(bio.recordTag) && bio.sliceLinks.some((l) => l.href === '生物演示.html'), JSON.stringify({ tag: bio.recordTag, links: bio.sliceLinks }));

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(300);
const mobile = await collect();
report.states.mobile = mobile;
await shot('terminal-mobile');
check('390 窄屏面板满宽、无横向溢出、统计两列/模型两列', mobile.rect.w === 390 && positiveOverflow(mobile.overflow) && mobile.statsCols === 2 && mobile.modelCols === 2, JSON.stringify({ rect: mobile.rect, overflow: mobile.overflow, statsCols: mobile.statsCols, modelCols: mobile.modelCols }));
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
await sleep(200);

// 基底/明暗适配：仅改根属性测终端对比度，测完恢复
const origAttrs = await evaluate(`({base:document.documentElement.getAttribute('data-base'),theme:document.documentElement.getAttribute('data-theme')})`);
await evaluate(`(function(){ var h=document.documentElement; h.setAttribute('data-base','coldlight'); h.setAttribute('data-theme','night'); return true; })()`);
await sleep(700);
const night = await collect();
report.states.coldlightNight = { contrast: night.contrast };
check('冷光夜基底关键文字对比度 ≥ 4.5', minContrast(night.contrast) >= 4.5, JSON.stringify(night.contrast));
await evaluate(`(function(){ var h=document.documentElement; h.setAttribute('data-base','soviet'); h.removeAttribute('data-theme'); return true; })()`);
await sleep(700);
const soviet = await collect();
report.states.soviet = { contrast: soviet.contrast };
check('苏维埃波基底关键文字对比度 ≥ 4.5', minContrast(soviet.contrast) >= 4.5, JSON.stringify(soviet.contrast));
await evaluate(`(function(){ var h=document.documentElement; var b=${JSON.stringify(origAttrs.base)}, t=${JSON.stringify(origAttrs.theme)}; if(b==null) h.removeAttribute('data-base'); else h.setAttribute('data-base',b); if(t==null) h.removeAttribute('data-theme'); else h.setAttribute('data-theme',t); return true; })()`);
await sleep(100);

// 入口 iframe 可达性：工作台 #labkit/full-lab → iframe 内打开电子终端
await send('Page.navigate', { url: BASE + '/学业工作台/应用/index.html#labkit/full-lab' });
await waitFor('document.readyState === "complete"', 100);
await sleep(1800);
await evaluate(`(function(){ var bs=document.querySelectorAll('button'); for (var i=0;i<bs.length;i++) { if ((bs[i].textContent||'').trim()==='跳过') { bs[i].click(); return true; } } return false; })()`);
let frameReady = false;
for (let i = 0; i < 80; i++) {
  try { frameReady = await evaluate(`(function(){ var f=document.getElementById('labkitFrame'); var w=f&&f.contentWindow; return !!(w && w.LabDataBridge && w.document.getElementById('flTerminalOpen')); })()`); } catch { frameReady = false; }
  if (frameReady) break; await sleep(250);
}
report.entry = { frameReady };
if (frameReady) {
  await evaluate(`(function(){ var f=document.getElementById('labkitFrame'); f.contentDocument.getElementById('flTerminalOpen').click(); return true; })()`);
  await sleep(350);
  report.entry.state = await evaluate(`(function(){ var w=document.getElementById('labkitFrame').contentWindow, d=w.document, s=d.getElementById('flTerminal'); var p=s.querySelector('.flterm-panel'); var r=p.getBoundingClientRect(); return { open:s.classList.contains('open'), current:(s.querySelector('[data-flterm="current-station"]')||{textContent:''}).textContent.replace(/\\s+/g,' ').trim(), panelW:Math.round(r.width), overflow:p.scrollWidth>p.clientWidth+1 || s.querySelector('.flterm-scroll').scrollWidth>s.querySelector('.flterm-scroll').clientWidth+1, recCount:s.querySelectorAll('[data-flterm-rec="1"]').length, links:s.querySelectorAll('.flterm-model').length }; })()`);
  await shot('terminal-entry');
  check('工作台入口 iframe 内电子终端可打开、无溢出、6 个模型链接', report.entry.state.open && !report.entry.state.overflow && report.entry.state.links === 6 && /当前工位/.test(report.entry.state.current), JSON.stringify(report.entry.state));
} else {
  check('工作台入口 iframe 内电子终端可打开、无溢出、6 个模型链接', false, 'frame not ready');
}

report.errors = errors;
report.netFailures = netFailures;
const jsErrors = errors.filter((e) => !/ERR_CONNECTION_REFUSED|Failed to load resource/.test(e));
report.jsErrorCount = jsErrors.length;
report.failed = fail;
report.pass = fail.length === 0 && jsErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'terminal-smoke.json'), JSON.stringify(report, null, 2));
clearTimeout(timer);
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
server.close();
console.log(JSON.stringify({ pass: report.pass, failed: report.failed, jsErrorCount: report.jsErrorCount, checks: Object.keys(report.checks).length, contrast: report.states.chem.contrast, chem: report.states.chem.current, elec: report.states.phyElec.current, bio: report.states.bio.current, mobile: { rect: report.states.mobile.rect, overflow: report.states.mobile.overflow, statsCols: report.states.mobile.statsCols, modelCols: report.states.mobile.modelCols }, entry: report.entry }, null, 2));
process.exit(report.pass ? 0 : 1);
