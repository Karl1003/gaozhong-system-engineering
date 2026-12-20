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
    version: '4.14.0'
  };
  const SUBJECTS = [['SX', '数学'], ['YW', '语文'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物']];
  const SUBJECT_NAME = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
  const REPORT_SCHEMA = 'workbench/study-report/v1';
  const KEYS = {
    tasks: 'xy-v2-tasks-v1', plan: 'wb-day-plan-v1',
    notes: 'wb-quick-notes-v1', review: 'xy-v2-card-review-v1', recite: 'wb-recite-v1',
    report: 'sz-assets-study-report-v1'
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
    const today = dayKey();
    const plan = (Array.isArray(allPlan) ? allPlan : []).filter(x => x && x.day === today);
    const notesRaw = read(KEYS.notes, []);
    const notes = Array.isArray(notesRaw) ? notesRaw : [];
    const review = read(KEYS.review, {}) || {};
    const recite = read(KEYS.recite, {}) || {};
    const report = normReport(read(KEYS.report, null));
    const dataObj = typeof DATA !== 'undefined' ? DATA : null;
    const cards = dataObj && Array.isArray(dataObj.cards) ? dataObj.cards : [];
    const cardSubject = Object.fromEntries(cards.map(c => [c.id, c.subject]));
    const wsMs = weekStart(new Date()).getTime();
    const weekNoteCount = notes.filter(n => n && Date.parse(n.createdAt || '') >= wsMs).length;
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
        recite: code === 'YW' ? Object.keys(recite).length : 0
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
      totals: { taskDone, taskTotal: tasks.length, planDone, planTotal: plan.length, due: dueList.length, pendingNotes, recite: Object.keys(recite).length },
      dayBars, maxDay
    };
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
    const lines = ['# 学习摘要 · ' + s.today + '（V4 学情）', ''];
    lines.push('- 今日任务：' + s.totals.taskDone + '/' + s.totals.taskTotal + '；今日课表：' + s.totals.planDone + '/' + s.totals.planTotal);
    lines.push('- 本周速记：' + s.week.notes + ' 条；到期复习：' + s.totals.due + ' 张；待补录速记：' + s.totals.pendingNotes + ' 条');
    lines.push('- 必背记录：' + s.totals.recite + ' 条；真实题库 ' + ((typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0) + ' 题（自产题隔离，不进入学情统计）');
    if (s.report) {
      const r = s.report;
      lines.push('- 台账周报（台账复盘，与本机作答分开口径）：' + r.week + '（' + r.from + ' ~ ' + r.to + '）；闭环率 ' + fmtRate(r.closedLoopRate) + '（' + r.samples.closed + '/' + r.samples.due + '）；首次正确率 ' + fmtRate(r.firstTryAccuracy) + '；D7 保持率 ' + fmtRate(r.d7Retention) + '；本周 v2 ' + r.weekAdded + ' 条（台账共 ' + r.total + ' 条，v2 ' + r.v2 + '）');
    } else {
      lines.push('- 台账周报：尚未导入（运行 study-report.mjs 后，在学情页点「导入周报 JSON」选择 study-report.json）');
    }
    lines.push('', '## 六科', '');
    s.subjects.forEach(x => lines.push('- ' + x.name + '：今日任务 ' + x.taskDone + '/' + x.taskTotal + '；课表 ' + x.planDone + '/' + x.planTotal + '；到期复习 ' + x.due + '；必背记录 ' + x.recite));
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
        <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="11" fill="#475569">${d.count}</text>
        <text x="${x + barW / 2}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#64748b">${escHtml(d.label)}</text>`;
    }).join('');
    const base = top + plotH;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="近 7 日速记条数柱状图" xmlns="http://www.w3.org/2000/svg">
      <title>近 7 日速记条数</title>
      <line x1="${left}" y1="${base}" x2="${W - right}" y2="${base}" stroke="#cbd5e1" stroke-width="1"></line>
      <text x="${left}" y="14" font-size="11" fill="#64748b">条 / 日（峰值 ${s.maxDay}）</text>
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
        <text x="${barX + barW + 10}" y="${y + 13}" font-size="11" fill="#475569">${total ? done + '/' + total + '（' + rate + '%）' : '未排'}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="六科今日任务与课表完成度条形图" xmlns="http://www.w3.org/2000/svg">
      <title>六科今日推进</title>
      ${rows}
    </svg>`;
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
    const dataJson = JSON.stringify({ schema: 'workbench/progress-offline-report/v1', generatedAt: new Date().toISOString(), snapshot: s })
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
  <p class="kicker">高中系统工程 · 学业工作台 · V4 学情</p>
  <h1>学情报告</h1>
  <p class="meta">${escHtml(s.today)} · 单文件离线生成，不联网 · 数据仅来自本机</p>
</header>
<section>
  <h2>今日概览</h2>
  <div class="grid four">
    <div><span>今日执行</span><b>${s.totals.taskDone}/${s.totals.taskTotal || 0}</b><small>课表 ${s.totals.planDone}/${s.totals.planTotal}</small></div>
    <div><span>本周速记</span><b>${s.week.notes} 条</b><small>待补录 ${s.totals.pendingNotes} 条</small></div>
    <div><span>到期复习</span><b>${s.totals.due} 张</b><small>按 1/2/4/7/15 天间隔</small></div>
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
  function render(ctx) {
    const esc = ctx.helpers.esc;
    const s = buildSnapshot();
    const bars = s.dayBars.map(d => '<div class="pg-day"><span class="pg-day-n">' + d.count + '</span><i><b style="height:' + Math.round(d.count / s.maxDay * 100) + '%"></b></i><small>' + esc(d.label) + '</small></div>').join('');
    const subjHtml = s.subjects.map(x => {
      const need = (x.taskTotal - x.taskDone) + (x.planTotal - x.planDone);
      const hw = pct(x.taskDone + x.planDone, x.taskTotal + x.planTotal);
      const badge = s.weakest && s.weakest.code === x.code ? '<em class="pg-badge warn">先收这块</em>' : '';
      return `<article class="card pg-sub" data-subject="${x.code}">
        <div class="pg-sub-head"><div><span class="kicker">${esc(x.name)}</span><h2>${need ? need + '<small> 项待收</small>' : (x.taskTotal + x.planTotal ? '已收口' : '未排')}</h2></div>${badge}</div>
        <div class="pg-meter" aria-hidden="true"><i style="width:${hw}%"></i></div>
        <div class="pg-facts">
          <span><b>${x.taskDone}/${x.taskTotal}</b>今日任务</span><span><b>${x.planDone}/${x.planTotal}</b>今日课表</span>
          <span><b>${x.due}</b>到期复习</span>${x.code === 'YW' ? `<span><b>${x.recite}</b>必背记录</span>` : ''}
        </div>
        <div class="pg-sub-foot">
          <button class="btn small" data-action="open-subject" data-subject="${x.code}">看学科</button>
          ${x.code === 'YW' ? '<button class="btn ghost small" data-action="open-recite">必背</button>' : ''}
        </div>
        <div class="pg-taskbar"><i style="width:${hw}%"></i></div>
      </article>`;
    }).join('');
    const sug = suggestions(s);
    const sugHtml = sug.length ? sug.map(x => `<div class="pg-sug">
        <div><span class="tag">${esc(x.tag)}</span><b>${esc(x.title)}</b><small>${esc(x.desc)}</small></div>
        ${x.local ? `<button class="btn small" data-pg="${x.local}">${esc(x.btn)}</button>` : `<button class="btn small" data-action="${x.action}" ${x.attrs || ''}>${esc(x.btn)}</button>`}
      </div>`).join('') : '<div class="pg-empty">今天没有到期、没有待办——去总览排一节课，或打开解行相应回看一张卡。</div>';
    const dueText = s.totals.due ? s.totals.due + ' 张' : '无';
    const rep = s.report;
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
      <div class="pg-empty">还没有导入工作台账周报。先在对话里生成周报摘要，或导入已有的 study-report.json；本机作答与台账复盘分开口径，空样本不造数。</div>
      <details class="pg-adv"><summary>高级：如何从工程生成周报文件</summary><p>在工程根运行 <code>node 学业工作台/应用/scripts/study-report.mjs</code> 生成 <code>study-report.json</code>，再点下方按钮导入。</p></details>
      <div class="pg-report-foot"><span data-ex>导入只写入本机浏览器键 sz-assets-study-report-v1，不改台账文件</span><button class="btn small" data-pg="import">导入周报 JSON</button></div>
    </div>`;
    return `<section class="page pg">
      <div class="page-head pg-head">
        <div><div class="kicker">学习驾驶舱 · ${esc(s.today)}</div><h1>学情</h1><div class="sub" data-ex>把今日课表、任务、复习、必背与速记合成一张可行动的图；数据只在本机。</div></div>
        <div class="actions">
          <button class="btn ghost small" data-pg="html">导出离线报告</button>
          <button class="btn ghost small" data-pg="import">导入周报 JSON</button>
          <button class="btn ghost small" data-pg="copy">复制摘要</button>
          <button class="btn ghost small" data-pg="export">导出 JSON</button>
          <button class="btn ghost small" data-nav="today">回今天</button>
        </div>
      </div>
      <div class="pg-hero">
        <div class="pg-metric card"><span class="kicker">今日执行</span><b>${s.totals.taskDone}<small>/${s.totals.taskTotal || 0}</small></b><span class="pg-meta">任务完成${s.totals.planTotal ? ' · 课表 ' + s.totals.planDone + '/' + s.totals.planTotal : ' · 课表未排'}</span></div>
        <div class="pg-metric card"><span class="kicker">本周速记</span><b>${s.week.notes}<small> 条</small></b><span class="pg-meta">待补录 ${s.totals.pendingNotes} 条</span></div>
        <div class="pg-metric card"><span class="kicker">到期复习</span><b>${esc(dueText)}</b><span class="pg-meta">按 ${typeof reviewIntervalText === 'function' ? reviewIntervalText() : '1 / 3 / 7 / 21 / 60'} 天间隔</span></div>
        <div class="pg-metric card"><span class="kicker">真实题库</span><b>${(typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0}<small> 题</small></b><span class="pg-meta">真题 / 导引 / 教材原题 · 按需加载</span></div>
      </div>
      <div class="pg-grid">
        <div class="card pg-panel">
          <div class="section-title"><h2>下一步先做哪件</h2><p data-ex>按今日任务、到期复习、学科待办与未补录速记排优先级</p></div>
          <div class="pg-sugs">${sugHtml}</div>
        </div>
        <div class="card pg-panel">
          <div class="section-title"><h2>近 7 日速记节奏</h2><p data-ex>每天记了几条，一眼看出断没断</p></div>
          <div class="pg-week">${bars}</div>
          <p class="footnote" data-ex>本周新增 ${s.week.notes} 条；卡点随手记，比事后回想省力。</p>
        </div>
      </div>
      ${reportHtml}
      <div class="section-title pg-sec-title"><h2>六科看板</h2><p data-ex>今日任务、课表进度、到期复习与必背记录；点「看学科」回本科页面</p></div>
      <div class="pg-subs">${subjHtml}</div>
      <div class="card pg-foot">
        <div class="section-title"><h2>学情怎么用</h2><p data-ex>数据闭环：看 → 做 → 记 → 回看</p></div>
        <div class="pg-steps" data-ex>
          <div><i>1</i><b>看今日</b><span>六科里待收项最多的，先收一项再开新内容。</span></div>
          <div><i>2</i><b>接到课表</b><span>总览里把课表转成任务；做完任务在学科页对照考试栏。</span></div>
          <div><i>3</i><b>留回执</b><span>卡点立刻记学习速记；点「复制学习摘要」发回对话，按 study-backfill 补录并出周报。</span></div>
        </div>
      </div>
    </section>`;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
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
  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    if (root.__pgClick) root.removeEventListener('click', root.__pgClick);
    root.__pgClick = e => {
      const b = e.target.closest('[data-pg]');
      if (!b) return;
      const act = b.dataset.pg;
      if (act === 'import') {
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
          const blob = new Blob([JSON.stringify({ schema: 'workbench-progress/v2', generatedAt: new Date().toISOString(), summary: summary(s), snapshot: s }, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob); const a = document.createElement('a');
          a.href = url; a.download = '学情-' + s.today + '.json'; document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          if (typeof toast === 'function') toast('已导出学情 JSON');
        } catch (err) { if (typeof toast === 'function') toast('导出失败：浏览器不支持下载'); }
      }
    };
    root.addEventListener('click', root.__pgClick);
  }
  function unmount(root) {
    if (root.__pgClick) root.removeEventListener('click', root.__pgClick);
    delete root.__pgClick;
    root.innerHTML = '';
    delete root.dataset.wbModule;
    delete root.dataset.wbSlot;
  }
  WB.progressView = { summary: summary, snapshot: buildSnapshot };
  WB.register(manifest, { mount: mount, unmount: unmount });
})(window.WB = window.WB || {});