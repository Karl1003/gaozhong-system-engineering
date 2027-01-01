import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';

const LAB = path.resolve(process.argv[2]);
const APP = path.resolve(LAB, '..', '..');
const OUT = path.resolve(process.argv[3]);
const RESULT_DIR = path.join(OUT, 'result');
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
if (!EDGE) { console.error('msedge.exe not found'); process.exit(2); }
fs.mkdirSync(RESULT_DIR, { recursive: true });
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
const PORT = 12600 + Math.floor(Math.random() * 400);
const PROFILE = path.join(os.tmpdir(), 'edge-a11y-r33-' + Date.now());
const edge = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE, '--window-size=1440,1320', 'about:blank'], { stdio: 'ignore' });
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
const waitReady = async () => { for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evaluate('document.readyState') === 'complete') break; } catch { /* wait */ } } };
const setMedia = (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] });
const go = async (file, suffix, waitMs) => { await send('Page.navigate', { url: BASE + '/zones/lab/' + encodeURIComponent(file) + suffix }); await waitReady(); await sleep(waitMs); };
const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', Object.assign({ type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 }, extra));

await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1320, deviceScaleFactor: 1, mobile: false });
await setMedia('no-preference');

const report = { suites: {}, errors: {}, pass: false };
const assert = (cond, msg) => { if (!cond) throw new Error(msg); };

await go('物理演示.html', '?smoke=1#incline', 1400);

const paletteBefore = await evaluate(`(function(){ var inp=document.getElementById('paletteInput'); if(!inp) return null; var cs=getComputedStyle(inp); return {ws:cs.outlineWidth, style:cs.outlineStyle, shadow:cs.boxShadow, open:document.getElementById('paletteOverlay').classList.contains('open')}; })()`);
assert(paletteBefore && paletteBefore.open === false, '命令面板初始不应打开：' + JSON.stringify(paletteBefore));
await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75 });
await send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75 });
await sleep(450);
const palette = await evaluate(`(function(){
  var inp=document.getElementById('paletteInput');
  var cs=getComputedStyle(inp);
  var out={open:document.getElementById('paletteOverlay').classList.contains('open'), focused:document.activeElement===inp, fv:inp.matches(':focus-visible'), outlineWidth:cs.outlineWidth, outlineStyle:cs.outlineStyle, outlineOffset:cs.outlineOffset, outlineColor:cs.outlineColor, boxShadow:cs.boxShadow};
  var btn=document.getElementById('paletteClose'); if(btn) btn.click();
  return out;
})()`);
report.suites.paletteFocus = { before: paletteBefore, after: palette };
assert(palette.open === true && palette.focused === true, '命令面板未打开或输入框未聚焦：' + JSON.stringify(palette));
assert(palette.fv === true && parseFloat(palette.outlineWidth) >= 2 && palette.outlineStyle === 'solid', '命令面板输入框焦点环不足 2px：' + JSON.stringify(palette));
assert(palette.outlineWidth !== paletteBefore.ws || palette.outlineStyle !== paletteBefore.style, '聚焦前后样式无差异');
await sleep(200);
await shotTo('a11y-palette.png');

