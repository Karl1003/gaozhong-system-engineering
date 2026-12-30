/* smoke-model-math.mjs — 模型积木工坊 + 数学函数家族真实 Edge 冒烟
 * 用法：node smoke-model-math.mjs <zones/lab 目录> <输出目录>
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
const LAB = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => { try { const u = new URL(req.url, 'http://127.0.0.1'); if (u.pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; } const fp = path.join(LAB, decodeURIComponent(u.pathname.replace(/^\/+/, ''))); if (!fp.startsWith(LAB)) { res.writeHead(403); res.end(); return; } const body = fs.readFileSync(fp); res.writeHead(200, { 'content-type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' }); res.end(body); } catch (e) { console.error('[http 404]', req.url, e.message); try { res.writeHead(404); res.end('not found'); } catch { /* already sent */ } } });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + server.address().port;
const PORT = 9600 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-ldb-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
let wsUrl = null;
for (let i = 0; i < 60 && !wsUrl; i++) { await sleep(250); try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = l.find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { /* wait */ } }
if (!wsUrl) { edge.kill(); server.close(); console.error('CDP not reachable'); process.exit(2); }
const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const pending = new Map(); const events = { exceptions: [], consoleErrors: [], logErrors: [] };
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') events.exceptions.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') events.consoleErrors.push(m.params.args.map((a) => a.value || a.description || '').join(' ')); if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') events.logErrors.push((m.params.entry.url || '') + ' ' + m.params.entry.text); };
const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const timer = setTimeout(() => { pending.delete(id); rej(new Error('CDP timeout: ' + method)); }, 20000); pending.set(id, (m) => { clearTimeout(timer); m.error ? rej(new Error(method + ' ' + JSON.stringify(m.error))) : res(m.result); }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const goto = async (page) => { console.error('[goto]', page); const [pagePath, pageHash] = page.split('#'); await send('Page.navigate', { url: BASE + '/' + encodeURIComponent(pagePath) + (pageHash ? '#' + pageHash : '') }); for (let i = 0; i < 80; i++) { await sleep(200); if (await evaluate('document.readyState') === 'complete') break; } await sleep(900); console.error('[loaded]', page); };
const shot = async (name) => { const s = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64')); };
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const report = { checks: {}, errors: {} };

/* 1. 模型演示 · 粒子积木工坊 */
await goto('模型演示.html');
report.checks.modelKitLoaded = await evaluate(`!!window.ModelKit && !!document.getElementById('modelTabKit') && !!document.getElementById('mkCanvas')`);
await evaluate(`document.getElementById('modelTabKit').click(); 1`);
await sleep(700);
report.checks.kitOpen = await evaluate(`(function(){
  var st=ModelKit.view.state;
  return {
    tabOn:document.getElementById('modelTabKit').classList.contains('on'),
    panelShown:getComputedStyle(document.getElementById('modelKit')).display!=='none',
    viewHidden:getComputedStyle(document.getElementById('modelView')).display==='none',
    paletteCount:document.querySelectorAll('#mkPalette .mk-mod-btn').length,
    particleCount:document.querySelectorAll('#mkParticles .mk-mod-btn').length,
    templateCount:document.querySelectorAll('#mkTemplates .mk-tpl-btn').length,
    atoms:st.model.atoms.length, bonds:st.model.bonds.length, formula:document.getElementById('mkFormula').textContent,
    valence:document.getElementById('mkValence').textContent.slice(0,80)
  };
})()`);
await shot('model-kit-h2o.png');
await evaluate(`document.querySelector('#mkTemplates [data-tpl="c6h6"]').click(); 1`);
await sleep(300);
report.checks.kitBenzene = await evaluate(`(function(){ var st=ModelKit.view.state; return { atoms:st.model.atoms.length, bonds:st.model.bonds.length, formula:document.getElementById('mkFormula').textContent, ok:document.getElementById('mkValence').textContent.includes('价键自检通过') }; })()`);
await evaluate(`document.querySelector('#mkTemplates [data-tpl="h-atom"]').click(); 1`);
await sleep(300);
report.checks.kitHydrogenAtom = await evaluate(`(function(){ var st=ModelKit.view.state; return { atoms:st.model.atoms.map(function(a){return a.el;}), guides:st.model.guides.length, ok:document.getElementById('mkValence').textContent.includes('价键自检通过') }; })()`);
await shot('model-kit-h-atom.png');
/* 电子单球 + 换元素改颜色 */
await evaluate(`document.getElementById('mkClear').click(); 1`);
await sleep(200);
await evaluate(`document.querySelector('#mkParticles [data-el="electron"]').click(); 1`);
await sleep(200);
report.checks.kitElectronOnly = await evaluate(`(function(){ var st=ModelKit.view.state; return { atoms:st.model.atoms.length, el:st.model.atoms[0]&&st.model.atoms[0].el, radius:ModelKit.ELEMENTS.electron.radius }; })()`);
await evaluate(`document.querySelector('#mkTemplates [data-tpl="h2o"]').click(); 1`);
await sleep(250);
const beforeColor = await evaluate(`(function(){ var a=ModelKit.view.state.model.atoms[0]; return { el:a.el, color:a.color, formula:document.getElementById('mkFormula').textContent }; })()`);
await evaluate(`(function(){ ModelKit.view.state.selected=ModelKit.view.state.model.atoms[0].id; document.querySelector('#mkPalette [data-el="N"]').click(); return 1; })()`);
await sleep(250);
report.checks.kitReplaceElement = await evaluate(`(function(){ var a=ModelKit.view.state.model.atoms[0]; return { beforeEl:'${beforeColor.el}', afterEl:a.el, beforeColor:'${beforeColor.color}', afterColor:a.color, changed:a.color!=='${beforeColor.color}', formula:document.getElementById('mkFormula').textContent, paletteCount:document.querySelectorAll('#mkPalette .mk-mod-btn').length }; })()`);
/* 成键模式 + 键级按钮 */
await evaluate(`document.getElementById('mkModeBond').click(); document.querySelector('#mkBondOrders [data-order="2"]').click(); 1`);
await sleep(150);
report.checks.kitBondControls = await evaluate(`(function(){ var st=ModelKit.view.state; return { bondMode:st.bondMode, order:st.bondOrder, btnOn:document.getElementById('mkModeBond').getAttribute('aria-pressed'), orderBtn:document.querySelector('#mkBondOrders [data-order="2"]').getAttribute('aria-pressed') }; })()`);
/* 保存记录本 */
await evaluate(`document.getElementById('mkSave').click(); 1`);
await sleep(200);
report.checks.kitSave = await evaluate(`document.getElementById('mkStatus').textContent`);

/* 2. 数学演示 · 函数家族与层级（用 #trig 进入，避开旧 #func 图像模型 iframe 的既有 404） */
await goto('数学演示.html#trig');
report.checks.mathFamilyLoaded = await evaluate(`!!window.MathFunctionFamily && !!document.getElementById('mathTabFamily') && !!document.getElementById('math-family')`);
await evaluate(`document.getElementById('mathTabFamily').click(); 1`);
await sleep(500);
report.checks.mathFamilyOpen = await evaluate(`(function(){
  var sec=document.getElementById('math-family');
  return {
    tabOn:document.getElementById('mathTabFamily').classList.contains('on'),
    sectionOn:sec.classList.contains('on'),
    otherVisible:Array.from(document.querySelectorAll('.math-module')).filter(function(s){ return s!==sec && getComputedStyle(s).display!=='none'; }).length,
    railNodes:document.querySelectorAll('#mfRail .mf-node').length,
    tableRows:document.querySelectorAll('#mfTableBody tr').length,
    relationCards:document.querySelectorAll('#mfRelationCards .mf-rel-card').length,
    name:document.getElementById('mfName').textContent,
    legend:document.querySelectorAll('#mfLegend span').length,
    canvasW:document.getElementById('mfCanvas').width,
    canvasH:document.getElementById('mfCanvas').height,
    hash:location.hash, pos:document.getElementById('mathPos').textContent
  };
})()`);
await shot('math-function-family-linear.png');
/* 切到二次函数 */
await evaluate(`document.querySelector('#mfRail [data-family="quadratic"]').click(); 1`);
await sleep(300);
report.checks.mathQuadratic = await evaluate(`(function(){ return { name:document.getElementById('mfName').textContent, legend:document.querySelectorAll('#mfLegend span').length, pairShown:getComputedStyle(document.getElementById('mfPairWrap')).display!=='none', props:document.querySelectorAll('#mfProps .mf-prop').length }; })()`);
/* 切到指数函数并勾选反函数同屏 */
await evaluate(`document.querySelector('#mfRail [data-family="exponential"]').click(); 1`);
await sleep(300);
report.checks.mathExponentialBeforePair = await evaluate(`(function(){ return { name:document.getElementById('mfName').textContent, pairShown:getComputedStyle(document.getElementById('mfPairWrap')).display!=='none', legend:document.querySelectorAll('#mfLegend span').length }; })()`);
await evaluate(`document.getElementById('mfPair').click(); 1`);
await sleep(300);
report.checks.mathExponentialPair = await evaluate(`(function(){ return { legend:Array.from(document.querySelectorAll('#mfLegend span')).map(function(s){return s.textContent;}), note:document.getElementById('mfGraphNote').textContent, caption:document.getElementById('mfCaption').textContent.slice(0,50) }; })()`);
await shot('math-function-relation-pair.png');
/* 关系卡跳转到对数函数 */
await evaluate(`(function(){ var b=Array.from(document.querySelectorAll('#mfRelations [data-family]')).filter(function(x){return x.getAttribute('data-family')==='logarithmic';})[0]; if(b) b.click(); return 1; })()`);
await sleep(300);
report.checks.mathRelationJump = await evaluate(`document.getElementById('mfName').textContent`);
/* 保存 + 切到别的数学 tab 再回来 */
await evaluate(`document.getElementById('mfFamilySave').click(); 1`);
await sleep(150);
report.checks.mathSaveMsg = await evaluate(`document.getElementById('mfSaveMsg').textContent`);
await evaluate(`document.querySelector('.subtab[data-math="trig"]').click(); 1`);
await sleep(300);
report.checks.mathSwitchAway = await evaluate(`(function(){ return { familyOn:document.getElementById('math-family').classList.contains('on'), familyTabOn:document.getElementById('mathTabFamily').classList.contains('on'), trigOn:document.getElementById('math-trig').classList.contains('on'), hash:location.hash }; })()`);
await evaluate(`document.getElementById('mathTabFamily').click(); 1`);
await sleep(300);
report.checks.mathBack = await evaluate(`(function(){ return { familyOn:document.getElementById('math-family').classList.contains('on'), trigOn:document.getElementById('math-trig').classList.contains('on'), hash:location.hash }; })()`);
/* hash 直达 */
await goto('数学演示.html#family');
await sleep(700);
report.checks.mathHashDirect = await evaluate(`(function(){ return { familyOn:document.getElementById('math-family').classList.contains('on'), tabOn:document.getElementById('mathTabFamily').classList.contains('on'), name:document.getElementById('mfName').textContent }; })()`);
await shot('math-function-family-direct.png');

report.pass = report.checks.modelKitLoaded && report.checks.kitOpen.panelShown && report.checks.kitOpen.viewHidden && report.checks.kitOpen.paletteCount >= 17 && report.checks.kitOpen.particleCount === 3 && report.checks.kitOpen.templateCount >= 12 && report.checks.kitOpen.atoms === 3 && report.checks.kitOpen.bonds === 2 && report.checks.kitOpen.formula === 'H₂O' && report.checks.kitOpen.valence.includes('价键自检通过')
  && report.checks.kitBenzene.atoms === 12 && report.checks.kitBenzene.bonds === 12 && report.checks.kitBenzene.ok
  && report.checks.kitHydrogenAtom.atoms.includes('electron') && report.checks.kitHydrogenAtom.guides === 1 && report.checks.kitHydrogenAtom.ok
  && report.checks.kitElectronOnly.atoms === 1 && report.checks.kitElectronOnly.el === 'electron'
  && report.checks.kitReplaceElement.afterEl === 'N' && report.checks.kitReplaceElement.changed && report.checks.kitReplaceElement.formula.includes('N')
  && report.checks.kitBondControls.bondMode === true && report.checks.kitBondControls.order === 2 && report.checks.kitBondControls.btnOn === 'true' && report.checks.kitBondControls.orderBtn === 'true'
  && /已保存/.test(report.checks.kitSave)
  && report.checks.mathFamilyLoaded && report.checks.mathFamilyOpen.tabOn && report.checks.mathFamilyOpen.sectionOn && report.checks.mathFamilyOpen.otherVisible === 0 && report.checks.mathFamilyOpen.railNodes === 7 && report.checks.mathFamilyOpen.tableRows === 7 && report.checks.mathFamilyOpen.relationCards === 4 && report.checks.mathFamilyOpen.name === '一次函数' && report.checks.mathFamilyOpen.legend === 3 && report.checks.mathFamilyOpen.canvasW > 0 && report.checks.mathFamilyOpen.canvasH > 0
  && report.checks.mathQuadratic.name === '二次函数' && report.checks.mathQuadratic.legend === 3 && !report.checks.mathQuadratic.pairShown && report.checks.mathQuadratic.props >= 8
  && report.checks.mathExponentialBeforePair.name === '指数函数' && report.checks.mathExponentialBeforePair.pairShown && report.checks.mathExponentialBeforePair.legend === 2
  && report.checks.mathExponentialPair.legend.length === 3 && report.checks.mathExponentialPair.legend.some((t) => t.includes('y = x')) && report.checks.mathExponentialPair.note.includes('对数函数')
  && report.checks.mathRelationJump === '对数函数'
  && /已保存/.test(report.checks.mathSaveMsg)
  && !report.checks.mathSwitchAway.familyOn && !report.checks.mathSwitchAway.familyTabOn && report.checks.mathSwitchAway.trigOn
  && report.checks.mathBack.familyOn && !report.checks.mathBack.trigOn
  && report.checks.mathHashDirect.familyOn && report.checks.mathHashDirect.tabOn;
report.errors = { exceptions: events.exceptions.slice(), consoleErrors: events.consoleErrors.slice(), logErrors: events.logErrors.slice() };
report.pass = report.pass && report.errors.exceptions.length === 0 && report.errors.consoleErrors.length === 0 && report.errors.logErrors.length === 0;
fs.writeFileSync(path.join(OUT, 'edge-smoke-model-math.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
ws.close(); edge.kill(); try { server.close(); } catch { /* ignore */ }
setTimeout(() => { try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* locked */ } }, 1200);
