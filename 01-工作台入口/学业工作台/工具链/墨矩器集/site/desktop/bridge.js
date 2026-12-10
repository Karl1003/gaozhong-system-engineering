/* 墨矩器集桌面桥：由桌面壳在页面脚本前注入。
   网页只通过 window.mojuDesktop 调用；浏览器里不存在这个对象。 */
(function () {
  'use strict';
  if (window.mojuDesktop && window.mojuDesktop.available) return;
  if (!(window.chrome && window.chrome.webview)) return;

  var seq = 0;
  var pending = {};
  var handlers = { pomo: [], cmd: [], config: [], clip: [], panel: [], appearance: [] };

  function post(type, payload) {
    var data = { type: type };
    if (payload) {
      for (var key in payload) {
        if (Object.prototype.hasOwnProperty.call(payload, key)) data[key] = payload[key];
      }
    }
    try { window.chrome.webview.postMessage(data); } catch (err) {}
  }

  function call(type, payload) {
    return new Promise(function (resolve, reject) {
      var id = ++seq;
      var timer = setTimeout(function () {
        if (pending[id]) {
          delete pending[id];
          reject(new Error('桌面桥响应超时'));
        }
      }, 4000);
      pending[id] = {
        resolve: function (value) { clearTimeout(timer); resolve(value); },
        reject: function (error) { clearTimeout(timer); reject(error); }
      };
      var data = { id: id };
      if (payload) {
        for (var key in payload) {
          if (Object.prototype.hasOwnProperty.call(payload, key)) data[key] = payload[key];
        }
      }
      post(type, data);
    });
  }

  function listen(list, fn) {
    if (typeof fn !== 'function') return function () {};
    list.push(fn);
    return function () {
      var index = list.indexOf(fn);
      if (index >= 0) list.splice(index, 1);
    };
  }

  window.chrome.webview.addEventListener('message', function (event) {
    var data = event.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (err) { return; }
    }
    if (!data || !data.type) return;
    if (data.type === 'reply' && data.id && pending[data.id]) {
      var item = pending[data.id];
      delete pending[data.id];
      if (data.ok) item.resolve(data.data);
      else item.reject(new Error(data.error || '桌面桥调用失败'));
      return;
    }
    if (data.type === 'pomo-state') {
      handlers.pomo.forEach(function (fn) { try { fn(data.data); } catch (err) {} });
      return;
    }
    if (data.type === 'pomo-command') {
      handlers.cmd.forEach(function (fn) { try { fn(data.command); } catch (err) {} });
      return;
    }
    if (data.type === 'pomo-config') {
      handlers.config.forEach(function (fn) {
        try { fn({ focus: data.focus, rest: data.rest }); } catch (err) {}
      });
      return;
    }
    if (data.type === 'appearance') {
      handlers.appearance.forEach(function (fn) { try { fn(data.colors || {}); } catch (err) {} });
      return;
    }
    if (data.type === 'clipboard-text') {
      handlers.clip.forEach(function (fn) {
        try { fn(data.text, { hotkey: !!data.hotkey }); } catch (err) {}
      });
      return;
    }
    if (data.type === 'show-panel') {
      handlers.panel.forEach(function (fn) { try { fn(data.panel); } catch (err) {} });
    }
  });

  window.mojuDesktop = {
    available: true,
    platform: 'win32',
    openFloat: function (panel) { return call('open-float', { panel: panel }); },
    closeSelf: function () { post('close-self'); },
    togglePin: function () { return call('toggle-pin'); },
    isPinned: function () { return call('is-pinned'); },
    showMain: function (panel) { post('show-main', { panel: panel || '' }); },
    readClipboard: function () { return call('clipboard-read'); },
    writeClipboard: function (text) { return call('clipboard-write', { text: String(text == null ? '' : text) }); },
    notify: function (title, body) { post('notify', { title: title || '墨矩器集', body: body || '' }); },
    moveWindow: function (dx, dy) { post('move-window', { dx: dx || 0, dy: dy || 0 }); },
    getFloatState: function () { return call('float-state'); },
    setFloatOpacity: function (value, commit) { post('float-opacity', { value: Number(value) || 100, commit: !!commit }); },
    resizeFloat: function (width, height, scale, commit) {
      post('float-resize', {
        width: Number(width) || 0,
        height: Number(height) || 0,
        scale: Number(scale) || 1,
        commit: !!commit
      });
    },
    resetFloat: function () { post('float-reset'); },
    publishPomodoro: function (state) { post('pomo-state', { data: state || null }); },
    getPomodoro: function () { return call('pomo-get'); },
    sendPomodoroCommand: function (command) { post('pomo-command', { command: command || 'toggle' }); },
    sendPomodoroConfig: function (focus, rest) { post('pomo-config', { focus: focus, rest: rest }); },
    onPomodoroState: function (fn) { return listen(handlers.pomo, fn); },
    onPomodoroCommand: function (fn) { return listen(handlers.cmd, fn); },
    onPomodoroConfig: function (fn) { return listen(handlers.config, fn); },
    publishAppearance: function (colors) { post('appearance', colors || {}); },
    onAppearance: function (fn) { return listen(handlers.appearance, fn); },
    onClipboardText: function (fn) { return listen(handlers.clip, fn); },
    onShowPanel: function (fn) { return listen(handlers.panel, fn); }
  };
})();