const pred = await evaluate(`(function(){
  var cp=document.getElementById('coachPredict'); if(!cp) return {err:'no coachPredict'};
  cp.click();
  return new Promise(function(res){ setTimeout(function(){
    var opts=document.querySelectorAll('#cmBody .pred-opt');
    if(!opts.length){ res({err:'no pred-opt', modal:document.getElementById('coachModal').className}); return; }
    opts[0].click();
    setTimeout(function(){
      var rev=document.getElementById('predReveal');
      if(!rev){ res({err:'no predReveal', html:document.getElementById('cmBody').innerHTML.slice(0,200)}); return; }
      rev.click();
      setTimeout(function(){
        var list=Array.prototype.map.call(document.querySelectorAll('#cmBody .pred-opt'), function(b){
          var cs=getComputedStyle(b);
          return {cls:b.className, label:b.getAttribute('aria-label'), ariaDisabled:b.getAttribute('aria-disabled'), disabled:b.disabled, opacity:cs.opacity, cursor:cs.cursor, text:b.textContent};
        });
        var okEl=document.querySelector('#cmBody .pred-opt.ok');
        var badEl=document.querySelector('#cmBody .pred-opt.bad');
        var out={count:list.length, opts:list, hasOk:!!okEl, hasBad:!!badEl, okLabel:okEl?okEl.getAttribute('aria-label'):null, badLabel:badEl?badEl.getAttribute('aria-label'):null};
        var rst=document.getElementById('predReset'); if(rst) rst.click();
        var cl=document.getElementById('cmClose'); if(cl) cl.click();
        res(out);
      },260);
    },260);
  },360); });
})()`);
report.suites.prediction = pred;
assert(pred.err === undefined, '预测弹窗流程失败：' + JSON.stringify(pred));
assert(pred.hasOk === true && typeof pred.okLabel === 'string' && pred.okLabel.indexOf('正确选项：') === 0, '正确项缺中文 aria-label：' + JSON.stringify({ ok: pred.okLabel, hasOk: pred.hasOk }));
if (pred.hasBad) assert(pred.badLabel && pred.badLabel.indexOf('错误选项：') === 0, '错选项缺中文 aria-label：' + pred.badLabel);
pred.opts.forEach((o) => {
  assert(o.disabled === true && o.ariaDisabled === 'true', '揭晓后选项应 disabled + aria-disabled：' + JSON.stringify(o));
  assert(parseFloat(o.opacity) <= 0.6, '禁用态 opacity 应 ≤0.6：' + o.opacity);
  assert(o.cursor === 'not-allowed', '禁用态 cursor 应 not-allowed：' + o.cursor);
});
await sleep(150);
await evaluate('(document.getElementById("coachPredict").click(), 1)');
await sleep(320);
await shotTo('a11y-prediction.png');
await evaluate('(document.getElementById("cmClose").click(), 1)');

await go('化学演示.html', '?smoke=1#planar', 1700);

const planar = await evaluate(`(function(){
  var host=document.getElementById('chem-planar');
  var shown=host && getComputedStyle(host).display!=='none';
  if(host && !shown){ var t=document.querySelector('.subtab[data-chem="planar"]'); if(t) t.click(); }
  return new Promise(function(res){ setTimeout(function(){
    var cards=host?host.querySelectorAll('.cvp-card'):[];
    var cvs=host?Array.prototype.slice.call(host.querySelectorAll('canvas.cvp-canvas')):[];
    var ranges=host?Array.prototype.slice.call(host.querySelectorAll('input[type=range]')):[];
    var ids=ranges.map(function(r){return r.id;});
    var distinct=ids.filter(function(v,i){return v && ids.indexOf(v)===i;});
    var sticky=document.getElementById('labSticky');
    var lsPos=document.getElementById('lsPos'), lsNow=document.getElementById('lsNow');
    var out={
      shown:shown, cards:cards.length,
      canvases:cvs.map(function(c){return {label:c.getAttribute('aria-label'), vis:c.getBoundingClientRect().width>0};}),
      ranges:ranges.length, ids:ids, distinctIds:distinct.length,
      labels:ranges.map(function(r){return r.getAttribute('aria-label');}),
      stickyDisplay:sticky?getComputedStyle(sticky).display:null,
      stickyPos:lsPos?lsPos.textContent:null, stickyNow:lsNow?lsNow.textContent:null,
      stickyBodyHas:sticky?(sticky.textContent.indexOf('标准操作')>=0 && sticky.textContent.indexOf('为什么这样做')>=0 && sticky.textContent.indexOf('易错提醒')>=0):false
    };
    res(out);
  },900); });
})()`);
report.suites.planar = planar;
assert(planar.shown === true && planar.cards === 2, '化学 planar 未渲染 2 张卡片：' + JSON.stringify({ shown: planar.shown, cards: planar.cards }));
assert(planar.canvases.length === 2 && planar.canvases.every((c) => c.label && c.label.indexOf('图像') >= 0 && c.vis), 'planar 画布 aria-label/可见性异常：' + JSON.stringify(planar.canvases));
assert(planar.ranges === 9 && planar.distinctIds === 9, 'planar 滑杆应 9 个且 id 唯一：' + JSON.stringify({ n: planar.ranges, d: planar.distinctIds, ids: planar.ids }));
assert(planar.labels.length === 9 && planar.labels.every((l) => l && l.trim().length > 0), 'planar 滑杆 aria-label 不全：' + JSON.stringify(planar.labels));
assert(planar.stickyDisplay !== 'none' && planar.stickyPos === '1/5' && planar.stickyNow === '选卡片并读坐标含义', 'chem:planar 便签未显示首步：' + JSON.stringify({ d: planar.stickyDisplay, p: planar.stickyPos, n: planar.stickyNow }));
assert(planar.stickyBodyHas === true, 'chem:planar 便签缺标准操作/为什么/易错');
await shotTo('a11y-planar.png');

