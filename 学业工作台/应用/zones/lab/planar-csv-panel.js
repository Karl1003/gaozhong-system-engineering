


(function (root) {
  'use strict';
  var M = root.PlanarModels, C = root.CsvCompare;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function cleanNum(v) { return String(Number(v.toFixed(4))); }

  function numTextOf(it) {
    if (it.num === null || it.num === undefined) return it.text;
    var m = String(it.text).replace(/−/g, '-').match(/-?\d+(\.\d+)?/);
    return m ? m[0] : String(it.num);
  }

  function buildCsv(view, state, format, modelTitle) {
    return C.buildFromView(view.rows, state, format, modelTitle);
  }

  function mountCard(container, modelKey) {
    var m = M.MODELS[modelKey], state = M.defaultState(modelKey);
    var csvFormat = 'wide', injected = false, hoverX = null;
    var el = document.createElement('div'); el.className = 'cvp-card'; el.setAttribute('data-cvp-model', modelKey);
    container.appendChild(el);
    el.innerHTML =
      '<div class="cvp-head"><div><b class="cvp-title">' + esc(m.title) + '</b><span class="cvp-badge">' + esc(m.subject) + ' · 依据标注见下</span></div>' +
      '<div class="cvp-btns"><select class="cvp-fmt" title="CSV 列格式"><option value="wide">宽表：量,数值,单位</option><option value="std6">标准六列（对齐精确值桥）</option></select>' +
      '<button type="button" class="cvp-btn" data-act="inject">注入历史 CSV bug</button><button type="button" class="cvp-btn" data-act="dl">下载 CSV</button></div></div>' +
      '<div class="cvp-basis">' + esc(m.basisText) + '</div>' +
      '<div class="cvp-selects"></div><div class="cvp-ctrls"></div>' +
      '<div class="cvp-split"><div class="cvp-left"><div class="cvp-cvwrap"><canvas class="cvp-canvas" aria-label="'+esc(m.title)+' 图像（点击图上可设读数点）"></canvas></div><div class="cvp-hover" data-role="hover">鼠标移到图上可读游标处数值；点击图面锁定/移动到读数点。</div></div>' +
      '<div class="cvp-right"><div class="cvp-sub">图上读数表</div><table class="cvp-table"><thead><tr><th>物理量 / 判据</th><th>读数</th></tr></thead><tbody></tbody></table></div></div>' +
      '<div class="cvp-csvbar"><b>CSV 与图表读数比对</b><span class="cvp-status" data-role="status">—</span><button type="button" class="cvp-btn small" data-act="reset">恢复干净 CSV</button></div>' +
      '<div class="cvp-csvview" data-role="csvview"></div><ul class="cvp-diffs" data-role="diffs"></ul>' +
      '<div class="cvp-notes" data-role="notes"></div><div class="cvp-trap"><b>防错提醒：</b>' + esc(m.trap) + '</div>';

    var canvas = el.querySelector('canvas'), ctx = canvas.getContext('2d');
    var view = null, cleanCsv = '', shownCsv = '', diffMap = {};

    function buildControls() {
      var selHtml = '';
      if (m.selects) selHtml = m.selects.map(function (s) {
        return '<label class="cvp-sel">' + esc(s.label) + '<select data-sel="' + s.key + '">' + s.options.map(function (o) { return '<option value="' + o.v + '">' + esc(o.text) + '</option>'; }).join('') + '</select></label>';
      }).join('');
      el.querySelector('.cvp-selects').innerHTML = selHtml;
      Array.prototype.forEach.call(el.querySelectorAll('[data-sel]'), function (s) {
        var k = s.getAttribute('data-sel'); s.value = state[k];
        s.addEventListener('change', function () { state[k] = s.value; buildSliders(); update(); });
      });
      buildSliders();
    }

    function buildSliders() {
      var c = el.querySelector('.cvp-ctrls'), h = '', rs = M.effectiveRanges(modelKey, state);
      m.params.forEach(function (sp) {
        h += '<label class="cvp-ctl"><span>' + esc(sp.label) + ' <b>' + cleanNum(state.params[sp.key]) + '</b> ' + esc(sp.unit) + '</span><input type="range" id="cvp-' + modelKey + '-p-' + sp.key + '" aria-label="' + esc(sp.label) + '" data-pk="' + sp.key + '" min="' + sp.min + '" max="' + sp.max + '" step="' + sp.step + '" value="' + state.params[sp.key] + '"></label>';
      });
      Object.keys(rs).forEach(function (k) {
        var sp = rs[k];
        h += '<label class="cvp-ctl"><span>' + esc(sp.label) + ' <b>' + cleanNum(state.ranges[k]) + '</b> ' + esc(sp.unit) + '</span><input type="range" id="cvp-' + modelKey + '-r-' + k + '" aria-label="' + esc(sp.label) + '" data-rk="' + k + '" min="' + sp.min + '" max="' + sp.max + '" step="' + sp.step + '" value="' + state.ranges[k] + '"></label>';
      });
      c.innerHTML = h;
      Array.prototype.forEach.call(c.querySelectorAll('input[type=range]'), function (inp) {
        inp.addEventListener('input', function () {
          var v = parseFloat(inp.value), pk = inp.getAttribute('data-pk'), rk = inp.getAttribute('data-rk');
          if (pk) state.params[pk] = v; else if (rk) state.ranges[rk] = v;
          inp.parentNode.querySelector('b').textContent = cleanNum(v);
          update();
        });
      });
    }

    function update() {
      view = M.compute(modelKey, state);
      cleanCsv = buildCsv(view, state, csvFormat, m.title);
      shownCsv = injected ? injectBugs(cleanCsv) : cleanCsv;
      renderCsvAndCompare();
      renderTable();
      draw(view);
    }

    
    function injectBugs(csv) {
      var rows = C.parseCsv(csv).rows;
      var out = rows.map(function (r) { return r.map(C.csvCell).join(','); });
      
      out.push('频率分布,[0, 2): 0.1；[2, 4): 0.2；[4, 6): 0.3；[6, 8): 0.25；[8, 10]: 0.15');
      
      if (out.length > 2) {
        var hdr = rows[0], vCol = hdr.indexOf('近似值') >= 0 ? hdr.indexOf('近似值') : hdr.indexOf('数值');
        if (vCol >= 0) {
          var r2 = C.parseCsv(out[2]).rows[0];
          if (r2.length === hdr.length && /-?\d/.test(r2[vCol])) { var dec = r2[vCol].indexOf('.') >= 0 ? r2[vCol].split('.')[1].length : 0; r2[vCol] = (parseFloat(r2[vCol].replace(/−/g, '-')) + 5).toFixed(dec); out[2] = r2.map(C.csvCell).join(','); }
        }
      }
      return out.join('\r\n');
    }

    function renderCsvAndCompare() {
      var cmp = C.compareViewToCsv(view.rows, shownCsv), st = el.querySelector('[data-role="status"]');
      st.textContent = 'PASS 行 ' + cmp.pass + ' · ERROR ' + cmp.fail + ' · WARN ' + cmp.warn;
      st.className = 'cvp-status ' + (cmp.fail > 0 ? 'bad' : cmp.warn > 0 ? 'warn' : 'ok');
      
      var parsed = C.parseCsv(shownCsv).rows;
      var badLines = {}, warnLines = {};
      cmp.diffs.forEach(function (d) {
        if (d.rowNumber) badLines[d.rowNumber - 1] = true;
        var m2 = d.msg.match(/第 (\d+) 行/); if (m2) { if (d.level === 'ERROR') badLines[Number(m2[1]) - 1] = true; else warnLines[Number(m2[1]) - 1] = true; }
        if (d.msg.indexOf('数值不符') >= 0) {
          var mm = d.msg.match(/行「([^」]+)」/), kCol = parsed.length && parsed[0].indexOf('量') >= 0 ? parsed[0].indexOf('量') : 0;
          if (mm) parsed.forEach(function (r, ri) { if (ri > 0 && r[kCol] === mm[1]) badLines[ri] = true; });
        }
      });
      el.querySelector('[data-role="csvview"]').innerHTML = parsed.map(function (r, i) {
        var cls = badLines[i] ? 'cvp-line err' : (warnLines[i] ? 'cvp-line warn' : 'cvp-line');
        return '<div class="' + cls + '">' + esc(C.serializeCsv([r])) + '</div>';
      }).join('');
      var ul = cmp.diffs.slice(0, 6).map(function (d) { return '<li class="lv-' + d.level.toLowerCase() + '">[' + d.level + '] ' + esc(d.msg) + '</li>'; }).join('');
      el.querySelector('[data-role="diffs"]').innerHTML = ul || '<li class="lv-ok">全部一致：图上读数、表格数值与 CSV 数值/文本逐项吻合。</li>';
      el.querySelector('[data-role="notes"]').innerHTML = view.notes.map(function (n) { return '<p>· ' + esc(n) + '</p>'; }).join('');
    }

    function renderTable() {
      el.querySelector('tbody').innerHTML = view.rows.map(function (r) { return '<tr><th>' + esc(r.label) + '</th><td>' + esc(r.text) + '</td></tr>'; }).join('');
    }

    function draw(v) {
      var rect = canvas.getBoundingClientRect(), w = rect.width || 520, h = rect.height || 260;
      var dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      var L = 52, R = 16, T = 18, B = 34, pw = w - L - R, ph = h - T - B, ax = v.axes.x, ay = v.axes.y;
      function X(x) { return L + (x - ax.min) / (ax.max - ax.min) * pw; }
      function Y(y) { return T + (ay.max - y) / (ay.max - ay.min) * ph; }
      ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1; ctx.font = '11px system-ui,sans-serif'; ctx.fillStyle = '#4b5563';
      var x, y, k;
      for (k = 0; k <= Math.round((ax.max - ax.min) / ax.step); k++) { x = ax.min + k * ax.step; ctx.beginPath(); ctx.moveTo(X(x), T); ctx.lineTo(X(x), T + ph); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(cleanNum(x), X(x), T + ph + 14); }
      for (k = 0; k <= Math.round((ay.max - ay.min) / ay.step); k++) { y = ay.min + k * ay.step; ctx.beginPath(); ctx.moveTo(L, Y(y)); ctx.lineTo(L + pw, Y(y)); ctx.stroke(); ctx.textAlign = 'right'; ctx.fillText(cleanNum(y), L - 5, Y(y) + 4); }
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(X(0), T); ctx.lineTo(X(0), T + ph); ctx.moveTo(L, Y(0)); ctx.lineTo(L + pw, Y(0)); ctx.stroke(); ctx.strokeRect(L, T, pw, ph);
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
      v.polylines.forEach(function (pl) {
        pl.parts.forEach(function (part) { ctx.beginPath(); ctx.strokeStyle = pl.color; ctx.lineWidth = 2.4; part.forEach(function (pt, i) { if (!i) ctx.moveTo(X(pt[0]), Y(pt[1])); else ctx.lineTo(X(pt[0]), Y(pt[1])); }); ctx.stroke(); });
      });
      v.points.forEach(function (pt) { ctx.beginPath(); ctx.arc(X(pt.x), Y(pt.y), 4.5, 0, Math.PI * 2); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = '#b91c1c'; ctx.textAlign = 'left'; ctx.fillText(pt.label, Math.min(L + pw - 85, X(pt.x) + 6), Math.max(T + 12, Y(pt.y) - 7)); });
      ctx.restore();
      
      ctx.save(); ctx.beginPath(); ctx.rect(L, T, pw, ph); ctx.clip();
      ctx.strokeStyle = 'rgba(37,99,235,.45)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(v.markX), T); ctx.lineTo(X(v.markX), T + ph); ctx.stroke(); ctx.setLineDash([]);
      if (hoverX !== null && hoverX >= ax.min && hoverX <= ax.max) {
        ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(hoverX), T); ctx.lineTo(X(hoverX), T + ph); ctx.stroke();
        v.evalAt(hoverX).forEach(function (e) { ctx.beginPath(); ctx.arc(X(hoverX), Y(e.value), 4, 0, Math.PI * 2); ctx.fillStyle = '#0f766e'; ctx.fill(); });
      }
      ctx.restore();
      ctx.font = 'bold 11px system-ui,sans-serif'; ctx.fillStyle = '#111827'; ctx.textAlign = 'right'; ctx.fillText(ax.label + ' / ' + ax.unit, L + pw, T + ph + 28);
      ctx.textAlign = 'left'; ctx.fillText(ay.label + ' / ' + ay.unit, 4, 12);
      ctx.font = '10.5px system-ui,sans-serif'; ctx.fillStyle = '#374151'; ctx.fillText('1 格 = 横 ' + ax.step + ' ' + ax.unit + ' × 纵 ' + ay.step + ' ' + ay.unit, L, T + ph + 28);
    }

    canvas.addEventListener('mousemove', function (e) {
      var b = canvas.getBoundingClientRect(), xpx = e.clientX - b.left, w = b.width || 520, L = 52, R = 16, ax = view.axes.x;
      var x = ax.min + (xpx - L) / (w - L - R) * (ax.max - ax.min);
      x = Math.max(ax.min, Math.min(ax.max, x)); hoverX = x;
      var txt = v_lines(view.evalAt(x)); el.querySelector('[data-role="hover"]').textContent = '游标 x = ' + cleanNum(x) + ' ' + view.axes.x.unit + ' → ' + txt + '（点击图面可设为读数点）';
      draw(view);
    });
    function v_lines(arr) { return arr.map(function (e) { return e.label + '=' + cleanNum(e.value) + ' ' + e.unit; }).join('，'); }
    canvas.addEventListener('mouseleave', function () { hoverX = null; el.querySelector('[data-role="hover"]').textContent = '鼠标移到图上可读游标处数值；点击图面锁定/移动到读数点。'; draw(view); });
    canvas.addEventListener('click', function (e) {
      if (hoverX === null) return;
      state.ranges.read = Number(hoverX.toFixed(2));
      buildSliders(); update();
    });
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', m.title + ' 图像；按左右方向键微调第一个参数，图上读数与 CSV 同步更新');
    canvas.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var inp = el.querySelector('.cvp-ctrls input[type=range]'); if (!inp) return;
      e.preventDefault();
      var step = parseFloat(inp.step) || 0.05;
      var v = parseFloat(inp.value) + (e.key === 'ArrowRight' ? step : -step);
      v = Math.max(parseFloat(inp.min), Math.min(parseFloat(inp.max), v));
      inp.value = String(Number(v.toFixed(6)));
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      var hv = el.querySelector('[data-role="hover"]');
      if (hv) hv.textContent = '键盘已调 ' + (inp.getAttribute('aria-label') || '参数') + ' = ' + inp.value + '；图上读数、表格与 CSV 已同步更新';
    });

    el.querySelector('.cvp-fmt').addEventListener('change', function (e) { csvFormat = e.target.value; update(); });
    el.querySelector('[data-act="inject"]').addEventListener('click', function () { injected = true; update(); });
    el.querySelector('[data-act="reset"]').addEventListener('click', function () { injected = false; update(); });
    el.querySelector('[data-act="dl"]').addEventListener('click', function () {
      var blob = new Blob(['\ufeff' + cleanCsv], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = m.subject + '-' + modelKey + '-读数.csv'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    });

    buildControls(); update();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { if (canvas.getBoundingClientRect().width > 0) draw(view); }).observe(canvas);
    return { el: el, canvas: canvas, injectBugsDemo: function () { injected = true; update(); }, clearBugs: function () { injected = false; update(); }, getState: function () { return state; }, setState: function (s) { Object.assign(state, s || {}); buildSliders(); update(); }, redraw: update, getView: function () { return view; } };
  }

  root.PlanarCsvPanel = { mountCard: mountCard, buildCsv: buildCsv };
})(typeof window !== 'undefined' ? window : this);
