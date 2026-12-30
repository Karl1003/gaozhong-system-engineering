/* module: progress | V4 学情驾驶舱：只读本机学习状态，聚合课表、任务、复习、必背与速记 */
(function (WB) {
  'use strict';
  const manifest = {
    id: 'progress',
    title: '学情',
    route: '#progress',
    kind: 'view',
    styleSlot: 'K1',
    data: ['progress'],
    version: '4.16.0'
  };
  const SUBJECTS = [['SX', '数学'], ['YW', '语文'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物']];
  const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
  const REPORT_SCHEMA = 'workbench/study-report/v1';
  const KEYS = {
    tasks: 'xy-v2-tasks-v1', plan: 'wb-day-plan-v1',
    notes: 'wb-quick-notes-v1', review: 'xy-v2-card-review-v1', recite: 'wb-recite-v1',
    report: 'sz-assets-study-report-v1', events: 'sz-learn-events-v1', blocks: 'sz-learn-blocks-v1'
  };
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) { return fallback; }
  }
  function normNum(v) { return Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0; }
  function normRate(v) { return v == null ? null : (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : null); }
  function normReport(raw) {
    if (!raw || typeof raw !== 'object' || raw.schema !== REPORT_SCHEMA) return null;
    const samples = raw.samples && typeof raw.samples === 'object' ? raw.samples : {};
    const subjects = {};
    if (raw.subjects && typeof raw.subjects === 'object') {
      Object.keys(raw.subjects).slice(0, 8).forEach(k => {
        const x = raw.subjects[k] || {};
        subjects[k] = { total: normNum(x.total), tests: normNum(x.tests), right: normNum(x.right), wrong: normNum(x.wrong) };
      });
    }
    const weekRecords = Array.isArray(raw.weekRecords) ? raw.weekRecords.slice(-8).map(r => ({
      date: String(r && r.date || ''), subject: String(r && r.subject || 'ALL'), kind: String(r && r.kind || ''),
      text: String(r && r.text || ''), act: String(r && r.act || ''), result: String(r && r.result || '')
    })) : [];
    return {
      schema: REPORT_SCHEMA, week: String(raw.week || ''), from: String(raw.from || ''), to: String(raw.to || ''),
      total: normNum(raw.total), v1: normNum(raw.v1), v2: normNum(raw.v2), weekAdded: normNum(raw.weekAdded),
      closedLoopRate: normRate(raw.closedLoopRate), firstTryAccuracy: normRate(raw.firstTryAccuracy), d7Retention: normRate(raw.d7Retention),
      samples: { due: normNum(samples.due), closed: normNum(samples.closed), firstTests: normNum(samples.firstTests), retention: normNum(samples.retention) },
      subjects, weekRecords, importedAt: String(raw.importedAt || '')
    };
  }
  function fmtRate(v) { return v == null ? 'n/a' : (Math.round(v * 1000) / 10) + '%'; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function weekStart(d) { const x = new Date(d || new Date()); const off = (x.getDay() + 6) % 7; x.setDate(x.getDate() - off); x.setHours(0, 0, 0, 0); return x; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function buildSnapshot() {
    const tasksRaw = read(KEYS.tasks, []);
    const tasks = Array.isArray(tasksRaw) ? tasksRaw : [];
    const allPlan = read(KEYS.plan, []);
    const nowDate = new Date();
    const today = dayKey(nowDate);
    const learnEventsRaw = read(KEYS.events, []);
    const learnBlocksRaw = read(KEYS.blocks, []);
    const learnEvents = Array.isArray(learnEventsRaw) ? learnEventsRaw.filter(e => e && typeof e === 'object' && e.kind) : [];
    const learnBlocks = Array.isArray(learnBlocksRaw) ? learnBlocksRaw.filter(b => b && b.id && b.status) : [];
    const learning = WB.LearningStore && typeof WB.LearningStore.studySummary === 'function' ? WB.LearningStore.studySummary() : null;
    let ledger = null;
    try { if (WB.LearningSelectors && WB.LearningSelectors.todayProgress) ledger = WB.LearningSelectors.todayProgress({ events: learnEvents, blocks: learnBlocks, now: nowDate }); } catch (e) { ledger = null; }
    if (!ledger) ledger = { day: today, activityCount: 0, objectiveCorrectQuestions: 0, eventsToday: 0, blocksToday: 0, eventsCount: learnEvents.length, blocksCount: learnBlocks.length, activityCountTotal: 0, objectiveCorrectQuestionsTotal: 0 };
    ledger = { day: ledger.day || today, activityCount: Number(ledger.activityCount) || 0, objectiveCorrectQuestions: Number(ledger.objectiveCorrectQuestions) || 0, eventsToday: Number(ledger.eventsToday) || 0, blocksToday: Number(ledger.blocksToday) || 0, eventsCount: Number(ledger.eventsCount != null ? ledger.eventsCount : learnEvents.length) || 0, blocksCount: Number(ledger.blocksCount != null ? ledger.blocksCount : learnBlocks.length) || 0, activityCountTotal: Number(ledger.activityCountTotal) || 0, objectiveCorrectQuestionsTotal: Number(ledger.objectiveCorrectQuestionsTotal) || 0 };
    const plan = (Array.isArray(allPlan) ? allPlan : []).filter(x => x && x.day === today);
    const notesRaw = read(KEYS.notes, []);
    const notes = Array.isArray(notesRaw) ? notesRaw : [];
    const review = read(KEYS.review, {}) || {};
    const recite = read(KEYS.recite, {}) || {};
    const report = normReport(read(KEYS.report, null));
    const LS = WB.learningState || null;
    const classes = LS ? LS.listClasses() : (Array.isArray(read('wb-class-log-v1', [])) ? read('wb-class-log-v1', []) : []);
    const dataObj = typeof DATA !== 'undefined' ? DATA : null;
    const cards = dataObj && Array.isArray(dataObj.cards) ? dataObj.cards : [];
    const cardSubject = Object.fromEntries(cards.map(c => [c.id, c.subject]));
    const wsMs = weekStart(new Date()).getTime();
    const weekNoteCount = notes.filter(n => n && Date.parse(n.createdAt || '') >= wsMs).length;
    const wkKey = dayKey(weekStart(new Date()));
    const weekTasks = tasks.filter(t => t && (String(t.day || '') >= wkKey || Date.parse(t.createdAt || '') >= wsMs || Date.parse(t.doneAt || '') >= wsMs));
    const weekPlans = (Array.isArray(allPlan) ? allPlan : []).filter(p => p && String(p.day || '') >= wkKey);
    const weekClasses = classes.filter(c => c && String(c.at || '').slice(0, 10) >= wkKey);
    const pendingNotes = notes.filter(n => n && !n.done).length;
    const dueList = Object.entries(review).filter(([id, r]) => r && r.due && r.due <= today && cardSubject[id]);
    const subjects = SUBJECTS.map(([code, name]) => {
      const myTasks = tasks.filter(t => t && t.subject === code);
      const myPlan = plan.filter(p => p && p.subject === code);
      const myDue = dueList.filter(([id]) => cardSubject[id] === name);
      return {
        code, name,
        taskTotal: myTasks.length, taskDone: myTasks.filter(t => t.done).length,
        planTotal: myPlan.length, planDone: myPlan.filter(p => p.done).length,
        due: myDue.length,
        recite: (code === 'YW' || code === 'YY') ? Object.keys(recite).length : 0,
        pos: LS ? LS.describePos(code) : null
      };
    });
    const dayBars = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const key = dayKey(d);
      const count = notes.filter(n => n && String(n.createdAt || '').slice(0, 10) === key).length;
      dayBars.push({ key, label: (d.getMonth() + 1) + '/' + d.getDate(), count });
    }
    const maxDay = Math.max(1, ...dayBars.map(x => x.count));
    const taskDone = tasks.filter(t => t.done).length;
    const planDone = plan.filter(p => p.done).length;
    const openSubjects = subjects.filter(s => (s.taskTotal - s.taskDone) + (s.planTotal - s.planDone) > 0)
      .sort((a, b) => ((b.taskTotal - b.taskDone) + (b.planTotal - b.planDone)) - ((a.taskTotal - a.taskDone) + (a.planTotal - a.planDone)));
    const weakest = openSubjects[0] || null;
    const nextTask = tasks.find(t => !t.done) || null;
    return {
      today, tasks, plan, notes, review, recite, report, subjects, weakest, nextTask,
      week: { notes: weekNoteCount },
      ledger, learning,
      weekly: {
        tasksDone: weekTasks.filter(t => t.done).length, tasksTotal: weekTasks.length,
        planDone: weekPlans.filter(p => p.done).length, planTotal: weekPlans.length,
        classes: weekClasses.length, notes: weekNoteCount
      },
      classes,
      totals: { taskDone, taskTotal: tasks.length, planDone, planTotal: plan.length, due: dueList.length, pendingNotes, recite: Object.keys(recite).length },
      dayBars, maxDay
    };
  }
  function buildTitle(code, ci, si) {
    const LS = WB.learningState;
    const subj = ((window.WB_MAP || {}).subjects || []).find(x => x.code === code);
    const chap = subj && subj.chapters[ci] ? subj.chapters[ci].title : '';
    const sec = subj && subj.chapters[ci] && subj.chapters[ci].sections[si] ? subj.chapters[ci].sections[si].title : '';
    return [LS ? LS.SUBJECT_NAMES[code] : '', chap, sec].filter(Boolean).join(' · ') || String(code);
  }
  function suggestions(s) {
    const out = [];
    if (s.nextTask) out.push({ tag: '下一件任务', title: s.nextTask.title, desc: (s.nextTask.note || '') || ((s.nextTask.minutes || 15) + ' 分钟 · 点开始直接进入'), action: 'start-task', attrs: 'data-id="' + String(s.nextTask.id).replace(/"/g, '&quot;') + '"', btn: '开始' });
    if (s.totals.due) out.push({ tag: '到期复习', title: '先清 ' + s.totals.due + ' 张到期卡', desc: '按间隔复习队列打开第一张，记得住就升盒，想不起就放回明日', action: 'start-review', attrs: '', btn: '开始复习' });
    if (s.weakest) {
      const w = s.weakest;
      const open = (w.taskTotal - w.taskDone) + (w.planTotal - w.planDone);
      out.push({ tag: '今日推进', title: w.name + ' 还有 ' + open + ' 项没完成', desc: '任务 ' + (w.taskTotal - w.taskDone) + ' 项、课表 ' + (w.planTotal - w.planDone) + ' 节待收口；先完成一件再开新内容', action: 'open-subject', attrs: 'data-subject="' + w.code + '"', btn: '看学科' });
    }
    if (s.totals.pendingNotes) out.push({ tag: '速记待处理', title: '还有 ' + s.totals.pendingNotes + ' 条学习速记待补录', desc: '复制给 AI 或导出 JSON，补进台账与任务，别让当时的卡点过期', local: 'copy', btn: '复制给 AI' });
    return out.slice(0, 4);
  }
  function summary(s) {
    const lines = ['# 学习摘要 · ' + s.today, ''];
    lines.push('- 今日任务：' + s.totals.taskDone + '/' + s.totals.taskTotal + '；今日课表：' + s.totals.planDone + '/' + s.totals.planTotal);
    var lg = s.ledger || {};
    lines.push('- 学习账本：学习活动 ' + (Number(lg.activityCount) || 0) + ' 次 · 客观答对 ' + (Number(lg.objectiveCorrectQuestions) || 0) + ' 题（今日，分栏，不合并为掌握率）；事件 ' + (Number(lg.eventsCount) || 0) + ' 条 · 块记录 ' + (Number(lg.blocksCount) || 0) + ' 块');
    var ln = s.learning || null; if (ln) lines.push('- 学习状态：本周收口 ' + ((ln.blocksWeek) || 0) + ' 块 · 证据 ' + ((ln.eventsCount) || 0) + ' 条 · 本周学习 ' + ((ln.studyMinutesWeek) || 0) + ' 分钟');
    lines.push('- 本周速记：' + s.week.notes + ' 条；本周课堂：' + s.weekly.classes + ' 节；到期复习：' + s.totals.due + ' 张；待补录速记：' + s.totals.pendingNotes + ' 条');
    lines.push('- 必背记录：' + s.totals.recite + ' 条；真实题库 ' + ((typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0) + ' 题（自产题隔离，不进入学情统计）');
    if (s.report) {
      const r = s.report;
      lines.push('- 台账周报（台账复盘，与本机作答分开口径）：' + r.week + '（' + r.from + ' ~ ' + r.to + '）；闭环率 ' + fmtRate(r.closedLoopRate) + '（' + r.samples.closed + '/' + r.samples.due + '）；首次正确率 ' + fmtRate(r.firstTryAccuracy) + '；D7 保持率 ' + fmtRate(r.d7Retention) + '；本周 v2 ' + r.weekAdded + ' 条（台账共 ' + r.total + ' 条，v2 ' + r.v2 + '）');
    } else {
      lines.push('- 台账周报：尚未导入（运行 study-report.mjs 后，在学情页点「导入周报 JSON」选择 study-report.json）');
    }
    lines.push('', '## 六科', '');
    s.subjects.forEach(x => { var q = ln && (ln.subjects || []).find(y => y.code === x.code), qs = q ? '；看板 ' + q.passed + '/' + q.nodeTotal + ' 节点过关' + (q.current && q.current.title ? '（在学 ' + q.current.title + '）' : '') : ''; lines.push('- ' + x.name + '：在学 ' + (x.pos && x.pos.chapterTitle ? x.pos.chapterTitle + (x.pos.sectionTitle ? ' · ' + x.pos.sectionTitle : '') : '未定位') + '；今日任务 ' + x.taskDone + '/' + x.taskTotal + '；课表 ' + x.planDone + '/' + x.planTotal + '；到期复习 ' + x.due + '；必背记录 ' + x.recite + qs); });
    lines.push('', '## 下一步', '');
    suggestions(s).forEach((x, i) => lines.push((i + 1) + '. [' + x.tag + '] ' + x.title + ' — ' + x.desc));
    lines.push('', '> 数据来自本机浏览器 localStorage；把这段发回对话，可按 study-backfill 补录并生成周报。');
    return lines.join('\n');
  }
  function escHtml(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function weekChartSvg(s) {
    const W = 640, H = 210, left = 28, right = 14, top = 22, bottom = 34;
    const plotH = H - top - bottom, plotW = W - left - right;
    const step = plotW / s.dayBars.length;
    const barW = Math.min(38, step * 0.5);
    const bars = s.dayBars.map((d, i) => {
      const h = Math.max(d.count ? 6 : 0, Math.round(d.count / s.maxDay * plotH));
      const x = Math.round(left + step * i + (step - barW) / 2);
      const y = top + plotH - h;
      return `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="#0f766e"></rect>
        <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="12" fill="#475569">${d.count}</text>
        <text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#64748b">${escHtml(d.label)}</text>`;
    }).join('');
    const base = top + plotH;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="近 7 日速记条数柱状图" xmlns="http://www.w3.org/2000/svg">
      <title>近 7 日速记条数</title>
      <line x1="${left}" y1="${base}" x2="${W - right}" y2="${base}" stroke="#cbd5e1" stroke-width="1"></line>
      <text x="${left}" y="14" font-size="12" fill="#64748b">条 / 日（峰值 ${s.maxDay}）</text>
      ${bars}
    </svg>`;
  }
  function subjectChartSvg(s) {
    const W = 640, rowH = 36, top = 12, H = top + s.subjects.length * rowH + 8;
    const labelW = 56, barX = 70, barW = 450, barH = 16;
    const rows = s.subjects.map((x, i) => {
      const total = x.taskTotal + x.planTotal;
      const done = x.taskDone + x.planDone;
      const rate = pct(done, total);
      const y = top + i * rowH;
      const fill = total ? (rate >= 100 ? '#0f766e' : '#2563eb') : '#cbd5e1';
      return `<text x="0" y="${y + 13}" font-size="12" fill="#334155">${escHtml(x.name)}</text>
        <rect x="${barX}" y="${y + 1}" width="${barW}" height="${barH}" rx="8" fill="#e2e8f0"></rect>
        <rect x="${barX}" y="${y + 1}" width="${Math.round(barW * Math.min(100, rate) / 100)}" height="${barH}" rx="8" fill="${fill}"></rect>
        <text x="${barX + barW + 10}" y="${y + 13}" font-size="12" fill="#475569">${total ? done + '/' + total + '（' + rate + '%）' : '未排'}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="六科今日任务与课表完成度条形图" xmlns="http://www.w3.org/2000/svg">
      <title>六科今日推进</title>
      ${rows}
    </svg>`;
  }
  function learningExportPayload(s) {
    const extra = { generatedAt: new Date().toISOString(), summary: summary(s), snapshot: s };
    return WB.LearningStore && typeof WB.LearningStore.buildExport === 'function' ? WB.LearningStore.buildExport(extra) : Object.assign({ schema: 'workbench/learning-export/v1', exportedAt: extra.generatedAt, prefs: {}, session: null, blocks: [], events: [], projection: null }, extra);
  }
  function learningOfflineHtml(s) {
    const l = s.ledger || {}, g = s.learning || {}, rows = (g.subjects || []).map(x => `<tr><td>${escHtml(x.name)}</td><td>${x.passed}/${x.nodeTotal}</td><td>${x.seen}</td><td>${x.due}</td><td>${x.errors}</td><td>${escHtml(x.current ? x.current.title + (x.current.label ? ' · ' + x.current.label : '') : '未定位')}</td></tr>`).join('');
    return `<section data-offline="learning"><h2>学习事件与块</h2><div class="grid four"><div><span>今日学习活动</span><b>${Number(l.activityCount) || 0} 次</b><small>今日客观答对 ${Number(l.objectiveCorrectQuestions) || 0} 题（分栏）</small></div><div><span>本周学习</span><b>${Number(g.studyMinutesWeek) || 0} 分钟</b><small>本周收口 ${Number(g.blocksWeek) || 0} 块 · 证据 ${Number(g.eventsCount) || 0} 条</small></div><div><span>学习事件账本</span><b>${Number(l.eventsCount) || 0} 条</b><small>今日 ${Number(l.eventsToday) || 0} 条</small></div><div><span>学习块记录</span><b>${Number(l.blocksCount) || 0} 块</b><small>今日 ${Number(l.blocksToday) || 0} 块</small></div></div></section><section data-offline="subjects"><h2>六科看板</h2><table><thead><tr><th>学科</th><th>节点过关</th><th>只到见过</th><th>到期复习</th><th>错题</th><th>在学</th></tr></thead><tbody>${rows || '<tr><td colspan="6">暂无学习证据</td></tr>'}</tbody></table></section>`;
  }
  function offlineReportHtml(s) {
    const sug = suggestions(s).map((x, i) => `<li><b>${escHtml(x.tag)}</b>：${escHtml(x.title)} — ${escHtml(x.desc)}</li>`).join('') || '<li>今天没有到期、没有待办。</li>';
    const rep = s.report;
    const repHtml = rep ? `<section>
      <h2>台账周报 · ${escHtml(rep.week)}</h2>
      <p class="meta">${escHtml(rep.from)} ~ ${escHtml(rep.to)} · 台账复盘口径</p>
      <div class="grid four">
        <div><span>闭环率</span><b>${fmtRate(rep.closedLoopRate)}</b><small>${rep.samples.closed}/${rep.samples.due} 条到期完成</small></div>
        <div><span>首次正确率</span><b>${fmtRate(rep.firstTryAccuracy)}</b><small>${rep.samples.firstTests} 个考点首次测试</small></div>
        <div><span>D7 保持率</span><b>${fmtRate(rep.d7Retention)}</b><small>${rep.samples.retention} 条到期复习/测试</small></div>
        <div><span>本周 v2</span><b>${rep.weekAdded} 条</b><small>台账共 ${rep.total} 条 · v2 ${rep.v2} 条</small></div>
      </div>
    </section>` : '<section><h2>台账周报</h2><p class="meta">尚未导入 study-report.json；本机作答与台账复盘分开口径，空样本不造数。</p></section>';
    const rows = s.subjects.map(x => `<tr><td>${escHtml(x.name)}</td><td>${x.taskDone}/${x.taskTotal}</td><td>${x.planDone}/${x.planTotal}</td><td>${x.due}</td><td>${x.recite}</td></tr>`).join('');
    const quizCount = (typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0;
    const dataJson = JSON.stringify(Object.assign({}, learningExportPayload(s), { schema: 'workbench/progress-offline-report/v1' }))
      .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
    return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>学情报告 · ${escHtml(s.today)}</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f8fafc;color:#0f172a;font:14px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:820px;margin:0 auto;padding:28px 20px 36px}
h1{font-size:30px;line-height:1.2;margin:4px 0 6px}
h2{font-size:17px;margin:0 0 10px}
section{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px 18px;margin:14px 0}
.kicker{font-size:12px;color:#0f766e;letter-spacing:.08em}
.meta{font-size:12px;color:#64748b;margin:0 0 10px}
.grid{display:grid;gap:10px}
.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.grid>div{border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;background:#f8fafc;display:grid;gap:3px}
.grid span{font-size:12px;color:#64748b}
.grid b{font-size:22px;line-height:1.2}
.grid small{font-size:11px;color:#64748b}
ol{margin:0;padding-left:20px}
li{margin:4px 0}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:left}
th{color:#64748b;font-weight:500}
footer{font-size:12px;color:#64748b;margin-top:16px}
@media (max-width:700px){.four{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media print{body{background:#fff}section{break-inside:avoid}}
</style>
</head>
<body>
<main>
<header>
  <p class="kicker">高中系统工程 · 学业工作台 · 学情报告</p>
  <h1>学情报告</h1>
  <p class="meta">${escHtml(s.today)} · 单文件离线生成，不联网 · 数据仅来自本机</p>
</header>
${learningOfflineHtml(s)}
<section>
  <h2>今日概览</h2>
  <div class="grid four">
    <div><span>今日执行</span><b>${s.totals.taskDone}/${s.totals.taskTotal || 0}</b><small>课表 ${s.totals.planDone}/${s.totals.planTotal}</small></div>
    <div><span>本周速记</span><b>${s.week.notes} 条</b><small>待补录 ${s.totals.pendingNotes} 条</small></div>
    <div><span>到期复习</span><b>${s.totals.due} 张</b><small>按 ${typeof reviewIntervalText === 'function' ? reviewIntervalText() : '1 / 3 / 7 / 21 / 60'} 天间隔</small></div>
    <div><span>真实题库</span><b>${quizCount} 题</b><small>真题 / 导引 / 教材原题</small></div>
  </div>
</section>
<section>
  <h2>近 7 日速记节奏</h2>
  ${weekChartSvg(s)}
</section>
<section>
  <h2>六科今日推进</h2>
  ${subjectChartSvg(s)}
</section>
<section>
  <h2>下一步先做哪件</h2>
  <ol>${sug}</ol>
</section>
${repHtml}
<section>
  <h2>六科明细</h2>
  <table><thead><tr><th>学科</th><th>今日任务</th><th>今日课表</th><th>到期复习</th><th>必背记录</th></tr></thead><tbody>${rows}</tbody></table>
</section>
<footer>数据来自本机浏览器 localStorage；报告为单文件自包含 HTML，可直接离线打开、归档或打印。</footer>
</main>
<script type="application/json" id="report-data">${dataJson}</script>
</body>
</html>`;
  }
  let pendingImport = null;
  let importBusy = false;
  let importBusyName = '';
  function fmtBytes(n) {
    const x = Number(n) || 0;
    if (x >= 1048576) return (x / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(x / 1024)) + ' KB';
  }
  function importResultHtml(pending, esc) {
    if (!pending) return '';
    if (pending.error) {
      return `<div class="pg-import-result is-error">
        <div class="pg-imp-head"><span class="tag">未识别</span><b>${esc(pending.name)}</b><small>${esc(fmtBytes(pending.size))}</small></div>
        <p>${esc(pending.error)}</p>
        ${pending.excerpt ? `<blockquote class="pg-imp-excerpt">${esc(pending.excerpt)}</blockquote>` : ''}
        <div class="pg-imp-acts"><button class="btn ghost small" data-pg="cancel-import">关闭</button><button class="btn small" data-pg="pick-any">换一个文件</button></div>
      </div>`;
    }
    const r = pending.result;
    if (r.kind === 'report') {
      const raw = r.report || {};
      return `<div class="pg-import-result">
        <div class="pg-imp-head"><span class="tag">识别结果</span><b>学习周报 JSON</b><small>${esc(pending.name)} · ${esc(fmtBytes(pending.size))}</small></div>
        <p>Schema：<code>${esc(raw.schema || '未知')}</code> · 周次 ${esc(raw.week || '未写')} · ${esc(raw.from || '')} ~ ${esc(raw.to || '')} · 闭环率 ${fmtRate(normRate(raw.closedLoopRate))} · 首次正确率 ${fmtRate(normRate(raw.firstTryAccuracy))} · D7 ${fmtRate(normRate(raw.d7Retention))}</p>
        <div class="pg-imp-acts"><button class="btn small" data-pg="apply-report">导入周报</button><button class="btn ghost small" data-pg="cancel-import">取消</button></div>
      </div>`;
    }
    if (r.kind === 'schedule') {
      const LS = WB.learningState;
      const isWeek = r.scope === 'week';
      const entries = r.entries || [];
      let body = '';
      if (isWeek) {
        const groups = {};
        entries.forEach(e => { (groups[e.weekday] = groups[e.weekday] || []).push(e); });
        body = '<div class="pg-sched">' + Object.keys(groups).sort((a, b) => a - b).map(d => {
          const day = (LS && LS.DAY_KEYS[d]) || ('周' + d);
          const items = groups[d].sort((a, b) => String(a.start).localeCompare(String(b.start))).map(e => `<span><time>${esc(e.start)}–${esc(e.end)}</time>${esc(SUBJECT_NAME[e.subject] || '其他')} · ${esc(e.title)}</span>`).join('');
          return `<div class="pg-sched-day"><b>${esc(day)}</b><div>${items}</div></div>`;
        }).join('') + '</div>';
      } else {
        body = '<div class="pg-sched pg-sched-day">' + entries.sort((a, b) => String(a.start).localeCompare(String(b.start))).map(e => `<span><time>${esc(e.start)}–${esc(e.end)}</time>${esc(SUBJECT_NAME[e.subject] || '其他')} · ${esc(e.title)}</span>`).join('') + '</div>';
      }
      const today = LS ? (LS.DAY_KEYS[LS.todayWeekday()] || '今天') : '今天';
      return `<div class="pg-import-result">
        <div class="pg-imp-head"><span class="tag">识别结果</span><b>${isWeek ? '每周课表' : '单日课表'} · ${entries.length} 节</b><small>${esc(pending.name)} · ${esc(fmtBytes(pending.size))}</small></div>
        <p>${isWeek ? `按星期分组；保存后成为每周课表，并把「${esc(today)}」的课自动排进今日课表。` : '确认后直接排进今日课表。'}重复时段会自动跳过。</p>
        ${body}
        <div class="pg-imp-acts"><button class="btn small" data-pg="apply-schedule">${isWeek ? '保存每周课表并排今天' : '排进今日课表'}</button><button class="btn ghost small" data-pg="cancel-import">取消</button></div>
      </div>`;
    }
    if (r.kind === 'transcript') {
      const tr = r.transcript || {};
      const LS = WB.learningState;
      const subjects = (LS && LS.SUBJECT_NAMES) || SUBJECT_NAME;
      const codes = SUBJECTS.map(x => x[0]);
      const subjCode = codes.includes(tr.subject) ? tr.subject : 'SX';
      const mapSubj = ((window.WB_MAP || {}).subjects || []).find(x => x.code === subjCode) || { chapters: [] };
      const ci = Math.max(0, Math.min(mapSubj.chapters.length - 1, Number(tr.ci) || 0));
      const secs = (mapSubj.chapters[ci] && mapSubj.chapters[ci].sections) || [];
      const si = Math.max(0, Math.min(Math.max(0, secs.length - 1), Number(tr.si) || 0));
      const subjOpts = SUBJECTS.map(([c, n]) => `<option value="${c}" ${c === subjCode ? 'selected' : ''}>${esc(n)}</option>`).join('');
      const chapOpts = mapSubj.chapters.map((ch, i) => `<option value="${i}" ${i === ci ? 'selected' : ''}>${esc(ch.title || ('第 ' + (i + 1) + ' 章'))}</option>`).join('');
      const secOpts = secs.map((sec, i) => `<option value="${i}" ${i === si ? 'selected' : ''}>${esc(sec.title || ('第 ' + (i + 1) + ' 节'))}</option>`).join('');
      return `<div class="pg-import-result">
        <div class="pg-imp-head"><span class="tag">识别结果</span><b>课堂转写 · ${esc(fmtBytes(pending.size))}</b><small>${esc(pending.name)}</small></div>
        <p>${tr.detectedPos ? '已从转写内容识别到科目与章节，下面可以改。' : '没有从转写里读到明确章节，请选择这节课对应的科目和章节。'}确认后会记为「已上课堂」，并把该科学习进度停到这里。</p>
        <div class="pg-imp-fields">
          <label>科目<select data-pg-field="subject">${subjOpts}</select></label>
          <label>章节<select data-pg-field="chapter">${chapOpts}</select></label>
          <label>小节<select data-pg-field="section">${secOpts}</select></label>
        </div>
        ${tr.excerpt ? `<blockquote class="pg-imp-excerpt">${esc(tr.excerpt)}</blockquote>` : ''}
        <div class="pg-imp-acts"><button class="btn small" data-pg="apply-transcript">记为已上并更新进度</button><button class="btn ghost small" data-pg="cancel-import">取消</button></div>
      </div>`;
    }
    if (r.kind === 'learning') return `<div class="pg-import-result" data-pg-learning-import><div class="pg-imp-head"><span class="tag">识别结果</span><b>学情导出 · 事件 ${r.counts.events} 条 · 块 ${r.counts.blocks} 块</b><small>${esc(pending.name)} · ${esc(fmtBytes(pending.size))}</small></div><p>确认还原将覆盖本机学习事件、学习块、偏好、当前会话与投影，不改任务、课表、周报等其他本机数据。</p><div class="pg-imp-acts"><button class="btn small" data-pg="apply-learning">确认还原</button><button class="btn ghost small" data-pg="cancel-import">取消</button></div></div>`;
    return `<div class="pg-import-result is-error">
      <div class="pg-imp-head"><span class="tag">识别结果</span><b>没认出类型</b><small>${esc(pending.name)} · ${esc(fmtBytes(pending.size))}</small></div>
      <p>${esc((r && r.message) || '未知内容')}</p>
      ${r && r.excerpt ? `<blockquote class="pg-imp-excerpt">${esc(r.excerpt)}</blockquote>` : ''}
      <div class="pg-imp-acts"><button class="btn ghost small" data-pg="cancel-import">关闭</button><button class="btn small" data-pg="pick-any">换一个文件</button></div>
    </div>`;
  }
  function importPanelHtml(esc) {
    const body = importBusy
      ? `<div class="pg-import-status">正在读取并识别 ${esc(importBusyName)}…</div>`
      : (pendingImport ? importResultHtml(pendingImport, esc)
        : `<div class="pg-drop" data-pg-drop data-pg="pick-any" role="button" tabindex="0">
            把文件拖到这里，或点击选择文件
            <small>任意格式都先读一遍：xlsx/csv/tsv 课表会变成可排课的每周课表；课堂语音转写稿（txt/md/docx/pdf）会记为已上课堂并更新学习进度；study-report.json 作为台账周报导入。文件只在浏览器本地读取，不上传服务器；识别结果只写入本机浏览器存储。</small>
          </div>`);
    return `<div class="card pg-import">
      <div class="pg-import-head">
        <div class="section-title"><h2>上传识别</h2><p>课表、课堂转写、周报，一个入口处理</p></div>
        ${pendingImport || importBusy ? '' : '<button class="btn ghost small" data-pg="pick-any">选择文件</button>'}
      </div>
      ${body}
    </div>`;
  }
  function toDayMin(t) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; }
  function weekTableHtml() {
    const LS = WB.learningState;
    if (!LS) return '';
    const plan = LS.getWeekPlan();
    const all = [];
    for (let d = 1; d <= 7; d++) (plan[d] || []).forEach(s => all.push(s));
    if (!all.length) return '';
    const seed = WB.timetableSeed || {};
    let rows = (seed.periods || []).map(p => ({ no: p.no, start: p.start, end: p.end }));
    const covered = all.every(s => rows.some(r => r.start === s.start));
    if (!covered) {
      const map = {};
      all.forEach(s => { const k = s.start + '|' + s.end; if (!map[k]) map[k] = { no: s.start, start: s.start, end: s.end }; });
      rows = Object.values(map).sort((a, b) => toDayMin(a.start) - toDayMin(b.start));
    }
    const todayW = typeof LS.todayWeekday === 'function' ? LS.todayWeekday() : 0;
    const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes();
    const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
    const head = `<tr><th class="pg-tt-corner">节次</th>${days.map((name, i) => `<th class="${i + 1 === todayW ? 'is-today' : ''}${i >= 5 ? ' is-weekend' : ''}">${name}${i + 1 === todayW ? '<small>今天</small>' : ''}</th>`).join('')}</tr>`;
    const body = rows.map(row => {
      const isNow = nowMin >= toDayMin(row.start) && nowMin < toDayMin(row.end);
      const cells = days.map((_, i) => {
        const d = i + 1;
        const slots = (plan[d] || []).filter(x => x.start === row.start);
        const inner = slots.map(x => `<div class="pg-tt-slot${x.kind && x.kind !== 'class' ? ' is-' + escHtml(x.kind) : ''}"><b>${SUBJECT_NAME[x.subject] && x.subject !== 'ALL' ? `<span class="pg-tt-subj">${escHtml(SUBJECT_NAME[x.subject])}</span>` : ''}${escHtml(x.title)}</b>${x.note ? `<small>${escHtml(x.note)}</small>` : ''}</div>`).join('');
        return `<td class="${d === todayW ? 'is-today' : ''}${d >= 6 ? ' is-weekend' : ''}${d === todayW && isNow ? ' is-now' : ''}">${inner}</td>`;
      }).join('');
      return `<tr class="${isNow ? 'is-now' : ''}"><th><b>${escHtml(row.no)}</b><small>${escHtml(row.start)}–${escHtml(row.end)}</small></th>${cells}</tr>`;
    }).join('');
    const todayCount = (plan[todayW] || []).length;
    return `<div class="card pg-panel pg-timetable">
      <div class="section-title"><h2>每周课表</h2><p>终版「课表·一周通用」已记入学情；今天列高亮，可直接输入打卡</p></div>
      <div class="checkin-bar" data-checkin-wrap><input class="checkin-input" type="text" maxlength="80" placeholder="输入打卡：数学 4.1 指数；只写「打卡」按当前课表" autocomplete="off" aria-label="输入打卡内容"><button class="btn small" type="button" data-action="checkin-submit">打卡</button><span class="footnote">今天已排 ${todayCount} 节</span></div>
      <div class="pg-tt-scroll"><table class="pg-tt"><thead>${head}</thead><tbody>${body}</tbody></table></div>
    </div>`;
  }
  function refillImportSections(root) {
    const fs = root.querySelector('[data-pg-field="subject"]');
    const fc = root.querySelector('[data-pg-field="chapter"]');
    const fsec = root.querySelector('[data-pg-field="section"]');
    if (!fs || !fc || !fsec) return;
    const mapSubj = ((window.WB_MAP || {}).subjects || []).find(x => x.code === fs.value) || { chapters: [] };
    const ci = Number(fc.value) || 0;
    const secs = (mapSubj.chapters[ci] && mapSubj.chapters[ci].sections) || [];
    fsec.innerHTML = secs.map((sec, i) => `<option value="${i}">${escHtml(sec.title || ('第 ' + (i + 1) + ' 节'))}</option>`).join('');
  }
  function syncImportSelects(root) {
    const fs = root.querySelector('[data-pg-field="subject"]');
    if (!fs) return;
    const code = fs.value;
    const mapSubj = ((window.WB_MAP || {}).subjects || []).find(x => x.code === code) || { chapters: [] };
    const fc = root.querySelector('[data-pg-field="chapter"]');
    const fsec = root.querySelector('[data-pg-field="section"]');
    if (!fc || !fsec) return;
    fc.innerHTML = mapSubj.chapters.map((ch, i) => `<option value="${i}">${escHtml(ch.title || ('第 ' + (i + 1) + ' 章'))}</option>`).join('');
    refillImportSections(root);
  }
  function renderArchive(ctx) {
    const esc = ctx.helpers.esc;
    const s = buildSnapshot();
    const bars = s.dayBars.map(d => '<div class="pg-day"><span class="pg-day-n">' + d.count + '</span><i><b style="height:' + Math.round(d.count / s.maxDay * 100) + '%"></b></i><small>' + esc(d.label) + '</small></div>').join('');
    const dueText = s.totals.due ? s.totals.due + ' 张' : '无';
    const rep = s.report;
    const weeklyHtml = `<div class="card pg-panel pg-weekly">
      <div class="section-title"><h2>本周周报（本机）</h2><p>按本周一到今天汇总本机任务、课表、课堂与速记；与下方台账周报分开口径</p></div>
      <div class="pg-rmetrics">
        <div><span>本周任务</span><b>${s.weekly.tasksDone}<small>/${s.weekly.tasksTotal}</small></b><small>已完成 / 本周新建或完成</small></div>
        <div><span>本周课表</span><b>${s.weekly.planDone}<small>/${s.weekly.planTotal}</small></b><small>本周已排时段</small></div>
        <div><span>本周课堂</span><b>${s.weekly.classes}<small> 节</small></b><small>上传课堂转写自动记入</small></div>
        <div><span>本周速记</span><b>${s.weekly.notes}<small> 条</small></b><small>待补录 ${s.totals.pendingNotes} 条</small></div>
      </div>
    </div>`;
    const classes = s.classes || [];
    const classList = classes.slice(-6).reverse().map(c => {
      const desc = buildTitle(c.subject, c.ci, c.si);
      const when = String(c.at || '').slice(0, 10);
      return `<div class="pg-class-row">
        <time>${esc(when)}</time>
        <div><b>${esc(desc)}</b><small>${c.chars ? '转写约 ' + c.chars + ' 字' : '课堂记录'}${c.file ? ' · ' + esc(c.file) : ''}</small></div>
        <button class="btn ghost small" data-action="open-kn-sec" data-code="${esc(c.subject)}" data-ci="${Number(c.ci) || 0}" data-si="${Number(c.si) || 0}">去这一节</button>
      </div>`;
    }).join('');
    const classesHtml = `<div class="card pg-panel pg-classes">
      <div class="section-title"><h2>刚上过的课</h2><p>上传课堂转写后自动记在这里，并同步对应学科的当前章节</p></div>
      ${classList ? `<div class="pg-class-list">${classList}</div>` : '<div class="pg-empty">还没有课堂记录。上传一节课堂语音转写稿，确认科目和章节后，这里就会留下记录，解行相应也会停到这一节。</div>'}
      ${classes.length > 6 ? `<p class="footnote">共 ${classes.length} 条课堂记录，已显示最近 6 条。</p>` : ''}
    </div>`;
    const reportHtml = rep ? (() => {
      const subs = Object.entries(rep.subjects).sort((a, b) => b[1].total - a[1].total);
      const subHtml = subs.length ? `<div class="pg-rsubs">${subs.map(([code, x]) => `<span><b>${esc(SUBJECT_NAME[code] || code)}</b>${x.total} 条 · 测 ${x.tests} · 对 ${x.right} · 错 ${x.wrong}</span>`).join('')}</div>` : '';
      const recHtml = rep.weekRecords.length
        ? `<div class="pg-rrecords">${rep.weekRecords.slice(-4).reverse().map(r => `<div class="pg-rrecord"><time>${esc(r.date)}</time><span>${esc(SUBJECT_NAME[r.subject] || r.subject)} · ${esc(r.kind)}${r.act ? ' · ' + esc(r.act) + (r.result ? '/' + esc(r.result) : '') : ''} · ${esc(r.text)}</span></div>`).join('')}</div>`
        : '<div class="pg-empty">本周暂无 v2 学习记录。</div>';
      const imported = rep.importedAt ? '导入于 ' + esc(String(rep.importedAt).slice(0, 16).replace('T', ' ')) : '来自 study-report.mjs 导出';
      return `<div class="card pg-report">
        <div class="section-title"><h2>台账周报 · ${esc(rep.week)}</h2><p>${esc(rep.from)} ~ ${esc(rep.to)} · 来自工作台账学习记录（v2 台账，本机作答另见上方）</p></div>
        <div class="pg-rmetrics">
          <div><span>闭环率</span><b>${fmtRate(rep.closedLoopRate)}</b><small>${rep.samples.closed}/${rep.samples.due} 条到期完成</small></div>
          <div><span>首次正确率</span><b>${fmtRate(rep.firstTryAccuracy)}</b><small>${rep.samples.firstTests} 个考点首次测试</small></div>
          <div><span>D7 保持率</span><b>${fmtRate(rep.d7Retention)}</b><small>${rep.samples.retention} 条到期复习/测试</small></div>
          <div><span>本周 v2</span><b>${rep.weekAdded}<small> 条</small></b><small>台账共 ${rep.total} 条 · v2 ${rep.v2} 条</small></div>
        </div>
        ${subHtml}${recHtml}
        <div class="pg-report-foot"><span>${imported}</span><button class="btn ghost small" data-pg="import">重导周报 JSON</button></div>
      </div>`;
    })() : `<div class="card pg-report pg-report-empty">
      <div class="section-title"><h2>台账周报</h2><p>#progress 尚未读入工作台账周报</p></div>
      <div class="pg-empty">还没有导入工作台账周报。可以在上方「上传识别」里拖入 study-report.json，或在对话里生成周报摘要；本机作答与台账复盘分开口径，空样本不造数。</div>
      <details class="pg-adv"><summary>高级：如何从工程生成周报文件</summary><p>在工程根运行 <code>node 学业工作台/应用/scripts/study-report.mjs</code> 生成 <code>study-report.json</code>，再点下方按钮导入。</p></details>
      <div class="pg-report-foot"><span data-ex>导入只写入本机浏览器键 sz-assets-study-report-v1，不改台账文件</span><button class="btn small" data-pg="import">导入周报 JSON</button></div>
    </div>`;
    return `<div class="pg-archive">
      <div class="pg-status-head">
        <div><div class="kicker">计划与档案 · ${esc(s.today)}</div><h1>周报与档案</h1><p>先看这一刻的执行与本周节奏；课表、课堂、上传识别和明细收在下面，需要时再展开。</p><p class="pg-counts" data-pg-counts>全库 ${(window.COUNT||{}).cardsTotal} 张知识卡（板块内 ${(window.COUNT||{}).cards}）· 题库 ${(window.COUNT||{}).quiz} 道 · ${(window.COUNT||{}).boards} 板块</p></div>
        <div class="actions">
          <button class="btn ghost small" data-pg="html">导出离线报告</button>
          <button class="btn ghost small" data-pg="copy">复制摘要</button>
          <button class="btn ghost small" data-pg="export">导出 JSON</button>
          <button class="btn ghost small" data-pg="pick-any">导入学情 JSON</button>
          <button class="btn ghost small" data-nav="today">回今天</button>
        </div>
      </div>
      ${pendingImport && pendingImport.learning ? '<div class="card pg-import">' + importResultHtml(pendingImport, esc) + '</div>' : ''}
      <div class="pg-hero">
        <div class="pg-metric card"><span class="kicker">今日执行</span><b>${s.totals.taskDone}<small>/${s.totals.taskTotal || 0}</small></b><span class="pg-meta">任务完成${s.totals.planTotal ? ' · 课表 ' + s.totals.planDone + '/' + s.totals.planTotal : ' · 课表未排'}</span></div>
        <div class="pg-metric card"><span class="kicker">本周速记</span><b>${s.week.notes}<small> 条</small></b><span class="pg-meta">待补录 ${s.totals.pendingNotes} 条</span></div>
        <div class="pg-metric card"><span class="kicker">到期复习</span><b>${esc(dueText)}</b><span class="pg-meta">按 ${typeof reviewIntervalText === 'function' ? reviewIntervalText() : '1 / 3 / 7 / 21 / 60'} 天间隔</span></div>
        <div class="pg-metric card"><span class="kicker">真实题库</span><b>${(typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0}<small> 题</small></b><span class="pg-meta">真题 / 导引 / 教材原题 · 按需加载</span></div>
      </div>
      <div class="pg-grid">
        <div class="card pg-panel">
          <div class="section-title"><h2>近 7 日速记节奏</h2><p data-ex>每天记了几条，一眼看出断没断</p></div>
          <div class="pg-week">${bars}</div>
          <p class="footnote" data-ex>本周新增 ${s.week.notes} 条；卡点随手记，比事后回想省力。</p>
        </div>
        ${weeklyHtml}
      </div>
      ${reportHtml}
      <details class="pg-arc-fold"><summary>上传识别：课表 / 课堂转写 / 周报</summary>${importPanelHtml(esc)}</details>
      <details class="pg-arc-fold"><summary>每周课表与打卡${(function(){ var p = WB.learningState && WB.learningState.getWeekPlan ? WB.learningState.getWeekPlan() : {}; var n = 0; Object.keys(p).forEach(function (k) { n += (p[k] || []).length; }); return n ? '（' + n + ' 节）' : ''; })()}</summary>${weekTableHtml() || '<div class="pg-empty">还没有每周课表。展开「上传识别」导入课表即可。</div>'}</details>
      <details class="pg-arc-fold"><summary>刚上过的课（${classes.length} 条）</summary>${classesHtml}</details>
    </div>`;
  }
  function ledgerStripHtml(l) {
    l = l || {};
    const ev = Number(l.eventsCount) || 0, blk = Number(l.blocksCount) || 0;
    const act = Number(l.activityCount) || 0, obj = Number(l.objectiveCorrectQuestions) || 0;
    return '<div class="pg-hero pg-ledger" data-pg-ledger data-events-count="' + ev + '" data-blocks-count="' + blk + '" data-activity-count="' + act + '" data-objective-count="' + obj + '">' +
      '<div class="pg-metric card" data-ledger="sz-learn-events-v1"><span class="kicker">学习事件账本</span><b>' + ev + '<small> 条</small></b><span class="pg-meta">sz-learn-events-v1 · 今日 ' + (Number(l.eventsToday) || 0) + ' 条</span></div>' +
      '<div class="pg-metric card" data-ledger="sz-learn-blocks-v1"><span class="kicker">学习块记录</span><b>' + blk + '<small> 块</small></b><span class="pg-meta">sz-learn-blocks-v1 · 今日 ' + (Number(l.blocksToday) || 0) + ' 块</span></div>' +
      '<div class="pg-metric card" data-ledger="activity"><span class="kicker">今日学习活动</span><b>' + act + '<small> 次</small></b><span class="pg-meta">学习活动 ' + act + ' 次 · 客观答对 ' + obj + ' 题（分栏，不合并为掌握率）</span></div>' +
      '<div class="pg-metric card" data-ledger="objective"><span class="kicker">今日客观答对</span><b>' + obj + '<small> 题</small></b><span class="pg-meta">去重题号 · 自评不计掌握</span></div>' +
    '</div>';
  }
  function render(ctx) {
    const strip = ledgerStripHtml(buildSnapshot().ledger);
    if (!WB.progressStatus || !WB.LS) return strip + renderArchive(ctx);
    var prefs = WB.LS.store().readPrefs();
    var tab = prefs.progressTab === 'archive' ? 'archive' : 'status';
    var status = WB.progressStatus.render(ctx);
    var archive = renderArchive(ctx);
    return '<section class="page pg">' +
      '<div class="pg-tabs" role="tablist" aria-label="学情页签">' +
      '<button type="button" role="tab" aria-selected="' + (tab === 'status') + '" class="pg-tab' + (tab === 'status' ? ' on' : '') + '" data-action="progress-tab" data-tab="status">状态</button>' +
      '<button type="button" role="tab" aria-selected="' + (tab === 'archive') + '" class="pg-tab' + (tab === 'archive' ? ' on' : '') + '" data-action="progress-tab" data-tab="archive">计划与档案</button>' +
      '<span class="pg-tab-note">状态＝先看会了什么、欠什么、先做哪件；档案＝周报、导入导出、课表与课堂记录</span></div>' +
      (WB.StageConsole && typeof WB.StageConsole.render === 'function' ? WB.StageConsole.render() : '') +
      strip +
      '<div data-pg-panel="status"' + (tab === 'status' ? '' : ' hidden') + '>' + status + '</div>' +
      '<div data-pg-panel="archive"' + (tab === 'archive' ? '' : ' hidden') + '>' + archive + '</div>' +
      '</section>';
  }
  function copyText(text) {
    if (fallbackCopy(text)) return Promise.resolve(true);
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true, () => false);
    return Promise.resolve(false);
  }
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }
  function pickReportFile(root, ctx) {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json'; input.style.display = 'none';
    input.onchange = () => {
      const file = input.files && input.files[0];
      if (!file) { input.remove(); return; }
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const raw = JSON.parse(String(reader.result || '').replace(/^\uFEFF/, ''));
          const report = normReport(raw);
          if (!report) { if (typeof toast === 'function') toast('导入失败：不是有效的学习周报 JSON'); input.remove(); return; }
          report.importedAt = new Date().toISOString();
          localStorage.setItem(KEYS.report, JSON.stringify(report));
          if (root.isConnected) root.innerHTML = render(ctx);
          if (typeof toast === 'function') toast('已导入 ' + (report.week || '学习周报'));
        } catch (err) {
          if (typeof toast === 'function') toast('导入失败：' + err.message);
        }
        input.remove();
      };
      reader.onerror = () => { if (typeof toast === 'function') toast('导入失败：文件读取失败'); input.remove(); };
      reader.readAsText(file);
    };
    root.appendChild(input);
    input.click();
  }
  function pickAnyFile(root, ctx) {
    const input = document.createElement('input');
    input.type = 'file'; input.style.display = 'none';
    input.onchange = () => {
      const file = input.files && input.files[0];
      input.remove();
      if (file) handleImportFile(root, ctx, file);
    };
    root.appendChild(input);
    input.click();
  }
  async function handleImportFile(root, ctx, file) {
    if (file && /\.json$/i.test(file.name || '') && typeof file.text === 'function') { try { const obj = JSON.parse(await file.text()); if (obj && ['workbench/learning-export/v1', 'workbench-progress/v2'].includes(obj.schema)) { const chk = WB.LearningStore && WB.LearningStore.inspectExport ? WB.LearningStore.inspectExport(obj) : { ok: false, error: '学习数据模块未加载' }; pendingImport = chk.ok ? { name: file.name, size: file.size || 0, learning: true, raw: obj, result: { kind: 'learning', counts: chk.counts } } : { name: file.name, size: file.size || 0, learning: true, error: chk.error }; if (root.isConnected) root.innerHTML = render(ctx); return; } } catch (e) {} }
    importBusy = true; importBusyName = file && file.name ? file.name : '文件'; pendingImport = null;
    if (root.isConnected) root.innerHTML = render(ctx);
    try {
      if (!WB.studyImport || typeof WB.studyImport.extractAndRecognize !== 'function') throw new Error('识别模块还没加载（请刷新页面）');
      const res = await WB.studyImport.extractAndRecognize(file);
      if (res.ok) pendingImport = { name: res.name, size: res.size, result: res.result };
      else pendingImport = { name: res.name, size: res.size, error: res.error || (res.result && res.result.message) || '未能识别', excerpt: res.result && res.result.excerpt };
    } catch (err) {
      pendingImport = { name: file ? file.name : '文件', size: file ? file.size : 0, error: '识别失败：' + (err && err.message ? err.message : err) };
    }
    importBusy = false; importBusyName = '';
    if (root.isConnected) root.innerHTML = render(ctx);
  }
  function applyPendingImport(root, ctx, act) {
    if (!pendingImport || !pendingImport.result) return;
    const r = pendingImport.result;
    const LS = WB.learningState;
    if (act === 'apply-learning') {
      try { const res = WB.LearningStore.importAll(pendingImport.raw); pendingImport = null; if (root.isConnected) root.innerHTML = render(ctx); if (typeof toast === 'function') toast('已还原学习事件 ' + res.events + ' 条、学习块 ' + res.blocks + ' 块'); } catch (err) { if (typeof toast === 'function') toast('还原失败：' + err.message); }
      return;
    }
    if (act === 'apply-report') {
      const report = normReport(r.report);
      if (!report) { if (typeof toast === 'function') toast('这是离线学情报告或旧格式，不是学习周报 JSON（需要 schema=workbench/study-report/v1）'); return; }
      report.importedAt = new Date().toISOString();
      localStorage.setItem(KEYS.report, JSON.stringify(report));
      pendingImport = null;
      if (root.isConnected) root.innerHTML = render(ctx);
      if (typeof toast === 'function') toast('已导入 ' + (report.week || '学习周报'));
      return;
    }
    if (act === 'apply-schedule') {
      if (!LS) { if (typeof toast === 'function') toast('学习进度模块还没加载（请刷新页面）'); return; }
      if (r.scope === 'week') {
        const plan = LS.getWeekPlan();
        const groups = {};
        (r.entries || []).forEach(e => {
          const d = Number(e.weekday) || 0;
          if (d < 1 || d > 7) return;
          (groups[d] = groups[d] || []).push({ start: e.start, end: e.end, subject: e.subject, title: e.title });
        });
        let saved = 0;
        Object.keys(groups).forEach(k => { plan[k] = groups[k]; saved += groups[k].length; });
        LS.saveWeekPlan(plan);
        const res = LS.applySlotsToToday(plan[LS.todayWeekday()] || []);
        pendingImport = null;
        if (root.isConnected) root.innerHTML = render(ctx);
        if (typeof toast === 'function') toast('已保存每周课表 ' + saved + ' 节；今日排入 ' + res.added + ' 节' + (res.skipped ? '，跳过重复 ' + res.skipped + ' 节' : ''));
      } else {
        const res = LS.applySlotsToToday(r.entries || []);
        pendingImport = null;
        if (root.isConnected) root.innerHTML = render(ctx);
        if (typeof toast === 'function') toast('今日课表排入 ' + res.added + ' 节' + (res.skipped ? '，跳过重复 ' + res.skipped + ' 节' : ''));
      }
      return;
    }
    if (act === 'apply-transcript') {
      if (!LS) { if (typeof toast === 'function') toast('学习进度模块还没加载（请刷新页面）'); return; }
      const tr = r.transcript || {};
      const fsub = root.querySelector('[data-pg-field="subject"]');
      const fci = root.querySelector('[data-pg-field="chapter"]');
      const fsi = root.querySelector('[data-pg-field="section"]');
      const code = fsub ? fsub.value : (tr.subject || 'SX');
      const ci = fci ? Number(fci.value) : Number(tr.ci) || 0;
      const si = fsi ? Number(fsi.value) : Number(tr.si) || 0;
      const fixed = LS.setPos(code, ci, si, 'class');
      const title = buildTitle(code, fixed ? fixed.ci : ci, fixed ? fixed.si : si);
      const item = LS.addClass({ subject: code, ci: fixed ? fixed.ci : ci, si: fixed ? fixed.si : si, title, file: pendingImport.name, chars: tr.chars, excerpt: tr.excerpt });
      if (!item) { if (typeof toast === 'function') toast('保存失败：学科无效'); return; }
      pendingImport = null;
      if (root.isConnected) root.innerHTML = render(ctx);
      if (typeof toast === 'function') toast('已记为已上课堂：' + title);
    }
  }
  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    pendingImport = null; importBusy = false; importBusyName = '';
    root.innerHTML = render(ctx);
    if (root.__pgClick) root.removeEventListener('click', root.__pgClick);
    root.__pgClick = e => {
      const b = e.target.closest('[data-pg]');
      if (!b) return;
      const act = b.dataset.pg;
      if (act === 'pick-any') {
        pickAnyFile(root, ctx);
      } else if (act === 'cancel-import') {
        pendingImport = null;
        if (root.isConnected) root.innerHTML = render(ctx);
      } else if (act === 'apply-report' || act === 'apply-schedule' || act === 'apply-transcript' || act === 'apply-learning') {
        applyPendingImport(root, ctx, act);
      } else if (act === 'import') {
        pickReportFile(root, ctx);
      } else if (act === 'html') {
        try {
          const s = buildSnapshot();
          const blob = new Blob([offlineReportHtml(s)], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob); const a = document.createElement('a');
          a.href = url; a.download = '学情报告-' + s.today + '.html'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          if (typeof toast === 'function') toast('已导出离线学情报告');
        } catch (err) { if (typeof toast === 'function') toast('导出失败：' + err.message); }
      } else if (act === 'copy') {
        copyText(summary(buildSnapshot())).then(ok => { if (typeof toast === 'function') toast(ok ? '学习摘要已复制，可直接发给 AI 补录' : '复制失败，请用导出 JSON'); });
      } else if (act === 'export') {
        try {
          const s = buildSnapshot();
          const blob = new Blob([JSON.stringify(learningExportPayload(s), null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob); const a = document.createElement('a');
          a.href = url; a.download = '学情-' + s.today + '.json'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          if (typeof toast === 'function') toast('已导出学情 JSON');
        } catch (err) { if (typeof toast === 'function') toast('导出失败：浏览器不支持下载'); }
      }
    };
    if (root.__pgChange) root.removeEventListener('change', root.__pgChange);
    root.__pgChange = e => {
      const f = e.target.closest('[data-pg-field]');
      if (!f) return;
      if (f.dataset.pgField === 'subject') syncImportSelects(root);
      else if (f.dataset.pgField === 'chapter') refillImportSections(root);
    };
    if (root.__pgDragOver) root.removeEventListener('dragover', root.__pgDragOver);
    root.__pgDragOver = e => {
      const z = e.target.closest && e.target.closest('[data-pg-drop]');
      if (!z) return;
      e.preventDefault();
      z.classList.add('is-over');
    };
    if (root.__pgDragLeave) root.removeEventListener('dragleave', root.__pgDragLeave);
    root.__pgDragLeave = e => {
      const z = e.target.closest && e.target.closest('[data-pg-drop]');
      if (!z) return;
      if (!z.contains(e.relatedTarget)) z.classList.remove('is-over');
    };
    if (root.__pgDrop) root.removeEventListener('drop', root.__pgDrop);
    root.__pgDrop = e => {
      const z = e.target.closest && e.target.closest('[data-pg-drop]');
      if (!z) return;
      e.preventDefault();
      z.classList.remove('is-over');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleImportFile(root, ctx, file);
    };
    root.addEventListener('click', root.__pgClick);
    root.addEventListener('change', root.__pgChange);
    root.addEventListener('dragover', root.__pgDragOver);
    root.addEventListener('dragleave', root.__pgDragLeave);
    root.addEventListener('drop', root.__pgDrop);
  }
  function unmount(root) {
    if (root.__pgClick) root.removeEventListener('click', root.__pgClick);
    if (root.__pgChange) root.removeEventListener('change', root.__pgChange);
    if (root.__pgDragOver) root.removeEventListener('dragover', root.__pgDragOver);
    if (root.__pgDragLeave) root.removeEventListener('dragleave', root.__pgDragLeave);
    if (root.__pgDrop) root.removeEventListener('drop', root.__pgDrop);
    delete root.__pgClick; delete root.__pgChange; delete root.__pgDragOver; delete root.__pgDragLeave; delete root.__pgDrop;
    pendingImport = null; importBusy = false; importBusyName = '';
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.progressView = { summary: summary, snapshot: buildSnapshot, exportData: () => learningExportPayload(buildSnapshot()), offlineReportHtml: () => offlineReportHtml(buildSnapshot()), learningSummary: () => WB.LearningStore && WB.LearningStore.studySummary ? WB.LearningStore.studySummary() : null };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});