const nav = await evaluate(`(function(){
  var books=Array.prototype.slice.call(document.querySelectorAll('.lab-book-picker .lbp-book')).filter(function(b){return !b.hidden;});
  var target=null, max=0;
  books.forEach(function(b){ var id=b.getAttribute('data-book'); var g=document.querySelector('.lbp-group[data-book="'+id+'"]'); if(!g) return; var n=g.querySelectorAll(':scope > button.subtab').length; if(n>max){max=n; target=b;} });
  if(!target) return {err:'no book group'};
  target.click();
  var id=target.getAttribute('data-book');
  var g=document.querySelector('.lbp-group[data-book="'+id+'"]');
  var cards=Array.prototype.slice.call(g.querySelectorAll(':scope > button.subtab'));
  if(cards.length<2) return {err:'less than 2 cards in group', n:cards.length, id:id};
  var onBefore=document.querySelector('.lab-book-picker button.subtab.on');
  var onKey=onBefore?onBefore.getAttribute('data-lbp-key'):null;
  var visiblePanelBefore=Array.prototype.slice.call(document.querySelectorAll('#view-chem [id^="chem-"]')).filter(function(e){return e.id!=='chem-exam' && getComputedStyle(e).display!=='none';}).map(function(e){return e.id;});
  cards[0].focus();
  cards[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
  var afterRight=document.activeElement;
  var r1={idx:cards.indexOf(afterRight), sel:afterRight.getAttribute('aria-selected'), firstSel:cards[0].getAttribute('aria-selected'), key:afterRight.getAttribute('data-lbp-key')};
  afterRight.dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));
  var afterEnd=document.activeElement;
  afterEnd.dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));
  var afterHome=document.activeElement;
  cards[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true,cancelable:true}));
  var afterLeft=document.activeElement;
  var onAfter=document.querySelector('.lab-book-picker button.subtab.on');
  var visiblePanelAfter=Array.prototype.slice.call(document.querySelectorAll('#view-chem [id^="chem-"]')).filter(function(e){return e.id!=='chem-exam' && getComputedStyle(e).display!=='none';}).map(function(e){return e.id;});
  var hiddenFocusable=0;
  document.querySelectorAll('.lab-book-picker .lbp-group[hidden] button.subtab').forEach(function(b){ if(b.offsetParent!==null) hiddenFocusable++; });
  var out={bookId:id, bookCount:books.length, cards:cards.length, onKeyBefore:onKey, onKeyAfter:onAfter?onAfter.getAttribute('data-lbp-key'):null, right:r1, endIdx:cards.indexOf(afterEnd), homeIdx:cards.indexOf(afterHome), leftIdx:cards.indexOf(afterLeft), hiddenFocusable:hiddenFocusable, panelBefore:visiblePanelBefore, panelAfter:visiblePanelAfter};
  target.click();
  return out;
})()`);
report.suites.bookPickerNav = nav;
assert(nav.err === undefined, '课本选择器方向键测试失败：' + JSON.stringify(nav));
assert(nav.right.idx === 1 && nav.right.sel === 'true' && nav.right.firstSel === 'false', 'ArrowRight 未移动到下一卡或 aria-selected 未同步：' + JSON.stringify(nav.right));
assert(nav.onKeyBefore === nav.onKeyAfter, '方向键不应改变当前实验：' + nav.onKeyBefore + ' → ' + nav.onKeyAfter);
assert(JSON.stringify(nav.panelBefore) === JSON.stringify(nav.panelAfter), '方向键不应切换可见实验面板：' + JSON.stringify(nav.panelBefore) + ' vs ' + JSON.stringify(nav.panelAfter));
assert(nav.endIdx === nav.cards - 1 && nav.homeIdx === 0 && nav.leftIdx === nav.cards - 1, 'Home/End/ArrowLeft 回绕异常：' + JSON.stringify({ e: nav.endIdx, h: nav.homeIdx, l: nav.leftIdx, n: nav.cards }));
assert(nav.hiddenFocusable === 0, '隐藏分组仍可聚焦元素 ' + nav.hiddenFocusable);

