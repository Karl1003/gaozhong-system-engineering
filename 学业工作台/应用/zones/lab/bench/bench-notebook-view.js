
(function (root) {
  'use strict';
  var NB = root.LabBenchNotebook;
  if (!NB) return;
  var V = { el: null, open: false, cur: null, armed: null, armedTimer: 0, opts: null, filter: 'all', q: '' };
  function $(id) { return root.document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m, t) { if (V.opts && typeof V.opts.onToast === 'function') V.opts.onToast(m, t || ''); }
  function textOf(e) {
    var parts = [e.title, e.goal, e.subjectName, e.stationName, e.date, e.time, e.note];
    if (e.catalog && e.catalog.id) parts.push(e.catalog.id, e.catalog.title || '');
    if (e.phenomena) parts = parts.concat(e.phenomena);
    if (e.readouts) (e.readouts).forEach(function (r) { parts.push(r.label, r.value); });
    if (e.ops) (e.ops).forEach(function (o) { parts.push(o.text); });
    if (e.conclusion) { parts.push(e.conclusion.title); parts = parts.concat(e.conclusion.lines || []); }
    return parts.join(' ').toLowerCase();
  }
  function filtered(e) {
    var filter = V.filter || 'all';
    if (filter !== 'all' && e.subject !== filter) return false;
    var q = (V.q || '').trim().toLowerCase();
    if (!q) return true;
    var hay = textOf(e), terms = q.split(/\s+/);
    for (var i = 0; i < terms.length; i++) if (terms[i] && hay.indexOf(terms[i]) < 0) return false;
    return true;
  }
  function visible() { return NB.list().filter(filtered); }
  function ensure(host, opts) {
    if (V.el) { if (opts) V.opts = opts; return V.el; }
    V.opts = opts || {};
    var o = root.document.createElement('div');
    o.id = 'lbwNb'; o.className = 'lbw-nb'; o.setAttribute('aria-hidden', 'true'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '实验记录本');
    o.innerHTML =
      '<div class="lbw-nb-bar">' +
        '<div class="lbw-nb-title"><span class="lbw-nb-ico">✎</span><b>实验记录本</b><span id="lbwNbSub">共 0 页</span></div>' +
        '<div class="lbw-nb-tools">' +
          '<button type="button" class="lbw-nbt" data-nb="export-md">导出 Markdown</button>' +
          '<button type="button" class="lbw-nbt" data-nb="export-csv">导出 CSV</button>' +
          '<button type="button" class="lbw-nbt primary" data-nb="close">合上本子 · Esc</button>' +
        '</div>' +
      '</div>' +
      '<div class="lbw-nb-book">' +
        '<aside class="lbw-nb-index"><div class="lbw-nb-idx-h"><b>目录</b><span>新的在上面</span></div>' +
          '<div class="lbw-nb-filter" id="lbwNbFilter">' +
            '<button type="button" data-nb-filter="all" class="on">全部</button>' +
            '<button type="button" data-nb-filter="chem">化学</button>' +
            '<button type="button" data-nb-filter="bio">生物</button>' +
            '<button type="button" data-nb-filter="phy">物理</button>' +
          '</div>' +
          '<input id="lbwNbSearch" class="lbw-nb-search" type="search" placeholder="搜索实验名、现象、结论、我的记录" autocomplete="off" aria-label="搜索实验记录">' +
          '<div id="lbwNbList" class="lbw-nb-list"></div></aside>' +
        '<section class="lbw-nb-paper"><div class="lbw-nb-page" id="lbwNbPage"></div></section>' +
      '</div>';
    host.appendChild(o);
    V.el = o;
    o.addEventListener('click', onClick);
    o.addEventListener('input', onInput);
    return o;
  }
  function onClick(e) {
    var fb = e.target.closest ? e.target.closest('[data-nb-filter]') : null;
    if (fb) { V.filter = fb.getAttribute('data-nb-filter') || 'all'; renderList(); return; }
    var t = e.target.closest ? e.target.closest('[data-nb],[data-nb-page]') : null;
    if (!t) return;
    if (t.hasAttribute('data-nb-page')) { select(t.getAttribute('data-nb-page')); return; }
    var cmd = t.getAttribute('data-nb');
    if (cmd === 'close') close();
    else if (cmd === 'export-md') {
      var vm = visible(), n = vm.length;
      if (!n) { toast(NB.count() ? '当前筛选或搜索结果为空，没有可导出的记录。' : '记录本还是空的，先完成一个实验并记入记录本。', 'warn'); return; }
      var scoped = n !== NB.count();
      NB.download('全真实验室-实验记录本-' + NB.fmt(new Date().toISOString()).date + (scoped ? '-筛选' : '') + '.md', NB.markdown(vm), 'text/markdown;charset=utf-8');
      toast(scoped ? '已导出当前筛选的 ' + n + ' 页记录（Markdown）。' : '已导出记录本 Markdown（含全部 ' + n + ' 页与我的记录）。', 'ok');
    }
    else if (cmd === 'export-csv') {
      var vc = visible(), nc = vc.length;
      if (!nc) { toast(NB.count() ? '当前筛选或搜索结果为空，没有可导出的记录。' : '记录本还是空的，先完成一个实验并记入记录本。', 'warn'); return; }
      var scopedC = nc !== NB.count();
      NB.download('全真实验室-实验记录本-' + NB.fmt(new Date().toISOString()).date + (scopedC ? '-筛选' : '') + '.csv', NB.csv(vc), 'text/csv;charset=utf-8');
      toast(scopedC ? '已导出当前筛选的 ' + nc + ' 页记录（CSV）。' : '已导出记录本 CSV（含全部 ' + nc + ' 页，可用表格软件打开）。', 'ok');
    }
    else if (cmd === 'del') { onDelete(t); }
  }
  function onInput(e) {
    if (e.target && e.target.id === 'lbwNbSearch') { V.q = e.target.value || ''; renderList(); return; }
    if (!e.target || e.target.id !== 'lbwNbNote' || !V.cur) return;
    NB.updateNote(V.cur, e.target.value);
    var s = $('lbwNbSaved'); if (s) { var d = new Date(); s.textContent = '已自动保存 ' + NB.fmt(d.toISOString()).time; }
  }
  function toTop() {
    var p = V.el && V.el.querySelector('.lbw-nb-paper');
    if (p) p.scrollTop = 0;
  }
  function onDelete(btn) {
    if (!V.cur) return;
    if (V.armed !== V.cur) {
      V.armed = V.cur; btn.classList.add('armed'); btn.textContent = '再点一次确认删除本页';
      clearTimeout(V.armedTimer); V.armedTimer = setTimeout(function () { V.armed = null; var b = V.el && V.el.querySelector('[data-nb="del"]'); if (b) { b.classList.remove('armed'); b.textContent = '删除本页'; } }, 3200);
      return;
    }
    clearTimeout(V.armedTimer); V.armed = null;
    NB.remove(V.cur);
    var list = NB.list();
    V.cur = list.length ? list[0].id : null;
    refresh(); toast('已撕掉这一页记录。', '');
    toTop();
    if (V.opts && typeof V.opts.onChange === 'function') V.opts.onChange();
  }
  function select(id) {
    if (!NB.get(id)) return;
    V.cur = id; V.armed = null; renderList(); renderPage(); toTop();
  }
  function renderList() {
    var all = NB.list(), total = all.length, html = '', shown = 0, filter = V.filter || 'all';
    var q = (V.q || '').trim();
    all.forEach(function (e, i) {
      if (!filtered(e)) return;
      shown++;
      var no = total - i, on = e.id === V.cur;
      html += '<button type="button" class="lbw-nb-item' + (on ? ' on' : '') + '" data-nb-page="' + esc(e.id) + '">' +
        '<span class="no">P.' + (no < 10 ? '0' + no : no) + '</span>' +
        '<span class="mid"><b>' + esc(e.title) + '</b><i>' + esc(e.stationName || e.station) + ' · ' + esc(e.date) + ' ' + esc(e.time) + '</i></span>' +
        '<span class="dot s-' + esc(e.subject || 'x') + '"></span></button>';
    });
    if (!total) html = '<p class="lbw-nb-empty-idx">还没有记录</p>';
    else if (!shown) html = '<p class="lbw-nb-empty-idx">' + (q ? '没有匹配「' + esc(q) + '」的记录，换个关键词或清空搜索试试。' : '该学科还没有记录') + '</p>';
    if ($('lbwNbList')) $('lbwNbList').innerHTML = html;
    var fbtns = V.el ? V.el.querySelectorAll('[data-nb-filter]') : [];
    for (var fi = 0; fi < fbtns.length; fi++) fbtns[fi].classList.toggle('on', fbtns[fi].getAttribute('data-nb-filter') === filter);
    var narrowed = filter !== 'all' || !!q, subTxt = '共 ' + total + ' 页';
    if (narrowed) subTxt += q && filter === 'all' ? ' · 匹配 ' + shown + ' 页' : ' · 筛选 ' + shown + ' 页';
    subTxt += ' · 自动保存在本机';
    if ($('lbwNbSub')) $('lbwNbSub').textContent = subTxt;
    var dis = shown === 0;
    ['export-md', 'export-csv'].forEach(function (k) {
      var b = V.el.querySelector('[data-nb="' + k + '"]');
      if (b) { b.disabled = dis; b.title = dis ? '没有可导出的记录' : '仅导出当前筛选的 ' + shown + ' 页' + (narrowed ? '（不是全部 ' + total + ' 页）' : ''); }
    });
  }
  function renderPage() {
    var el = $('lbwNbPage'); if (!el) return;
    var e = V.cur ? NB.get(V.cur) : null;
    if (!e) {
      el.innerHTML = '<div class="lbw-nbp-blank"><div class="big">✎</div><h3>本子还没有写下第一页</h3><p>完成一个台面实验、点右栏「记入记录本」后，本子会自动写上一页：实验目的、步骤、现象与读数、结论都在上面，你还可以在「我的记录」里补写反思、误差分析或疑问。</p><p class="tip">页数会一直保留在本机；做新实验再记一次，就会多一页。</p></div>';
      return;
    }
    var list = NB.list(), idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === e.id) idx = i;
    var pageNo = list.length - idx, ft = NB.fmt(e.createdAt);
    var done = (e.steps || []).filter(function (s) { return s.done; }).length;
    var h = '';
    h += '<div class="lbw-nbp-head"><div class="lbw-nbp-no">第 <b>' + pageNo + '</b> 页</div><div class="lbw-nbp-meta">' + esc(e.date) + ' ' + esc(e.time) + ' · ' + esc(ft.week) + '</div><div class="lbw-nbp-stamp">已记录</div></div>';
    h += '<div class="lbw-nbp-tagline"><span class="s-' + esc(e.subject || 'x') + '">' + esc(e.subjectName || e.subject) + '</span><span>' + esc(e.stationName || e.station) + '</span></div>';
    var same = e.taskId ? list.filter(function (x) { return x.id !== e.id && x.taskId === e.taskId; }) : [];
    if (same.length) {
      h += '<div class="lbw-nbp-hist"><b>同一实验 · 历次记录</b><span>' + same.slice(0, 6).map(function (x) {
        var xi = -1; for (var k = 0; k < list.length; k++) if (list[k].id === x.id) { xi = k; break; }
        var xn = xi < 0 ? '' : '第 ' + (list.length - xi) + ' 页';
        return '<button type="button" data-nb-page="' + esc(x.id) + '" title="' + esc(x.title + ' · ' + (x.date || '') + ' ' + (x.time || '')) + '">' + esc(xn) + ' · ' + esc((x.date || '').slice(5)) + ' ' + esc(x.time || '') + '</button>';
      }).join('') + '</span></div>';
    }
    h += '<h3 class="lbw-nbp-title">' + esc(e.title) + '</h3>';
    if (e.goal) h += '<p class="lbw-nbp-goal"><em>实验目的</em>' + esc(e.goal) + '</p>';
    if (e.catalog && e.catalog.id) h += '<p class="lbw-nbp-cat"><b>实验目录卡 ' + esc(e.catalog.id) + '</b> · ' + esc(e.catalog.title || '') + (e.catalog.relationLabel ? ' · ' + esc(e.catalog.relationLabel) : '') + '</p>';
    h += '<div class="lbw-nbp-sec"><h4>实验步骤 <span>' + done + '/' + (e.steps || []).length + ' 步完成</span></h4><ol class="lbw-nbp-steps">';
    (e.steps || []).forEach(function (s) { h += '<li class="' + (s.done ? 'ok' : '') + '"><i>' + (s.done ? '✓' : '') + '</i>' + esc(s.text) + '</li>'; });
    h += '</ol></div>';
    if (e.ops && e.ops.length) {
      h += '<div class="lbw-nbp-sec"><h4>操作记录 <span>自动记下的操作与现象变化</span></h4><ol class="lbw-nbp-ops">';
      e.ops.forEach(function (o) { h += '<li class="' + (o.tone === 'warn' || o.tone === 'bad' ? 'warn' : '') + '"><time>' + esc(o.time || '') + '</time><span>' + esc(o.text) + '</span></li>'; });
      h += '</ol></div>';
    }
    h += '<div class="lbw-nbp-sec"><h4>现象与读数</h4>';
    if (e.phenomena && e.phenomena.length) h += '<div class="lbw-nbp-phen">' + e.phenomena.map(function (p) { return '<span>✦ ' + esc(p) + '</span>'; }).join('') + '</div>';
    if (e.readouts && e.readouts.length) h += '<div class="lbw-nbp-reads">' + e.readouts.map(function (r) { return '<div><span>' + esc(r.label) + '</span><b>' + esc(r.value) + '</b></div>'; }).join('') + '</div>';
    if (!(e.phenomena || []).length && !(e.readouts || []).length) h += '<p class="lbw-nbp-none">本实验没有数值读数，以操作步骤与结论为准。</p>';
    h += '</div>';
    if (e.conclusion) {
      h += '<div class="lbw-nbp-sec"><h4>实验结论</h4><div class="lbw-nbp-res"><b>' + esc(e.conclusion.title) + '</b><ul>' + (e.conclusion.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div></div>';
    }
    h += '<div class="lbw-nbp-sec lbw-nbp-note"><h4>我的记录 · 反思与疑问 <span id="lbwNbSaved">' + (e.note ? '已保存' : '输入后自动保存') + '</span></h4>' +
      '<textarea id="lbwNbNote" data-nb-note rows="3" placeholder="写下今天的操作体会、误差分析、易错点或还想追问的问题……">' + esc(e.note || '') + '</textarea></div>';
    h += '<div class="lbw-nbp-foot"><span>全真实验室 · 台面操作实验记录 · 第 ' + pageNo + ' 页</span><button type="button" class="lbw-nbp-del" data-nb="del">删除本页</button></div>';
    el.innerHTML = h;
  }
  function refresh() {
    if (!V.el) return;
    var list = NB.list();
    if (V.cur && !NB.get(V.cur)) V.cur = list.length ? list[0].id : null;
    if (!V.cur && list.length && V.open) V.cur = list[0].id;
    renderList(); renderPage();
  }
  function open(id) {
    if (!V.el) return;
    V.open = true; V.el.classList.add('on'); V.el.setAttribute('aria-hidden', 'false');
    var se = $('lbwNbSearch'); if (se) se.value = V.q || '';
    if (id && NB.get(id)) V.cur = id;
    else if (!V.cur || !NB.get(V.cur)) { var l = NB.list(); V.cur = l.length ? l[0].id : null; }
    V.armed = null; refresh(); toTop();
  }
  function close() {
    if (!V.el) return;
    V.open = false; V.el.classList.remove('on'); V.el.setAttribute('aria-hidden', 'true');
    clearTimeout(V.armedTimer); V.armed = null;
    V.q = ''; var se = $('lbwNbSearch'); if (se) se.value = '';
    if (V.opts && typeof V.opts.onClose === 'function') V.opts.onClose();
  }
  root.LabBenchNotebookView = {
    version: '1.2.0', ensure: ensure, open: open, close: close, isOpen: function () { return V.open; },
    currentId: function () { return V.cur; }, select: select, refresh: refresh, el: function () { return V.el; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
