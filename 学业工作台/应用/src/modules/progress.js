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
    version: '4.1.0'
  };
  const SUBJECTS = [['SX', '数学'], ['YW', '语文'], ['YY', '英语'], ['WL', '物理'], ['HX', '化学'], ['SW', '生物']];
  const KEYS = {
    tasks: 'xy-v2-tasks-v1', plan: 'wb-day-plan-v1',
    notes: 'wb-quick-notes-v1', review: 'xy-v2-card-review-v1', recite: 'wb-recite-v1'
  };
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (e) { return fallback; }
  }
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
      today, tasks, plan, notes, review, recite, subjects, weakest, nextTask,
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
    lines.push('', '## 六科', '');
    s.subjects.forEach(x => lines.push('- ' + x.name + '：今日任务 ' + x.taskDone + '/' + x.taskTotal + '；课表 ' + x.planDone + '/' + x.planTotal + '；到期复习 ' + x.due + '；必背记录 ' + x.recite));
    lines.push('', '## 下一步', '');
    suggestions(s).forEach((x, i) => lines.push((i + 1) + '. [' + x.tag + '] ' + x.title + ' — ' + x.desc));
    lines.push('', '> 数据来自本机浏览器 localStorage；把这段发回对话，可按 study-backfill 补录并生成周报。');
    return lines.join('\n');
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
    return `<section class="page pg">
      <div class="page-head pg-head">
        <div><div class="kicker">V4 · 学习驾驶舱 · ${esc(s.today)}</div><h1>学情</h1><div class="sub">把今日课表、任务、复习、必背与速记合成一张可行动的图；所有数字来自本机，不联网。</div></div>
        <div class="actions">
          <button class="btn ghost small" data-pg="copy">复制学习摘要</button>
          <button class="btn ghost small" data-pg="export">导出 JSON</button>
          <button class="btn ghost small" data-nav="today">回到今天</button>
        </div>
      </div>
      <div class="pg-hero">
        <div class="pg-metric card"><span class="kicker">今日执行</span><b>${s.totals.taskDone}<small>/${s.totals.taskTotal || 0}</small></b><span class="pg-meta">任务完成${s.totals.planTotal ? ' · 课表 ' + s.totals.planDone + '/' + s.totals.planTotal : ' · 课表未排'}</span></div>
        <div class="pg-metric card"><span class="kicker">本周速记</span><b>${s.week.notes}<small> 条</small></b><span class="pg-meta">待补录 ${s.totals.pendingNotes} 条</span></div>
        <div class="pg-metric card"><span class="kicker">到期复习</span><b>${esc(dueText)}</b><span class="pg-meta">按 1 / 2 / 4 / 7 / 15 天间隔</span></div>
        <div class="pg-metric card"><span class="kicker">真实题库</span><b>${(typeof DATA !== 'undefined' && DATA.quiz && DATA.quiz.count) || 0}<small> 题</small></b><span class="pg-meta">真题 / 导引 / 教材原题 · 按需加载</span></div>
      </div>
      <div class="pg-grid">
        <div class="card pg-panel">
          <div class="section-title"><h2>下一步先做哪件</h2><p>按今日任务、到期复习、学科待办与未补录速记排优先级</p></div>
          <div class="pg-sugs">${sugHtml}</div>
        </div>
        <div class="card pg-panel">
          <div class="section-title"><h2>近 7 日速记节奏</h2><p>每天记了几条，一眼看出断没断</p></div>
          <div class="pg-week">${bars}</div>
          <p class="footnote">本周新增 ${s.week.notes} 条；卡点随手记，比事后回想省力。</p>
        </div>
      </div>
      <div class="section-title pg-sec-title"><h2>六科看板</h2><p>今日任务、课表进度、到期复习与必背记录；点「看学科」回本科页面</p></div>
      <div class="pg-subs">${subjHtml}</div>
      <div class="card pg-foot">
        <div class="section-title"><h2>学情怎么用</h2><p>数据闭环：看 → 做 → 记 → 回看</p></div>
        <div class="pg-steps">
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
  function mount(root, ctx) {
    root.dataset.wbModule = manifest.id;
    root.dataset.wbSlot = manifest.styleSlot;
    root.innerHTML = render(ctx);
    if (root.__pgClick) root.removeEventListener('click', root.__pgClick);
    root.__pgClick = e => {
      const b = e.target.closest('[data-pg]');
      if (!b) return;
      const act = b.dataset.pg;
      if (act === 'copy') {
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