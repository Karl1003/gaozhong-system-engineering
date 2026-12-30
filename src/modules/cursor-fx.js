/* 光标特效 · 移植 dsh-plugin-wallpaper-engine 的 fx 层口径（MIT, elysia395）
   彗尾按 3px 采样、按年龄分带描线（同带一次 stroke + 一次 shadowBlur）；点击两圈扩散环 + 12 条火花合成一条路径 + 中心白闪。
   空闲零帧；点在输入类控件上不炸火花；触屏与 ?fx=0 关闭。 */
(function () {
  'use strict';
  if (window.__WB_CURSOR_FX__) return;
  window.__WB_CURSOR_FX__ = true;

  var coarse = matchMedia && matchMedia('(pointer: coarse)').matches;
  var off = /[?&]fx=0(&|$)/.test(location.search);
  try { if (localStorage.getItem('wb-cursor-fx') === '0') off = true; } catch (e) {}
  if (coarse || off || typeof requestAnimationFrame !== 'function') return;

  var TRAIL_MS = 420, TRAIL_STEP = 3, TRAIL_MAX = 96;
  var CLICK_LIFE = 900, CLICK_SIZE = 120, CLICK_GLOW = 60, SPARKS = 12;
  var TRAIL_W = 3, TRAIL_GLOW = 60;
  var BANDS = 6;
  var UI_SELECTOR = 'input, textarea, select, [contenteditable="true"]';
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function enabled() {
    if (document.documentElement.classList.contains('fx-off')) return false;
    if (document.body && document.body.classList.contains('no-motion')) return false;
    if (reduceQuery && reduceQuery.matches) return false;
    return true;
  }

  var host = document.createElement('div');
  host.id = 'cursorFx';
  host.setAttribute('aria-hidden', 'true');
  var canvas = document.createElement('canvas');
  host.appendChild(canvas);
  var ring = document.createElement('div');
  ring.className = 'cur-ring';
  host.appendChild(ring);
  document.documentElement.appendChild(host);
  var rootStyle = document.documentElement.style;
  var UI_HIT = 'a,button,[data-action],[data-nav],select,input,textarea,.card.hover,.tool-card,.pin-tile,.rail-row,.kn-chapter,.kn-method,.tool-tile,.tool-open';
  var g = canvas.getContext('2d');
  var dpr = Math.min(devicePixelRatio || 1, 2);
  var W = 0, H = 0;
  var raf = 0;
  var trail = [], clicks = [];
  var seed = 0;
  var accent = '';

  function color() {
    if (accent) return accent;
    var v = getComputedStyle(document.documentElement).getPropertyValue('--acc').trim();
    accent = v || '#c2603f';
    return accent;
  }
  addEventListener('wb-theme', function () { accent = ''; });

  function sizeCanvas() {
    var w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width === cw && canvas.height === ch) return;
    canvas.width = cw; canvas.height = ch;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    W = w; H = h;
  }

  function push(x, y) {
    var last = trail.length ? trail[trail.length - 1] : null;
    if (last && Math.hypot(x - last.x, y - last.y) < TRAIL_STEP) return;
    trail.push({ x: x, y: y, t: performance.now() });
    if (trail.length > TRAIL_MAX) trail.splice(0, trail.length - TRAIL_MAX);
  }

  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function trackPoint(e) {
    rootStyle.setProperty('--mx', e.clientX + 'px');
    rootStyle.setProperty('--my', e.clientY + 'px');
    var hit = e.target && e.target.closest && e.target.closest(UI_HIT);
    host.classList.add('is-on');
    host.classList.toggle('is-hit', !!hit);
  }
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    if (!enabled()) { host.classList.remove('is-on', 'is-hit'); return; }
    trackPoint(e);
    var pts = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
    (pts && pts.length ? pts : [e]).forEach(function (p) { push(p.clientX, p.clientY); });
    kick();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { host.classList.remove('is-on', 'is-hit'); });

  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    if (!enabled()) return;
    if (e.target && e.target.closest && e.target.closest(UI_SELECTOR)) return;
    seed += 1;
    clicks.push({ x: e.clientX, y: e.clientY, t0: performance.now(), seed: seed });
    if (clicks.length > 24) clicks.shift();
    kick();
  }, { passive: true });

  function drawTrail(now) {
    if (trail.length < 2) return;
    var buckets = [], i, b, f, bi, a, p;
    for (i = 1; i < trail.length; i++) {
      a = trail[i - 1]; p = trail[i];
      f = 1 - (now - p.t) / TRAIL_MS;
      if (f <= 0) continue;
      bi = Math.min(BANDS - 1, Math.max(0, Math.floor((1 - f) * BANDS)));
      if (!buckets[bi]) buckets[bi] = { seg: [], f: 0, n: 0 };
      buckets[bi].seg.push(a, p); buckets[bi].f += f; buckets[bi].n += 1;
    }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (bi = 0; bi < buckets.length; bi++) {
      b = buckets[bi];
      if (!b) continue;
      f = b.f / b.n;
      g.globalAlpha = Math.max(0, Math.min(1, f * f * 0.9));
      g.strokeStyle = color();
      g.shadowColor = g.strokeStyle;
      g.shadowBlur = TRAIL_GLOW * f * 0.35;
      g.lineWidth = Math.max(0.4, TRAIL_W * (0.25 + f * 0.75));
      g.beginPath();
      for (i = 0; i < b.seg.length; i += 2) {
        g.moveTo(b.seg[i].x, b.seg[i].y);
        g.lineTo(b.seg[i + 1].x, b.seg[i + 1].y);
      }
      g.stroke();
    }
  }

  function sparkAngle(s, k) {
    var noise = ((s * 9301 + k * 49297) % 233280) / 233280;
    return (k / SPARKS) * Math.PI * 2 + noise * 0.6;
  }

  function drawClicks(now) {
    for (var ci = 0; ci < clicks.length; ci++) {
      var c = clicks[ci];
      var p = Math.min(1, Math.max(0, (now - c.t0) / CLICK_LIFE));
      if (p >= 1) continue;
      var col = color(), k, q, fade, i, ang, reach, cos, sin;
      for (k = 0; k < 2; k++) {
        q = Math.min(1, p - k * 0.18);
        if (q <= 0) continue;
        fade = (1 - q) * (1 - q);
        g.globalAlpha = 0.9 * fade;
        g.strokeStyle = col;
        g.shadowColor = col;
        g.shadowBlur = CLICK_GLOW * 0.4 * fade;
        g.lineWidth = Math.max(0.6, 3 * (1 - q));
        g.beginPath();
        g.arc(c.x, c.y, Math.max(0.5, CLICK_SIZE * (1 - Math.pow(1 - q, 3)) * (k ? 0.78 : 1)), 0, Math.PI * 2);
        g.stroke();
      }
      var ease = 1 - Math.pow(1 - p, 3);
      fade = (1 - p) * (1 - p);
      g.strokeStyle = col;
      g.shadowColor = col;
      g.shadowBlur = CLICK_GLOW * 0.35 * fade;
      g.lineWidth = Math.max(0.6, TRAIL_W * 0.7 * (1 - p));
      g.globalAlpha = 0.9 * fade;
      g.beginPath();
      for (i = 0; i < SPARKS; i++) {
        ang = sparkAngle(c.seed, i);
        reach = CLICK_SIZE * (0.45 + 0.55 * (((c.seed * 31 + i * 37) % 100) / 100)) * ease;
        cos = Math.cos(ang); sin = Math.sin(ang);
        g.moveTo(c.x + cos * reach * 0.7, c.y + sin * reach * 0.7);
        g.lineTo(c.x + cos * reach, c.y + sin * reach);
      }
      g.stroke();
      var flash = Math.max(0, 1 - p * 3);
      if (flash > 0) {
        g.globalAlpha = 0.75 * flash;
        g.fillStyle = '#fff';
        g.shadowColor = col;
        g.shadowBlur = CLICK_GLOW * 0.5 * flash;
        g.beginPath();
        g.arc(c.x, c.y, Math.max(0.5, TRAIL_W * 1.6 * flash + 1), 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function frame() {
    raf = 0;
    if (!enabled()) {
      trail = []; clicks = [];
      host.classList.remove('is-on', 'is-hit');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    var now = performance.now();
    trail = trail.filter(function (p) { return now - p.t <= TRAIL_MS; });
    clicks = clicks.filter(function (c) { return now - c.t0 <= CLICK_LIFE; });
    sizeCanvas();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    var active = clicks.length > 0 || trail.length > 1;
    if (active) {
      g.globalCompositeOperation = 'lighter';
      drawTrail(now);
      drawClicks(now);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.shadowBlur = 0;
      kick();
    }
  }
})();
