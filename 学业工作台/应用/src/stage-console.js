/* stage-console.js — 阶段作战台英雄位（WP-2）
   读阶段包 + 期末总数据（定位）+ 调度结果（今日执行）；纯模型 buildModel 可夹具测试，
   renderHero 只输出 HTML；状态切换由 actions.js 的 stage-view 写 prefs.stageView。 */
(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var VIEWS = [
    { id: 'overview', label: '六科总览' },
    { id: 'sections', label: '四科逐节' },
    { id: 'yuwen', label: '语文题型' },
    { id: 'yingyu', label: '英语题型' },
    { id: 'today', label: '今日执行' }
  ];
  var ENERGY_LABEL = { low: '低精力', mid: '中精力', high: '高精力' };
  var SECTION_CODES = ['SX', 'WL', 'HX', 'SW'];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function normView(v) {
    for (var i = 0; i < VIEWS.length; i++) if (VIEWS[i].id === v) return v;
    return 'overview';
  }

  function packOf() {
    return root.WB_STAGE_PACK || (WB.StagePack && typeof WB.StagePack.pack === 'function' ? WB.StagePack.pack() : null);
  }

  function finalExamOf() {
    return root.WB_FINAL_EXAM || null;
  }

  function localToday() {
    var d = new Date();
    var x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return x.toISOString().slice(0, 10);
  }

  function detailOf(fe, code) {
    var list = fe && Array.isArray(fe.subjects) ? fe.subjects : [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].code === code) return list[i];
    return null;
  }

  function rowsOf(fe) {
    var rows = fe && fe.progress && Array.isArray(fe.progress.rows) ? fe.progress.rows : [];
    return rows.slice();
  }

  function liveMeasure() {
    var summary = {};
    var due = [];
    var errors = [];
    try { if (WB.LS && WB.LS.query) summary = WB.LS.query.summary({}) || {}; } catch (e) {}
    try { if (WB.LS && WB.LS.query) due = WB.LS.query.dueQueue({}) || []; } catch (e) {}
    try { if (WB.LS && WB.LS.query) errors = WB.LS.query.errorQueue({}) || []; } catch (e) {}
    return { summary: summary, due: due, errors: errors };
  }

  function branchModel(pack) {
    var b = pack && pack.branches ? pack.branches : {};
    var base = b.baseline || {};
    var sec = b.sections || {};
    var subjMeta = Array.isArray(sec.subjects) ? sec.subjects : [];
    var total = Number(base.total) || 0;
    var learned = Number(base.learned) || 0;
    var yw = b.yuwen || {};
    var yy = b.yingyu || {};
    return {
      baseline: {
        asOf: base.asOf || '',
        total: total,
        learned: learned,
        pct: total ? Math.round(learned / total * 100) : 0,
        note: base.note || ''
      },
      branches: [
        {
          key: 'sections',
          letter: 'A',
          label: sec.label || '四科逐节',
          total: Number(sec.total) || 0,
          detail: subjMeta.map(function (s) { return (s.name || s.code) + ' ' + (Number(s.total) || 0); }).join(' · '),
          note: '教材小节，逐节打勾，不按章合并'
        },
        {
          key: 'yuwen',
          letter: 'B',
          label: yw.label || '语文题型',
          total: Number(yw.total) || 0,
          detail: yw.detail || '',
          note: yw.note || '不按节打勾'
        },
        {
          key: 'yingyu',
          letter: 'C',
          label: yy.label || '英语题型',
          total: Number(yy.total) || 0,
          detail: yy.detail || '',
          note: yy.note || '应用文 18 组 + 读后续写'
        }
      ]
    };
  }

  function buildModel(opts) {
    opts = opts || {};
    var pack = opts.pack || packOf();
    var fe = opts.finalExam || finalExamOf();
    var plan = opts.plan || null;
    if (!plan && WB.StagePack && typeof WB.StagePack.plan === 'function' && pack) {
      plan = WB.StagePack.plan(pack, {
        events: opts.events || [],
        minutes: opts.minutes,
        energy: opts.energy,
        today: opts.today || ''
      });
    }
    var prefs = opts.prefs || {};
    var summary = opts.summary || {};
    var due = Array.isArray(opts.due) ? opts.due : [];
    var errors = Array.isArray(opts.errors) ? opts.errors : [];
    var bm = branchModel(pack);
    var exam = (pack && pack.window) || {};
    var examDays = plan ? plan.examDays : (WB.StagePack && exam.examDate && opts.today ? WB.StagePack.daysUntil(exam.examDate, opts.today) : null);
    var range = Array.isArray(exam.expectedRange) ? exam.expectedRange : [];
    var rangeText = range.length === 2 ? (String(range[0]).slice(5) + '—' + String(range[1]).slice(5)) : '';
    var examName = (WB.StagePack && typeof WB.StagePack.examLabelOf === 'function') ? WB.StagePack.examLabelOf(exam.examDate) : (exam.examDate || '');
    var examShort = examName.replace(/（[^）]*）/g, '');
    var examStatus = exam.examDateStatus === 'confirmed' ? 'confirmed' : 'estimate';
    var datePrefix = examStatus === 'confirmed' ? '离考试还有' : '离估算考试还有';
    var headline = '';
    if (examDays == null) headline = examShort ? '考试日 ' + examShort : '阶段作战台';
    else if (examDays > 0) headline = datePrefix + ' <b>' + examDays + '</b> 天';
    else if (examDays === 0) headline = '今天就是' + (examStatus === 'confirmed' ? '考试日' : '估算考试日');
    else headline = (examStatus === 'confirmed' ? '考试日已过 ' : '估算考试日已过 ') + Math.abs(examDays) + ' 天';
    var items = plan && Array.isArray(plan.items) ? plan.items : [];
    var judgement = plan && plan.judgement ? plan.judgement : { state: '未学', detail: '阶段包未加载', reasonCode: 'EVIDENCE_MISSING' };
    var meta = '估算 ' + examShort + (rangeText ? ' · 窗口 ' + rangeText : '');
    return {
      schema: 'workbench/stage-console/v1',
      packId: pack && pack.id || '',
      packVersion: pack && pack.version || '',
      packName: pack && pack.name || '阶段作战台',
      examNote: exam.note || exam.examDateNote || '',
      examStatus: examStatus,
      examDate: exam.examDate || '',
      examShort: examShort,
      examMeta: meta,
      examDays: examDays,
      headline: headline,
      baseline: bm.baseline,
      branches: bm.branches,
      finalExam: fe,
      progressAsOf: fe && fe.progress && fe.progress.asOf || '',
      activeView: normView(prefs.stageView),
      capacityMin: plan ? plan.capacityMin : 25,
      energy: plan ? plan.energy : 'mid',
      energyLabel: ENERGY_LABEL[plan ? plan.energy : 'mid'] || '中精力',
      itemCount: items.length,
      items: items,
      deferred: plan && Array.isArray(plan.deferred) ? plan.deferred : [],
      judgement: judgement,
      passLine: plan && plan.passLine ? plan.passLine : { text: '' },
      slice: pack && pack.slice || null,
      todayPlan: plan,
      summary: summary,
      dueCount: due.length,
      errorCount: errors.length,
      eventCount: Number(summary.eventCount) || 0,
      blocksClosedWeek: Number(summary.blocksClosedWeek) || 0
    };
  }

  function stageHeadline(m) {
    return m.headline;
  }

  function renderBranches(m) {
    return m.branches.map(function (b) {
      return '<div class="pg-console-branch" data-branch="' + esc(b.key) + '">' +
        '<div class="pg-console-branchhead"><span class="pg-console-branch-name">分支 ' + esc(b.letter) + ' · ' + esc(b.label) + '</span><b>' + esc(b.total) + '<small> 项</small></b></div>' +
        '<small class="pg-console-branch-detail">' + esc(b.detail) + '</small>' +
        '<small class="pg-console-branch-note">' + esc(b.note) + '</small>' +
        '</div>';
    }).join('');
  }

  function renderLedger(m) {
    var itemMeta = m.items.length ? m.items.map(function (it) { return it.shortTitle || it.title; }).join(' · ') : '今日未排任务';
    return '' +
      '<div class="overview-stat" data-stage-ledger="capacity"><span>今日容量</span><b>' + esc(m.capacityMin) + '<small> 分</small></b><small>阶段包预算 · 5 档可切</small></div>' +
      '<div class="overview-stat" data-stage-ledger="today"><span>今日执行</span><b>' + esc(m.itemCount) + '<small> 件</small></b><small>' + esc(itemMeta) + '</small></div>' +
      '<div class="overview-stat" data-stage-ledger="due"><span>到期复习</span><b>' + (m.dueCount ? esc(m.dueCount) + '<small> 张</small>' : '无') + '</b><small>' + (m.dueCount ? '先清到期再开新' : '今天没有到期卡') + '</small></div>' +
      '<div class="overview-stat" data-stage-ledger="errors"><span>错题回炉</span><b>' + (m.errorCount ? esc(m.errorCount) + '<small> 题</small>' : '无') + '</b><small>' + (m.errorCount ? '待再对一遍' : '暂无待回炉错题') + '</small></div>';
  }

  function renderChips(m) {
    var caps = (root.WB_STAGE_PACK && root.WB_STAGE_PACK.budget && Array.isArray(root.WB_STAGE_PACK.budget.levels)) ? root.WB_STAGE_PACK.budget.levels : [5, 15, 25, 45, 90];
    var capBtns = caps.map(function (v) {
      return '<button type="button" class="chip pg-console-chip' + (Number(v) === Number(m.capacityMin) ? ' on' : '') + '" data-action="ls-minutes" data-value="' + esc(v) + '">' + esc(v) + ' 分</button>';
    }).join('');
    var energyBtns = [['low', '低'], ['mid', '中'], ['high', '高']].map(function (x) {
      return '<button type="button" class="chip pg-console-chip' + (m.energy === x[0] ? ' on' : '') + '" data-action="ls-energy" data-value="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    return '<div class="pg-console-chips" role="group" aria-label="今日容量与精力">' +
      '<span class="pg-console-chips-label">容量</span>' + capBtns +
      '<span class="pg-console-chips-label">精力</span>' + energyBtns +
      '</div>';
  }

  function tagList(list) {
    return (Array.isArray(list) ? list : []).map(function (x) {
      return '<span class="pg-console-tag">' + esc(x) + '</span>';
    }).join('');
  }

  function renderOverviewPane(m) {
    var rows = rowsOf(m.finalExam);
    if (!rows.length) return '<div class="pg-console-empty">六科进度数据未加载，先保留阶段包骨架。</div>';
    return '<div class="pg-console-panelhead"><b>六科总览 · 每科现在停在哪</b><span class="pg-console-note">期末总数据 ' + esc(m.progressAsOf) + '</span></div>' +
      '<div class="pg-console-list">' + rows.map(function (r) {
        return '<div class="pg-console-row" data-stage-subject="' + esc(r.code) + '">' +
          '<div class="pg-console-rowhead"><b>' + esc(r.name) + '</b><button type="button" class="btn ghost small" data-action="open-subject" data-subject="' + esc(r.code) + '">看全科</button></div>' +
          '<p class="pg-console-now">' + esc(r.at) + '</p>' +
          '<p class="pg-console-next"><span>接下来</span>' + esc(r.next) + '</p>' +
          '<small class="pg-console-principle">' + esc(r.principle) + '</small>' +
          '</div>';
      }).join('') + '</div>';
  }

  function renderSectionsPane(m) {
    var fe = m.finalExam;
    if (!fe) return '<div class="pg-console-empty">期末总数据未加载。</div>';
    var rows = rowsOf(fe);
    var out = '<div class="pg-console-panelhead"><b>四科逐节 · 按教材小节推进</b><span class="pg-console-note">核心 + 安全值分开标；不按章合并</span></div><div class="pg-console-list">';
    SECTION_CODES.forEach(function (code) {
      var r = null;
      rows.forEach(function (x) { if (x.code === code) r = x; });
      var d = detailOf(fe, code);
      if (!r || !d) return;
      var remain = Array.isArray(d.remain) ? d.remain : [];
      var isSlice = m.slice && m.slice.subjectCode === code;
      out += '<div class="pg-console-row" data-stage-subject="' + esc(code) + '">' +
        '<div class="pg-console-rowhead"><b>' + esc(r.name) + ' <small>待学 ' + remain.length + ' 节</small></b>' +
        (isSlice
          ? '<button type="button" class="btn small" data-action="ls-start-sec" data-sec="' + esc(m.slice.unitId) + '" data-mode="lesson" data-stage-item="' + esc(m.slice.unitId + '-read') + '">开始 ' + esc(m.slice.title) + '</button>'
          : '<button type="button" class="btn ghost small" data-action="open-subject" data-subject="' + esc(code) + '">看全科</button>') +
        '</div>' +
        '<p class="pg-console-now">' + esc(r.at) + '</p>' +
        '<p class="pg-console-next"><span>剩余</span>' + esc(remain.join(' → ')) + '</p>' +
        '<small class="pg-console-principle">' + esc(d.safety || '') + '</small>' +
        '</div>';
    });
    return out + '</div>';
  }

  function renderYuwenPane(m) {
    var fe = m.finalExam;
    var d = detailOf(fe, 'YW');
    var r = rowsOf(fe).filter(function (x) { return x.code === 'YW'; })[0];
    if (!d) return '<div class="pg-console-empty">语文进度数据未加载。</div>';
    return '<div class="pg-console-panelhead"><b>语文题型 · 不按节打勾</b><span class="pg-console-note">7 类题型 + 16 篇必背 · 每类过关看模板 3 点</span></div>' +
      '<div class="pg-console-taglist">' + tagList(d.remain) + tagList(['16 篇必背']).replace('pg-console-tag', 'pg-console-tag teal') + '</div>' +
      (r ? '<p class="pg-console-next"><span>接下来</span>' + esc(r.next) + '</p><small class="pg-console-principle">' + esc(r.principle) + '</small>' : '') +
      '<div class="pg-console-rowacts"><button type="button" class="btn ghost small" data-action="open-subject" data-subject="YW">打开语文必背与题型</button></div>';
  }

  function renderYingyuPane(m) {
    var fe = m.finalExam;
    var d = detailOf(fe, 'YY');
    var r = rowsOf(fe).filter(function (x) { return x.code === 'YY'; })[0];
    if (!d) return '<div class="pg-console-empty">英语进度数据未加载。</div>';
    return '<div class="pg-console-panelhead"><b>英语题型 · 不按节打勾</b><span class="pg-console-note">7 类题型 + 198 词 · 应用文 18 组 + 读后续写</span></div>' +
      '<div class="pg-console-taglist">' + tagList(d.remain) + tagList(['198 词']).replace('pg-console-tag', 'pg-console-tag teal') + '</div>' +
      (r ? '<p class="pg-console-next"><span>接下来</span>' + esc(r.next) + '</p><small class="pg-console-principle">' + esc(r.principle) + '</small>' : '') +
      '<div class="pg-console-rowacts"><button type="button" class="btn ghost small" data-action="open-subject" data-subject="YY">打开英语题型与词汇</button></div>';
  }

  function renderTodayPane(m) {
    if (!m.todayPlan) return '<div class="pg-console-empty">阶段包调度未加载。</div>';
    var p = m.todayPlan;
    var j = m.judgement || {};
    var pillCls = (j.state === '已过关' || j.state === '会') ? 'teal' : ((j.state === '需回炉' || j.state === '要回炉') ? 'amber' : 'blue');
    var itemsHtml = m.items.length ? m.items.map(function (it) {
      return '<div class="pg-console-item" data-stage-item-row="' + esc(it.taskId) + '">' +
        '<div><span class="kicker">' + esc(it.reasonCode) + ' · ' + esc(it.reasonLabel) + '</span><b>' + esc(it.title) + '</b><small>' + esc(it.minutes) + ' 分钟</small></div>' +
        '<button type="button" class="btn small" data-action="ls-start-sec" data-sec="' + esc(it.unitId) + '" data-mode="lesson" data-stage-item="' + esc(it.taskId) + '">开始 →</button>' +
        '</div>';
    }).join('') : '<div class="pg-console-empty">今天没有排进来的任务，切到 5 分钟或刷新容量。</div>';
    var deferHtml = m.deferred.length ? '<p class="pg-console-deferred">容量顺延：' + m.deferred.map(function (d) { return esc(d.title) + '（' + esc(d.minutes) + ' 分钟）'; }).join(' · ') + '</p>' : '';
    return '<div class="pg-console-panelhead"><b>今日执行 · 调度引擎 v1</b><span class="pg-console-note">' + esc(m.capacityMin) + ' 分钟 · ' + esc(m.energyLabel) + '</span></div>' +
      '<div class="pg-console-today" data-stage-judge="' + esc(j.state) + '" data-stage-reason="' + esc(j.reasonCode) + '" data-stage-engine="' + esc(p.engineSchema || 'workbench/schedule-engine/v1') + '">' +
      '<div class="pg-console-todaymeta"><span class="pill ' + pillCls + '">判定 · ' + esc(j.state) + '</span><span>' + esc(j.detail) + '</span></div>' +
      '<p class="pg-console-passline">过关线：' + esc(m.passLine.text || '阶段包未写过关线') + '</p>' +
      '<div class="pg-console-items">' + itemsHtml + '</div>' + deferHtml +
      '<div class="pg-console-rowacts">' +
      (m.dueCount ? '<button type="button" class="btn ghost small" data-action="start-review">先清到期 ' + esc(m.dueCount) + ' 张</button>' : '') +
      (m.errorCount ? '<button type="button" class="btn ghost small" data-action="ls-quick" data-kind="error">错题回炉 ' + esc(m.errorCount) + ' 题</button>' : '') +
      '</div></div>';
  }

  function renderPanel(m) {
    switch (m.activeView) {
      case 'sections': return renderSectionsPane(m);
      case 'yuwen': return renderYuwenPane(m);
      case 'yingyu': return renderYingyuPane(m);
      case 'today': return renderTodayPane(m);
      default: return renderOverviewPane(m);
    }
  }

  function renderTabs(m) {
    return '<div class="pg-console-tabs" role="tablist" aria-label="阶段作战台五个视角">' + VIEWS.map(function (v) {
      var on = v.id === m.activeView;
      return '<button type="button" role="tab" aria-selected="' + on + '" class="pg-console-tab' + (on ? ' on' : '') + '" data-action="stage-view" data-stage-view="' + v.id + '">' + esc(v.label) + '</button>';
    }).join('') + '</div>';
  }

  function renderHero(m) {
    if (!m) return '';
    var base = m.baseline;
    var barW = Math.max(0, Math.min(100, Number(base.pct) || 0));
    var subline = '三条学习分支分开记，不混成一张表：' + m.branches.map(function (b) { return b.label + ' ' + b.total; }).join(' · ');
    var evidenceLine = '本周收口 ' + (Number(m.blocksClosedWeek) || 0) + ' 块 · 证据 ' + (Number(m.eventCount) || 0) + ' 条（本机另计，不并入基线）';
    return '<section class="overview-hero pg-console" data-pg-console data-stage-view="' + esc(m.activeView) + '" data-pack-version="' + esc(m.packVersion) + '" aria-label="阶段作战台">' +
      '<div class="overview-copy pg-console-copy">' +
        '<div class="pg-console-topline"><span class="kicker">一体 · 学情 · 阶段作战台</span>' +
          '<span class="pg-console-pill">' + esc(m.packName) + '</span>' +
          '<span class="pg-console-pill violet">' + esc(m.examNote) + '</span>' +
          '<span class="pg-console-meta">' + esc(m.examMeta) + '</span></div>' +
        '<h1 class="pg-console-title">' + stageHeadline(m) + '</h1>' +
        '<p class="pg-console-sub">' + esc(subline) + '</p>' +
        '<div class="pg-console-total">' +
          '<div class="pg-console-bar" aria-hidden="true"><i style="width:' + barW + '%"></i></div>' +
          '<div class="pg-console-totalnote"><span>总进度基线 ' + esc(base.learned) + ' / ' + esc(base.total) + '（' + esc(base.pct) + '%） · ' + esc(base.asOf) + ' 口径</span><span>' + esc(evidenceLine) + ' · 三支各自过关不混算</span></div>' +
        '</div>' +
        '<div class="pg-console-branches">' + renderBranches(m) + '</div>' +
        renderChips(m) +
        renderTabs(m) +
        '<div class="pg-console-panel" role="tabpanel" data-stage-panel="' + esc(m.activeView) + '">' + renderPanel(m) + '</div>' +
      '</div>' +
      '<div class="overview-stats pg-console-stats" aria-label="四个小账本">' + renderLedger(m) + '</div>' +
      '</section>';
  }

  function liveModel(prefsOverride) {
    if (!WB.StagePack || typeof WB.StagePack.todayPlan !== 'function') return null;
    var pack = packOf();
    if (!pack) return null;
    var prefs = prefsOverride;
    if (!prefs) {
      try { prefs = WB.LS && WB.LS.store ? WB.LS.store().readPrefs() : {}; } catch (e) { prefs = {}; }
    }
    var plan = null;
    try { plan = WB.StagePack.todayPlan({ today: localToday() }); } catch (e) { plan = null; }
    if (!plan) return null;
    var q = liveMeasure();
    return buildModel({ pack: pack, finalExam: finalExamOf(), plan: plan, prefs: prefs, summary: q.summary, due: q.due, errors: q.errors });
  }

  function render() {
    try {
      var m = liveModel();
      return m ? renderHero(m) : '';
    } catch (e) { return ''; }
  }

  WB.StageConsole = {
    schema: 'workbench/stage-console/v1',
    VIEWS: VIEWS,
    buildModel: buildModel,
    renderHero: renderHero,
    liveModel: liveModel,
    render: render
  };
})(typeof window !== 'undefined' ? window : globalThis);