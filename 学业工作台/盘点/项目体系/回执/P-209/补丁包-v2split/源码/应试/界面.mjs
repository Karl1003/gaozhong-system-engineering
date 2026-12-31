import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const temml = require('../../vendor/temml.cjs');

function esc(value) {
  return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildFormulaMap(pack) {
  const map = {};
  const missing = [];
  const addText = (text) => {
    const raw = String(text == null ? '' : text);
    const re = /\$([^$]+)\$/g;
    let m;
    while ((m = re.exec(raw))) {
      const tex = m[1];
      if (Object.prototype.hasOwnProperty.call(map, tex)) continue;
      try {
        const html = temml.renderToString(tex, { displayMode: false, throwOnError: true, xml: false });
        if (/https?:\/\//i.test(html) || /<\/script/i.test(html)) throw new Error('公式输出含禁用串');
        map[tex] = html;
      } catch (err) {
        missing.push(tex + ' :: ' + err.message);
      }
    }
  };
  for (const item of pack.questions || []) {
    addText(item.stem);
    addText(item.answer);
    addText(item.solution);
    for (const opt of item.options || []) addText(typeof opt === 'string' ? opt : opt.text);
    for (const line of item.rubric || []) addText(typeof line === 'string' ? line : line.text);
  }
  if (missing.length) throw new Error('公式预渲染失败 ' + missing.length + ' 条：' + missing.slice(0, 3).join(' | '));
  return { map, count: Object.keys(map).length };
}

const EXAM_CSS = `<style id="p2ex-style">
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
.p2ex-badge--ok{color:#7ef0b2;border-color:#2e6b4d}.p2ex-badge--bad{color:#ff9d9d;border-color:#7a3a3a}.p2ex-badge--part{color:#f0c37e;border-color:#7a6330}
.p2ex-q{border:1px solid #1e3558;border-radius:14px;padding:12px 14px;margin:0 0 12px;background:#0a1425}
.p2ex-q.is-wrong{border-color:#7a3a3a}.p2ex-q.is-ok{border-color:#2e6b4d}.p2ex-q.is-part{border-color:#7a6330}
.p2ex-qhead{font-size:13px;color:#5ad1e6;font-weight:700;margin-bottom:6px}
.p2ex-qhead span{color:#9db6d6;font-weight:400;margin-left:6px}
.p2ex-stem{font-size:14px;line-height:1.75;margin-bottom:8px;white-space:pre-wrap;word-break:break-word}
.p2ex-math{display:inline-block;vertical-align:-0.18em;line-height:1.15;margin:0 .08em;color:#eef6ff}
.p2ex-math math{font-family:"Cambria Math","STIX Two Math","Noto Sans Math","Times New Roman",serif;font-size:1.06em;font-style:normal;font-weight:normal;line-height:normal;font-size-adjust:none;text-indent:0;letter-spacing:normal;direction:ltr;display:inline-flex;flex-wrap:wrap;align-items:baseline}
.p2ex-math math > mrow{padding:.45ex 0}
.p2ex-math mfrac > :nth-child(2),.p2ex-math msqrt,.p2ex-math mover > :first-child{math-shift:compact}
.p2ex-math .tml-sml-pad{padding-left:.05em}.p2ex-math .tml-med-pad{padding-left:.10em}.p2ex-math .tml-lrg-pad{padding-left:.15em}
.p2ex-math .tml-left{text-align:left}.p2ex-math .tml-right{text-align:right}
.p2ex-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 12px}
.p2ex-opts label{display:flex;gap:6px;align-items:flex-start;font-size:13px;line-height:1.6;cursor:pointer}
.p2ex-fill,.p2ex-text{width:100%;box-sizing:border-box;background:#07101e;border:1px solid #2a4f78;border-radius:10px;color:#e7f1ff;padding:8px 10px;font-size:14px;font-family:inherit}
.p2ex-text{min-height:76px;resize:vertical}
.p2ex-rubric{display:flex;gap:8px;align-items:flex-start;font-size:13px;line-height:1.6;margin:6px 0;padding:6px 8px;border:1px dashed #2a4f78;border-radius:8px;background:#07101e}
.p2ex-selfscore{font-size:12px;color:#f0c37e;margin-top:4px}
.p2ex-answer{margin-top:8px;padding:8px 10px;border-radius:10px;background:#07101e;border:1px solid #1e3558;font-size:13px;line-height:1.65}
.p2ex-answer details{margin-top:6px}.p2ex-answer summary{cursor:pointer;color:#5ad1e6}
.p2ex-method{margin-top:8px;border:1px solid #2a4f78;border-radius:10px;padding:8px 10px;background:#0b1830;font-size:12.5px;line-height:1.65}
.p2ex-method summary{cursor:pointer;color:#7ee3f2;font-weight:700}
.p2ex-method-sec{margin-top:7px}.p2ex-method-sec b{color:#f0c37e;font-weight:600}
.p2ex-method ul,.p2ex-method ol{margin:3px 0 0 18px;padding:0}.p2ex-method li{margin:2px 0}
.p2ex-method .is-ok{color:#7ef0b2}.p2ex-method .is-no{color:#ff9d9d}
.p2ex-method-tag{display:inline-block;border:1px solid #2a4f78;border-radius:999px;padding:0 6px;margin-left:6px;font-size:11px;color:#9db6d6}
.p2ex-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}
.p2ex-note{font-size:12px;color:#9db6d6}
.p2ex-msg{padding:8px 10px;border-radius:10px;border:1px solid #7a6330;background:#1c1a0e;color:#f0c37e;font-size:13px;margin-bottom:10px}
.p2ex-msg--ok{border-color:#2e6b4d;background:#0c1f17;color:#7ef0b2}
@media (max-width:640px){.p2ex-mask{padding:8px}.p2ex-dialog{border-radius:14px}.p2ex-body{padding:10px}}
</style>`;

export function renderExamCard({ pack }) {
  if (!pack || !pack.ok) {
    const reason = pack && pack.reason ? pack.reason : '数据模块未接入';
    return `${EXAM_CSS}
<div class="p2-ovcard p2-exam-card p2-exam-card--degraded" data-exam-card="degraded">
  <div class="p2-ovcard-head"><h3>今日应试 · 整卷闭环</h3><span class="p2-ovskey">降级占位</span></div>
  <p class="p2-ovnote">应试最小补丁暂不可用：${esc(reason)}。主工作台五区、考法与回炉不受影响。</p>
</div>`;
  }
  return `${EXAM_CSS}
<div class="p2-ovcard p2-exam-card" data-exam-card="ready" data-exam-source="${esc(pack.source)}">
  <div class="p2-ovcard-head"><h3>今日应试 · 数学 19 题整卷</h3><span class="p2-ovskey">v2-split 最小补丁 · 离线</span></div>
  <p class="p2-ovnote">2026 湖北新高考 I 卷 · 19 题 / 150 分。客观 14 题 73 分自动判，主观 5 题 77 分只自评；提交后错题进回炉，回炉通过排下次复测。</p>
  <div class="p2-exam-meta"><span>距 2027-01-25 · 26 天（基准 2026-12-30）</span><span>限时 120:00 · 到时自动交卷</span></div>
  <p class="p2-exam-status" data-exam-status>尚未诊断 · 19 题整卷</p>
  <button type="button" class="p2-btn p2-btn--primary p2-exam-open" data-exam-open="1">开始 19 题整卷</button>
</div>`;
}

export function renderExamClient({ pack, grade, storage }) {
  const formula = buildFormulaMap(pack);
  const safeJson = (value) => JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const dataJson = safeJson(pack);
  const formulaJson = safeJson(formula.map);
  return `
(function(){
  var PACK = ${dataJson};
  var FORMULA = ${formulaJson};
  var FORMULA_COUNT = ${formula.count};
  ${grade.clientGradeSource()}
  ${storage.clientStorageSource()}
  var STORE = createExamStore(window.localStorage, EXAM_STORAGE_KEY);
  var state = STORE.load();
  var mode = 'exam';
  var reviewDraft = {};
  var reviewFeedback = '';
  var opened = false;
  var timerHandle = null;
  var timeLimit = Number(PACK.timeLimitSeconds) > 0 ? Number(PACK.timeLimitSeconds) : 7200;

  function q(sel, scope) { return (scope || document).querySelector(sel); }
  function qa(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rich(v) {
    var s = String(v == null ? '' : v);
    if (s.indexOf('$') < 0) return esc(s);
    var out = '', last = 0, re = /\\$([^$]+)\\$/g, m;
    while ((m = re.exec(s))) {
      out += esc(s.slice(last, m.index));
      var tex = m[1];
      if (Object.prototype.hasOwnProperty.call(FORMULA, tex)) out += '<span class="p2ex-math">' + FORMULA[tex] + '</span>';
      else out += esc(m[0]);
      last = m.index + m[0].length;
    }
    out += esc(s.slice(last));
    return out;
  }
  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1); if (m.length < 2) m = '0' + m;
    var day = String(d.getDate()); if (day.length < 2) day = '0' + day;
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function getResult() { return gradeAll(PACK, state.answers); }
  function statusText() {
    if (!state.submitted) return '尚未诊断 · ' + PACK.questionCount + ' 题整卷 · 客观 ' + PACK.objectiveCount + ' 题自动判';
    var r = getResult();
    if (state.review && state.review.status === 'passed') return '已通过回炉 · 客观 ' + r.autoScore + '/' + r.objectiveMax + ' · 下次 ' + (state.review.nextDue || PACK.reviewNextDueAfterPass);
    var left = (state.review && state.review.wrongIds ? state.review.wrongIds.length : r.reviewIds.length);
    return '已判分 · 客观 ' + r.autoScore + '/' + r.objectiveMax + ' · 全对 ' + r.correctCount + '/' + r.objectiveCount + ' · 待回炉 ' + left + ' 题';
  }
  function updateCards() {
    qa('[data-exam-status]').forEach(function (el) { el.textContent = statusText(); });
    qa('[data-exam-open]').forEach(function (el) {
      el.textContent = state.submitted ? '继续：结果 / 回炉' : '开始 19 题整卷';
    });
  }
  function remainingSeconds() {
    if (state.submitted) return 0;
    if (!state.timer || !state.timer.startedAt) return timeLimit;
    return Math.max(0, timeLimit - Math.floor((Date.now() - state.timer.startedAt) / 1000));
  }
  function formatClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }
  function updateTimerUI() {
    var el = document.getElementById('p2ex-timer');
    if (!el) return;
    var left = remainingSeconds();
    el.textContent = '剩余 ' + formatClock(left);
    if (left <= 300) el.className = 'p2ex-timer is-urgent';
  }
  function ensureTimerStarted() {
    if (state.submitted) return;
    if (!state.timer) state.timer = { startedAt: null, autoSubmitted: false };
    if (!state.timer.startedAt) {
      state.timer.startedAt = Date.now();
      state.timer.autoSubmitted = false;
      state = STORE.save(state);
    }
    updateTimerUI();
  }
  function tickTimer() {
    if (state.submitted) { stopTimerLoop(); return; }
    var left = remainingSeconds();
    if (left <= 0) {
      autoSubmitOnTimeout();
      return;
    }
    updateTimerUI();
  }
  function startTimerLoop() {
    if (timerHandle) clearInterval(timerHandle);
    timerHandle = setInterval(tickTimer, 1000);
  }
  function stopTimerLoop() {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  }
  function autoSubmitOnTimeout() {
    if (state.submitted) return;
    var root = ensureRoot();
    if (opened && mode === 'exam') {
      var scope = q('#p2ex-body', root);
      if (scope && qa('.p2ex-q', scope).length) state.answers = collectAnswers(scope);
    }
    finishSubmit(true);
    stopTimerLoop();
  }

  function ensureRoot() {
    var el = document.getElementById('p2-exam-root');
    if (!el) {
      el = document.createElement('div');
      el.id = 'p2-exam-root';
      el.className = 'p2ex-root';
      el.hidden = true;
      document.body.appendChild(el);
    }
    return el;
  }

  var MODE_LABEL = {
    'single-exact': '单选 · 自动判',
    'multi-partial-v1': '多选 · 部分得分',
    'fill-normalized': '填空 · 归一化匹配',
    'self-eval': '主观 · 只自评'
  };

  function collectAnswers(scope) {
    var out = {};
    PACK.questions.forEach(function (item) {
      if (item.scoringMode === 'single-exact' || item.scoringMode === 'multi-partial-v1') {
        var picked = qa('input[data-input-qid="' + item.id + '"]:checked', scope).map(function (x) { return x.value; }).join('');
        out[item.id] = picked;
      } else {
        var field = q('textarea[data-input-qid="' + item.id + '"], input[data-input-qid="' + item.id + '"]', scope);
        out[item.id] = field ? field.value : '';
      }
    });
    return out;
  }

  function questionHead(item, extra) {
    return '<div class="p2ex-qhead">第 ' + item.n + ' 题 · ' + esc(item.type) + ' · ' + item.maxScore + ' 分<span>' + MODE_LABEL[item.scoringMode] + '</span>' + (extra ? ' <span>' + extra + '</span>' : '') + '</div>';
  }

  function inputHtml(item, answers, prefix) {
    var value = answers && answers[item.id] != null ? answers[item.id] : '';
    var group = 'p209ex-' + prefix + '-' + item.id;
    if (item.scoringMode === 'single-exact') {
      return '<div class="p2ex-opts">' + (item.options || []).map(function (opt) {
        var checked = String(value).toUpperCase() === String(opt.key).toUpperCase() ? ' checked' : '';
        return '<label><input type="radio" name="' + group + '" data-input-qid="' + item.id + '" value="' + esc(opt.key) + '"' + checked + '><span>' + esc(opt.key) + '. ' + rich(opt.text) + '</span></label>';
      }).join('') + '</div>';
    }
    if (item.scoringMode === 'multi-partial-v1') {
      var picked = String(value).toUpperCase();
      return '<div class="p2ex-opts">' + (item.options || []).map(function (opt) {
        var checked = picked.indexOf(String(opt.key).toUpperCase()) >= 0 ? ' checked' : '';
        return '<label><input type="checkbox" name="' + group + '" data-input-qid="' + item.id + '" value="' + esc(opt.key) + '"' + checked + '><span>' + esc(opt.key) + '. ' + rich(opt.text) + '</span></label>';
      }).join('') + '</div>';
    }
    if (item.scoringMode === 'fill-normalized') {
      return '<input type="text" class="p2ex-fill" data-input-qid="' + item.id + '" value="' + esc(value) + '" placeholder="填写最终答案（如 √66/6）">';
    }
    return '<textarea class="p2ex-text" data-input-qid="' + item.id + '" placeholder="写出关键步骤 / 答案要点（主观题不自动判分，提交后对照解析自评）">' + esc(value) + '</textarea>';
  }

  function questionHtml(item, answers, opts) {
    opts = opts || {};
    var cls = 'p2ex-q';
    var extra = '';
    if (opts.result) {
      if (opts.result.auto) {
        if (opts.result.correct) { cls += ' is-ok'; extra = '<span class="p2ex-badge p2ex-badge--ok">全对 ' + opts.result.score + '/' + opts.result.max + '</span>'; }
        else if (opts.result.partial) { cls += ' is-part'; extra = '<span class="p2ex-badge p2ex-badge--part">部分 ' + opts.result.score + '/' + opts.result.max + '</span>'; }
        else { cls += ' is-wrong'; extra = '<span class="p2ex-badge p2ex-badge--bad">' + (opts.result.verdict === 'blank' ? '未答' : '错误') + ' 0/' + opts.result.max + '</span>'; }
      } else {
        extra = '<span class="p2ex-badge">主观 · 自评</span>';
      }
    }
    var html = '<section class="' + cls + '" data-qid="' + item.id + '" data-mode="' + item.scoringMode + '">';
    html += questionHead(item, extra);
    html += '<div class="p2ex-stem">' + rich(item.stem) + '</div>';
    html += inputHtml(item, answers, opts.prefix || 'exam');
    if (opts.result) {
      var r = opts.result;
      var userAns = answers ? answers[item.id] : '';
      html += '<div class="p2ex-answer">';
      if (r.auto) {
        html += '<div>你的答案：<b>' + esc(userAns || '（未答）') + '</b>　标准答案：<b>' + rich(r.answer) + '</b>　得分：<b>' + r.score + ' / ' + r.max + '</b></div>';
      } else {
        html += '<div>你的作答：<b>' + esc(String(userAns || '').slice(0, 160) || '（未写）') + '</b></div>';
        var checkedRubric = state.selfEval[item.id] || [];
        var rubrics = item.rubric || [];
        html += '<div class="p2ex-note">自评细则（勾选你已做到的点，只算自评参考分，不计入 73 分客观分）：</div>';
        html += rubrics.map(function (line, idx) {
          return '<label class="p2ex-rubric"><input type="checkbox" class="p2ex-rubric-box" data-rubric-qid="' + item.id + '" data-idx="' + idx + '"' + (checkedRubric[idx] ? ' checked' : '') + '><span>' + rich(line) + '</span></label>';
        }).join('');
        html += '<div class="p2ex-selfscore" data-selfscore="' + item.id + '">' + selfScoreText(item, checkedRubric) + '</div>';
      }
      html += '<details' + (opts.openSolution ? ' open' : '') + '><summary>标准答案与解析（折叠）</summary><div>标准答案：' + rich(item.answer) + '</div><div style="white-space:pre-wrap;margin-top:6px">' + rich(item.solution) + '</div></details>';
      html += methodCardHtml(item, !!opts.openMethod);
      html += '</div>';
    }
    html += '</section>';
    return html;
  }

  function methodCardHtml(item, open) {
    var mc = PACK.methodCards && PACK.methodCards[item.id];
    if (!mc) return '';
    var html = '<details class="p2ex-method"' + (open ? ' open' : '') + '><summary>做题方法卡 · ' + esc(mc.short || item.knowledge || '') + '<span class="p2ex-method-tag">五步：首看 / 选工具 / 思考链 / 作答 / 易错</span></summary>';
    var first = mc.firstLook || [];
    if (first.length) html += '<div class="p2ex-method-sec p2ex-method-first"><b>① 首看判据</b><ul>' + first.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul></div>';
    var choices = mc.toolChoices || [];
    if (choices.length) html += '<div class="p2ex-method-sec p2ex-method-tools"><b>② 选工具（四选一）</b><ul>' + choices.map(function (c) {
      return '<li class="' + (c.correct ? 'is-ok' : 'is-no') + '">' + (c.correct ? '✓ ' : '× ') + rich(c.name) + '：' + rich(c.feedback || '') + '</li>';
    }).join('') + '</ul></div>';
    var thinking = mc.thinking || [];
    if (thinking.length) html += '<div class="p2ex-method-sec p2ex-method-thinking"><b>③ 思考链</b><ol>' + thinking.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ol></div>';
    if (mc.answer) html += '<div class="p2ex-method-sec p2ex-method-answer"><b>④ 作答与检查</b>：' + rich(mc.answer.form || '') + '；检查：' + rich(mc.answer.check || '') + '</div>';
    var pitfalls = mc.pitfalls || [];
    if (pitfalls.length) html += '<div class="p2ex-method-sec p2ex-method-pitfalls"><b>⑤ 易错点</b><ul>' + pitfalls.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul></div>';
    html += '</details>';
    return html;
  }

  function selfScoreText(item, checked) {
    var rubrics = item.rubric || [];
    var done = 0;
    for (var i = 0; i < rubrics.length; i++) if (checked && checked[i]) done++;
    var score = rubrics.length ? Math.round(item.maxScore * done / rubrics.length * 10) / 10 : 0;
    return '自评参考分：' + score + ' / ' + item.maxScore + '（勾选 ' + done + '/' + rubrics.length + ' 条；自评，不计入客观分）';
  }

  function examSheetHtml() {
    return PACK.questions.map(function (item) {
      return questionHtml(item, state.answers, { prefix: 'exam' });
    }).join('');
  }

  function resultSheetHtml() {
    var r = getResult();
    var passed = state.review && state.review.status === 'passed';
    var html = '';
    if (state.timer && state.timer.autoSubmitted) html += '<div class="p2ex-msg">时间到已自动交卷（客观分按当前作答计算）。</div>';
    if (passed) html += '<div class="p2ex-msg p2ex-msg--ok">回炉已通过：下次复测 ' + esc(state.review.nextDue || PACK.reviewNextDueAfterPass) + '（状态：passed）</div>';
    html += '<div class="p2ex-summary" id="p2ex-result-summary"><b>客观得分 ' + r.autoScore + ' / ' + r.objectiveMax + '</b><span>全对 ' + r.correctCount + ' / ' + r.objectiveCount + '</span><span>错题 ' + r.wrongIds.length + ' · 部分 ' + r.partialIds.length + ' · 未答 ' + r.blankIds.length + '</span><span>主观 ' + PACK.subjectiveCount + ' 题只自评（满分 ' + r.subjectiveMax + '）</span>' + (r.weakList.length ? '<span>最弱：' + esc(r.weakList[0].knowledge) + '（丢 ' + r.weakList[0].lost + ' 分）</span>' : '') + '</div>';
    html += '<div class="p2ex-actions">';
    if (!passed && r.reviewIds.length) {
      html += '<button type="button" class="p2-btn p2-btn--primary" id="p2ex-open-review" data-exam-open-review="1">回炉错题（' + (state.review && state.review.wrongIds ? state.review.wrongIds.length : r.reviewIds.length) + ' 题）</button>';
    }
    html += '<span class="p2ex-note">回炉：只重做未全对题，全部全对才通过；通过后按 v8 口径排下次 2027-01-02。</span></div>';
    var resultById = {};
    r.items.forEach(function (it) { resultById[it.id] = it; });
    var wrongSet = {};
    (state.review && state.review.wrongIds ? state.review.wrongIds : []).forEach(function (id) { wrongSet[id] = true; });
    html += PACK.questions.map(function (item) {
      var res = resultById[item.id];
      return questionHtml(item, state.answers, { prefix: 'result', result: res, openSolution: res.auto && (!res.correct), openMethod: res.auto && (!res.correct), noInput: true });
    }).join('');
    return html;
  }

  function reviewSheetHtml() {
    var ids = (state.review && state.review.wrongIds) || [];
    var byId = {};
    PACK.questions.forEach(function (item) { byId[item.id] = item; });
    var html = '<div class="p2ex-summary"><b>回炉错题 ' + ids.length + ' 题</b><span>只显示未全对题；做完点「回炉交卷」，全部全对才通过。</span></div>';
    if (reviewFeedback) html += '<div class="p2ex-msg">' + esc(reviewFeedback) + '</div>';
    html += ids.map(function (id) {
      var item = byId[id];
      if (!item) return '';
      return questionHtml(item, reviewDraft, { prefix: 'review' });
    }).join('');
    html += '<div class="p2ex-actions"><button type="button" class="p2-btn p2-btn--primary" id="p2ex-review-submit" data-exam-review-submit="1">回炉交卷（' + ids.length + ' 题）</button><span class="p2ex-note">本轮题为原卷错题，回炉通过前不排下次日期。</span></div>';
    return html;
  }

  function modalHtml() {
    var title = mode === 'review' ? '数学 19 题整卷 · 错题回炉' : (state.submitted ? '数学 19 题整卷 · 判分结果' : '数学 19 题整卷 · 作答');
    var body = '';
    if (mode === 'review') body = reviewSheetHtml();
    else if (state.submitted) body = resultSheetHtml();
    else {
      body = '<div class="p2ex-summary"><b>' + esc(PACK.sourceTitle || '2026 湖北高考数学') + '</b><span>19 题 / 150 分</span><span>客观 14 题 73 分自动判</span><span>主观 5 题 77 分只自评</span><span>基准 ' + esc(PACK.baseDate) + ' · 考试 ' + esc(PACK.examDate) + '</span></div>';
      body += examSheetHtml();
      body += '<div class="p2ex-actions"><button type="button" class="p2-btn p2-btn--primary" id="p2ex-submit" data-exam-submit="1">交卷并判分（客观 14 题自动判）</button><span class="p2ex-note">作答自动保存在本机 localStorage；刷新后可继续。主观题不自动判分。</span></div>';
    }
    return '<div class="p2ex-mask" data-exam-mask="1"><div class="p2ex-dialog" role="dialog" aria-modal="true" aria-labelledby="p2ex-title">' +
      '<div class="p2ex-head"><div><h3 id="p2ex-title">' + title + '</h3><p>' + statusText() + ' · 主观 5 题只自评，不计入客观分</p></div><div class="p2ex-head-right">' + (!state.submitted ? '<span class="p2ex-timer' + (remainingSeconds() <= 300 ? ' is-urgent' : '') + '" id="p2ex-timer" aria-live="off">剩余 ' + formatClock(remainingSeconds()) + '</span>' : '') + '<button type="button" class="p2ex-x" id="p2ex-close" data-exam-close="1">关闭</button></div></div>' +
      '<div class="p2ex-body" id="p2ex-body">' + body + '</div></div></div>';
  }

  function bind() {
    var root = ensureRoot();
    var mask = q('[data-exam-mask]', root);
    if (mask) mask.addEventListener('click', function (ev) { if (ev.target === mask) closeModal(); });
    var btn = q('[data-exam-submit]', root);
    if (btn) btn.addEventListener('click', submitExam);
    var rbtn = q('[data-exam-review-submit]', root);
    if (rbtn) rbtn.addEventListener('click', submitReview);
    var ob = q('[data-exam-open-review]', root);
    if (ob) ob.addEventListener('click', function () { mode = 'review'; reviewDraft = {}; reviewFeedback = ''; renderModal(); });
    qa('[data-exam-close]', root).forEach(function (el) { el.addEventListener('click', closeModal); });
    qa('.p2ex-rubric-box', root).forEach(function (el) {
      el.addEventListener('change', function () {
        var qid = el.getAttribute('data-rubric-qid');
        var idx = Number(el.getAttribute('data-idx'));
        var list = (state.selfEval[qid] || []).slice();
        while (list.length < (findItem(qid).rubric || []).length) list.push(false);
        list[idx] = el.checked;
        state.selfEval[qid] = list;
        state = STORE.save(state);
        var note = q('[data-selfscore="' + qid + '"]', root);
        if (note) note.textContent = selfScoreText(findItem(qid), list);
      });
    });
  }

  function findItem(qid) {
    for (var i = 0; i < PACK.questions.length; i++) if (PACK.questions[i].id === qid) return PACK.questions[i];
    return null;
  }

  function renderModal() {
    var root = ensureRoot();
    root.innerHTML = modalHtml();
    root.hidden = false;
    bind();
    var closeBtn = q('#p2ex-close', root);
    if (closeBtn && closeBtn.focus) { try { closeBtn.focus(); } catch (e) {} }
  }

  function openModal(nextMode) {
    mode = nextMode || 'exam';
    reviewFeedback = '';
    reviewDraft = {};
    opened = true;
    if (!state.submitted) {
      ensureTimerStarted();
      if (!timerHandle) startTimerLoop();
    }
    renderModal();
  }

  function closeModal() {
    var root = ensureRoot();
    root.hidden = true;
    root.innerHTML = '';
    opened = false;
  }

  function finishSubmit(auto) {
    state.submitted = true;
    if (!state.timer) state.timer = { startedAt: null, autoSubmitted: false };
    state.timer.autoSubmitted = !!auto;
    var r = getResult();
    var ids = r.reviewIds.slice();
    if (ids.length) {
      state.review = { status: 'due', attempts: 0, passedAt: null, nextDue: null, wrongIds: ids };
    } else {
      state.review = { status: 'passed', attempts: 0, passedAt: todayStr(), nextDue: PACK.reviewNextDueAfterPass || '2027-01-02', wrongIds: [] };
    }
    state = STORE.save(state);
    mode = 'exam';
    stopTimerLoop();
    updateCards();
    if (opened) renderModal();
  }
  function submitExam() {
    var root = ensureRoot();
    var scope = q('#p2ex-body', root);
    if (scope && qa('.p2ex-q', scope).length) state.answers = collectAnswers(scope);
    finishSubmit(false);
  }

  function submitReview() {
    var root = ensureRoot();
    var scope = q('#p2ex-body', root);
    var draft = collectAnswers(scope);
    reviewDraft = draft;
    var ids = (state.review && state.review.wrongIds) || [];
    var byId = {};
    PACK.questions.forEach(function (item) { byId[item.id] = item; });
    var remaining = [];
    ids.forEach(function (id) {
      var item = byId[id];
      if (!item) return;
      var res = gradeOne(item, draft[id]);
      if (!res.auto || !res.correct) remaining.push(id);
    });
    var attempts = ((state.review && state.review.attempts) || 0) + 1;
    if (!remaining.length) {
      state.review = { status: 'passed', attempts: attempts, passedAt: todayStr(), nextDue: PACK.reviewNextDueAfterPass || '2027-01-02', wrongIds: [] };
      state = STORE.save(state);
      reviewFeedback = '';
      mode = 'exam';
      updateCards();
      renderModal();
      return;
    }
    var firstId = remaining[0];
    state.review = { status: 'failed', attempts: attempts, passedAt: null, nextDue: null, wrongIds: remaining };
    state = STORE.save(state);
    reviewFeedback = '本轮回炉未通过：还有 ' + remaining.length + ' 题未全对（首题 ' + firstId + '）。已保留你本轮的作答，订正后再交卷。';
    updateCards();
    renderModal();
  }

  ensureRoot();
  updateCards();
  if (!state.submitted && state.timer && state.timer.startedAt) {
    startTimerLoop();
    tickTimer();
  }
  qa('[data-exam-open]').forEach(function (el) {
    el.addEventListener('click', function () { openModal('exam'); });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && opened) closeModal();
  });

  window.__p209ExamPatch = {
    version: 'v2split-patch-v1.3',
    open: function () { openModal('exam'); },
    close: closeModal,
    state: function () { return JSON.parse(JSON.stringify(state)); },
    result: function () { return getResult(); },
    timer: function () { return { remainingSeconds: remainingSeconds(), startedAt: state.timer ? state.timer.startedAt : null, autoSubmitted: !!(state.timer && state.timer.autoSubmitted) }; },
    pack: function () {
      return { questionCount: PACK.questionCount, objectiveCount: PACK.objectiveCount, subjectiveCount: PACK.subjectiveCount, objectiveScore: PACK.objectiveScore, subjectiveScore: PACK.subjectiveScore, totalScore: PACK.totalScore, source: PACK.source, questionsSha256: PACK.questionsSha256, sourceHashes: PACK.sourceHashes, formulaCount: FORMULA_COUNT, formulaMissing: 0, methodCardCount: PACK.methodCardCount || 0, methodSha256: PACK.methodSha256 || '' };
    },
    reset: function () { state = STORE.clear(); reviewDraft = {}; reviewFeedback = ''; updateCards(); if (opened) renderModal(); }
  };
})();
`;
}
