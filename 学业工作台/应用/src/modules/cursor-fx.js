/* 光标特效（2026-12-13）
   两件事：指针拖尾（细碎亮点，越动越淡）、点击涟漪（一圈扩散的环）。
   不接管指针、不挡点击：画布 pointer-events:none，pointer 事件只读坐标。
   约束：粗指针（触屏）、prefers-reduced-motion、?fx=0、localStorage wb-cursor-fx=0 时整体不启用。 */
(function () {
  'use strict';
  if (window.__WB_CURSOR_FX__) return;
  window.__WB_CURSOR_FX__ = true;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var off = false;
  try {
    off = localStorage.getItem('wb-cursor-fx') === '0';
  } catch (e) {}
  if (off || reduce || coarse || /[?&]fx=0(&|$)/.test(location.search)) return;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.id = 'cursorFx';
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function accent() {
    var css = getComputedStyle(document.documentElement);
    return (css.getPropertyValue('--acc') || '#c2603f').trim() || '#c2603f';
  }
  var ACC = accent();
  var rgb = hexToRgb(ACC);

  function hexToRgb(h) {
    if (!h) return [194, 96, 63];
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n)) return [194, 96, 63];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function size() {
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  document.documentElement.appendChild(canvas);
  addEventListener('resize', size, { passive: true });

  var dots = [];   // 拖尾
  var rings = [];  // 点击涟漪
  var px = -1, py = -1, last = 0;

  function pushDot(x, y, vx, vy) {
    dots.push({ x: x, y: y, vx: vx * 0.35, vy: vy * 0.35, r: 1.6 + Math.random() * 1.8, a: 0.5, life: 1 });
    if (dots.length > 48) dots.shift();
  }

  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var now = performance.now();
    var dx = px < 0 ? 0 : e.clientX - px;
    var dy = py < 0 ? 0 : e.clientY - py;
    var speed = Math.min(Math.hypot(dx, dy), 40);
    px = e.clientX; py = e.clientY;
    if (now - last < 12) return;
    last = now;
    var n = speed > 18 ? 2 : 1;
    for (var i = 0; i < n; i++) pushDot(px - dx * (i ? 0.5 : 0), py - dy * (i ? 0.5 : 0), dx, dy);
  }, { passive: true });

  addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    rings.push({ x: e.clientX, y: e.clientY, r: 6, a: 0.55, life: 1 });
    for (var i = 0; i < 6; i++) {
      var ang = Math.PI * 2 * i / 6 + Math.random() * 0.5;
      pushDot(e.clientX, e.clientY, Math.cos(ang) * 26, Math.sin(ang) * 26);
    }
  }, { passive: true });

  var raf = 0;
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    var i;
    for (i = dots.length - 1; i >= 0; i--) {
      var d = dots[i];
      d.x += d.vx; d.y += d.vy;
      d.vx *= 0.9; d.vy *= 0.9;
      d.life -= 0.045; d.a = Math.max(0, d.life) * 0.55;
      if (d.life <= 0) { dots.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + d.a.toFixed(3) + ')';
      ctx.arc(d.x, d.y, d.r * d.life + 0.4, 0, 6.2832);
      ctx.fill();
    }
    for (i = rings.length - 1; i >= 0; i--) {
      var g = rings[i];
      g.r += 3.4; g.life -= 0.05; g.a = Math.max(0, g.life) * 0.5;
      if (g.life <= 0) { rings.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + g.a.toFixed(3) + ')';
      ctx.lineWidth = 2 * g.life + 0.6;
      ctx.arc(g.x, g.y, g.r, 0, 6.2832);
      ctx.stroke();
    }
    if (dots.length || rings.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  var oldPush = pushDot;
  pushDot = function (x, y, vx, vy) { oldPush(x, y, vx, vy); kick(); };
  addEventListener('pointerdown', kick, { passive: true });
  addEventListener('pointermove', kick, { passive: true });
})();
