/* lab-kernel-panel.js — 通用闭环面板（浏览器端，零依赖）
 * 责任：把任一切片的会话投影成"预测 → 运行 → 观测 → 解释 → 完成"的可操作面板；所有显示都来自 LabKernelViews 的投影，
 *       面板自己不保存任何实验数值。学科相关的操作按钮由切片应用通过 options.controls 注入。
 */
(function (root) {
  'use strict';
  var K = root.LabKernel, V = root.LabKernelViews;
  function esc(s) { return String(s == null ? '' : s); }
  function mount(container, kernel, slice, options) {
    var o = options || {}, def = slice.definition, uid = 'lk-' + def.id;
    if (!container || !kernel || !K || !V) throw new TypeError('面板缺少容器、内核或切片');
    container.insertAdjacentHTML('beforeend',
      '<section class="lk-panel" id="' + uid + '" aria-labelledby="' + uid + '-title">' +
        '<div class="lk-head"><b id="' + uid + '-title">预测 → 观测 → 解释闭环</b><span class="lk-badge">B 类模拟证据 · 不计掌握</span><span class="lk-count" data-lk="counts"></span></div>' +
        '<p class="lk-step" data-lk="step"></p>' +
        '<div class="lk-controls" data-lk="controls"></div>' +
        '<div class="lk-row"><label>预测指标 <select data-lk="metric" aria-label="预测指标"></select></label>' +
        '<label>预测值 <input type="number" step="any" inputmode="decimal" data-lk="value" aria-label="预测值"></label>' +
        '<label class="lk-grow">预测依据 <input type="text" data-lk="rationale" placeholder="写出你依据的规律" aria-label="预测依据"></label>' +
        '<button type="button" data-lk="predict">锁定预测</button></div>' +
        '<p class="lk-feedback" data-lk="feedback" role="status"></p>' +
        '<div class="lk-row"><button type="button" class="lk-primary" data-lk="run">运行并取读数</button><button type="button" data-lk="observe">记录观测</button></div>' +
        '<p class="lk-status" data-lk="runStatus" role="status"></p>' +
        '<div class="lk-table-wrap"><table class="lk-table"><thead data-lk="thead"></thead><tbody data-lk="tbody"></tbody></table></div>' +
        '<div class="lk-row lk-grow"><textarea data-lk="explanation" rows="2" placeholder="引用上面的观测数据作解释（至少 8 个字符）" aria-label="解释"></textarea>' +
        '<button type="button" data-lk="explain">保存解释</button><button type="button" class="lk-primary" data-lk="complete">完成实验</button><button type="button" data-lk="reset">新建会话</button></div>' +
        '<p class="lk-closure" data-lk="closure"></p><p class="lk-message" data-lk="message" role="status" aria-live="polite"></p>' +
        '<details><summary>模型边界与已知限制</summary><ul data-lk="limits"></ul><p class="lk-evidence" data-lk="evidence"></p></details>' +
      '</section>');
    var el = document.getElementById(uid);
    var q = function (name) { return el.querySelector('[data-lk="' + name + '"]'); };
    var predictables = def.readings.filter(function (r) { return r.predictable !== false; });
    q('metric').innerHTML = predictables.map(function (r) { return '<option value="' + esc(r.metricId) + '">' + esc(r.label + (r.unit ? ' / ' + r.unit : '')) + '</option>'; }).join('');
    q('limits').innerHTML = def.limitations.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    function message(text, bad) { var m = q('message'); m.textContent = text || ''; m.dataset.tone = bad ? 'bad' : 'ok'; }
    function act(fn) { try { var r = fn(); kernel.save(); if (o.after) o.after(r); message(''); } catch (e) { message(e.message, true); } refresh(); }
    (o.controls || []).forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = c.label;
      b.addEventListener('click', function () { act(c.onClick); }); q('controls').appendChild(b);
    });
    q('predict').addEventListener('click', function () {
      var v = Number(q('value').value);
      act(function () { kernel.predict({ metricId: q('metric').value, value: v, rationale: q('rationale').value }); q('value').value = ''; q('rationale').value = ''; });
    });
    q('run').addEventListener('click', function () { act(function () { return kernel.run(); }); });
    q('observe').addEventListener('click', function () { act(function () { var r = kernel.observe(); message('已记录 ' + r.observation.id + '；读数与状态来自同一份快照。'); return r; }); });
    q('explain').addEventListener('click', function () {
      act(function () { var s = kernel.session(); var r = kernel.explain({ text: q('explanation').value, observationIds: s.observations.map(function (x) { return x.id; }) }); q('explanation').value = ''; message('解释已绑定到全部观测。'); return r; });
    });
    q('complete').addEventListener('click', function () {
      act(function () { var r = kernel.complete(); message('实验已完成并保存；只记 lab_done 活动，不判掌握。' + (r.closure.verdict ? r.closure.verdict.summary : '')); if (o.onComplete) o.onComplete(r); return r; });
    });
    q('reset').addEventListener('click', function () { act(function () { kernel.clear(); var r = kernel.reset(); if (o.onReset) o.onReset(); return r; }); });
    function refresh() {
      var s = kernel.session(); if (!s) return;
      var sum = V.summary(slice, s), fb = V.feedback(slice, s), t = V.renderTable(slice, s), cl = V.closure(s);
      q('counts').textContent = '观测 ' + sum.counts.observations + ' · 预测 ' + sum.counts.predictions + ' · 解释 ' + sum.counts.explanations;
      q('step').textContent = (sum.stepIndex >= 5 ? '已完成：' : '第 ' + (sum.stepIndex + 1) + ' 步 · ' + sum.stepTitle + '：') + sum.stepInstruction;
      q('feedback').textContent = fb.length ? fb.map(function (f) { return f.text; }).join('；') : '尚未预测';
      var pr = s.pendingRun;
      q('runStatus').textContent = pr ? (pr.result.observationEligible ? '运行完成：可以记录观测。' : '运行结果不可观测：' + pr.result.diagnostics.map(function (d) { return d.message; }).join('；')) : '尚未运行，或状态已变化需重新运行。';
      q('observe').disabled = !(pr && pr.result.observationEligible === true);
      q('run').disabled = !!s.completedAt; q('predict').disabled = !!s.completedAt; q('explain').disabled = !!s.completedAt;
      q('complete').disabled = !!s.completedAt || !kernel.canComplete().ok;
      q('thead').innerHTML = '<tr>' + t.header.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr>';
      q('tbody').innerHTML = t.rows.length ? t.rows.map(function (r, i) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1).map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('')
        : '<tr><td colspan="' + t.header.length + '" class="lk-empty">完成一次预测、运行和有效观测后，这里显示数据。</td></tr>';
      q('closure').textContent = cl.text + (cl.verdict ? '（' + cl.verdict.code + '）' : '');
      q('evidence').textContent = '完成只发 lab_done 活动事件：模拟等级 B、masteryEligible=false，不能直接写"已过关"。引擎 ' + s.engineVersion + '。';
      if (o.onRefresh) o.onRefresh(s);
    }
    refresh();
    return { el: el, refresh: refresh, message: message };
  }
  /* 宿主回传：只在嵌入宿主且来源 origin 精确时发送 lab_done；file:// 来源不透明，明确隔离不回传 */
  function postToHost(kernel, message) {
    if (window.parent === window) return false;
    var origin = window.location.origin;
    if (window.location.protocol === 'file:' || !origin || origin === 'null') { if (message) message('本地已完成；file:// 页面来源不透明，不向宿主回传。', true); return false; }
    try { window.LabHostBridge.createAdapter({ parentWindow: window.parent, targetOrigin: origin }).post(kernel.toLabDone()); return true; }
    catch (e) { if (message) message('本地已完成，但宿主回执未发送：' + e.message, true); return false; }
  }
  root.LabKernelPanel = { mount: mount, postToHost: postToHost };
})(window);