const activeRect = await evaluate(`(function(){
  var books=Array.prototype.slice.call(document.querySelectorAll('.lab-book-picker .lbp-book')).filter(function(b){return !b.hidden;});
  var target=null, max=0;
  books.forEach(function(b){ var id=b.getAttribute('data-book'); var g=document.querySelector('.lbp-group[data-book="'+id+'"]'); if(!g) return; var n=g.querySelectorAll(':scope > button.subtab').length; if(n>max){max=n; target=b;} });
  target.click();
  var g=document.querySelector('.lbp-group[data-book="'+target.getAttribute('data-book')+'"]');
  var cards=Array.prototype.slice.call(g.querySelectorAll(':scope > button.subtab')).filter(function(c){return !c.classList.contains('on');});
  var card=cards[Math.min(1,cards.length-1)];
  var r=card.getBoundingClientRect();
  return {x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), key:card.getAttribute('data-lbp-key'), vis:card.offsetParent!==null};
})()`);
assert(activeRect.vis === true && activeRect.key, '找不到可点的非激活卡片：' + JSON.stringify(activeRect));

await setMedia('no-preference');
await mouse('mouseMoved', activeRect.x, activeRect.y);
await sleep(320);
const hoverStyle = await evaluate(`(function(){ var e=document.querySelector('.lbp-card[data-lbp-key="${activeRect.key}"]'); var cs=getComputedStyle(e); return {bg:cs.backgroundColor, transform:cs.transform}; })()`);
await mouse('mousePressed', activeRect.x, activeRect.y);
await sleep(220);
const pressStyle = await evaluate(`(function(){ var e=document.querySelector('.lbp-card[data-lbp-key="${activeRect.key}"]'); var cs=getComputedStyle(e); return {bg:cs.backgroundColor, transform:cs.transform, active:e.matches(':active')}; })()`);
await mouse('mouseReleased', activeRect.x, activeRect.y);
report.suites.activeFeedback = { target: activeRect, hover: hoverStyle, press: pressStyle };
assert(pressStyle.active === true, ':active 未命中卡片');
assert(pressStyle.transform !== 'none', '按下时 transform 应为非 none：' + pressStyle.transform);
assert(pressStyle.bg !== hoverStyle.bg, '按下底色应与 hover 不同：' + hoverStyle.bg + ' vs ' + pressStyle.bg);

await setMedia('reduce');
await mouse('mouseMoved', activeRect.x, activeRect.y);
await sleep(260);
await mouse('mousePressed', activeRect.x, activeRect.y);
await sleep(220);
const pressReduce = await evaluate(`(function(){ var e=document.querySelector('.lbp-card[data-lbp-key="${activeRect.key}"]'); var cs=getComputedStyle(e); return {transform:cs.transform, active:e.matches(':active')}; })()`);
await mouse('mouseReleased', activeRect.x, activeRect.y);
report.suites.activeFeedback.reduce = pressReduce;
assert(pressReduce.active === true && pressReduce.transform === 'none', 'reduce 下 :active 应 transform:none：' + JSON.stringify(pressReduce));
await setMedia('no-preference');

await go('模型演示.html', '?smoke=2', 1600);
const kit = await evaluate(`(function(){
  var tab=document.getElementById('modelTabKit'); if(tab) tab.click();
  return new Promise(function(res){
    setTimeout(function(){
      var panel=document.getElementById('modelKit');
      var ov=document.getElementById('mkLatticeOverlay');
      var mk=document.getElementById('mkCanvas');
      res({panelShown:panel?getComputedStyle(panel).display!=='none':false, hasOverlay:!!ov, overlayLabel:ov?ov.getAttribute('aria-label'):null, overlayHidden:ov?ov.getAttribute('aria-hidden'):null, mkLabel:mk?mk.getAttribute('aria-label'):null, overlayDisplay:ov?getComputedStyle(ov).display:null});
    },500);
  });
})()`);
report.suites.modelKit = kit;
assert(kit.panelShown === true, '模型#Kit 未显示');
assert(kit.hasOverlay === true && kit.overlayLabel && kit.overlayLabel.indexOf('晶格') >= 0, 'mkLatticeOverlay 缺 aria-label：' + JSON.stringify(kit));
assert(kit.overlayHidden === null, 'mkLatticeOverlay 仍有 aria-hidden');
await shotTo('a11y-model-kit.png');

await go('物理演示.html', '?smoke=2#mass', 1700);

