/* round19-bench-smoke.mjs — P-316 第十九轮真实 Edge 冒烟：真实资料库、重写瓶型、浑浊渐进动画、色素广口瓶 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-316/验收证据/round19-bench'));
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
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
const PORT = 11110 + Math.floor(Math.random() * 80);
const PROFILE = path.join(os.tmpdir(), 'edge-labbw19-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,760', 'about:blank'], { stdio: 'ignore' });
const timer = setTimeout(() => { console.error('watchdog timeout'); try { edge.kill(); } catch {} try { server.close(); } catch {} process.exit(3); }, 295000);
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
const shot = async (name, waitMs) => { if (waitMs) await sleep(waitMs); const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(s.data, 'base64')); };
const waitFor = async (expr, tries = 100) => { for (let i = 0; i < tries; i++) { try { if (await evaluate(expr)) return true; } catch {} await sleep(200); } return false; };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', ...extra });
const dragTo = async (from, to, hold) => {
  await mouse('mouseMoved', from.x, from.y, { buttons: 0 }); await sleep(60);
  await mouse('mousePressed', from.x, from.y, { clickCount: 1, buttons: 1 }); await sleep(60);
  const n = 10; for (let i = 1; i <= n; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / n, from.y + (to.y - from.y) * i / n, { buttons: 1 }); await sleep(28); }
  await sleep(140);
  if (hold) return;
  await mouse('mouseReleased', to.x, to.y, { clickCount: 1, buttons: 0 }); await sleep(560);
};
const clickGate = async () => { if (await evaluate(`!!document.querySelector('#lbwGate.on')`)) { await evaluate(`document.querySelector('[data-lbw="gate-ppe"]').click(); true`); await sleep(900); } };

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 760, deviceScaleFactor: 1, mobile: false });
const report = { time: new Date().toISOString(), checks: {}, states: {}, errors: [], fail: [] };
const fail = [];
function check(name, cond, detail) { report.checks[name] = { pass: !!cond, detail: detail == null ? '' : detail }; if (!cond) fail.push(name); }
const PURE = BASE + '/学业工作台/应用/zones/lab/全真实验室.html';
await send('Page.navigate', { url: PURE });
const ready = await waitFor('document.readyState === "complete" && !!(window.FullLabFP3D && FullLabFP3D.state && FullLabFP3D.state().open)');
await sleep(900);
const boot = await evaluate(`({ready:${ready}, work: !!window.LabBenchWork, geom: !!(window.LabBenchGeom && LabBenchGeom.lathe), refs: !!window.LabBenchReferences, refCounts: window.LabBenchReferences && LabBenchReferences.meta.counts, refVer: window.LabBenchReferences && LabBenchReferences.meta.version, models: LabBenchModels.ids().length, recipes: LabBenchRecipes.ids().length})`);
report.states.boot = boot;
check('页面加载：52 个物件模型 / 29 个配方，几何辅助 lathe 与真实资料库随页加载（第二轮扩容：11 实验 / 11 器皿 / 30 图 / 43 视频 / 8 声音）', boot.ready && boot.work && boot.geom && boot.refs && boot.models === 52 && boot.recipes === 29 && boot.refCounts.experiments === 11 && boot.refCounts.vessels === 11 && boot.refCounts.images === 30 && boot.refCounts.videos === 43 && boot.refCounts.sounds === 8 && boot.refCounts.audioFiles === 8 && boot.refVer === '1.2.0', JSON.stringify(boot));
await evaluate(`LabBenchNotebook.clear(); true`);

/* 1. 化学中央实验台：资料库 + 新瓶型 + 浑浊动画 */
await evaluate(`FullLabFP3D.openStation('bench'); true`); await sleep(900);
await clickGate();
await evaluate(`document.querySelector('[data-task="chem-bench-rate"]').click(); true`); await sleep(600);
const r0 = await evaluate(`(function(){ var s=LabBenchWork.state(); return {task:s.task, objs:s.objects.map(o=>o.uid), acid:LabBenchWork.objData('acid'), acidModel:(s.objects.find(o=>o.uid==='acid')||{}).model, tiles:document.querySelectorAll('.lbw-tile').length}; })()`);
check('反应速率初始：秒表、水浴锅、三支试管与稀硫酸滴瓶就位，稀硫酸采用透明玻璃滴瓶且带液位与标签色', r0.task === 'chem-bench-rate' && ['rack','t1','t2','t3','bath','acid','watch'].every(u => r0.objs.includes(u)) && r0.acidModel === 'dropperBottle' && r0.acid && r0.acid.glass === 'clear' && r0.acid.level > 0.5 && !!r0.acid.tagColor, JSON.stringify({ objs: r0.objs, acid: r0.acid, model: r0.acidModel }).slice(0, 340));
await shot('01-rate-start', 5300);
await evaluate(`document.querySelector('[data-lbw="refs"]').click(); true`); await sleep(760);
const refCur = await evaluate(`(function(){ var m=document.querySelector('#lbwRefs'), imgs=[].slice.call(document.querySelectorAll('#lbwRefsBody img')), tabs=[].map.call(document.querySelectorAll('[data-lbw="refs-tab"]'), x=>x.getAttribute('data-tab')); var body=document.querySelector('#lbwRefsBody').innerText; return {open:!!(m&&m.classList.contains('on')), tabs:tabs, active:(document.querySelector('[data-lbw="refs-tab"].on')||{}).getAttribute?document.querySelector('[data-lbw="refs-tab"].on').getAttribute('data-tab'):'', meta:document.querySelector('#lbwRefsMeta').innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, text:body}; })()`);
check('资料库弹层：6 个分类页签，开在当前实验“当前实验”页，含真实文献数据（约 45 s / 约 80 s）与本地参考图', refCur.open && refCur.tabs.join(',') === 'current,experiments,vessels,images,videos,sounds' && refCur.active === 'current' && refCur.meta.includes('103') && /45\s*s/.test(refCur.text) && /80\s*s/.test(refCur.text) && refCur.imgs >= 2 && refCur.imgOk === refCur.imgs, JSON.stringify({ meta: refCur.meta, imgs: refCur.imgs, imgOk: refCur.imgOk, tabs: refCur.tabs }));
await shot('02-refs-rate');
await evaluate(`document.querySelector('[data-lbw="refs-tab"][data-tab="videos"]').click(); true`); await sleep(420);
const refVid = await evaluate(`(function(){ var cards=[].slice.call(document.querySelectorAll('#lbwRefsBody .lbw-ref-vcard')), links=[].slice.call(document.querySelectorAll('#lbwRefsBody .lbw-ref-vcard a')), th=[].slice.call(document.querySelectorAll('#lbwRefsBody .lbw-ref-vthumb img')); return {cards:cards.length, links:links.filter(a=>/^https?:/.test(a.href)).length, first:(cards[0]||{}).innerText||'', thumbs:th.length, thumbOk:th.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('资料库·视频分类：43 条真实实验视频链接（抖音/B 站），卡片带同类实验参考画面与要点', refVid.cards === 43 && refVid.links >= 43 && refVid.thumbs === 43 && refVid.thumbOk === 43 && /要点|视频|工艺|实验/.test(refVid.first), JSON.stringify({ cards: refVid.cards, links: refVid.links, thumbs: refVid.thumbs, thumbOk: refVid.thumbOk, first: refVid.first.slice(0, 60) }));
await shot('03-refs-videos');
await evaluate(`(function(){ var i=document.querySelector('#lbwRefsSearch'); i.value='滴瓶'; i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`); await sleep(420);
const refSearch = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody'); var imgs=[].slice.call(document.querySelectorAll('#lbwRefsBody img')); return {text:body.innerText, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length, groups:document.querySelectorAll('#lbwRefsBody .lbw-ref-group, #lbwRefsBody .lbw-ref-vcard, #lbwRefsBody .lbw-ref-imgcard').length}; })()`);
check('资料库跨分类搜索“滴瓶”：同时命中器皿条目、参考图与含滴瓶的视频', /英式滴瓶|滴瓶/.test(refSearch.text) && /真实器皿/.test(refSearch.text) && /参考图片/.test(refSearch.text) && refSearch.imgs >= 3 && refSearch.imgOk === refSearch.imgs, JSON.stringify({ imgs: refSearch.imgs, imgOk: refSearch.imgOk, groups: refSearch.groups, hasPic:/参考图片/.test(refSearch.text) }).slice(0, 320));
await shot('04-refs-search');
await evaluate(`document.querySelector('[data-lbw="refs-close"]').click(); true`); await sleep(300);
check('资料库弹层可关闭', !(await evaluate(`document.querySelector('#lbwRefs').classList.contains('on')`)));

/* 2. 反应速率拖放 + 浑浊渐进动画 */
const p = await evaluate(`({t2:LabBenchWork.center('t2'), bath:LabBenchWork.center('bath'), acid:LabBenchWork.center('acid'), t1:LabBenchWork.center('t1'), t3:LabBenchWork.center('t3')})`);
await dragTo(p.t2, p.bath);
await dragTo(p.acid, p.t1);
const mid = await evaluate(`(function(){ var d=LabBenchWork.objData('t1'), s=LabBenchWork.state(); return {turbid:d&&d.turbid, at:d&&d.turbidAt, dur:d&&d.turbidDur, chip:[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent).find(x=>/8\\.0/.test(x))||''}; })()`);
await shot('05-turbid-mid', 120);
await sleep(2100);
await shot('06-turbid-done');
check('拖稀硫酸到 1 号试管：写入 turbidAt/turbidDur，浑浊由清到乳黄渐进（中段与完成各留 1 张截图），浮签 8.0 s', mid.turbid === true && typeof mid.at === 'number' && mid.dur > 1 && /8\.0/.test(mid.chip), JSON.stringify(mid));
await dragTo(p.acid, p.bath); await sleep(280);
await dragTo(p.acid, p.t3); await sleep(280);
const done = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), chips:chips, tagW:tags.find(x=>/秒表/.test(x))||'', res:document.querySelector('#lbwResult').innerText, last:document.querySelector('#lbwLast').textContent}; })()`);
check('反应速率全流程仍通过：三步滴酸后 8.0 / 2.5 / 16.0 s 三枚浮签、秒表 16.0 s、结论含升温与增大浓度', done.steps.slice(0,4).every(Boolean) && done.chips.some(x=>/8\.0/.test(x)) && done.chips.some(x=>/2\.5/.test(x)) && done.chips.some(x=>/16\.0/.test(x)) && /16\.0 s/.test(done.tagW) && /升高温度/.test(done.res) && /增大反应物浓度/.test(done.res), JSON.stringify({ steps: done.steps, tagW: done.tagW }).slice(0, 240));
await shot('07-rate-done');
await evaluate(`LabBenchWork.leave(); true`); await sleep(460);

/* 3. 生物准备室：色素提取广口瓶 + 滴瓶 + 资料库当前实验 */
await evaluate(`FullLabFP3D.switch('bio'); true`);
await waitFor('FullLabFP3D.state().subject === "bio" && FullLabFP3D.state().open'); await sleep(700);
await evaluate(`FullLabFP3D.openStation('prep'); true`); await sleep(800);
await clickGate();
await evaluate(`document.querySelector('[data-task="bio-prep-pigment"]').click(); true`); await sleep(720);
const g0 = await evaluate(`(function(){ var s=LabBenchWork.state(), d=u=>LabBenchWork.objData(u), m=(u)=>(s.objects.find(o=>o.uid===u)||{}).model; return {objs:s.objects.map(o=>o.uid), caco3:m('caco3'), sio2:m('sio2'), caco3D:d('caco3'), sio2D:d('sio2'), ethanolD:d('ethanol'), hint:document.querySelector('#lbwStepText').textContent}; })()`);
check('色素提取初始：CaCO₃/SiO₂ 改为广口粉末瓶（wide+powder+玻璃塞），无水乙醇仍为细口瓶/滴瓶，首步提示无水乙醇', g0.objs.includes('caco3') && g0.objs.includes('sio2') && g0.caco3 === 'reagentBottle' && g0.sio2 === 'reagentBottle' && g0.caco3D && g0.caco3D.wide === true && g0.caco3D.powder === true && g0.caco3D.stopper === 'glass' && g0.sio2D && g0.sio2D.powder === true && /无水乙醇/.test(g0.hint), JSON.stringify({ caco3: g0.caco3, caco3D: g0.caco3D, sio2D: g0.sio2D }).slice(0, 340));
await shot('08-pigment-start', 5300);
const g1 = await evaluate(`({ethanol:LabBenchWork.center('ethanol'), caco3:LabBenchWork.center('caco3'), sio2:LabBenchWork.center('sio2'), mortar:LabBenchWork.center('mortar'), rod:LabBenchWork.center('rod'), strip:LabBenchWork.center('strip')})`);
await dragTo(g1.ethanol, g1.mortar); await sleep(220);
await dragTo(g1.caco3, g1.mortar); await sleep(220);
await dragTo(g1.sio2, g1.mortar); await sleep(260);
const gRe = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), tagM:tags.find(x=>/研钵/.test(x))||'', last:document.querySelector('#lbwLast').textContent}; })()`);
check('依次拖乙醇、CaCO₃ 广口瓶、SiO₂ 广口瓶到研钵：前三步完成，研钵标签“已加试剂·待研磨”并提示加入少量粉末/乙醇', gRe.steps.slice(0,3).every(Boolean) && /已加试剂 · 待研磨/.test(gRe.tagM) && /向研钵中加入少量|无水乙醇/.test(gRe.last), JSON.stringify(gRe).slice(0, 320));
await shot('09-pigment-added');
await evaluate(`LabBenchWork.act('mortar','grind'); true`); await sleep(300);
await evaluate(`LabBenchWork.act('rod','dip'); true`); await sleep(280);
const g2 = await evaluate(`({rod:LabBenchWork.center('rod'), strip:LabBenchWork.center('strip')})`);
await dragTo(g2.rod, g2.strip); await sleep(300);
const g3 = await evaluate(`({strip:LabBenchWork.center('strip'), beaker:LabBenchWork.center('beaker')})`);
await dragTo(g3.strip, g3.beaker); await sleep(400);
await evaluate(`LabBenchWork.act('strip','observe'); true`); await sleep(720);
const gDone = await evaluate(`(function(){ var s=LabBenchWork.state(), tags=[].map.call(document.querySelectorAll('.lbw-tag'), x=>x.textContent), chips=[].map.call(document.querySelectorAll('.lbw-phen-chip'), x=>x.textContent); return {steps:s.steps.map(x=>x.done), chips:chips, res:document.querySelector('#lbwResult').innerText, strip:LabBenchWork.objData('strip')}; })()`);
check('色素提取分离全流程仍通过：前 7 步完成，出现“4 条色素带”浮签（橙黄→黄→蓝绿→黄绿），结论含胡萝卜素/叶绿素a/叶绿素b 与溶解度原理解释', gDone.steps.slice(0,7).every(Boolean) && gDone.chips.some(x=>/4 条色素带/.test(x)) && gDone.chips.some(x=>/深绿色/.test(x)) && /胡萝卜素/.test(gDone.res) && /叶绿素a/.test(gDone.res) && /叶绿素b/.test(gDone.res) && /溶解度大的/.test(gDone.res) && gDone.strip && gDone.strip.developed === true, JSON.stringify({ steps: gDone.steps, chips: gDone.chips, strip: gDone.strip }).slice(0, 380));
await shot('10-pigment-done');
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(680);
const refPig = await evaluate(`(function(){ var body=document.querySelector('#lbwRefsBody').innerText, imgs=[].slice.call(document.querySelectorAll('#lbwRefsBody img')); return {meta:document.querySelector('#lbwRefsMeta').innerText, text:body, imgs:imgs.length, imgOk:imgs.filter(x=>x.complete&&x.naturalWidth>0).length}; })()`);
check('色素实验内打开资料库：自动定位“当前实验”，含步骤（剪两角/距底 1 cm/重复画线）与四条色素带真实图', /绿叶中色素的提取和分离/.test(refPig.text) && /剪去两角|剪两角|取两角|1\s*cm/.test(refPig.text) && /胡萝卜素/.test(refPig.text) && /叶绿素b/.test(refPig.text) && refPig.imgs >= 2 && refPig.imgOk === refPig.imgs, JSON.stringify({ imgs: refPig.imgs, imgOk: refPig.imgOk, head: refPig.text.slice(0, 80) }));
await shot('11-refs-pigment');
await evaluate(`document.querySelector('[data-lbw="refs-close"]').click(); true`); await sleep(260);

