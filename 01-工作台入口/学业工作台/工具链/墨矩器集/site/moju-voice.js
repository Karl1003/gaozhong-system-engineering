/* 墨矩器集 · 共用语音听写层
 * 只做浏览器 SpeechRecognition 的薄封装：不下载模型、不向站点上传音频；
 * 浏览器是否可用、是否走在线识别由浏览器与系统决定，失败时明确提示。
 */
(function () {
  'use strict';

  var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var instances = [];

  function supported() {
    return !!Ctor;
  }

  function attach(config) {
    var button = config.button;
    var input = config.input;
    if (!button || !input) return null;

    var lang = config.lang || 'en-US';
    var listening = false;
    var starting = false;
    var recognition = null;
    var idleText = config.idleText || '语音输入';
    var busyText = config.busyText || '停止听写';

    function emit(state, message) {
      if (typeof config.onStatus === 'function') config.onStatus(state, message || '');
    }

    function render(state) {
      button.classList.toggle('is-recording', state === 'listening');
      button.classList.toggle('is-starting', state === 'starting');
      button.setAttribute('aria-pressed', state === 'listening' ? 'true' : 'false');
      if (state === 'listening') button.textContent = busyText;
      else if (state === 'starting') button.textContent = '等待授权…';
      else button.textContent = idleText;
      button.title = state === 'listening'
        ? '再次点击停止听写'
        : '用麦克风听写，识别结果写入输入框';
    }

    function appendTranscript(text) {
      var value = String(text || '').replace(/\s+/g, ' ').trim();
      if (!value) return;
      var current = input.value || '';
      var separator = config.separator;
      if (separator == null) separator = /^zh/i.test(lang) ? '' : ' ';
      if (current && !/[\s\n]$/.test(current)) current += separator;
      input.value = current + value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
      if (typeof config.onText === 'function') config.onText(value);
    }

    function stop() {
      if (!recognition) return;
      try { recognition.stop(); } catch (error) { /* ignore */ }
    }

    function fail(message) {
      listening = false;
      starting = false;
      recognition = null;
      render('idle');
      emit('error', message);
    }

    function start() {
      if (!Ctor) {
        fail('当前浏览器不支持语音听写；请改用键盘输入或文件导入。');
        return;
      }
      if (listening || starting) {
        stop();
        return;
      }
      starting = true;
      render('starting');
      emit('starting', '正在请求麦克风权限…');
      var rec;
      try {
        rec = new Ctor();
      } catch (error) {
        fail('语音听写启动失败；可改用键盘或文件导入。');
        return;
      }
      recognition = rec;
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = function () {
        starting = false;
        listening = true;
        render('listening');
        emit('listening', '正在听写；再次点击按钮停止。');
      };

      rec.onresult = function (event) {
        var finalText = '';
        for (var index = event.resultIndex; index < event.results.length; index += 1) {
          var result = event.results[index];
          if (result.isFinal) finalText += result[0].transcript || '';
        }
        if (finalText) appendTranscript(finalText);
      };

      rec.onerror = function (event) {
        var code = event && event.error ? event.error : 'unknown';
        var message = '语音听写失败，请改用键盘或文件导入。';
        if (code === 'not-allowed' || code === 'service-not-allowed') message = '麦克风权限被拒绝；请在浏览器地址栏允许麦克风后重试。';
        else if (code === 'no-speech') message = '没有听到语音；请靠近麦克风再说一次。';
        else if (code === 'audio-capture') message = '没有检测到可用麦克风。';
        else if (code === 'network') message = '语音识别服务连接失败；可改用键盘或文件导入。';
        fail(message);
      };

      rec.onend = function () {
        if (!listening && !starting) return;
        listening = false;
        starting = false;
        recognition = null;
        render('idle');
        emit('idle', '听写已停止。');
      };

      try {
        rec.start();
      } catch (error) {
        fail('语音听写启动失败；可改用键盘或文件导入。');
      }
    }

    button.addEventListener('click', start);
    render('idle');
    if (!Ctor) {
      button.title = '当前浏览器不支持语音听写；仍可键盘输入或文件导入';
    }
    var api = {
      stop: stop,
      supported: supported,
      listening: function () { return listening; }
    };
    instances.push(api);
    return api;
  }

  function stopAll() {
    instances.forEach(function (item) { try { item.stop(); } catch (error) { /* ignore */ } });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAll();
  });

  window.MOJ_VOICE = {
    supported: supported,
    attach: attach,
    stopAll: stopAll
  };
}());
