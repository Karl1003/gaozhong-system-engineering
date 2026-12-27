(function () {
  'use strict';
  var E = window.LabExperiment, D = window.LabDcEngine, Def = window.OhmDefinition;
  var storage = window.LabPersistence.createStore(window.localStorage, 'wb-lab-slice-ohm-v1');
  var session = E.createSession(Def), result = null, pendingResult = null;
  var $ = function (id) { return document.getElementById(id); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function message(text, bad) { $('sliceMessage').textContent = text; $('sliceMessage').dataset.tone = bad ? 'bad' : 'ok'; }
  function snapshot() { return E.snapshot(session); }
  function solve() { result = D.solve(snapshot()); return result; }
  function save() { storage.save(session); }
  function invalidateRun() { pendingResult = null; }
  function setModel(uid, key, value) {
    E.setGearModel(session, uid, (function () { var p = {}; p[key] = value; return p; })());
    invalidateRun(); save(); refresh();
  }
  function metric(id, source) { return (source || result) && (source || result).metrics.filter(function (m) { return m.id === id; })[0]; }
  function observationFromRun() {
    var wanted = ['r1.main.current', 'r1.main.voltage', 'am.main.current', 'vm.main.voltage'];
    return { engineVersion: D.VERSION, status: pendingResult.status, observationEligible: pendingResult.status === 'ok', snapshot: pendingResult.snapshot,
      diagnostics: pendingResult.diagnostics, residual: pendingResult.residual,
      metrics: wanted.map(function (id) { return metric(id, pendingResult); }).filter(Boolean) };
  }
  function currentResultText() {
    if (!result) return '';
    if (result.status === 'invalid') return result.diagnostics.map(function (d) { return d.message; }).join('；');
    if (result.status === 'open') return '开路：没有工作电流。闭合开关并检查连接。';
    var i = metric('r1.main.current'), u = metric('r1.main.voltage');
    return '定值电阻：I = ' + i.value.toFixed(4) + ' A；U = ' + u.value.toFixed(4) + ' V。';
  }
  function refresh() {
    solve();
    $('uValue').textContent = Number(session.gear[0].model.U).toFixed(1) + ' V';
    $('rValue').textContent = session.gear.filter(function (g) { return g.uid === 'r1'; })[0].model.R.toFixed(0) + ' Ω';
    var rh = session.gear.filter(function (g) { return g.uid === 'rh'; })[0];
    $('rhValue').textContent = Math.round(rh.model.position * 100) + '%';
    $('switchBtn').textContent = session.gear[1].model.closed ? '已闭合' : '已断开';
    $('switchBtn').setAttribute('aria-pressed', String(session.gear[1].model.closed));
    $('circuitStatus').textContent = result.status === 'ok' ? '电路可观测' : (result.status === 'open' ? '开路' : '电路无效');
    $('circuitStatus').dataset.status = result.status;
    $('liveResult').textContent = currentResultText();
    $('diagnostics').textContent = result.diagnostics.length ? result.diagnostics.map(function (d) { return d.message; }).join('；') : '未发现反接、超量程或电源过流。';
    $('predFeedback').textContent = session.predictions.length ? session.predictions.map(function (p) {
      return p.observationId == null ? '待观测：' + p.value + ' A' : (p.hit ? '预测命中' : '预测未命中') + '：预测 ' + p.value + ' A，实测 ' + p.observed.toFixed(4) + ' A';
    }).join('；') : '尚未预测';
    $('observationCount').textContent = session.observations.length + ' 组';
    $('evidenceState').textContent = session.completedAt ? '已完成 · B 类模拟证据 · 不计掌握' : '进行中 · 不计掌握';
    $('stepText').textContent = session.completedAt ? '已完成：可导出本地会话并回到解释复盘。' : Def.steps[Math.min(session.stepIndex, 4)].instruction;
    $('observeBtn').disabled = !(pendingResult && pendingResult.status === 'ok');
    $('completeBtn').disabled = !(session.observations.length >= 3 && session.explanations.length && session.predictions.length >= 3 && !session.completedAt);
    window.LabCircuitView.draw($('circuitSvg'), session, result);
    renderTable(); renderEvidence();
  }
  function renderTable() {
    $('observationBody').innerHTML = session.observations.length ? session.observations.map(function (o, i) {
      function val(id) { var m = o.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value.toFixed(4) : '—'; }
      return '<tr><th scope="row">' + (i + 1) + '</th><td>' + val('r1.main.voltage') + '</td><td>' + val('r1.main.current') + '</td><td>' + esc(o.snapshot.gear[0].model.U) + '</td><td>' + esc(o.snapshot.gear[4].model.R) + '</td><td>' + esc(o.id) + '</td></tr>';
    }).join('') : '<tr><td colspan="6">完成一次预测、运行和有效观测后，这里显示数据。</td></tr>';
  }
  function renderEvidence() {
    $('evidenceSummary').textContent = '观测 ' + session.observations.length + ' · 预测 ' + session.predictions.length + ' · 解释 ' + session.explanations.length + ' · 引擎 ' + session.engineVersion;
    $('evidenceState').title = '这是可复算的模拟证据，不等于真实实验或已掌握。';
  }
  function parentTargetOrigin() {
    if (!window.location || window.location.protocol === 'file:') return '*';
    return window.location.origin || '*';
  }
  function postLabDone() {
    var event = E.toLabDone(session);
    if (window.parent === window) { message('本地已完成；未嵌入工作台，不回传宿主。'); return; }
    try { window.LabHostBridge.createAdapter({ parentWindow: window.parent, targetOrigin: parentTargetOrigin() }).post(event); }
    catch (e) { message('本地已完成，但宿主回执未发送：' + e.message, true); }
  }
  $('ohmControls').addEventListener('input', function (e) {
    var el = e.target;
    if (el.id === 'uControl') setModel('b1', 'U', Number(el.value));
    if (el.id === 'rControl') setModel('r1', 'R', Number(el.value));
    if (el.id === 'rhControl') setModel('rh', 'position', Number(el.value));
  });
  $('switchBtn').addEventListener('click', function () { setModel('s1', 'closed', !session.gear[1].model.closed); });
  $('predictBtn').addEventListener('click', function () {
    try {
      E.predict(session, { metricId: 'r1.main.current', value: Number($('predictionInput').value), rationale: $('rationaleInput').value });
      $('predictionInput').value = ''; $('rationaleInput').value = '';
      if (session.stepIndex < 1) E.advance(session);
      save(); message('预测已锁定；现在运行并记录观测。'); refresh();
    } catch (e) { message(e.message, true); }
  });
  $('runBtn').addEventListener('click', function () {
    if (!session.predictions.some(function (p) { return p.observationId == null; })) { message('每组观测前先写一个新的预测及依据。', true); return; }
    solve();
    if (session.stepIndex < 2) E.advance(session);
    if (session.stepIndex < 3) E.advance(session);
    pendingResult = { status: result.status, engineVersion: result.engineVersion, snapshot: snapshot(),
      metrics: result.metrics, diagnostics: result.diagnostics, residual: result.residual };
    save(); message(result.status === 'ok' ? '运行完成，请记录本次观测。' : currentResultText(), result.status === 'invalid'); refresh();
  });
  $('observeBtn').addEventListener('click', function () {
    if (!pendingResult) { message('请先运行；参数变化或已记录后须重新运行。', true); refresh(); return; }
    if (pendingResult.status !== 'ok') { message('异常或开路状态只记录诊断，不生成有效观测。', true); return; }
    var latest = E.observe(session, observationFromRun());
    if (session.stepIndex < 4) E.advance(session);
    pendingResult = null; save(); message('已记录 ' + latest.id + '；参数与读数来自同一份快照。'); refresh();
  });
  $('explainBtn').addEventListener('click', function () {
    try {
      E.explain(session, { text: $('explanationInput').value, observationIds: session.observations.map(function (o) { return o.id; }) });
      $('explanationInput').value = ''; save(); message('解释已绑定到本次观测。'); refresh();
    } catch (e) { message(e.message, true); }
  });
  $('completeBtn').addEventListener('click', function () {
    try { if (session.stepIndex < 4) E.advance(session); E.advance(session); save(); postLabDone(); message('实验已完成并保存；只记 lab_done 活动，不判掌握。'); refresh(); }
    catch (e) { message(e.message, true); }
  });
  $('exportBtn').addEventListener('click', function () {
    var raw = window.LabPersistence.encode(session, 'wb-lab-slice-ohm-v1');
    var blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'lab-ohm-session.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    $('exportPreview').value = raw;
    message('已生成本地 JSON；未上传。');
  });
  $('resetBtn').addEventListener('click', function () {
    session = E.createSession(Def); pendingResult = null; storage.clear(); save();
    $('uControl').value = 3; $('rControl').value = 10; $('rhControl').value = 0;
    $('exportPreview').value = ''; message('已新建会话。'); refresh();
  });
  try {
    var restored = storage.load();
    if (restored && restored.definitionId === Def.id && restored.engineVersion === D.VERSION) {
      session = restored;
      $('uControl').value = session.gear[0].model.U;
      $('rControl').value = session.gear[4].model.R;
      $('rhControl').value = session.gear[2].model.position;
    }
  } catch (e) { storage.clear(); session = E.createSession(Def); }
  save();
  window.OhmSlice = { session: function () { return session; }, result: function () { return result; }, refresh: refresh, snapshot: snapshot,
    pendingRun: function () { return pendingResult; } };
  refresh();
})();
