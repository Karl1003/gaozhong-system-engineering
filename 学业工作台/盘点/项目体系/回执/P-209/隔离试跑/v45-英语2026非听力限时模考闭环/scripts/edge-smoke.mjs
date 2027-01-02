// v45 构建草案 · Edge 无头冒烟自检（非官方 verify.mjs；主对话集成时以 SPEC §5 verify 为准）
// 用法：node scripts/edge-smoke.mjs
// 做：CDP 启动 Edge → 打开 dist/index.html → 静态计数/控制台错误 → 按 SPEC §5 step2—step8 固定样例交互 → 6 张截图
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const HTML = path.join(ROOT, 'dist', 'index.html');
const SHOT_DIR = path.join(ROOT, 'reports');
const EDGE = process.env.P209_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const fileUrl = 'file:///' + HTML.replace(/\\/g, '/');
const profileDir = path.join(SHOT_DIR, '.edge-profile');
function rmRetry(dir, tries = 8) {
  for (let i = 0; i < tries; i++) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
    if (!fs.existsSync(dir)) return true;
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);
  }
  return !fs.existsSync(dir);
}
rmRetry(profileDir);
fs.mkdirSync(profileDir, { recursive: true });

const results = [];
function check(name, cond, extra) {
  results.push({ name, pass: !!cond, extra: extra === undefined ? null : extra });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(wsUrl) { this.ws = new WebSocket(wsUrl); this.id = 0; this.pending = new Map(); this.events = []; this.onEvent = null; }
  async open() {
    await new Promise((res, rej) => { this.ws.addEventListener('open', res); this.ws.addEventListener('error', rej); });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(JSON.stringify(msg.error))); else p.resolve(msg.result);
      } else if (this.onEvent) this.onEvent(msg);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => { this.pending.set(id, { resolve, reject }); this.ws.send(JSON.stringify({ id, method, params })); });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('EVAL ERROR: ' + JSON.stringify(r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }
  async shot(name) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    const p = path.join(SHOT_DIR, name);
    fs.writeFileSync(p, Buffer.from(r.data, 'base64'));
    return { file: p, bytes: fs.statSync(p).size };
  }
  close() { try { this.ws.close(); } catch {} }
}

async function launchEdge() {
  const proc = spawn(EDGE, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--window-size=1280,980', `--user-data-dir=${profileDir}`,
    '--allow-file-access-from-files', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let errBuf = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('DevTools 端口超时：' + errBuf.slice(-400))), 20000);
    proc.stderr.on('data', (c) => {
      errBuf += c.toString();
      const m = errBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (c) => { if (!/DevTools listening on/.test(errBuf)) { clearTimeout(timer); reject(new Error('Edge 提前退出 ' + c + ' ' + errBuf.slice(-400))); } });
  });
  const port = new URL(wsUrl).port;
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  return { proc, wsUrl: page.webSocketDebuggerUrl };
}

const sleepEval = (cdp, ms) => cdp.eval(`new Promise(r=>setTimeout(r,${ms}))`);

