/* smoke-lab-book-picker.mjs — 「按课本选实验」四科真实 Edge 冒烟
 * 用法：node smoke-lab-book-picker.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
    if (u.pathname === '/api/site') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); res.end('{}'); return; }
    const rel = decodeURIComponent(u.pathname.replace(/^\/+/, ''));
    const fp = path.join(APP, rel);
    if (!fp.startsWith(APP)) { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
    res.end(fs.readFileSync(fp));
  } catch { try { if (!res.headersSent) res.writeHead(404); res.end('not found'); } catch { /* ignore */ } }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9800 + Math.floor(Math.random() * 500);
const PROFILE = path.join(os.tmpdir(), 'edge-lab-picker-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1250', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.text + ' ' + (m.params.exceptionDetails.exception?.description || ''));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text);
};
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, (m) => (m.error ? reject(new Error(method + ' → ' + JSON.stringify(m.error))) : resolve(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error('evaluate 失败：' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shotTo = async (name) => { const shot = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(shot.data, 'base64')); };
const waitReady = async () => { for (let i = 0; i < 80; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } await sleep(1000); };

const snapExpr = `(function(){
  var bar=document.querySelector('.subtabs.lab-book-picker'); if(!bar) return {exists:false};
  var books=Array.from(bar.querySelectorAll('.lbp-book')).filter(function(b){return !b.hidden;}).map(function(b){return {id:b.dataset.book,name:b.querySelector('span').textContent,count:+b.querySelector('small').textContent,on:b.classList.contains('on')};});
  var groups={};
  Array.from(bar.querySelectorAll('.lbp-group')).forEach(function(g){
    groups[g.dataset.book]={hidden:g.hidden,cards:Array.from(g.querySelectorAll(':scope > button.subtab')).map(function(b){return {key:b.dataset.phy||b.dataset.chem||b.dataset.bio||b.dataset.math||b.id||'',title:(b.querySelector('.lbp-card-title')||b).textContent.trim(),tag:(b.querySelector('.lbp-tag')||{textContent:''}).textContent,meta:(b.querySelector('.lbp-card-meta')||{textContent:''}).textContent,on:b.classList.contains('on'),visible:g.hidden===false&&b.offsetParent!==null};})};
  });
  var on=bar.querySelector('.lbp-book.on');
  var title=bar.querySelector('.lbp-bar b'), meta=bar.querySelector('.lbp-bar span');
  var activeTab=document.querySelector('.subtabs .subtab.on');
  return {exists:true,subject:bar.dataset.bookPicker,activeBook:on?on.dataset.book:'',books:books,groups:groups,title:title?title.textContent:'',meta:meta?meta.textContent:'',activeTabKey:activeTab?(activeTab.dataset.phy||activeTab.dataset.chem||activeTab.dataset.bio||activeTab.dataset.math||activeTab.id||''):'',scrollW:document.documentElement.scrollWidth,innerW:innerWidth,barRect:(function(){var r=bar.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)};})()};
})()`;
const snap = () => evaluate(snapExpr);
const visibleKeys = (s) => Object.values(s.groups).flatMap((g) => g.hidden ? [] : g.cards.filter((c) => c.visible).map((c) => c.key));
const activeStyleExpr = `(function(){ var b=document.querySelector('.lbp-book.on'), c=document.querySelector('.lbp-group:not([hidden]) .subtab.lbp-card.on')||document.querySelector('.lbp-group:not([hidden]) .subtab.lbp-card'); if(!b||!c) return null; var sb=getComputedStyle(b), sc=getComputedStyle(c); return {dataBase:document.documentElement.getAttribute('data-base'),hasLabBase:typeof window.LabBase,bookBg:sb.backgroundColor,bookColor:sb.color,bookRadius:sb.borderRadius,cardBg:sc.backgroundColor,cardColor:sc.color,cardRadius:sc.borderRadius}; })()`;

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });
const report = { pages: {}, actions: {}, responsive: {}, base: {}, errors: {} };
let goSeq = 0;
const go = async (file, hash) => { await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(file) + '?smoke=' + (++goSeq) + '&t=' + Date.now() + hash }); await waitReady(); };

await go('物理演示.html', '#incline');
report.pages.phy = await snap();
await shotTo('picker-phy-p1.png');

const phy0 = report.pages.phy;
report.actions.phyBookP2 = await evaluate(`(function(){ document.querySelector('.lbp-book[data-book="p2"]').click(); return 1; })()`);
await sleep(160);
report.actions.phyAfterP2Book = await snap();
report.actions.phyAfterP2Book.activeExperimentKept = await evaluate(`(document.querySelector('.subtab.on')||{}).dataset ? document.querySelector('.subtab.on').dataset.phy : ''`);

