/* 光标特效（2026-12-13 第二版）
   三件事：彗尾（跟随指针的渐隐弧线）、跟手一圈细环（略有延迟）、点击涟漪＋火星。
   画布 pointer-events:none，只读坐标，不接管点击；粗指针、减动效、?fx=0、wb-cursor-fx=0 时不启用。 */
(function () {
  'use strict';
  if (window.__WB_CURSOR_FX__) return;
  window.__WB_CURSOR_FX__ = true;

  var reduce = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = matchMedia && matchMedia('(pointer: coarse)').matches;
  var off = false;
  try { off = localStorage.getItem('wb-cursor-fx') === '0'; } catch (e) {}
  if (off || coarse || /[?&]fx=0(&|$)/.test(location.search)) return;

  var canvas = document.createElement('canvas');
  canvas.id = 'cursorFx';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60';
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(devicePixelRatio || 1, 2);

  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function toRgb(h) {
    h = (h || '').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n)) return [194, 96, 63];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  var ACC = toRgb(cssVar('--acc', '#c2603f'));
  var LIGHT = toRgb(cssVar('--acc-soft', '#e8a98f'));
  addEventListener('wb-theme', function () { ACC = toRgb(cssVar('--acc', '#c2603f')); });

  function resize() {
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  document.documentElement.appendChild(canvas);
  addEventListener('resize', resize, { passive: true });

  var trail = [];       // {x,y,t,w}
  var rings = [];       // {x,y,r,max,a,w}
  var sparks = [];      // {x,y,vx,vy,life}
  var pointer = { x: innerWidth / 2, y: innerHeight / 2 };
  var follow = { x: pointer.x, y: pointer.y };
  var hasPointer = false;
  var hot = false;
  var raf = 0;
  var TRAIL_MS = reduce ? 140 : 320;

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    hasPointer = true;
    pointer.x = e.clientX; pointer.y = e.clientY;
    var now = performance.now();
    var last = trail[trail.length - 1];
    var speed = last ? Math.hypot(pointer.x - last.x, pointer.y - last.y) : 0;
    trail.push({ x: pointer.x, y: pointer.y, t: now, w: Math.min(3.4, 1.1 + speed * 0.07) });
    if (trail.length > 64) trail.shift();
    if (speed > 34 && !reduce) {
      var ang = Math.atan2(pointer.y - last.y, pointer.x - last.x);
      for (var i = 0; i < 2; i++) {
        sparks.push({
          x: pointer.x, y: pointer.y,
          vx: -Math.cos(ang) * (0.6 + Math.random() * 1.8) + (Math.random() - 0.5),
          vy: -Math.sin(ang) * (0.6 + Math.random() * 1.8) + (Math.random() - 0.5),
          life: 0.7
        });
      }
    }
    kick();
  }, { passive: true });

  addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    pointer.x = e.clientX; pointer.y = e.clientY;
    rings.push({ x: e.clientX, y: e.clientY, r: 4, max: 46, a: 0.62, w: 2.6 });
    rings.push({ x: e.clientX, y: e.clientY, r: 2, max: 22, a: 0.9, w: 1.4 });
    for (var i = 0; i < (reduce ? 4 : 10); i++) {
      var ang = Math.PI * 2 * i / 10 + Math.random() * 0.4;
      var v = 1.6 + Math.random() * 2.6;
      sparks.push({ x: e.clientX, y: e.clientY, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 0.6, life: 1 });
    }
    kick();
  }, { passive: true });

  addEventListener('pointerover', function (e) {
    hot = !!(e.target.closest && e.target.closest('a,button,summary,input,textarea,select,.card,.dash-block'));
  }, true);
  addEventListener('pointerleave', function () { hasPointer = false; });
  addEventListener('blur', function () { hasPointer = false; });

  function frame() {
    var now = performance.now();
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    /* 彗尾：按时间淘汰，线宽由尾到头递增，低透明度叠一层光晕 */
    while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
    if (trail.length > 1) {
      for (var pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (var i = 1; i < trail.length; i++) {
          var a = trail[i - 1], b = trail[i];
          var p = 1 - (now - b.t) / TRAIL_MS;
          if (p <= 0) continue;
          ctx.beginPath();
          ctx.lineWidth = b.w * (pass ? 1 : 3.2) * p;
          ctx.strokeStyle = rgba(pass ? LIGHT : ACC, (pass ? 0.5 : 0.16) * p);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    /* 跟手细环：延迟跟随，移动时略张开 */
    follow.x += (pointer.x - follow.x) * 0.25;
    follow.y += (pointer.y - follow.y) * 0.25;
    var lag = Math.hypot(pointer.x - follow.x, pointer.y - follow.y);
    if (hasPointer) {
      ctx.beginPath();
      ctx.arc(follow.x, follow.y, (hot ? 11 : 8) + Math.min(lag * 0.35, 8), 0, 6.2832);
      ctx.strokeStyle = rgba(ACC, hot ? 0.5 : 0.34);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 1.7, 0, 6.2832);
      ctx.fillStyle = rgba(ACC, 0.75);
      ctx.fill();
    }

    /* 点击涟漪 */
    for (var k = rings.length - 1; k >= 0; k--) {
      var g = rings[k];
      g.r += (g.max - g.r) * 0.18 + 0.9;
      g.a *= 0.93;
      if (g.r >= g.max - 0.5 || g.a < 0.02) { rings.splice(k, 1); continue; }
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, 6.2832);
      ctx.strokeStyle = rgba(LIGHT, g.a);
      ctx.lineWidth = g.w;
      ctx.stroke();
    }

    /* 火星：点击四散、快速滑动拖出两点 */
    for (var s = sparks.length - 1; s >= 0; s--) {
      var sp = sparks[s];
      sp.x += sp.vx; sp.y += sp.vy;
      sp.vx *= 0.94; sp.vy = sp.vy * 0.94 + 0.06;
      sp.life -= 0.035;
      if (sp.life <= 0) { sparks.splice(s, 1); continue; }
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 1.5 * sp.life + 0.4, 0, 6.2832);
      ctx.fillStyle = rgba(ACC, 0.7 * sp.life);
      ctx.fill();
    }

    var active = trail.length > 1 || rings.length || sparks.length || (hasPointer && lag > 0.6);
    if (active) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
})();
