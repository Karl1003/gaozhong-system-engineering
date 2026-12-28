/* 单摆测重力加速度 · 视图（renderToString + 动作名，DOM 适配层薄）
 * 契约：view.render(state, {sectionId}) → HTML 字符串；view.acts = ['start','reset','save']
 */
(function (root) {
  'use strict';
  function esc(x) { return String(x).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fmt(x, d) { return Number(x).toFixed(d); }

  function render(s, opts) {
    opts = opts || {};
    var ctx = opts.sectionId ? '<div class="mod-ctx" data-ctx="' + esc(opts.sectionId) + '">学习节 ' + esc(opts.sectionId) + '</div>' : '';
    var warn = s.angle <= 5
      ? '小角度条件满足（θ ≤ 5°）：小角近似偏差约 ' + fmt(s.smallErr, 2) + '%，T ≈ 2π√(L/g) 适用。'
      : '摆角偏大（' + fmt(s.angle, 0) + '°）：实际周期比小角公式长约 ' + fmt(s.smallErr, 2) + '%，测得 g 会偏低；建议调到 5° 以内重测。';
    var rows = s.rows.length
      ? s.rows.map(function (r, i) {
          return '<tr' + (i === s.rows.length - 1 ? ' class="cur"' : '') + '><td>' + (i + 1) + '</td><td>' + fmt(r.L, 2) + '</td><td>' + fmt(r.angle, 0) +
            '</td><td>' + r.n + '</td><td>' + fmt(r.tMeas, 1) + '</td><td>' + fmt(r.T, 3) + '</td><td>' + fmt(r.gMeas, 2) +
            '</td><td>' + (r.err >= 0 ? '+' : '') + fmt(r.err, 2) + '%</td></tr>';
        }).join('')
      : '<tr><td colspan="8" class="note">点击“开始计时”采集一组数据</td></tr>';
    var f = s.rows && s.rows.length >= 2 ? (root.PendulumCore ? root.PendulumCore.fit(s.rows, s.g) : null) : null;
    return '<div class="mod-pendulum" data-mod-view="pendulum">' + ctx +
      '<div class="ctl"><button data-act="start">开始计时（' + s.n + ' 次全振动）</button><button data-act="reset">重置</button><button data-act="save">记入笔记</button></div>' +
      '<div class="kv"><span>L</span><b>' + fmt(s.L, 2) + ' m</b><span>θmax</span><b>' + fmt(s.angle, 0) + '°</b><span>n</span><b>' + s.n + ' 次</b></div>' +
      '<div class="out"><span>T = ' + fmt(s.Tmeas, 3) + ' s</span><span>g测 = ' + fmt(s.gMeas, 2) + ' m·s⁻²</span><span>误差 ' + (s.error >= 0 ? '+' : '') + fmt(s.error, 2) + '%</span></div>' +
      '<p class="warn">' + esc(warn) + '</p>' +
      '<table class="rows"><thead><tr><th>#</th><th>L/m</th><th>θ/°</th><th>n</th><th>t总/s</th><th>T/s</th><th>g测</th><th>误差</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="fit">' + (f ? 'T²–L 拟合：g拟合 = ' + fmt(f.g, 2) + ' m·s⁻²，R² = ' + fmt(f.r2, 4) : 'T²–L 拟合：至少 2 个不同摆长后显示') + '</p>' +
      '</div>';
  }

  var api = { render: render, acts: ['start', 'reset', 'save'] };
  root.PendulumView = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