await evaluate(`document.querySelector('.subtab[data-phy="projectile"]').click(); 1`);
await sleep(220);
report.actions.phyProjectile = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('phy-projectile')).display!=='none'`) };

await evaluate(`document.querySelector('.lbp-book[data-book="p2"]').click(); 1`);
await evaluate(`document.querySelector('.subtab[data-phy="em"]').click(); 1`);
await sleep(260);
report.actions.phyHiddenEm = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('phy-em')).display!=='none'`), on: await evaluate(`document.querySelector('.subtab[data-phy="em"]').classList.contains('on')`) };

await evaluate(`document.querySelector('.lbp-book[data-book="zh"]').click(); 1`);
await sleep(120);
report.actions.phyZh = await snap();
await evaluate(`document.getElementById('phy-tab-units').click(); 1`);
await sleep(260);
report.actions.phyUnits = { snap: await snap(), panelVisible: await evaluate(`(function(){var p=document.getElementById('phy-units'); return !!p && getComputedStyle(p).display!=='none';})()`), unitsOn: await evaluate(`document.getElementById('phy-tab-units').classList.contains('on')`) };

await evaluate(`document.querySelector('.subtab[data-phy="wl-b8"]').click(); 1`);
await sleep(260);
report.actions.phyHiddenWlb8 = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('phy-wl-b8')).display!=='none'`), on: await evaluate(`document.querySelector('.subtab[data-phy="wl-b8"]').classList.contains('on')`) };

report.base.coldlight = await evaluate(activeStyleExpr);
await evaluate(`(function(){ var s=document.createElement('style'); s.id='smoke-no-transition'; s.textContent='*{transition:none!important;animation:none!important}'; document.head.appendChild(s); return 1; })()`);
report.base.setSovietReturned = await evaluate(`String(window.LabBase && window.LabBase.set('soviet'))`);
await sleep(250);
report.base.soviet = await evaluate(activeStyleExpr);
await shotTo('picker-phy-soviet.png');
await evaluate(`String(window.LabBase && window.LabBase.set('coldlight'))`);
await sleep(250);
report.base.restored = await evaluate(activeStyleExpr);
await evaluate(`(function(){ var s=document.getElementById('smoke-no-transition'); if(s) s.remove(); return 1; })()`);

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await go('物理演示.html', '#incline');
report.responsive.phyNarrow = await snap();
await shotTo('picker-phy-narrow-390.png');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1250, deviceScaleFactor: 1, mobile: false });

await go('化学演示.html', '#bench');
report.pages.chem = await snap();
await shotTo('picker-chem.png');
await evaluate(`document.querySelector('.subtab[data-chem="titration"]').click(); 1`);
await sleep(220);
report.actions.chemHiddenTitration = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('chem-titration')).display!=='none'`), on: await evaluate(`document.querySelector('.subtab[data-chem="titration"]').classList.contains('on')`) };
await evaluate(`document.querySelector('.lbp-book[data-book="zh"]').click(); 1`);
await evaluate(`document.getElementById('chem-tab-units').click(); 1`);
await sleep(220);
report.actions.chemUnits = { snap: await snap(), panelVisible: await evaluate(`(function(){var p=document.getElementById('chem-units'); return !!p && getComputedStyle(p).display!=='none';})()`), unitsOn: await evaluate(`document.getElementById('chem-tab-units').classList.contains('on')`) };

