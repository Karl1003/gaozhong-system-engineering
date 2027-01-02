// v43 浏览器黑盒冒烟（可选自检，不替代子智能体 C 的 verify.mjs 正式验收）。
// 本机 Edge headless + CDP（Node 22 全局 WebSocket/fetch，零依赖、不联网），
// 仅以 file:// 打开本草案 index.html，不做任何跨目录写；profile 写在本目录 .edge-profile，结束即删。
// 运行：node scripts/smoke-cdp.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = path.resolve(HERE, '..');
const HTML = path.join(PKG, 'index.html');
const PORT = 9333;
const PROFILE = path.join(PKG, '.edge-profile');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const KEY = 'p209-v43-wuli2026-exam-v1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitDebugger(timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) return await r.json();
    } catch { /* 未就绪 */ }
    await sleep(250);
  }
  throw new Error('Edge CDP 调试端口未就绪');
}

const phase1 = `(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
  const clickChoice = (q, v) => { const i = $('input[name="q' + q + '"][value="' + v + '"]'); if(!i) throw new Error('missing choice Q'+q+' '+v); i.click(); };
  const setText = (q, txt) => { const t = $('textarea[data-text-q="' + q + '"]'); t.value = txt; t.dispatchEvent(new Event('input',{bubbles:true})); };
  const retestPick = (q, vs) => { vs.forEach(v => { const i = $('#retest-question input[name="retest-q' + q + '"][value="' + v + '"]'); if(!i) throw new Error('missing retest Q'+q+' '+v); i.click(); }); };
  const retestSubmit = async () => { $('#retest-submit').click(); await sleep(40); };
  const out = {};
  $('#btn-start').click(); await sleep(50);
  [['1','D'],['2','C'],['3','B'],['4','A'],['5','C'],['6','B']].forEach(([q,v])=>clickChoice(q,v));
  clickChoice('8','A'); ['B','D'].forEach(v=>clickChoice('9',v)); ['A','B'].forEach(v=>clickChoice('10',v));
  setText('11','(1) 电路计算过程；(2) 螺旋测微器读数；(3) 图像斜率。');
  setText('12','(1) 光电门测速；(2) 验证动量守恒。');
  setText('15','(1) 平抛与斜面；(2) 碰撞与能量。');
  $('#btn-submit').click(); await sleep(50);
  out.submitModalShown = !$('#submit-modal').hidden;
  $('#confirm-submit').click(); await sleep(80);
  out.afterSubmit = {
    total: $('#res-total').textContent.trim(),
    objective: $('#res-objective').textContent.trim(),
    subjective: $('#res-subjective').textContent.trim(),
    correct: $('#res-correct').textContent.replace(/\\s+/g,' ').trim(),
    summary: $('#review-summary').textContent.trim(),
    reviewLine: $('#res-review-line').textContent.replace(/\\s+/g,' ').trim().slice(0,40),
    reviewItems: $$('#review-list li.review-item').map(it => ({ q: it.getAttribute('data-review-q'), text: it.textContent.replace(/\\s+/g,' ').trim().slice(0,70) })),
  };
  // Q4 复测：B 错（同层继续）-> C 对 -> 关闭
  $('[data-retest-open="4"]').click(); await sleep(50);
  out.retest4Title = $('#retest-title').textContent.trim();
  retestPick(4,['B']); await retestSubmit();
  out.q4Wrong = { modalOpen: !$('#retest-modal').hidden, fb: $('#retest-feedback').textContent.replace(/\\s+/g,' ').trim().slice(0,60), disabled: $('#retest-submit').disabled };
  retestPick(4,['C']); await retestSubmit();
  out.q4Pass = { fb: $('#retest-feedback').textContent.replace(/\\s+/g,' ').trim().slice(0,80), disabled: $('#retest-submit').disabled };
  $('#retest-close').click(); await sleep(40);
  // Q8 复测：仅 A 部分不过（同层继续）-> AC 全对 -> 关闭
  $('[data-retest-open="8"]').click(); await sleep(50);
  out.retest8Title = $('#retest-title').textContent.trim();
  retestPick(8,['A']); await retestSubmit();
  out.q8Partial = { modalOpen: !$('#retest-modal').hidden, fb: $('#retest-feedback').textContent.replace(/\\s+/g,' ').trim().slice(0,70) };
  retestPick(8,['A','C']); await retestSubmit();
  out.q8Pass = { fb: $('#retest-feedback').textContent.replace(/\\s+/g,' ').trim().slice(0,80), disabled: $('#retest-submit').disabled };
  $('#retest-close').click(); await sleep(40);
  out.afterRetest = {
    summary: $('#review-summary').textContent.trim(),
    pendingButtons: $$('#review-list [data-retest-open]').map(b=>b.getAttribute('data-retest-open')),
    q4: (()=>{ const it=$('#review-list li.review-item[data-review-q="4"]'); return it ? it.textContent.replace(/\\s+/g,' ').trim().slice(0,110) : null; })(),
    q8: (()=>{ const it=$('#review-list li.review-item[data-review-q="8"]'); return it ? it.textContent.replace(/\\s+/g,' ').trim().slice(0,120) : null; })(),
  };
  // 自评：Q11=99 夹到 8，Q12=6，Q15=18
  const setSelf=(q,v)=>{ const i=$('input[data-self-q="' + q + '"]'); i.value=String(v); i.dispatchEvent(new Event('input',{bubbles:true})); };
  setSelf('11',99); await sleep(20);
  out.q11Clamped = $('input[data-self-q="11"]').value;
  setSelf('12',6); setSelf('15',18); await sleep(40);
  out.afterSelf = { subjective: $('#res-subjective').textContent.trim(), total: $('#res-total').textContent.trim() };
  out.storage = localStorage.getItem('${KEY}');
  return out;
})()`;

