(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var POS = {
    b1: [120, 62], s1: [302, 62], rh: [484, 62], am: [668, 62],
    r1: [668, 274], vm: [484, 274]
  };
  var PORT = {
    b1: { pos: [-62, 0], neg: [62, 0] },
    s1: { a: [-62, 0], b: [62, 0] },
    rh: { A: [-76, 0], W: [0, 35], B: [76, 0] },
    am: { pos: [-64, 0], neg: [64, 0] },
    r1: { a: [0, -35], b: [0, 35] },
    vm: { pos: [0, -35], neg: [0, 35] }
  };
  var LINKS = [
    [['b1', 'pos'], ['s1', 'a']], [['s1', 'b'], ['rh', 'A']],
    [['rh', 'W'], ['am', 'pos']], [['am', 'neg'], ['r1', 'a']],
    [['r1', 'a'], ['vm', 'pos']], [['r1', 'b'], ['vm', 'neg']],
    [['r1', 'b'], ['b1', 'neg']]
  ];
  function node(tag, attrs, text) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (text != null) el.textContent = text;
    return el;
  }
  function endpoint(ref) {
    var p = POS[ref[0]], q = PORT[ref[0]][ref[1]];
    return [p[0] + q[0], p[1] + q[1]];
  }
  function path(svg, points, cls) {
    svg.appendChild(node('path', { d: 'M' + points.map(function (p) { return p.join(','); }).join(' L'), class: cls || 'wire' }));
  }
  function label(svg, p, text, cls, dx, dy) {
    svg.appendChild(node('text', { x: p[0] + (dx || 0), y: p[1] + (dy || 0), class: cls || 'gear-label', 'text-anchor': 'middle' }, text));
  }
  function draw(svg, session, result) {
    svg.textContent = '';
    /* 兼容 v1 会话（gear 在顶层）与内核 v2 会话（gear 在 state 内） */
    var gearList = session.gear || (session.state && session.state.gear) || [];
    svg.setAttribute('viewBox', '0 0 800 400');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', '电池、开关、滑动变阻器、电流表和定值电阻串联，电压表与定值电阻并联');
    LINKS.forEach(function (l) {
      var a = endpoint(l[0]), b = endpoint(l[1]);
      if (l[0][0] === 'r1' && l[1][0] === 'b1') path(svg, [a, [a[0], 370], [120, 370], [120, a[1]], b]);
      else path(svg, [a, b]);
    });
    var b = POS.b1;
    svg.appendChild(node('rect', { x: b[0] - 40, y: b[1] - 28, width: 80, height: 56, rx: 5, class: 'battery' }));
    svg.appendChild(node('line', { x1: b[0] - 8, y1: b[1] - 18, x2: b[0] - 8, y2: b[1] + 18, class: 'symbol' }));
    svg.appendChild(node('line', { x1: b[0] + 8, y1: b[1] - 10, x2: b[0] + 8, y2: b[1] + 10, class: 'symbol' }));
    label(svg, b, '电源', 'gear-label', 0, 48);
    var sw = POS.s1;
    [sw[0] - 62, sw[0] + 62].forEach(function (x) { svg.appendChild(node('circle', { cx: x, cy: sw[1], r: 5, class: 'terminal' })); });
    var closed = gearList.filter(function (g) { return g.uid === 's1'; })[0].model.closed;
    svg.appendChild(node('line', { x1: sw[0] - 57, y1: sw[1], x2: sw[0] + 52, y2: closed ? sw[1] : sw[1] - 35, class: 'symbol' }));
    label(svg, sw, '开关', 'gear-label', 0, 48);
    var rh = POS.rh;
    svg.appendChild(node('rect', { x: rh[0] - 62, y: rh[1] - 10, width: 124, height: 20, class: 'resistor' }));
    svg.appendChild(node('path', { d: 'M' + rh[0] + ',' + (rh[1] + 35) + ' l-9,-18 l18,-8', class: 'symbol' }));
    label(svg, rh, '滑动变阻器', 'gear-label', 0, 58);
    function meter(uid, name) {
      var p = POS[uid];
      svg.appendChild(node('circle', { cx: p[0], cy: p[1], r: 31, class: 'meter' }));
      label(svg, p, name, 'meter-letter');
      label(svg, p, uid === 'am' ? 'A' : 'V', 'sr-only');
    }
    meter('am', 'A'); meter('vm', 'V');
    var r = POS.r1;
    svg.appendChild(node('rect', { x: r[0] - 43, y: r[1] - 12, width: 86, height: 24, class: 'resistor' }));
    label(svg, r, '定值电阻', 'gear-label', 0, 59);
    Object.keys(PORT).forEach(function (uid) {
      Object.keys(PORT[uid]).forEach(function (pid) {
        var p = endpoint([uid, pid]);
        svg.appendChild(node('circle', { cx: p[0], cy: p[1], r: 3, class: pid === 'pos' ? 'port positive' : 'port' }));
      });
    });
    var metrics = result && result.metrics || [];
    function value(id, unit) {
      var m = metrics.filter(function (x) { return x.id === id; })[0];
      return m ? m.value.toFixed(3) + ' ' + unit : '—';
    }
    label(svg, POS.am, value('am.main.current', 'A'), 'live-reading', 0, -48);
    label(svg, POS.vm, value('vm.main.voltage', 'V'), 'live-reading', 0, -48);
  }
  root.LabCircuitView = { draw: draw };
})(window);