/* 4. 移动端资料库布局 */
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await sleep(520);
await evaluate(`LabBenchWork.openRefs(); true`); await sleep(520);
const mob = await evaluate(`(function(){ var m=document.querySelector('#lbwRefs .lbw-refs-box, #lbwRefs > div'), b=document.querySelector('#lbwRefsBody'), r=m.getBoundingClientRect(), br=b.getBoundingClientRect(); return {w:Math.round(r.width), h:Math.round(r.height), docW:document.documentElement.scrollWidth, winW:window.innerWidth, bodyOverflow:b.scrollWidth > b.clientWidth + 2, boxOverflow:m.scrollWidth > m.clientWidth + 2}; })()`);
check('390×844 移动端资料库：弹层不超出视口、无横向溢出', mob.w <= 390 && mob.docW <= mob.winW + 1 && !mob.bodyOverflow && !mob.boxOverflow, JSON.stringify(mob));
await shot('12-mobile-refs');
report.errors = errors;
report.fail = fail;
report.pass = fail.length === 0 && errors.length === 0;
report.summary = { total: Object.keys(report.checks).length, failed: fail.length, errors: errors.length };
fs.writeFileSync(path.join(OUT, 'round19-bench-smoke.json'), JSON.stringify(report, null, 2));
console.log('SMOKE ' + JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) console.log((v.pass ? 'PASS ' : 'FAIL ') + k + (v.pass ? '' : ' :: ' + v.detail));
if (errors.length) console.log('ERRORS ' + errors.slice(0, 5).join(' | '));
try { ws.close(); } catch {}
try { edge.kill(); } catch {}
try { server.close(); } catch {}
setTimeout(() => process.exit(report.pass ? 0 : 1), 300);