async function main() {
  const { proc, wsUrl } = await launchEdge();
  const cdp = new CDP(wsUrl);
  const pageErrors = [], consoleErrors = [], logErrors = [];
  cdp.onEvent = (msg) => {
    if (msg.method === 'Runtime.exceptionThrown') pageErrors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') consoleErrors.push(msg.params.args.map((a) => a.value || a.description || a.type).join(' '));
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') logErrors.push(msg.params.entry.text);
  };
  try {
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Page.navigate', { url: fileUrl });
    await sleep(1200);

    // ---------- step1 静态/首屏 ----------
    const s1 = await cdp.eval(`(() => {
      const q = (sel) => document.querySelectorAll(sel).length;
      const vis = document.body.innerText;
      return {
        title: document.title,
        examCards: q('section.q-card[data-q]'),
        resultCards: q('div.result-card[data-q]'),
        materials: q('div.material[data-material]'),
        radios: q('input[type=radio]'),
        checkboxes: q('input[type=checkbox]'),
        textareas: q('textarea.answer-input'),
        selfScores: q('select.self-score'),
        reasonSelects: q('select.reason-select'),
        navItems: q('button.nav-item[data-q]'),
        figures: q('figure'), fignotes: q('.fignote'),
        pages: q('.page'),
        entry: q('#entry-view'), exam: q('#exam-view'), result: q('#result-view'), modal: q('#retest-modal'),
        timer: document.getElementById('exam-timer').textContent,
        katex: window.katexRendered,
        banner: document.querySelector('.banner').innerText,
        hasUndef: /undefined|NaN|\\[object Object\\]/.test(vis.replace(/<script[\\s\\S]*?<\\/script>/g,'')),
        progress: document.getElementById('exam-progress').textContent,
      };
    })()`);
    check('step1 title 含 2026/英语', /2026/.test(s1.title) && /英语/.test(s1.title), s1.title);
    for (const [k, v] of Object.entries({ examCards: 47, resultCards: 47, materials: 90, radios: 155, checkboxes: 0, textareas: 12, selfScores: 12, reasonSelects: 35, navItems: 47, figures: 0, fignotes: 0, pages: 1, entry: 1, exam: 1, result: 1, modal: 1 })) {
      check('step1 计数 ' + k + '=' + v, s1[k] === v, s1[k]);
    }
    check('step1 timer 100:00', s1.timer === '100:00', s1.timer);
    check('step1 katexRendered=0', s1.katex === 0, s1.katex);
    check('step1 横幅五要素', ['不含听力', '120 分', '47 题', '回忆版', '非官方全卷'].every((x) => s1.banner.includes(x)), s1.banner);
    check('step1 无 undefined/NaN/[object Object]', s1.hasUndef === false);
    check('step1 进度 0/47', s1.progress === '已答 0/47', s1.progress);
    const shot1 = await cdp.shot('edge-entry.png');

    // ---------- step2 开始 ----------
    await cdp.eval(`document.getElementById('btn-start').click()`);
    await sleep(300);
    const s2 = await cdp.eval(`({examVisible: !document.getElementById('exam-view').hidden, progress: document.getElementById('exam-progress').textContent, timer: document.getElementById('exam-timer').textContent})`);
    check('step2 作答视图可见', s2.examVisible === true);
    check('step2 进度 0/47', s2.progress === '已答 0/47', s2.progress);
    check('step2 计时 100:00/99:59', /^100:00$|^99:59$/.test(s2.timer), s2.timer);

    // ---------- step3 作答 ----------
    const answerJs = `(() => {
      const picks = {21:'B',22:'A',23:'B',24:'A',26:'C',27:'B',28:'C',29:'C',30:'B',31:'A',32:'B',33:'A',34:'D',35:'D',
        36:'C',37:'F',38:'A',39:'D',40:'B',
        41:'C',42:'A',43:'B',44:'A',45:'A',46:'D',47:'B',48:'C',49:'A',50:'D',51:'A',52:'B',53:'D',54:'C',55:'B'};
      for (const [q,v] of Object.entries(picks)) {
        const el = document.querySelector('input[name="q'+q+'"][value="'+v+'"]');
        if(!el) throw new Error('missing radio q'+q+' '+v);
        el.checked = true; el.dispatchEvent(new Event('change',{bubbles:true}));
      }
      const t56 = document.querySelector('textarea.answer-input[data-q="56"]');
      t56.value = 'to be held'; t56.dispatchEvent(new Event('input',{bubbles:true}));
      const t66 = document.querySelector('textarea.answer-input[data-q="66"]');
      t66.value = 'Dear Chris, I am writing to share my ranking of study, socialize and sleep in college life.';
      t66.dispatchEvent(new Event('input',{bubbles:true}));
      return document.getElementById('exam-progress').textContent;
    })()`;
    const p3 = await cdp.eval(answerJs);
    check('step3 进度 36/47', p3 === '已答 36/47', p3);
    await cdp.eval(`document.querySelector('.nav-item[data-q="44"]').click()`);
    await sleep(200);
    const nav44 = await cdp.eval(`(() => { const c=document.getElementById('exam-q44'); return {visible: c && !c.hidden, current: document.querySelector('.nav-item[data-q="44"]').getAttribute('data-current')}; })()`);
    check('step3 导航定位 Q44', nav44.visible === true && nav44.current === 'true', nav44);
    await cdp.eval(`document.getElementById('exam-q44').scrollIntoView({block:'center'})`);
    await sleep(200);
    const shot3 = await cdp.shot('edge-exam-q44.png');
    await cdp.eval(`document.querySelector('.nav-item[data-q="36"]').click()`);
    await sleep(200);
    await cdp.eval(`document.getElementById('exam-q36').scrollIntoView({block:'start'})`);
    await sleep(200);
    const shot3b = await cdp.shot('edge-exam-q36.png');
    await cdp.eval(`document.querySelector('.nav-item[data-q="44"]').click()`);
    await sleep(150);

    // ---------- step4 刷新恢复 ----------
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(1400);
    const s4 = await cdp.eval(`(async () => {
      await new Promise(r=>setTimeout(r,1100));
      return {
        examVisible: !document.getElementById('exam-view').hidden,
        progress: document.getElementById('exam-progress').textContent,
        q23: document.querySelector('input[name="q23"][value="B"]').checked,
        q56: document.querySelector('textarea.answer-input[data-q="56"]').value,
        timer: document.getElementById('exam-timer').textContent,
      };
    })()`);
    check('step4 仍是作答视图', s4.examVisible === true);
    check('step4 进度 36/47', s4.progress === '已答 36/47', s4.progress);
    check('step4 Q23=B 恢复', s4.q23 === true);
    check('step4 Q56 文本恢复', s4.q56 === 'to be held', s4.q56);
    check('step4 计时继续（非 100:00）', s4.timer !== '100:00', s4.timer);

    // ---------- step5 交卷 ----------
    await cdp.eval(`document.getElementById('btn-submit').click()`);
    await sleep(300);
    const confirmText = await cdp.eval(`document.getElementById('submit-modal-text').textContent`);
    check('step5 确认文案含 客观未答1/主观未填10', confirmText.includes('客观题未答 1 题') && confirmText.includes('主观题未填 10 题'), confirmText);
    await cdp.eval(`document.getElementById('confirm-submit').click()`);
    await sleep(500);
    const s5 = await cdp.eval(`(() => ({
      resultVisible: !document.getElementById('result-view').hidden,
      obj: document.getElementById('res-objective').textContent,
      sub: document.getElementById('res-subjective').textContent,
      total: document.getElementById('res-total').textContent,
      correct: document.getElementById('res-correct').textContent,
      review: document.getElementById('review-summary').textContent,
      m23: document.querySelector('[data-mark-q="23"]').className,
      m25: document.querySelector('[data-mark-q="25"]').className,
      m44: document.querySelector('[data-mark-q="44"]').className,
      blockF: document.getElementById('block-F').textContent,
      blockW1: document.getElementById('block-W1').textContent,
      writing: document.getElementById('res-writing').textContent,
      bodyHasWriting: document.body.innerText.includes('写作小计 0/40'),
    }))()`);
    check('step5 结果视图', s5.resultVisible === true);
    check('step5 客观 59/65', s5.obj === '客观 59/65', s5.obj);
    check('step5 自评 0/55', s5.sub === '自评 0/55', s5.sub);
    check('step5 总分 59/120', s5.total === '总分 59/120', s5.total);
    check('step5 对32 错2 未答1', s5.correct === '对 32 · 错 2 · 未答 1', s5.correct);
    check('step5 回炉 3/0', s5.review === '待回炉 3 · 已通过 0', s5.review);
    check('step5 写作小计 0/40', s5.writing === '写作小计 0/40' && s5.bodyHasWriting === true, s5.writing);
    check('step5 Q23 bad', /\bbad\b/.test(s5.m23), s5.m23);
    check('step5 Q25 blank', /\bblank\b/.test(s5.m25), s5.m25);
    check('step5 Q44 bad', /\bbad\b/.test(s5.m44), s5.m44);
    const shot5 = await cdp.shot('edge-result.png');
    await cdp.eval(`document.getElementById('result-q63').scrollIntoView({block:'start'})`);
    await sleep(200);
    const shot5b = await cdp.shot('edge-result-q63.png');
    await cdp.eval(`document.getElementById('result-q66').scrollIntoView({block:'start'})`);
    await sleep(200);
    const shot5c = await cdp.shot('edge-result-q66.png');
    await cdp.eval(`window.scrollTo(0,0)`);
    await sleep(150);

    // ---------- step6 回炉 ----------
    await cdp.eval(`document.getElementById('btn-retest-open').click()`);
    await sleep(300);
    const items0 = await cdp.eval(`document.querySelectorAll('#retest-list .retest-item[data-q]').length`);
    check('step6 模态 3 题 Q23/25/44', items0 === 3, items0);
    const qs = await cdp.eval(`Array.from(document.querySelectorAll('#retest-list .retest-item[data-q]')).map(i=>i.getAttribute('data-q')).join(',')`);
    check('step6 题目集合 23,25,44', qs === '23,25,44', qs);

    // Q23 未选提交
    await cdp.eval(`document.querySelector('.retest-item[data-q="23"] [data-retest-submit]').click()`);
    await sleep(150);
    const warn = await cdp.eval(`document.querySelector('.retest-item[data-q="23"] .retest-feedback').textContent`);
    const noAttempt = await cdp.eval(`!(JSON.parse(localStorage.getItem('p209-v45-yingyu2026-exam-v1')).retest[23])`);
    check('step6 Q23 未选提示', warn.includes('请先选择答案'), warn);
    check('step6 未选不记次', noAttempt === true);

    // Q23 A 错
    await cdp.eval(`(() => { const i=document.querySelector('.retest-item[data-q="23"] input[value="A"]'); i.checked=true; i.dispatchEvent(new Event('change',{bubbles:true})); document.querySelector('.retest-item[data-q="23"] [data-retest-submit]').click(); })()`);
    await sleep(150);
    const fail1 = await cdp.eval(`document.querySelector('.retest-item[data-q="23"] .retest-feedback').textContent`);
    check('step6 Q23 A 未通过（第 1 次）', fail1.includes('未通过（第 1 次）'), fail1);
    const reasonShown = await cdp.eval(`!document.querySelector('.retest-item[data-q="23"] .retest-reason-slot').hidden`);
    check('step6 答错弹出错因 select（之前未选）', reasonShown === true);

    // Q23 C 对
    await cdp.eval(`(() => { const i=document.querySelector('.retest-item[data-q="23"] input[value="C"]'); i.checked=true; i.dispatchEvent(new Event('change',{bubbles:true})); document.querySelector('.retest-item[data-q="23"] [data-retest-submit]').click(); })()`);
    await sleep(150);
    const pass23 = await cdp.eval(`(() => { const f=document.querySelector('.retest-item[data-q="23"] .retest-feedback').textContent; const r=JSON.parse(localStorage.getItem('p209-v45-yingyu2026-exam-v1')).retest[23]; return {f, attempts:r.attempts, passed:r.passed}; })()`);
    check('step6 Q23 C 通过 attempts=2', pass23.passed === true && pass23.attempts === 2 && pass23.f.includes('通过'), pass23);

    // Q44 C 一次过
    await cdp.eval(`(() => { const i=document.querySelector('.retest-item[data-q="44"] input[value="C"]'); i.checked=true; i.dispatchEvent(new Event('change',{bubbles:true})); document.querySelector('.retest-item[data-q="44"] [data-retest-submit]').click(); })()`);
    await sleep(150);
    const pass44 = await cdp.eval(`(() => { const r=JSON.parse(localStorage.getItem('p209-v45-yingyu2026-exam-v1')).retest[44]; return {attempts:r.attempts, passed:r.passed}; })()`);
    check('step6 Q44 C 通过 attempts=1', pass44.passed === true && pass44.attempts === 1, pass44);

    const shot6 = await cdp.shot('edge-retest-partial.png');
    await cdp.eval(`document.getElementById('retest-close').click()`);
    await sleep(300);
    const reviewAfter = await cdp.eval(`document.getElementById('review-summary').textContent`);
    check('step6 关闭后 待回炉1 已通过2', reviewAfter === '待回炉 1 · 已通过 2', reviewAfter);

    // ---------- step7 自评 ----------
    const scoreJs = `(() => {
      function set(q,v){ const s=document.querySelector('select.self-score[data-q="'+q+'"]'); s.value=v; s.dispatchEvent(new Event('change',{bubbles:true})); }
      set(56,'1.5');
      const s56=document.querySelector('select.self-score[data-q="56"]');
      s56.value='99'; s56.dispatchEvent(new Event('change',{bubbles:true}));
      const clamped=s56.value;
      [57,58].forEach(q=>set(q,'1.5')); set(59,'1'); set(60,'0'); set(61,'1.5'); set(62,'0'); set(63,'1.5'); set(64,'0'); set(65,'0');
      set(66,'12'); set(67,'0');
      return {clamped,
        sub: document.getElementById('res-subjective').textContent,
        total: document.getElementById('res-total').textContent,
        blockF: document.getElementById('block-F').textContent,
        blockW1: document.getElementById('block-W1').textContent,
        blockW2: document.getElementById('block-W2').textContent,
        writing: document.getElementById('res-writing').textContent,
        bodyHasWriting: document.body.innerText.includes('写作小计 12/40')};
    })()`;
    const s7 = await cdp.eval(scoreJs);
    check('step7 Q56 非法 99 夹到 1.5', s7.clamped === '1.5', s7.clamped);
    check('step7 语法填空 8.5/15', s7.blockF === '8.5/15', s7.blockF);
    check('step7 写作 W1 12/15', s7.blockW1 === '12/15', s7.blockW1);
    check('step7 写作 W2 0/25', s7.blockW2 === '0/25', s7.blockW2);
    check('step7 写作小计 12/40（连续串+全文可见）', s7.writing === '写作小计 12/40' && s7.bodyHasWriting === true, s7.writing);
    check('step7 自评 20.5/55', s7.sub === '自评 20.5/55', s7.sub);
    check('step7 总分 79.5/120', s7.total === '总分 79.5/120', s7.total);
    await cdp.eval(`window.scrollTo(0,0)`);
    await sleep(200);
    const shot7 = await cdp.shot('edge-selfscore.png');

    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(1300);
    const s7r = await cdp.eval(`({total: document.getElementById('res-total').textContent, sub: document.getElementById('res-subjective').textContent, writing: document.getElementById('res-writing').textContent, resultVisible: !document.getElementById('result-view').hidden})`);
    check('step7 刷新后保持 79.5/120', s7r.total === '总分 79.5/120' && s7r.sub === '自评 20.5/55' && s7r.resultVisible, s7r);
    check('step7 刷新后写作小计仍 12/40', s7r.writing === '写作小计 12/40', s7r.writing);

    // ---------- step8 重置 ----------
    await cdp.eval(`document.getElementById('btn-restart').click()`);
    await sleep(200);
    await cdp.eval(`document.getElementById('confirm-restart').click()`);
    await sleep(400);
    const s8a = await cdp.eval(`({entry: !document.getElementById('entry-view').hidden, progress: document.getElementById('exam-progress').textContent, timer: document.getElementById('exam-timer').textContent, review: document.getElementById('review-summary').textContent, stored: localStorage.getItem('p209-v45-yingyu2026-exam-v1')})`);
    check('step8 回入口', s8a.entry === true);
    check('step8 进度 0/47', s8a.progress === '已答 0/47', s8a.progress);
    check('step8 计时 100:00', s8a.timer === '100:00', s8a.timer);
    check('step8 回炉 0/0', s8a.review === '待回炉 0 · 已通过 0', s8a.review);
    check('step8 storage 已清', s8a.stored === null);
    await cdp.eval(`document.getElementById('btn-start').click()`);
    await sleep(300);
    const s8b = await cdp.eval(`({exam: !document.getElementById('exam-view').hidden, progress: document.getElementById('exam-progress').textContent, timer: document.getElementById('exam-timer').textContent})`);
    check('step8 重新开始 0/47', s8b.exam && s8b.progress === '已答 0/47', s8b);
    check('step8 重新计时 100:00/99:59', /^100:00$|^99:59$/.test(s8b.timer), s8b.timer);
    await cdp.eval(`document.getElementById('exam-view').scrollIntoView()`);
    const shot8 = await cdp.shot('edge-after-reset.png');

    check('全程 pageerror=0', pageErrors.length === 0, pageErrors);
    check('全程 console.error=0', consoleErrors.length === 0, consoleErrors);
    if (logErrors.length) console.log('LOG ERRORS (non-fatal):', logErrors);

    const pass = results.filter((r) => r.pass).length;
    const report = {
      ok: pass === results.length && pageErrors.length === 0 && consoleErrors.length === 0,
      pass, total: results.length,
      pageErrors, consoleErrors, logErrors,
      screenshots: [shot1, shot3, shot3b, shot5, shot5b, shot5c, shot6, shot7, shot8].map((s) => ({ name: path.basename(s.file), bytes: s.bytes })),
      edge: proc.spawnfile,
      viewport: '1280x980',
      results,
    };
    fs.writeFileSync(path.join(SHOT_DIR, 'smoke-report.json'), JSON.stringify(report, null, 2), 'utf8');
    console.log(`\nSMOKE ${pass}/${results.length} ${report.ok ? 'PASS' : 'FAIL'}`);
    process.exitCode = report.ok ? 0 : 1;
  } finally {
    cdp.close();
    try { proc.kill(); } catch {}
    try { execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
    await sleep(500);
    if (!rmRetry(profileDir)) console.log('WARN 临时 profile 未能删除（Edge 仍占用）：' + profileDir);
  }
}
main().catch((e) => { console.error('SMOKE FATAL', e); process.exit(2); });