const phase2 = `(async () => {
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  document.querySelector('#btn-restart').click(); await sleep(40);
  const modalShown = !document.querySelector('#restart-modal').hidden;
  document.querySelector('#confirm-restart').click(); await sleep(60);
  return {
    restartModalShown: modalShown,
    entryHidden: document.querySelector('#view-entry').hidden,
    examHidden: document.querySelector('#view-exam').hidden,
    resultHidden: document.querySelector('#view-result').hidden,
    storage: localStorage.getItem('${KEY}'),
    checked: document.querySelectorAll('#exam-card-list input:checked').length,
    textareas: Array.from(document.querySelectorAll('#exam-card-list textarea')).map(t=>t.value),
    selfValues: Array.from(document.querySelectorAll('#result-list input.self-score')).map(i=>i.value),
  };
})()`;

const expected = [
  ['交卷确认弹层出现', (o) => o.submitModalShown === true],
  ['提交总分 26/100', (o) => o.afterSubmit.total === '26 / 100'],
  ['客观 26/40', (o) => o.afterSubmit.objective === '26 / 40'],
  ['主观 0/60', (o) => o.afterSubmit.subjective === '0 / 60'],
  ['客观判定文案', (o) => o.afterSubmit.correct.includes('对5 · 错1 · 未答1') && o.afterSubmit.correct.includes('全对1 · 部分1 · 错1 · 未答0')],
  ['回炉汇总 4/0', (o) => o.afterSubmit.summary === '待回炉 4 · 已通过 0'],
  ['review-line 同前缀', (o) => o.afterSubmit.reviewLine.startsWith('待回炉 4 · 已通过 0')],
  ['回炉题=Q4,Q7,Q8,Q10', (o) => o.afterSubmit.reviewItems.map((i) => i.q).join(',') === '4,7,8,10'],
  ['Q4 复测标题（单选4分）', (o) => o.retest4Title === '回炉复测 · Q4（单选 4 分）'],
  ['Q4 B 错：弹层不关+记未通过', (o) => o.q4Wrong.modalOpen === true && o.q4Wrong.fb.includes('未通过') && o.q4Wrong.disabled === false],
  ['Q4 C 对：通过且按钮禁用', (o) => o.q4Pass.fb.includes('通过') && o.q4Pass.fb.includes('第 2 次') && o.q4Pass.disabled === true],
  ['Q8 复测标题（多选4分）', (o) => o.retest8Title === '回炉复测 · Q8（多选 4 分）'],
  ['Q8 仅 A：部分得分不过', (o) => o.q8Partial.modalOpen === true && o.q8Partial.fb.includes('部分得分')],
  ['Q8 AC：全对通过', (o) => o.q8Pass.fb.includes('通过') && o.q8Pass.fb.includes('第 2 次')],
  ['复测后汇总 2/2', (o) => o.afterRetest.summary === '待回炉 2 · 已通过 2'],
  ['剩余复测按钮 Q7,Q10', (o) => o.afterRetest.pendingButtons.join(',') === '7,10'],
  ['Q4 清单显示复测2次已通过', (o) => o.afterRetest.q4.includes('已通过') && o.afterRetest.q4.includes('复测 2 次')],
  ['Q8 清单显示复测2次已通过', (o) => o.afterRetest.q8.includes('已通过') && o.afterRetest.q8.includes('复测 2 次')],
  ['Q11 自评 99 夹到 8', (o) => o.q11Clamped === '8'],
  ['自评后主观 32/60', (o) => o.afterSelf.subjective === '32 / 60'],
  ['自评后总分 58/100', (o) => o.afterSelf.total === '58 / 100'],
];

