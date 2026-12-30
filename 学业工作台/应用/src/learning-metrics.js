(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var KEY = 'sz-learn-metrics-v1';
  var MAX = 500;
  var WIN = { orient: 5000, clicks: 2, decisions: 3, prep: 2 };

  function resetState() { return { schema: 'workbench/learning-metrics/v1', samples: [] }; }
  function readStore() {
    try {
      var raw = root.localStorage ? root.localStorage.getItem(KEY) : null;
      if (!raw) return resetState();
      var v = JSON.parse(raw);
      if (!v || !Array.isArray(v.samples)) return resetState();
      return { schema: 'workbench/learning-metrics/v1', samples: v.samples.slice(-MAX) };
    } catch (e) { return resetState(); }
  }
  function writeStore(s) {
    try {
      if (root.localStorage) root.localStorage.setItem(KEY, JSON.stringify({ schema: 'workbench/learning-metrics/v1', samples: (s.samples || []).slice(-MAX) }));
    } catch (e) {}
  }
  function storeApi() { try { return WB.LS && WB.LS.store ? WB.LS.store() : null; } catch (e) { return null; } }
  function enabled() {
    try {
      var st = storeApi();
      if (!st || !st.readPrefs) return true;
      return st.readPrefs().metricsOn !== false;
    } catch (e) { return true; }
  }
  function nowMs() { try { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function isoNow() { return new Date().toISOString(); }
  function localDate(v) {
    var d = v instanceof Date ? v : new Date(v);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function attRules() { return WB.LearningStore && WB.LearningStore.attempt; }
  function attQid(ev) {
    var R = attRules();
    if (R) return R.qid(ev);
    var refs = (ev && ev.refs) || {};
    return typeof refs.questionId === 'string' ? refs.questionId : '';
  }
  function attSelf(ev) {
    var R = attRules();
    if (R) return R.isSelf(ev);
    return !!(ev && ev.kind === 'quiz_attempt' && ev.value && ev.value.self === true);
  }
  function attVerdict(ev) {
    var R = attRules();
    if (R) return R.verdict(ev);
    if (!ev || ev.kind !== 'quiz_attempt' || !attQid(ev) || attSelf(ev)) return '';
    var v = ev.value || {};
    if (v.correct === true || v.result === 'correct') return 'correct';
    if (v.correct === false || v.result === 'wrong') return 'wrong';
    return '';
  }
  function record(kind, data) {
    if (!enabled()) return null;
    var s = readStore();
    var sample = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: isoNow(), kind: String(kind || ''), data: data || {} };
    s.samples.push(sample);
    writeStore(s);
    return sample;
  }
  function median(arr) {
    if (!arr.length) return null;
    var a = arr.slice().sort(function (x, y) { return x - y; });
    var m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : Math.round((a[m - 1] + a[m]) / 2);
  }
  function pct(n, d) { return d > 0 ? Math.round((n / d) * 100) + '%' : '暂无'; }
  function latestOf(samples, kind) {
    for (var i = samples.length - 1; i >= 0; i -= 1) if (samples[i].kind === kind) return samples[i];
    return null;
  }
  function valuesOf(samples, kind, key) {
    var out = [];
    samples.forEach(function (s) { if (s.kind === kind && s.data && typeof s.data[key] === 'number') out.push(s.data[key]); });
    return out;
  }
  function localLedger(events, blocks, today) {
    var evToday = events.filter(function (e) { return e && localDate(e.ts) === today; });
    var seen = {};
    events.forEach(function (e) {
      if (!e || e.kind !== 'quiz_attempt' || !attQid(e) || attSelf(e) || attVerdict(e) !== 'correct') return;
      if (localDate(e.ts) === today) seen[attQid(e)] = 1;
    });
    var blkToday = blocks.filter(function (b) { return b && localDate(b.finishedAt || b.createdAt) === today; });
    var blkClosedToday = blocks.filter(function (b) { return b && b.finishedAt && localDate(b.finishedAt) === today; });
    return {
      day: today,
      activityCount: evToday.length,
      objectiveCorrectQuestions: Object.keys(seen).length,
      eventsToday: evToday.length, blocksToday: blkToday.length, blocksClosedToday: blkClosedToday.length,
      eventsCount: events.length, blocksCount: blocks.length
    };
  }
  function derive(samples, opts) {
    var st = storeApi();
    var events = (opts && opts.events) || (st && st.readEvents ? st.readEvents() : []);
    var blocks = (opts && opts.blocks) || (st && st.readBlocks ? st.readBlocks() : []);
    var today = localDate(new Date());
    var ledger = null;
    try { if (WB.LearningSelectors && WB.LearningSelectors.todayProgress) ledger = WB.LearningSelectors.todayProgress({ events: events, blocks: blocks, now: new Date() }); } catch (e) { ledger = null; }
    if (!ledger) ledger = localLedger(events, blocks, today);
    var rows = [];
    var orientVals = valuesOf(samples, 'orient', 'ms').slice(-20);
    var orientMed = median(orientVals);
    rows.push({
      id: 'orient', name: '定向时间', target: '≤ 5 秒',
      value: orientMed == null ? '暂无样本' : (orientMed / 1000).toFixed(1) + ' 秒（中位，n=' + orientVals.length + '）',
      state: orientMed == null ? 'none' : (orientMed <= WIN.orient ? 'ok' : 'warn'),
      detail: '打开总览到第一次点主/次行动'
    });
    var sc = latestOf(samples, 'start_clicks');
    rows.push({
      id: 'clicks', name: '启动点击数', target: '1 次（最多 2 次）',
      value: !sc ? '暂无样本' : (sc.data.clicks + ' 次'),
      state: !sc ? 'none' : (sc.data.clicks <= WIN.clicks ? (sc.data.clicks <= 1 ? 'ok' : 'warn') : 'warn'),
      detail: '总览进入课次/复习所需的点击数'
    });
    var de = latestOf(samples, 'decisions');
    rows.push({
      id: 'decisions', name: '首屏决策数', target: '≤ 3 个',
      value: !de ? '暂无样本' : (de.data.n + ' 个主/次行动按钮'),
      state: !de ? 'none' : (de.data.n <= WIN.decisions ? 'ok' : 'warn'),
      detail: '总览首屏可执行的主/次行动（不含换一个）'
    });
    var finished = blocks.filter(function (b) { return b && (b.status === 'done' || b.status === 'partial') && b.finishedAt; });
    rows.push({
      id: 'session', name: '会话完成率', target: '观察项（不排名）',
      value: blocks.length ? pct(finished.length, blocks.length) + '（' + finished.length + '/' + blocks.length + ' 块）' : '暂无样本',
      state: blocks.length ? (finished.length === blocks.length ? 'ok' : 'warn') : 'none',
      detail: '结束为 done/partial 的块 ÷ 已启动块'
    });
    var recalledToday = {};
    events.forEach(function (ev) {
      if (!ev || ev.kind !== 'card_recall') return;
      if (localDate(ev.ts) !== today) return;
      var cid = ev.refs && ev.refs.cardId;
      if (cid) recalledToday[cid] = true;
    });
    var dueNow = 0;
    try { if (WB.LS && WB.LS.query && WB.LS.query.dueQueue) dueNow = WB.LS.query.dueQueue({}).length; } catch (e) { dueNow = 0; }
    var recalledN = Object.keys(recalledToday).length;
    var dueTotal = recalledN + dueNow;
    rows.push({
      id: 'due', name: '到期闭环', target: '今日到期今日清',
      value: dueTotal ? recalledN + ' / ' + dueTotal + '（' + pct(recalledN, dueTotal) + '）' : '暂无样本',
      state: dueTotal ? (dueNow === 0 ? 'ok' : 'warn') : 'none',
      detail: '今日已回忆的卡 ÷（今日已回忆 + 当前仍到期）'
    });
    var attempts = events.filter(function (ev) { return ev && ev.kind === 'quiz_attempt' && attQid(ev) && !attSelf(ev); })
      .map(function (ev) { var v = attVerdict(ev); return { qid: attQid(ev), t: new Date(ev.ts).getTime(), ok: v === 'correct', wrong: v === 'wrong' }; })
      .filter(function (a) { return !isNaN(a.t); })
      .sort(function (a, b) { return a.t - b.t; });
    var byQ = {};
    attempts.forEach(function (a) { (byQ[a.qid] = byQ[a.qid] || []).push(a); });
    var wrongQ = Object.keys(byQ).filter(function (q) { return byQ[q].some(function (a) { return a.wrong; }); });
    var retried48 = 0;
    wrongQ.forEach(function (q) {
      var list = byQ[q];
      var wi = list.findIndex(function (a) { return a.wrong; });
      if (wi < 0) return;
      var firstWrong = list[wi];
      var hit = list.some(function (a) { return a.ok && a.t > firstWrong.t && a.t - firstWrong.t <= 48 * 3600 * 1000; });
      if (hit) retried48 += 1;
    });
    rows.push({
      id: 'retry48', name: '错题回炉', target: '48 小时内再试',
      value: wrongQ.length ? retried48 + ' / ' + wrongQ.length + '（' + pct(retried48, wrongQ.length) + '）' : '暂无样本',
      state: wrongQ.length ? (retried48 === wrongQ.length ? 'ok' : 'warn') : 'none',
      detail: '客观答错后 48 小时内再次客观答对的比例（自评不计）'
    });
    var po = latestOf(samples, 'prep_open');
    rows.push({
      id: 'prep', name: '提取时延（备课包）', target: '≤ 2 次点击',
      value: !po ? '暂无样本' : (po.data.clicks + ' 次点击' + (po.data.from ? '（入口：' + po.data.from + '）' : '')),
      state: !po ? 'none' : (po.data.clicks <= WIN.prep ? 'ok' : 'warn'),
      detail: '课次页/学情/备考模式 1 击；命令面板 2 步'
    });
    var rs = latestOf(samples, 'restore');
    rows.push({
      id: 'restore', name: '恢复成功', target: '刷新/重开可继续上次块',
      value: !rs ? '暂无样本' : (rs.data.ok ? '成功' : '失败') + (rs.data.hasSession ? '（存在上次会话）' : ''),
      state: !rs ? 'none' : (rs.data.ok ? 'ok' : 'warn'),
      detail: '每次页面加载检查活动块是否可恢复'
    });
    var pf = latestOf(samples, 'perf');
    return {
      generatedAt: isoNow(),
      enabled: enabled(),
      samples: samples.length,
      perf: pf ? pf.data : null,
      ledger: ledger,
      rows: rows,
      counts: { ok: rows.filter(function (r) { return r.state === 'ok'; }).length, warn: rows.filter(function (r) { return r.state === 'warn'; }).length, none: rows.filter(function (r) { return r.state === 'none'; }).length }
    };
  }
  function report(opts) { return derive(readStore().samples, opts || {}); }
  function stateLabel(s) { return s === 'ok' ? '达标' : s === 'warn' ? '待观察' : '暂无'; }
  function markdown(opts) {
    var r = report(opts);
    var lines = [];
    lines.push('# 学习运行指标报告（本机）');
    lines.push('');
    lines.push('> 生成时间：' + r.generatedAt + '；样本 ' + r.samples + ' 条；埋点' + (r.enabled ? '开启' : '已关闭') + '。');
    lines.push('> 只作自我观察：不做排名、不惩罚未完成，样本只存本机、不上传。');
    lines.push('> 学习账本（今日）：学习活动 ' + r.ledger.activityCount + ' 次 · 客观答对 ' + r.ledger.objectiveCorrectQuestions + ' 题（分栏，不合并为掌握率）；sz-learn-events-v1 ' + r.ledger.eventsCount + ' 条 · sz-learn-blocks-v1 ' + r.ledger.blocksCount + ' 块。');
    lines.push('');
    lines.push('| 指标 | 当前 | 目标 | 状态 | 口径 |');
    lines.push('| --- | --- | --- | --- | --- |');
    r.rows.forEach(function (x) { lines.push('| ' + x.name + ' | ' + x.value + ' | ' + x.target + ' | ' + stateLabel(x.state) + ' | ' + x.detail + ' |'); });
    lines.push('');
    if (r.perf) lines.push('- 最近一次页面耗时（观察）：脚本就绪 ' + (r.perf.ready || 0) + ' ms');
    lines.push('- 关闭埋点：学情 → 指标报告 → 关闭本机指标；关闭后不再采集，既有样本可清空。');
    lines.push('- 指标定义见 `docs/学习运行总架构.md` §9.1；会话完成率/到期闭环/错题回炉由学习事件与块记录派生。');
    return { filename: '学习运行指标报告-' + localDate(new Date()) + '.md', markdown: lines.join('\n') + '\n' };
  }
  function panelHtml() {
    var r = report();
    var rows = r.rows.map(function (x) {
      return '<tr class="mt-' + x.state + '"><td><b>' + x.name + '</b><small>' + x.detail + '</small></td><td>' + x.value + '</td><td>' + x.target + '</td><td><span class="mt-pill mt-pill-' + x.state + '">' + stateLabel(x.state) + '</span></td></tr>';
    }).join('');
    return '<button class="close" data-action="close-drawer">关闭</button>' +
      '<div class="kicker">学情 · 指标报告首版</div><h2>学习运行指标（本机）</h2>' +
      '<p class="footnote">只作自我观察：不做排名、不惩罚未完成；样本只存本机、不上传。当前埋点' + (r.enabled ? '开启' : '已关闭') + '，样本 ' + r.samples + ' 条。' + (r.perf ? ' 本次页面脚本就绪约 ' + (r.perf.ready || 0) + ' ms。' : '') + '</p>' +
      '<p class="footnote" data-metrics-ledger>学习账本（今日）：学习活动 ' + r.ledger.activityCount + ' 次 · 客观答对 ' + r.ledger.objectiveCorrectQuestions + ' 题（分栏，不合并为掌握率）；事件 ' + r.ledger.eventsCount + ' 条 · 块记录 ' + r.ledger.blocksCount + ' 块（sz-learn-events-v1 / sz-learn-blocks-v1）。</p>' +
      '<div class="prep-acts"><button type="button" class="btn small" data-action="metrics-copy">复制 Markdown</button><button type="button" class="btn ghost small" data-action="metrics-export">导出 .md</button><button type="button" class="btn ghost small" data-action="metrics-toggle">' + (r.enabled ? '关闭本机埋点' : '开启本机埋点') + '</button><button type="button" class="btn ghost small" data-action="metrics-reset">清空样本</button></div>' +
      '<table class="metrics-table"><thead><tr><th>指标</th><th>当前</th><th>目标</th><th>状态</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="footnote">达标 ' + r.counts.ok + ' 项 · 待观察 ' + r.counts.warn + ' 项 · 暂无样本 ' + r.counts.none + ' 项。指标定义见「学习运行总架构」§9.1；会话完成率、到期闭环、错题回炉由本机学习事件与块记录派生。</p>';
  }
  function openPanel() {
    try {
      if (typeof openDrawer === 'function') openDrawer(panelHtml());
      else if (root.WB && WB.openDrawer) WB.openDrawer(panelHtml());
    } catch (e) {}
  }
  function toggle() {
    var st = storeApi();
    if (!st || !st.savePrefs) return;
    var on = enabled();
    st.savePrefs({ metricsOn: !on });
    if (typeof toast === 'function') toast(!on ? '已开启本机指标（只存本机）' : '已关闭本机指标（不再采集，样本保留）');
    openPanel();
  }
  function reset() { writeStore(resetState()); }

  WB.LearningMetrics = {
    KEY: KEY, enabled: enabled, record: record, report: report, markdown: markdown,
    panelHtml: panelHtml, openPanel: openPanel, toggle: toggle, reset: reset, readStore: readStore
  };

  function install() {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    var seenOverview = false;
    var mountAt = 0;
    var clicks = 0;
    var firstAction = false;
    var lastView = '';
    function currentView() {
      try { return (typeof state !== 'undefined' && state && state.view) || ''; } catch (e) { return ''; }
    }
    function overviewEl() { return document.querySelector('[data-lp-start]'); }
    function startOverview() {
      var el = overviewEl();
      if (!el) return;
      var host = el.closest('.lp-primary') || el;
      var acts = el.querySelectorAll('.lp-primary-acts .btn:not([data-action="ls-shuffle"])');
      seenOverview = true; mountAt = nowMs(); clicks = 0; firstAction = false;
      if (acts.length) record('decisions', { n: acts.length });
    }
    function checkView() {
      var view = currentView();
      if (view === 'today') {
        if (!seenOverview && overviewEl()) startOverview();
      } else if (view && view !== 'today') {
        seenOverview = false;
      }
      lastView = view;
    }
    document.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-action],[data-nav]') : null;
      if (!t) return;
      var view = currentView();
      if (view === 'today' && seenOverview) {
        clicks += 1;
        var act = t.getAttribute('data-action') || '';
        var launch = ['ls-start', 'ls-quick', 'ls-review-only', 'ls-low'].indexOf(act) >= 0;
        if (launch && !firstAction) {
          firstAction = true;
          if (mountAt) record('orient', { ms: Math.max(0, Math.round(nowMs() - mountAt)) });
          record('start_clicks', { clicks: Math.max(1, clicks), action: act });
        }
      }
    }, true);
    try {
      var viewEl = document.getElementById('view');
      if (viewEl && typeof MutationObserver !== 'undefined') {
        var obs = new MutationObserver(function () { checkView(); });
        obs.observe(viewEl, { childList: true, subtree: true });
      }
      root.addEventListener('hashchange', function () { setTimeout(checkView, 0); });
    } catch (e) {}
    try {
      var st = storeApi();
      var session = st && st.readSession ? st.readSession() : null;
      if (session) {
        var block = st && st.getActiveBlock ? st.getActiveBlock() : null;
        record('restore', { ok: !!block, hasSession: true });
      }
      record('perf', { ready: Math.round(nowMs()) });
    } catch (e) {}
    try {
      if (currentView() === 'today' && overviewEl()) startOverview();
      else setTimeout(checkView, 60);
    } catch (e) {}
  }
  install();
})(typeof window !== 'undefined' ? window : globalThis);