await go('生物演示.html', '#microscope');
report.pages.bio = await snap();
await shotTo('picker-bio.png');
await evaluate(`document.querySelector('.lbp-book[data-book="sx1"]').click(); 1`);
await evaluate(`document.querySelector('.subtab[data-bio="bio-exam"]').click(); 1`);
await sleep(260);
report.actions.bioHiddenExam = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('bio-exam')).display!=='none'`), on: await evaluate(`document.querySelector('.subtab[data-bio="bio-exam"]').classList.contains('on')`) };

await go('数学演示.html', '#func');
report.pages.math = await snap();
await shotTo('picker-math.png');
await evaluate(`document.getElementById('mathTabFamily').click(); 1`);
await sleep(240);
report.actions.mathFamily = { snap: await snap(), familyOn: await evaluate(`document.getElementById('mathTabFamily').classList.contains('on')`), activeModule: await evaluate(`(function(){var m=document.querySelector('#view-math .math-module.on'); return m?m.id:'';})()`) };
await evaluate(`document.querySelector('.lbp-book[data-book="m1"]').click(); 1`);
await evaluate(`document.querySelector('.subtab[data-math="seq"]').click(); 1`);
await sleep(280);
report.actions.mathHiddenSeq = { snap: await snap(), panelVisible: await evaluate(`getComputedStyle(document.getElementById('math-seq')).display!=='none'`), on: await evaluate(`document.querySelector('.subtab[data-math="seq"]').classList.contains('on')`) };
await evaluate(`document.querySelector('.subtab[data-math="bayes"]').click(); 1`);
await sleep(260);
report.actions.mathHiddenBayes = { snap: await snap(), panelVisible: await evaluate(`(function(){var p=document.getElementById('math-bayes');return !!p&&getComputedStyle(p).display!=='none';})()`), on: await evaluate(`document.querySelector('.subtab[data-math="bayes"]').classList.contains('on')`) };

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
const books = (s) => s.exists ? s.books.map((b) => b.name + ':' + b.count).join('|') : 'none';
const countMap = (s) => Object.fromEntries(s.books.map((b) => [b.id, b.count]));
const keys = (s, id) => s.groups[id].cards.map((c) => c.key);
const checks = {
  phyExists: report.pages.phy.exists && report.pages.phy.subject === 'phy',
  phyBooks: books(report.pages.phy) === '必修一:6|必修二:2|必修三:2|选择性必修一:3|选择性必修二:14|选择性必修三:1|综合:6',
  phySensorBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'sensor' && c.title.includes('传感器') && c.meta.includes('第五章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'sensor' && c.title.includes('传感器') && c.meta.includes('第五章')),
  phyResonanceBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'resonance' && c.title.includes('阻抗与谐振') && c.meta.includes('第三章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'resonance' && c.title.includes('阻抗与谐振') && c.meta.includes('第三章')),
  phySpectrumBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'spectrum' && c.title.includes('电磁波谱') && c.meta.includes('第四章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'spectrum' && c.title.includes('电磁波谱') && c.meta.includes('第四章')),
  phyCycloBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'cyclo' && c.title.includes('回旋加速器') && c.meta.includes('第一章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'cyclo' && c.title.includes('回旋加速器') && c.meta.includes('第一章')),
  phyAmpereBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'ampere' && c.title.includes('安培力') && c.meta.includes('第一章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'ampere' && c.title.includes('安培力') && c.meta.includes('第一章')),
  phyMassBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'mass' && c.title.includes('质谱仪') && c.meta.includes('第一章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'mass' && c.title.includes('质谱仪') && c.meta.includes('第一章')),
  phySelectorBooked: report.pages.phy.groups.x2.cards.some((c) => c.key === 'selector' && c.title.includes('速度选择器') && c.meta.includes('第一章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'selector' && c.title.includes('速度选择器') && c.meta.includes('第一章')),
  phyVisibleP1: JSON.stringify(visibleKeys(report.pages.phy)) === JSON.stringify(['incline', 'spring', 'equilibrium', 'wl-kinematics', 'wl-b2', 'wl-b3']),
  phyCardMeta: report.pages.phy.groups.p1.cards.every((c) => c.title && c.tag && c.meta) && report.pages.phy.groups.p1.cards[0].tag === '力学' && report.pages.phy.groups.p1.cards[0].meta.indexOf('第四章') >= 0,
  phyDynamicInZh: ['shuli', 'shuli-adv', 'phy-tab-units', 'problem', 'phy-exam', 'graph'].every((k) => keys(report.pages.phy, 'zh').includes(k)),
  phyBookFilterKeepsExperiment: report.actions.phyAfterP2Book.activeBook === 'p2' && report.actions.phyAfterP2Book.activeExperimentKept === 'incline' && JSON.stringify(visibleKeys(report.actions.phyAfterP2Book)) === JSON.stringify(['projectile', 'wl-b4']) && report.actions.phyAfterP2Book.groups.p1.hidden === true,
  phyProjectileClick: report.actions.phyProjectile.panelVisible && report.actions.phyProjectile.snap.activeBook === 'p2' && report.actions.phyProjectile.snap.activeTabKey === 'projectile' && report.actions.phyProjectile.snap.groups.p2.cards.find((c) => c.key === 'projectile').on,
  phyHiddenEmAutoSwitchesBook: report.actions.phyHiddenEm.panelVisible && report.actions.phyHiddenEm.on && report.actions.phyHiddenEm.snap.activeBook === 'x2' && report.actions.phyHiddenEm.snap.groups.x2.hidden === false && report.actions.phyHiddenEm.snap.groups.x2.cards.find((c) => c.key === 'em').on && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'transformer') && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'lenz' && c.title.includes('楞次定律') && c.meta.includes('第二章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'ac' && c.title.includes('交变电流') && c.meta.includes('第三章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'osc' && c.title.includes('电磁振荡') && c.meta.includes('第四章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'comm' && c.title.includes('无线电波') && c.meta.includes('第四章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'selector' && c.meta.includes('第一章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'sensor' && c.meta.includes('第五章')) && report.actions.phyHiddenEm.snap.groups.x2.cards.some((c) => c.key === 'resonance' && c.meta.includes('第三章')),
  phyUnitsWorksInZh: report.actions.phyUnits.panelVisible && report.actions.phyUnits.unitsOn && report.actions.phyUnits.snap.activeBook === 'zh' && report.actions.phyUnits.snap.books.find((b) => b.id === 'zh').on === true,
  phyHiddenWlb8AutoSwitches: report.actions.phyHiddenWlb8.panelVisible && report.actions.phyHiddenWlb8.on && report.actions.phyHiddenWlb8.snap.activeBook === 'x3' && report.actions.phyHiddenWlb8.snap.groups.x3.cards[0].key === 'wl-b8' && report.actions.phyHiddenWlb8.snap.groups.x3.cards[0].meta.indexOf('选必三') >= 0,
  baseStylesDiffer: report.base.coldlight && report.base.soviet && report.base.coldlight.dataBase === 'coldlight' && report.base.soviet.dataBase === 'soviet' && report.base.restored && report.base.restored.dataBase === 'coldlight' && report.base.coldlight.cardBg !== report.base.soviet.cardBg && report.base.soviet.cardRadius === '0px' && report.base.restored.cardRadius === '2px' && report.base.soviet.bookRadius === '0px' && report.base.restored.bookRadius === '2px' && report.base.soviet.bookBg !== report.base.coldlight.bookBg && report.base.restored.cardBg === report.base.coldlight.cardBg,
  narrowPhyFits: report.responsive.phyNarrow.exists && report.responsive.phyNarrow.scrollW <= report.responsive.phyNarrow.innerW + 1 && visibleKeys(report.responsive.phyNarrow).length === 6 && report.responsive.phyNarrow.barRect.w <= 390,
  chemBooks: books(report.pages.chem) === '必修一:4|选择性必修一:3|综合:3' && JSON.stringify(visibleKeys(report.pages.chem)) === JSON.stringify(['bench', 'co2', 'prep', 'limit']) && keys(report.pages.chem, 'zh').includes('chem-tab-units'),
  chemHiddenTitration: report.actions.chemHiddenTitration.panelVisible && report.actions.chemHiddenTitration.on && report.actions.chemHiddenTitration.snap.activeBook === 'hx1' && report.actions.chemHiddenTitration.snap.activeTabKey === 'titration',
  chemUnitsKeepsBookTab: report.actions.chemUnits.panelVisible && report.actions.chemUnits.unitsOn && report.actions.chemUnits.snap.activeBook === 'zh' && report.actions.chemUnits.snap.books.find((b) => b.id === 'zh').on === true,
  bioBooks: books(report.pages.bio) === '必修1:6|选择性必修1:1|综合:2' && JSON.stringify(visibleKeys(report.pages.bio)) === JSON.stringify(['microscope', 'plasmolysis', 'transport', 'respiration', 'pigments', 'planar']) && keys(report.pages.bio, 'zh').includes('units'),
  bioHiddenExam: report.actions.bioHiddenExam.panelVisible && report.actions.bioHiddenExam.on && report.actions.bioHiddenExam.snap.activeBook === 'zh' && report.actions.bioHiddenExam.snap.activeTabKey === 'bio-exam',
  mathBooks: books(report.pages.math) === '必修一:6|必修二:5|选择性必修一:3|选择性必修二:2|选择性必修三:9|综合:2' && JSON.stringify(visibleKeys(report.pages.math)) === JSON.stringify(['func', 'mathTabFamily', 'explog', 'zero', 'ineq', 'trig']),
  mathFamily: report.actions.mathFamily.familyOn && report.actions.mathFamily.snap.activeBook === 'm1' && report.actions.mathFamily.activeModule === 'math-family',
  mathHiddenSeq: report.actions.mathHiddenSeq.panelVisible && report.actions.mathHiddenSeq.on && report.actions.mathHiddenSeq.snap.activeBook === 'mx2' && report.actions.mathHiddenSeq.snap.activeTabKey === 'seq',
  mathHiddenBayes: report.actions.mathHiddenBayes.panelVisible && report.actions.mathHiddenBayes.on && report.actions.mathHiddenBayes.snap.activeBook === 'mx3' && report.actions.mathHiddenBayes.snap.activeTabKey === 'bayes',
  noErrors: events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0
};
report.checks = checks;
report.pass = Object.values(checks).every(Boolean);
fs.writeFileSync(path.join(OUT, 'lab-book-picker-smoke.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ pass: report.pass, checks: report.checks, failed: Object.keys(checks).filter((k) => !checks[k]), errors: report.errors }, null, 2));
try { ws.close(); } catch { /* ignore */ }
try { edge.kill(); } catch { /* ignore */ }
server.close();
process.exit(report.pass ? 0 : 1);
