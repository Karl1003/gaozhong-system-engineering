(function () {
  'use strict';
  /* 页面只持有内核 mount 返回的句柄：会话、运行结果、闭环都来自 lab-kernel；本文件只负责 DOM 与交互 */
  var K = window.LabKernel, KP = window.LabKernelPersistence, Def = window.OhmDefinition, Slice = window.LabSlices.ohmLaw, D = window.LabDcEngine;
  var storage = KP.createStore(window.localStorage, 'wb-lab-slice-ohm-v1', window.LabPersistence.MIGRATIONS);
  var kernel = K.mount(Slice, { store: storage }), result = null;
  var session = kernel.restore() || kernel.reset();
  var $ = function (id) { return document.getElementById(id); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function message(text, bad) { $('sliceMessage').textContent = text; $('sliceMessage').dataset.tone = bad ? 'bad' : 'ok'; }
  function gear(uid) { return session.state.gear.filter(function (g) { return g.uid === uid; })[0]; }
  function save() { kernel.save(); }
  function setModel(uid, key, value) {
    try { kernel.dispatch({ type: 'gear/model', payload: { uid: uid, patch: (function () { var p = {}; p[key] = value; return p; })() } }); }
    catch (e) { message(e.message, true); return; }
    save(); refresh();
  }
  function metric(id, source) { return (source || result) && (source || result).metrics.filter(function (m) { return m.id === id; })[0]; }
  function currentResultText() {
    if (!result) return '';
    if (result.status === 'invalid') return result.diagnostics.map(function (d) { return d.message; }).join('；');
    if (result.status === 'open') return '开路：没有工作电流。闭合开关并检查连接。';
    var i = metric('r1.main.current'), u = metric('r1.main.voltage');
    return '定值电阻：I = ' + i.value.toFixed(4) + ' A；U = ' + u.value.toFixed(4) + ' V。';
  }
  function refresh() {
    session = kernel.session();   /* 会话对象可能已被内核替换（新建/恢复），每次渲染以内核为准 */
    result = D.solve(session.state);
    $('uValue').textContent = Number(gear('b1').model.U).toFixed(1) + ' V';
    $('rValue').textContent = gear('r1').model.R.toFixed(0) + ' Ω';
    $('rhValue').textContent = Math.round(gear('rh').model.position * 100) + '%';
    $('switchBtn').textContent = gear('s1').model.closed ? '已闭合' : '已断开';
    $('switchBtn').setAttribute('aria-pressed', String(gear('s1').model.closed));
    $('circuitStatus').textContent = result.status === 'ok' ? '电路可观测' : (result.status === 'open' ? '开路' : '电路无效');
    $('circuitStatus').dataset.status = result.status;
    $('liveResult').textContent = currentResultText();
    $('diagnostics').textContent = result.diagnostics.length ? result.diagnostics.map(function (d) { return d.message; }).join('；') : '未发现反接、超量程或电源过流。';
    var feedback = window.LabKernelViews.feedback(Slice, session);
    $('predFeedback').textContent = feedback.length ? feedback.map(function (f) { return f.text + ' ' + f.unit; }).join('；') : '尚未预测';
    $('observationCount').textContent = session.observations.length + ' 组';
    $('evidenceState').textContent = session.completedAt ? '已完成 · B 类模拟证据 · 不计掌握' : '进行中 · 不计掌握';
    $('stepText').textContent = session.completedAt ? '已完成：可导出本地会话并回到解释复盘。' : Def.steps[Math.min(session.stepIndex, 4)].instruction;
    $('observeBtn').disabled = !(session.pendingRun && session.pendingRun.result.observationEligible === true);
    $('completeBtn').disabled = session.completedAt ? true : !kernel.canComplete().ok;
    window.LabCircuitView.draw($('circuitSvg'), session, result);
    renderTable(); renderEvidence();
  }
  function renderTable() {
    /* 列由内核表格视图按定义投影：电源设定 → 定值电阻 → 电阻电流 → 电阻电压，避免页面另抄一份字段 */
    var t = window.LabKernelViews.table(Slice, session);
    $('observationBody').innerHTML = session.observations.length ? t.rows.map(function (r) {
      function col(key, digits) { var v = r.cells[key]; return typeof v === 'number' ? v.toFixed(digits) : esc(v); }
      return '<tr><th scope="row">' + r.cells.index + '</th><td>' + col('r1.main.voltage', 4) + '</td><td>' + col('r1.main.current', 4) + '</td><td>' + col('state:U', 1) + '</td><td>' + col('state:R', 0) + '</td><td>' + esc(r.id) + '</td></tr>';
    }).join('') : '<tr><td colspan="6">完成一次预测、运行和有效观测后，这里显示数据。</td></tr>';
  }
  function renderEvidence() {
    $('evidenceSummary').textContent = '观测 ' + session.observations.length + ' · 预测 ' + session.predictions.length + ' · 解释 ' + session.explanations.length + ' · 引擎 ' + session.engineVersion;
    $('evidenceState').title = '这是可复算的模拟证据，不等于真实实验或已掌握。';
  }
  /* 宿主桥：同源页面用精确 origin；file:// 来源不透明时明确隔离、不回传 */
  function postLabDone() {
    var event;
    try { event = kernel.toLabDone(); } catch (e) { message(e.message, true); return; }
    if (window.parent === window) { message('本地已完成；未嵌入工作台，不回传宿主。'); return; }
    var origin = window.location.origin;
    if (window.location.protocol === 'file:' || !origin || origin === 'null') { message('本地已完成；file:// 页面来源不透明，按精确 origin 规则不向宿主回传。', true); return; }
    try { window.LabHostBridge.createAdapter({ parentWindow: window.parent, targetOrigin: origin }).post(event); }
    catch (e) { message('本地已完成，但宿主回执未发送：' + e.message, true); }
  }
  $('ohmControls').addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'uControl') setModel('b1', 'U', Number(el.value));
    if (el.id === 'rControl') setModel('r1', 'R', Number(el.value));
    if (el.id === 'rhControl') setModel('rh', 'position', Number(el.value));
  });
  $('switchBtn').addEventListener('click', function () { setModel('s1', 'closed', !gear('s1').model.closed); });
  $('predictBtn').addEventListener('click', function () {
    try {
      kernel.predict({ metricId: 'r1.main.current', value: Number($('predictionInput').value), rationale: $('rationaleInput').value });
      $('predictionInput').value = ''; $('rationaleInput').value = '';
      save(); message('预测已锁定；现在运行并记录观测。'); refresh();
    } catch (e) { message(e.message, true); }
  });
  $('runBtn').addEventListener('click', function () {
    if (!session.predictions.some(function (p) { return p.observationId == null; })) { message('每组观测前先写一个新的预测及依据。', true); return; }
    try { result = kernel.run().result; } catch (e) { message(e.message, true); return; }
    save(); message(result.status === 'ok' ? '运行完成，请记录本次观测。' : currentResultText(), result.status === 'invalid'); refresh();
  });
  $('observeBtn').addEventListener('click', function () {
    if (!session.pendingRun) { message('请先运行；参数变化或已记录后须重新运行。', true); refresh(); return; }
    try { var latest = kernel.observe(); save(); message('已记录 ' + latest.observation.id + '；参数与读数来自同一份快照。'); }
    catch (e) { message(e.message, true); }
    refresh();
  });
  $('explainBtn').addEventListener('click', function () {
    try {
      kernel.explain({ text: $('explanationInput').value, observationIds: session.observations.map(function (o) { return o.id; }) });
      $('explanationInput').value = ''; save(); message('解释已绑定到本次观测。'); refresh();
    } catch (e) { message(e.message, true); }
  });
  $('completeBtn').addEventListener('click', function () {
    try {
      var verdict = kernel.complete().closure.verdict;
      save(); postLabDone(); message('实验已完成并保存；只记 lab_done 活动，不判掌握。' + (verdict ? '控制变量检查：' + verdict.summary : '')); refresh();
    } catch (e) { message(e.message, true); }
  });
  $('exportBtn').addEventListener('click', function () {
    var raw = KP.encode(session, 'wb-lab-slice-ohm-v1');
    var blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'lab-ohm-session.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    $('exportPreview').value = raw;
    message('已生成本地 JSON；未上传。');
  });
  $('resetBtn').addEventListener('click', function () {
    session = kernel.reset(); storage.clear(); save();
    $('uControl').value = 3; $('rControl').value = 10; $('rhControl').value = 0;
    $('exportPreview').value = ''; message('已新建会话。'); refresh();
  });
  if (session) { $('uControl').value = gear('b1').model.U; $('rControl').value = gear('r1').model.R; $('rhControl').value = gear('rh').model.position; }
  save();
  window.OhmSlice = { session: function () { return session; }, result: function () { return result; }, refresh: refresh,
    pendingRun: function () { return session.pendingRun; }, kernel: function () { return kernel; } };
  refresh();
})();
