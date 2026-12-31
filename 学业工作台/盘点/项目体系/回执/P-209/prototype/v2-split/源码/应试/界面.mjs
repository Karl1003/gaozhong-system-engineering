import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const temml = require('../../vendor/temml.cjs');

export const EXAM_VERSION = 'v2split-exam-v1.6';

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatClock(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
}

function daysBetween(start, end) {
  const from = Date.parse(String(start || '') + 'T00:00:00Z');
  const to = Date.parse(String(end || '') + 'T00:00:00Z');
  if (!Number.isFinite(from) || !Number.isFinite(to)) return null;
  return Math.max(0, Math.round((to - from) / 86400000));
}

function visitStrings(value, visit) {
  if (typeof value === 'string') {
    visit(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) visitStrings(item, visit);
    return;
  }
  if (value && typeof value === 'object') {
    for (const item of Object.values(value)) visitStrings(item, visit);
  }
}

function buildFormulaMap(pack) {
  const map = new Map();
  const missing = [];
  const add = (text) => {
    const pattern = /\$([^$]+)\$/g;
    let match;
    while ((match = pattern.exec(text))) {
      const tex = match[1];
      if (map.has(tex)) continue;
      try {
        const html = temml.renderToString(tex, { displayMode: false, throwOnError: true, xml: false });
        if (/https?:\/\//i.test(html) || /<\/script/i.test(html)) throw new Error('公式输出含禁用串');
        map.set(tex, html);
      } catch (error) {
        missing.push(tex + ' :: ' + error.message);
      }
    }
  };
  visitStrings(pack.questions || [], add);
  visitStrings(pack.methodCards || {}, add);
  if (missing.length) throw new Error('公式预渲染失败 ' + missing.length + ' 条：' + missing.slice(0, 3).join(' | '));
  return { map: Object.fromEntries(map), count: map.size };
}

const EXAM_CSS = `
.p2-exam-card{border-color:#2a4f78}
.p2-exam-meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:#9db6d6;margin:4px 0 8px}
.p2-exam-status{font-size:13px;color:#f0c37e;margin:4px 0 10px}
.p2-exam-card--degraded{border-color:#7a4a2a}
.p2ex-root[hidden]{display:none}
.p2ex-mask{position:fixed;inset:0;z-index:260;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,8,16,.78)}
.p2ex-dialog{width:min(980px,100%);max-height:92vh;display:flex;flex-direction:column;background:#0b1628;border:1px solid #2a4f78;border-radius:20px;box-shadow:0 18px 60px rgba(0,0,0,.55);color:#e7f1ff;overflow:hidden}
.p2ex-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 18px;border-bottom:1px solid #1e3558;background:#0f1a2d}
.p2ex-head-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.p2ex-timer{font-variant-numeric:tabular-nums;font-size:13px;color:#f0c37e;border:1px solid #7a6330;border-radius:999px;padding:4px 9px;background:#1c1a0e;white-space:nowrap}
.p2ex-timer.is-urgent{color:#ff9d9d;border-color:#7a3a3a}
.p2ex-head h3{margin:0;font-size:18px;color:#5ad1e6}
.p2ex-head p{margin:4px 0 0;font-size:12px;color:#9db6d6}
.p2ex-x{border:1px solid #2a4f78;background:#0f1a2d;color:#e7f1ff;border-radius:10px;padding:6px 10px;cursor:pointer}
.p2ex-body{padding:14px 18px 18px;overflow:auto}
.p2ex-summary{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:10px 12px;border:1px solid #2a4f78;border-radius:12px;background:#0d1c33;margin-bottom:12px;font-size:13px}
.p2ex-summary b{color:#5ad1e6}
.p2ex-badge{display:inline-block;padding:1px 8px;border-radius:999px;font-size:12px;border:1px solid #2a4f78;color:#9db6d6}
.p2ex-badge--ok{color:#7ef0b2;border-color:#2e6b4d}
.p2ex-badge--bad{color:#ff9d9d;border-color:#7a3a3a}
.p2ex-badge--part{color:#f0c37e;border-color:#7a6330}
.p2ex-q{border:1px solid #1e3558;border-radius:14px;padding:12px 14px;margin:0 0 12px;background:#0a1425}
.p2ex-q.is-wrong{border-color:#7a3a3a}
.p2ex-q.is-ok{border-color:#2e6b4d}
.p2ex-q.is-part{border-color:#7a6330}
.p2ex-qhead{font-size:13px;color:#5ad1e6;font-weight:700;margin-bottom:6px}
.p2ex-qhead span{color:#9db6d6;font-weight:400;margin-left:6px}
.p2ex-stem{font-size:14px;line-height:1.75;margin-bottom:8px;white-space:pre-wrap;word-break:break-word}
.p2ex-math{display:inline-block;vertical-align:-0.18em;line-height:1.15;margin:0 .08em;color:#eef6ff}
.p2ex-math math{font-family:"Cambria Math","STIX Two Math","Noto Sans Math","Times New Roman",serif;font-size:1.06em;font-style:normal;font-weight:normal;line-height:normal;font-size-adjust:none;text-indent:0;letter-spacing:normal;direction:ltr;display:inline-flex;flex-wrap:wrap;align-items:baseline}
.p2ex-math math > mrow{padding:.45ex 0}
.p2ex-math mfrac > :nth-child(2),.p2ex-math msqrt,.p2ex-math mover > :first-child{math-shift:compact}
.p2ex-math .tml-sml-pad{padding-left:.05em}
.p2ex-math .tml-med-pad{padding-left:.10em}
.p2ex-math .tml-lrg-pad{padding-left:.15em}
.p2ex-math .tml-left{text-align:left}
.p2ex-math .tml-right{text-align:right}
.p2ex-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 12px}
.p2ex-opts label{display:flex;gap:6px;align-items:flex-start;font-size:13px;line-height:1.6;cursor:pointer}
.p2ex-fill,.p2ex-text{width:100%;box-sizing:border-box;background:#07101e;border:1px solid #2a4f78;border-radius:10px;color:#e7f1ff;padding:8px 10px;font-size:14px;font-family:inherit}
.p2ex-text{min-height:76px;resize:vertical}
.p2ex-rubric{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.6;margin:6px 0;padding:6px 8px;border:1px dashed #2a4f78;border-radius:8px;background:#07101e}
.p2ex-selfscore{font-size:12px;color:#f0c37e;margin-top:4px}
.p2ex-answer{margin-top:8px;padding:8px 10px;border-radius:10px;background:#07101e;border:1px solid #1e3558;font-size:13px;line-height:1.65}
.p2ex-answer details{margin-top:6px}
.p2ex-answer summary{cursor:pointer;color:#5ad1e6}
.p2ex-method{margin-top:8px;border:1px solid #2a4f78;border-radius:10px;padding:8px 10px;background:#0b1830;font-size:12.5px;line-height:1.65}
.p2ex-method summary{cursor:pointer;color:#7ee3f2;font-weight:700}
.p2ex-method-sec{margin-top:7px}
.p2ex-method-sec b{color:#f0c37e;font-weight:600}
.p2ex-method ul,.p2ex-method ol{margin:3px 0 0 18px;padding:0}
.p2ex-method li{margin:2px 0}
.p2ex-method .is-ok{color:#7ef0b2}
.p2ex-method .is-no{color:#ff9d9d}
.p2ex-method-tag{display:inline-block;border:1px solid #2a4f78;border-radius:999px;padding:0 6px;margin-left:6px;font-size:11px;color:#9db6d6}
.p2ex-judgment{margin-top:8px;border:1px solid #3b5f8a;border-radius:10px;padding:8px 10px;background:#0d1a2c;font-size:12.5px;line-height:1.65}
.p2ex-judgment summary{cursor:pointer;color:#f0c37e;font-weight:700}
.p2ex-judgment-sec{margin-top:7px}
.p2ex-judgment-sec b{color:#9db6d6;font-weight:600}
.p2ex-jdraft{margin-top:6px;padding:4px 8px;border:1px dashed #7a6330;border-radius:7px;background:#1b190e;color:#f0c37e;font-size:12px}
.p2ex-jline{margin:4px 0;padding:5px 8px;border-radius:7px;border:1px solid #2a4f78;background:#07101e}
.p2ex-jline--recognize{border-color:#2f7d55;background:#0b1f16;color:#8df0ba}
.p2ex-jline--judge{border-color:#7a6330;background:#1b190e;color:#f0d08a}
.p2ex-jline--exclude{border-color:#8a3a3a;background:#210d0d;color:#ffaaaa}
.p2ex-jchain{margin-top:7px;display:grid;gap:3px}
.p2ex-jchain-row{color:#d6e6ff}
.p2ex-jchain-row i{display:inline-block;min-width:56px;color:#7cb8e8;font-style:normal}
.p2ex-judgment ul{margin:3px 0 0 18px;padding:0}
.p2ex-judgment .is-ok{color:#7ef0b2}
.p2ex-judgment .is-no{color:#ff9d9d}
.p2ex-judgment-q{margin-top:4px}
.p2ex-jmodel{border-bottom:1px dashed #2a4f78;padding-bottom:8px}
.p2ex-jmodel b{color:#5ad1e6}
.p2ex-judgment-type{margin-top:10px;padding-top:8px;border-top:1px dashed #2a4f78}
.p2ex-judgment-comp{margin-top:10px;padding-top:8px;border-top:1px dashed #2a4f78}
.p2ex-jcomp{margin:5px 0;padding:6px 8px;border:1px dashed #2a4f78;border-radius:8px}
.p2ex-jcomp-head{color:#f0c37e;font-weight:700}
.p2ex-jcomp-meta{color:#9db6d6;font-size:12px;margin:2px 0 4px}
.p2ex-judgment-single{color:#9db6d6}
.p2ex-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
.p2ex-note{font-size:12px;color:#9db6d6}
.p2ex-msg{padding:8px 10px;border-radius:10px;border:1px solid #7a6330;background:#1c1a0e;color:#f0c37e;font-size:13px;margin-bottom:10px}
.p2ex-msg--ok{border-color:#2e6b4d;background:#0c1f17;color:#7ef0b2}
.p2ex-root button:focus-visible,.p2ex-root input:focus-visible,.p2ex-root textarea:focus-visible,.p2ex-root summary:focus-visible{outline:2px solid #5ad1e6;outline-offset:2px}
@media (max-width:640px){.p2ex-mask{padding:8px}.p2ex-dialog{border-radius:14px}.p2ex-body{padding:10px}}
`;

export function renderExamStyles() {
  return EXAM_CSS;
}

export function renderExamCard({ pack }) {
  if (!pack || !pack.ok) {
    const reason = pack && pack.reason ? pack.reason : '数据模块未接入';
    return `<div class="p2-ovcard p2-exam-card p2-exam-card--degraded" data-exam-card="degraded">
  <div class="p2-ovcard-head"><h3>今日应试 · 整卷闭环</h3><span class="p2-ovskey">降级占位</span></div>
  <p class="p2-ovnote">应试模块暂不可用：${esc(reason)}。主工作台五区、考法与回炉不受影响。</p>
</div>`;
  }
  const subject = pack.subjectName || '数学';
  const title = pack.sourceTitle || '高考数学';
  const days = daysBetween(pack.baseDate, pack.examDate);
  const countdown = formatClock(pack.timeLimitSeconds || 7200);
  const dateLine = days === null ? '' : `距 ${esc(pack.examDate)} · ${days} 天（基准 ${esc(pack.baseDate)}）`;
  return `<div class="p2-ovcard p2-exam-card" data-exam-card="ready" data-exam-source="${esc(pack.source)}">
  <div class="p2-ovcard-head"><h3>今日应试 · ${esc(subject)} ${pack.questionCount} 题整卷</h3><span class="p2-ovskey">v2-split 应试 · 离线</span></div>
  <p class="p2-ovnote">${esc(title)} · ${pack.questionCount} 题 / ${pack.totalScore} 分。客观 ${pack.objectiveCount} 题 ${pack.objectiveScore} 分自动判，主观 ${pack.subjectiveCount} 题 ${pack.subjectiveScore} 分只自评；提交后错题进回炉，回炉通过排下次复测。</p>
  <div class="p2-exam-meta"><span>${dateLine}</span><span>限时 ${countdown} · 到时自动交卷</span></div>
  <p class="p2-exam-status" data-exam-status>尚未诊断 · ${pack.questionCount} 题整卷 · 客观 ${pack.objectiveCount} 题自动判</p>
  <button type="button" class="p2-btn p2-btn--primary p2-exam-open" data-exam-open="1">开始 ${pack.questionCount} 题整卷</button>
</div>`;
}

function examClientRuntime(PACK, FORMULA, FORMULA_COUNT, gradeOne, gradeAll, createExamStore, EXAM_STORAGE_KEY, VERSION, JUDGMENT) {
  'use strict';
  const STORE = createExamStore(window.localStorage, EXAM_STORAGE_KEY);
  let state = STORE.load();
  let mode = 'exam';
  let reviewFeedback = '';
  let opened = false;
  let timerHandle = null;
  const timeLimit = Number(PACK.timeLimitSeconds) > 0 ? Number(PACK.timeLimitSeconds) : 7200;
  const QUESTIONS = Array.isArray(PACK.questions) ? PACK.questions : [];
  const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((item) => [item.id, item]));
  const JUDGMENT_CARDS = (JUDGMENT && JUDGMENT.cards) || {};
  const JUDGMENT_TYPES = (JUDGMENT && JUDGMENT.types) || {};
  const JUDGMENT_COMPOSITES = (JUDGMENT && JUDGMENT.composites) || {};
  const JUDGMENT_MODELS = (JUDGMENT && JUDGMENT.models) || {};
  const MODE_LABEL = {
    'single-exact': '单选 · 自动判',
    'multi-partial-v1': '多选 · 部分得分',
    'fill-normalized': '填空 · 归一化匹配',
    'self-eval': '主观 · 只自评'
  };

  function q(selector, scope) {
    return (scope || document).querySelector(selector);
  }
  function qa(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function rich(value) {
    const text = String(value == null ? '' : value);
    if (text.indexOf('$') < 0) return esc(text);
    let out = '';
    let last = 0;
    const pattern = /\$([^$]+)\$/g;
    let match;
    while ((match = pattern.exec(text))) {
      out += esc(text.slice(last, match.index));
      const tex = match[1];
      out += Object.prototype.hasOwnProperty.call(FORMULA, tex)
        ? '<span class="p2ex-math">' + FORMULA[tex] + '</span>'
        : esc(match[0]);
      last = match.index + match[0].length;
    }
    return out + esc(text.slice(last));
  }
  function persist() {
    state = STORE.save(state);
  }
  function todayStr() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + month + '-' + day;
  }
  function getResult() {
    return gradeAll(PACK, state.answers);
  }
  function statusText() {
    if (!state.submitted) return '尚未诊断 · ' + PACK.questionCount + ' 题整卷 · 客观 ' + PACK.objectiveCount + ' 题自动判';
    const result = getResult();
    if (state.review && state.review.status === 'passed') {
      return '已通过回炉 · 客观 ' + result.autoScore + '/' + result.objectiveMax + ' · 下次 ' + (state.review.nextDue || PACK.reviewNextDueAfterPass);
    }
    const left = state.review && Array.isArray(state.review.wrongIds) ? state.review.wrongIds.length : result.reviewIds.length;
    return '已判分 · 客观 ' + result.autoScore + '/' + result.objectiveMax + ' · 全对 ' + result.correctCount + '/' + result.objectiveCount + ' · 待回炉 ' + left + ' 题';
  }
  function updateCards() {
    qa('[data-exam-status]').forEach((el) => { el.textContent = statusText(); });
    qa('[data-exam-open]').forEach((el) => {
      el.textContent = state.submitted ? '继续：结果 / 回炉' : '开始 ' + PACK.questionCount + ' 题整卷';
    });
  }
  function remainingSeconds() {
    if (state.submitted) return 0;
    if (!state.timer || !state.timer.startedAt) return timeLimit;
    return Math.max(0, timeLimit - Math.floor((Date.now() - state.timer.startedAt) / 1000));
  }
  function formatClock(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return String(minutes).padStart(2, '0') + ':' + String(rest).padStart(2, '0');
  }
  function updateTimerUI() {
    const el = document.getElementById('p2ex-timer');
    if (!el) return;
    const left = remainingSeconds();
    el.textContent = '剩余 ' + formatClock(left);
    el.className = left <= 300 ? 'p2ex-timer is-urgent' : 'p2ex-timer';
  }
  function ensureTimerStarted() {
    if (state.submitted) return;
    if (!state.timer) state.timer = { startedAt: null, autoSubmitted: false };
    if (!state.timer.startedAt) {
      state.timer.startedAt = Date.now();
      state.timer.autoSubmitted = false;
      persist();
    }
    updateTimerUI();
  }
  function stopTimerLoop() {
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    }
  }
  function tickTimer() {
    if (state.submitted) {
      stopTimerLoop();
      return;
    }
    if (remainingSeconds() <= 0) {
      autoSubmitOnTimeout();
      return;
    }
    updateTimerUI();
  }
  function startTimerLoop() {
    stopTimerLoop();
    timerHandle = setInterval(tickTimer, 1000);
  }
  function ensureRoot() {
    let el = document.getElementById('p2-exam-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'p2-exam-root';
      el.className = 'p2ex-root';
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }
  function collectAnswers(scope) {
    const out = {};
    for (const item of QUESTIONS) {
      if (item.scoringMode === 'single-exact' || item.scoringMode === 'multi-partial-v1') {
        const picked = qa('input[data-input-qid="' + item.id + '"]:checked', scope).map((el) => el.value).join('');
        out[item.id] = picked;
      } else {
        const field = q('textarea[data-input-qid="' + item.id + '"], input[data-input-qid="' + item.id + '"]', scope);
        out[item.id] = field ? field.value : '';
      }
    }
    return out;
  }
  function questionHead(item, extra) {
    return '<div class="p2ex-qhead">第 ' + item.n + ' 题 · ' + esc(item.type) + ' · ' + item.maxScore + ' 分<span>' + MODE_LABEL[item.scoringMode] + '</span>' + (extra ? ' <span>' + extra + '</span>' : '') + '</div>';
  }
  function inputHtml(item, answers, prefix) {
    const value = answers && answers[item.id] != null ? String(answers[item.id]) : '';
    const group = 'p209ex-' + prefix + '-' + item.id;
    if (item.scoringMode === 'single-exact') {
      return '<div class="p2ex-opts">' + (item.options || []).map((opt) => {
        const checked = value.toUpperCase() === String(opt.key).toUpperCase() ? ' checked' : '';
        return '<label><input type="radio" name="' + group + '" data-input-qid="' + esc(item.id) + '" value="' + esc(opt.key) + '"' + checked + '><span>' + esc(opt.key) + '. ' + rich(opt.text) + '</span></label>';
      }).join('') + '</div>';
    }
    if (item.scoringMode === 'multi-partial-v1') {
      const picked = value.toUpperCase();
      return '<div class="p2ex-opts">' + (item.options || []).map((opt) => {
        const checked = picked.includes(String(opt.key).toUpperCase()) ? ' checked' : '';
        return '<label><input type="checkbox" name="' + group + '" data-input-qid="' + esc(item.id) + '" value="' + esc(opt.key) + '"' + checked + '><span>' + esc(opt.key) + '. ' + rich(opt.text) + '</span></label>';
      }).join('') + '</div>';
    }
    if (item.scoringMode === 'fill-normalized') {
      return '<input type="text" class="p2ex-fill" data-input-qid="' + esc(item.id) + '" value="' + esc(value) + '" placeholder="填写最终答案">';
    }
    return '<textarea class="p2ex-text" data-input-qid="' + esc(item.id) + '" placeholder="写出关键步骤 / 答案要点（主观题不自动判分，提交后对照解析自评）">' + esc(value) + '</textarea>';
  }
  function selfScoreText(item, checked) {
    const rubrics = item.rubric || [];
    let done = 0;
    for (let index = 0; index < rubrics.length; index += 1) {
      if (checked && checked[index]) done += 1;
    }
    const score = rubrics.length ? Math.round(item.maxScore * done / rubrics.length * 10) / 10 : 0;
    return '自评参考分：' + score + ' / ' + item.maxScore + '（勾选 ' + done + '/' + rubrics.length + ' 条；自评，不计入客观分）';
  }
  function methodCardHtml(item, open) {
    const card = PACK.methodCards && PACK.methodCards[item.id];
    if (!card) return '';
    let html = '<details class="p2ex-method"' + (open ? ' open' : '') + '><summary>做题方法卡 · ' + esc(card.short || item.knowledge || '') + '<span class="p2ex-method-tag">五步：首看 / 选工具 / 思考链 / 作答 / 易错</span></summary>';
    const firstLook = card.firstLook || [];
    if (firstLook.length) html += '<div class="p2ex-method-sec p2ex-method-first"><b>① 首看判据</b><ul>' + firstLook.map((line) => '<li>' + rich(line) + '</li>').join('') + '</ul></div>';
    const choices = card.toolChoices || [];
    if (choices.length) {
      html += '<div class="p2ex-method-sec p2ex-method-tools"><b>② 选工具（四选一）</b><ul>' + choices.map((choice) => {
        return '<li class="' + (choice.correct ? 'is-ok' : 'is-no') + '">' + (choice.correct ? '✓ ' : '× ') + rich(choice.name) + '：' + rich(choice.feedback || '') + '</li>';
      }).join('') + '</ul></div>';
    }
    const thinking = card.thinking || [];
    if (thinking.length) html += '<div class="p2ex-method-sec p2ex-method-thinking"><b>③ 思考链</b><ol>' + thinking.map((line) => '<li>' + rich(line) + '</li>').join('') + '</ol></div>';
    if (card.answer) html += '<div class="p2ex-method-sec p2ex-method-answer"><b>④ 作答与检查</b>：' + rich(card.answer.form || '') + '；检查：' + rich(card.answer.check || '') + '</div>';
    const pitfalls = card.pitfalls || [];
    if (pitfalls.length) html += '<div class="p2ex-method-sec p2ex-method-pitfalls"><b>⑤ 易错点</b><ul>' + pitfalls.map((line) => '<li>' + rich(line) + '</li>').join('') + '</ul></div>';
    return html + '</details>';
  }
  function judgmentLines(parts) {
    const p = parts || {};
    let html = '';
    if (p.recognize) html += '<div class="p2ex-jline p2ex-jline--recognize"><b>识别</b>：' + rich(p.recognize) + '</div>';
    if (p.judge) html += '<div class="p2ex-jline p2ex-jline--judge"><b>判定</b>：' + rich(p.judge) + '</div>';
    if (p.exclude) html += '<div class="p2ex-jline p2ex-jline--exclude"><b>排除</b>：' + rich(p.exclude) + '</div>';
    return html;
  }
  function judgmentChain(rows) {
    const clean = rows.filter((row) => row[1]);
    if (!clean.length) return '';
    return '<div class="p2ex-jchain">' + clean.map((row) => '<div class="p2ex-jchain-row"><i>' + esc(row[0]) + '</i>' + rich(row[1]) + '</div>').join('') + '</div>';
  }
  function judgmentCardHtml(item) {
    const card = JUDGMENT_CARDS[item.id];
    if (!card) return '';
    const logic = card.logic || {};
    const typeCard = card.typeCardId ? JUDGMENT_TYPES[card.typeCardId] : null;
    const compositeCards = (card.compositeIds || []).map((id) => JUDGMENT_COMPOSITES[id]).filter(Boolean);
    const modelCard = JUDGMENT_MODELS[item.id];
    const draft = (card.reviewStatus || 'draft') !== 'reviewed';
    const chain = judgmentChain([
      ['信号', logic.signal],
      ['候选考法', logic.candidate],
      ['选工具', logic.tool],
      ['判据', logic.criterion],
      ['检查', logic.check]
    ]);
    let html = '<details class="p2ex-judgment" data-judgment-qid="' + esc(item.id) + '" data-judgment-status="' + esc(draft ? 'draft' : 'reviewed') + '" data-model-card="' + esc(modelCard ? modelCard.id : '') + '" data-type-card="' + esc(card.typeCardId || '') + '" data-composite-count="' + compositeCards.length + '"><summary>判断逻辑卡 · ' + esc(card.short || item.knowledge || '') + '<span class="p2ex-method-tag">四层判读：模型 / 真题 / 题型 / 复合</span><span class="p2ex-method-tag">' + (draft ? '规则草案 · 未审定' : '已审定') + '</span></summary>';
    if (draft) html += '<div class="p2ex-jdraft">规则草案 · 未审定：仅作做题思路提示，以教材、评分标准与教师意见为准。</div>';
    if (modelCard) {
      const ml = modelCard.logic || {};
      html += '<div class="p2ex-judgment-sec p2ex-jmodel" data-model-card="' + esc(modelCard.id) + '"><b>题目模型 · ' + esc(modelCard.name) + '</b>' + judgmentLines(modelCard.sentenceParts)
        + judgmentChain([['信号', ml.signal], ['模型', ml.model], ['工具', ml.tool], ['判据', ml.criterion], ['边界', ml.boundary], ['检查', ml.check]])
        + '</div>';
    }
    html += '<div class="p2ex-judgment-sec p2ex-judgment-q"><b>① 真题判断 · ' + esc(card.type || '') + '</b>' + judgmentLines(card.sentenceParts) + chain;
    const choices = card.toolChoices || [];
    if (choices.length) html += '<div class="p2ex-judgment-sec"><b>四工具辨析</b><ul>' + choices.map((choice) => '<li class="' + (choice.correct ? 'is-ok' : 'is-no') + '">' + (choice.correct ? '✓ ' : '× ') + rich(choice.name) + '：' + rich(choice.feedback || '') + '</li>').join('') + '</ul></div>';
    html += '</div>';
    if (typeCard) {
      const tl = typeCard.logic || {};
      html += '<div class="p2ex-judgment-sec p2ex-judgment-type" data-type-card="' + esc(typeCard.id) + '"><b>② 题型判断 · ' + esc(typeCard.name) + '</b>' + judgmentLines(typeCard.sentenceParts)
        + judgmentChain([['信号', tl.signal], ['判型', tl.criterion], ['边界', typeCard.boundary || tl.boundary], ['检查', tl.check]])
        + '</div>';
    }
    if (compositeCards.length) {
      html += '<div class="p2ex-judgment-sec p2ex-judgment-comp"><b>③ 复合判断 · ' + compositeCards.length + ' 类</b>';
      compositeCards.forEach((comp, index) => {
        const cl = comp.logic || {};
        html += '<div class="p2ex-jcomp" data-composite-id="' + esc(comp.id) + '"><div class="p2ex-jcomp-head">' + esc((index + 1) + '. ' + comp.name) + '</div>'
          + '<div class="p2ex-jcomp-meta">组件：' + esc((comp.components || []).join(' × ')) + '；接口：' + rich(comp.interface || cl.interface || '') + '</div>'
          + judgmentLines(comp.sentenceParts)
          + judgmentChain([['边界', comp.boundary || cl.boundary], ['检查', cl.check]])
          + '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="p2ex-judgment-sec p2ex-judgment-single"><b>③ 复合判断</b>：本题按单点题处理（未挂复合考法卡）。</div>';
    }
    return html + '</details>';
  }
  function questionHtml(item, answers, options) {
    const opts = options || {};
    const result = opts.result;
    let cls = 'p2ex-q';
    let extra = '';
    if (result) {
      if (result.auto) {
        if (result.correct) {
          cls += ' is-ok';
          extra = '<span class="p2ex-badge p2ex-badge--ok">全对 ' + result.score + '/' + result.max + '</span>';
        } else if (result.partial) {
          cls += ' is-part';
          extra = '<span class="p2ex-badge p2ex-badge--part">部分 ' + result.score + '/' + result.max + '</span>';
        } else {
          cls += ' is-wrong';
          extra = '<span class="p2ex-badge p2ex-badge--bad">' + (result.verdict === 'blank' ? '未答' : '错误') + ' 0/' + result.max + '</span>';
        }
      } else {
        extra = '<span class="p2ex-badge">主观 · 自评</span>';
      }
    }
    let html = '<section class="' + cls + '" data-qid="' + esc(item.id) + '" data-mode="' + esc(item.scoringMode) + '">';
    html += questionHead(item, extra);
    html += '<div class="p2ex-stem">' + rich(item.stem) + '</div>';
    if (!result) html += inputHtml(item, answers, opts.prefix || 'exam');
    if (result) {
      const userAns = answers ? answers[item.id] : '';
      html += '<div class="p2ex-answer">';
      if (result.auto) {
        html += '<div>你的答案：<b>' + esc(userAns || '（未答）') + '</b>　标准答案：<b>' + rich(result.answer) + '</b>　得分：<b>' + result.score + ' / ' + result.max + '</b></div>';
      } else {
        html += '<div>你的作答：<b>' + esc(String(userAns || '').slice(0, 160) || '（未写）') + '</b></div>';
        const checkedRubric = state.selfEval[item.id] || [];
        const rubrics = item.rubric || [];
        html += '<div class="p2ex-note">自评细则（勾选你已做到的点，只算自评参考分，不计入 73 分客观分）：</div>';
        html += rubrics.map((line, index) => {
          return '<label class="p2ex-rubric"><input type="checkbox" class="p2ex-rubric-box" data-rubric-qid="' + esc(item.id) + '" data-idx="' + index + '"' + (checkedRubric[index] ? ' checked' : '') + '><span>' + rich(line) + '</span></label>';
        }).join('');
        html += '<div class="p2ex-selfscore" data-selfscore="' + esc(item.id) + '">' + selfScoreText(item, checkedRubric) + '</div>';
      }
      html += '<details' + (opts.openSolution ? ' open' : '') + '><summary>标准答案与解析（折叠）</summary><div>标准答案：' + rich(item.answer) + '</div><div style="white-space:pre-wrap;margin-top:6px">' + rich(item.solution) + '</div></details>';
      html += methodCardHtml(item, Boolean(opts.openMethod));
      html += judgmentCardHtml(item);
      html += '</div>';
    }
    return html + '</section>';
  }
  function examSheetHtml() {
    return QUESTIONS.map((item) => questionHtml(item, state.answers, { prefix: 'exam' })).join('');
  }
  function resultSheetHtml() {
    const result = getResult();
    const passed = state.review && state.review.status === 'passed';
    let html = '';
    if (state.timer && state.timer.autoSubmitted) html += '<div class="p2ex-msg">时间到已自动交卷（客观分按当前作答计算）。</div>';
    if (passed) html += '<div class="p2ex-msg p2ex-msg--ok">回炉已通过：下次复测 ' + esc(state.review.nextDue || PACK.reviewNextDueAfterPass) + '（状态：passed）</div>';
    html += '<div class="p2ex-summary" id="p2ex-result-summary"><b>客观得分 ' + result.autoScore + ' / ' + result.objectiveMax + '</b><span>全对 ' + result.correctCount + ' / ' + result.objectiveCount + '</span><span>错题 ' + result.wrongIds.length + ' · 部分 ' + result.partialIds.length + ' · 未答 ' + result.blankIds.length + '</span><span>主观 ' + PACK.subjectiveCount + ' 题只自评（满分 ' + result.subjectiveMax + '）</span>' + (result.weakList.length ? '<span>最弱：' + esc(result.weakList[0].knowledge) + '（丢 ' + result.weakList[0].lost + ' 分）</span>' : '') + '</div>';
    html += '<div class="p2ex-actions">';
    if (!passed && result.reviewIds.length) {
      const reviewCount = state.review && Array.isArray(state.review.wrongIds) ? state.review.wrongIds.length : result.reviewIds.length;
      html += '<button type="button" class="p2-btn p2-btn--primary" id="p2ex-open-review" data-exam-open-review="1">回炉错题（' + reviewCount + ' 题）</button>';
    }
    html += '<span class="p2ex-note">回炉：只重做未全对题，全部全对才通过；通过后按 v8 口径排下次 ' + esc(PACK.reviewNextDueAfterPass || '2027-01-02') + '。</span></div>';
    const resultById = Object.fromEntries(result.items.map((item) => [item.id, item]));
    html += QUESTIONS.map((item) => {
      const itemResult = resultById[item.id];
      return questionHtml(item, state.answers, {
        prefix: 'result',
        result: itemResult,
        openSolution: itemResult.auto && !itemResult.correct,
        openMethod: itemResult.auto && !itemResult.correct
      });
    }).join('');
    return html;
  }
  function reviewSheetHtml() {
    const ids = state.review && Array.isArray(state.review.wrongIds) ? state.review.wrongIds : [];
    const answers = state.review && state.review.answers ? state.review.answers : {};
    let html = '<div class="p2ex-summary"><b>回炉错题 ' + ids.length + ' 题</b><span>只显示未全对题；做完点「回炉交卷」，全部全对才通过。</span></div>';
    if (reviewFeedback) html += '<div class="p2ex-msg">' + esc(reviewFeedback) + '</div>';
    html += ids.map((id) => {
      const item = QUESTION_BY_ID[id];
      return item ? questionHtml(item, answers, { prefix: 'review' }) : '';
    }).join('');
    html += '<div class="p2ex-actions"><button type="button" class="p2-btn p2-btn--primary" id="p2ex-review-submit" data-exam-review-submit="1">回炉交卷（' + ids.length + ' 题）</button><span class="p2ex-note">本轮题为原卷错题，回炉通过前不排下次日期。</span></div>';
    return html;
  }
  function modalHtml() {
    const examTitle = (PACK.subjectName || '数学') + ' ' + PACK.questionCount + ' 题整卷';
    const title = mode === 'review' ? examTitle + ' · 错题回炉' : (state.submitted ? examTitle + ' · 判分结果' : examTitle + ' · 作答');
    let body = '';
    if (mode === 'review') {
      body = reviewSheetHtml();
    } else if (state.submitted) {
      body = resultSheetHtml();
    } else {
      body = '<div class="p2ex-summary"><b>' + esc(PACK.sourceTitle || '2026 湖北高考数学') + '</b><span>' + PACK.questionCount + ' 题 / ' + PACK.totalScore + ' 分</span><span>客观 ' + PACK.objectiveCount + ' 题 ' + PACK.objectiveScore + ' 分自动判</span><span>主观 ' + PACK.subjectiveCount + ' 题 ' + PACK.subjectiveScore + ' 分只自评</span><span>基准 ' + esc(PACK.baseDate) + ' · 考试 ' + esc(PACK.examDate) + '</span></div>';
      body += examSheetHtml();
      body += '<div class="p2ex-actions"><button type="button" class="p2-btn p2-btn--primary" id="p2ex-submit" data-exam-submit="1">交卷并判分（客观 ' + PACK.objectiveCount + ' 题自动判）</button><span class="p2ex-note">作答自动保存在本机 localStorage；刷新后可继续。主观题不自动判分。</span></div>';
    }
    const timerHtml = !state.submitted ? '<span class="p2ex-timer' + (remainingSeconds() <= 300 ? ' is-urgent' : '') + '" id="p2ex-timer" aria-live="off">剩余 ' + formatClock(remainingSeconds()) + '</span>' : '';
    return '<div class="p2ex-mask" data-exam-mask="1"><div class="p2ex-dialog" role="dialog" aria-modal="true" aria-labelledby="p2ex-title">' +
      '<div class="p2ex-head"><div><h3 id="p2ex-title">' + title + '</h3><p>' + statusText() + ' · 主观 ' + PACK.subjectiveCount + ' 题只自评，不计入客观分</p></div><div class="p2ex-head-right">' + timerHtml + '<button type="button" class="p2ex-x" id="p2ex-close" data-exam-close="1">关闭</button></div></div>' +
      '<div class="p2ex-body" id="p2ex-body">' + body + '</div></div></div>';
  }
  function renderModal() {
    const root = ensureRoot();
    root.innerHTML = modalHtml();
    root.hidden = false;
    const closeButton = q('#p2ex-close', root);
    if (closeButton && closeButton.focus) {
      try { closeButton.focus(); } catch (error) {}
    }
  }
  function openModal(nextMode) {
    if (nextMode === 'review' && (!state.review || (state.review.status !== 'due' && state.review.status !== 'failed'))) nextMode = 'exam';
    mode = nextMode === 'review' ? 'review' : 'exam';
    reviewFeedback = '';
    opened = true;
    if (!state.submitted) {
      ensureTimerStarted();
      if (!timerHandle) startTimerLoop();
    }
    renderModal();
  }
  function persistOpenDraft() {
    if (!opened) return;
    const scope = q('#p2ex-body', ensureRoot());
    if (!scope || !qa('[data-input-qid]', scope).length) return;
    const answers = collectAnswers(scope);
    if (mode === 'review') {
      if (state.review) state.review.answers = answers;
    } else if (!state.submitted) {
      state.answers = answers;
    }
    persist();
  }
  function closeModal() {
    persistOpenDraft();
    const root = ensureRoot();
    root.hidden = true;
    root.innerHTML = '';
    opened = false;
  }
  function finishSubmit(auto) {
    state.submitted = true;
    if (!state.timer) state.timer = { startedAt: null, autoSubmitted: false };
    state.timer.autoSubmitted = auto === true;
    const result = getResult();
    const wrongIds = result.reviewIds.slice();
    if (wrongIds.length) {
      state.review = { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds, answers: {} };
    } else {
      state.review = { status: 'passed', attempts: 0, passedAt: todayStr(), nextDue: PACK.reviewNextDueAfterPass || '2027-01-02', wrongIds: [], answers: {} };
    }
    persist();
    mode = 'exam';
    stopTimerLoop();
    updateCards();
    if (opened) renderModal();
  }
  function autoSubmitOnTimeout() {
    if (state.submitted) return;
    if (opened && mode === 'exam') persistOpenDraft();
    finishSubmit(true);
    stopTimerLoop();
  }
  function submitExam() {
    const scope = q('#p2ex-body', ensureRoot());
    if (scope && qa('[data-input-qid]', scope).length) state.answers = collectAnswers(scope);
    finishSubmit(false);
  }
  function submitReview() {
    const scope = q('#p2ex-body', ensureRoot());
    const draft = scope ? collectAnswers(scope) : {};
    const ids = state.review && Array.isArray(state.review.wrongIds) ? state.review.wrongIds : [];
    const remaining = ids.filter((id) => {
      const item = QUESTION_BY_ID[id];
      if (!item) return false;
      const result = gradeOne(item, draft[id]);
      return !result.auto || !result.correct;
    });
    const attempts = ((state.review && state.review.attempts) || 0) + 1;
    if (!remaining.length) {
      state.review = { status: 'passed', attempts, passedAt: todayStr(), nextDue: PACK.reviewNextDueAfterPass || '2027-01-02', wrongIds: [], answers: {} };
      persist();
      reviewFeedback = '';
      mode = 'exam';
      updateCards();
      renderModal();
      return;
    }
    const keptAnswers = {};
    remaining.forEach((id) => {
      if (draft[id] != null) keptAnswers[id] = draft[id];
    });
    state.review = { status: 'failed', attempts, passedAt: null, nextDue: null, wrongIds: remaining, answers: keptAnswers };
    persist();
    reviewFeedback = '本轮回炉未通过：还有 ' + remaining.length + ' 题未全对（首题 ' + remaining[0] + '）。已保留你本轮的作答，订正后再交卷。';
    updateCards();
    renderModal();
  }
  function handleRootClick(event) {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const mask = target.closest('[data-exam-mask]');
    if (mask && event.target === mask) {
      closeModal();
      return;
    }
    if (target.closest('[data-exam-close]')) {
      closeModal();
      return;
    }
    if (target.closest('[data-exam-open-review]')) {
      openModal('review');
      return;
    }
    if (target.closest('[data-exam-submit]')) {
      submitExam();
      return;
    }
    if (target.closest('[data-exam-review-submit]')) submitReview();
  }
  function handleDraftEvent(event) {
    const target = event.target;
    if (!target || typeof target.getAttribute !== 'function') return;
    if (target.matches('.p2ex-rubric-box')) {
      const qid = target.getAttribute('data-rubric-qid');
      const item = QUESTION_BY_ID[qid];
      if (!item) return;
      const idx = Number(target.getAttribute('data-idx'));
      const list = (state.selfEval[qid] || []).slice();
      const length = (item.rubric || []).length;
      while (list.length < length) list.push(false);
      list[idx] = target.checked === true;
      state.selfEval[qid] = list;
      persist();
      const note = q('[data-selfscore="' + qid + '"]', ensureRoot());
      if (note) note.textContent = selfScoreText(item, list);
      return;
    }
    if (!target.getAttribute('data-input-qid') || !opened) return;
    const scope = q('#p2ex-body', ensureRoot());
    if (!scope) return;
    const answers = collectAnswers(scope);
    if (mode === 'review') {
      if (!state.review) return;
      state.review.answers = answers;
    } else if (!state.submitted) {
      state.answers = answers;
    } else {
      return;
    }
    persist();
  }

  const root = ensureRoot();
  updateCards();
  if (!state.submitted && state.timer && state.timer.startedAt) {
    startTimerLoop();
    tickTimer();
  }
  root.addEventListener('click', handleRootClick);
  root.addEventListener('input', handleDraftEvent);
  root.addEventListener('change', handleDraftEvent);
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (target && typeof target.closest === 'function' && target.closest('[data-exam-open]')) openModal('exam');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && opened) closeModal();
  });
  window.__p209ExamPatch = {
    version: VERSION,
    open: () => openModal('exam'),
    close: closeModal,
    state: () => JSON.parse(JSON.stringify(state)),
    result: () => getResult(),
    timer: () => ({ remainingSeconds: remainingSeconds(), startedAt: state.timer ? state.timer.startedAt : null, autoSubmitted: Boolean(state.timer && state.timer.autoSubmitted) }),
    pack: () => ({
      questionCount: PACK.questionCount,
      objectiveCount: PACK.objectiveCount,
      subjectiveCount: PACK.subjectiveCount,
      objectiveScore: PACK.objectiveScore,
      subjectiveScore: PACK.subjectiveScore,
      totalScore: PACK.totalScore,
      source: PACK.source,
      questionsSha256: PACK.questionsSha256,
      sourceHashes: PACK.sourceHashes,
      formulaCount: FORMULA_COUNT,
      formulaMissing: 0,
      methodCardCount: PACK.methodCardCount || 0,
      methodSha256: PACK.methodSha256 || ''
    }),
    judgment: () => ({ count: Object.keys(JUDGMENT_CARDS).length, ids: Object.keys(JUDGMENT_CARDS), typeCount: Object.keys(JUDGMENT_TYPES).length, compositeCount: Object.keys(JUDGMENT_COMPOSITES).length, modelCount: Object.keys(JUDGMENT_MODELS).length }),
    reset: () => {
      state = STORE.clear();
      reviewFeedback = '';
      mode = 'exam';
      updateCards();
      if (opened) renderModal();
    }
  };
}

export function renderExamClient({ pack, grade, storage, judgment }) {
  const formula = buildFormulaMap(pack);
  const safeJson = (value) => JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return [
    '(function(){',
    "  'use strict';",
    grade.clientGradeSource(),
    storage.clientStorageSource(),
    '  var PACK = ' + safeJson(pack) + ';',
    '  var FORMULA = ' + safeJson(formula.map) + ';',
    '  var FORMULA_COUNT = ' + formula.count + ';',
    '  var JUDGMENT = ' + safeJson(judgment && judgment.ok ? { cards: judgment.cards || {}, types: judgment.types || {}, composites: judgment.composites || {}, models: judgment.models || {} } : { cards: {}, types: {}, composites: {}, models: {} }) + ';',
    '  (' + examClientRuntime.toString() + ')(PACK, FORMULA, FORMULA_COUNT, gradeOne, gradeAll, createExamStore, EXAM_STORAGE_KEY, ' + JSON.stringify(EXAM_VERSION) + ', JUDGMENT);',
    '})();'
  ].join('\n');
}