const contrastExpr = `(function(){
  function rgb(s){ var m=s.match(/rgba?\\(([^)]+)\\)/); if(!m) return null; var p=m[1].split(',').map(function(x){return parseFloat(x)}); return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}; }
  function lum(c){ function f(v){ v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); } return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
  function cr(fg,bg){ var a=lum(fg), b=lum(bg); return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05); }
  function bgOf(el){ var n=el; while(n && n.nodeType===1){ var c=rgb(getComputedStyle(n).backgroundColor); if(c && c.a>=0.99) return c; n=n.parentElement; } var b=rgb(getComputedStyle(document.body).backgroundColor); return b||{r:255,g:255,b:255,a:1}; }
  var mass=document.getElementById('phy-mass');
  if(mass && getComputedStyle(mass).display==='none'){ var t=document.querySelector('.subtab[data-phy="mass"]'); if(t) t.click(); }
  var sels=['#phy-mass .ms-legend','#phy-mass .ms-controls label','#phy-mass .ms-controls label b','#phy-mass .ms-rule-table th','#phy-mass .ms-rule-table tr.on td'];
  var out={};
  sels.forEach(function(sel){
    var el=document.querySelector(sel); if(!el) return;
    var cs=getComputedStyle(el); var fg=rgb(cs.color); var bg=bgOf(el);
    out[sel]={color:cs.color, bg:'rgb('+bg.r+','+bg.g+','+bg.b+')', contrast:Math.round(cr(fg,bg)*100)/100, vis:el.getBoundingClientRect().width>0};
  });
  return out;
})()`;
const normalize = (src) => src.replace(/\\\\/g, '\\');
const runContrast = async () => evaluate(normalize(contrastExpr));

const combos = [['coldlight', 'day'], ['coldlight', 'night'], ['soviet', 'day'], ['soviet', 'night']];
const contrast = {};
for (const [base, theme] of combos) {
  if (base === 'coldlight' && theme === 'day') {
    await evaluate(`(document.querySelector('.subtab[data-phy="mass"]').click(), 1)`);
    await sleep(500);
  }
  await evaluate(`(function(){ document.documentElement.setAttribute('data-base','${base}'); document.documentElement.setAttribute('data-theme','${theme}'); return 1; })()`);
  await sleep(220);
  contrast[base + '-' + theme] = await runContrast();
  if (base === 'coldlight' && theme === 'day') await shotTo('a11y-mass-coldlight.png');
  if (base === 'soviet' && theme === 'day') await shotTo('a11y-mass-soviet.png');
}
report.suites.massContrast = contrast;
const mins = {};
for (const key of Object.keys(contrast)) {
  const entries = contrast[key];
  assert(Object.keys(entries).length >= 3, key + ' 未找到质谱文本元素：' + JSON.stringify(entries));
  let min = Infinity;
  for (const sel of Object.keys(entries)) { if (entries[sel].vis && entries[sel].contrast < min) min = entries[sel].contrast; }
  mins[key] = Math.round(min * 100) / 100;
  assert(min >= 4.5, key + ' 质谱文本最低对比度不足 4.5：' + min + ' ' + JSON.stringify(entries));
}
report.suites.massContrastMin = mins;

report.errors = { exceptions: events.exceptions, consoleErrors: events.consoleErrors, logErrors: events.logErrors };
assert(events.exceptions.length === 0 && events.consoleErrors.length === 0 && events.logErrors.length === 0, '浏览器控制台有错误：' + JSON.stringify(report.errors));
report.pass = true;
fs.writeFileSync(path.join(RESULT_DIR, 'a11y-smoke.json'), JSON.stringify(report, null, 2));
console.log('PASS a11y smoke r33');
console.log(JSON.stringify({
  palette: report.suites.paletteFocus,
  prediction: { hasOk: pred.hasOk, hasBad: pred.hasBad, okLabel: pred.okLabel, badLabel: pred.badLabel, sample: pred.opts[0] },
  planar: { cards: planar.cards, canvases: planar.canvases.length, ranges: planar.ranges, distinctIds: planar.distinctIds, sticky: [planar.stickyDisplay, planar.stickyPos, planar.stickyNow] },
  nav: { right: nav.right, onKey: [nav.onKeyBefore, nav.onKeyAfter], hiddenFocusable: nav.hiddenFocusable, endIdx: nav.endIdx, homeIdx: nav.homeIdx, leftIdx: nav.leftIdx },
  active: report.suites.activeFeedback,
  kit,
  contrastMin: mins,
  errors: report.errors
}, null, 2));
try { ws.close(); } catch { /* ignore */ }
edge.kill();
server.close();
await sleep(200);
try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* ignore */ }
