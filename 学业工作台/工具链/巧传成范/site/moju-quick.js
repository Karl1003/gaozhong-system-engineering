/* 巧传成范 · 直取层（V1.2.0）
   目标：手上的内容直接送到对应工具，不用先找面板再粘贴。
   1) 识别粘贴内容（算式 / 数值单位 / 英文单词 / JSON / 时间戳 / Base64 / 长文本），
      在命令面板顶部给出「直接用」结果预览，回车即出结果并写入对应面板；
   2) #<工具>=<内容> 深链接，可收藏、可分享；
   3) 切换工具时把当前工具写进 hash，刷新后回到同一处。
   边界：本文件只做识别、回填与 hash；计算、换算、查词、转换全部调用 app.js 与各模块的既有实现。 */
(function () {
  'use strict';

  var MAX_ITEMS = 3;
  var HASH_MAX = 300;

  function app() { return window.MOJ_APP || null; }
  function pick(sel, root) { return (root || document).querySelector(sel); }
  function clip(text, max) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (max && s.length > max) return s.slice(0, max - 1) + '…';
    return s;
  }
  function fire(el, type) {
    if (!el) return;
    var ev;
    try { ev = new Event(type, { bubbles: true }); } catch (err) {
      ev = document.createEvent('Event');
      ev.initEvent(type, true, true);
    }
    el.dispatchEvent(ev);
  }
  function setValue(sel, value) {
    var el = pick(sel);
    if (!el) return null;
    el.value = value;
    fire(el, 'input');
    return el;
  }
  function go(tool) {
    var api = app();
    return api ? api.navigate(tool) : false;
  }

  /* 启动时模块可能还没挂载：等到目标标签可用再点开，最多等约 3 秒 */
  function openTool(tool, then) {
    var tries = 0;
    var attempt = function () {
      var tab = pick('.tab[data-tool="' + tool + '"]');
      var ready = tab && !tab.hidden && tab.getAttribute('data-module-hidden') !== '1';
      if (ready) {
        tab.click();
        if (then) then();
        return;
      }
      tries += 1;
      if (tries < 20) setTimeout(attempt, 150);
    };
    attempt();
  }
  function later(fn) {
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { fn(); });
    else setTimeout(fn, 16);
  }
  /* 预览行只留六位有效数字，避免把 62.1371192237 这类尾巴塞满一行 */
  function brief(value) {
    if (typeof value !== 'number' || !isFinite(value)) return String(value);
    var abs = Math.abs(value);
    if (abs !== 0 && (abs >= 1e9 || abs < 1e-4)) return value.toExponential(4).replace(/\.?0+e/, 'e');
    var digits = abs >= 100 ? 4 : abs >= 1 ? 6 : 8;
    return String(Number(value.toFixed(digits)));
  }

  /* 「千米 km」→「千米」：结果行只要一个单位名，不要中英重复 */
  function shortLabel(label) {
    var text = String(label || '');
    if (/\s/.test(text) && /[\u4e00-\u9fa5]/.test(text)) return text.split(/\s+/)[0];
    return text;
  }

  /* ---------- 单位别名表：运行时用 MOJU_UNITS_FULL 现建，不另存一份数据 ---------- */
  var unitMap = null;
  var COLLOQUIAL = {
    '公里': 'km', '千米': 'km', '米': 'm', '厘米': 'cm', '毫米': 'mm', '英里': 'mi',
    '英尺': 'ft', '英寸': 'in', '海里': 'nmi', '码': 'yd',
    '千克': 'kg', '公斤': 'kg', '克': 'g', '毫克': 'mg', '斤': 'jin', '两': 'liang', '吨': 't', '磅': 'lb', '盎司': 'oz',
    '升': 'l', '毫升': 'ml', '立方米': 'm3',
    '秒': 's', '分钟': 'min', '小时': 'h', '天': 'd', '周': 'wk',
    '摄氏度': 'c', '华氏度': 'f', '开尔文': 'k',
    '焦': 'j', '千焦': 'kj', '卡': 'cal', '千卡': 'kcal', '瓦': 'w', '千瓦': 'kw',
    '帕': 'pa', '千帕': 'kpa', '安培': 'a', '伏特': 'v', '欧姆': 'ohm'
  };

  function pushAlias(map, token, entry) {
    if (!token) return;
    var list = map[token] || (map[token] = []);
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].cat === entry.cat && list[i].key === entry.key) return;
    }
    list.push(entry);
  }

  function buildUnitMap() {
    var full = window.MOJU_UNITS_FULL || {};
    var map = {};
    Object.keys(full).forEach(function (cat) {
      var units = (full[cat] && full[cat].units) || [];
      units.forEach(function (unit) {
        var entry = { cat: cat, key: unit.key, label: unit.display || unit.name || unit.key };
        var tokens = [unit.key, unit.name, unit.display].filter(Boolean).join(' ').split(/[\s/]+/);
        tokens.forEach(function (raw) {
          var token = String(raw || '').replace(/[（(].*?[)）]/g, '').replace(/[°º˚]/g, '').trim().toLowerCase();
          if (!token || token.length > 10) return;
          pushAlias(map, token, entry);
        });
      });
    });
    Object.keys(COLLOQUIAL).forEach(function (word) {
      var want = COLLOQUIAL[word];
      Object.keys(full).forEach(function (cat) {
        var units = (full[cat] && full[cat].units) || [];
        units.forEach(function (unit) {
          if (unit.key !== want) return;
          pushAlias(map, word, { cat: cat, key: unit.key, label: unit.display || unit.name || unit.key });
        });
      });
    });
    unitMap = map;
  }

  function findUnit(token) {
    if (!unitMap) buildUnitMap();
    var t = String(token || '').replace(/[°º˚]/g, '').trim().toLowerCase();
    return unitMap[t] || null;
  }

  var NUM = '([-+]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][-+]?\\d+)?)';
  var UNIT = '([^\\s\\d]{1,10})';
  var RE_UNIT_PAIR = new RegExp('^' + NUM + '\\s*' + UNIT + '\\s*(?:→|->|=>|=|to|in|成|换成|转成|转为)\\s*' + UNIT + '$');
  var RE_UNIT_SPACE = new RegExp('^' + NUM + '\\s*' + UNIT + '\\s+' + UNIT + '$');
  var RE_UNIT_ONLY = new RegExp('^' + NUM + '\\s*' + UNIT + '$');

  function pickPair(fromToken, toToken) {
    var from = findUnit(fromToken);
    if (!from || !from.length) return null;
    if (!toToken) {
      var hit = from[0];
      var config = (window.MOJU_UNITS_FULL || {})[hit.cat] || {};
      var target = (config.defaults || []).filter(function (key) { return key !== hit.key; })[0];
      if (!target) return null;
      var label = target;
      (config.units || []).forEach(function (unit) { if (unit.key === target) label = unit.display || unit.name; });
      return { cat: hit.cat, from: hit.key, to: target, fromLabel: hit.label, toLabel: label };
    }
    var to = findUnit(toToken);
    if (!to || !to.length) return null;
    for (var i = 0; i < from.length; i += 1) {
      for (var j = 0; j < to.length; j += 1) {
        if (from[i].cat === to[j].cat && from[i].key !== to[j].key) {
          return { cat: from[i].cat, from: from[i].key, to: to[j].key, fromLabel: from[i].label, toLabel: to[j].label };
        }
      }
    }
    return null;
  }

  /* ---------- 识别 ---------- */
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function stamp(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function b64Text(raw) {
    try {
      var bin = atob(raw);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      var out = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      if (!out.trim()) return null;
      var printable = out.replace(/[\s\S]/g, function (ch) { return /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/.test(ch) ? '' : ch; });
      return printable.length / out.length > 0.92 ? out : null;
    } catch (err) {
      return null;
    }
  }

  function calcItem(text) {
    var api = app();
    if (!api || !api.calcProbe) return null;
    var src = clip(text, 90);
    if (!/\d/.test(src)) return null;
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(src)) return null;
    if (!/^[\w\s+\-*/^().,%π√]+$/.test(src)) return null;
    if (!/[+\-*/^()%√]|sqrt|sin|cos|tan|log|ln|exp|abs|round|floor|ceil|fact|gcd|lcm|ncr|npr/i.test(src)) return null;
    if (/^[a-z\s]+$/i.test(src)) return null;
    var probe;
    try { probe = api.calcProbe(src); } catch (err) { return null; }
    if (!probe || !probe.ok) return null;
    return {
      name: src,
      preview: '= ' + (probe.text.length > 14 ? brief(probe.value) : probe.text),
      kind: '计算',
      run: function () { runCalc(src); syncHash('calc', src); }
    };
  }

  function unitItem(text) {
    var src = clip(text, 60);
    var m = RE_UNIT_PAIR.exec(src) || RE_UNIT_SPACE.exec(src);
    var value;
    var pair;
    if (m) {
      value = parseFloat(m[1]);
      pair = pickPair(m[2], m[3]);
    } else {
      var single = RE_UNIT_ONLY.exec(src);
      if (!single) return null;
      value = parseFloat(single[1]);
      pair = pickPair(single[2], '');
    }
    if (!pair || !isFinite(value)) return null;
    var api = app();
    if (!api || !api.convert) return null;
    var result;
    try { result = api.convert(value, pair.cat, pair.from, pair.to); } catch (err) { return null; }
    if (typeof result !== 'number' || !isFinite(result)) return null;
    var fromLabel = shortLabel(pair.fromLabel);
    var toLabel = shortLabel(pair.toLabel);
    return {
      name: brief(value) + ' ' + fromLabel + ' → ' + toLabel,
      preview: '= ' + brief(result) + ' ' + toLabel,
      kind: '换算',
      run: function () {
        runUnit(value, pair.cat, pair.from, pair.to);
        syncHash('unit', String(value) + '|' + pair.cat + '|' + pair.from + '|' + pair.to);
      }
    };
  }

  function wordItem(text) {
    var src = text.trim();
    if (!/^[A-Za-z][A-Za-z'’-]{1,23}$/.test(src)) return null;
    if (/^(sqrt|sin|cos|tan|log|ln|pi|e|exp|abs|round|floor|ceil|fact|gcd|lcm|ans)$/i.test(src)) return null;
    var words = window.MOJ_WORDS;
    if (!words || !words.peek) {
      return {
        name: src,
        preview: '打开词句镜查询（词库按需载入）',
        kind: '查词',
        run: function () { runWords(src); syncHash('words', src); }
      };
    }
    var hit;
    try { hit = words.peek(src); } catch (err) { return null; }
    if (!hit) return null;
    var meta = [hit.def, hit.ipa ? '/' + hit.ipa.replace(/^\/|\/$/g, '') + '/' : ''].filter(Boolean).join(' ');
    return {
      name: hit.key + (hit.restored ? '（' + clip(src, 20) + ' 词形还原）' : ''),
      preview: clip(meta || '词库命中', 60),
      kind: '查词',
      run: function () { runWords(src); syncHash('words', src); }
    };
  }

  function jsonItem(text) {
    var src = String(text || '').trim();
    if (!/^[\[{]/.test(src) || src.length < 2) return null;
    var data;
    try { data = JSON.parse(src); } catch (err) { return null; }
    var shape;
    if (Array.isArray(data)) shape = data.length + ' 项';
    else if (data && typeof data === 'object') shape = Object.keys(data).length + ' 个键';
    else shape = '单个值';
    var lines = 0;
    try { lines = JSON.stringify(data, null, 2).split('\n').length; } catch (err) { lines = 0; }
    return {
      name: clip(src, 60),
      preview: 'JSON ' + shape + (lines ? ' · ' + lines + ' 行' : ''),
      kind: '格式化',
      run: function () { runJson(src); }
    };
  }

  function tsItem(text) {
    var src = text.trim();
    if (!/^\d{10}$/.test(src) && !/^\d{13}$/.test(src)) return null;
    var ms = src.length === 13 ? Number(src) : Number(src) * 1000;
    var d = new Date(ms);
    if (isNaN(d.getTime())) return null;
    return {
      name: src,
      preview: stamp(d) + ' · 本机时区',
      kind: '时间',
      run: function () { runConvert('ts2date', src); syncHash('convert', 'ts2date|' + src); }
    };
  }

  function b64Item(text) {
    var src = text.trim();
    if (src.length < 8 || src.length % 4 !== 0) return null;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(src)) return null;
    var decoded = b64Text(src);
    if (!decoded || decoded.length < 2) return null;
    return {
      name: 'Base64 · ' + src.length + ' 字符',
      preview: clip(decoded, 60),
      kind: '解码',
      run: function () { runConvert('b64dec', src); syncHash('convert', 'b64dec|' + src); }
    };
  }

  function textItem(text) {
    if (String(text || '').length < 24 && String(text || '').indexOf('\n') === -1) return null;
    var chars = text.length;
    var han = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    var latin = (text.match(/[A-Za-z][A-Za-z'’-]*/g) || []).length;
    var lines = text.split('\n').length;
    return {
      name: clip(text.split('\n')[0], 46) || '文本',
      preview: chars + ' 字符 · ' + lines + ' 行 · 汉字 ' + han + ' · 英文词 ' + latin,
      kind: '统计',
      run: function () { runText(text); }
    };
  }

  /* 目标面板被模块编排停用时不再推荐，避免「认得出却打不开」 */
  function toolReady(tool) {
    var tab = pick('.tab[data-tool="' + tool + '"]');
    return !!tab && tab.getAttribute('data-module-hidden') !== '1';
  }

  var TOOL_OF_KIND = {
    '计算': 'calc', '换算': 'unit', '查词': 'words',
    '格式化': 'convert', '时间': 'convert', '解码': 'convert', '统计': 'text'
  };

  function detect(text) {
    var raw = String(text == null ? '' : text);
    var trimmed = raw.trim();
    if (trimmed.length < 2) return [];
    var out = [];
    [calcItem, unitItem, wordItem, jsonItem, tsItem, b64Item].forEach(function (maker) {
      if (out.length >= MAX_ITEMS) return;
      var item;
      try { item = maker(raw); } catch (err) { item = null; }
      if (!item) return;
      item.tool = TOOL_OF_KIND[item.kind] || '';
      if (item.tool && !toolReady(item.tool)) return;
      item.id = 'quick-' + out.length + '-' + item.kind;
      item.isQuick = true;
      item.keywords = '';
      if (!item.preview) item.preview = '';
      out.push(item);
    });
    /* 字数统计只做兜底：已经有更具体的认法时不再重复占一行 */
    if (!out.length) {
      var fallback = null;
      try { fallback = textItem(raw); } catch (err) { fallback = null; }
      if (fallback && toolReady('text')) {
        fallback.tool = 'text';
        fallback.id = 'quick-0-统计';
        fallback.isQuick = true;
        fallback.keywords = '';
        out.push(fallback);
      }
    }
    return out;
  }

  /* ---------- 回填 ---------- */
  function runCalc(src) {
    var api = app();
    if (!api || !api.calc) return;
    openTool('calc', function () { later(function () { api.calc(src); }); });
  }

  function runUnit(value, cat, from, to) {
    var api = app();
    if (!api || !api.unitApply) return;
    openTool('unit', function () { later(function () { api.unitApply(value, cat, from, to); }); });
  }

  function runWords(word) {
    var finish = function () {
      setValue('#wordsInput', word);
      var words = window.MOJ_WORDS;
      if (!words) return;
      later(function () {
        if (words.analyze) words.analyze();
        else if (words.focusInput) words.focusInput();
      });
    };
    openTool('words', function () {
      setValue('#wordsInput', word);
      if (window.MOJ_WORDS || !(window.MOJU_LAZY && typeof window.MOJU_LAZY.ensure === 'function')) {
        finish();
        return;
      }
      window.MOJU_LAZY.ensure('words').then(finish).catch(function () {});
    });
  }

  function runConvert(type, value) {
    openTool('convert', function () {
      var modeBtn = pick('#formatMode [data-format-mode="convert"]');
      if (modeBtn) modeBtn.click();
      var select = pick('#convType');
      if (select && type) { select.value = type; fire(select, 'change'); }
      setValue('#convInput', value);
      later(function () {
        var run = pick('#convRun');
        if (run) run.click();
      });
    });
  }

  function runJson(text) {
    openTool('convert', function () {
      var modeBtn = pick('#formatMode [data-format-mode="data"]');
      if (modeBtn) modeBtn.click();
      setValue('#jsonInput', text);
      later(function () {
        var fmt = pick('#jsonFormat');
        if (fmt) fmt.click();
      });
    });
  }

  function runText(text) {
    openTool('text', function () {
      var area = setValue('#textInput', text);
      if (area) area.focus();
      syncHash('text', text);
    });
  }

  /* ---------- 深链接 ---------- */
  function hashFor(tool, payload) {
    var base = '#' + tool;
    if (!payload) return base;
    var encoded = '=' + encodeURIComponent(payload);
    return encoded.length > HASH_MAX + 8 ? base : base + encoded;
  }

  function syncHash(tool, payload) {
    if (!tool || !window.history || !history.replaceState) return;
    var next = hashFor(tool, payload);
    if (location.hash === next) return;
    try { history.replaceState(null, '', location.pathname + location.search + next); } catch (err) { /* 跳过 */ }
  }

  var HASH_RUNNERS = {
    calc: function (payload) { runCalc(payload); return true; },
    words: function (payload) { runWords(payload); return true; },
    text: function (payload) { runText(payload); return true; },
    unit: function (payload) {
      var parts = String(payload || '').split('|');
      var value = parseFloat(parts[0]);
      if (parts.length < 4 || !isFinite(value)) return false;
      runUnit(value, parts[1], parts[2], parts[3]);
      return true;
    },
    convert: function (payload) {
      var mark = String(payload || '').indexOf('|');
      var type = mark === -1 ? 'b64dec' : payload.slice(0, mark);
      var value = mark === -1 ? '' : payload.slice(mark + 1);
      if (!value) return false;
      runConvert(type, value);
      return true;
    }
  };

  function applyHash() {
    var raw = String(location.hash || '').replace(/^#/, '');
    if (!raw) return false;
    var mark = raw.indexOf('=');
    var tool = mark === -1 ? raw : raw.slice(0, mark);
    var payload = '';
    if (mark !== -1) {
      try { payload = decodeURIComponent(raw.slice(mark + 1)); } catch (err) { payload = ''; }
    }
    if (!/^[a-z]+$/.test(tool)) return false;
    var runner = HASH_RUNNERS[tool];
    if (runner && payload && runner(payload)) return true;
    return go(tool);
  }

  /* 切换工具时把位置写进 hash；程序内回填的具体内容由各 run 自行写入 */
  document.addEventListener('click', function (event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.classList && node.classList.contains('tab') && node.getAttribute && node.getAttribute('data-tool')) {
        var tool = node.getAttribute('data-tool');
        var current = String(location.hash || '').replace(/^#/, '');
        var currentTool = current.split('=')[0];
        /* 内容型深链接正在生效时保留内容，不被「只记工具」覆盖 */
        if (currentTool === tool && current.indexOf('=') !== -1) return;
        syncHash(tool, '');
        return;
      }
      node = node.parentNode;
    }
  }, true);

  /* 地址栏里换 hash（粘贴链接、前进后退）时同样生效 */
  window.addEventListener('hashchange', function () {
    if (String(location.hash || '').replace(/^#/, '')) applyHash();
  });

  window.MOJ_QUICK = {
    detect: detect,
    hashFor: hashFor,
    syncHash: syncHash,
    applyHash: applyHash,
    run: {
      calc: runCalc,
      unit: runUnit,
      words: runWords,
      convert: runConvert,
      json: runJson,
      text: runText
    }
  };
})();
