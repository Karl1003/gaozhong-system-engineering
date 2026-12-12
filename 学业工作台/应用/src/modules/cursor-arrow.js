/* module: cursor-arrow | 指针：棱形箭头 + 彗尾 + 命中环 */
(function () {
  'use strict';
  if (window.matchMedia('(hover: none)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var ready = false;
  function init() {
    if (ready) return;
    ready = true;
    document.documentElement.classList.add('wb-arrow-on');

    var arrow = document.createElement('div');
    arrow.className = 'wb-cur-arrow';
    arrow.innerHTML = '<svg viewBox="0 0 28 32" aria-hidden="true">' +
      '<defs><linearGradient id="wbCurG" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#7ef0d0"/><stop offset="1" stop-color="#2f8f78"/></linearGradient></defs>' +
      '<path d="M3 2 L25 16 L13 18 L8 30 Z" fill="url(#wbCurG)" stroke="#eafff8" stroke-width="1.1" stroke-linejoin="round"/></svg>';
    var ring = document.createElement('div');
    ring.className = 'wb-cur-ring';
    var dots = [];
    for (var i = 0; i < 4; i++) {
      var d = document.createElement('div');
      d.className = 'wb-cur-dot d' + i;
      document.body.appendChild(d);
      dots.push({ el: d, x: 0, y: 0 });
    }
    document.body.appendChild(ring);
    document.body.appendChild(arrow);

    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var ax = mx, ay = my, rx = mx, ry = my;
    var lastX = mx, lastY = my, tilt = 0;

    document.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      var dx = mx - lastX;
      tilt = Math.max(-18, Math.min(18, tilt * 0.7 + dx * 0.6));
      lastX = mx; lastY = my;
    }, { passive: true });

    document.addEventListener('pointerdown', function () {
      arrow.classList.add('press');
      setTimeout(function () { arrow.classList.remove('press'); }, 160);
    });

    document.addEventListener('pointerover', function (e) {
      var hit = e.target.closest && e.target.closest('a,button,summary,select,input,textarea,[data-cursor],.dash-block,.card');
      arrow.classList.toggle('hot', !!hit);
      ring.classList.toggle('hot', !!hit);
    }, true);

    (function loop() {
      ax += (mx - ax) * 0.35;
      ay += (my - ay) * 0.35;
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      arrow.style.transform = 'translate3d(' + (ax - 3) + 'px,' + (ay - 2) + 'px,0) rotate(' + tilt.toFixed(2) + 'deg)';
      ring.style.transform = 'translate3d(' + (rx - 17) + 'px,' + (ry - 17) + 'px,0)';
      var px = mx, py = my;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i];
        d.x += (px - d.x) * (0.30 - i * 0.05);
        d.y += (py - d.y) * (0.30 - i * 0.05);
        d.el.style.transform = 'translate3d(' + (d.x - 3) + 'px,' + (d.y - 3) + 'px,0)';
        px = d.x; py = d.y;
      }
      requestAnimationFrame(loop);
    })();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
