/* 墨矩器集 · 悬浮窗公共控制条
   透明度调节：标题栏水滴按钮 + 滑杆；大小调节：右下角斜纹拖拽柄。
   只依赖桌面桥 window.mojuDesktop；浏览器里直接返回。 */
(function () {
  'use strict';

  var bridge = window.mojuDesktop;
  if (!bridge) return;

  function clamp(value, min, max) {
    value = Number(value);
    if (!isFinite(value)) return min;
    return Math.min(max, Math.max(min, value));
  }

  function init(bar) {
    if (!bar || bar.getAttribute('data-float-controls') === '1') return;
    bar.setAttribute('data-float-controls', '1');
    if (getComputedStyle(bar).position === 'static') bar.style.position = 'relative';

    var pin = bar.querySelector('[data-act="pin"]') || bar.querySelector('#pin') || bar.querySelector('.pin');
    var opacityBtn = document.createElement('button');
    opacityBtn.type = 'button';
    opacityBtn.className = 'desktop-float-btn desktop-float-opacity-btn';
    opacityBtn.title = '调整窗口透明度';
    opacityBtn.setAttribute('aria-label', '调整窗口透明度');
    opacityBtn.setAttribute('aria-haspopup', 'true');
    opacityBtn.setAttribute('aria-expanded', 'false');
    opacityBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c2.4 3.2 5 6.6 5 9.7a5 5 0 0 1-10 0c0-3.1 2.6-6.5 5-9.7z"/><path d="M12 17a3 3 0 0 0 3-3"/></svg>';
    if (pin) bar.insertBefore(opacityBtn, pin);
    else bar.appendChild(opacityBtn);

    var pop = document.createElement('div');
    pop.className = 'float-opacity-pop';
    pop.hidden = true;
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '窗口透明度');
    pop.innerHTML = '<div class="float-opacity-head"><b>透明度</b><span class="float-opacity-value">100%</span></div>' +
      '<input type="range" min="35" max="100" step="5" value="100" aria-label="窗口透明度百分比" />' +
      '<p class="float-opacity-hint">降低后仍可操作，右下角斜纹可拖拽。</p>' +
      '<div class="float-opacity-actions"><button type="button" data-opacity-reset>恢复 100%</button><button type="button" data-size-reset>重置大小</button></div>';
    bar.appendChild(pop);

    var range = pop.querySelector('input[type="range"]');
    var valueEl = pop.querySelector('.float-opacity-value');

    function renderValue(value) {
      value = clamp(value, 35, 100);
      range.value = String(value);
      valueEl.textContent = Math.round(value) + '%';
      opacityBtn.title = '调整窗口透明度（当前 ' + Math.round(value) + '%）';
    }

    function setOpen(open) {
      pop.hidden = !open;
      opacityBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      opacityBtn.classList.toggle('is-on', !!open);
    }

    opacityBtn.addEventListener('pointerdown', function (event) { event.stopPropagation(); });
    opacityBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      setOpen(pop.hidden);
    });
    pop.addEventListener('pointerdown', function (event) { event.stopPropagation(); });
    range.addEventListener('input', function () {
      var value = clamp(range.value, 35, 100);
      renderValue(value);
      bridge.setFloatOpacity(value, false);
    });
    range.addEventListener('change', function () {
      bridge.setFloatOpacity(clamp(range.value, 35, 100), true);
    });
    pop.querySelector('[data-opacity-reset]').addEventListener('click', function () {
      renderValue(100);
      bridge.setFloatOpacity(100, true);
    });
    pop.querySelector('[data-size-reset]').addEventListener('click', function () {
      bridge.resetFloat();
    });
    document.addEventListener('pointerdown', function (event) {
      if (pop.hidden) return;
      if (pop.contains(event.target) || opacityBtn.contains(event.target)) return;
      setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !pop.hidden) setOpen(false);
    });

    if (bridge.getFloatState) {
      bridge.getFloatState().then(function (state) {
        if (state && state.opacity) renderValue(state.opacity);
      }).catch(function () {});
    }

    /* 右下角缩放手柄：只在悬浮窗里出现，拖拽时按 CSS 尺寸同步给桌面壳。 */
    var grip = document.createElement('div');
    grip.className = 'desktop-float-resize';
    grip.title = '拖动调整大小；双击恢复默认';
    grip.setAttribute('aria-label', '拖动调整悬浮窗大小');
    document.body.appendChild(grip);

    var resizing = false;
    var startX = 0;
    var startY = 0;
    var startW = 0;
    var startH = 0;
    var targetW = 0;
    var targetH = 0;
    var frame = 0;

    function sendSize(commit) {
      if (!targetW || !targetH) return;
      bridge.resizeFloat(targetW, targetH, window.devicePixelRatio || 1, !!commit);
    }

    function flushSize() {
      frame = 0;
      sendSize(false);
    }

    grip.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      resizing = true;
      startX = event.screenX;
      startY = event.screenY;
      startW = window.innerWidth;
      startH = window.innerHeight;
      targetW = startW;
      targetH = startH;
      try { grip.setPointerCapture(event.pointerId); } catch (err) {}
      document.body.classList.add('is-float-resizing');
    });
    grip.addEventListener('pointermove', function (event) {
      if (!resizing) return;
      targetW = Math.max(300, Math.round(startW + event.screenX - startX));
      targetH = Math.max(260, Math.round(startH + event.screenY - startY));
      if (!frame) frame = requestAnimationFrame(flushSize);
    });
    function stopResize(event) {
      if (!resizing) return;
      resizing = false;
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      document.body.classList.remove('is-float-resizing');
      sendSize(true);
    }
    grip.addEventListener('pointerup', stopResize);
    grip.addEventListener('pointercancel', stopResize);
    grip.addEventListener('dblclick', function (event) {
      event.preventDefault();
      bridge.resetFloat();
    });
  }

  window.MOJ_FLOAT_CONTROLS = { init: init };
})();