function assert(cond, msg) { if (!cond) throw new Error('断言失败：' + msg); }

const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });
let edgeErr = '';
edge.stderr.on('data', (d) => { edgeErr += d.toString(); });

let ws;
let exitCode = 0;
try {
  const targets = await waitDebugger();
  const page = targets.find((t) => t.type === 'page');
  assert(page, '未找到 page target');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let mid = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
    } else if (m.method) events.push(m);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++mid;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Runtime.enable');
  await send('Page.enable');
  const loaded = new Promise((res) => {
    const h = (ev) => { const m = JSON.parse(ev.data); if (m.method === 'Page.loadEventFired') { ws.removeEventListener('message', h); res(); } };
    ws.addEventListener('message', h);
  });
  await send('Page.navigate', { url: pathToFileURL(HTML).href });
  await loaded;
  await sleep(400);

  const evalJs = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('页面异常: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };

  const r1 = await evalJs(phase1);
  let pass = 0;
  const fails = [];
  for (const [name, fn] of expected) {
    try { assert(fn(r1), name); console.log('PASS', name); pass += 1; }
    catch (e) { fails.push(name + ' :: ' + e.message); console.log('FAIL', name, '::', e.message); }
  }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(HERE, 'smoke-result.png'), Buffer.from(shot.data, 'base64'));

  const r2 = await evalJs(phase2);
  try {
    assert(r2.restartModalShown === true, '重启确认弹层出现');
    assert(r2.entryHidden === false && r2.examHidden === true && r2.resultHidden === true, '重启回到入口');
    assert(r2.storage === null, '重启清空 localStorage');
    assert(r2.checked === 0, '重启清空勾选');
    assert(r2.textareas.every((t) => t === ''), '重启清空文字');
    assert(r2.selfValues.every((v) => v === '0'), '重启清空自评');
    console.log('PASS 重启确认→清空→回到入口（6 项）'); pass += 1;
  } catch (e) { fails.push('重启 :: ' + e.message); console.log('FAIL 重启 ::', e.message); }

  const exceptions = events.filter((m) => m.method === 'Runtime.exceptionThrown').map((m) => m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (exceptions.length) { fails.push('页面未捕获异常: ' + exceptions.join(' | ')); console.log('FAIL 页面异常', exceptions); }
  else { console.log('PASS 全程无未捕获页面异常'); pass += 1; }

  console.log(`SMOKE ${pass}/${expected.length + 2}`);
  console.log('SNAPSHOT_AFTER_SUBMIT', JSON.stringify(r1.afterSubmit));
  console.log('SNAPSHOT_AFTER_RETEST', JSON.stringify(r1.afterRetest));
  console.log('SNAPSHOT_AFTER_SELF', JSON.stringify(r1.afterSelf));
  if (fails.length) { console.log('SMOKE_FAILED\n - ' + fails.join('\n - ')); exitCode = 1; }
  else console.log('P209_V43_WULI_SMOKE OK');
} catch (e) {
  console.error('SMOKE_ERROR', e);
  exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* noop */ }
  edge.kill();
  await sleep(300);
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch { /* noop */ }
  if (exitCode) console.log('edge stderr tail:', edgeErr.slice(-600));
  setTimeout(() => process.exit(exitCode), 200);
}
