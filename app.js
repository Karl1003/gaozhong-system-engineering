/* 巧传成范 · 纯前端，无依赖 · MoJu */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- 本机档案：同一浏览器内分人使用，数据互不干扰 ---------- */
  var PROFILE_INDEX_KEY = 'ut.profiles.v1';
  var PROFILE_ACTIVE_KEY = 'ut.activeProfile.v1';
  var PROFILE_MAX_NAME = 12;

  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 忽略隐私模式限制 */ }
  }

  function writeJSONIfChanged(key, value) {
    try {
      var next = JSON.stringify(value);
      if (localStorage.getItem(key) !== next) localStorage.setItem(key, next);
    } catch (e) { /* 忽略隐私模式限制 */ }
  }

  function profileId() {
    return 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36);
  }

  function cleanProfileName(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/\s+/g, ' ').trim().slice(0, PROFILE_MAX_NAME);
  }

  function normalizeProfiles(list) {
    var seen = {};
    var clean = [];
    (Array.isArray(list) ? list : []).forEach(function (item) {
      if (!item || typeof item.id !== 'string') return;
      var id = item.id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
      if (!id || seen[id]) return;
      seen[id] = true;
      clean.push({
        id: id,
        name: cleanProfileName(item.name) || '未命名档案',
        created: Number(item.created) || Date.now()
      });
    });
    if (!clean.some(function (item) { return item.id === 'default'; })) {
      clean.unshift({ id: 'default', name: '我的档案', created: Date.now() });
    }
    return clean;
  }

  var profiles = normalizeProfiles(readJSON(PROFILE_INDEX_KEY, []));
  var activeProfileId = readJSON(PROFILE_ACTIVE_KEY, 'default');
  if (!profiles.some(function (item) { return item.id === activeProfileId; })) activeProfileId = 'default';
  writeJSONIfChanged(PROFILE_INDEX_KEY, profiles);
  writeJSONIfChanged(PROFILE_ACTIVE_KEY, activeProfileId);

  function activeProfile() {
    return profiles.filter(function (item) { return item.id === activeProfileId; })[0] || profiles[0];
  }

  function profilePrefix(id) {
    return id === 'default' ? '' : 'ut.p.' + id + '.';
  }

  function isGlobalStoreKey(key) {
    return key === PROFILE_INDEX_KEY || key === PROFILE_ACTIVE_KEY || key === 'ut.theme';
  }

  var store = {
    get: function (key, fallback) {
      var target = isGlobalStoreKey(key) ? key : profilePrefix(activeProfileId) + key;
      return readJSON(target, fallback);
    },
    set: function (key, value) {
      var target = isGlobalStoreKey(key) ? key : profilePrefix(activeProfileId) + key;
      writeJSON(target, value);
    }
  };

  /* ---------- 备考标记：公式 / 模型共用一份本机数据 ---------- */
  var STUDY_MARKS_KEY = 'ut.studyMarks';
  var STUDY_MARK_LABELS = {
    basic: '基础级', mid: '进阶级', hard: '压轴级',
    write: '默写级', read: '理解级'
  };

  function studyMarkAll() {
    var raw = store.get(STUDY_MARKS_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function studyMarkGet(scope, id) {
    var all = studyMarkAll();
    return (all[scope] && all[scope][id]) || {};
  }

  function studyMarkToggle(scope, id, field, value) {
    var all = studyMarkAll();
    if (!all[scope]) all[scope] = {};
    var record = all[scope][id] || {};
    if (record[field] === value) delete record[field];
    else record[field] = value;
    if (!record.level && !record.use) delete all[scope][id];
    else all[scope][id] = record;
    store.set(STUDY_MARKS_KEY, all);
    return record;
  }

  function studyMarkClear(scope, id) {
    var all = studyMarkAll();
    if (!all[scope] || !all[scope][id]) return;
    delete all[scope][id];
    if (!Object.keys(all[scope]).length) delete all[scope];
    store.set(STUDY_MARKS_KEY, all);
  }

  function studyMarkChip(scope, id, field, value, label, current) {
    var on = current === value;
    return '<button class="chip study-mark-chip' + (on ? ' is-on' : '') + '" type="button"' +
      ' data-study-scope="' + resEsc(scope) + '" data-study-id="' + resEsc(id) + '"' +
      ' data-study-field="' + resEsc(field) + '" data-study-value="' + resEsc(value) + '"' +
      ' aria-pressed="' + (on ? 'true' : 'false') + '">' + resEsc(label) + '</button>';
  }

  function studyMarkText(mark) {
    var parts = [];
    if (mark.level && STUDY_MARK_LABELS[mark.level]) parts.push(STUDY_MARK_LABELS[mark.level]);
    if (mark.use && STUDY_MARK_LABELS[mark.use]) parts.push(STUDY_MARK_LABELS[mark.use]);
    return parts.join(' · ');
  }

  /* ---------- 主题 ---------- */
  var themeToggle = $('#themeToggle');
  var savedTheme = store.get('ut.theme', null);
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  themeToggle.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    store.set('ut.theme', next);
    applyCurrentPalette();
  });

  /* ---------- 外观：双主色拼色 + 点缀色 ---------- */
  var APPEARANCE_SCHEMES = [
    { id: 'mist-amber', name: '雾青 · 琥珀', primary: '#1f766e', secondary: '#a9773c', accent: '#c2634e' },
    { id: 'indigo-coral', name: '靛蓝 · 珊瑚', primary: '#3b5f9e', secondary: '#b85f5d', accent: '#d1a144' },
    { id: 'wisteria-lime', name: '紫藤 · 青柠', primary: '#6d5595', secondary: '#829047', accent: '#c77a58' },
    { id: 'berry-turquoise', name: '莓红 · 松石', primary: '#9c536b', secondary: '#3f7f7c', accent: '#d1a24a' },
    { id: 'terracotta-lake', name: '陶土 · 湖蓝', primary: '#a46048', secondary: '#3c7082', accent: '#d3a64d' },
    { id: 'amber-ink', name: '琥珀 · 墨紫', primary: '#96703b', secondary: '#5f537f', accent: '#c66750' },
    { id: 'pine-apricot', name: '松绿 · 杏粉', primary: '#456f58', secondary: '#b97a6d', accent: '#d4ae5d' },
    { id: 'lake-sand', name: '湖蓝 · 橙砂', primary: '#2f6b80', secondary: '#b47446', accent: '#d2a24b' }
  ];
  var DEFAULT_SCHEME_ID = 'mist-amber';
  var ACCENT_VARS = [
    '--bg', '--bg-soft', '--card', '--card-solid', '--text', '--text-soft',
    '--border', '--border-strong', '--primary', '--primary-soft', '--primary-deep',
    '--primary-fill', '--primary-fill-deep', '--primary-fill-end', '--on-primary',
    '--secondary', '--secondary-soft', '--secondary-deep', '--secondary-fill', '--secondary-fill-deep',
    '--signal', '--signal-soft', '--signal-deep', '--signal-fill', '--signal-fill-deep',
    '--hero-bg', '--hero-mid', '--hero-text', '--hero-soft', '--hero-line', '--hero-accent',
    '--hero-glow-a', '--hero-glow-b', '--screen', '--shadow',
    '--ambient-a', '--ambient-b', '--ambient-c'
  ];
  var appearanceState = null;

  function normalizeHex(value) {
    if (typeof value !== 'string') return null;
    var text = value.trim();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(text)) return null;
    if (text.length === 4) {
      text = '#' + text[1] + text[1] + text[2] + text[2] + text[3] + text[3];
    }
    return text.toLowerCase();
  }

  function hexToRgb(hex) {
    var clean = normalizeHex(hex);
    if (!clean) return null;
    return {
      r: parseInt(clean.slice(1, 3), 16) / 255,
      g: parseInt(clean.slice(3, 5), 16) / 255,
      b: parseInt(clean.slice(5, 7), 16) / 255
    };
  }

  function rgbToHsl(rgb) {
    var max = Math.max(rgb.r, rgb.g, rgb.b);
    var min = Math.min(rgb.r, rgb.g, rgb.b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    var d = max - min;
    if (d > 0.0001) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rgb.r) h = ((rgb.g - rgb.b) / d + (rgb.g < rgb.b ? 6 : 0)) / 6;
      else if (max === rgb.g) h = ((rgb.b - rgb.r) / d + 2) / 6;
      else h = ((rgb.r - rgb.g) / d + 4) / 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }

  function hsl(h, s, l) {
    return 'hsl(' + Math.round((h + 360) % 360) + ', ' + Math.round(s) + '%, ' + Math.round(l) + '%)';
  }

  function hsla(h, s, l, a) {
    return 'hsla(' + Math.round((h + 360) % 360) + ', ' + Math.round(s) + '%, ' + Math.round(l) + '%, ' + a + ')';
  }

  function hslToHex(h, s, l) {
    var sat = Math.max(0, Math.min(100, s)) / 100;
    var light = Math.max(0, Math.min(100, l)) / 100;
    var chroma = (1 - Math.abs(2 * light - 1)) * sat;
    var x = chroma * (1 - Math.abs(((h + 360) % 360 / 60) % 2 - 1));
    var m = light - chroma / 2;
    var rgb;
    var hh = ((h + 360) % 360);
    if (hh < 60) rgb = [chroma, x, 0];
    else if (hh < 120) rgb = [x, chroma, 0];
    else if (hh < 180) rgb = [0, chroma, x];
    else if (hh < 240) rgb = [0, x, chroma];
    else if (hh < 300) rgb = [x, 0, chroma];
    else rgb = [chroma, 0, x];
    return '#' + rgb.map(function (value) {
      var channel = Math.round((value + m) * 255);
      return (channel < 16 ? '0' : '') + channel.toString(16);
    }).join('');
  }

  function schemeById(id) {
    return APPEARANCE_SCHEMES.filter(function (item) { return item.id === id; })[0] || null;
  }

  function schemePalette(scheme) {
    return {
      primary: scheme.primary,
      secondary: scheme.secondary,
      accent: scheme.accent,
      schemeId: scheme.id,
      name: scheme.name
    };
  }

  function defaultPalette() {
    return schemePalette(schemeById(DEFAULT_SCHEME_ID) || APPEARANCE_SCHEMES[0]);
  }

  function legacyPalette(primaryHex) {
    var matched = APPEARANCE_SCHEMES.filter(function (item) { return item.primary === primaryHex; })[0];
    if (matched) return schemePalette(matched);
    var hslValue = rgbToHsl(hexToRgb(primaryHex));
    var hue = hslValue.s < 6 ? 174 : hslValue.h;
    var secondary = hslToHex((hue + 150) % 360, Math.max(30, Math.min(52, hslValue.s || 38)), 38);
    var accent = hslToHex((hue + 28) % 360, 48, 42);
    return { primary: primaryHex, secondary: secondary, accent: accent, schemeId: 'custom', name: '自定义' };
  }

  function applyPalette(palette) {
    var root = document.documentElement;
    var primary = normalizeHex(palette && palette.primary);
    var secondary = normalizeHex(palette && palette.secondary);
    var accent = normalizeHex(palette && palette.accent);
    if (!primary) {
      palette = defaultPalette();
      primary = normalizeHex(palette.primary);
      secondary = normalizeHex(palette.secondary);
      accent = normalizeHex(palette.accent);
    }
    if (!secondary) {
      var fallback = legacyPalette(primary);
      secondary = normalizeHex(fallback.secondary);
      accent = accent || normalizeHex(fallback.accent);
    }
    if (!accent) {
      var primaryHsl = rgbToHsl(hexToRgb(primary));
      accent = hslToHex(((primaryHsl.s < 6 ? 174 : primaryHsl.h) + 28) % 360, 48, 42);
    }
    var primaryColor = rgbToHsl(hexToRgb(primary));
    var secondaryColor = rgbToHsl(hexToRgb(secondary));
    var accentColor = rgbToHsl(hexToRgb(accent));
    var pHue = primaryColor.s < 6 ? 174 : primaryColor.h;
    var sHue = secondaryColor.s < 6 ? (pHue + 150) % 360 : secondaryColor.h;
    var aHue = accentColor.s < 6 ? (sHue + 24) % 360 : accentColor.h;
    var pSat = Math.max(18, Math.min(66, primaryColor.s || 26));
    var sSat = Math.max(20, Math.min(58, secondaryColor.s || 38));
    var aSat = Math.max(28, Math.min(64, accentColor.s || 46));
    var neutralSat = Math.max(7, Math.min(18, pSat * 0.26));
    var dark = root.getAttribute('data-theme') === 'dark';
    var vars = dark ? {
      bg: hsl(pHue, neutralSat, 6),
      bgSoft: hsl(pHue, neutralSat, 9.5),
      card: hsl(pHue, neutralSat, 10.5),
      cardSolid: hsl(pHue, neutralSat, 13),
      text: hsl(pHue, 12, 88),
      textSoft: hsl(pHue, 10, 66),
      border: hsl(pHue, 15, 26),
      borderStrong: hsl(pHue, 18, 38),
      primary: hsl(pHue, pSat, 68),
      primarySoft: hsla(pHue, pSat, 64, 0.14),
      primaryDeep: hsl(pHue, pSat, 82),
      primaryFill: hsl(pHue, Math.min(52, pSat), 31),
      primaryFillDeep: hsl(pHue, Math.min(46, pSat), 24),
      primaryFillEnd: hsl(pHue, Math.min(38, pSat), 17),
      secondary: hsl(sHue, sSat, 68),
      secondarySoft: hsla(sHue, sSat, 60, 0.14),
      secondaryDeep: hsl(sHue, sSat, 82),
      secondaryFill: hsl(sHue, Math.min(50, sSat), 30),
      secondaryFillDeep: hsl(sHue, Math.min(44, sSat), 23),
      onPrimary: '#f3faf7',
      signal: hsl(aHue, 46, 70),
      signalSoft: hsla(aHue, 46, 64, 0.14),
      signalDeep: hsl(aHue, 48, 80),
      signalFill: hsl(aHue, 44, 31),
      signalFillDeep: hsl(aHue, 40, 24),
      heroBg: hsl(pHue, Math.min(32, neutralSat + 10), 7),
      heroMid: hsl(sHue, Math.min(28, neutralSat + 7), 12),
      heroText: hsl(pHue, 20, 94),
      heroSoft: hsl(pHue, 15, 70),
      heroLine: hsl(pHue, 20, 28),
      heroAccent: hsl(sHue, Math.min(64, sSat + 8), 76),
      heroGlowA: hsla(pHue, 52, 52, 0.16),
      heroGlowB: hsla(sHue, 46, 52, 0.13),
      screen: hsl(pHue, 22, 4),
      shadow: '0 26px 60px -42px rgba(0, 0, 0, 0.80)',
      ambientA: hsla(pHue, 44, 46, 0.17),
      ambientB: hsla(sHue, 42, 50, 0.14),
      ambientC: hsla(aHue, 38, 54, 0.07)
    } : {
      bg: hsl(pHue, neutralSat, 91),
      bgSoft: hsl(pHue, neutralSat, 86),
      card: hsl(pHue, neutralSat, 97),
      cardSolid: hsl(pHue, neutralSat, 99),
      text: hsl(pHue, 10, 15),
      textSoft: hsl(pHue, 9, 38),
      border: hsl(pHue, 13, 72),
      borderStrong: hsl(pHue, 15, 58),
      primary: hsl(pHue, pSat, 30),
      primarySoft: hsla(pHue, pSat, 36, 0.12),
      primaryDeep: hsl(pHue, pSat, 24),
      primaryFill: hsl(pHue, Math.min(52, pSat), 29),
      primaryFillDeep: hsl(pHue, Math.min(46, pSat), 22),
      primaryFillEnd: hsl(pHue, Math.min(38, pSat), 15),
      secondary: hsl(sHue, sSat, 33),
      secondarySoft: hsla(sHue, sSat, 44, 0.11),
      secondaryDeep: hsl(sHue, sSat, 26),
      secondaryFill: hsl(sHue, Math.min(50, sSat), 34),
      secondaryFillDeep: hsl(sHue, Math.min(44, sSat), 26),
      onPrimary: '#f8fbf8',
      signal: hsl(aHue, 44, 40),
      signalSoft: hsla(aHue, 44, 44, 0.12),
      signalDeep: hsl(aHue, 46, 32),
      signalFill: hsl(aHue, 48, 36),
      signalFillDeep: hsl(aHue, 44, 29),
      heroBg: hsl(pHue, Math.min(30, neutralSat + 10), 13),
      heroMid: hsl(sHue, Math.min(26, neutralSat + 8), 18),
      heroText: hsl(pHue, 20, 94),
      heroSoft: hsl(pHue, 15, 72),
      heroLine: hsl(pHue, 20, 29),
      heroAccent: hsl(sHue, Math.min(64, sSat + 8), 73),
      heroGlowA: hsla(pHue, 52, 50, 0.20),
      heroGlowB: hsla(sHue, 44, 50, 0.14),
      screen: hsl(pHue, 22, 5),
      shadow: '0 24px 54px -40px hsla(' + pHue + ', 32%, 8%, 0.40)',
      ambientA: hsla(pHue, 48, 38, 0.22),
      ambientB: hsla(sHue, 42, 42, 0.16),
      ambientC: hsla(aHue, 38, 48, 0.08)
    };
    var map = {
      '--bg': vars.bg, '--bg-soft': vars.bgSoft, '--card': vars.card, '--card-solid': vars.cardSolid,
      '--text': vars.text, '--text-soft': vars.textSoft, '--border': vars.border, '--border-strong': vars.borderStrong,
      '--primary': vars.primary, '--primary-soft': vars.primarySoft, '--primary-deep': vars.primaryDeep,
      '--primary-fill': vars.primaryFill, '--primary-fill-deep': vars.primaryFillDeep,
      '--primary-fill-end': vars.primaryFillEnd, '--on-primary': vars.onPrimary,
      '--secondary': vars.secondary, '--secondary-soft': vars.secondarySoft,
      '--secondary-deep': vars.secondaryDeep, '--secondary-fill': vars.secondaryFill,
      '--secondary-fill-deep': vars.secondaryFillDeep,
      '--signal': vars.signal, '--signal-soft': vars.signalSoft, '--signal-deep': vars.signalDeep,
      '--signal-fill': vars.signalFill, '--signal-fill-deep': vars.signalFillDeep,
      '--hero-bg': vars.heroBg, '--hero-mid': vars.heroMid, '--hero-text': vars.heroText,
      '--hero-soft': vars.heroSoft, '--hero-line': vars.heroLine, '--hero-accent': vars.heroAccent,
      '--hero-glow-a': vars.heroGlowA, '--hero-glow-b': vars.heroGlowB, '--screen': vars.screen,
      '--shadow': vars.shadow, '--ambient-a': vars.ambientA, '--ambient-b': vars.ambientB, '--ambient-c': vars.ambientC
    };
    Object.keys(map).forEach(function (name) { root.style.setProperty(name, map[name]); });
    root.setAttribute('data-accent', primary.slice(1));
    root.setAttribute('data-duo', secondary.slice(1));
    var matched = APPEARANCE_SCHEMES.filter(function (item) {
      return item.primary === primary && item.secondary === secondary;
    })[0];
    appearanceState = {
      primary: primary,
      secondary: secondary,
      accent: accent,
      schemeId: palette.schemeId || (matched ? matched.id : 'custom'),
      name: palette.name || (matched ? matched.name : '自定义')
    };
    publishAppearanceSnapshot();
    return appearanceState;
  }

  function applyCurrentPalette() {
    return applyPalette(appearanceState || defaultPalette());
  }

  /* 把当前外观解析成一份可跨窗口读取的快照：悬浮窗和桌面壳都从这里取色，
     不各自猜默认主题。快照写入 localStorage，storage 事件负责已打开窗口的实时同步。 */
  var APPEARANCE_SNAPSHOT_KEY = 'ut.appearanceSnapshot';

  function resolveCssColor(value) {
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;color:' + value;
    (document.body || document.documentElement).appendChild(probe);
    var color = '';
    try { color = window.getComputedStyle(probe).color || ''; } catch (err) { color = ''; }
    if (probe.parentNode) probe.parentNode.removeChild(probe);
    var match = /rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(color);
    if (!match) return null;
    return '#' + [match[1], match[2], match[3]].map(function (part) {
      var hex = Number(part).toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  function appearanceSnapshotData() {
    var root = document.documentElement;
    var vars = {};
    ACCENT_VARS.forEach(function (name) {
      vars[name] = root.style.getPropertyValue(name) || '';
    });
    var body = document.body || root;
    var bodyStyle = window.getComputedStyle(body);
    return {
      version: 1,
      theme: root.getAttribute('data-theme') || 'light',
      vars: vars,
      colors: {
        primary: resolveCssColor('var(--primary)'),
        secondary: resolveCssColor('var(--secondary)'),
        accent: resolveCssColor('var(--signal)'),
        onPrimary: resolveCssColor('var(--on-primary)'),
        card: resolveCssColor('var(--card)'),
        text: resolveCssColor('var(--text)')
      },
      typo: {
        font: root.getAttribute('data-font') || 'system',
        latin: root.getAttribute('data-latin') || 'auto',
        size: root.style.getPropertyValue('--type-base') || '16px',
        leading: root.style.getPropertyValue('--type-leading') || '1.6'
      },
      fontFamily: bodyStyle.fontFamily || '',
      updated: Date.now()
    };
  }

  function publishAppearanceSnapshot() {
    var data = appearanceSnapshotData();
    try { localStorage.setItem(APPEARANCE_SNAPSHOT_KEY, JSON.stringify(data)); } catch (err) { /* 隐私模式忽略 */ }
    try {
      if (window.mojuDesktop && typeof window.mojuDesktop.publishAppearance === 'function') {
        window.mojuDesktop.publishAppearance(data.colors || {});
      }
    } catch (err) { /* 浏览器模式没有桌面桥 */ }
    try { window.dispatchEvent(new CustomEvent('moju:appearance', { detail: data })); } catch (err) {}
    return data;
  }

  function applyAccent(hex) {
    var clean = normalizeHex(hex);
    return applyPalette(clean ? legacyPalette(clean) : defaultPalette());
  }

  (function appearanceModule() {
    var btn = $('#appearanceBtn');
    var pop = $('#appearancePop');
    var closeBtn = $('#appearanceClose');
    var swatches = $('#appearanceSwatches');
    var primaryInput = $('#appearancePrimary');
    var secondaryInput = $('#appearanceSecondary');
    var accentInput = $('#appearanceAccent');
    var resetBtn = $('#appearanceReset');
    var status = $('#appearanceStatus');
    var fontBtns = $('#appearanceFonts') ? $$('.appearance-font', $('#appearanceFonts')) : [];
    var latinBtns = $('#appearanceLatin') ? $$('.appearance-font', $('#appearanceLatin')) : [];
    var sizeInput = $('#appearanceFontSize');
    var sizeVal = $('#appearanceFontSizeVal');
    var leadingInput = $('#appearanceLeading');
    var leadingVal = $('#appearanceLeadingVal');
    var typoState = null;
    var typoGraphTimer = 0;
    if (!btn || !pop) return;

    var TYPO_DEFAULT = { font: 'system', latin: 'auto', size: 16, leading: 1.6 };
    var FONT_NAMES = { system: '系统', hei: '黑体', song: '宋体', kai: '楷体', xingkai: '行楷', mono: '等宽' };
    var LATIN_NAMES = { auto: '跟随', serif: '衬线', mono: '等宽', round: '圆体' };

    function typoNumber(value, min, max, fallback) {
      var num = Number(value);
      if (!isFinite(num)) return fallback;
      return Math.max(min, Math.min(max, num));
    }

    function normalizeTypo(value) {
      var source = value && typeof value === 'object' ? value : {};
      var font = source.font;
      if (!FONT_NAMES[font]) font = TYPO_DEFAULT.font;
      var latin = source.latin;
      if (!LATIN_NAMES[latin]) latin = TYPO_DEFAULT.latin;
      return {
        font: font,
        latin: latin,
        size: typoNumber(source.size, 15, 18, TYPO_DEFAULT.size),
        leading: typoNumber(source.leading, 1.45, 1.9, TYPO_DEFAULT.leading)
      };
    }

    function syncTypoUI() {
      var typo = typoState || normalizeTypo(store.get('ut.typo', null));
      fontBtns.forEach(function (fontBtn) {
        var active = fontBtn.getAttribute('data-font') === typo.font;
        fontBtn.classList.toggle('active', active);
        fontBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      latinBtns.forEach(function (latinBtn) {
        var active = latinBtn.getAttribute('data-latin') === typo.latin;
        latinBtn.classList.toggle('active', active);
        latinBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (sizeInput) sizeInput.value = String(typo.size);
      if (sizeVal) sizeVal.textContent = String(typo.size);
      if (leadingInput) leadingInput.value = typo.leading.toFixed(2);
      if (leadingVal) leadingVal.textContent = typo.leading.toFixed(2);
    }

    function refreshGraphForTypo() {
      var panel = $('#panel-graph');
      if (!panel || panel.hidden || typeof drawGraph !== 'function') return;
      if (typoGraphTimer) clearTimeout(typoGraphTimer);
      typoGraphTimer = setTimeout(function () {
        typoGraphTimer = 0;
        try { drawGraph(); } catch (err) { /* 图像未就绪时忽略，下次进入面板会重绘 */ }
      }, 80);
    }

    function applyTypo(value, persist) {
      var typo = normalizeTypo(value);
      document.documentElement.setAttribute('data-font', typo.font);
      document.documentElement.setAttribute('data-latin', typo.latin);
      document.documentElement.style.setProperty('--type-base', typo.size + 'px');
      document.documentElement.style.setProperty('--type-leading', String(typo.leading));
      typoState = typo;
      syncTypoUI();
      if (persist) store.set('ut.typo', typo);
      publishAppearanceSnapshot();
      refreshGraphForTypo();
    }

    function typoLabel() {
      var typo = typoState || normalizeTypo(store.get('ut.typo', null));
      return FONT_NAMES[typo.font] + ' · ' + LATIN_NAMES[typo.latin] + '英文 · ' + typo.size + 'px';
    }

    function hasSavedAppearance() {
      return !!(store.get('ut.scheme', null) || store.get('ut.custom', null) || normalizeHex(store.get('ut.accent', null)));
    }

    function syncStatusAndSwatches() {
      var current = appearanceState || defaultPalette();
      if (swatches) {
        $$('.appearance-swatch', swatches).forEach(function (swatch) {
          var active = swatch.getAttribute('data-scheme') === current.schemeId;
          swatch.classList.toggle('active', active);
          swatch.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
      if (status) {
        var suffix = current.schemeId === 'custom'
          ? '（拼色 + 点缀）'
          : hasSavedAppearance() ? '（已保存）' : '（默认）';
        status.textContent = '当前：' + current.name + suffix + ' · ' + typoLabel();
      }
    }

    function syncInputs() {
      var current = appearanceState || defaultPalette();
      if (primaryInput) primaryInput.value = current.primary;
      if (secondaryInput) secondaryInput.value = current.secondary;
      if (accentInput) accentInput.value = current.accent;
    }

    function syncUI() {
      syncStatusAndSwatches();
      syncInputs();
      syncTypoUI();
    }

    function saveCustom() {
      var primary = normalizeHex(primaryInput && primaryInput.value);
      var secondary = normalizeHex(secondaryInput && secondaryInput.value);
      var accent = normalizeHex(accentInput && accentInput.value);
      if (!primary || !secondary || !accent) return;
      applyPalette({
        primary: primary,
        secondary: secondary,
        accent: accent,
        schemeId: 'custom',
        name: '自定义'
      });
      store.set('ut.scheme', 'custom');
      store.set('ut.custom', { primary: primary, secondary: secondary, accent: accent });
      store.set('ut.accent', primary);
      syncStatusAndSwatches();
    }

    function open() {
      pop.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      syncUI();
      if (closeBtn) closeBtn.focus();
    }
    function close(restoreFocus) {
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (restoreFocus) btn.focus();
    }

    btn.addEventListener('click', function () {
      if (pop.hidden) open(); else close(false);
    });
    if (closeBtn) closeBtn.addEventListener('click', function () { close(true); });
    document.addEventListener('pointerdown', function (event) {
      if (pop.hidden) return;
      if (pop.contains(event.target) || btn.contains(event.target)) return;
      close(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !pop.hidden) close(true);
    });
    if (swatches) {
      $$('.appearance-swatch', swatches).forEach(function (swatch) {
        swatch.addEventListener('click', function () {
          var scheme = schemeById(swatch.getAttribute('data-scheme'));
          if (!scheme) return;
          applyPalette(schemePalette(scheme));
          store.set('ut.scheme', scheme.id);
          store.set('ut.custom', null);
          store.set('ut.accent', scheme.primary);
          syncUI();
        });
      });
    }
    [primaryInput, secondaryInput, accentInput].forEach(function (input) {
      if (!input) return;
      input.addEventListener('input', saveCustom);
      input.addEventListener('change', saveCustom);
    });
    fontBtns.forEach(function (fontBtn) {
      fontBtn.addEventListener('click', function () {
        applyTypo({
          font: fontBtn.getAttribute('data-font'),
          latin: typoState ? typoState.latin : TYPO_DEFAULT.latin,
          size: typoState ? typoState.size : TYPO_DEFAULT.size,
          leading: typoState ? typoState.leading : TYPO_DEFAULT.leading
        }, true);
        syncStatusAndSwatches();
      });
    });
    latinBtns.forEach(function (latinBtn) {
      latinBtn.addEventListener('click', function () {
        applyTypo({
          font: typoState ? typoState.font : TYPO_DEFAULT.font,
          latin: latinBtn.getAttribute('data-latin'),
          size: typoState ? typoState.size : TYPO_DEFAULT.size,
          leading: typoState ? typoState.leading : TYPO_DEFAULT.leading
        }, true);
        syncStatusAndSwatches();
      });
    });
    if (sizeInput) {
      sizeInput.addEventListener('input', function () {
        applyTypo({
          font: typoState ? typoState.font : TYPO_DEFAULT.font,
          latin: typoState ? typoState.latin : TYPO_DEFAULT.latin,
          size: sizeInput.value,
          leading: typoState ? typoState.leading : TYPO_DEFAULT.leading
        }, true);
        syncStatusAndSwatches();
      });
    }
    if (leadingInput) {
      leadingInput.addEventListener('input', function () {
        applyTypo({
          font: typoState ? typoState.font : TYPO_DEFAULT.font,
          latin: typoState ? typoState.latin : TYPO_DEFAULT.latin,
          size: typoState ? typoState.size : TYPO_DEFAULT.size,
          leading: leadingInput.value
        }, true);
        syncStatusAndSwatches();
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        applyPalette(defaultPalette());
        store.set('ut.scheme', null);
        store.set('ut.custom', null);
        store.set('ut.accent', null);
        applyTypo(TYPO_DEFAULT, false);
        store.set('ut.typo', null);
        syncUI();
      });
    }

    var savedScheme = schemeById(store.get('ut.scheme', null));
    var savedCustom = store.get('ut.custom', null);
    if (savedScheme) {
      applyPalette(schemePalette(savedScheme));
    } else if (savedCustom && normalizeHex(savedCustom.primary) && normalizeHex(savedCustom.secondary)) {
      applyPalette({
        primary: savedCustom.primary,
        secondary: savedCustom.secondary,
        accent: savedCustom.accent || defaultPalette().accent,
        schemeId: 'custom',
        name: '自定义'
      });
    } else {
      var legacy = normalizeHex(store.get('ut.accent', null));
      applyPalette(legacy ? legacyPalette(legacy) : defaultPalette());
    }
    applyTypo(store.get('ut.typo', null), false);
    syncUI();
  })();

  /* ---------- 提示条 ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  /* ---------- 本机档案面板 ---------- */
  (function profileModule() {
    var profileBtn = $('#profileBtn');
    var modal = $('#profileModal');
    var list = $('#profileList');
    var form = $('#profileCreateForm');
    var input = $('#profileNewName');
    var closeBtn = $('#profileClose');
    var label = $('#profileNameLabel');
    if (!profileBtn || !modal || !list || !form || !input) return;

    function saveProfiles() {
      writeJSON(PROFILE_INDEX_KEY, profiles);
    }

    function findProfile(id) {
      return profiles.filter(function (item) { return item.id === id; })[0] || null;
    }

    function switchTo(id) {
      if (id === activeProfileId) return;
      writeJSON(PROFILE_ACTIVE_KEY, id);
      modal.hidden = true;
      location.reload();
    }

    function removeProfileData(id) {
      var prefix = profilePrefix(id);
      if (!prefix) return;
      try {
        for (var i = localStorage.length - 1; i >= 0; i--) {
          var key = localStorage.key(i);
          if (key && key.indexOf(prefix) === 0) localStorage.removeItem(key);
        }
      } catch (err) { /* 隐私模式下无法清理，忽略 */ }
    }

    function renderList() {
      list.innerHTML = '';
      var current = activeProfile();

      profiles.forEach(function (item) {
        var li = document.createElement('li');
        li.className = 'profile-item' + (item.id === activeProfileId ? ' active' : '');

        var main = document.createElement('div');
        main.className = 'profile-item-main';

        var name = document.createElement('div');
        name.className = 'profile-item-name';
        name.textContent = item.name;
        if (item.id === activeProfileId) {
          var badge = document.createElement('span');
          badge.className = 'profile-badge';
          badge.textContent = '当前';
          name.appendChild(badge);
        }

        var meta = document.createElement('div');
        meta.className = 'profile-item-meta';
        meta.textContent = item.id === 'default'
          ? '默认档案 · 保留原有本机数据'
          : '独立档案 · 数据与默认档案分开';

        main.appendChild(name);
        main.appendChild(meta);

        var actions = document.createElement('div');
        actions.className = 'profile-item-actions';

        if (item.id !== activeProfileId) {
          var switchBtn = document.createElement('button');
          switchBtn.type = 'button';
          switchBtn.dataset.profileAction = 'switch';
          switchBtn.dataset.profileId = item.id;
          switchBtn.textContent = '切换';
          actions.appendChild(switchBtn);
        }

        var renameBtn = document.createElement('button');
        renameBtn.type = 'button';
        renameBtn.dataset.profileAction = 'rename';
        renameBtn.dataset.profileId = item.id;
        renameBtn.textContent = '重命名';
        actions.appendChild(renameBtn);

        if (item.id !== 'default') {
          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.dataset.profileAction = 'delete';
          delBtn.dataset.profileId = item.id;
          delBtn.textContent = '删除';
          actions.appendChild(delBtn);
        }

        li.appendChild(main);
        li.appendChild(actions);
        list.appendChild(li);
      });

      var currentName = current ? current.name : '我的档案';
      label.textContent = currentName;
      profileBtn.setAttribute('data-tip', '本机档案：' + currentName);
    }

    function openModal() {
      renderList();
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      input.value = '';
      setTimeout(function () { input.focus(); }, 40);
    }

    function closeModal() {
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    profileBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (event) {
      if (event.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !modal.hidden) closeModal();
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = cleanProfileName(input.value);
      if (!name) { toast('先给档案起个名字'); input.focus(); return; }
      if (profiles.some(function (item) { return item.name === name; })) {
        toast('已有同名档案'); input.focus(); return;
      }
      var item = { id: profileId(), name: name, created: Date.now() };
      profiles.push(item);
      saveProfiles();
      writeJSON(PROFILE_ACTIVE_KEY, item.id);
      closeModal();
      location.reload();
    });

    list.addEventListener('click', function (event) {
      var target = event.target.closest('button[data-profile-action]');
      if (!target) return;
      var id = target.dataset.profileId;
      var item = findProfile(id);
      if (!item) return;
      var action = target.dataset.profileAction;

      if (action === 'switch') {
        switchTo(id);
        return;
      }

      if (action === 'rename') {
        var next = window.prompt('档案名称（最多 12 字）', item.name);
        if (next === null) return;
        next = cleanProfileName(next);
        if (!next) { toast('名称不能为空'); return; }
        if (profiles.some(function (p) { return p.id !== id && p.name === next; })) {
          toast('已有同名档案'); return;
        }
        item.name = next;
        saveProfiles();
        renderList();
        toast('已重命名');
        return;
      }

      if (action === 'delete') {
        if (profiles.length <= 1) { toast('至少保留一个档案'); return; }
        if (item.id === 'default') { toast('默认档案不能删除'); return; }
        if (!window.confirm('删除「' + item.name + '」及其全部本机数据？此操作无法恢复。')) return;
        removeProfileData(item.id);
        profiles = profiles.filter(function (p) { return p.id !== item.id; });
        saveProfiles();
        if (item.id === activeProfileId) {
          activeProfileId = 'default';
          writeJSON(PROFILE_ACTIVE_KEY, activeProfileId);
          closeModal();
          location.reload();
          return;
        }
        renderList();
        toast('已删除档案');
      }
    });

    renderList();
  })();

  /* 多标签页同步：另一个标签切换档案时，本页跟随刷新，避免写回旧档案 */
  window.addEventListener('storage', function (event) {
    if (event.key === PROFILE_ACTIVE_KEY || event.key === PROFILE_INDEX_KEY) {
      location.reload();
    }
  });

  /* ---------- 标签切换 ---------- */
  var panelSwitchTimer = null;
  var tabSwitchReady = false;
  setTimeout(function () { tabSwitchReady = true; }, 320);
  function pulsePanelSwitch(direction) {
    var stage = $('.stage');
    if (!stage) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stage.style.setProperty('--panel-shift-x', direction < 0 ? '-9px' : '9px');
    stage.classList.remove('is-switching');
    void stage.offsetWidth;
    stage.classList.add('is-switching');
    clearTimeout(panelSwitchTimer);
    panelSwitchTimer = setTimeout(function () {
      stage.classList.remove('is-switching');
    }, 380);
  }
  $$('.tab').forEach(function (tab) {
    tab.addEventListener('click', function (event) {
      var tabs = $$('.tab');
      var previousIndex = tabs.findIndex(function (t) { return t.classList.contains('active'); });
      var nextIndex = tabs.indexOf(tab);
      var wasActive = previousIndex === nextIndex && nextIndex !== -1;
      $$('.tab').forEach(function (t) {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      $$('.panel').forEach(function (panel) {
        panel.classList.toggle('active', panel.id === 'panel-' + tab.dataset.tool);
      });
      if (!wasActive && tabSwitchReady && event && event.isTrusted) pulsePanelSwitch(nextIndex >= previousIndex ? 1 : -1);
      if (tab.dataset.tool === 'ai') { aiFitPrompt(); setTimeout(aiFitPrompt, 80); }
      var strip = tab.parentElement;
      if (strip && strip.scrollTo) {
        try {
          var stripRect = strip.getBoundingClientRect();
          var tabRect = tab.getBoundingClientRect();
          var targetLeft = strip.scrollLeft + (tabRect.left - stripRect.left) - Math.max(0, (stripRect.width - tabRect.width) / 2);
          strip.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        } catch (e) { /* 旧浏览器忽略 */ }
      }
    });
  });

  /* ---------- 格式处理：数据格式 / 单项转换 ---------- */
  (function initFormatMode() {
    var wrap = $('#formatMode');
    if (!wrap) return;
    var views = { data: $('#formatViewData'), convert: $('#formatViewConvert'), doc: $('#formatViewDoc') };
    function applyFormatMode(mode) {
      var key = mode === 'convert' || mode === 'doc' ? mode : 'data';
      $$('.seg-btn', wrap).forEach(function (button) {
        var active = button.getAttribute('data-format-mode') === key;
        button.classList.toggle('active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      Object.keys(views).forEach(function (name) {
        if (views[name]) views[name].hidden = name !== key;
      });
    }
    $$('.seg-btn', wrap).forEach(function (button) {
      button.addEventListener('click', function () { applyFormatMode(button.getAttribute('data-format-mode')); });
    });
    applyFormatMode('data');
  })();

  /* ---------- 待办清单 ---------- */
  var todoForm = $('#todoForm');
  var todoInput = $('#todoInput');
  var todoList = $('#todoList');
  var todoEmpty = $('#todoEmpty');
  var todoLeft = $('#todoLeft');
  var todoFilter = 'all';
  var todos = store.get('ut.todos', []);
  if (window.MOJ_VOICE && $('#todoVoice')) {
    window.MOJ_VOICE.attach({
      button: $('#todoVoice'),
      input: todoInput,
      lang: 'zh-CN',
      idleText: '语音',
      busyText: '停止',
      onStatus: function (state, message) {
        if (state === 'error') toast(message || '语音听写不可用，可改用键盘');
        else if (state === 'listening') toast('正在听写，说完再点一次停止');
      }
    });
  }

  function saveTodos() { store.set('ut.todos', todos); }

  function renderTodos() {
    var visible = todos.filter(function (item) {
      if (todoFilter === 'active') return !item.done;
      if (todoFilter === 'done') return item.done;
      return true;
    });

    todoList.innerHTML = '';
    visible.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'todo-item' + (item.done ? ' done' : '');

      var check = document.createElement('button');
      check.type = 'button';
      check.className = 'check';
      check.setAttribute('aria-label', item.done ? '标记为未完成' : '标记为已完成');
      check.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
      check.addEventListener('click', function () {
        item.done = !item.done;
        saveTodos();
        renderTodos();
      });

      var text = document.createElement('span');
      text.className = 'text';
      text.textContent = item.text;

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = '×';
      del.setAttribute('aria-label', '删除待办');
      del.addEventListener('click', function () {
        todos = todos.filter(function (t) { return t.id !== item.id; });
        saveTodos();
        renderTodos();
      });

      li.appendChild(check);
      li.appendChild(text);
      li.appendChild(del);
      todoList.appendChild(li);
    });

    var left = todos.filter(function (i) { return !i.done; }).length;
    todoLeft.textContent = left + ' 项待办';
    todoEmpty.style.display = visible.length ? 'none' : 'block';
    todoEmpty.textContent = todos.length ? '当前筛选下没有待办。' : '还没有待办，先添加一条吧。';
  }

  todoForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var value = todoInput.value.trim();
    if (!value) return;
    todos.unshift({ id: Date.now() + '' + Math.floor(Math.random() * 1000), text: value, done: false });
    saveTodos();
    todoInput.value = '';
    renderTodos();
  });

  $$('#todoFilters .chip[data-filter]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      todoFilter = chip.dataset.filter;
      $$('#todoFilters .chip[data-filter]').forEach(function (c) {
        c.classList.toggle('active', c === chip);
      });
      renderTodos();
    });
  });

  $('#clearDone').addEventListener('click', function () {
    if (!todos.some(function (t) { return t.done; })) { toast('没有已完成的待办'); return; }
    todos = todos.filter(function (t) { return !t.done; });
    saveTodos();
    renderTodos();
    toast('已清除完成项');
  });

  renderTodos();

  /* ---------- 本周计划 / 课程表 ---------- */
  var SCHEDULE_KEY = 'ut.schedule';
  var SCHEDULE_PERIOD_KEY = 'ut.schedulePeriods';
  var SCHEDULE_TEMPLATE_KEY = 'ut.scheduleTemplates';
  var SCHEDULE_PERIOD_DEFAULT = (window.SZ_SCHEDULE_DEFAULT && Array.isArray(window.SZ_SCHEDULE_DEFAULT.periods) && window.SZ_SCHEDULE_DEFAULT.periods.length)
    ? window.SZ_SCHEDULE_DEFAULT.periods.slice(0, 12)
    : [
    { no: '1', start: '08:00', end: '08:45' }, { no: '2', start: '08:55', end: '09:40' },
    { no: '3', start: '10:00', end: '10:45' }, { no: '4', start: '10:55', end: '11:40' },
    { no: '5', start: '14:00', end: '14:45' }, { no: '6', start: '14:55', end: '15:40' },
    { no: '7', start: '16:00', end: '16:45' }, { no: '8', start: '18:30', end: '19:15' }
  ];
  function scheduleTime(value) {
    var text = String(value == null ? '' : value).trim();
    var match = /^(\d{1,2}):(\d{2})$/.exec(text);
    if (!match) return '';
    var hour = Math.min(23, Math.max(0, Number(match[1])));
    var minute = Math.min(59, Math.max(0, Number(match[2])));
    return (hour < 10 ? '0' : '') + hour + ':' + (minute < 10 ? '0' : '') + minute;
  }
  function scheduleParseLoose(value) {
    var text = String(value == null ? '' : value).trim().replace(/[：。．]/g, ':').replace(/\s+/g, '');
    var match;
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    if (/^\d{1,2}$/.test(text)) {
      var hour = Number(text);
      return hour > 23 ? '' : pad(hour) + ':00';
    }
    if ((match = /^(\d{1,2}):(\d{1,2})$/.exec(text))) {
      var h = Number(match[1]); var m = Number(match[2]);
      return (h > 23 || m > 59) ? '' : pad(h) + ':' + pad(m);
    }
    if (/^\d{3,4}$/.test(text)) {
      var h2 = Number(text.slice(0, text.length - 2)); var m2 = Number(text.slice(-2));
      return (h2 > 23 || m2 > 59) ? '' : pad(h2) + ':' + pad(m2);
    }
    return '';
  }
  function scheduleNormalizePeriod(period, index) {
    var source = period && typeof period === 'object' ? period : {};
    var fallback = SCHEDULE_PERIOD_DEFAULT[index] || { no: String(index + 1), start: '08:00', end: '08:45' };
    var no = String(source.no != null ? source.no : source.label != null ? source.label : fallback.no).trim().slice(0, 8) || String(index + 1);
    var start = scheduleParseLoose(source.start || source.time) || fallback.start;
    var end = scheduleParseLoose(source.end) || fallback.end;
    return { no: no, start: start, end: end, time: start };
  }
  function scheduleLoadPeriods() {
    var saved = store.get(SCHEDULE_PERIOD_KEY, null);
    var list = Array.isArray(saved) && saved.length ? saved.slice(0, 12) : SCHEDULE_PERIOD_DEFAULT.slice();
    return list.map(scheduleNormalizePeriod);
  }
  function scheduleSavePeriods() {
    store.set(SCHEDULE_PERIOD_KEY, SCHEDULE_PERIODS.map(function (period) {
      return { no: period.no, start: period.start, end: period.end };
    }));
  }
  var SCHEDULE_PERIODS = scheduleLoadPeriods();
  var SCHEDULE_TEMPLATES = store.get(SCHEDULE_TEMPLATE_KEY, []);
  if (!Array.isArray(SCHEDULE_TEMPLATES)) SCHEDULE_TEMPLATES = [];
  SCHEDULE_TEMPLATES = SCHEDULE_TEMPLATES.filter(function (item) {
    return item && typeof item.name === 'string' && Array.isArray(item.periods);
  }).slice(0, 8).map(function (item, index) {
    return {
      id: String(item.id || ('st' + Date.now() + index)),
      name: item.name.trim().slice(0, 16),
      periods: item.periods.slice(0, 12).map(scheduleNormalizePeriod)
    };
  });
  var SCHEDULE_DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  var SCHEDULE_DATA = store.get(SCHEDULE_KEY, null);
  if (!SCHEDULE_DATA || typeof SCHEDULE_DATA !== 'object' || Array.isArray(SCHEDULE_DATA)) SCHEDULE_DATA = {};
  var SCHEDULE_WEEK = null;

  function scheduleISO(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function scheduleParse(iso) {
    var parts = String(iso || '').split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0);
  }
  function scheduleMonday(date) {
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function scheduleAddDays(iso, days) {
    var d = scheduleParse(iso);
    d.setDate(d.getDate() + days);
    return scheduleISO(d);
  }
  function scheduleCurrentWeek() {
    if (!SCHEDULE_WEEK) SCHEDULE_WEEK = scheduleISO(scheduleMonday(new Date()));
    return SCHEDULE_WEEK;
  }
  function scheduleSeedDefault() {
    var seed = window.SZ_SCHEDULE_DEFAULT;
    if (!seed || !seed.cells) return;
    if (store.get('ut.scheduleSeed', '') === seed.version) return;
    if (seed.periods && seed.periods.length) { SCHEDULE_PERIODS = seed.periods.map(scheduleNormalizePeriod); scheduleSavePeriods(); }
    var weekKey = scheduleCurrentWeek();
    SCHEDULE_DATA[weekKey] = {};
    Object.keys(seed.cells).forEach(function (day) {
      var dIndex = Number(day) - 1;
      if (dIndex < 0 || dIndex > 6) return;
      Object.keys(seed.cells[day]).forEach(function (pIndex) {
        var value = seed.cells[day][pIndex];
        if (value) SCHEDULE_DATA[weekKey][dIndex + '-' + pIndex] = String(value).slice(0, 24);
      });
    });
    store.set(SCHEDULE_KEY, SCHEDULE_DATA);
    store.set('ut.scheduleSeed', seed.version);
  }
  scheduleSeedDefault();
  function scheduleWeekData(create) {
    var key = scheduleCurrentWeek();
    if (!SCHEDULE_DATA[key] && create) SCHEDULE_DATA[key] = {};
    return SCHEDULE_DATA[key] || {};
  }
  function scheduleSave() {
    store.set(SCHEDULE_KEY, SCHEDULE_DATA);
    if (typeof updateConsoleSchedule === 'function') updateConsoleSchedule();
  }
  function scheduleDateLabel(date) {
    return (date.getMonth() + 1) + '/' + date.getDate();
  }
  function scheduleRender() {
    var table = $('#scheduleGrid');
    if (!table) return;
    var week = scheduleCurrentWeek();
    var monday = scheduleParse(week);
    var today = scheduleISO(new Date());
    var cells = scheduleWeekData(false);
    var head = '<thead><tr><th class="schedule-corner">节次</th>';
    SCHEDULE_DAYS.forEach(function (day, index) {
      var date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index, 12, 0, 0);
      var iso = scheduleISO(date);
      head += '<th class="' + (index >= 5 ? 'is-weekend ' : '') + (iso === today ? 'is-today' : '') + '">' +
        day + '<small>' + scheduleDateLabel(date) + '</small></th>';
    });
    head += '</tr></thead>';
    var body = '<tbody>';
    SCHEDULE_PERIODS.forEach(function (period, pIndex) {
      body += '<tr><th><b>' + resEsc(period.no) + '</b>' + resEsc(period.time) + '</th>';
      SCHEDULE_DAYS.forEach(function (day, dIndex) {
        var value = cells[dIndex + '-' + pIndex] || '';
        body += '<td class="' + (dIndex >= 5 ? 'is-weekend ' : '') + (scheduleISO(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dIndex, 12, 0, 0)) === today ? 'is-today' : '') + '">' +
          '<input class="schedule-cell" type="text" maxlength="24" data-day="' + dIndex + '" data-period="' + pIndex + '" value="' + resEsc(value) + '" placeholder="—" aria-label="' + day + ' 第' + (pIndex + 1) + ' 节 ' + resEsc(period.no) + '" />' +
          '</td>';
      });
      body += '</tr>';
    });
    body += '</tbody>';
    table.innerHTML = head + body;
    var range = $('#scheduleRange');
    if (range) {
      var sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 12, 0, 0);
      range.textContent = monday.getFullYear() + '年' + (monday.getMonth() + 1) + '月' + monday.getDate() + '日 — ' +
        (sunday.getMonth() + 1) + '月' + sunday.getDate() + '日';
    }
  }
  function scheduleTemplateRefresh() {
    var select = $('#scheduleTemplateSelect');
    if (!select) return;
    var current = select.value;
    select.innerHTML = '<option value="">选择已存模板</option>' + SCHEDULE_TEMPLATES.map(function (item) {
      return '<option value="' + resEsc(item.id) + '">' + resEsc(item.name) + ' · ' + item.periods.length + ' 节</option>';
    }).join('');
    if (current && SCHEDULE_TEMPLATES.some(function (item) { return item.id === current; })) select.value = current;
  }
  function schedulePeriodEditorRender() {
    var box = $('#schedulePeriodEditor');
    if (!box) return;
    box.innerHTML = SCHEDULE_PERIODS.map(function (period, index) {
      return '<div class="period-row" data-period="' + index + '">' +
        '<span class="period-order">' + (index < 9 ? '0' : '') + (index + 1) + '</span>' +
        '<input class="period-name" type="text" maxlength="8" value="' + resEsc(period.no) + '" aria-label="第' + (index + 1) + '节名称" />' +
        '<button class="period-remove" type="button" data-period-remove="' + index + '" aria-label="删除第' + (index + 1) + '节">×</button>' +
        '<div class="period-times">' +
          '<input class="period-start" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="HH:MM" value="' + period.start + '" aria-label="第' + (index + 1) + '节开始时间" />' +
          '<span>–</span>' +
          '<input class="period-end" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="HH:MM" value="' + period.end + '" aria-label="第' + (index + 1) + '节结束时间" />' +
        '</div>' +
      '</div>';
    }).join('');
    scheduleTemplateRefresh();
  }
  function scheduleRenderAll() {
    schedulePeriodEditorRender();
    scheduleRender();
  }
  function scheduleAddMinutes(time, minutes) {
    var match = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    if (!match) return '08:45';
    var total = Number(match[1]) * 60 + Number(match[2]) + minutes;
    total = Math.max(0, Math.min(23 * 60 + 59, total));
    var hour = Math.floor(total / 60);
    var minute = total % 60;
    return (hour < 10 ? '0' : '') + hour + ':' + (minute < 10 ? '0' : '') + minute;
  }
  function scheduleTemplateCurrent() {
    var select = $('#scheduleTemplateSelect');
    if (!select || !select.value) return null;
    return SCHEDULE_TEMPLATES.filter(function (item) { return item.id === select.value; })[0] || null;
  }
  function scheduleTodayItems() {
    var week = scheduleISO(scheduleMonday(new Date()));
    var cells = SCHEDULE_DATA[week] || {};
    var dayIndex = (new Date().getDay() + 6) % 7;
    var result = [];
    SCHEDULE_PERIODS.forEach(function (period, index) {
      var value = String(cells[dayIndex + '-' + index] || '').trim();
      if (value && value !== '缓冲') result.push({ period: period, text: value });
    });
    return result;
  }
  function scheduleCsv() {
    var week = scheduleCurrentWeek();
    var monday = scheduleParse(week);
    var dayNames = SCHEDULE_DAYS.map(function (day, index) {
      var d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index, 12, 0, 0);
      return day + ' ' + scheduleDateLabel(d);
    });
    var rows = [['节次', '时间'].concat(dayNames)];
    var cells = scheduleWeekData(false);
    SCHEDULE_PERIODS.forEach(function (period, pIndex) {
      var row = [period.no, period.start + '–' + period.end];
      SCHEDULE_DAYS.forEach(function (_, dIndex) { row.push(String(cells[dIndex + '-' + pIndex] || '')); });
      rows.push(row);
    });
    return rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n');
  }
  function scheduleDownload() {
    var text = '\uFEFF' + scheduleCsv();
    if (window.Blob && window.URL && URL.createObjectURL) {
      var blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = 'moju-week-' + scheduleCurrentWeek() + '.csv';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(function () { URL.revokeObjectURL(url); }, 800);
    } else {
      copyText(text, '课程表已复制到剪贴板');
    }
  }
  function scheduleImportTable(text) {
    var lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/);
    var rows = [];
    lines.forEach(function (line) {
      if (!line.trim()) return;
      var cells = [], cell = '', quoted = false;
      for (var i = 0; i < line.length; i++) {
        var ch = line.charAt(i);
        if (quoted) {
          if (ch === '"') {
            if (line.charAt(i + 1) === '"') { cell += '"'; i++; } else quoted = false;
          } else cell += ch;
        } else if (ch === '"') quoted = true;
        else if (ch === ',' || ch === '\t') { cells.push(cell); cell = ''; }
        else cell += ch;
      }
      cells.push(cell);
      rows.push(cells.map(function (item) { return String(item).replace(/\u00a0/g, ' ').trim(); }));
    });
    return rows;
  }
  function scheduleDayIndex(value) {
    var text = String(value || '').replace(/\s/g, '');
    var match = /(?:周|星期)([一二三四五六日天])/.exec(text);
    var map = { '一': 0, '二': 1, '三': 2, '四': 3, '五': 4, '六': 5, '日': 6, '天': 6 };
    if (match) return map[match[1]];
    match = /^([1-7])$/.exec(text);
    return match ? Number(match[1]) - 1 : -1;
  }
  function schedulePeriodIndex(value, fallback) {
    var text = String(value || '').replace(/\s/g, '');
    var match = /^第?(\d{1,2})节?$/.exec(text);
    if (match) return Number(match[1]) - 1;
    var time = scheduleParseLoose(text.split(/[–\-~—]/)[0]);
    if (time) {
      for (var i = 0; i < SCHEDULE_PERIODS.length; i++) if (SCHEDULE_PERIODS[i].start === time) return i;
    }
    for (var j = 0; j < SCHEDULE_PERIODS.length; j++) if (SCHEDULE_PERIODS[j].no === text) return j;
    return fallback;
  }
  function scheduleEnsurePeriods(maxIndex, timeText) {
    var changed = false;
    while (SCHEDULE_PERIODS.length <= maxIndex) {
      var last = SCHEDULE_PERIODS[SCHEDULE_PERIODS.length - 1];
      var start = scheduleParseLoose(timeText) || (last ? last.end : '08:00');
      var end = scheduleAddMinutes(start, 45);
      SCHEDULE_PERIODS.push({ no: String(SCHEDULE_PERIODS.length + 1), start: start, end: end, time: start });
      changed = true;
    }
    if (changed) scheduleSavePeriods();
  }
  function scheduleImportApply(text) {
    var rows = scheduleImportTable(text);
    if (rows.length < 2) throw new Error('至少要有表头和一行课');
    var header = rows[0];
    var dayCols = [];
    header.forEach(function (cell, index) {
      var day = scheduleDayIndex(cell);
      if (day >= 0) dayCols.push({ day: day, col: index });
    });
    var cells = {}, used = 0, maxPeriod = -1;
    if (dayCols.length >= 2) {
      for (var r = 1; r < rows.length; r++) {
        var row = rows[r];
        if (!row.length || !row.join('').trim()) continue;
        var pIndex = schedulePeriodIndex(row[0], r - 1);
        if (pIndex < 0) continue;
        scheduleEnsurePeriods(pIndex, row[0]);
        if (pIndex > maxPeriod) maxPeriod = pIndex;
        dayCols.forEach(function (item) {
          var value = String(row[item.col] || '').trim().slice(0, 24);
          if (value) { cells[item.day + '-' + pIndex] = value; used++; }
        });
      }
    } else {
      var colDay = -1, colPeriod = -1, colText = -1;
      header.forEach(function (cell, index) {
        if (colDay < 0 && /^(星期|周几|day)$/i.test(cell.replace(/\s/g, ''))) colDay = index;
        else if (colPeriod < 0 && /^(节次|第几节|节|period)$/i.test(cell.replace(/\s/g, ''))) colPeriod = index;
        else if (colText < 0 && /(课程|内容|任务|course|subject)/i.test(cell)) colText = index;
      });
      if (colDay < 0 || colPeriod < 0 || colText < 0) throw new Error('没认出表头：请用「周一…周日」做表头，或写成「星期,节次,课程」三列');
      for (var k = 1; k < rows.length; k++) {
        var line = rows[k];
        var day = scheduleDayIndex(line[colDay]);
        var periodIndex = schedulePeriodIndex(line[colPeriod], -1);
        var value = String(line[colText] || '').trim().slice(0, 24);
        if (day < 0 || periodIndex < 0 || !value) continue;
        scheduleEnsurePeriods(periodIndex, line[colPeriod]);
        if (periodIndex > maxPeriod) maxPeriod = periodIndex;
        cells[day + '-' + periodIndex] = value;
        used++;
      }
    }
    if (!used) throw new Error('解析到 0 格课：检查第一列是不是节次/时间，表头有没有周一…周日');
    var existing = scheduleWeekData(false);
    var existingCount = Object.keys(existing).length;
    if (existingCount && !window.confirm('本周已有 ' + existingCount + ' 格，导入会整体覆盖，继续？')) return 0;
    SCHEDULE_DATA[scheduleCurrentWeek()] = cells;
    scheduleSave();
    scheduleRender();
    if (typeof updateConsoleSchedule === 'function') updateConsoleSchedule();
    return used;
  }
  function scheduleImportStatus(message, bad) {
    var box = $('#scheduleImportStatus');
    if (!box) return;
    box.textContent = message;
    box.style.color = bad ? 'var(--danger, #b33)' : '';
  }
  function scheduleImportFromFile(file) {
    if (!file) return;
    if (file.size > 512 * 1024) { scheduleImportStatus('文件超过 512 KB，先截出课表部分', true); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var box = $('#scheduleImportText');
      if (box) box.value = text.slice(0, 200000);
      try {
        var used = scheduleImportApply(text);
        if (used) scheduleImportStatus('已导入 ' + used + ' 格，覆盖本周');
      } catch (error) {
        scheduleImportStatus(error.message || '导入失败', true);
      }
    };
    reader.onerror = function () { scheduleImportStatus('文件没读出来，换 CSV 或直接粘贴', true); };
    reader.readAsText(file, 'utf-8');
  }
  if ($('#schedulePrev')) $('#schedulePrev').addEventListener('click', function () {
    SCHEDULE_WEEK = scheduleAddDays(scheduleCurrentWeek(), -7);
    scheduleRender();
  });
  if ($('#scheduleNext')) $('#scheduleNext').addEventListener('click', function () {
    SCHEDULE_WEEK = scheduleAddDays(scheduleCurrentWeek(), 7);
    scheduleRender();
  });
  if ($('#scheduleToday')) $('#scheduleToday').addEventListener('click', function () {
    SCHEDULE_WEEK = scheduleISO(scheduleMonday(new Date()));
    scheduleRender();
  });
  if ($('#scheduleGrid')) $('#scheduleGrid').addEventListener('input', function (event) {
    var input = event.target.closest ? event.target.closest('.schedule-cell') : null;
    if (!input) return;
    var cells = scheduleWeekData(true);
    var key = input.getAttribute('data-day') + '-' + input.getAttribute('data-period');
    var value = String(input.value || '').trim().slice(0, 24);
    if (value) cells[key] = value;
    else delete cells[key];
    scheduleSave();
  });
  if ($('#scheduleExportCsv')) $('#scheduleExportCsv').addEventListener('click', scheduleDownload);
  if ($('#scheduleImport')) $('#scheduleImport').addEventListener('click', function () {
    var box = $('#scheduleImportBox');
    if (box) box.open = true;
    var textarea = $('#scheduleImportText');
    if (textarea) textarea.focus();
  });
  if ($('#scheduleFilePick')) $('#scheduleFilePick').addEventListener('click', function () {
    var input = $('#scheduleFile');
    if (input) input.click();
  });
  if ($('#scheduleFile')) $('#scheduleFile').addEventListener('change', function () {
    scheduleImportFromFile(this.files && this.files[0]);
    this.value = '';
  });
  if ($('#scheduleImportApply')) $('#scheduleImportApply').addEventListener('click', function () {
    var textarea = $('#scheduleImportText');
    try {
      var used = scheduleImportApply(textarea ? textarea.value : '');
      if (used) scheduleImportStatus('已导入 ' + used + ' 格，覆盖本周');
    } catch (error) {
      scheduleImportStatus(error.message || '导入失败', true);
    }
  });
  if ($('#scheduleClear')) $('#scheduleClear').addEventListener('click', function () {
    if (!window.confirm('清空本周课程表？本机保存的当前周内容会被删除。')) return;
    SCHEDULE_DATA[scheduleCurrentWeek()] = {};
    scheduleSave();
    scheduleRender();
    toast('已清空本周课程表');
  });
  if ($('#schedulePeriodEditor')) {
    $('#schedulePeriodEditor').addEventListener('focusin', function (event) {
      var input = event.target.closest ? event.target.closest('.period-start, .period-end') : null;
      if (input) input.select();
    });
    $('#schedulePeriodEditor').addEventListener('change', function (event) {
      var input = event.target.closest ? event.target.closest('input') : null;
      if (!input) return;
      var row = input.closest('.period-row');
      if (!row) return;
      var index = Number(row.getAttribute('data-period'));
      var period = SCHEDULE_PERIODS[index];
      if (!period) return;
      if (input.classList.contains('period-name')) {
        var no = String(input.value || '').trim().slice(0, 8) || String(index + 1);
        input.value = no;
        period.no = no;
      } else {
        var field = input.classList.contains('period-start') ? 'start' : 'end';
        var time = scheduleParseLoose(input.value);
        if (!time) {
          if (String(input.value || '').trim()) toast('时间没看懂，这一节先不动；可写成 9:00、10、930 这类');
          input.value = period[field];
          return;
        }
        input.value = time;
        period[field] = time;
        period.time = period.start;
        if (scheduleParseLoose(period.end) <= scheduleParseLoose(period.start)) toast('提醒：结束时间不晚于开始时间，已按你填的保存');
      }
      scheduleSavePeriods();
      scheduleRender();
      if (typeof updateConsoleSchedule === 'function') updateConsoleSchedule();
    });
    $('#schedulePeriodEditor').addEventListener('click', function (event) {
      var button = event.target.closest ? event.target.closest('[data-period-remove]') : null;
      if (!button) return;
      if (SCHEDULE_PERIODS.length <= 1) { toast('至少保留一节'); return; }
      var index = Number(button.getAttribute('data-period-remove'));
      SCHEDULE_PERIODS.splice(index, 1);
      scheduleSavePeriods();
      scheduleRenderAll();
      toast('已删除一节');
    });
  }
  if ($('#schedulePeriodAdd')) $('#schedulePeriodAdd').addEventListener('click', function () {
    if (SCHEDULE_PERIODS.length >= 12) { toast('最多 12 节'); return; }
    var last = SCHEDULE_PERIODS[SCHEDULE_PERIODS.length - 1];
    var start = last ? last.end : '08:00';
    var end = scheduleAddMinutes(start, 45);
    SCHEDULE_PERIODS.push({ no: String(SCHEDULE_PERIODS.length + 1), start: start, end: end, time: start });
    scheduleSavePeriods();
    scheduleRenderAll();
    toast('已添加一节，可继续改名称与时间');
  });
  if ($('#schedulePeriodReset')) $('#schedulePeriodReset').addEventListener('click', function () {
    if (!window.confirm('恢复默认 8 节与时间？当前自定义作息会被替换，模板不会删除。')) return;
    SCHEDULE_PERIODS = SCHEDULE_PERIOD_DEFAULT.map(scheduleNormalizePeriod);
    scheduleSavePeriods();
    scheduleRenderAll();
    toast('已恢复默认作息');
  });
  if ($('#scheduleTemplateSave')) $('#scheduleTemplateSave').addEventListener('click', function () {
    var name = window.prompt('给这套作息起个名字', '我的作息 ' + (SCHEDULE_TEMPLATES.length + 1));
    if (name == null) return;
    name = String(name).trim().slice(0, 16);
    if (!name) { toast('模板名不能为空'); return; }
    var template = { id: 'st' + Date.now(), name: name, periods: SCHEDULE_PERIODS.map(function (period) {
      return { no: period.no, start: period.start, end: period.end };
    }) };
    SCHEDULE_TEMPLATES.unshift(template);
    SCHEDULE_TEMPLATES = SCHEDULE_TEMPLATES.slice(0, 8);
    store.set(SCHEDULE_TEMPLATE_KEY, SCHEDULE_TEMPLATES);
    scheduleTemplateRefresh();
    var select = $('#scheduleTemplateSelect');
    if (select) select.value = template.id;
    toast('已存为作息模板');
  });
  if ($('#scheduleTemplateApply')) $('#scheduleTemplateApply').addEventListener('click', function () {
    var template = scheduleTemplateCurrent();
    if (!template) { toast('先选一个作息模板'); return; }
    SCHEDULE_PERIODS = template.periods.map(scheduleNormalizePeriod);
    scheduleSavePeriods();
    scheduleRenderAll();
    toast('已套用「' + template.name + '」');
  });
  if ($('#scheduleTemplateDelete')) $('#scheduleTemplateDelete').addEventListener('click', function () {
    var template = scheduleTemplateCurrent();
    if (!template) { toast('先选一个作息模板'); return; }
    if (!window.confirm('删除模板「' + template.name + '」？')) return;
    SCHEDULE_TEMPLATES = SCHEDULE_TEMPLATES.filter(function (item) { return item.id !== template.id; });
    store.set(SCHEDULE_TEMPLATE_KEY, SCHEDULE_TEMPLATES);
    scheduleTemplateRefresh();
    toast('已删除模板');
  });
  scheduleRenderAll();

  /* ---------- 目标计划 ---------- */
  var goalPlanner = $('#goalPlanner');
  var goalForm = $('#goalForm');
  var goalTitleInput = $('#goalTitle');
  var goalStartInput = $('#goalStart');
  var goalDeadlineInput = $('#goalDeadline');
  var goalBatchesInput = $('#goalBatches');
  var goalMinutesInput = $('#goalMinutes');
  var goalLevelInput = $('#goalLevel');
  var goalTemplateSelect = $('#goalTemplateSelect');
  var goalOutput = $('#goalOutput');
  var goalSummaryNote = goalPlanner ? goalPlanner.querySelector('.goal-summary-note') : null;
  var gpPlan = store.get('ut.goalPlan', null);
  var GOAL_TEMPLATE_KEY = 'ut.goalTemplates';
  var gpTemplates = store.get(GOAL_TEMPLATE_KEY, []);
  if (!Array.isArray(gpTemplates)) gpTemplates = [];
  gpTemplates = gpTemplates.filter(function (item) {
    return item && typeof item.name === 'string' && Array.isArray(item.stages) && item.stages.length;
  }).slice(0, 8);

  function gpToday() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function gpFmtDate(date) {
    var m = date.getMonth() + 1;
    var d = date.getDate();
    return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
  }

  function gpParseDate(value) {
    var parts = String(value || '').split('-');
    if (parts.length !== 3) return null;
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isFinite(date.getTime()) ? date : null;
  }

  function gpAddDays(date, days) {
    var next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    next.setDate(next.getDate() + days);
    return next;
  }

  function gpDayDiff(from, to) {
    return Math.round((new Date(to.getFullYear(), to.getMonth(), to.getDate()) - new Date(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000);
  }

  function gpShort(date) {
    return (date.getMonth() + 1) + '月' + date.getDate() + '日';
  }

  function gpClamp(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function gpDetect(title) {
    var rules = [
      { key: 'math', re: /数学|函数|导数|几何|概率|数列|三角|不等式|向量|圆锥曲线/, label: '数学' },
      { key: 'physics', re: /物理|力学|电学|电磁|光学|热学|运动学|牛顿/, label: '物理' },
      { key: 'chemistry', re: /化学|方程式|元素|有机|无机|反应|摩尔|电解/, label: '化学' },
      { key: 'biology', re: /生物|细胞|遗传|生态|光合|呼吸|基因/, label: '生物' },
      { key: 'chinese', re: /语文|作文|阅读|文言文|古诗|现代文/, label: '语文' },
      { key: 'english', re: /英语|单词|语法|听力|写作/, label: '英语' },
      { key: 'study', re: /学习|读书|阅读|笔记|知识库/, label: '学习' },
      { key: 'teaching', re: /备课|教案|课件|课堂|教学|教研|课题|论文|命题|试卷|说课/, label: '教学' },
      { key: 'project', re: /项目|网站|开发|代码|程序|系统|作品|小程序/, label: '项目' },
      { key: 'health', re: /健身|减脂|跑步|运动|睡眠|体能|体重/, label: '健康' },
      { key: 'exam', re: /高考|月考|期中|期末|联考|统考|刷题|备考|正确率|复习/, label: '应试' }
    ];
    for (var i = 0; i < rules.length; i += 1) {
      if (rules[i].re.test(title)) return { key: rules[i].key, label: rules[i].label };
    }
    return { key: 'generic', label: '通用' };
  }

  function gpTarget(title) {
    var percent = title.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
    if (percent) return percent[1] + '%';
    var score = title.match(/(\d{2,3})\s*分/);
    if (score) return score[1] + ' 分';
    return '自己设定的验收线';
  }

  function gpStudyStages(target) {
    return [
      {
        title: '定基：把目标变成可测的起点',
        actions: [
          '从最近 2 份卷子或错题本里选 10 道代表题，限时 30–45 分钟独立做；',
          '把失分分成概念、计算、审题、时间四类，每类写一条具体证据；',
          '用一句话写下目标题型的识别信号与最终验收线（' + target + '）。'
        ],
        enter: '最近 2 份卷子、错题本和一个计时器。',
        done: '能说出 3 个主要漏洞，并留下 10 道题的诊断记录。',
        todo: '完成诊断，列出 3 个主要漏洞'
      },
      {
        title: '补基础：把漏洞补到能独立复现',
        actions: [
          '每天前 20 分钟回到定义、公式和标准例题，用自己的话写“什么时候用”；',
          '每学完一个点做 3 道基础题；错题只记错因和触发信号，不抄整题；',
          '每周挑 1 个最弱的知识点，做一次 10 分钟口头复述。'
        ],
        enter: '诊断记录已完成，知道自己先补哪 2 个点。',
        done: '基础题与例题独立完成正确率 ≥80%，每个错点都有归因。',
        todo: '每天 20 分钟补最弱的 2 个知识点'
      },
      {
        title: '专项突破：按题型建立触发信号',
        actions: [
          '把目标拆成 2 个题型块，每块连续 3 天：2 道示范题拆步骤 → 5 道同型题独立做；',
          '每组做完用 3 分钟写“看到什么条件 → 想到什么方法 → 先算哪一步”；',
          '把反复错的步骤写成一张 5 条以内的检查卡。'
        ],
        enter: '基础正确率稳定在 80% 左右，能区分目标题型。',
        done: '每块连续 5 题正确率 ≥70%，能口述完整步骤。',
        todo: '开始第一组专项：5 道同型题独立完成'
      },
      {
        title: '综合演练：把正确率搬到限时场景',
        actions: [
          '每周 1 次限时套卷或综合题组，按“审题—选法—计算—检查”固定流程；',
          '只重做错题里重复出现的类型，不平均用力；',
          '记录每次的时间分配，找出最容易超时的环节。'
        ],
        enter: '专项块正确率 ≥70%，检查卡已经能用。',
        done: '限时内完成率 ≥90%，目标题型得分率达到 ' + target + '。',
        todo: '完成一次限时综合演练并记录时间分配'
      },
      {
        title: '收尾复盘：把稳定性带到考场',
        actions: [
          '重做错题本里标红的题，只看题干，不看答案；',
          '做 1 次全真模拟，按正式时间与顺序；',
          '把 3 个高频失误写成考前检查清单，留 1 天缓冲。'
        ],
        enter: '综合演练已完成至少 1 次，错题已归类。',
        done: '错题重做正确率 ≥90%，5 分钟内能说出整类题的通用套路。',
        todo: '重做标红错题，写出考前检查清单'
      }
    ];
  }

  function gpTeachingStages() {
    return [
      {
        title: '定标：课标、学情与评价证据',
        actions: [
          '找到课标与教材对应段落，写 3 条可观察的学习目标；',
          '用 3 道题或 3 个提问做学情前测，记下典型错误；',
          '确定本课要收集哪三类评价证据：提问、板演/练习、作业。'
        ],
        enter: '教材、课标、最近一次作业或学情记录。',
        done: '目标可观察，前测有记录，评价证据明确。',
        todo: '写 3 条学习目标并完成学情前测'
      },
      {
        title: '备材：把目标变成课堂活动',
        actions: [
          '选 2 个例题或情境，标出学生最可能卡住的一步；',
          '按“导入—探究—例题—变式—小结”设计 5 个环节；',
          '每个环节写清教师动作、学生动作和预计时间。'
        ],
        enter: '学习目标与前测结果已经确定。',
        done: '40 分钟流程能落地，每个环节都有学生输出。',
        todo: '完成 40 分钟课堂流程与两份例题'
      },
      {
        title: '试讲：让同伴只挑关键问题',
        actions: [
          '按完整流程试讲 15 分钟，录音并计时；',
          '请同伴只按“目标—活动—评价”三条给反馈；',
          '优先修改最影响理解的两个环节，其余先记录不改。'
        ],
        enter: '流程与素材已成形，能找到一位同伴。',
        done: '试讲完成，收到 3 条具体反馈，已改 2 处。',
        todo: '试讲 15 分钟并收集 3 条反馈'
      },
      {
        title: '授课：用证据判断目标是否达成',
        actions: [
          '正式授课，收集提问回答、板演/练习、作业三类证据；',
          '当堂留 2 分钟小结，让学生用自己的话复述关键点；',
          '作业与学习目标一一对应，不布置无关题。'
        ],
        enter: '试讲修改已完成，材料和评价工具就绪。',
        done: '三类证据齐全，能判断每个目标是否达成。',
        todo: '按修改后的流程授课并收集三类证据'
      },
      {
        title: '复盘：把有效做法留下来',
        actions: [
          '统计目标达成度，标出最有效与最失败的活动各 1 个；',
          '写 1 页复盘：保留什么、删掉什么、下次先改什么；',
          '把课件、作业、反思归档到同一文件夹。'
        ],
        enter: '授课与作业证据已经收齐。',
        done: '有达成度数据、1 页复盘，资料可下次直接复用。',
        todo: '写 1 页课后复盘并归档资料'
      }
    ];
  }

  function gpProjectStages() {
    return [
      {
        title: '定界：范围、验收与不做清单',
        actions: [
          '用一句话写清最终交付物与验收方式；',
          '列出必须做、可以做、明确不做三类事项；',
          '找出一个最小可用版本，只保留核心路径。'
        ],
        enter: '目标、使用者和截止日期已经明确。',
        done: '有一页范围说明和 3 条验收标准。',
        todo: '写一页范围说明与 3 条验收标准'
      },
      {
        title: '原型：先跑通最短路径',
        actions: [
          '做一个可在 1 天内跑通的最小原型；',
          '只验证输入—处理—输出是否连通，不追求样式；',
          '记录跑通过程中的 3 个阻塞点。'
        ],
        enter: '范围说明完成，核心路径已选定。',
        done: '最小原型能端到端跑通，阻塞点有记录。',
        todo: '做出可跑通的最小原型'
      },
      {
        title: '核心：逐块完成并留检查点',
        actions: [
          '把核心功能拆成 3–5 个可独立验收的块；',
          '每完成一块，立即做一次真实使用测试；',
          '每块结束留一个检查点：能用、可回退、有记录。'
        ],
        enter: '原型已验证，接口和数据结构基本稳定。',
        done: '核心功能全部可用，每块都有验收记录。',
        todo: '完成第一个核心功能块并验收'
      },
      {
        title: '测试：把问题挡在交付前',
        actions: [
          '按正常路径、边界条件、异常输入各测一轮；',
          '记录问题、复现步骤和修复结果；',
          '请一个真实使用者按任务走一遍，不提示。'
        ],
        enter: '核心功能冻结，不再加新需求。',
        done: '阻断级问题清零，真实使用者能独立完成主任务。',
        todo: '完成一轮边界测试与真实使用测试'
      },
      {
        title: '交付：文档、备份与下一步',
        actions: [
          '写清启动方式、数据位置、备份与恢复步骤；',
          '做一次完整备份，并在另一目录恢复验证；',
          '列出下一版 3 个候选改进，不混进本次交付。'
        ],
        enter: '测试通过，交付物版本已经冻结。',
        done: '文档可独立使用，备份可恢复，下一版清单已记录。',
        todo: '写使用文档并做一次备份恢复验证'
      }
    ];
  }

  function gpHealthStages() {
    return [
      {
        title: '定基：安全边界与起点',
        actions: [
          '记录一周的睡眠、活动和身体感受，不加判断；',
          '确定一个可持续的最小动作，例如每天快走 15 分钟；',
          '写下必须停止或就医的信号，不硬扛。'
        ],
        enter: '没有急性伤病；有可记录的 7 天基线。',
        done: '知道自己的起点，最小动作能连续做 3 天。',
        todo: '记录 7 天基线并确定最小动作'
      },
      {
        title: '养成：先稳定频率，不追强度',
        actions: [
          '每周固定 3 次，每次只做最小动作；',
          '用同一时间、同一地点触发，减少决策成本；',
          '每周记录一次完成次数和身体感受。'
        ],
        enter: '最小动作已连续做 3 天。',
        done: '连续 2 周每周完成 3 次，无明显不适。',
        todo: '本周完成 3 次最小动作'
      },
      {
        title: '进阶：只加一个变量',
        actions: [
          '在频率稳定的前提下，只增加时长或强度中的一项；',
          '每 2 周评估一次，出现持续不适就退回上一档；',
          '保留一天完全休息。'
        ],
        enter: '连续 2 周稳定完成，身体无持续不适。',
        done: '新档位能稳定 2 周，且不影响睡眠。',
        todo: '按新档位完成 2 周并记录感受'
      },
      {
        title: '巩固：把动作嵌进生活',
        actions: [
          '把运动与固定日程绑定，例如下班后或晚饭前；',
          '准备一个出差/下雨的替代方案；',
          '每月回看一次，删掉无效动作。'
        ],
        enter: '新档位已稳定 2 周。',
        done: '中断 3 天后能自动恢复，不靠意志硬撑。',
        todo: '写一个中断后的恢复方案'
      },
      {
        title: '复盘：用趋势而不是情绪判断',
        actions: [
          '对比 4 周记录，只看频率、时长、睡眠三项；',
          '保留有效动作，停止让你疲惫且无收益的动作；',
          '设下一个 4 周的小目标。'
        ],
        enter: '已有至少 4 周记录。',
        done: '能说出一个有效动作和一个该停动作。',
        todo: '做 4 周趋势复盘'
      }
    ];
  }

  function gpGenericStages() {
    return [
      {
        title: '定基：先定义“做到了”',
        actions: [
          '把目标改写成一个可观察的结果，不用“更努力”这类词；',
          '找 3 个证据说明现在离目标有多远；',
          '写出最终验收方式：谁看、看什么、达到什么算完成。'
        ],
        enter: '目标、截止日期和可用时间已经明确。',
        done: '有一句可验收的目标和 3 条现状证据。',
        todo: '写出可验收的目标与 3 条现状证据'
      },
      {
        title: '打底：补齐最小基础',
        actions: [
          '只学/只做完成目标必需的最小部分；',
          '每天固定一段不被打断的时间；',
          '每 3 天用自己的话复述一次，找出说不清的地方。'
        ],
        enter: '验收标准已明确。',
        done: '最小基础能独立复现，说不清的点已列出。',
        todo: '完成最小基础的第一轮学习'
      },
      {
        title: '专项：只练最影响结果的部分',
        actions: [
          '按影响大小排序，先攻 1–2 个关键点；',
          '每练一组就记录错因或卡点，不重复机械劳动；',
          '每 5 组做一次对照，确认是否真的进步。'
        ],
        enter: '最小基础已经能独立复现。',
        done: '关键点连续 3 次达到预设标准。',
        todo: '完成第一组关键点专项练习'
      },
      {
        title: '整合：在真实场景跑一遍',
        actions: [
          '按最终验收方式完整做一次，不拆成练习；',
          '记录时间、卡点和外部依赖；',
          '只修影响验收的问题，不无限打磨。'
        ],
        enter: '专项练习达到预设标准。',
        done: '完整跑通一次，主要卡点有修复方案。',
        todo: '按最终验收方式完整跑一遍'
      },
      {
        title: '收尾：复盘、留档、定下一步',
        actions: [
          '对照验收标准逐条打勾，未达标的写原因；',
          '保留可复用的步骤、模板或资料；',
          '留 1 天缓冲，再决定是否进入下一轮。'
        ],
        enter: '完整演练已完成至少 1 次。',
        done: '验收标准有结论，资料可复用，下一轮目标清楚。',
        todo: '对照验收标准复盘并归档'
      }
    ];
  }

  function gpStageDefs(kind, title) {
    if (kind === 'teaching') return gpTeachingStages();
    if (kind === 'project') return gpProjectStages();
    if (kind === 'health') return gpHealthStages();
    if (kind === 'generic') return gpGenericStages();
    return gpStudyStages(gpTarget(title || goalTitleInput.value.trim()));
  }

  function gpSplitDays(total, weights) {
    var parts = weights.map(function (weight) { return Math.max(1, Math.round(total * weight)); });
    var sum = parts.reduce(function (a, b) { return a + b; }, 0);
    var index = parts.length - 1;
    while (sum < total) { parts[index] += 1; sum += 1; index = (index + 1) % parts.length; }
    while (sum > total) {
      var candidate = -1;
      for (var i = 0; i < parts.length; i += 1) {
        if (parts[i] > 1 && (candidate === -1 || parts[i] > parts[candidate])) candidate = i;
      }
      if (candidate === -1) break;
      parts[candidate] -= 1;
      sum -= 1;
    }
    return parts;
  }

  function gpBuildPlan(title, deadline, minutes, level, startDate, batchCount) {
    var startBase = startDate || gpToday();
    var totalDays = gpDayDiff(startBase, deadline) + 1;
    var domain = gpDetect(title);
    var defs = gpStageDefs(domain.key, title);
    var requested = Number(batchCount);
    var count = requested >= 3 && requested <= 5 ? requested : totalDays >= 14 ? 5 : totalDays >= 7 ? 4 : 3;
    var picked = count === 5 ? defs : count === 4 ? [defs[0], defs[1], defs[2], defs[4]] : [defs[0], defs[2], defs[4]];
    var baseWeights = count === 5
      ? [level === 'near' ? 0.06 : level === 'basic' ? 0.10 : 0.14, level === 'near' ? 0.18 : 0.27, 0.30, level === 'near' ? 0.31 : 0.21, 0.15]
      : count === 4 ? [0.14, 0.32, 0.34, 0.20] : [0.22, 0.48, 0.30];
    var allocated = gpSplitDays(totalDays, baseWeights);
    var start = startBase;
    var stages = picked.map(function (def, index) {
      var end = gpAddDays(start, allocated[index] - 1);
      var stage = {
        index: index + 1,
        title: def.title,
        actions: def.actions,
        enter: def.enter,
        done: def.done,
        todo: def.todo,
        start: gpFmtDate(start),
        end: gpFmtDate(end),
        days: allocated[index]
      };
      start = gpAddDays(end, 1);
      return stage;
    });
    return {
      title: title,
      deadline: gpFmtDate(deadline),
      start: gpFmtDate(startBase),
      minutes: minutes,
      level: level,
      batch: count,
      domain: domain.label,
      totalDays: totalDays,
      createdAt: Date.now(),
      stages: stages
    };
  }

  function gpTemplateRefresh() {
    if (!goalTemplateSelect) return;
    var current = goalTemplateSelect.value;
    goalTemplateSelect.innerHTML = '<option value="">选择已存模板</option>' + gpTemplates.map(function (item) {
      return '<option value="' + resEsc(item.id) + '">' + resEsc(item.name) + ' · ' + item.stages.length + ' 批</option>';
    }).join('');
    if (current && gpTemplates.some(function (item) { return item.id === current; })) goalTemplateSelect.value = current;
  }
  function gpTemplateCurrent() {
    if (!goalTemplateSelect || !goalTemplateSelect.value) return null;
    return gpTemplates.filter(function (item) { return item.id === goalTemplateSelect.value; })[0] || null;
  }
  function gpBuildFromTemplate(template) {
    var title = goalTitleInput.value.trim() || template.title || '模板计划';
    var start = (goalStartInput && gpParseDate(goalStartInput.value)) || gpToday();
    var deadline = gpParseDate(goalDeadlineInput.value);
    if (!deadline) {
      deadline = gpAddDays(start, Math.max(3, template.stages.reduce(function (sum, stage) { return sum + Math.max(1, Number(stage.days) || 1); }, 0)) - 1);
    }
    if (deadline < start) return null;
    var totalDays = gpDayDiff(start, deadline) + 1;
    var rawWeights = template.stages.map(function (stage) { return Math.max(1, Number(stage.days) || 1); });
    var weightSum = rawWeights.reduce(function (a, b) { return a + b; }, 0) || rawWeights.length || 1;
    var weights = rawWeights.map(function (weight) { return weight / weightSum; });
    var allocated = gpSplitDays(totalDays, weights);
    var cursor = start;
    var stages = template.stages.map(function (source, index) {
      var end = gpAddDays(cursor, allocated[index] - 1);
      var stage = {
        index: index + 1,
        title: source.title || ('阶段 ' + (index + 1)),
        actions: Array.isArray(source.actions) ? source.actions.slice() : [],
        enter: source.enter || '',
        done: source.done || '',
        todo: source.todo || '',
        start: gpFmtDate(cursor),
        end: gpFmtDate(end),
        days: allocated[index]
      };
      cursor = gpAddDays(end, 1);
      return stage;
    });
    return {
      title: title.slice(0, 90),
      deadline: gpFmtDate(deadline),
      start: gpFmtDate(start),
      minutes: gpClamp(goalMinutesInput ? goalMinutesInput.value : template.minutes, 10, 600, 60),
      level: goalLevelInput ? (goalLevelInput.value || template.level || 'basic') : (template.level || 'basic'),
      batch: stages.length,
      domain: template.domain || '通用',
      totalDays: totalDays,
      createdAt: Date.now(),
      stages: stages
    };
  }
  function gpUpdateSummary() {
    if (!goalSummaryNote) return;
    if (gpPlan && gpPlan.stages && gpPlan.stages.length) {
      goalSummaryNote.textContent = gpPlan.title + ' · ' + gpPlan.stages.length + ' 个阶段';
    } else {
      goalSummaryNote.textContent = '把目标拆成阶段、条件和下一步';
    }
  }

  function gpElement(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function gpStageElement(stage) {
    var wrapper = gpElement('div', 'goal-stage');
    var head = gpElement('div', 'goal-stage-head');
    var number = gpElement('span', 'goal-index', ('0' + stage.index).slice(-2));
    var titleWrap = gpElement('div', 'goal-stage-title');
    var heading = gpElement('h4', '', stage.title);
    var rangeRow = gpElement('div', 'goal-range-row');
    var range = gpElement('span', 'goal-range', stage.days + ' 天 · ' + gpShort(gpParseDate(stage.start)) + '–' + gpShort(gpParseDate(stage.end)));
    var editDate = gpElement('button', 'goal-date-btn', '改期');
    editDate.type = 'button';
    editDate.setAttribute('aria-label', '调整本阶段起止日期');
    editDate.addEventListener('click', function () {
      if (titleWrap.querySelector('.goal-range-edit')) return;
      var startDate = gpParseDate(stage.start);
      var endDate = gpParseDate(stage.end);
      if (!startDate || !endDate) return;
      var editor = gpElement('span', 'goal-range-edit');
      var startField = document.createElement('input');
      startField.type = 'date';
      startField.className = 'goal-date-input';
      startField.value = stage.start;
      startField.setAttribute('aria-label', '阶段开始日期');
      var split = gpElement('span', 'goal-range-tilde', '—');
      var endField = document.createElement('input');
      endField.type = 'date';
      endField.className = 'goal-date-input';
      endField.value = stage.end;
      endField.setAttribute('aria-label', '阶段结束日期');
      var saveDate = gpElement('button', 'goal-date-save', '存');
      saveDate.type = 'button';
      var cancelDate = gpElement('button', 'goal-date-cancel', '取消');
      cancelDate.type = 'button';
      editor.appendChild(startField);
      editor.appendChild(split);
      editor.appendChild(endField);
      editor.appendChild(saveDate);
      editor.appendChild(cancelDate);
      range.hidden = true;
      editDate.hidden = true;
      titleWrap.appendChild(editor);
      startField.focus();
      var closeEditor = function () {
        editor.remove();
        range.hidden = false;
        editDate.hidden = false;
      };
      cancelDate.addEventListener('click', closeEditor);
      editor.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') { event.stopPropagation(); closeEditor(); }
      });
      saveDate.addEventListener('click', function () {
        var nextStart = gpParseDate(startField.value);
        var nextEnd = gpParseDate(endField.value);
        if (!nextStart || !nextEnd) { toast('请选择完整的起止日期'); return; }
        if (nextEnd < nextStart) { toast('结束日期不能早于开始日期'); return; }
        stage.start = gpFmtDate(nextStart);
        stage.end = gpFmtDate(nextEnd);
        stage.days = gpDayDiff(nextStart, nextEnd) + 1;
        store.set('ut.goalPlan', gpPlan);
        renderGoalPlan();
        gpUpdateSummary();
        toast('阶段日期已更新');
      });
    });
    rangeRow.appendChild(range);
    rangeRow.appendChild(editDate);
    titleWrap.appendChild(heading);
    titleWrap.appendChild(rangeRow);
    var add = gpElement('button', 'chip', '加入待办');
    add.type = 'button';
    add.addEventListener('click', function () {
      var task = ('目标「' + gpPlan.title + '」· ' + stage.todo).slice(0, 120);
      if (todos.some(function (item) { return item.text === task; })) {
        toast('这一步已在待办中');
        return;
      }
      todos.unshift({ id: Date.now() + '' + Math.floor(Math.random() * 1000), text: task, done: false });
      saveTodos();
      renderTodos();
      add.textContent = '已加入';
      toast('已加入待办');
    });
    head.appendChild(number);
    head.appendChild(titleWrap);

    var actionList = gpElement('ul', 'goal-actions-list');
    stage.actions.forEach(function (action) {
      actionList.appendChild(gpElement('li', '', action));
    });

    var conditions = gpElement('div', 'goal-conditions');
    function condition(label, text) {
      var row = gpElement('div', 'goal-condition');
      row.appendChild(gpElement('b', '', label));
      row.appendChild(gpElement('span', '', text));
      return row;
    }
    conditions.appendChild(condition('开始前', stage.enter));
    conditions.appendChild(condition('完成标准', stage.done));

    wrapper.appendChild(head);
    wrapper.appendChild(actionList);
    wrapper.appendChild(conditions);
    var foot = gpElement('div', 'goal-stage-foot');
    foot.appendChild(add);
    wrapper.appendChild(foot);
    return wrapper;
  }

  function renderGoalPlan() {
    if (!goalOutput) return;
    goalOutput.innerHTML = '';
    if (!gpPlan || !Array.isArray(gpPlan.stages) || !gpPlan.stages.length) {
      goalOutput.hidden = true;
      gpUpdateSummary();
      return;
    }
    goalOutput.hidden = false;

    var overview = gpElement('div', 'goal-overview');
    var top = gpElement('div', 'goal-overview-top');
    top.appendChild(gpElement('span', 'pill', '本地计划'));
    top.appendChild(gpElement('span', 'goal-domain', gpPlan.domain || '通用'));
    var heading = gpElement('h3', '', gpPlan.title);
    var meta = gpElement('p', 'muted small', '开始 ' + gpShort(gpParseDate(gpPlan.start || gpPlan.stages[0].start)) + ' · 共 ' + gpPlan.totalDays + ' 天 · ' +
      (gpPlan.batch || gpPlan.stages.length) + ' 批 · 每天 ' + gpPlan.minutes + ' 分钟 · 约 ' +
      Math.round(gpPlan.totalDays * gpPlan.minutes / 60 * 10) / 10 + ' 小时 · 截止 ' + gpShort(gpParseDate(gpPlan.deadline)));
    overview.appendChild(top);
    overview.appendChild(heading);
    overview.appendChild(meta);

    var stages = gpElement('div', 'goal-stages');
    gpPlan.stages.forEach(function (stage) { stages.appendChild(gpStageElement(stage)); });

    var footnote = gpElement('p', 'goal-footnote', '计划是起点，不是合同：阶段完成标准没达到时，先停下补齐，不硬赶下一阶段。');

    goalOutput.appendChild(overview);
    goalOutput.appendChild(stages);
    goalOutput.appendChild(footnote);
    gpUpdateSummary();
  }

  if (goalForm) {
    if (goalStartInput && !goalStartInput.value) goalStartInput.value = gpFmtDate(gpToday());
    var savedDeadline = gpParseDate(goalDeadlineInput.value);
    if (!savedDeadline) goalDeadlineInput.value = gpFmtDate(gpAddDays(gpToday(), 28));
    if (gpPlan && gpPlan.title && Array.isArray(gpPlan.stages)) {
      goalTitleInput.value = gpPlan.title;
      goalStartInput.value = gpPlan.start || gpPlan.stages[0].start || gpFmtDate(gpToday());
      goalDeadlineInput.value = gpPlan.deadline;
      goalBatchesInput.value = String(gpPlan.batch || gpPlan.stages.length || 'auto');
      goalMinutesInput.value = String(gpPlan.minutes || 60);
      goalLevelInput.value = gpPlan.level || 'basic';
      renderGoalPlan();
    } else {
      gpPlan = null;
      renderGoalPlan();
    }
    gpTemplateRefresh();

    goalForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var title = goalTitleInput.value.trim();
      if (!title) { toast('先写下目标'); goalTitleInput.focus(); return; }
      var start = gpParseDate(goalStartInput.value) || gpToday();
      if (!goalStartInput.value) goalStartInput.value = gpFmtDate(start);
      var deadline = gpParseDate(goalDeadlineInput.value);
      if (!deadline) { toast('选一个截止日期'); return; }
      var totalDays = gpDayDiff(start, deadline) + 1;
      if (totalDays < 3) { toast('开始到截止至少留 3 天'); return; }
      var minutes = gpClamp(goalMinutesInput.value, 10, 600, 60);
      goalMinutesInput.value = String(minutes);
      var level = goalLevelInput.value || 'basic';
      gpPlan = gpBuildPlan(title.slice(0, 90), deadline, minutes, level, start, goalBatchesInput.value);
      store.set('ut.goalPlan', gpPlan);
      renderGoalPlan();
      goalPlanner.open = true;
      toast('计划已生成，阶段日期可单独改');
    });

    goalClear.addEventListener('click', function () {
      gpPlan = null;
      store.set('ut.goalPlan', null);
      renderGoalPlan();
      goalPlanner.open = false;
      toast('已清空目标计划');
    });

    if ($('#goalTemplateSave')) $('#goalTemplateSave').addEventListener('click', function () {
      if (!gpPlan || !Array.isArray(gpPlan.stages) || !gpPlan.stages.length) { toast('先生成一份计划'); return; }
      var name = window.prompt('给这个计划模板起个名字', gpPlan.title.slice(0, 12) + '模板');
      if (name == null) return;
      name = String(name).trim().slice(0, 16);
      if (!name) { toast('模板名不能为空'); return; }
      gpTemplates.unshift({
        id: 'gt' + Date.now(),
        name: name,
        title: gpPlan.title,
        minutes: gpPlan.minutes,
        level: gpPlan.level,
        domain: gpPlan.domain,
        stages: gpPlan.stages.map(function (stage) {
          return { title: stage.title, actions: stage.actions.slice(), enter: stage.enter, done: stage.done, todo: stage.todo, days: stage.days };
        })
      });
      gpTemplates = gpTemplates.slice(0, 8);
      store.set(GOAL_TEMPLATE_KEY, gpTemplates);
      gpTemplateRefresh();
      if (goalTemplateSelect) goalTemplateSelect.value = gpTemplates[0].id;
      toast('已存为计划模板');
    });
    if ($('#goalTemplateApply')) $('#goalTemplateApply').addEventListener('click', function () {
      var template = gpTemplateCurrent();
      if (!template) { toast('先选一个计划模板'); return; }
      var nextPlan = gpBuildFromTemplate(template);
      if (!nextPlan) { toast('截止日期要晚于开始日期'); return; }
      gpPlan = nextPlan;
      store.set('ut.goalPlan', gpPlan);
      goalStartInput.value = gpPlan.start;
      goalDeadlineInput.value = gpPlan.deadline;
      goalBatchesInput.value = String(gpPlan.batch);
      goalMinutesInput.value = String(gpPlan.minutes);
      goalLevelInput.value = gpPlan.level;
      renderGoalPlan();
      goalPlanner.open = true;
      toast('已套用「' + template.name + '」');
    });
    if ($('#goalTemplateDelete')) $('#goalTemplateDelete').addEventListener('click', function () {
      var template = gpTemplateCurrent();
      if (!template) { toast('先选一个计划模板'); return; }
      if (!window.confirm('删除计划模板「' + template.name + '」？')) return;
      gpTemplates = gpTemplates.filter(function (item) { return item.id !== template.id; });
      store.set(GOAL_TEMPLATE_KEY, gpTemplates);
      gpTemplateRefresh();
      toast('已删除模板');
    });
  }

  /* ---------- 番茄钟 ---------- */
  var pomoTime = $('#pomoTime');
  var pomoState = $('#pomoState');
  var pomoStart = $('#pomoStart');
  var pomoReset = $('#pomoReset');
  var pomoCount = $('#pomoCount');
  var pomoModes = $('#pomoModes');
  var pomoFocusInput = $('#pomoFocusInput');
  var pomoBreakInput = $('#pomoBreakInput');
  var pomoPromptEveryInput = $('#pomoPromptEvery');
  var pomoPromptJitterInput = $('#pomoPromptJitter');
  var pomoAutoLoopInput = $('#pomoAutoLoop');
  var pomoPromptStatus = $('#pomoPromptStatus');
  var pomoNewMode = $('#pomoNewMode');
  var POMO_BUILTINS = [
    { id: 'classic', name: '经典', focus: 25, break: 5, prompt: 0, jitter: 0, autoLoop: false },
    { id: 'deep', name: '深度', focus: 45, break: 10, prompt: 0, jitter: 0, autoLoop: false },
    { id: 'sprint', name: '冲刺', focus: 15, break: 3, prompt: 0, jitter: 0, autoLoop: false },
    { id: 'random90', name: '长专注', focus: 90, break: 20, prompt: 35, jitter: 5, autoLoop: true }
  ];
  var POMO_SAVED = 'ut.pomoModes';
  var pomoSaved = store.get(POMO_SAVED, []);
  if (!Array.isArray(pomoSaved)) pomoSaved = [];
  pomoSaved = pomoSaved.filter(function (item) {
    return item && typeof item.name === 'string';
  }).slice(0, 8).map(function (item) {
    return {
      id: String(item.id || ('pm' + Date.now())),
      name: item.name.slice(0, 12),
      focus: Math.min(180, Math.max(1, Math.round(Number(item.focus) || 25))),
      break: Math.min(60, Math.max(1, Math.round(Number(item.break) || 5))),
      prompt: Math.min(180, Math.max(0, Math.round(Number(item.prompt) || 0))),
      jitter: Math.min(30, Math.max(0, Math.round(Number(item.jitter) || 0))),
      autoLoop: item.autoLoop === true
    };
  });
  var pomoSelectedId = store.get('ut.pomoModeId', 'classic');
  var pomoDraft = store.get('ut.pomoDraft', null);
  if (!pomoDraft || typeof pomoDraft !== 'object') {
    pomoDraft = null;
  } else {
    pomoDraft = {
      focus: Math.min(180, Math.max(1, Math.round(Number(pomoDraft.focus) || 25))),
      break: Math.min(60, Math.max(1, Math.round(Number(pomoDraft.break) || 5))),
      prompt: Math.min(180, Math.max(0, Math.round(Number(pomoDraft.prompt) || 0))),
      jitter: Math.min(30, Math.max(0, Math.round(Number(pomoDraft.jitter) || 0))),
      autoLoop: pomoDraft.autoLoop === true
    };
  }
  var pomo = {
    focusMin: pomoDraft ? pomoDraft.focus : 25,
    breakMin: pomoDraft ? pomoDraft.break : 5,
    promptEvery: pomoDraft ? pomoDraft.prompt : 0,
    promptJitter: pomoDraft ? pomoDraft.jitter : 0,
    autoLoop: pomoDraft ? pomoDraft.autoLoop : false,
    promptAt: [],
    promptIndex: 0,
    phase: 'focus',
    total: 25 * 60,
    remain: 25 * 60,
    running: false,
    timer: null
  };

  /* 提示音色库：用 Web Audio 合成，不引入外部音频文件。
     新增音色只需在 POMO_SOUND_PACKS 追加一项，并提供五个事件键：
     focusStart / focusEnd / breakStart / breakEnd / toggle。 */
  var POMO_SOUND_KEY = 'ut.pomoSound';
  var POMO_SOUND_STYLE_KEY = 'ut.pomoSoundStyle';
  var POMO_VOLUME_KEY = 'ut.pomoVolume';
  var POMO_VOLUME_MIN = 40;
  var POMO_VOLUME_MAX = 150;
  var pomoSoundOn = store.get(POMO_SOUND_KEY, true) !== false;
  var pomoVolume = pomoVolumeClamp(store.get(POMO_VOLUME_KEY, 100));
  var POMO_SOUND_PACKS = [
    {
      id: 'chime',
      label: '清铃',
      desc: '清亮短促，不打断思路',
      trim: 1,
      voice: {
        osc: 'sine',
        gain: 1,
        attack: 0.006,
        partials: [
          { ratio: 1, gain: 1, decay: 1 },
          { ratio: 2.01, gain: 0.3, decay: 0.7 },
          { ratio: 3.0, gain: 0.1, decay: 0.45 }
        ]
      },
      patterns: {
        focusStart: [[659.25, 0, 0.28, 0.16], [987.77, 0.18, 0.42, 0.14]],
        focusEnd: [[880, 0, 0.3, 0.14], [659.25, 0.22, 0.45, 0.13], [523.25, 0.44, 0.55, 0.12]],
        breakStart: [[523.25, 0, 0.34, 0.12], [783.99, 0.2, 0.5, 0.12]],
        breakEnd: [[440, 0, 0.3, 0.13], [659.25, 0.2, 0.36, 0.12], [880, 0.36, 0.55, 0.13]],
        toggle: [[880, 0, 0.18, 0.1]]
      }
    },
    {
      id: 'wood',
      label: '木鱼',
      desc: '干脆木块声，短促不拖尾',
      trim: 1.8,
      voice: {
        osc: 'triangle',
        gain: 0.85,
        attack: 0.003,
        partials: [
          { ratio: 1, gain: 1, decay: 1 },
          { ratio: 2.7, gain: 0.2, decay: 0.5 }
        ]
      },
      patterns: {
        focusStart: [[620, 0, 0.1, 0.13], [780, 0.1, 0.14, 0.11]],
        focusEnd: [[620, 0, 0.13, 0.14], [520, 0.14, 0.15, 0.12], [620, 0.3, 0.22, 0.1]],
        breakStart: [[520, 0, 0.14, 0.12], [700, 0.12, 0.18, 0.1]],
        breakEnd: [[740, 0, 0.12, 0.12], [560, 0.13, 0.15, 0.1], [740, 0.3, 0.2, 0.09]],
        toggle: [[660, 0, 0.1, 0.09]]
      }
    },
    {
      id: 'glass',
      label: '琉璃',
      desc: '通透的高音，尾音带一点光',
      trim: 1.8,
      voice: {
        osc: 'sine',
        gain: 0.8,
        attack: 0.006,
        partials: [
          { ratio: 1, gain: 1, decay: 1 },
          { ratio: 2.4, gain: 0.26, decay: 0.8 },
          { ratio: 3.7, gain: 0.12, decay: 0.55 }
        ]
      },
      patterns: {
        focusStart: [[1046.5, 0, 0.35, 0.09], [1568, 0.18, 0.55, 0.08]],
        focusEnd: [[1318.5, 0, 0.35, 0.09], [1046.5, 0.2, 0.45, 0.08], [783.99, 0.4, 0.6, 0.07]],
        breakStart: [[880, 0, 0.4, 0.08], [1318.5, 0.2, 0.55, 0.07]],
        breakEnd: [[1174.7, 0, 0.4, 0.08], [880, 0.18, 0.45, 0.07], [1568, 0.36, 0.6, 0.07]],
        toggle: [[1318.5, 0, 0.25, 0.07]]
      }
    },
    {
      id: 'bronze',
      label: '铜钟',
      desc: '低沉、稳重，适合长时间专注',
      trim: 2.2,
      voice: {
        osc: 'triangle',
        gain: 0.7,
        attack: 0.01,
        partials: [
          { ratio: 1, gain: 1, decay: 1 },
          { ratio: 1.5, gain: 0.2, decay: 0.9 },
          { ratio: 2.8, gain: 0.1, decay: 0.7 }
        ]
      },
      patterns: {
        focusStart: [[392, 0, 0.7, 0.09], [523.25, 0.24, 0.8, 0.08]],
        focusEnd: [[523.25, 0, 0.65, 0.09], [392, 0.28, 0.9, 0.08], [329.63, 0.56, 1.0, 0.07]],
        breakStart: [[440, 0, 0.7, 0.08], [587.33, 0.24, 0.9, 0.07]],
        breakEnd: [[392, 0, 0.65, 0.08], [523.25, 0.26, 0.8, 0.07], [659.25, 0.5, 0.9, 0.06]],
        toggle: [[523.25, 0, 0.3, 0.07]]
      }
    },
    {
      id: 'drop',
      label: '水滴',
      desc: '水滴下坠，轻柔收束',
      trim: 2.4,
      voice: {
        osc: 'sine',
        gain: 0.9,
        attack: 0.006,
        glide: 0.72,
        partials: [
          { ratio: 1, gain: 1, decay: 0.85 },
          { ratio: 1.8, gain: 0.14, decay: 0.5 }
        ]
      },
      patterns: {
        focusStart: [[1200, 0, 0.18, 0.07], [900, 0.2, 0.28, 0.06]],
        focusEnd: [[1300, 0, 0.2, 0.07], [980, 0.22, 0.3, 0.06], [760, 0.46, 0.4, 0.05]],
        breakStart: [[1100, 0, 0.2, 0.07], [820, 0.22, 0.34, 0.06]],
        breakEnd: [[900, 0, 0.2, 0.06], [1200, 0.2, 0.28, 0.06], [900, 0.42, 0.4, 0.05]],
        toggle: [[1000, 0, 0.18, 0.06]]
      }
    },
    {
      id: 'digital',
      label: '电子',
      desc: '清晰的双音提示，直接利落',
      trim: 2.2,
      voice: {
        osc: 'square',
        gain: 0.65,
        attack: 0.002,
        partials: [{ ratio: 1, gain: 1, decay: 1 }]
      },
      patterns: {
        focusStart: [[880, 0, 0.08, 0.12], [1320, 0.12, 0.1, 0.1]],
        focusEnd: [[1320, 0, 0.07, 0.12], [1320, 0.11, 0.07, 0.11], [880, 0.22, 0.16, 0.09]],
        breakStart: [[660, 0, 0.08, 0.1], [990, 0.1, 0.12, 0.08]],
        breakEnd: [[990, 0, 0.07, 0.1], [660, 0.1, 0.07, 0.09], [1320, 0.22, 0.16, 0.08]],
        toggle: [[990, 0, 0.07, 0.06]]
      }
    }
  ];

  function pomoPackById(id) {
    var found = null;
    POMO_SOUND_PACKS.forEach(function (pack) { if (pack.id === id) found = pack; });
    return found || POMO_SOUND_PACKS[0];
  }

  function pomoVolumeClamp(value) {
    var n = value === null || value === undefined || value === '' ? 100 : Number(value);
    if (!isFinite(n)) n = 100;
    n = Math.round(n / 5) * 5;
    return Math.min(POMO_VOLUME_MAX, Math.max(POMO_VOLUME_MIN, n));
  }

  var pomoSoundStyle = pomoPackById(store.get(POMO_SOUND_STYLE_KEY, 'chime')).id;
  var pomoSoundBtn = $('#pomoSoundToggle');
  var pomoSoundStyleEl = $('#pomoSoundStyle');
  var pomoSoundPreviewBtn = $('#pomoSoundPreview');
  var pomoSoundHint = $('#pomoSoundHint');
  var pomoVolumeEl = $('#pomoVolume');
  var pomoVolumeValue = $('#pomoVolumeValue');
  var pomoAudioCtx = null;
  var pomoAudioBus = null;

  function getPomoAudio() {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!pomoAudioCtx || pomoAudioCtx.state === 'closed') {
      try { pomoAudioCtx = new Ctor(); } catch (e) { return null; }
    }
    if (pomoAudioCtx.state === 'suspended') {
      try {
        var resumed = pomoAudioCtx.resume();
        if (resumed && resumed.catch) resumed.catch(function () {});
      } catch (e) { /* 忽略 */ }
    }
    return pomoAudioCtx;
  }

  function pomoMasterGain() {
    return 2 * (pomoVolume / 100);
  }

  function ensurePomoBus(ctx) {
    if (pomoAudioBus && pomoAudioBus.ctx === ctx) return pomoAudioBus.input;
    var input = ctx.createGain();
    input.gain.value = pomoMasterGain();
    var tail = input;
    var shelf = null;
    var comp = null;
    try {
      shelf = ctx.createBiquadFilter();
      shelf.type = 'highshelf';
      shelf.frequency.value = 2600;
      shelf.gain.value = 1.5;
      tail.connect(shelf);
      tail = shelf;
    } catch (e) { shelf = null; }
    try {
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 8;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.003;
      comp.release.value = 0.22;
      tail.connect(comp);
      tail = comp;
    } catch (e) { comp = null; }
    tail.connect(ctx.destination);
    pomoAudioBus = { ctx: ctx, input: input, shelf: shelf, comp: comp };
    applyPomoVolume();
    return input;
  }

  function applyPomoVolume() {
    if (!pomoAudioBus) return;
    var gain = pomoMasterGain();
    try {
      var now = pomoAudioBus.ctx.currentTime;
      pomoAudioBus.input.gain.cancelScheduledValues(now);
      pomoAudioBus.input.gain.setTargetAtTime(gain, now, 0.02);
    } catch (e) {
      try { pomoAudioBus.input.gain.value = gain; } catch (err) { /* 忽略 */ }
    }
  }

  function unlockPomoAudio() {
    if (!pomoSoundOn) return;
    var ctx = getPomoAudio();
    if (ctx) ensurePomoBus(ctx);
  }

  function playPomoTone(ctx, freq, start, length, volume, voice, bus, trim) {
    var packVoice = voice || { osc: 'sine', gain: 1, partials: [{ ratio: 1, gain: 1, decay: 1 }] };
    var trimGain = Number(trim) || 1;
    var attack = Math.min(0.02, Math.max(0.002, Number(packVoice.attack) || 0.007));
    packVoice.partials.forEach(function (part) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var startFreq = freq * part.ratio;
      osc.type = packVoice.osc || 'sine';
      osc.frequency.setValueAtTime(startFreq, start);
      if (packVoice.glide && packVoice.glide !== 1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, startFreq * packVoice.glide), start + length * 0.8);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume * part.gain * (packVoice.gain || 1) * trimGain), start + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length * part.decay);
      osc.connect(gain);
      gain.connect(bus || ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.03);
      osc.onended = function () {
        try { osc.disconnect(); gain.disconnect(); } catch (e) { /* 已经断开 */ }
      };
    });
  }

  function playPomoChime(kind, force) {
    if (!pomoSoundOn && !force) return false;
    var ctx = getPomoAudio();
    if (!ctx) return false;
    var bus = ensurePomoBus(ctx);
    var pack = pomoPackById(pomoSoundStyle);
    var patterns = pack.patterns;
    var notes = patterns[kind] || patterns.toggle || patterns.focusStart;
    var base = ctx.currentTime + 0.02;
    notes.forEach(function (note) {
      playPomoTone(ctx, note[0], base + note[1], note[2], note[3], pack.voice, bus, pack.trim);
    });
    return true;
  }

  function renderPomoSoundOptions() {
    if (!pomoSoundStyleEl) return;
    pomoSoundStyleEl.innerHTML = POMO_SOUND_PACKS.map(function (pack) {
      return '<option value="' + resEsc(pack.id) + '">' + resEsc(pack.label) + '</option>';
    }).join('');
    pomoSoundStyleEl.value = pomoSoundStyle;
  }

  function updatePomoSoundFold() {
    var fold = $('.pomo-sound-fold');
    if (!fold) return;
    var metaText = pomoPackById(pomoSoundStyle).label + ' · ' + pomoVolume + '%' + (pomoSoundOn ? '' : ' · 音效关');
    fold.setAttribute('data-fold-meta', metaText);
    var foldMeta = fold.querySelector('.fold-meta');
    if (foldMeta) foldMeta.textContent = metaText;
  }

  function renderPomoSound() {
    var pack = pomoPackById(pomoSoundStyle);
    if (pomoSoundBtn) {
      pomoSoundBtn.textContent = pomoSoundOn ? '音效 开' : '音效 关';
      pomoSoundBtn.setAttribute('aria-pressed', pomoSoundOn ? 'true' : 'false');
    }
    if (pomoSoundStyleEl) pomoSoundStyleEl.value = pack.id;
    if (pomoSoundHint) pomoSoundHint.textContent = pack.desc;
    if (pomoVolumeEl) {
      pomoVolumeEl.value = String(pomoVolume);
      pomoVolumeEl.setAttribute('aria-valuetext', pomoVolume + '%');
    }
    if (pomoVolumeValue) pomoVolumeValue.textContent = pomoVolume + '%';
    updatePomoSoundFold();
    if (pomoSoundPreviewBtn) pomoSoundPreviewBtn.setAttribute('aria-label', '试听' + pack.label);
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function pomoFindMode(id) {
    var found = null;
    POMO_BUILTINS.concat(pomoSaved).forEach(function (item) {
      if (item.id === id) found = item;
    });
    return found;
  }

  function pomoClamp(value, min, max, fallback) {
    var n = Number(value);
    if (!isFinite(n)) n = fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
  }

  function pomoReadInputs() {
    var focus = pomoClamp(pomoFocusInput.value, 1, 180, pomo.focusMin);
    var rest = pomoClamp(pomoBreakInput.value, 1, 60, pomo.breakMin);
    var prompt = pomoPromptEveryInput ? pomoClamp(pomoPromptEveryInput.value, 0, 180, pomo.promptEvery) : pomo.promptEvery;
    var jitter = pomoPromptJitterInput ? pomoClamp(pomoPromptJitterInput.value, 0, 30, pomo.promptJitter) : pomo.promptJitter;
    var loop = !!(pomoAutoLoopInput && pomoAutoLoopInput.classList.contains('active'));
    pomoFocusInput.value = String(focus);
    pomoBreakInput.value = String(rest);
    if (pomoPromptEveryInput) pomoPromptEveryInput.value = String(prompt);
    if (pomoPromptJitterInput) pomoPromptJitterInput.value = String(jitter);
    return { focus: focus, rest: rest, prompt: prompt, jitter: jitter, loop: loop };
  }

  function pomoBuildPromptSchedule() {
    pomo.promptAt = [];
    pomo.promptIndex = 0;
    if (pomo.phase !== 'focus' || !pomo.promptEvery) return;
    var total = pomo.focusMin * 60;
    var every = pomo.promptEvery * 60;
    var jitter = pomo.promptJitter * 60;
    var at = 0;
    for (var i = 0; i < 240; i += 1) {
      var gap = every;
      if (jitter > 0) gap += (Math.random() * 2 - 1) * jitter;
      gap = Math.max(30, Math.round(gap));
      at += gap;
      if (at >= total - 30) break;
      pomo.promptAt.push(at);
    }
  }

  function pomoSetPromptConfig(prompt, jitter, autoLoop) {
    pomo.promptEvery = pomoClamp(prompt, 0, 180, 0);
    pomo.promptJitter = pomoClamp(jitter, 0, 30, 0);
    pomo.autoLoop = !!autoLoop;
    if (pomoPromptEveryInput) pomoPromptEveryInput.value = String(pomo.promptEvery);
    if (pomoPromptJitterInput) pomoPromptJitterInput.value = String(pomo.promptJitter);
    if (pomoAutoLoopInput) {
      pomoAutoLoopInput.classList.toggle('active', pomo.autoLoop);
      pomoAutoLoopInput.setAttribute('aria-pressed', pomo.autoLoop ? 'true' : 'false');
    }
    pomoBuildPromptSchedule();
  }

  function pomoPhaseTotal() {
    return (pomo.phase === 'focus' ? pomo.focusMin : pomo.breakMin) * 60;
  }

  function pomoSetDurations(focus, rest, resetPhase) {
    pomo.focusMin = focus;
    pomo.breakMin = rest;
    pomoFocusInput.value = String(focus);
    pomoBreakInput.value = String(rest);
    if (resetPhase !== false) pomo.phase = 'focus';
    pomo.total = pomoPhaseTotal();
    pomo.remain = pomo.total;
    pomoBuildPromptSchedule();
  }

  function renderPomoModes() {
    if (!pomoModes) return;
    pomoModes.innerHTML = '';
    POMO_BUILTINS.concat(pomoSaved).forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'chip' + (item.id === pomoSelectedId ? ' active' : '');
      button.textContent = item.name + ' ' + item.focus + '/' + item.break + (item.prompt ? ' · 随机' : '');
      button.title = item.prompt ? ('每 ' + item.prompt + ' 分 ± ' + item.jitter + ' 分提示' + (item.autoLoop ? '；连续循环' : '')) : '到点切换，手动开始下一段';
      button.addEventListener('click', function () { pomoSelectMode(item.id); });
      pomoModes.appendChild(button);
    });
    if (!pomoFindMode(pomoSelectedId)) {
      var transient = document.createElement('span');
      transient.className = 'chip active';
      transient.textContent = '自定义 ' + pomo.focusMin + '/' + pomo.breakMin + (pomo.promptEvery ? ' · 随机' : '');
      pomoModes.appendChild(transient);
    }
    var customSelected = pomoSelectedId && !POMO_BUILTINS.some(function (item) { return item.id === pomoSelectedId; });
    $('#pomoDeleteMode').hidden = !customSelected;
  }

  function pomoSelectMode(id, announce) {
    var item = pomoFindMode(id);
    if (!item) return;
    stopPomodoro();
    pomoSelectedId = id;
    pomoDraft = null;
    store.set('ut.pomoDraft', null);
    store.set('ut.pomoModeId', id);
    pomoSetPromptConfig(item.prompt || 0, item.jitter || 0, item.autoLoop === true);
    pomoSetDurations(item.focus, item.break, true);
    pomoNewMode.hidden = true;
    renderPomoModes();
    renderPomodoro();
    if (announce) toast('已切换：' + item.name);
  }

  function ensurePomoSelection() {
    var item = pomoFindMode(pomoSelectedId);
    if (!item && pomoDraft) {
      pomoSetPromptConfig(pomoDraft.prompt || 0, pomoDraft.jitter || 0, pomoDraft.autoLoop === true);
      pomoSetDurations(pomoDraft.focus, pomoDraft.break, true);
      return;
    }
    if (!item) {
      pomoSelectedId = 'classic';
      item = pomoFindMode('classic');
    }
    pomoSetPromptConfig(item.prompt || 0, item.jitter || 0, item.autoLoop === true);
    pomoSetDurations(item.focus, item.break, true);
  }

  function renderPomodoro() {
    pomoTime.textContent = formatTime(pomo.remain);
    var atStart = pomo.remain === pomo.total;
    pomoStart.textContent = pomo.running ? '暂停' : (atStart ? (pomo.phase === 'focus' ? '开始' : '开始休息') : '继续');
    pomoState.textContent = pomo.running
      ? (pomo.phase === 'focus' ? '专注中…' : '休息中…')
      : (atStart ? (pomo.phase === 'focus' ? '准备开始' : '休息一下') : '已暂停');
    if (pomoPromptStatus) {
      var promptText = '';
      if (pomo.phase !== 'focus') {
        promptText = '休息中 · 下一轮专注重新随机';
      } else if (!pomo.promptEvery) {
        promptText = '随机提示已关闭';
      } else if (!pomo.promptAt.length) {
        promptText = '本轮专注内没有提示（间隔比专注长）';
      } else if (pomo.promptIndex >= pomo.promptAt.length) {
        promptText = '本轮提示已完成；专注结束会再响一次';
      } else {
        var promptLeft = Math.max(0, pomo.promptAt[pomo.promptIndex] - (pomo.total - pomo.remain));
        promptText = '下一次提示 ' + formatTime(promptLeft) + ' · 第 ' + (pomo.promptIndex + 1) + '/' + pomo.promptAt.length + ' 次';
      }
      pomoPromptStatus.textContent = promptText;
      pomoPromptStatus.classList.toggle('is-on', pomo.phase === 'focus' && !!pomo.promptEvery && pomo.promptAt.length > 0);
    }
    publishPomodoroState();
  }

  function tickPomodoro() {
    pomo.remain -= 1;
    if (pomo.remain <= 0) {
      stopPomodoro();
      if (pomo.phase === 'focus') {
        var today = store.get('ut.pomoDate', '');
        var now = new Date().toDateString();
        var count = today === now ? store.get('ut.pomoCount', 0) : 0;
        if (today !== now) store.set('ut.pomoDate', now);
        store.set('ut.pomoCount', count + 1);
        renderPomodoroCount();
        toast('专注完成，休息 ' + pomo.breakMin + ' 分钟' + (pomo.autoLoop ? '（自动开始）' : ''));
        pomo.phase = 'break';
        playPomoChime('focusEnd');
      } else {
        toast('休息结束，开始下一轮专注' + (pomo.autoLoop ? '（自动开始）' : ''));
        pomo.phase = 'focus';
        playPomoChime('breakEnd');
      }
      pomo.total = pomoPhaseTotal();
      pomo.remain = pomo.total;
      pomoBuildPromptSchedule();
      if (pomo.autoLoop) startPomodoro(true);
    } else {
      var elapsed = pomo.total - pomo.remain;
      while (pomo.promptIndex < pomo.promptAt.length && elapsed >= pomo.promptAt[pomo.promptIndex]) {
        playPomoChime('prompt');
        pomo.promptIndex += 1;
      }
    }
    renderPomodoro();
  }

  function startPomodoro(silent) {
    if (pomo.running) return;
    if (!silent) unlockPomoAudio();
    var fromBeginning = pomo.remain === pomo.total;
    pomo.running = true;
    pomo.timer = setInterval(tickPomodoro, 1000);
    renderPomodoro();
    if (fromBeginning && !silent) playPomoChime(pomo.phase === 'focus' ? 'focusStart' : 'breakStart');
  }

  function stopPomodoro() {
    pomo.running = false;
    clearInterval(pomo.timer);
    pomo.timer = null;
    renderPomodoro();
  }

  function renderPomodoroCount() {
    var today = store.get('ut.pomoDate', '');
    var count = today === new Date().toDateString() ? store.get('ut.pomoCount', 0) : 0;
    pomoCount.textContent = '今日已完成专注 ' + count + ' 个番茄';
  }

  function pomoTodayCount() {
    var today = store.get('ut.pomoDate', '');
    return today === new Date().toDateString() ? Number(store.get('ut.pomoCount', 0)) || 0 : 0;
  }

  function pomoSnapshot() {
    var mode = pomoFindMode(pomoSelectedId);
    return {
      phase: pomo.phase,
      running: !!pomo.running,
      remain: pomo.remain,
      total: pomo.total,
      focusMin: pomo.focusMin,
      breakMin: pomo.breakMin,
      autoLoop: !!pomo.autoLoop,
      count: pomoTodayCount(),
      mode: mode ? mode.name : (pomoDraft ? '自定义' : '经典专注'),
      label: pomo.phase === 'focus' ? '专注' : '休息'
    };
  }

  function publishPomodoroState() {
    if (/(?:\?|&)float=/.test(location.search || '')) return;
    if (!window.MOJ_DESKTOP || typeof window.MOJ_DESKTOP.publishPomodoro !== 'function') return;
    try { window.MOJ_DESKTOP.publishPomodoro(pomoSnapshot()); } catch (err) {}
  }

  function resetPomodoro() {
    stopPomodoro();
    pomo.phase = 'focus';
    pomo.total = pomo.focusMin * 60;
    pomo.remain = pomo.total;
    pomoBuildPromptSchedule();
    renderPomodoro();
  }

  function applyPomodoroDurations(silent) {
    var value = pomoReadInputs();
    stopPomodoro();
    pomoSetPromptConfig(value.prompt, value.jitter, value.loop);
    pomoSetDurations(value.focus, value.rest, true);
    pomoSelectedId = '';
    pomoDraft = { focus: value.focus, break: value.rest, prompt: value.prompt, jitter: value.jitter, autoLoop: value.loop };
    store.set('ut.pomoDraft', pomoDraft);
    store.set('ut.pomoModeId', '');
    pomoNewMode.hidden = true;
    renderPomoModes();
    renderPomodoro();
    if (!silent) {
      var promptNote = value.prompt ? ' / 每 ' + value.prompt + '±' + value.jitter + ' 分提示' : ' / 随机提示关闭';
      toast('已应用：专注 ' + value.focus + ' 分 / 休息 ' + value.rest + ' 分' + promptNote + (value.loop ? ' / 连续循环' : ''));
    }
    return value;
  }

  if (pomoAutoLoopInput) {
    pomoAutoLoopInput.addEventListener('click', function () {
      var on = !this.classList.contains('active');
      this.classList.toggle('active', on);
      this.setAttribute('aria-pressed', on ? 'true' : 'false');
      pomo.autoLoop = on;
    });
  }

  pomoStart.addEventListener('click', function () {
    if (pomo.running) { stopPomodoro(); } else { startPomodoro(); }
  });

  if (pomoSoundBtn) {
    pomoSoundBtn.addEventListener('click', function () {
      pomoSoundOn = !pomoSoundOn;
      store.set(POMO_SOUND_KEY, pomoSoundOn);
      renderPomoSound();
      if (pomoSoundOn) {
        if (!playPomoChime('toggle')) {
          pomoSoundOn = false;
          store.set(POMO_SOUND_KEY, false);
          renderPomoSound();
          toast('当前浏览器不支持合成提示音');
        } else {
          toast('提示音已开启');
        }
      } else {
        toast('提示音已关闭');
      }
    });
  }

  if (pomoSoundStyleEl) {
    pomoSoundStyleEl.addEventListener('change', function () {
      var pack = pomoPackById(this.value);
      pomoSoundStyle = pack.id;
      store.set(POMO_SOUND_STYLE_KEY, pack.id);
      renderPomoSound();
      if (pomoSoundOn) playPomoChime('focusStart');
      toast('提示音：' + pack.label + ' · ' + pack.desc);
    });
  }

  if (pomoSoundPreviewBtn) {
    pomoSoundPreviewBtn.addEventListener('click', function () {
      if (!playPomoChime('focusStart', true)) {
        toast('当前浏览器不支持合成提示音');
        return;
      }
      toast('试听：' + pomoPackById(pomoSoundStyle).label + (pomoSoundOn ? '' : '（音效仍关闭）'));
    });
  }

  if (pomoVolumeEl) {
    pomoVolumeEl.addEventListener('input', function () {
      pomoVolume = pomoVolumeClamp(this.value);
      if (pomoVolumeValue) pomoVolumeValue.textContent = pomoVolume + '%';
      this.setAttribute('aria-valuetext', pomoVolume + '%');
      updatePomoSoundFold();
      applyPomoVolume();
      store.set(POMO_VOLUME_KEY, pomoVolume);
    });
    pomoVolumeEl.addEventListener('change', function () {
      toast('提示音音量：' + pomoVolume + '%');
    });
  }

  function unlockPomoAudioOnce() {
    unlockPomoAudio();
    document.removeEventListener('pointerdown', unlockPomoAudioOnce);
  }
  document.addEventListener('pointerdown', unlockPomoAudioOnce);

  pomoReset.addEventListener('click', function () {
    resetPomodoro();
  });

  $('#pomoApply').addEventListener('click', function () { applyPomodoroDurations(false); });

  $('#pomoSaveMode').addEventListener('click', function () {
    var value = applyPomodoroDurations(true);
    $('#pomoNewHint').textContent = '专注 ' + value.focus + ' 分 / 休息 ' + value.rest + ' 分' +
      (value.prompt ? ' / 每 ' + value.prompt + '±' + value.jitter + ' 分提示' : ' / 无随机提示') +
      (value.loop ? ' / 连续循环' : '');
    $('#pomoNewName').value = '';
    pomoNewMode.hidden = false;
    $('#pomoNewName').focus();
  });

  $('#pomoNewCancel').addEventListener('click', function () {
    pomoNewMode.hidden = true;
  });

  $('#pomoNewSave').addEventListener('click', function () {
    var name = $('#pomoNewName').value.trim();
    if (!name) { toast('先给模式起个名字'); return; }
    var exists = POMO_BUILTINS.concat(pomoSaved).some(function (item) {
      return item.name.toLowerCase() === name.toLowerCase();
    });
    if (exists) { toast('已有同名模式'); return; }
    var value = pomoReadInputs();
    if (pomoSaved.length >= 8) {
      toast('自定义模式最多 8 个，先删一个再存');
      return;
    }
    var item = { id: 'pm' + Date.now().toString(36), name: name.slice(0, 12), focus: value.focus, break: value.rest, prompt: value.prompt, jitter: value.jitter, autoLoop: value.loop };
    pomoSaved.push(item);
    store.set(POMO_SAVED, pomoSaved);
    pomoSelectedId = item.id;
    pomoDraft = null;
    store.set('ut.pomoDraft', null);
    store.set('ut.pomoModeId', item.id);
    pomoSetPromptConfig(item.prompt, item.jitter, item.autoLoop);
    pomoSetDurations(item.focus, item.break, true);
    pomoNewMode.hidden = true;
    renderPomoModes();
    renderPomodoro();
    toast('已保存模式：' + item.name);
  });

  $('#pomoDeleteMode').addEventListener('click', function () {
    var item = pomoFindMode(pomoSelectedId);
    if (!item || POMO_BUILTINS.some(function (builtin) { return builtin.id === item.id; })) return;
    if (!window.confirm('删除模式“' + item.name + '”？当前计时会重置。')) return;
    pomoSaved = pomoSaved.filter(function (mode) { return mode.id !== item.id; });
    store.set(POMO_SAVED, pomoSaved);
    pomoSelectedId = 'classic';
    pomoDraft = null;
    store.set('ut.pomoDraft', null);
    store.set('ut.pomoModeId', 'classic');
    var classic = pomoFindMode('classic');
    pomoSetPromptConfig(classic.prompt || 0, classic.jitter || 0, classic.autoLoop === true);
    pomoSetDurations(classic.focus, classic.break, true);
    renderPomoModes();
    renderPomodoro();
    toast('已删除模式');
  });

  ensurePomoSelection();
  pomo.total = pomoPhaseTotal();
  pomo.remain = pomo.total;
  renderPomoModes();
  renderPomodoro();
  renderPomodoroCount();
  renderPomoSoundOptions();
  renderPomoSound();

  window.MOJ_POMO = {
    snapshot: pomoSnapshot,
    toggle: function () {
      if (pomo.running) stopPomodoro();
      else startPomodoro();
    },
    start: function () { startPomodoro(); },
    stop: function () { stopPomodoro(); },
    reset: resetPomodoro,
    selectMode: function (id) { pomoSelectMode(id); },
    configure: function (focus, rest) {
      var focusMin = pomoClamp(focus, 1, 180, pomo.focusMin);
      var restMin = pomoClamp(rest, 1, 60, pomo.breakMin);
      stopPomodoro();
      pomoSetDurations(focusMin, restMin, true);
      pomoSelectedId = '';
      pomoDraft = {
        focus: focusMin,
        break: restMin,
        prompt: pomo.promptEvery,
        jitter: pomo.promptJitter,
        autoLoop: pomo.autoLoop
      };
      store.set('ut.pomoDraft', pomoDraft);
      store.set('ut.pomoModeId', '');
      renderPomoModes();
      renderPomodoro();
      toast('番茄钟：专注 ' + focusMin + ' 分 / 休息 ' + restMin + ' 分');
    }
  };

  /* ---------- 计算器 ---------- */
  var calcExpr = $('#calcExpr');
  var calcValue = $('#calcValue');
  var expression = '';
  var calcAns = Number(store.get('ut.calcAns', 0)) || 0;
  var calcMemory = Number(store.get('ut.calcMem', 0)) || 0;

  var CALC_ANGLE = 'DEG';
  var CALC_MODE = 'all';
  var CALC_MODE_NOTES = {
    all: '普通按键、科学按键、进阶工具、基础公式速算与按键说明按顺序展开，按需使用。'
  };
  var CALC_CONST = { pi: Math.PI, e: Math.E, ans: calcAns };
  var CALC_SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': '^' };

  function calcRad(x) {
    if (CALC_ANGLE === 'DEG') return x * Math.PI / 180;
    if (CALC_ANGLE === 'GRAD') return x * Math.PI / 200;
    return x;
  }
  function calcDeg(x) {
    if (CALC_ANGLE === 'DEG') return x * 180 / Math.PI;
    if (CALC_ANGLE === 'GRAD') return x * 200 / Math.PI;
    return x;
  }

  function calcFact(n) {
    if (n < 0 || Math.floor(n) !== n || n > 170) throw new Error('阶乘只支持 0–170 的整数');
    var total = 1;
    for (var i = 2; i <= n; i++) total *= i;
    return total;
  }

  var CALC_FUNCS = {
    sqrt: Math.sqrt,
    cbrt: function (x) { return Math.cbrt ? Math.cbrt(x) : Math.pow(x, 1 / 3); },
    root: function (n, x) {
      if (n === 0) throw new Error('根指数不能为 0');
      if (x < 0 && Math.abs(n % 2) === 1) return -Math.pow(-x, 1 / n);
      return Math.pow(x, 1 / n);
    },
    abs: Math.abs,
    exp: Math.exp,
    ln: Math.log,
    log: function (x) { return Math.log10 ? Math.log10(x) : Math.log(x) / Math.LN10; },
    logb: function (x, base) {
      if (x <= 0 || base <= 0 || base === 1) throw new Error('对数的真数与底数必须为正，底数不能为 1');
      return Math.log(x) / Math.log(base);
    },
    sin: function (x) { return Math.sin(calcRad(x)); },
    cos: function (x) { return Math.cos(calcRad(x)); },
    tan: function (x) { return Math.tan(calcRad(x)); },
    sind: function (x) { return Math.sin(x * Math.PI / 180); },
    cosd: function (x) { return Math.cos(x * Math.PI / 180); },
    tand: function (x) { return Math.tan(x * Math.PI / 180); },
    asin: function (x) { return calcDeg(Math.asin(x)); },
    acos: function (x) { return calcDeg(Math.acos(x)); },
    atan: function (x) { return calcDeg(Math.atan(x)); },
    asind: function (x) { return Math.asin(x) * 180 / Math.PI; },
    acosd: function (x) { return Math.acos(x) * 180 / Math.PI; },
    atand: function (x) { return Math.atan(x) * 180 / Math.PI; },
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    asinh: Math.asinh,
    acosh: Math.acosh,
    atanh: Math.atanh,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    trunc: Math.trunc,
    sign: Math.sign,
    hypot: function () { return Math.hypot.apply(Math, arguments); },
    min: function () { return Math.min.apply(Math, arguments); },
    max: function () { return Math.max.apply(Math, arguments); },
    mod: function (a, b) { return ((a % b) + b) % b; },
    gcd: function (a, b) {
      a = Math.abs(a); b = Math.abs(b);
      while (b) { var t = b; b = a % b; a = t; }
      return a;
    },
    lcm: function (a, b) {
      if (!a || !b) return 0;
      return Math.abs(a * b) / CALC_FUNCS.gcd(a, b);
    },
    npr: function (n, k) { return calcFact(n) / calcFact(n - k); },
    ncr: function (n, k) { return calcFact(n) / (calcFact(k) * calcFact(n - k)); },
    rand: function () { return Math.random(); },
    randint: function (a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  };

  function calcFmtRaw(num) {
    if (!isFinite(num)) return 'NaN';
    var abs = Math.abs(num);
    if (abs >= 1e12 || (abs < 1e-6 && num !== 0)) return num.toExponential(6);
    return String(Math.round(num * 1e10) / 1e10);
  }

  function calcFmt(num) {
    if (!isFinite(num)) return '无法计算';
    if (window.MOJ_CORE && window.MOJ_CORE.formatNumber) return window.MOJ_CORE.formatNumber(num);
    return calcFmtRaw(num).replace('-', '−');
  }
  window.MOJU_CALC_FMT = calcFmt;
  window.MOJU_CALC_RAW = calcFmtRaw;

  // 负数参与乘方时加括号，避免把 (-3)² 写成 -3²
  function calcSq(num) {
    var s = calcFmt(num);
    return num < 0 ? '(' + s + ')' : s;
  }

  function calcTokenize(src) {
    src = String(src).replace(/[−–—]/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
    var re = /(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_][A-Za-z0-9_]*|[+\-*\/^!%(),])/g;
    var tokens = [];
    var match;
    while ((match = re.exec(src))) tokens.push(match[0]);
    if (!tokens.length) throw new Error('表达式为空');
    return tokens;
  }

  function calcParse(src) {
    var tokens = calcTokenize(src);
    var pos = 0;

    function peek() { return tokens[pos]; }
    function isName(token) { return typeof token === 'string' && /^[A-Za-z_]/.test(token); }

    function parsePrimary() {
      var token = tokens[pos];
      if (token === undefined) throw new Error('表达式不完整');
      if (/^\d/.test(token) || token === '.') {
        pos++;
        return { type: 'num', value: parseFloat(token) };
      }
      if (token === '(') {
        pos++;
        var inner = parseSum();
        if (tokens[pos] !== ')') throw new Error('缺少右括号');
        pos++;
        return inner;
      }
      if (isName(token)) {
        pos++;
        var name = token.toLowerCase();
        if (CALC_CONST.hasOwnProperty(name)) return { type: 'num', value: CALC_CONST[name] };
        if (tokens[pos] === '(') {
          if (!CALC_FUNCS[name]) throw new Error('不支持函数：' + name);
          pos++;
          var args = [];
          if (tokens[pos] !== ')') {
            args.push(parseSum());
            while (tokens[pos] === ',') {
              pos++;
              args.push(parseSum());
            }
          }
          if (tokens[pos] !== ')') throw new Error('缺少右括号');
          pos++;
          return { type: 'func', name: name, args: args };
        }
        return { type: 'var', name: name };
      }
      throw new Error('无法识别：' + token);
    }

    function parsePostfix() {
      var node = parsePrimary();
      while (tokens[pos] === '!' || tokens[pos] === '%') {
        var op = tokens[pos++];
        node = op === '!' ? { type: 'fact', arg: node } : { type: 'pct', arg: node };
      }
      return node;
    }

    function parsePower() {
      var base = parsePostfix();
      if (tokens[pos] === '^') {
        pos++;
        return { type: 'bin', op: '^', left: base, right: parseUnary() };
      }
      return base;
    }

    function parseUnary() {
      if (tokens[pos] === '-') { pos++; return { type: 'neg', arg: parseUnary() }; }
      if (tokens[pos] === '+') { pos++; return parseUnary(); }
      return parsePower();
    }

    function parseProduct() {
      var node = parseUnary();
      while (true) {
        var token = tokens[pos];
        if (token === '*' || token === '/') {
          pos++;
          node = { type: 'bin', op: token, left: node, right: parseUnary() };
        } else if (token === '(' || isName(token)) {
          node = { type: 'bin', op: '*', left: node, right: parseUnary() };
        } else {
          break;
        }
      }
      return node;
    }

    function parseSum() {
      var node = parseProduct();
      while (tokens[pos] === '+' || tokens[pos] === '-') {
        var op = tokens[pos++];
        node = { type: 'bin', op: op, left: node, right: parseProduct() };
      }
      return node;
    }

    var ast = parseSum();
    if (pos < tokens.length) throw new Error('无法识别：' + tokens[pos]);
    return ast;
  }

  function calcEval(node, steps, vars) {
    switch (node.type) {
      case 'num':
        return node.value;
      case 'var': {
        var key = node.name;
        if (vars && Object.prototype.hasOwnProperty.call(vars, key)) {
          var value = Number(vars[key]);
          if (!isFinite(value)) throw new Error('变量 ' + key + ' 不是有效数字');
          return value;
        }
        throw new Error('未知变量：' + key);
      }
      case 'neg': {
        var negValue = calcEval(node.arg, steps, vars);
        var negResult = -negValue;
        if (steps) steps.push('−(' + calcFmt(negValue) + ') = ' + calcFmt(negResult));
        return negResult;
      }
      case 'bin': {
        var left = calcEval(node.left, steps, vars);
        var right = calcEval(node.right, steps, vars);
        var result;
        if (node.op === '+') result = left + right;
        else if (node.op === '-') result = left - right;
        else if (node.op === '*') result = left * right;
        else if (node.op === '/') {
          if (right === 0) throw new Error('除数不能为 0');
          result = left / right;
        } else if (node.op === '^') result = Math.pow(left, right);
        if (!isFinite(result)) throw new Error('结果超出范围');
        if (steps) steps.push(calcFmt(left) + ' ' + (CALC_SYMBOL[node.op] || node.op) + ' ' + calcFmt(right) + ' = ' + calcFmt(result));
        return result;
      }
      case 'func': {
        var args = (node.args || []).map(function (argNode) { return calcEval(argNode, steps, vars); });
        var func = CALC_FUNCS[node.name];
        if (!func) throw new Error('不支持函数：' + node.name);
        var funcResult = func.apply(null, args);
        if (!isFinite(funcResult)) throw new Error('函数 ' + node.name + ' 在 ' + args.map(calcFmt).join(', ') + ' 处无实数值');
        if (steps) steps.push(node.name + '(' + args.map(calcFmt).join(', ') + ') = ' + calcFmt(funcResult));
        return funcResult;
      }
      case 'fact': {
        var n = calcEval(node.arg, steps, vars);
        var total = calcFact(n);
        if (steps) steps.push(calcFmt(n) + '! = ' + calcFmt(total));
        return total;
      }
      case 'pct': {
        var p = calcEval(node.arg, steps, vars);
        var pctResult = p / 100;
        if (steps) steps.push(calcFmt(p) + '% = ' + calcFmt(pctResult));
        return pctResult;
      }
      default:
        throw new Error('无法计算');
    }
  }

  function calcEvaluate(src, vars) {
    var steps = [];
    var ast = calcParse(src);
    var value = calcEval(ast, steps, vars);
    if (!isFinite(value)) throw new Error('无法计算');
    return { value: value, steps: steps };
  }

  function calcFraction(num) {
    if (!isFinite(num) || Math.abs(num) > 1e7) return '';
    var sign = num < 0 ? '−' : '';
    var x = Math.abs(num);
    for (var d = 1; d <= 9999; d++) {
      var n = Math.round(x * d);
      if (Math.abs(x - n / d) < 1e-10) {
        if (d === 1) return '';
        var g = CALC_FUNCS.gcd(n, d);
        return sign + (n / g) + '/' + (d / g);
      }
    }
    return '';
  }

  function updateCalcMeta() {
    if ($('#calcMem')) $('#calcMem').textContent = 'M：' + calcFmt(calcMemory);
    if ($('#calcAns')) $('#calcAns').textContent = 'Ans：' + calcFmt(calcAns);
  }

  function renderCalcSteps(steps) {
    var list = $('#calcSteps');
    if (!list) return;
    list.innerHTML = '';
    (steps || []).slice(0, 12).forEach(function (line) {
      var li = document.createElement('li');
      li.textContent = line;
      list.appendChild(li);
    });
    if (steps && steps.length > 12) {
      var more = document.createElement('li');
      more.textContent = '… 其余 ' + (steps.length - 12) + ' 步已省略';
      list.appendChild(more);
    }
  }

  function superscriptNumber(value) {
    var map = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻', '−': '⁻' };
    return String(value).split('').map(function (ch) { return map[ch] || ch; }).join('');
  }

  function displayExpression() {
    return expression
      .replace(/sqrt\(/g, '√(')
      .replace(/\bpi\b/g, 'π')
      .replace(/\^(-?\d+)/g, function (_, power) { return superscriptNumber(power); })
      .replace(/\*/g, '×')
      .replace(/\//g, '÷')
      .replace(/-/g, '−');
  }

  function renderCalc(preview) {
    if (!expression) {
      calcExpr.innerHTML = '&nbsp;';
      if (preview) calcValue.textContent = '0';
      return;
    }
    calcExpr.innerHTML = resEsc(displayExpression());
    if (preview) {
      try {
        var result = calcFmt(calcEvaluate(expression).value);
        calcValue.textContent = result;
      } catch (e) {
        calcValue.textContent = '…';
      }
    }
  }

  function setCalcFoldOpen(id, open) {
    var fold = $('#' + id);
    if (!fold || !fold.dataset.foldReady) return;
    var body = fold.querySelector('.fold-body');
    var toggle = fold.querySelector('.fold-toggle');
    if (!body || !toggle) return;
    if (body.hidden !== !open) toggle.click();
  }

  function syncCalcFolds() {
    setCalcFoldOpen('calcKeysFold', true);
    setCalcFoldOpen('calcSciFold', false);
    setCalcFoldOpen('calcToolsFold', false);
    setCalcFoldOpen('calcFormulaFold', false);
    setCalcFoldOpen('calcHelpFold', false);
  }

  function applyCalcMode(mode, silent) {
    CALC_MODE = 'all';
    store.set('ut.calcMode', 'all');
    var panel = $('#panel-calc');
    if (panel) panel.setAttribute('data-calc-mode', 'all');
    var note = $('#calcModeNote');
    if (note) note.textContent = CALC_MODE_NOTES.all;
    renderCalc(true);
    syncCalcFolds();
    if (!silent) toast('已展开全部计算器分区');
  }

  var storedCalcMode = store.get('ut.calcMode', 'all');
  applyCalcMode(storedCalcMode, true);

  function commitResult() {
    try {
      var run = calcEvaluate(expression);
      calcExpr.textContent = displayExpression() + ' =';
      calcValue.textContent = calcFmt(run.value);
      if ($('#calcFrac')) $('#calcFrac').textContent = calcFraction(run.value);
      renderCalcSteps(run.steps);
      calcAns = run.value;
      CALC_CONST.ans = calcAns;
      store.set('ut.calcAns', calcAns);
      updateCalcMeta();
      expression = calcFmtRaw(run.value);
    } catch (e) {
      calcValue.textContent = e.message || '无法计算';
      if ($('#calcFrac')) $('#calcFrac').textContent = '';
      renderCalcSteps([]);
    }
  }

  function handleCalcKey(key) {
    if (key === 'C') {
      expression = '';
      calcExpr.innerHTML = '&nbsp;';
      calcValue.textContent = '0';
      renderCalcSteps([]);
      return;
    }
    if (key === 'back') {
      expression = expression.slice(0, -1);
      renderCalc(true);
      return;
    }
    if (key === '=') { commitResult(); return; }

    if (key === '1/x') {
      expression = expression ? '1/(' + expression + ')' : '1/(';
      renderCalc(true);
      return;
    }

    if (key === 'pi' || key === 'e' || key === '!' || key === 'ans') {
      if (key === '!' && !expression) return;
      expression += key;
      renderCalc(true);
      return;
    }

    if (key === '^2' || key === '^3') {
      if (!expression) return;
      expression += key;
      renderCalc(true);
      return;
    }

    if (key === '10^') {
      expression += (expression && !/[-+*/^(]$/.test(expression) ? '*' : '') + '10^';
      renderCalc(true);
      return;
    }

    if (key === ',') {
      if (expression && expression.indexOf('(') !== -1) { expression += ','; renderCalc(true); }
      return;
    }

    if (/^(sqrt|cbrt|abs|exp|ln|log|sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|ncr|npr|logb|mod)\($/.test(key)) {
      expression += key;
      renderCalc(true);
      return;
    }

    if (key === 'rand()') {
      expression += 'rand()';
      renderCalc(true);
      return;
    }

    if (/^[0-9.]$/.test(key)) {
      var lastChar = expression.slice(-1);
      if (key === '.' && /\.\d*$/.test(expression) && /[0-9.]$/.test(lastChar)) return;
      expression += key;
      renderCalc(true);
      return;
    }

    if (key === '%') {
      if (!expression) return;
      expression += '%';
      renderCalc(true);
      return;
    }

    if (/^[-+*/^]$/.test(key)) {
      if (!expression) {
        if (key === '-') { expression = '-'; renderCalc(true); }
        return;
      }
      if (/[-+*/]$/.test(expression)) {
        expression = expression.slice(0, -1) + key;
      } else {
        expression += key;
      }
      renderCalc(true);
      return;
    }

    if (key === '(' || key === ')') {
      expression += key;
      renderCalc(true);
    }
  }

  var angleBtn = $('#angleToggle');
  var angleStored = store.get('ut.angle', 'DEG');
  CALC_ANGLE = angleStored === 'RAD' || angleStored === 'GRAD' ? angleStored : 'DEG';
  if (angleBtn) {
    angleBtn.textContent = CALC_ANGLE;
    angleBtn.addEventListener('click', function () {
      CALC_ANGLE = CALC_ANGLE === 'DEG' ? 'RAD' : (CALC_ANGLE === 'RAD' ? 'GRAD' : 'DEG');
      store.set('ut.angle', CALC_ANGLE);
      angleBtn.textContent = CALC_ANGLE;
      renderCalc(true);
      toast('三角函数按 ' + (CALC_ANGLE === 'DEG' ? '角度制' : (CALC_ANGLE === 'RAD' ? '弧度制' : '百分度') ) + ' 计算');
    });
  }

  $('#calcKeys').addEventListener('click', function (event) {
    var btn = event.target.closest('.key');
    if (btn) handleCalcKey(btn.dataset.key);
  });

  var calcSci = $('#calcSci');
  if (calcSci) {
    calcSci.addEventListener('click', function (event) {
      var btn = event.target.closest('.key');
      if (btn) handleCalcKey(btn.dataset.key);
    });
  }

  if ($('#calcMemRow')) {
    $('#calcMemRow').addEventListener('click', function (event) {
      var btn = event.target.closest('.key');
      if (!btn || !btn.dataset.mem) return;
      var action = btn.dataset.mem;
      if (action === 'MC') {
        calcMemory = 0;
      } else if (action === 'MR') {
        expression += calcFmtRaw(calcMemory);
        renderCalc(true);
      } else {
        var current = 0;
        try { current = expression ? calcEvaluate(expression).value : calcAns; } catch (e) { current = calcAns; }
        calcMemory += action === 'M+' ? current : -current;
      }
      store.set('ut.calcMem', calcMemory);
      updateCalcMeta();
      if (action !== 'MR') toast('记忆值已更新');
    });
  }
  updateCalcMeta();

  /* ---------- 计算器按键提示（桌面悬停 / 触屏点按） ---------- */
  /* 只保留不显然的符号、快捷键与参数顺序；数字、四则、小数点、括号等按键不再提示。 */
  var CALC_TIPS = {
    '%': '百分数：50% 按 0.5 参与运算',
    '=': '求值（回车也可）',
    'C': '清空当前表达式',
    'pi': '圆周率 π ≈ 3.14159',
    'e': '自然常数 e ≈ 2.71828',
    '^': '乘方 xʸ：例 2^10 = 1024',
    'sqrt(': '平方根：例 √9 = 3',
    'cbrt(': '立方根：例 ∛27 = 3',
    'exp(': 'e 的 x 次方 eˣ：例 exp(1) ≈ 2.718',
    'asin(': '反正弦 sin⁻¹，求对应角度；输入值需在 −1 到 1 之间',
    'acos(': '反余弦 cos⁻¹，求对应角度；输入值需在 −1 到 1 之间',
    'atan(': '反正切 tan⁻¹，求对应角度',
    'sinh(': '双曲正弦 sinh(x) = (eˣ − e⁻ˣ)/2；不是三角函数',
    'cosh(': '双曲余弦 cosh(x) = (eˣ + e⁻ˣ)/2；不是三角函数',
    'tanh(': '双曲正切 tanh(x) = sinh(x)/cosh(x)，值域 (−1,1)；不是 tan',
    'ln(': '自然对数 ln(x)，以 e 为底；例 ln(e) = 1',
    'log(': '常用对数 log(x)，以 10 为底；例 log(100) = 2',
    'logb(': '任意底对数：logb(真数, 底数)；例 logb(8, 2) = 3',
    '!': '阶乘：n! = 1×2×…×n；例 5! = 120；只支持 0–170 的整数',
    'ncr(': '组合数 nCr(n, r) = n!/[r!(n−r)!]，不分顺序；例 nCr(5,2) = 10',
    'npr(': '排列数 nPr(n, r) = n!/(n−r)!，分顺序；例 nPr(5,2) = 20',
    ',': '参数分隔符，用于多参数函数',
    'rand()': '随机数：每次返回 0 ≤ r < 1；例 rand()*10 生成 0 ≤ x < 10，rand()*10+1 生成 1 ≤ x < 11',
    'ans': '上一次计算结果 Ans',
    'mod(': '取余：mod(a, b) 返回 a 除以 b 的非负余数；例 mod(17,5)=2、mod(−1,3)=2'
  };
  var calcTipEl = null;
  var calcTipTimer = 0;
  var calcTipHideTimer = 0;
  function calcTipText(el) {
    if (!el) return '';
    if (el.dataset.mem) {
      return { MC: '清除记忆', MR: '读取记忆', 'M+': '记忆加', 'M−': '记忆减' }[el.dataset.mem] || '';
    }
    if (el.id === 'angleToggle') return '切换三角函数角度制：DEG / RAD / GRAD';
    if (el.classList.contains('key') && el.dataset.key) return CALC_TIPS[el.dataset.key] || '';
    return '';
  }
  function ensureCalcTip() {
    if (calcTipEl) return calcTipEl;
    calcTipEl = document.createElement('div');
    calcTipEl.className = 'calc-tip';
    calcTipEl.setAttribute('role', 'tooltip');
    document.body.appendChild(calcTipEl);
    return calcTipEl;
  }
  function hideCalcTip() {
    if (calcTipTimer) { clearTimeout(calcTipTimer); calcTipTimer = 0; }
    if (calcTipHideTimer) { clearTimeout(calcTipHideTimer); calcTipHideTimer = 0; }
    if (calcTipEl) calcTipEl.classList.remove('show', 'below');
  }
  function scheduleCalcTipHide() {
    if (calcTipHideTimer) clearTimeout(calcTipHideTimer);
    calcTipHideTimer = setTimeout(hideCalcTip, 110);
  }
  function showCalcTip(el) {
    var text = calcTipText(el);
    if (!text) { hideCalcTip(); return; }
    if (calcTipHideTimer) { clearTimeout(calcTipHideTimer); calcTipHideTimer = 0; }
    var tip = ensureCalcTip();
    tip.textContent = text;
    tip.classList.remove('show', 'below');
    var edge = 12;
    var gap = 10;
    if (matchMedia('(hover: none)').matches) {
      tip.style.left = '50%';
      tip.style.top = 'auto';
      tip.style.bottom = '18px';
      tip.style.transform = 'translate(-50%, 0)';
      tip.style.removeProperty('--tip-arrow-x');
    } else {
      var rect = el.getBoundingClientRect();
      var width = tip.offsetWidth;
      var height = tip.offsetHeight;
      var center = rect.left + rect.width / 2;
      var left = Math.min(window.innerWidth - edge - width, Math.max(edge, center - width / 2));
      var aboveTop = rect.top - gap - height;
      var belowTop = rect.bottom + gap;
      var placeBelow = aboveTop < edge && (belowTop + height <= window.innerHeight - edge);
      if (!placeBelow && belowTop + height > window.innerHeight - edge) {
        placeBelow = rect.top < height + gap + edge;
      }
      left = Math.round(left);
      var arrowX = Math.min(width - 18, Math.max(18, Math.round(center - left)));
      tip.style.setProperty('--tip-arrow-x', arrowX + 'px');
      tip.style.left = left + 'px';
      tip.style.bottom = 'auto';
      if (placeBelow) {
        tip.style.top = Math.min(window.innerHeight - edge - height, belowTop) + 'px';
        tip.style.transform = 'translate(0, 0)';
        tip.classList.add('below');
      } else {
        tip.style.top = Math.max(edge, aboveTop) + 'px';
        tip.style.transform = 'translate(0, 0)';
      }
    }
    /* 强制重排，保证每次都能重新播放轻量动画 */
    void tip.offsetWidth;
    tip.classList.add('show');
    if (matchMedia('(hover: none)').matches) {
      calcTipTimer = setTimeout(hideCalcTip, 2600);
    }
  }
  var calcPanel = $('#panel-calc');
  if (calcPanel) {
    calcPanel.addEventListener('pointerover', function (event) {
      var el = event.target.closest('.key, #angleToggle, #calcModes .chip');
      if (el) showCalcTip(el);
    });
    calcPanel.addEventListener('pointerout', function (event) {
      var el = event.target.closest('.key, #angleToggle, #calcModes .chip');
      if (!el || matchMedia('(hover: none)').matches) return;
      var next = event.relatedTarget && event.relatedTarget.closest
        ? event.relatedTarget.closest('.key, #angleToggle, #calcModes .chip')
        : null;
      if (next) return;
      scheduleCalcTipHide();
    });
    calcPanel.addEventListener('focusin', function (event) {
      var el = event.target.closest('.key, #angleToggle, #calcModes .chip');
      if (el) showCalcTip(el);
    });
    calcPanel.addEventListener('focusout', hideCalcTip);
    calcPanel.addEventListener('pointerdown', function (event) {
      if (event.pointerType !== 'touch') return;
      var el = event.target.closest('.key, #angleToggle, #calcModes .chip');
      if (el) showCalcTip(el);
    });
    window.addEventListener('scroll', hideCalcTip, { passive: true });
    window.addEventListener('resize', hideCalcTip, { passive: true });
  }


  var SOLVE_MODE = 'linear';
  function solveRender() {
    var box = $('#solveInputs');
    if (!box) return;
    var fields = SOLVE_MODE === 'linear'
      ? [['a', 'a', 2], ['b', 'b', -6]]
      : SOLVE_MODE === 'quad'
        ? [['a', 'a', 1], ['b', 'b', -3], ['c', 'c', 2]]
        : [['a1', 'a₁', 1], ['b1', 'b₁', 1], ['c1', 'c₁', 3], ['a2', 'a₂', 1], ['b2', 'b₂', -1], ['c2', 'c₂', 1]];
    box.innerHTML = fields.map(function (f) {
      return '<label class="formula-field"><span>' + f[1] + '</span><input type="number" step="any" data-solve="' + f[0] + '" value="' + f[2] + '" /></label>';
    }).join('');
  }
  function solveRun() {
    var out = $('#solveOut');
    var v = {};
    $$('#solveInputs [data-solve]').forEach(function (input) { v[input.dataset.solve] = Number(input.value); });
    try {
      if (SOLVE_MODE === 'linear') {
        if (v.a === 0) throw new Error('a=0 时不是一元一次方程');
        out.innerHTML = '<strong>x = ' + calcFmt(-v.b / v.a) + '</strong>';
      } else if (SOLVE_MODE === 'quad') {
        if (v.a === 0) throw new Error('a=0 时不是一元二次方程');
        var d = v.b * v.b - 4 * v.a * v.c;
        if (d > 0) {
          var x1 = (-v.b + Math.sqrt(d)) / (2 * v.a);
          var x2 = (-v.b - Math.sqrt(d)) / (2 * v.a);
          out.innerHTML = '<strong>x₁ = ' + calcFmt(x1) + '，x₂ = ' + calcFmt(x2) + '</strong><br /><span class="muted small">Δ = ' + calcFmt(d) + ' > 0</span>';
        } else if (d === 0) {
          out.innerHTML = '<strong>x₁ = x₂ = ' + calcFmt(-v.b / (2 * v.a)) + '</strong><br /><span class="muted small">Δ = 0</span>';
        } else {
          var re = calcFmt(-v.b / (2 * v.a));
          var im = calcFmt(Math.sqrt(-d) / (2 * v.a));
          out.innerHTML = '<strong>x₁ = ' + re + ' + ' + im + 'i，x₂ = ' + re + ' − ' + im + 'i</strong><br /><span class="muted small">Δ = ' + calcFmt(d) + ' < 0，有一对共轭复根</span>';
        }
      } else {
        var det = v.a1 * v.b2 - v.a2 * v.b1;
        if (det === 0) throw new Error('系数行列式为 0，无唯一解');
        var x = (v.c1 * v.b2 - v.c2 * v.b1) / det;
        var y = (v.a1 * v.c2 - v.a2 * v.c1) / det;
        out.innerHTML = '<strong>x = ' + calcFmt(x) + '，y = ' + calcFmt(y) + '</strong><br /><span class="muted small">D = ' + calcFmt(det) + '</span>';
      }
    } catch (e) {
      out.textContent = e.message || '求解失败';
    }
  }
  if ($('#solveMode')) {
    $('#solveMode').addEventListener('change', function () { SOLVE_MODE = this.value; solveRender(); if ($('#solveOut')) $('#solveOut').textContent = ''; });
    $('#solveRun').addEventListener('click', solveRun);
    solveRender();
  }

  /* ---------- 数值导数 / 定积分 / 进制 ---------- */
  function calcFxValue(expr, x) {
    return calcEvaluate(expr, { x: x }).value;
  }
  if ($('#calcDeriv')) {
    $('#calcDeriv').addEventListener('click', function () {
      var out = $('#calcCalcOut');
      var expr = $('#calcFx').value;
      var x0 = Number($('#calcX0').value);
      try {
        var h = Math.max(1e-6, Math.abs(x0) * 1e-6);
        var f1 = calcFxValue(expr, x0 + h);
        var f2 = calcFxValue(expr, x0 - h);
        var d = (f1 - f2) / (2 * h);
        out.innerHTML = '<strong>f′(' + calcFmt(x0) + ') ≈ ' + calcFmt(d) + '</strong><br /><span class="muted small">中心差分，h = ' + h + '</span>';
      } catch (e) { out.textContent = '计算失败：' + (e.message || e); }
    });
    $('#calcIntegral').addEventListener('click', function () {
      var out = $('#calcCalcOut');
      var expr = $('#calcFx').value;
      var a = Number($('#calcA').value), b = Number($('#calcB').value);
      try {
        if (a === b) { out.innerHTML = '<strong>∫ = 0</strong>'; return; }
        var n = 1000;
        if (n % 2) n++;
        var h = (b - a) / n;
        var sum = calcFxValue(expr, a) + calcFxValue(expr, b);
        for (var i = 1; i < n; i++) sum += calcFxValue(expr, a + i * h) * (i % 2 ? 4 : 2);
        var integral = sum * h / 3;
        out.innerHTML = '<strong>∫ₐᵇ f(x)dx ≈ ' + calcFmt(integral) + '</strong><br /><span class="muted small">Simpson 法，n = ' + n + ' 等分</span>';
      } catch (e) { out.textContent = '计算失败：' + (e.message || e); }
    });
    $('#baseRun').addEventListener('click', function () {
      var out = $('#baseOut');
      var raw = $('#baseInput').value.trim();
      var base = Number($('#baseFrom').value);
      var n = parseInt(raw, base);
      if (!raw || isNaN(n)) { out.textContent = '输入不是合法的 ' + base + ' 进制整数'; return; }
      out.innerHTML = '<strong>2 进制：' + n.toString(2) + '</strong><br />8 进制：' + n.toString(8) + '<br />10 进制：' + n.toString(10) + '<br />16 进制：' + n.toString(16).toUpperCase();
    });
  }

  /* ---------- 图像模型 ---------- */
  var GRAPH_MEMORY_KEY = 'ut.graphMemory';
  var GRAPH_MEMORY_LIMIT = 12;
  var graphMemories = store.get(GRAPH_MEMORY_KEY, []);
  if (!Array.isArray(graphMemories)) graphMemories = [];
  graphMemories = graphMemories.filter(function (item) {
    return item && typeof item.expr === 'string' && item.expr.trim();
  }).slice(0, GRAPH_MEMORY_LIMIT).map(function (item, index) {
    var xmin = Number(item.xmin);
    var xmax = Number(item.xmax);
    var safeXmin = isFinite(xmin) ? xmin : -10;
    var safeXmax = isFinite(xmax) && xmax > safeXmin ? xmax : safeXmin + 20;
    return {
      id: String(item.id || ('gm' + index + Date.now())),
      expr: item.expr.trim().slice(0, 120),
      xmin: safeXmin,
      xmax: safeXmax,
      canon: graphCanon(item.expr)
    };
  });

  function graphCanon(expr) {
    return String(expr || '').toLowerCase()
      .replace(/^y\s*=/i, '')
      .replace(/\*\*/g, '^')
      .replace(/\s+/g, '');
  }

  function graphRangeOk(xmin, xmax) {
    return isFinite(xmin) && isFinite(xmax) && xmin < xmax;
  }

  function graphReadInputs() {
    var expr = graphPrimaryExpr();
    if (!expr) expr = 'sin(x)';
    var xmin = Number($('#graphXmin').value);
    var xmax = Number($('#graphXmax').value);
    if (!graphRangeOk(xmin, xmax)) throw new Error('x 范围无效：请保证最小值 < 最大值');
    return { expr: expr, xmin: xmin, xmax: xmax, canon: graphCanon(expr) };
  }

  /* 图像统一按弧度制；避免受计算器 DEG/RAD 开关影响 */
  function graphEval(expr, x) {
    var previous = CALC_ANGLE;
    CALC_ANGLE = 'RAD';
    try { return calcEvaluate(expr, { x: x }).value; }
    finally { CALC_ANGLE = previous; }
  }

  /* ---------- 图像模型：参数模型与特殊点联动 ---------- */
  var GRAPH_FORCE = 'auto';
  var GRAPH_MODEL = null;
  var GRAPH_POINTS = [];
  var GRAPH_PHYS_SPEC = null;
  var GRAPH_VIEW = null;
  var GRAPH_DRAG = null;
  var GRAPH_DRAG_VIEW = null;
  var GRAPH_MATH_VIEW = null;
  var GRAPH_VIEW_HOLD = false;
  var GRAPH_TRACE = null;
  var GRAPH_TANGENT_ON = false;
  var GRAPH_INTEGRAL_ON = false;
  var GRAPH_PAN = null;
  var GRAPH_PINCH = null;
  var GRAPH_POINTERS = {};
  var GRAPH_DRAW_RAF = 0;
  var GRAPH_LIVE_TIMER = 0;
  var GRAPH_CHEM_TITRATION_TIMER = 0;
  var GRAPH_CHEM_TEMP_RAF = 0;
  var GRAPH_INSPECTOR_TIMER = 0;
  var GRAPH_LAST_TAP = 0;
  var GRAPH_ACTIVE_CURVE = 0;
  var GRAPH_MAX_CURVES = 5;
  var GRAPH_CURVE_COLORS = ['#2f7d6d', '#c6533f', '#b58a2b', '#356b9c', '#7b5ea7'];
  var GRAPH_VIEW_KEY = 'ut.graphView';
  var GRAPH_LEVEL_FILTER = '';
  var GRAPH_VIEW_MODES = ['math', 'physics', 'biology', 'chemistry'];
  var GRAPH_VIEW_LABELS = {
    math: '数学函数',
    physics: '物理图像',
    biology: '生物比例',
    chemistry: '化学微观'
  };
  var GRAPH_ACTIVE_PRESET = null;
  var GRAPH_PATH_ID = '';
  var GRAPH_MODEL_VIEW = store.get(GRAPH_VIEW_KEY, 'math');
  if (GRAPH_VIEW_MODES.indexOf(GRAPH_MODEL_VIEW) < 0) GRAPH_MODEL_VIEW = 'math';
  var GRAPH_PRESETS = {
    linear: { label: '一次函数', xmin: -5, xmax: 5, curves: ['2*x - 1'], autoY: true },
    quad: { label: '抛物线', xmin: -4, xmax: 6, curves: ['x^2 - 2*x - 3'], autoY: true },
    vertex: { label: '顶点式', xmin: -5, xmax: 7, curves: ['(x-1)^2/2 - 3'], autoY: true },
    cubic: { label: '三次曲线', xmin: -3, xmax: 3, curves: ['x^3 - 3*x'], autoY: true },
    quartic: { label: '四次曲线', xmin: -3, xmax: 3, curves: ['x^4 - 4*x^2 + 3'], autoY: true },
    rational: {
      label: '反比例', xmin: -6, xmax: 6, ymin: -6, ymax: 6, curves: ['1/x'], autoY: false,
      guides: { x: [0], y: [0] },
      analysis: '定义域 x≠0，奇函数；x=0 为竖直渐近线，y=0 为水平渐近线；(−∞,0) 与 (0,+∞) 上均单调递减，无局部极值。',
      method: 'f′(x)=−1/x²<0（x≠0），可判两个区间递减；再用 x→0± 与 x→±∞ 的极限确定两条渐近线。'
    },
    recipSquare: {
      label: '双曲', xmin: -4, xmax: 4, ymin: -1, ymax: 8, curves: ['1/x^2'], autoY: false,
      guides: { x: [0], y: [0] },
      analysis: '定义域 x≠0，偶函数；y>0，x=0 为竖直渐近线，y=0 为水平渐近线；(−∞,0) 上递增、(0,+∞) 上递减，无最大值、无最小值。',
      method: 'f′(x)=−2/x³：x<0 时为正、x>0 时为负；x=0 不在定义域，不能作为极值点。'
    },
    fraction: {
      label: '分式函数', xmin: -6, xmax: 6, ymin: -6, ymax: 8, curves: ['(2*x+1)/(x-1)'], autoY: false,
      guides: { x: [1], y: [2] },
      analysis: '化简 (2x+1)/(x−1)=2+3/(x−1)：定义域 x≠1，竖直渐近线 x=1，水平渐近线 y=2；在每个连续区间单调递减，无局部极值。',
      method: '先做多项式除法拆成“整式 + 真分式”，再判渐近线与单调性；也可求导 f′(x)=−3/(x−1)²<0。'
    },
    fractionShift: {
      label: '分式平移', xmin: -2, xmax: 8, ymin: -5, ymax: 7, curves: ['1/(x-2)+1'], autoY: false,
      guides: { x: [2], y: [1] },
      analysis: '由 1/x 向右平移 2、向上平移 1 得到：定义域 x≠2，渐近线 x=2、y=1；两个区间均单调递减，无局部极值。',
      method: '把 1/(x−2)+1 看成 y−1=1/(x−2)，中心为 (2,1)；平移不改变单调性与渐近线结构。'
    },
    hook: {
      label: '对勾函数', xmin: -5, xmax: 5, ymin: -6, ymax: 8, curves: ['x + 1/x'], autoY: false,
      guides: { x: [0], oblique: { m: 1, b: 0 } },
      features: [
        { x: -1, y: -2, kind: 'max', label: '极大 (−1, −2)' },
        { x: 1, y: 2, kind: 'min', label: '极小 (1, 2)' }
      ],
      analysis: 'x>0 时 x+1/x ≥ 2，x=1 取最小值 2；x<0 时 x+1/x ≤ −2，x=−1 取最大值 −2。值域 (−∞,−2]∪[2,∞)，无最大值、无最小值。',
      method: '均值不等式：x>0，x+1/x ≥ 2√(x·1/x)=2；x<0 令 t=−x>0，则 x+1/x=−(t+1/t)≤−2。'
    },
    quadOverLinear: {
      label: '二次分式', xmin: -3, xmax: 5, ymin: -4, ymax: 8, curves: ['(x^2+1)/(x-1)'], autoY: false,
      guides: { x: [1], oblique: { m: 1, b: 1 } },
      features: [
        { x: 1 - Math.sqrt(2), y: 2 - 2 * Math.sqrt(2), kind: 'max', label: '极大 (1−√2, 2−2√2)' },
        { x: 1 + Math.sqrt(2), y: 2 + 2 * Math.sqrt(2), kind: 'min', label: '极小 (1+√2, 2+2√2)' }
      ],
      analysis: '定义域 x≠1；斜渐近线 y=x+1、竖直渐近线 x=1。x=1−√2 取极大 2−2√2，x=1+√2 取极小 2+2√2；两侧无全局最值。',
      method: 'f′(x)=(x²−2x−1)/(x−1)²，令分子为 0 得 x=1±√2；按 x<1−√2、1−√2<x<1、1<x<1+√2、x>1+√2 判导数符号。'
    },
    bellFrac: {
      label: '钟形分式', xmin: -4, xmax: 4, ymin: -0.2, ymax: 1.25, curves: ['1/(x^2+1)'], autoY: false,
      guides: { y: [0] },
      features: [{ x: 0, y: 1, kind: 'max', label: '最大值 (0, 1)' }],
      analysis: '定义域 R，偶函数；最大值 1（x=0），没有最小值；x→±∞ 时 y→0，y=0 为水平渐近线。',
      method: 'f′(x)=−2x/(x²+1)²：x<0 递增、x>0 递减，故 x=0 为唯一极大点，也是全局最大值。'
    },
    oddFrac: {
      label: '奇分式', xmin: -4, xmax: 4, ymin: -4, ymax: 4, curves: ['x/(x^2-1)'], autoY: false,
      guides: { x: [-1, 1], y: [0] },
      features: [],
      analysis: '定义域 x≠±1，奇函数；三条单调区间均为递减，无局部极值；x=±1 为竖直渐近线，y=0 为水平渐近线。',
      method: 'f′(x)=−(x²+1)/(x²−1)²<0，故在每个连续区间单调递减；奇偶性用 f(−x)=−f(x) 验证。'
    },
    evenFrac: {
      label: '偶分式', xmin: -4, xmax: 4, ymin: -1.5, ymax: 1.5, curves: ['1/(x^2-4)'], autoY: false,
      guides: { x: [-2, 2], y: [0] },
      features: [{ x: 0, y: -0.25, kind: 'max', label: '极大 (0, −1/4)' }],
      analysis: '定义域 x≠±2，偶函数；x=±2 为竖直渐近线，y=0 为水平渐近线。在 (−2,2) 上 x=0 取局部极大 −1/4；右侧分支从 +∞ 递减到 0，左侧分支从 0 递增到 +∞，外侧均无全局最值。',
      method: 'f′(x)=−2x/(x²−4)²：x<0 时递增、x>0 时递减，故 x=0 为局部极大；再按 x→±2 与 x→±∞ 的极限判渐近线。'
    },
    sqrt: {
      label: '根式', xmin: -1, xmax: 10, curves: ['sqrt(x)'], autoY: true,
      features: [{ x: 0, y: 0, kind: 'min', label: '最小值 (0, 0)' }],
      analysis: '定义域 x≥0；在 [0,+∞) 上单调递增，x=0 取最小值 0；无最大值。',
      method: 'f′(x)=1/(2√x)>0（x>0）；端点 x=0 处单侧导数趋于 +∞，用定义域端点与单调性共同判最小值。'
    },
    sqrtShift: {
      label: '根式平移', xmin: -1, xmax: 10, ymin: -1, ymax: 4, curves: ['sqrt(x-1)'], autoY: false,
      features: [{ x: 1, y: 0, kind: 'min', label: '最小值 (1, 0)' }],
      analysis: '由 y=√x 向右平移 1 得到；定义域 x≥1，在 [1,+∞) 上单调递增，x=1 取最小值 0，无最大值。',
      method: '令 t=x−1≥0，则 y=√t；由 y=√t 在 t≥0 上递增，得原函数在 x≥1 上递增；端点 x=1 取最小值。'
    },
    abs: { label: '绝对值', xmin: -5, xmax: 5, curves: ['abs(x) - 2'], autoY: true },
    absQuad: {
      label: '绝对值二次', xmin: -3, xmax: 3, ymin: -0.4, ymax: 4.5, curves: ['abs(x^2 - 1)'], autoY: false,
      features: [
        { x: -1, y: 0, kind: 'min', label: '零点 / 极小 (−1, 0)' },
        { x: 0, y: 1, kind: 'max', label: '极大 (0, 1)' },
        { x: 1, y: 0, kind: 'min', label: '零点 / 极小 (1, 0)' }
      ],
      analysis: '定义域 R，偶函数；零点 x=±1，x=0 取极大 1；在 (−∞,−1)、(0,1) 上递减，在 (−1,0)、(1,+∞) 上递增；最小值 0，无最大值。',
      method: '分段去掉绝对值：x≤−1 或 x≥1 时 y=x²−1，−1<x<1 时 y=1−x²；在分段点 x=±1 不可导，分别比较两侧单调性；偶函数由 f(−x)=f(x) 验证。'
    },
    absSum: { label: '折线叠加', xmin: -5, xmax: 5, curves: ['abs(x-1) + abs(x+1)'], autoY: true },
    sin: { label: '正弦', xmin: -6, xmax: 6, curves: ['sin(x)'], autoY: true },
    cos: { label: '余弦', xmin: -6, xmax: 6, curves: ['cos(x)'], autoY: true },
    tan: { label: '正切', xmin: -4.5, xmax: 4.5, ymin: -6, ymax: 6, curves: ['tan(x)'], autoY: false },
    sinParam: { label: '参数正弦', xmin: -6, xmax: 6, curves: ['2*sin(2*x + 1)'], autoY: true },
    exp: { label: '指数', xmin: -3, xmax: 3, curves: ['2^x'], autoY: true },
    expDecay: { label: '指数衰减', xmin: -2, xmax: 6, curves: ['exp(-x)'], autoY: true },
    log: { label: '对数', xmin: 1, xmax: 10, curves: ['ln(x)'], autoY: true },
    logShift: { label: '对数平移', xmin: 2, xmax: 10, curves: ['ln(x-1)'], autoY: true },
    logAbs: {
      label: '对数绝对值', xmin: 0.01, xmax: 6, ymin: -0.4, ymax: 2.2, curves: ['abs(ln(x))'], autoY: false,
      features: [{ x: 1, y: 0, kind: 'min', label: '最小值 (1, 0)' }],
      guides: { x: [0] },
      analysis: '定义域 x>0，零点 x=1；在 (0,1) 上递减、在 (1,+∞) 上递增，x=1 取最小值 0；x→0⁺ 时 y→+∞，x=0 为竖直渐近线，无最大值。',
      method: '分两段：0<x≤1 时 y=−ln x，x≥1 时 y=ln x；分别在两段求导判断单调性，x=1 为分段点，比较左右单调性得最小值。'
    },
    gaussian: { label: '高斯钟形', xmin: -3, xmax: 3, curves: ['exp(-x^2)'], autoY: true },
    logistic: { label: 'Logistic', xmin: -8, xmax: 8, curves: ['1/(1+exp(-x))'], autoY: true },
    inverseTrig: { label: '反三角', xmin: -5, xmax: 5, curves: ['atan(x)'], autoY: true },
    hyperbolic: { label: '双曲函数', xmin: -2, xmax: 2, curves: ['cosh(x)'], autoY: true },
    sinc: { label: 'sinc', xmin: -12, xmax: 12, curves: ['sin(x)/x'], autoY: true },
    damped: { label: '阻尼振动', xmin: -1, xmax: 12, curves: ['exp(-x/5)*sin(3*x)'], autoY: true },
    circle: { label: '单位圆', xmin: -1.35, xmax: 1.35, ymin: -1.35, ymax: 1.35, curves: ['sqrt(1 - x^2)', '-sqrt(1 - x^2)'], autoY: false, equal: true, sameColor: true },
    ellipse: { label: '椭圆', xmin: -4.4, xmax: 4.4, ymin: -3.3, ymax: 3.3, curves: ['3*sqrt(1 - x^2/16)', '-3*sqrt(1 - x^2/16)'], autoY: false, equal: true, sameColor: true },
    ellipseShift: { label: '平移椭圆', xmin: -2.2, xmax: 4.2, ymin: -1.4, ymax: 3.4, curves: ['1 + 2*sqrt(1 - (x-1)^2/9)', '1 - 2*sqrt(1 - (x-1)^2/9)'], autoY: false, equal: true, sameColor: true },
    hyperbola: { label: '双曲线', xmin: -10, xmax: 10, ymin: -6, ymax: 6, curves: ['2*sqrt(1 + x^2/9)', '-2*sqrt(1 + x^2/9)'], autoY: false, equal: true, sameColor: true },
    parabolaSide: { label: '横向抛物线', xmin: -1, xmax: 9, ymin: -6.4, ymax: 6.4, curves: ['sqrt(4*x)', '-sqrt(4*x)'], autoY: false, equal: true, sameColor: true },
    parabolaSideShift: { label: '平移横抛物线', xmin: 0.8, xmax: 5, ymin: -3, ymax: 5, curves: ['1 + sqrt(4*(x-1))', '1 - sqrt(4*(x-1))'], autoY: false, equal: true, sameColor: true },
    parabolaFocus: {
      label: '抛物线 · 焦点准线', xmin: -2, xmax: 9, ymin: -6, ymax: 6, curves: ['sqrt(4*x)', '-sqrt(4*x)'],
      autoY: false, equal: true, sameColor: true, guides: { x: [-1] },
      features: [{ x: 1, y: 0, kind: 'focus', label: '焦点 F(1,0)' }],
      analysis: 'y²=4x：p=2，焦点 F(1,0)，准线 x=−1；抛物线上任一点到焦点与到准线的距离相等。',
      method: '由 y²=2px 读出 p=2：焦点 (p/2,0)=(1,0)，准线 x=−p/2=−1；用定义 |PF|=d(P,准线) 验证。'
    },
    parabolaChord: {
      label: '抛物线 · 焦点弦', xmin: -1, xmax: 8, ymin: -6, ymax: 6,
      curves: ['x - 1', '2*sqrt(x)', '-2*sqrt(x)'], autoY: false,
      guides: { x: [-1] },
      features: [
        { x: 1, y: 0, kind: 'focus', label: '焦点 F(1,0)' },
        { x: 3 - 2 * Math.sqrt(2), y: 2 - 2 * Math.sqrt(2), kind: 'point', label: 'A(3−2√2, 2−2√2)' },
        { x: 3 + 2 * Math.sqrt(2), y: 2 + 2 * Math.sqrt(2), kind: 'point', label: 'B(3+2√2, 2+2√2)' }
      ],
      analysis: 'y²=4x 的焦点弦 y=x−1：x₁+x₂=6，弦长 |AB|=x₁+x₂+p=8；y₁y₂=−p²=−4，x₁x₂=p²/4=1。',
      method: '把 y=x−1 代入 y²=4x，得 x²−6x+1=0；用韦达定理求 x₁+x₂、x₁x₂，再用焦点弦长公式 |AB|=x₁+x₂+p。'
    },
    deriv: { label: '导数切线', xmin: -3, xmax: 3, curves: ['x^3 - 3*x'], autoY: true, tangent: true, tangentX: 1 },
    integral: { label: '定积分', xmin: -6.283185, xmax: 6.283185, curves: ['sin(x)'], autoY: true, integral: true, intA: 0, intB: 3.141593 }
  };
  /* 模板考点：特殊点求法、性质、证明。未单列的模板由渲染函数补通用说明。 */
  var GRAPH_STUDY = {
    linear: {
      points: '与 x 轴交点 x=−b/k，与 y 轴交点 (0,b)；k=0 时不是一次函数。',
      props: '定义域 R，值域 R；k>0 单调递增，k<0 单调递减；b=0 时为奇函数。',
      proof: '任取 x₁<x₂，f(x₂)−f(x₁)=k(x₂−x₁)，由 k 的符号直接判断单调性。'
    },
    quad: {
      points: '顶点 x=−b/(2a)；令 f(x)=0 求零点；判别式 Δ=b²−4ac 决定交点个数。',
      props: 'a>0 开口向上、有最小值；a<0 开口向下、有最大值；对称轴 x=−b/(2a)，值域由顶点纵坐标决定。',
      proof: '配方 f(x)=a(x+b/(2a))²+(4ac−b²)/(4a)，由平方项非负推出顶点与值域；或用 f′(x)=2ax+b 判单调。'
    },
    vertex: {
      points: '顶点 (1,−3)；令 (x−1)²/2−3=0，得零点 x=1±√6。',
      props: '定义域 R，开口向上，最小值 −3；对称轴 x=1；在 (−∞,1) 递减、(1,+∞) 递增。',
      proof: '把 y+3=(x−1)²/2 看成 y=x²/2 向右 1、向下 3 的平移；平移不改变开口与单调结构。'
    },
    cubic: {
      points: 'f′(x)=3x²−3=0 得 x=±1；f(1)=−2 为极小，f(−1)=2 为极大；令 f=0 得 x=0,±√3。',
      props: '定义域 R，奇函数；在 (−∞,−1)、(1,+∞) 递增，(−1,1) 递减；无水平渐近线。',
      proof: '求导后列符号表：x<−1 正、−1<x<1 负、x>1 正，由符号变化确定极值与单调区间。'
    },
    quartic: {
      points: 'f′(x)=4x(x²−2)=0 得 x=0,±√2；比较函数值可得两个极小与一个极大。',
      props: '定义域 R，偶函数；图像关于 y 轴对称；两端都趋向 +∞，因此有最小值、无最大值。',
      proof: '求导后按 x<−√2、−√2<x<0、0<x<√2、x>√2 列符号表；偶函数由 f(−x)=f(x) 验证。'
    },
    rational: {
      points: '无零点、无驻点；x=0 为竖直渐近线，y=0 为水平渐近线。',
      props: '定义域 x≠0，奇函数；在 (−∞,0) 与 (0,+∞) 上均递减；值域 y≠0。',
      proof: 'f′(x)=−1/x²<0；再分别求 x→0± 与 x→±∞ 的极限，确定两条渐近线。'
    },
    recipSquare: {
      points: '无零点、无驻点；x=0 为竖直渐近线，y=0 为水平渐近线。',
      props: '定义域 x≠0，偶函数；y>0；(−∞,0) 递增、(0,+∞) 递减；无最大值、无最小值。',
      proof: 'f′(x)=−2/x³，按 x<0、x>0 判符号；x=0 不在定义域，不能作为极值点。'
    },
    fraction: {
      points: '先做除法：(2x+1)/(x−1)=2+3/(x−1)；竖直渐近线 x=1，水平渐近线 y=2。',
      props: '定义域 x≠1；每个连续区间单调递减；无局部极值；值域 y≠2。',
      proof: 'f′(x)=−3/(x−1)²<0；再由 x→1± 与 x→±∞ 的极限确定渐近线。'
    },
    fractionShift: {
      points: '中心 (2,1)；竖直渐近线 x=2，水平渐近线 y=1；无零点、无驻点。',
      props: '由 1/x 右移 2、上移 1 得到；定义域 x≠2，两个区间均递减。',
      proof: '写成 y−1=1/(x−2)；平移不改变单调性，再用 x→2± 与 x→±∞ 的极限验证渐近线。'
    },
    hook: {
      points: 'x>0 时 x+1/x≥2，x=1 取极小 2；x<0 时 x+1/x≤−2，x=−1 取极大 −2。',
      props: '定义域 x≠0，奇函数；值域 (−∞,−2]∪[2,+∞)；x=0 为竖直渐近线，y=x 为斜渐近线。',
      proof: '均值不等式 x+1/x≥2√(x·1/x)=2（x>0）；x<0 令 t=−x>0，得 x+1/x=−(t+1/t)≤−2。'
    },
    quadOverLinear: {
      points: 'f′(x)=(x²−2x−1)/(x−1)²，令分子为 0 得 x=1±√2；对应极大与极小。',
      props: '定义域 x≠1；斜渐近线 y=x+1，竖直渐近线 x=1；两侧无全局最值。',
      proof: '按 x<1−√2、1−√2<x<1、1<x<1+√2、x>1+√2 列导数符号表，确定单调性与极值。'
    },
    bellFrac: {
      points: 'f′(x)=−2x/(x²+1)²=0 得 x=0；f(0)=1 为最大值；无零点。',
      props: '定义域 R，偶函数；最大值 1，无最小值；y=0 为水平渐近线；在 (−∞,0) 递增、(0,+∞) 递减。',
      proof: '由导数符号确定 x=0 为唯一极大点；再结合 f(x)>0 与 x→±∞ 的极限，得全局最大值与渐近线。'
    },
    oddFrac: {
      points: '零点 x=0；无驻点；x=±1 为竖直渐近线，y=0 为水平渐近线。',
      props: '定义域 x≠±1，奇函数；三个连续区间均递减；无局部极值。',
      proof: '先验证 f(−x)=−f(x)，再求导；分母平方为正、分子恒负，故每个区间递减。'
    },
    evenFrac: {
      points: 'f′(x)=−2x/(x²−4)²=0 得 x=0；f(0)=−1/4 为局部极大；x=±2 为竖直渐近线。',
      props: '定义域 x≠±2，偶函数；y=0 为水平渐近线；在 (−2,2) 上 x=0 取局部极大，外侧分支无全局最值。',
      proof: '由导数符号判断 x=0 为极大；再分别求 x→±2 与 x→±∞ 的极限，确定渐近线。'
    },
    sqrt: {
      points: '端点 (0,0) 为最小值；无驻点；定义域端点 x=0 需要单独检查。',
      props: '定义域 x≥0，值域 y≥0；在 [0,+∞) 上单调递增；无最大值。',
      proof: 'x>0 时 f′(x)=1/(2√x)>0；端点用定义域与单调性共同判断，故 x=0 取最小值。'
    },
    sqrtShift: {
      points: '端点 (1,0) 为最小值；无驻点；定义域 x≥1。',
      props: '由 y=√x 右移 1 得到；在 [1,+∞) 上递增，值域 y≥0。',
      proof: '令 t=x−1≥0，y=√t 在 t≥0 上递增；平移不改变单调性，端点 x=1 取最小值。'
    },
    abs: {
      points: '顶点 (0,−2)；令 |x|−2=0 得零点 x=±2；x=0 为不可导点。',
      props: '定义域 R，偶函数；最小值 −2；在 (−∞,0) 递减、(0,+∞) 递增。',
      proof: '分 x≥0 与 x<0 两段去掉绝对值，分别判断单调性；在 x=0 比较左右两侧。'
    },
    absQuad: {
      points: '零点 x=±1；x=0 取极大 1；x=±1 为不可导的极小点。',
      props: '定义域 R，偶函数；最小值 0，无最大值；在 (−∞,−1)、(0,1) 递减，在 (−1,0)、(1,+∞) 递增。',
      proof: '分段去掉绝对值：|x²−1| 在 x≤−1 或 x≥1 时为 x²−1，在 −1<x<1 时为 1−x²；分段点单独比较。'
    },
    absSum: {
      points: '转折点 x=−1 与 x=1；在 [−1,1] 上函数值恒为 2，是整段最小值。',
      props: '定义域 R，偶函数；最小值为 2，无最大值；图像是折线。',
      proof: '三角不等式 |x−1|+|x+1|≥|(x−1)−(x+1)|=2，等号在 −1≤x≤1 时成立。'
    },
    sin: {
      points: '零点 x=kπ；最大值点 x=π/2+2kπ，最小值点 x=−π/2+2kπ。',
      props: '定义域 R，奇函数，周期 2π，值域 [−1,1]；在每个 [−π/2+2kπ,π/2+2kπ] 上递增。',
      proof: '用单位圆定义或和角公式证明周期性；求导 f′(x)=cos x，按 cos 的符号定单调区间。'
    },
    cos: {
      points: '零点 x=π/2+kπ；最大值点 x=2kπ，最小值点 x=π+2kπ。',
      props: '定义域 R，偶函数，周期 2π，值域 [−1,1]；在 [−π+2kπ,2kπ] 上递增。',
      proof: '由 cos x=sin(x+π/2) 转化为正弦，或求导 f′(x)=−sin x 判断单调性。'
    },
    tan: {
      points: '零点 x=kπ；无最大值、无最小值；x=π/2+kπ 为竖直渐近线。',
      props: '定义域 x≠π/2+kπ，奇函数，周期 π，值域 R；每个连续区间均递增。',
      proof: 'f′(x)=sec²x=1/cos²x>0；再由 sin/cos 的零点确定渐近线。'
    },
    sinParam: {
      points: '由 2sin(2x+1) 得振幅 2、周期 π；零点解 2x+1=kπ，极值解 2x+1=π/2+kπ。',
      props: '定义域 R，值域 [−2,2]；周期 π；相位由 2x+1 决定。',
      proof: '令 u=2x+1，转化为 y=2sin u；由正弦的周期与值域推出伸缩和平移后的结论。'
    },
    exp: {
      points: '无零点、无驻点；y=0 为水平渐近线；x=0 时 y=1。',
      props: '定义域 R，值域 y>0；a>1 时递增，0<a<1 时递减；无最大值、无最小值。',
      proof: 'f′(x)=a^x ln a，由 ln a 的符号判单调性；再由 a^x>0 与极限确定值域和渐近线。'
    },
    expDecay: {
      points: '无零点、无驻点；y=0 为水平渐近线；x=0 时 y=1。',
      props: '定义域 R，值域 y>0；在 R 上单调递减；无最大值、无最小值。',
      proof: 'f′(x)=−e^{−x}<0；由 e^{−x}>0 与 x→+∞ 的极限确定值域和渐近线。'
    },
    log: {
      points: '零点 x=1；无驻点；x=0 为竖直渐近线。',
      props: '定义域 x>0，值域 R；在 (0,+∞) 上单调递增；无最大值、无最小值。',
      proof: 'f′(x)=1/x>0；由 x→0⁺ 与 x→+∞ 的极限确定渐近线与值域。'
    },
    logShift: {
      points: '零点 x=2；x=1 为竖直渐近线；无驻点。',
      props: '由 y=ln x 右移 1 得到；定义域 x>1，值域 R；在 (1,+∞) 上递增。',
      proof: '令 t=x−1>0，y=ln t；由 ln t 的单调性与极限推出平移后的结论。'
    },
    logAbs: {
      points: '零点 x=1；x→0⁺ 时 y→+∞，x=0 为竖直渐近线；x=1 为不可导的极小点。',
      props: '定义域 x>0，值域 y≥0；在 (0,1) 递减、(1,+∞) 递增；最小值 0，无最大值。',
      proof: '分 0<x≤1 与 x≥1 两段去掉绝对值，分别求导判断单调性；分段点 x=1 单独比较左右。'
    },
    gaussian: {
      points: 'f′(x)=−2x e^{−x²}=0 得 x=0；f(0)=1 为最大值；拐点 x=±√2/2。',
      props: '定义域 R，偶函数；最大值 1，无最小值；y=0 为水平渐近线；在 (−∞,0) 递增、(0,+∞) 递减。',
      proof: '由 f′ 的符号确定 x=0 为全局最大值；再求 f″ 判断拐点与凹凸性。'
    },
    logistic: {
      points: 'f(0)=1/2 为中心；x=0 为拐点；无零点、无驻点；两端分别趋近 0 与 1。',
      props: '定义域 R，值域 (0,1)；单调递增；y=0 与 y=1 为两条水平渐近线。',
      proof: 'f′(x)=e^{−x}/(1+e^{−x})²>0；再求二阶导判断 x=0 为拐点，并由极限确定值域。'
    },
    inverseTrig: {
      points: '过原点 (0,0)；无驻点；y=±π/2 为水平渐近线。',
      props: '定义域 R，奇函数，值域 (−π/2,π/2)；在 R 上单调递增。',
      proof: 'f′(x)=1/(1+x²)>0；由 arctan 的定义与极限确定值域和渐近线。'
    },
    hyperbolic: {
      points: '驻点 x=0，最小值 1；无零点；偶函数。',
      props: '定义域 R，偶函数，值域 [1,+∞)；在 (−∞,0) 递减、(0,+∞) 递增；最小值 1。',
      proof: 'cosh x=(e^x+e^{−x})/2≥1，等号在 x=0；求导得 sinh x，按 sinh 符号判单调性。'
    },
    sinc: {
      points: 'x=0 为可去间断点，补充定义 y=1；零点 x=kπ（k≠0）；极值点由 x=tan x 给出（x≠0）。',
      props: '定义域 x≠0，偶函数；x→±∞ 时 y→0；上确界 1（x→0 的极限），但 x=0 不在定义域。',
      proof: '用 sin x/x 的极限得 x=0 的可去值；由 sin x 的零点与偶函数性确定零点和对称性。'
    },
    damped: {
      points: '零点由 sin3x=0 得 x=kπ/3；包络线 y=±e^{−x/5}；极值点需解 tan3x=15。',
      props: '定义域 x≥0，振荡衰减；振幅随 e^{−x/5} 减小；无固定周期，但零点间隔 π/3。',
      proof: '写成包络 e^{−x/5}·sin3x；由 |sin3x|≤1 得振幅不超过包络，再由指数衰减证明极限为 0。'
    },
    circle: {
      points: '圆心 (0,0)、半径 1；四个顶点 (±1,0)、(0,±1)；无焦点。',
      props: 'x²+y²=1；关于两轴对称、关于原点对称；闭曲线，x、y 范围均为 [−1,1]。',
      proof: '由标准方程 x²+y²=1 直接读出圆心与半径；把 (−x,y)、(x,−y)、(−x,−y) 代入验证对称性。'
    },
    ellipse: {
      points: '中心 (0,0)，长半轴 4、短半轴 3；顶点 (±4,0)、(0,±3)；焦点 (±√7,0)。',
      props: 'x²/16+y²/9=1；关于两轴与原点对称；x∈[−4,4]，y∈[−3,3]。',
      proof: '由标准方程读出 a=4、b=3，c=√(a²−b²)=√7；用方程替换验证对称性。'
    },
    ellipseShift: {
      points: '中心 (1,1)，半轴 3 与 2；顶点 (4,1)、(−2,1)、(1,3)、(1,−1)；焦点 (1±√5,1)。',
      props: '方程 (x−1)²/9+(y−1)²/4=1；关于 x=1、y=1 对称；x∈[−2,4]，y∈[−1,3]。',
      proof: '令 u=x−1、v=y−1，化为标准椭圆 u²/9+v²/4=1；平移不改变半轴与焦距。'
    },
    hyperbola: {
      points: '中心 (0,0)，a=3、b=2；顶点 (±3,0)；焦点 (±√13,0)；渐近线 y=±(2/3)x。',
      props: 'x²/9−y²/4=1；关于两轴与原点对称；两支分别向左右无限延伸。',
      proof: '由标准方程得 a=3、b=2、c=√(a²+b²)=√13；令方程右边为 0 得渐近线斜率 ±b/a。'
    },
    parabolaSide: {
      points: '顶点 (0,0)，开口向右；焦点 (1,0)，准线 x=−1；参数 p=2。',
      props: 'y²=4x；关于 x 轴对称；x≥0，y∈R；无渐近线。',
      proof: '把 y²=2px 与 y²=4x 对照得 p=2；由焦点到顶点与准线距离相等定义验证。'
    },
    parabolaSideShift: {
      points: '顶点 (1,1)，开口向右；由 y²=4(x−1) 得 p=2；焦点 (2,1)，准线 x=0。',
      props: '关于 y=1 对称；x≥1，y∈R；图像由 y²=4x 右移 1、上移 1 得到。',
      proof: '令 u=x−1、v=y−1，得 v²=4u；平移不改变 p、焦点相对位置与对称轴。'
    },
    parabolaFocus: {
      points: 'y²=4x：p=2，焦点 F(1,0)，准线 x=−1；顶点 (0,0)，开口向右。',
      props: '关于 x 轴对称；x≥0，y∈R；抛物线上任一点到焦点与到准线的距离相等。',
      proof: '由标准式 y²=2px 与 p=2 读出焦点 (p/2,0)=(1,0)、准线 x=−p/2=−1；定义给出 |PF|=d(P,准线)。'
    },
    parabolaChord: {
      points: '焦点弦 y=x−1 与 y²=4x 交于 A(3−2√2,2−2√2)、B(3+2√2,2+2√2)；焦点 F(1,0)。',
      props: 'x₁+x₂=6，弦长 |AB|=x₁+x₂+p=8；y₁y₂=−p²=−4，x₁x₂=p²/4=1。',
      proof: '把 y=x−1 代入 y²=4x，得 x²−6x+1=0；韦达定理给 x₁+x₂=6、x₁x₂=1；弦长用 x₁+x₂+p。'
    },
    deriv: {
      points: '在 x=1 处切点 (1,−2)；f′(1)=0，切线水平；极值点 x=±1。',
      props: '原函数 x³−3x 在 x=1 取极小；切线斜率由导数值直接读出。',
      proof: 'f′(x)=3x²−3，代入 x=1 得斜率 0；用点斜式写切线 y+2=0(x−1)，即 y=−2。'
    },
    integral: {
      points: '积分区间 [0,π]；sin x 在该区间上非负，面积无正负抵消；端点与零点为 0、π。',
      props: '在 0 到 π 上的定积分为 2；曲线关于 x=π/2 对称，面积可成对计算。',
      proof: '由牛顿-莱布尼茨公式，原函数 −cos x；代入上下限得 −cosπ+cos0=2。'
    }
  };

  var GRAPH_PATHS = [
    {
      id: 'poly', name: '多项式：一次 → 四次',
      note: '次数每加一，图像就多一次转弯的可能；先看端点趋势，再数极值点。',
      nodes: [
        { key: 'linear', gain: '斜率恒定，图像是一条直线' },
        { key: 'quad', gain: '出现平方，开始有顶点与最值' },
        { key: 'cubic', gain: '三次项压过二次项，出现两个极值' },
        { key: 'quartic', gain: '偶次最高项，两端同向，可能出现三个极值' }
      ]
    },
    {
      id: 'fraction', name: '分式：反比例 → 斜渐近线',
      note: '分母一旦含变量，先找不能取的点，再找图像离哪条线越来越近。',
      nodes: [
        { key: 'rational', gain: '1/x：两条渐近线，两个分支' },
        { key: 'fractionShift', gain: '平移后渐近线跟着移动' },
        { key: 'fraction', gain: '分子分母都含 x，先做多项式除法' },
        { key: 'hook', gain: '出现对勾形，开始有极值' },
        { key: 'quadOverLinear', gain: '二次除以一次，出现斜渐近线' }
      ]
    },
    {
      id: 'rootAbs', name: '根式与绝对值：限制 → 折点',
      note: '根号先限制定义域，绝对值再把负半轴翻上来；叠得越多，折点越多。',
      nodes: [
        { key: 'sqrt', gain: '根号让定义域从某点才开始' },
        { key: 'sqrtShift', gain: '平移后起点跟着移动' },
        { key: 'abs', gain: '绝对值把负部翻正，出现折点' },
        { key: 'absQuad', gain: '二次外套绝对值，折点落在顶点' },
        { key: 'absSum', gain: '两个折点叠加，中间段变成水平' }
      ]
    },
    {
      id: 'growth', name: '增长与收敛：指数 → 对数 → S 形',
      note: '指数描述越来越快，对数描述越来越慢；Logistic 把两者接成一条 S 曲线。',
      nodes: [
        { key: 'exp', gain: '底数大于 1，增长越来越快' },
        { key: 'expDecay', gain: '指数取负，变成衰减' },
        { key: 'log', gain: '把指数关系反过来读，增长越来越慢' },
        { key: 'logShift', gain: '平移后定义域整体右移' },
        { key: 'logistic', gain: '先快后慢，最后趋于上限' }
      ]
    },
    {
      id: 'trig', name: '三角：周期 → 参数 → 衰减',
      note: '先把单位圆上的运动画成波，再改振幅、频率，最后让波逐渐衰减。',
      nodes: [
        { key: 'sin', gain: '从单位圆读出周期与值域' },
        { key: 'cos', gain: '只差一个相位，图像左右平移' },
        { key: 'sinParam', gain: '改振幅与频率，波被拉高拉密' },
        { key: 'tan', gain: '出现竖直渐近线，周期减半' },
        { key: 'damped', gain: '乘以衰减包络，振幅越来越小' }
      ]
    },
    {
      id: 'conic', name: '圆锥曲线：圆 → 椭圆 → 双曲线 → 抛物线',
      note: '同一条“到定点距离”的定义，改变距离和或差，就得到不同的曲线；再把焦点弦放回图上读定值。',
      nodes: [
        { key: 'circle', gain: '到定点距离相等' },
        { key: 'ellipse', gain: '到两定点距离之和为常数' },
        { key: 'ellipseShift', gain: '中心平移，形状不变' },
        { key: 'hyperbola', gain: '把“和”改成“差”，出现两支' },
        { key: 'parabolaSide', gain: '到定点与定直线距离相等' },
        { key: 'parabolaSideShift', gain: '顶点平移，开口方向不变' },
        { key: 'parabolaFocus', gain: '读出焦点、准线，用定义验证' },
        { key: 'parabolaChord', gain: '过焦点的弦：乘积定值与弦长公式' }
      ]
    }
  ];



  var PHYSICS_GRAPH_KEY = 'ut.physicsGraph';
  var PHYSICS_GRAPH_META = {
    xt: {
      label: '位移—时间 x-t',
      badge: '物理图像 · 位移—时间',
      group: '运动学',
      fields: [
        { label: '初速度 v₀（m/s）', value: 0 },
        { label: '加速度 a（m/s²）', value: 2 },
        { label: '时间上限 t（s）', value: 5 }
      ],
      note: 'x-t 图的切线斜率是瞬时速度；曲线下面积没有直接的物理意义。',
      presets: [
        { label: '匀速 v=4', values: [4, 0, 5] },
        { label: '匀加速 a=2', values: [0, 2, 5] },
        { label: '匀减速 a=−2', values: [12, -2, 6] }
      ]
    },
    vt: {
      label: '速度—时间 v-t',
      badge: '物理图像 · 速度—时间',
      group: '运动学',
      fields: [
        { label: '初速度 v₀（m/s）', value: 0 },
        { label: '加速度 a（m/s²）', value: 2 },
        { label: '时间上限 t（s）', value: 5 }
      ],
      note: 'v-t 图的斜率是加速度；曲线与时间轴围成的有向面积是位移。',
      presets: [
        { label: '匀速 v=4', values: [4, 0, 5] },
        { label: '匀加速 a=2', values: [0, 2, 5] },
        { label: '匀减速 a=−2', values: [12, -2, 6] }
      ]
    },
    at: {
      label: '加速度—时间 a-t',
      badge: '物理图像 · 加速度—时间',
      group: '运动学',
      fields: [
        { label: '加速度 a（m/s²）', value: 2 },
        { label: '时间上限 t（s）', value: 5 }
      ],
      note: 'a-t 图的面积是速度变化量；恒定加速度时图像是一条水平线。',
      presets: [
        { label: '匀加速 a=2', values: [2, 5] },
        { label: '匀速 a=0', values: [0, 5] },
        { label: '反向加速 a=−2', values: [-2, 5] }
      ]
    },
    fx: {
      label: '力—位移 F-x',
      badge: '物理图像 · 力—位移',
      group: '功能 / 电学',
      fields: [
        { label: '初力 F₀（N）', value: 0 },
        { label: '力随位移变化率 k（N/m）', value: 2 },
        { label: '位移上限 x（m）', value: 4 }
      ],
      note: 'F-x 图的面积是功；恒定力时是矩形，线性变力时是梯形。',
      presets: [
        { label: '恒力 4 N', values: [4, 0, 3] },
        { label: '弹簧 k=2', values: [0, 2, 4] },
        { label: '变力 1+2x', values: [1, 2, 4] }
      ]
    },
    ft: {
      label: '力—时间 F-t',
      badge: '物理图像 · 力—时间',
      group: '功能 / 电学',
      fields: [
        { label: '初力 F₀（N）', value: 0 },
        { label: '力随时间变化率 k（N/s）', value: 2 },
        { label: '时间上限 t（s）', value: 4 }
      ],
      note: 'F-t 图的面积是冲量；面积与动量变化相联系，方向要连同正负号一起读。',
      presets: [
        { label: '恒力 4 N', values: [4, 0, 3] },
        { label: '线性增长 k=2', values: [0, 2, 4] },
        { label: '冲量 1+2t', values: [1, 2, 4] }
      ]
    },
    ui: {
      label: '电压—电流 U-I',
      badge: '物理图像 · 电压—电流',
      group: '功能 / 电学',
      fields: [
        { label: '电动势 E（V）', value: 6 },
        { label: '内阻 r（Ω）', value: 2 },
        { label: '电流上限 I（A）', value: 3 }
      ],
      note: 'U-I 图的纵截距是电动势，斜率是 −r；短路电流出现在 U=0 处。',
      presets: [
        { label: '干电池 1.5 V / 0.5 Ω', values: [1.5, 0.5, 2] },
        { label: '学生电源 6 V / 2 Ω', values: [6, 2, 3] },
        { label: '电源 12 V / 3 Ω', values: [12, 3, 4] }
      ]
    },
    custom: {
      label: '自由轴 · 自定义',
      badge: '物理图像 · 自由轴',
      group: '自由组合',
      fields: [
        { label: '初速度 v₀（m/s）', value: 0 },
        { label: '加速度 a（m/s²）', value: 2 },
        { label: '时间上限 t（s）', value: 5 }
      ],
      note: '横轴可选 t、x、v；纵轴可写含 t、x、v、a、v0 的表达式，例如 x/t（平均速度）或 v² 与 x。只做模型示意，单位随组合量变化。',
      presets: []
    }
  };
  var PHYSICS_GRAPH_TYPE = store.get(PHYSICS_GRAPH_KEY, 'xt');
  if (!PHYSICS_GRAPH_META[PHYSICS_GRAPH_TYPE]) PHYSICS_GRAPH_TYPE = 'xt';
  var PHYSICS_GRAPH_READY = false;
  var PHYSICS_GRAPH_STATE = {};
  Object.keys(PHYSICS_GRAPH_META).forEach(function (type) {
    PHYSICS_GRAPH_STATE[type] = PHYSICS_GRAPH_META[type].fields.map(function (field) {
      return field.value;
    });
  });

  var PHYSICS_CUSTOM_KEY = 'ut.physicsCustom';
  var PHYSICS_DRAG_TIP = '图上的红点可直接拖动；拖动方向与可改参数随图像类型变化，松手后参数框同步，坐标自动落在整数或简单分数上。x-t 的起点固定在原点。';
  var PHYSICS_CUSTOM_PRESETS = [
    { label: 'x/t · 平均速度', xVar: 't', yExpr: 'x/t' },
    { label: 'v—x · 速度位移', xVar: 'x', yExpr: 'v' },
    { label: 'v²—x · 速度平方', xVar: 'x', yExpr: 'v^2' },
    { label: 'x—t · 位移', xVar: 't', yExpr: 'x' },
    { label: 'v—t · 速度', xVar: 't', yExpr: 'v' },
    { label: 'a—t · 加速度', xVar: 't', yExpr: 'a' }
  ];
  var PHYSICS_CUSTOM = store.get(PHYSICS_CUSTOM_KEY, null);
  if (!PHYSICS_CUSTOM || typeof PHYSICS_CUSTOM !== 'object') {
    PHYSICS_CUSTOM = { xVar: 't', yExpr: 'x/t' };
  }
  if (['t', 'x', 'v'].indexOf(PHYSICS_CUSTOM.xVar) < 0) PHYSICS_CUSTOM.xVar = 't';
  if (!PHYSICS_CUSTOM.yExpr) PHYSICS_CUSTOM.yExpr = 'x/t';

  function graphSnap(value) {
    var r = Math.round(value * 10000) / 10000;
    if (Math.abs(r - Math.round(r)) < 1e-6) return Math.round(r);
    return r;
  }

  /* 图像参数优先落在整数与 1/4、1/2 等可用分数上，避免拖动时出现一长串小数 */
  function graphPractical(value) {
    if (!isFinite(value)) return value;
    var abs = Math.abs(value);
    var quantum = abs >= 100 ? 5 : abs >= 30 ? 1 : abs >= 12 ? 0.5 : 0.25;
    return graphSnap(Math.round(value / quantum) * quantum);
  }

  function graphFractionText(value, maxDenominator) {
    if (!isFinite(value)) return '—';
    var negative = value < 0;
    var abs = Math.abs(value);
    var intPart = Math.floor(abs + 1e-9);
    var frac = abs - intPart;
    if (frac < 1e-6) return (negative ? '−' : '') + String(intPart);
    var limit = maxDenominator || 4;
    for (var d = 2; d <= limit; d++) {
      var n = Math.round(frac * d);
      if (n > 0 && n < d && Math.abs(frac - n / d) < 1e-6) {
        var num = intPart * d + n;
        return (negative ? '−' : '') + String(num) + '/' + String(d);
      }
    }
    return null;
  }

  function graphSnapAxis(value, span, pixelSpan, thresholdPx) {
    if (!isFinite(value) || !isFinite(span) || !isFinite(pixelSpan) || pixelSpan <= 0) return value;
    var unitPerPx = Math.abs(span) / pixelSpan;
    return Math.abs(value) <= unitPerPx * thresholdPx ? 0 : value;
  }

  function graphSnapDragData(dataX, dataY) {
    if (!GRAPH_VIEW) return { x: dataX, y: dataY };
    var view = GRAPH_VIEW;
    var x = Math.max(view.xmin, Math.min(view.xmax, dataX));
    var y = Math.max(view.ymin, Math.min(view.ymax, dataY));
    x = graphSnapAxis(x, view.xmax - view.xmin, view.plotW, 16);
    y = graphSnapAxis(y, view.ymax - view.ymin, view.plotH, 16);
    return { x: graphPractical(x), y: graphPractical(y) };
  }

  function graphSetDragReadout(text) {
    var readout = $('#graphReadout');
    if (!readout) return;
    readout.hidden = false;
    readout.textContent = text;
  }

  function graphExprNum(value) {
    return calcFmtRaw(graphSnap(value));
  }

  function graphEvalSafe(expr, x) {
    try { return graphEval(expr, x); } catch (e) { return NaN; }
  }

  function graphCurveLabel(index) {
    var subs = ['₁', '₂', '₃', '₄', '₅', '₆'];
    return 'y' + (subs[index] || String(index + 1));
  }

  function graphCurveColor(index) {
    return GRAPH_CURVE_COLORS[index % GRAPH_CURVE_COLORS.length];
  }

  function graphCurveRows() {
    return $$('#graphExprList .graph-expr-row');
  }

  function graphCurveInputAt(index) {
    var row = graphCurveRows()[index];
    return row ? row.querySelector('.graph-expr-input') : null;
  }

  function graphReadCurves() {
    var curves = [];
    graphCurveRows().forEach(function (row, index) {
      var input = row.querySelector('.graph-expr-input');
      var expr = input ? String(input.value || '').replace(/^\s*[yy]\s*=/i, '').trim().slice(0, 160) : '';
      if (!expr || row.getAttribute('data-visible') === '0') return;
      curves.push({
        index: index,
        expr: expr,
        color: row.getAttribute('data-color') || graphCurveColor(index),
        label: graphCurveLabel(index)
      });
    });
    return curves;
  }

  function graphActiveIndex() {
    var rows = graphCurveRows();
    if (!rows.length) return 0;
    if (GRAPH_ACTIVE_CURVE < 0 || GRAPH_ACTIVE_CURVE >= rows.length) GRAPH_ACTIVE_CURVE = 0;
    return GRAPH_ACTIVE_CURVE;
  }

  function graphPrimaryExpr() {
    var active = graphCurveInputAt(graphActiveIndex());
    if (active && String(active.value || '').trim()) {
      return String(active.value).replace(/^\s*[yy]\s*=/i, '').trim();
    }
    var curves = graphReadCurves();
    return curves.length ? curves[0].expr : 'sin(x)';
  }

  function graphActiveCurve() {
    var curves = graphReadCurves();
    var index = graphActiveIndex();
    for (var i = 0; i < curves.length; i++) {
      if (curves[i].index === index) return curves[i];
    }
    return curves[0] || null;
  }

  function graphUpdateExprDisplay() {
    var box = $('#graphExprDisplayMath');
    if (!box) return;
    var active = graphActiveCurve();
    if (!active || !active.expr) {
      box.innerHTML = '<span class="muted">输入函数后在这里显示排版结果</span>';
      return;
    }
    box.innerHTML = '<span class="graph-expr-display-y">' + resEsc(active.label) + ' =</span> ' +
      '<span class="graph-expr-display-body">' + prettyMath(active.expr) + '</span>';
    box.setAttribute('data-expr', active.expr);
  }

  function graphUpdateAnalysisTarget() {
    var active = graphCurveInputAt(graphActiveIndex());
    var label = graphCurveLabel(graphActiveIndex());
    var expr = active ? String(active.value || '').trim() : '';
    var short = expr.length > 24 ? expr.slice(0, 24) + '…' : expr;
    ['graphAnalysisTarget', 'graphAnalysisSource'].forEach(function (id) {
      var el = $('#' + id);
      if (el) el.textContent = label;
    });
    var note = $('#graphAnalysisSourceText');
    if (note) note.textContent = short || '当前函数';
  }

  function graphRefreshCurveRows() {
    var rows = graphCurveRows();
    var active = graphActiveIndex();
    rows.forEach(function (row, index) {
      var input = row.querySelector('.graph-expr-input');
      var remove = row.querySelector('.graph-curve-remove');
      var eq = row.querySelector('.graph-curve-eq');
      var color = row.getAttribute('data-color') || graphCurveColor(index);
      row.setAttribute('data-graph-curve', String(index));
      row.setAttribute('data-color', color);
      row.style.setProperty('--curve-color', color);
      row.classList.toggle('is-active', index === active);
      if (input) {
        if (index === 0) input.id = 'graphExpr';
        else input.removeAttribute('id');
        input.setAttribute('data-graph-expr', String(index));
        input.setAttribute('aria-label', '函数表达式 ' + (index + 1));
      }
      if (eq) eq.textContent = graphCurveLabel(index) + ' =';
      if (remove) {
        remove.disabled = rows.length <= 1;
        remove.setAttribute('aria-label', '删除 ' + graphCurveLabel(index));
      }
    });
    var count = $('#graphCurveCount');
    if (count) count.textContent = rows.length + ' / ' + GRAPH_MAX_CURVES;
    var add = $('#graphAddExpr');
    if (add) add.disabled = rows.length >= GRAPH_MAX_CURVES;
    graphUpdateAnalysisTarget();
    graphUpdateCurveLegend();
    graphUpdateExprDisplay();
  }

  function graphBuildCurveRow(expr, color, index) {
    var row = document.createElement('div');
    row.className = 'graph-expr-row';
    row.setAttribute('data-graph-curve', String(index));
    row.setAttribute('data-visible', '1');
    row.setAttribute('data-color', color);
    row.style.setProperty('--curve-color', color);
    var colorBtn = document.createElement('button');
    colorBtn.type = 'button';
    colorBtn.className = 'graph-curve-color';
    colorBtn.title = '切换颜色';
    colorBtn.setAttribute('aria-label', '切换颜色');
    var eq = document.createElement('span');
    eq.className = 'graph-curve-eq';
    eq.textContent = graphCurveLabel(index) + ' =';
    var input = document.createElement('input');
    input.className = 'graph-expr-input';
    input.type = 'text';
    input.value = String(expr || '');
    input.placeholder = '输入函数，如 x^2 - 2*x';
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.setAttribute('data-graph-expr', String(index));
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'graph-curve-remove';
    remove.textContent = '×';
    remove.title = '删除这一条';
    remove.setAttribute('aria-label', '删除这一条');
    row.appendChild(colorBtn);
    row.appendChild(eq);
    row.appendChild(input);
    row.appendChild(remove);
    return row;
  }

  function graphRenderCurveRows(defs) {
    var list = $('#graphExprList');
    if (!list) return;
    var source = defs && defs.length ? defs : ['sin(x)'];
    list.innerHTML = '';
    source.slice(0, GRAPH_MAX_CURVES).forEach(function (item, index) {
      var expr = typeof item === 'string' ? item : String(item.expr || '');
      var color = typeof item === 'object' && item.color ? item.color : graphCurveColor(index);
      list.appendChild(graphBuildCurveRow(expr, color, index));
    });
    GRAPH_ACTIVE_CURVE = 0;
    graphRefreshCurveRows();
  }

  function graphNormalizeCurveRows() {
    var rows = graphCurveRows();
    if (!rows.length) {
      graphRenderCurveRows(['sin(x)']);
      return;
    }
    rows.forEach(function (row, index) {
      if (!row.getAttribute('data-color')) row.setAttribute('data-color', graphCurveColor(index));
      if (!row.getAttribute('data-visible')) row.setAttribute('data-visible', '1');
      var input = row.querySelector('.graph-expr-input');
      if (input && !input.value) input.value = index === 0 ? 'sin(x)' : '';
    });
    graphRefreshCurveRows();
  }

  function graphSetActiveCurve(index) {
    var rows = graphCurveRows();
    if (!rows.length) return;
    var next = Math.max(0, Math.min(rows.length - 1, index));
    if (next === GRAPH_ACTIVE_CURVE && rows[next] && rows[next].classList.contains('is-active')) return;
    GRAPH_ACTIVE_CURVE = next;
    GRAPH_VIEW_HOLD = true;
    graphRefreshCurveRows();
    graphRequestDraw();
  }

  function graphAddCurve(expr) {
    var rows = graphCurveRows();
    if (rows.length >= GRAPH_MAX_CURVES) {
      toast('最多叠加 ' + GRAPH_MAX_CURVES + ' 条函数');
      return;
    }
    var row = graphBuildCurveRow(expr || '', graphCurveColor(rows.length), rows.length);
    $('#graphExprList').appendChild(row);
    GRAPH_ACTIVE_CURVE = rows.length;
    graphRefreshCurveRows();
    var input = row.querySelector('.graph-expr-input');
    if (input) {
      try { input.focus(); input.select(); } catch (err) { /* 忽略焦点失败 */ }
    }
  }

  function graphRemoveCurve(index) {
    var rows = graphCurveRows();
    if (rows.length <= 1) {
      toast('至少保留一条函数');
      return;
    }
    if (!rows[index]) return;
    rows[index].parentNode.removeChild(rows[index]);
    if (GRAPH_ACTIVE_CURVE >= index && GRAPH_ACTIVE_CURVE > 0) GRAPH_ACTIVE_CURVE--;
    if (GRAPH_ACTIVE_CURVE >= graphCurveRows().length) GRAPH_ACTIVE_CURVE = graphCurveRows().length - 1;
    graphRefreshCurveRows();
    graphRequestDraw();
  }

  function graphCycleCurveColor(index) {
    var row = graphCurveRows()[index];
    if (!row) return;
    var current = row.getAttribute('data-color') || graphCurveColor(index);
    var at = GRAPH_CURVE_COLORS.indexOf(current);
    row.setAttribute('data-color', GRAPH_CURVE_COLORS[(at + 1 + GRAPH_CURVE_COLORS.length) % GRAPH_CURVE_COLORS.length]);
    graphRefreshCurveRows();
    graphRequestDraw();
  }

  function graphSetActiveExpr(expr) {
    var input = graphCurveInputAt(graphActiveIndex());
    if (!input) {
      graphRenderCurveRows([expr]);
      return;
    }
    input.value = String(expr == null ? '' : expr);
    graphRefreshCurveRows();
  }

  function graphUpdateCurveLegend() {
    var box = $('#graphCurveLegend');
    if (!box) return;
    var curves = graphReadCurves();
    if (curves.length <= 1) {
      box.innerHTML = '';
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.innerHTML = '';
    curves.forEach(function (curve) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = curve.index === graphActiveIndex() ? 'is-active' : '';
      btn.style.setProperty('--curve-color', curve.color);
      btn.setAttribute('data-curve-index', String(curve.index));
      var dot = document.createElement('i');
      dot.className = 'graph-legend-swatch';
      var text = document.createElement('span');
      text.className = 'graph-legend-text';
      text.textContent = curve.label + ' = ' + curve.expr;
      btn.appendChild(dot);
      btn.appendChild(text);
      btn.addEventListener('click', function () { graphSetActiveCurve(curve.index); });
      box.appendChild(btn);
    });
  }

  function graphViewOptions() {
    var auto = $('#graphAutoY');
    var equal = $('#graphEqualAspect');
    var grid = $('#graphShowGrid');
    return {
      autoY: auto ? auto.checked : true,
      equal: equal ? equal.checked : false,
      grid: grid ? grid.checked : true,
      ymin: Number($('#graphYmin') ? $('#graphYmin').value : NaN),
      ymax: Number($('#graphYmax') ? $('#graphYmax').value : NaN)
    };
  }

  function graphSyncViewControlState() {
    var auto = $('#graphAutoY');
    var ymin = $('#graphYmin'), ymax = $('#graphYmax');
    var off = auto ? auto.checked : true;
    if (ymin) ymin.disabled = off;
    if (ymax) ymax.disabled = off;
  }

  function graphSetAutoY(on) {
    var auto = $('#graphAutoY');
    if (auto) auto.checked = !!on;
    graphSyncViewControlState();
  }

  function graphSetManualRange(ymin, ymax) {
    if (!isFinite(ymin) || !isFinite(ymax) || ymin >= ymax) return;
    var y0 = $('#graphYmin'), y1 = $('#graphYmax');
    if (y0) y0.value = graphInputNumber(ymin);
    if (y1) y1.value = graphInputNumber(ymax);
    graphSetAutoY(false);
  }

  function graphScheduleLiveDraw() {
    if (GRAPH_LIVE_TIMER) clearTimeout(GRAPH_LIVE_TIMER);
    GRAPH_LIVE_TIMER = setTimeout(function () {
      GRAPH_LIVE_TIMER = 0;
      GRAPH_MATH_VIEW = null;
      GRAPH_VIEW_HOLD = false;
      graphRequestDraw();
    }, 220);
  }

  function graphFitLinear(expr, xmin, xmax) {
    var x0 = (xmin + xmax) / 2;
    var h = Math.max(1e-6, (xmax - xmin) / 20);
    var yl = graphEvalSafe(expr, x0 - h);
    var y0 = graphEvalSafe(expr, x0);
    var yr = graphEvalSafe(expr, x0 + h);
    if (!isFinite(yl) || !isFinite(y0) || !isFinite(yr)) return null;
    var k = (yr - yl) / (2 * h);
    var b = y0 - k * x0;
    var probe = [x0 - 2 * h, x0 + 2 * h, x0 + 3 * h];
    var maxErr = 0;
    for (var i = 0; i < probe.length; i++) {
      var actual = graphEvalSafe(expr, probe[i]);
      if (!isFinite(actual)) return null;
      maxErr = Math.max(maxErr, Math.abs(actual - (k * probe[i] + b)));
    }
    var scale = Math.max(1, Math.abs(y0), Math.abs(yr));
    if (maxErr > scale * 2e-3) return null;
    return { type: 'linear', k: graphSnap(k), b: graphSnap(b) };
  }

  function graphFitQuad(expr, xmin, xmax) {
    var x0 = (xmin + xmax) / 2;
    var h = Math.max(1e-6, (xmax - xmin) / 24);
    var yl = graphEvalSafe(expr, x0 - h);
    var y0 = graphEvalSafe(expr, x0);
    var yr = graphEvalSafe(expr, x0 + h);
    if (!isFinite(yl) || !isFinite(y0) || !isFinite(yr)) return null;
    var a = (yl + yr - 2 * y0) / (2 * h * h);
    var derivative = (yr - yl) / (2 * h);
    var b = derivative - 2 * a * x0;
    var c = y0 - a * x0 * x0 - b * x0;
    var maxErr = 0;
    [-2, 2, 3, -3].forEach(function (m) {
      var actual = graphEvalSafe(expr, x0 + m * h);
      var predicted = a * Math.pow(x0 + m * h, 2) + b * (x0 + m * h) + c;
      if (isFinite(actual)) maxErr = Math.max(maxErr, Math.abs(actual - predicted));
    });
    var scale = Math.max(1, Math.abs(y0), Math.abs(yr));
    if (maxErr > scale * 3e-3) return null;
    return { type: 'quad', a: graphSnap(a), b: graphSnap(b), c: graphSnap(c) };
  }

  function graphFitSin(expr, xmin, xmax) {
    var span = xmax - xmin;
    var n = Math.max(160, Math.min(2400, Math.round(span * 100)));
    var pts = [];
    var min = Infinity, max = -Infinity;
    for (var i = 0; i <= n; i++) {
      var x = xmin + span * i / n;
      var y = graphEvalSafe(expr, x);
      if (!isFinite(y) || Math.abs(y) > 1e8) continue;
      pts.push({ x: x, y: y });
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
    if (pts.length < 40 || (max - min) < 1e-5) return null;
    var A = (max - min) / 2;
    var D = (max + min) / 2;
    if (A < 1e-5) return null;

    var extrema = [];
    for (var j = 1; j < pts.length - 1; j++) {
      if (pts[j].y > pts[j - 1].y && pts[j].y > pts[j + 1].y) extrema.push({ x: pts[j].x, type: 'max' });
      if (pts[j].y < pts[j - 1].y && pts[j].y < pts[j + 1].y) extrema.push({ x: pts[j].x, type: 'min' });
    }
    var same = extrema.filter(function (e) { return e.type === extrema[0].type; });
    var distances = [];
    for (var k = 1; k < same.length; k++) distances.push(Math.abs(same[k].x - same[k - 1].x));
    var period = 0;
    if (distances.length) {
      distances.sort(function (a, b) { return a - b; });
      period = distances[Math.floor(distances.length / 2)];
    } else if (extrema.length > 1) {
      period = Math.abs(extrema[1].x - extrema[0].x) * 2;
    }
    if (!(period > 1e-6)) return null;
    var B = 2 * Math.PI / period;
    var maxPoint = extrema.filter(function (e) { return e.type === 'max'; })[0];
    var phase = maxPoint ? Math.PI / 2 - B * maxPoint.x : 0;
    phase = phase % (Math.PI * 2);
    if (phase > Math.PI) phase -= Math.PI * 2;
    if (phase < -Math.PI) phase += Math.PI * 2;
    if (Math.abs(B - Math.round(B)) < 0.01) B = Math.round(B);
    if (Math.abs(phase) < 0.01) phase = 0;
    var maxErr = 0;
    pts.forEach(function (p) {
      var predicted = A * Math.sin(B * p.x + phase) + D;
      maxErr = Math.max(maxErr, Math.abs(p.y - predicted));
    });
    if (maxErr > A * 0.05 + 0.02) return null;
    return { type: 'sin', A: graphSnap(A), B: graphSnap(B), C: graphSnap(phase), D: graphSnap(D) };
  }

  function graphDetectModel(expr, xmin, xmax) {
    if (GRAPH_FORCE === 'linear') return graphFitLinear(expr, xmin, xmax);
    if (GRAPH_FORCE === 'quad') return graphFitQuad(expr, xmin, xmax);
    if (GRAPH_FORCE === 'sin') return graphFitSin(expr, xmin, xmax);
    var linear = graphFitLinear(expr, xmin, xmax);
    if (linear) return linear;
    var quad = graphFitQuad(expr, xmin, xmax);
    if (quad) return quad;
    return graphFitSin(expr, xmin, xmax);
  }

  function graphModelExpr(model) {
    if (!model) return '';
    if (model.type === 'quad') {
      var out = graphExprNum(model.a) + '*x^2';
      if (model.b !== 0) out += (model.b < 0 ? ' - ' + graphExprNum(-model.b) : ' + ' + graphExprNum(model.b)) + '*x';
      if (model.c !== 0) out += model.c < 0 ? ' - ' + graphExprNum(-model.c) : ' + ' + graphExprNum(model.c);
      return out;
    }
    if (model.type === 'sin') {
      var inner = (model.B === 1 ? 'x' : graphExprNum(model.B) + '*x');
      if (model.C > 0) inner += ' + ' + graphExprNum(model.C);
      if (model.C < 0) inner += ' - ' + graphExprNum(-model.C);
      var out2 = (model.A === 1 ? '' : graphExprNum(model.A) + '*') + 'sin(' + inner + ')';
      if (model.D > 0) out2 += ' + ' + graphExprNum(model.D);
      if (model.D < 0) out2 += ' - ' + graphExprNum(-model.D);
      return out2;
    }
    if (model.type === 'linear') {
      if (model.k === 0) return graphExprNum(model.b);
      var out3 = graphExprNum(model.k) + '*x';
      if (model.b !== 0) out3 += model.b < 0 ? ' - ' + graphExprNum(-model.b) : ' + ' + graphExprNum(model.b);
      return out3;
    }
    return '';
  }

  function graphPrettyExpr(expr) {
    return String(expr == null ? '' : expr)
      .replace(/\^(-?\d+)/g, function (_, power) { return superscriptNumber(power); })
      .replace(/\*/g, '·')
      .replace(/\b1·/g, '')
      .replace(/−1·/g, '−')
      .replace(/(\d+\.?\d*)·(sin|cos|tan|ln|log|sqrt)/g, '$1 $2')
      .replace(/(\d+\.?\d*)·([A-Za-z])/g, '$1$2')
      .replace(/-/g, '−');
  }

  function graphModelName(model) {
    if (!model) return '未联动';
    return model.type === 'quad' ? '二次函数' : model.type === 'sin' ? '正弦函数' : '一次函数';
  }

  function graphModelHint(model, forced) {
    if (!model) {
      return forced === 'auto'
        ? '当前函数未识别为可联动模型；可切换模型，或输入二次 / 正弦 / 一次函数表达式。'
        : '当前表达式与指定模型不匹配；换一个表达式或切回自动识别。';
    }
    if (model.type === 'quad') return '拖动顶点或零点：实心点会改写 a、b、c 并即时重绘；靠近坐标轴会自动吸附到 0。';
    if (model.type === 'sin') return '拖动极值点改振幅，拖动零点改相位；B、D 可在下方直接输入，靠近坐标轴会自动吸附。';
    return '拖动 x 截距或 y 截距：都会改写常数 b；靠近坐标轴会自动吸附到 0，斜率 k 可在下方直接输入。';
  }

  function graphQuadraticZeros(model) {
    var d = model.b * model.b - 4 * model.a * model.c;
    if (d < -1e-12) return [];
    if (Math.abs(d) < 1e-12) return [-model.b / (2 * model.a)];
    var sq = Math.sqrt(d);
    return [(-model.b - sq) / (2 * model.a), (-model.b + sq) / (2 * model.a)];
  }

  function graphBuildPoints(model, xmin, xmax, ymin, ymax) {
    if (!model) return [];
    var points = [];
    var center = (xmin + xmax) / 2;
    function add(kind, x, y, label, extra) {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < xmin - 1e-9 || x > xmax + 1e-9) return;
      if (y < ymin - 1e-9 || y > ymax + 1e-9) return;
      points.push({ kind: kind, x: x, y: y, label: label, extra: extra || {} });
    }
    if (model.type === 'quad') {
      var h = -model.b / (2 * model.a);
      var k = model.a * h * h + model.b * h + model.c;
      add('vertex', h, k, '顶点', { a: model.a });
      var zeros = graphQuadraticZeros(model);
      zeros.forEach(function (root, index) {
        add('zero', root, 0, zeros.length > 1 ? 'x' + (index === 0 ? '₁' : '₂') : 'x₀', {
          other: zeros.length > 1 ? zeros[1 - index] : root
        });
      });
    } else if (model.type === 'sin') {
      var candidates = [];
      var kMin = Math.floor((model.B * xmin + model.C - Math.PI / 2) / Math.PI) - 1;
      var kMax = Math.ceil((model.B * xmax + model.C - Math.PI / 2) / Math.PI) + 1;
      for (var k = kMin; k <= kMax; k++) {
        var ex = (Math.PI / 2 + k * Math.PI - model.C) / model.B;
        var ey = graphEvalSafe(graphPrimaryExpr(), ex);
        if (isFinite(ex) && isFinite(ey)) candidates.push({ kind: 'extrema', x: ex, y: ey, label: ey >= model.D ? '极大' : '极小', extra: { sign: ey >= model.D ? 1 : -1, D: model.D } });
      }
      var zMin = Math.floor((model.B * xmin + model.C) / Math.PI) - 1;
      var zMax = Math.ceil((model.B * xmax + model.C) / Math.PI) + 1;
      for (var z = zMin; z <= zMax; z++) {
        var zx = (z * Math.PI - model.C) / model.B;
        if (isFinite(zx)) candidates.push({ kind: 'zero', x: zx, y: 0, label: '零点', extra: {} });
      }
      candidates.sort(function (a, b) { return Math.abs(a.x - center) - Math.abs(b.x - center); });
      var keptExtrema = 0, keptZeros = 0;
      candidates.forEach(function (point) {
        if (point.kind === 'extrema' && keptExtrema >= 4) return;
        if (point.kind === 'zero' && keptZeros >= 4) return;
        if (point.kind === 'extrema') keptExtrema++;
        if (point.kind === 'zero') keptZeros++;
        add(point.kind, point.x, point.y, point.label, point.extra);
      });
    } else if (model.type === 'linear') {
      if (Math.abs(model.k) > 1e-9) add('zero', -model.b / model.k, 0, 'x₀', { k: model.k });
      add('yint', 0, model.b, 'y₀', { k: model.k });
    }
    return points;
  }

  function graphRenderParams(model, forced) {
    var box = $('#graphParams');
    var badge = $('#graphModelBadge');
    var hint = $('#graphModelHint');
    if (badge) badge.textContent = graphModelName(model);
    if (hint) hint.textContent = graphModelHint(model, forced);
    if (!box) return;
    if (!model) {
      box.innerHTML = '<p class="muted small graph-param-empty">当前没有可联动参数。可在上面切换模型，或绘制 y = a*x^2 + b*x + c / y = A*sin(B*x+C)+D。</p>';
      return;
    }
    var fields = model.type === 'quad'
      ? [['a', '二次项 a'], ['b', '一次项 b'], ['c', '常数 c']]
      : model.type === 'sin'
        ? [['A', '振幅 A'], ['B', '角频率 B'], ['C', '相位 C'], ['D', '纵向偏移 D']]
        : [['k', '斜率 k'], ['b', '截距 b']];
    box.innerHTML = fields.map(function (f) {
      return '<label class="graph-param"><span>' + f[1] + '</span><input type="number" step="any" data-graph-param="' + f[0] + '" value="' + calcFmtRaw(model[f[0]]) + '" /></label>';
    }).join('');
  }

  function graphApplyModel(model) {
    if (!model) return;
    GRAPH_MODEL = model;
    graphSetActiveExpr(graphModelExpr(model));
    GRAPH_VIEW_HOLD = !graphViewOptions().autoY;
    drawGraph();
  }

  function graphPointAt(clientX, clientY) {
    var canvas = $('#graphCanvas');
    if (!canvas || !GRAPH_VIEW || !GRAPH_POINTS.length) return null;
    var rect = canvas.getBoundingClientRect();
    var sx = clientX - rect.left;
    var sy = clientY - rect.top;
    var best = null, bestDist = 22;
    GRAPH_POINTS.forEach(function (point, index) {
      var dx = GRAPH_VIEW.px(point.x) - sx;
      var dy = GRAPH_VIEW.py(point.y) - sy;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) { bestDist = dist; best = { index: index, point: point }; }
    });
    return best;
  }

  function graphUpdateDrag(point, dataX, dataY) {
    if (!GRAPH_MODEL || !GRAPH_DRAG) return;
    var model = GRAPH_MODEL;
    if (point.kind === 'vertex' && model.type === 'quad') {
      var a = GRAPH_DRAG.a;
      model.b = -2 * a * dataX;
      model.c = dataY + a * dataX * dataX;
    } else if (point.kind === 'zero' && model.type === 'quad') {
      var other = GRAPH_DRAG.other;
      var aa = GRAPH_DRAG.a;
      if (Math.abs(dataX - other) < 1e-9) dataX = other + 1e-4;
      model.b = -aa * (dataX + other);
      model.c = aa * dataX * other;
    } else if (point.kind === 'extrema' && model.type === 'sin') {
      model.A = graphSnap(dataY - GRAPH_DRAG.D);
      if (Math.abs(model.A) < 0.02) model.A = (GRAPH_DRAG.sign || 1) * 0.02;
    } else if (point.kind === 'zero' && model.type === 'sin') {
      var k = Math.round((model.B * dataX + model.C) / Math.PI);
      model.C = k * Math.PI - model.B * dataX;
    } else if (point.kind === 'zero' && model.type === 'linear') {
      model.b = -GRAPH_DRAG.k * dataX;
    } else if (point.kind === 'yint' && model.type === 'linear') {
      model.b = graphSnap(dataY);
    }
    ['a', 'b', 'c', 'A', 'B', 'C', 'D', 'k'].forEach(function (key) {
      if (typeof model[key] === 'number' && Math.abs(model[key]) > 1e-9) model[key] = graphSnap(model[key]);
    });
    graphSetActiveExpr(graphModelExpr(model));
    GRAPH_VIEW_HOLD = !graphViewOptions().autoY;
    graphSetDragReadout(point.label + '  x = ' + graphFriendlyNumber(dataX) + '  y = ' + graphFriendlyNumber(dataY));
    graphRequestDraw();
  }

  function graphSetPhysicsFields(values) {
    var letters = ['A', 'B', 'C'];
    letters.forEach(function (letter, index) {
      var input = $('#graphPhys' + letter);
      if (input) input.value = graphInputNumber(values[index]);
    });
  }

  function graphPhysicsDrag(point, dataX, dataY) {
    if (!GRAPH_VIEW || !GRAPH_PHYS_SPEC) return;
    var type = PHYSICS_GRAPH_TYPE;
    if (type === 'custom') return;
    var meta = graphPhysicsMeta();
    var view = (GRAPH_DRAG && GRAPH_DRAG_VIEW) ? GRAPH_DRAG_VIEW : GRAPH_VIEW;
    var fields = [
      physicsGraphValue('graphPhysA'),
      physicsGraphValue('graphPhysB'),
      physicsGraphValue('graphPhysC')
    ];
    if (!isFinite(fields[0])) fields[0] = 0;
    if (!isFinite(fields[1])) fields[1] = 0;
    if (!isFinite(fields[2])) fields[2] = 1;
    var twoFields = meta.fields.length === 2;
    var v0 = twoFields ? 0 : fields[0];
    var a = twoFields ? fields[0] : fields[1];
    var limit = twoFields ? Math.max(0.25, fields[1]) : fields[2];
    var x = Math.max(0, Math.min(view.xmax, dataX));
    var y = graphPractical(Math.max(view.ymin, Math.min(view.ymax, dataY)));
    if (point.kind === 'phys-start') {
      if (type === 'vt') v0 = y;
      else if (type === 'fx' || type === 'ft') v0 = y;
      else if (type === 'at') a = y;
      else if (type === 'ui') v0 = y;
    } else if (point.kind === 'phys-end') {
      limit = Math.max(0.25, graphPractical(Math.abs(x)));
      if (type === 'xt') { v0 = fields[0]; a = 2 * (y - v0 * limit) / (limit * limit); }
      else if (type === 'vt') { v0 = fields[0]; a = (y - v0) / limit; }
      else if (type === 'at') { a = y; }
      else if (type === 'fx' || type === 'ft') { v0 = fields[0]; a = (y - v0) / limit; }
      else if (type === 'ui') { v0 = fields[0]; a = Math.max(0, (v0 - y) / limit); }
    }
    v0 = graphPractical(v0);
    a = graphPractical(a);
    limit = Math.max(0.25, graphPractical(limit));
    if (type === 'ui') {
      v0 = Math.max(0.25, v0);
      a = Math.max(0.25, a);
    }
    var values = twoFields ? [a, limit] : [v0, a, limit];
    graphSetPhysicsFields(values);
    PHYSICS_GRAPH_STATE[type] = values.slice(0, meta.fields.length);
    graphPhysicsRenderPresets();
    GRAPH_VIEW_HOLD = false;
    var xUnit = (GRAPH_PHYS_SPEC.xAxis || 't').replace(/\s*\/\s*.*$/, '');
    var yUnit = (GRAPH_PHYS_SPEC.yAxis || 'y').replace(/\s*\/\s*.*$/, '');
    graphSetDragReadout(point.label + '  ' + xUnit + ' = ' + graphFriendlyNumber(x, 2, false) + '  ' + yUnit + ' = ' + graphFriendlyNumber(y, 2, false));
    graphRequestDraw();
  }

  function graphBioSetField(letter, value) {
    var input = $('#graphBio' + letter);
    if (input) input.value = graphInputNumber(value);
  }

  function graphBioDrag(point, dataX, dataY) {
    var model = graphBioCurrentModel();
    var A = Number($('#graphBioA').value);
    var B = Number($('#graphBioB').value);
    var C = Number($('#graphBioC').value);
    if (!isFinite(A)) A = 0;
    if (!isFinite(B)) B = 0;
    if (!isFinite(C)) C = 0;
    if (point.kind === 'bio-enzyme-peak') {
      A = Math.max(0, Math.min(100, dataX));
      C = Math.max(1, Math.min(100, dataY));
    } else if (point.kind === 'bio-enzyme-width') {
      B = Math.max(1, Math.min(50, Math.abs(dataX - A)));
    } else if (point.kind === 'bio-photo-sat') {
      A = Math.max(10, Math.min(2000, dataX));
      C = Math.max(1, Math.min(300, dataY * (A + Math.max(1, B)) / Math.max(1, A)));
    } else if (point.kind === 'bio-photo-half') {
      B = Math.max(1, Math.min(Math.max(10, A), Math.abs(dataX)));
    } else if (point.kind === 'bio-pop-k') {
      B = Math.max(10, Math.min(1000, dataY));
      C = Math.max(5, Math.min(100, dataX));
    } else if (point.kind === 'bio-pop-half') {
      var n0 = Math.min(1, Math.max(0.01, B * 0.04));
      if (dataX > 0.2) A = Math.max(0.01, Math.min(3, Math.log((B - n0) / n0) / dataX));
    } else if (point.kind === 'bio-eco-energy') {
      A = Math.max(100, Math.min(100000, dataY));
    } else if (point.kind === 'bio-eco-eff') {
      B = Math.max(5, Math.min(30, dataY / Math.max(1, A) * 100));
    } else if (point.kind === 'bio-genetics-total') {
      A = Math.max(4, Math.min(200, dataY));
    }
    A = graphPractical(A);
    B = graphPractical(B);
    C = graphPractical(C);
    if (model === 'enzyme') { graphBioSetField('A', A); graphBioSetField('B', B); graphBioSetField('C', C); }
    else if (model === 'photo') { graphBioSetField('A', A); graphBioSetField('B', B); graphBioSetField('C', C); }
    else if (model === 'population') { graphBioSetField('A', A); graphBioSetField('B', B); graphBioSetField('C', C); }
    else if (model === 'ecosystem') { graphBioSetField('A', A); graphBioSetField('B', B); }
    else if (model === 'genetics') { graphBioSetField('A', A); }
    graphSetDragReadout(point.label + '  x = ' + graphFriendlyNumber(dataX) + '  y = ' + graphFriendlyNumber(dataY));
    graphRequestDraw();
  }

  function graphChemDrag(point, dataX, dataY) {
    if (!GRAPH_VIEW || graphChemCurrentModel() !== 'energy') return;
    var A = Number($('#graphChemA').value);
    var B = Number($('#graphChemB').value);
    var C = Number($('#graphChemC').value);
    if (!isFinite(A)) A = 0;
    if (!isFinite(B)) B = 0;
    if (!isFinite(C)) C = 0;
    if (point.kind === 'chem-energy-reactant') {
      A = graphPractical(dataY);
    } else if (point.kind === 'chem-energy-product') {
      B = graphPractical(dataY);
    } else if (point.kind === 'chem-energy-peak') {
      C = Math.max(0, graphPractical(dataY - (A + B) / 2));
    }
    var fields = [A, B, C];
    ['A', 'B', 'C'].forEach(function (letter, index) {
      var input = $('#graphChem' + letter);
      if (input) input.value = graphInputNumber(fields[index]);
    });
    graphSetDragReadout(point.label + '  E = ' + graphFriendlyNumber(dataY) + '  ΔH = ' + (B < A ? '−' : '+') + graphFriendlyNumber(Math.abs(B - A)));
    graphRequestDraw();
  }

  function graphMemoryFind(id) {

    for (var i = 0; i < graphMemories.length; i++) {
      if (graphMemories[i].id === id) return graphMemories[i];
    }
    return null;
  }

  function graphRenderMemory() {
    var list = $('#graphMemoryList');
    var count = $('#graphMemoryCount');
    if (count) count.textContent = graphMemories.length + ' 条';
    if (!list) return;
    list.innerHTML = '';
    if (!graphMemories.length) {
      var empty = document.createElement('p');
      empty.className = 'graph-memory-empty';
      empty.textContent = '还没有记忆。先绘制，再点「记住当前函数」。';
      list.appendChild(empty);
    } else {
      var currentCanon = graphCanon(graphPrimaryExpr());
      graphMemories.forEach(function (item) {
        var wrap = document.createElement('div');
        wrap.className = 'graph-memory-item' + (item.canon === currentCanon ? ' active' : '');
        var load = document.createElement('button');
        load.type = 'button';
        load.className = 'graph-memory-load';
        load.textContent = 'y = ' + item.expr;
        load.addEventListener('click', function () { graphLoadMemory(item.id); });
        var range = document.createElement('span');
        range.className = 'graph-memory-range';
        range.textContent = '[' + calcFmt(item.xmin) + ', ' + calcFmt(item.xmax) + ']';
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'graph-memory-del';
        del.textContent = '×';
        del.setAttribute('aria-label', '删除这条函数记忆');
        del.addEventListener('click', function (event) {
          event.stopPropagation();
          graphRemoveMemory(item.id);
        });
        wrap.appendChild(load);
        wrap.appendChild(range);
        wrap.appendChild(del);
        list.appendChild(wrap);
      });
    }
    graphRenderRelationSelects();
  }

  function graphRememberCurrent(silent) {
    var data;
    try { data = graphReadInputs(); } catch (err) { toast(err.message); return null; }
    var existing = null;
    for (var i = 0; i < graphMemories.length; i++) {
      if (graphMemories[i].canon === data.canon) { existing = graphMemories[i]; break; }
    }
    if (existing) {
      existing.expr = data.expr;
      existing.xmin = data.xmin;
      existing.xmax = data.xmax;
      graphMemories = [existing].concat(graphMemories.filter(function (item) { return item.id !== existing.id; }));
      store.set(GRAPH_MEMORY_KEY, graphMemories);
      graphRenderMemory();
      if (!silent) toast('同一函数已记忆，已更新范围');
      return existing;
    }
    if (graphMemories.length >= GRAPH_MEMORY_LIMIT) {
      toast('函数记忆最多 ' + GRAPH_MEMORY_LIMIT + ' 条，先删一条');
      return null;
    }
    var item = {
      id: 'gm' + Date.now().toString(36) + Math.floor(Math.random() * 100),
      expr: data.expr.slice(0, 120),
      xmin: data.xmin,
      xmax: data.xmax,
      canon: data.canon
    };
    graphMemories.unshift(item);
    store.set(GRAPH_MEMORY_KEY, graphMemories);
    graphRenderMemory();
    if (!silent) toast('已记住 y = ' + item.expr);
    return item;
  }

  function graphLoadMemory(id) {
    var item = graphMemoryFind(id);
    if (!item) return;
    graphViewApply('math', false);
    graphRenderCurveRows([item.expr]);
    $('#graphXmin').value = String(item.xmin);
    $('#graphXmax').value = String(item.xmax);
    graphResetMathView(true);
    drawGraph();
    graphRenderMemory();
    toast('已载入函数记忆');
  }

  function graphRemoveMemory(id) {
    graphMemories = graphMemories.filter(function (item) { return item.id !== id; });
    store.set(GRAPH_MEMORY_KEY, graphMemories);
    graphRenderMemory();
    toast('已删除这条记忆');
  }

  function graphRenderRelationSelects() {
    var aSel = $('#graphRelA');
    var bSel = $('#graphRelB');
    if (!aSel || !bSel) return;
    var previousA = aSel.value;
    var previousB = bSel.value;
    var candidates = [];
    var current = null;
    try { current = graphReadInputs(); } catch (err) { current = null; }
    if (current) candidates.push({ key: 'current', label: '当前图 y = ' + current.expr, data: current });
    graphMemories.forEach(function (item) {
      candidates.push({
        key: 'm:' + item.id,
        label: '记忆 y = ' + item.expr + ' [' + calcFmt(item.xmin) + ', ' + calcFmt(item.xmax) + ']',
        data: { expr: item.expr, xmin: item.xmin, xmax: item.xmax, canon: item.canon }
      });
    });

    function build(select, withNone) {
      select.innerHTML = '';
      if (withNone) {
        var none = document.createElement('option');
        none.value = 'none';
        none.textContent = '不比较（只看单条结论）';
        select.appendChild(none);
      }
      candidates.forEach(function (candidate) {
        var option = document.createElement('option');
        option.value = candidate.key;
        option.textContent = candidate.label;
        select.appendChild(option);
      });
    }

    build(aSel, false);
    build(bSel, true);
    var hasA = candidates.some(function (candidate) { return candidate.key === previousA; });
    aSel.value = hasA ? previousA : (candidates.length ? candidates[0].key : '');
    var hasB = previousB === 'none' || candidates.some(function (candidate) { return candidate.key === previousB; });
    if (!hasB) bSel.value = candidates.length > 1 ? candidates[1].key : 'none';
    else bSel.value = previousB;
  }

  function graphRelationSource(key) {
    if (key === 'current') {
      try { return graphReadInputs(); } catch (err) { return null; }
    }
    if (key && key.indexOf('m:') === 0) {
      var item = graphMemoryFind(key.slice(2));
      if (item) return { expr: item.expr, xmin: item.xmin, xmax: item.xmax, canon: item.canon };
    }
    return null;
  }

  function graphSample(expr, xmin, xmax, steps) {
    var samples = [];
    for (var i = 0; i <= steps; i++) {
      var x = xmin + (xmax - xmin) * i / steps;
      var y = NaN;
      try { y = graphEval(expr, x); } catch (err) { y = NaN; }
      samples.push({ x: x, y: y });
    }
    return samples;
  }

  function graphZeros(samples, span) {
    var zeros = [];
    function addZero(x) {
      for (var i = 0; i < zeros.length; i++) {
        if (Math.abs(zeros[i] - x) < span / 200) return;
      }
      zeros.push(x);
    }
    for (var i = 1; i < samples.length; i++) {
      var p1 = samples[i - 1];
      var p2 = samples[i];
      if (!isFinite(p1.y) || !isFinite(p2.y)) continue;
      if (Math.abs(p1.y) < 1e-9) addZero(p1.x);
      if (p1.y * p2.y < 0) addZero(p1.x - p1.y * (p2.x - p1.x) / (p2.y - p1.y));
    }
    zeros.sort(function (a, b) { return a - b; });
    return zeros;
  }

  function graphMonotonic(samples, span) {
    var groups = [];
    var current = null;
    for (var i = 1; i < samples.length; i++) {
      var p1 = samples[i - 1];
      var p2 = samples[i];
      if (!isFinite(p1.y) || !isFinite(p2.y)) { current = null; continue; }
      var slope = (p2.y - p1.y) / (p2.x - p1.x);
      var sign = slope > 1e-7 ? 1 : (slope < -1e-7 ? -1 : 0);
      if (!sign) { current = null; continue; }
      if (!current || current.sign !== sign) {
        current = { sign: sign, start: p1.x, end: p2.x };
        groups.push(current);
      } else {
        current.end = p2.x;
      }
    }
    groups = groups.filter(function (group) { return group.end - group.start >= span * 0.02; });
    groups.sort(function (a, b) { return (b.end - b.start) - (a.end - a.start); });
    return groups.slice(0, 2);
  }

  function graphExtrema(samples, span, expr) {
    var result = [];
    function addPoint(kind, x, y) {
      for (var i = 0; i < result.length; i++) {
        if (Math.abs(result[i].x - x) < span / 100) return;
      }
      result.push({ kind: kind, x: x, y: y });
    }
    function refine(xl, xr) {
      if (!expr) return NaN;
      var dl = graphDerivative(expr, xl);
      var dr = graphDerivative(expr, xr);
      if (!isFinite(dl) || !isFinite(dr) || dl * dr >= 0) return NaN;
      for (var k = 0; k < 48; k++) {
        var mid = (xl + xr) / 2;
        var dm = graphDerivative(expr, mid);
        if (!isFinite(dm)) return mid;
        if (dl * dm <= 0) { xr = mid; dr = dm; }
        else { xl = mid; dl = dm; }
      }
      return (xl + xr) / 2;
    }
    for (var i = 1; i < samples.length - 1; i++) {
      var a = samples[i - 1];
      var b = samples[i];
      var c = samples[i + 1];
      if (!isFinite(a.y) || !isFinite(b.y) || !isFinite(c.y)) continue;
      if (b.y > a.y && b.y > c.y) {
        var xMax = refine(a.x, c.x);
        if (isFinite(xMax)) addPoint('极大值', xMax, graphEvalSafe(expr, xMax));
        else addPoint('极大值', b.x, b.y);
      }
      if (b.y < a.y && b.y < c.y) {
        var xMin = refine(a.x, c.x);
        if (isFinite(xMin)) addPoint('极小值', xMin, graphEvalSafe(expr, xMin));
        else addPoint('极小值', b.x, b.y);
      }
    }
    return result.slice(0, 3);
  }

  function graphDescribe(data) {
    var samples = graphSample(data.expr, data.xmin, data.xmax, 240);
    var finite = samples.filter(function (point) { return isFinite(point.y); });
    if (finite.length < 8) throw new Error('该函数在范围内没有足够的实数值');
    var lines = [];
    var span = data.xmax - data.xmin;

    if (data.xmin < 0 && data.xmax > 0) {
      var limit = Math.min(-data.xmin, data.xmax);
      var evenErr = 0;
      var oddErr = 0;
      var maxAbs = 0;
      var pairs = 0;
      for (var i = 1; i <= 80; i++) {
        var x = limit * i / 80;
        var fx = NaN, fNeg = NaN;
        try { fx = graphEval(data.expr, x); fNeg = graphEval(data.expr, -x); } catch (err) { /* 跳过无定义点 */ }
        if (isFinite(fx) && isFinite(fNeg)) {
          pairs++;
          maxAbs = Math.max(maxAbs, Math.abs(fx), Math.abs(fNeg));
          evenErr = Math.max(evenErr, Math.abs(fNeg - fx));
          oddErr = Math.max(oddErr, Math.abs(fNeg + fx));
        }
      }
      var parityTol = 1e-4 * Math.max(1, maxAbs);
      if (pairs >= 12 && evenErr <= parityTol) lines.push('奇偶性：偶函数，f(−x)≈f(x)，图像关于 y 轴对称。');
      else if (pairs >= 12 && oddErr <= parityTol) lines.push('奇偶性：奇函数，f(−x)≈−f(x)，图像关于原点对称。');
      else lines.push('奇偶性：未显示明显奇偶对称。');
    } else {
      lines.push('奇偶性：区间不跨 0，未做判断。');
    }

    var mono = graphMonotonic(samples, span);
    if (mono.length) {
      lines.push('单调性（数值近似）：' + mono.map(function (group) {
        return '[' + calcFmt(group.start) + ', ' + calcFmt(group.end) + '] ' + (group.sign > 0 ? '递增' : '递减');
      }).join('；') + '。');
    } else {
      lines.push('单调性：采样区间内没有稳定的单调段。');
    }

    var zeros = graphZeros(samples, span);
    if (zeros.length) {
      lines.push('零点（近似）：x ≈ ' + zeros.slice(0, 4).map(function (zero) { return calcFmt(zero); }).join('、') + (zeros.length > 4 ? ' 等' : '') + '。');
    }

    var extrema = graphExtrema(samples, span);
    if (extrema.length) {
      lines.push('局部极值（近似）：' + extrema.map(function (point) {
        return point.kind + ' f(' + calcFmt(point.x) + ') ≈ ' + calcFmt(point.y);
      }).join('；') + '。');
    }

    var holes = samples.length - finite.length;
    if (holes) lines.push('定义域：采样点中有 ' + holes + ' 个无定义/不连续点，结论需结合定义域。');

    return {
      tag: '单条结论',
      title: 'y = ' + data.expr + ' 的图像性质',
      lines: lines,
      note: '基于 x ∈ [' + calcFmt(data.xmin) + ', ' + calcFmt(data.xmax) + '] 的 ' + finite.length + ' 个有效采样点；这是数值判断，不等同于符号证明。'
    };
  }

  function graphPairSamples(a, b) {
    var lo = Math.max(a.xmin, b.xmin);
    var hi = Math.min(a.xmax, b.xmax);
    if (!(hi > lo)) throw new Error('两条函数的 x 区间没有交集，无法比较');
    var pairs = [];
    for (var i = 0; i <= 80; i++) {
      var x = lo + (hi - lo) * i / 80;
      var f = NaN, g = NaN;
      try { f = graphEval(a.expr, x); g = graphEval(b.expr, x); } catch (err) { /* 跳过无定义点 */ }
      if (isFinite(f) && isFinite(g)) pairs.push({ x: x, f: f, g: g });
    }
    if (pairs.length < 10) throw new Error('公共区间内可比较的采样点太少');
    return { lo: lo, hi: hi, pairs: pairs };
  }

  function graphKnownRelation(a, b) {
    var x = a.canon;
    var y = b.canon;
    if ((x === 'sin(x)' && y === 'cos(x)') || (x === 'cos(x)' && y === 'sin(x)')) {
      return '相位关系：cos x = sin(x + π/2)，sin²x + cos²x = 1；两条曲线的振幅同为 1，相位相差 π/2。';
    }
    return '';
  }

  function graphCompare(a, b) {
    if (a.canon === b.canon) {
      return {
        tag: '关系结论',
        title: '同一个函数',
        lines: ['A 与 B 的主体表达式相同；差别只在 x 区间、采样点或显示位置，可直接复用同一套结论。'],
        note: '比较对象：y = ' + a.expr + '；x 区间分别为 [' + calcFmt(a.xmin) + ', ' + calcFmt(a.xmax) + '] 与 [' + calcFmt(b.xmin) + ', ' + calcFmt(b.xmax) + ']。'
      };
    }
    var known = graphKnownRelation(a, b);
    if (known) {
      return {
        tag: '关系结论',
        title: '三角函数关系',
        lines: [known],
        note: '这是由标准三角恒等式给出的结论；图像采样用于核对形状与相位。'
      };
    }

    var data = graphPairSamples(a, b);
    var maxAbs = 0;
    data.pairs.forEach(function (pair) { maxAbs = Math.max(maxAbs, Math.abs(pair.f), Math.abs(pair.g)); });
    var tol = 1e-5 * Math.max(1, maxAbs);
    var lines = [];
    var diffs = data.pairs.map(function (pair) { return pair.g - pair.f; });
    var dMin = Math.min.apply(null, diffs);
    var dMax = Math.max.apply(null, diffs);
    if (dMax - dMin <= tol) {
      var c = (dMin + dMax) / 2;
      if (Math.abs(c) < tol) {
        lines.push('g(x) ≈ f(x)：在公共区间内两条曲线数值上重合。');
      } else {
        lines.push('g(x) ≈ f(x) ' + (c > 0 ? '+' : '−') + ' ' + calcFmt(Math.abs(c)) + '：B 由 A 沿 y 轴' + (c > 0 ? '向上' : '向下') + '平移 ' + calcFmt(Math.abs(c)) + ' 个单位得到。');
      }
    }

    var ratios = [];
    data.pairs.forEach(function (pair) {
      if (Math.abs(pair.f) > tol * 10) ratios.push(pair.g / pair.f);
    });
    if (ratios.length >= 12) {
      var rMin = Math.min.apply(null, ratios);
      var rMax = Math.max.apply(null, ratios);
      if (rMax - rMin <= 1e-5 * Math.max(1, Math.abs((rMin + rMax) / 2))) {
        var k = (rMin + rMax) / 2;
        if (Math.abs(k - 1) > 1e-4) {
          lines.push('g(x) ≈ ' + calcFmt(k) + '·f(x)：B 由 A 沿 y 轴伸缩 ' + calcFmt(Math.abs(k)) + ' 倍' + (k < 0 ? '并关于 x 轴翻转' : '') + '。');
        }
      }
    }

    var negMax = 0;
    data.pairs.forEach(function (pair) { negMax = Math.max(negMax, Math.abs(pair.g + pair.f)); });
    if (negMax <= tol) lines.push('g(x) ≈ −f(x)：B 与 A 关于 x 轴对称。');

    var reflectLo = Math.max(b.xmin, -a.xmax);
    var reflectHi = Math.min(b.xmax, -a.xmin);
    if (reflectHi > reflectLo) {
      var axisMax = 0;
      var originMax = 0;
      var reflectCount = 0;
      for (var i = 0; i <= 40; i++) {
        var x = reflectLo + (reflectHi - reflectLo) * i / 40;
        var g = NaN, fNeg = NaN;
        try { g = graphEval(b.expr, x); fNeg = graphEval(a.expr, -x); } catch (err) { /* 跳过 */ }
        if (isFinite(g) && isFinite(fNeg)) {
          reflectCount++;
          axisMax = Math.max(axisMax, Math.abs(g - fNeg));
          originMax = Math.max(originMax, Math.abs(g + fNeg));
        }
      }
      if (reflectCount >= 8 && axisMax <= tol) lines.push('g(x) ≈ f(−x)：B 与 A 关于 y 轴对称。');
      if (reflectCount >= 8 && originMax <= tol) lines.push('g(x) ≈ −f(−x)：B 与 A 关于原点对称。');
    }

    var span = Math.min(a.xmax - a.xmin, b.xmax - b.xmin);
    if (span > 0 && Math.abs(a.xmax - a.xmin - (b.xmax - b.xmin)) < span * 0.2) {
      var best = null;
      for (var step = -12; step <= 12; step++) {
        var shift = span * step / 24;
        var xlo = Math.max(b.xmin, a.xmin + shift);
        var xhi = Math.min(b.xmax, a.xmax + shift);
        if (xhi - xlo < span * 0.1) continue;
        var maxErr = 0;
        var count = 0;
        for (var j = 0; j <= 32; j++) {
          var sx = xlo + (xhi - xlo) * j / 32;
          var gv = NaN, fv = NaN;
          try { gv = graphEval(b.expr, sx); fv = graphEval(a.expr, sx - shift); } catch (err) { /* 跳过 */ }
          if (isFinite(gv) && isFinite(fv)) {
            count++;
            maxErr = Math.max(maxErr, Math.abs(gv - fv));
          }
        }
        if (count >= 12 && maxErr <= tol) {
          if (!best || maxErr < best.err || (maxErr === best.err && Math.abs(shift) < Math.abs(best.shift))) {
            best = { shift: shift, err: maxErr };
          }
        }
      }
      if (best && Math.abs(best.shift) > span * 0.002) {
        var magnitude = Math.abs(best.shift);
        lines.push('g(x) ≈ f(x−' + calcFmt(best.shift) + ')：B 可看作 A 向' + (best.shift > 0 ? '右' : '左') + '平移 ' + calcFmt(magnitude) + ' 个单位。');
      }
    }

    if (!lines.length) lines.push('未发现简单的平移、伸缩或轴对称关系；在公共区间内两条曲线更像独立函数。');
    return {
      tag: '关系结论',
      title: '两条函数的关系',
      lines: lines,
      note: '基于公共区间 x ∈ [' + calcFmt(data.lo) + ', ' + calcFmt(data.hi) + '] 的 ' + data.pairs.length + ' 个采样点；数值关系不等同于符号证明。周期函数或局部近似可能给出多个候选关系。'
    };
  }

  function graphShowInsight(result) {
    var box = $('#graphInsight');
    if (!box) return;
    box.hidden = false;
    box.innerHTML = '<div class="graph-insight-head"><span class="pill">' + resEsc(result.tag) + '</span><strong>' + resEsc(result.title) + '</strong></div>' +
      '<ul>' + result.lines.map(function (line) { return '<li>' + resEsc(line) + '</li>'; }).join('') + '</ul>' +
      '<p>' + resEsc(result.note) + '</p>';
  }

  function graphRunRelation() {
    var a = graphRelationSource($('#graphRelA').value);
    var b = $('#graphRelB').value === 'none' ? null : graphRelationSource($('#graphRelB').value);
    if (!a) { graphShowInsight({ tag: '提示', title: '还没有可分析的函数', lines: ['先在图像模型中绘制，再点「记住当前函数」或直接选择当前图。'], note: '当前图需要有效的表达式和 x 区间。' }); return; }
    try {
      graphShowInsight(b ? graphCompare(a, b) : graphDescribe(a));
    } catch (err) {
      graphShowInsight({ tag: '提示', title: '暂时无法推导', lines: [err.message || '无法分析'], note: '请检查表达式、x 区间，或换一条记忆再试。' });
    }
  }

  function graphCss(name, fallback) {
    var value = getComputedStyle(document.body).getPropertyValue(name).trim();
    return value || fallback;
  }

  /* 画布文字跟随全站排版：以 16px 为基准缩放，字体栈取正文当前字体。 */
  function canvasType(size, weight) {
    var root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var scale = Math.max(0.9, Math.min(1.375, root / 16));
    var px = Math.round(size * scale * 10) / 10;
    var family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif';
    return (weight ? weight + ' ' : '') + px + 'px ' + family;
  }

  function graphCanvasFrame() {
    var canvas = $('#graphCanvas');
    if (!canvas) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var cssW = Math.max(280, canvas.clientWidth || 900);
    var cssH;
    if (GRAPH_MODEL_VIEW === 'math') {
      cssH = cssW < 640
        ? Math.max(340, Math.min(470, Math.round(cssW * 0.96)))
        : Math.max(400, Math.min(620, Math.round(cssW * 0.56)));
    } else {
      cssH = Math.max(300, Math.min(480, Math.round(cssW * 0.52)));
    }
    var dpr = Math.min(2.5, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var overlay = $('#graphOverlay');
    if (overlay) {
      overlay.width = Math.round(cssW * dpr);
      overlay.height = Math.round(cssH * dpr);
    }
    return { canvas: canvas, ctx: ctx, cssW: cssW, cssH: cssH };
  }

  function graphOverlayFrame() {
    var canvas = $('#graphOverlay');
    var base = $('#graphCanvas');
    if (!canvas || !base) return null;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var cssW = base.clientWidth || 0;
    var cssH = base.clientHeight || parseFloat(base.style.height) || 300;
    var dpr = window.devicePixelRatio || 1;
    var wantW = Math.round(cssW * dpr), wantH = Math.round(cssH * dpr);
    if (canvas.width !== wantW || canvas.height !== wantH) {
      canvas.width = wantW;
      canvas.height = wantH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { canvas: canvas, ctx: ctx, cssW: cssW, cssH: cssH };
  }

  function graphClearOverlay() {
    var overlay = $('#graphOverlay');
    if (overlay) {
      var ctx = overlay.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, overlay.width, overlay.height);
    }
    var readout = $('#graphReadout');
    if (readout) readout.hidden = true;
  }

  function graphSetMathChrome(visible) {
    var hint = $('#graphGestureHint');
    if (hint) hint.hidden = !visible;
    if (!visible && !GRAPH_DRAG) graphClearOverlay();
    var readout = $('#graphReadout');
    if (readout && !visible && !GRAPH_DRAG) readout.hidden = true;
  }

  function graphInputNumber(value) {
    if (!isFinite(value)) return '';
    var rounded = Math.round(value * 1000000) / 1000000;
    return String(rounded);
  }

  function graphSyncDomainInputs() {
    if (!GRAPH_MATH_VIEW) return;
    var xmin = $('#graphXmin'), xmax = $('#graphXmax');
    var ymin = $('#graphYmin'), ymax = $('#graphYmax');
    if (xmin) xmin.value = graphInputNumber(GRAPH_MATH_VIEW.xmin);
    if (xmax) xmax.value = graphInputNumber(GRAPH_MATH_VIEW.xmax);
    if (ymin) ymin.value = graphInputNumber(GRAPH_MATH_VIEW.ymin);
    if (ymax) ymax.value = graphInputNumber(GRAPH_MATH_VIEW.ymax);
  }

  function graphNiceStep(range, target) {
    var raw = Math.abs(range) / Math.max(1, target);
    if (!isFinite(raw) || raw <= 0) return 1;
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return step * mag;
  }

  function graphTickNumber(value, step) {
    if (Math.abs(value) < Math.abs(step) * 1e-7) return '0';
    var decimals = Math.max(0, Math.min(4, Math.ceil(-Math.log(Math.abs(step)) / Math.LN10)));
    var text = Number(value.toFixed(decimals)).toString();
    if (text.indexOf('e') > -1) return value.toPrecision(4);
    return text;
  }

  function graphPiTick(value, step) {
    var ratio = value / Math.PI;
    var half = Math.round(ratio * 2) / 2;
    if (Math.abs(ratio - half) > 1e-6) return graphTickNumber(value, step);
    if (Math.abs(half) < 1e-9) return '0';
    var sign = half < 0 ? '−' : '';
    var abs = Math.abs(half);
    if (Math.abs(abs - Math.round(abs)) < 1e-9) {
      var whole = Math.round(abs);
      return sign + (whole === 1 ? 'π' : whole + 'π');
    }
    var halves = Math.round(abs * 2);
    return sign + (halves === 1 ? 'π/2' : halves + 'π/2');
  }

  function graphRequestDraw() {
    if (GRAPH_DRAW_RAF) return;
    var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 16); };
    GRAPH_DRAW_RAF = raf(function () {
      GRAPH_DRAW_RAF = 0;
      drawGraph();
    });
  }

  function graphResetMathView(skipClear) {
    GRAPH_MATH_VIEW = null;
    GRAPH_VIEW_HOLD = false;
    GRAPH_TRACE = null;
    GRAPH_PAN = null;
    GRAPH_PINCH = null;
    GRAPH_DRAG = null;
    GRAPH_POINTERS = {};
    if (!skipClear) graphClearOverlay();
  }

  function graphPhysicsMeta() {
    return PHYSICS_GRAPH_META[PHYSICS_GRAPH_TYPE] || PHYSICS_GRAPH_META.xt;
  }

  function graphPhysicsCustomConfig() {
    var config = PHYSICS_CUSTOM || {};
    var xVar = ['t', 'x', 'v'].indexOf(config.xVar) >= 0 ? config.xVar : 't';
    var yExpr = String(config.yExpr || 'x/t').trim() || 'x/t';
    return { xVar: xVar, yExpr: yExpr };
  }

  function graphPhysicsCustomXAxis(xVar) {
    if (xVar === 'x') return 'x / m';
    if (xVar === 'v') return 'v / (m·s⁻¹)';
    return 't / s';
  }

  function graphPhysicsFillCustomInputs() {
    var config = graphPhysicsCustomConfig();
    var select = $('#graphCustomXSelect');
    var input = $('#graphCustomYExpr');
    if (select) select.value = config.xVar;
    if (input) input.value = config.yExpr;
  }

  function graphPhysicsRenderCustomPresets() {
    var wrap = $('#graphCustomPresets');
    if (!wrap) return;
    var config = graphPhysicsCustomConfig();
    var normalized = config.yExpr.replace(/\s+/g, '').toLowerCase();
    wrap.innerHTML = '';
    PHYSICS_CUSTOM_PRESETS.forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = preset.label;
      var same = config.xVar === preset.xVar && normalized === preset.yExpr.replace(/\s+/g, '').toLowerCase();
      if (same) btn.classList.add('active');
      btn.setAttribute('aria-pressed', same ? 'true' : 'false');
      btn.addEventListener('click', function () {
        PHYSICS_CUSTOM = { xVar: preset.xVar, yExpr: preset.yExpr };
        store.set(PHYSICS_CUSTOM_KEY, PHYSICS_CUSTOM);
        graphPhysicsFillCustomInputs();
        graphPhysicsRenderCustomPresets();
        drawGraph();
      });
      wrap.appendChild(btn);
    });
  }

  function graphPhysicsSaveInputs() {
    var meta = graphPhysicsMeta();
    var a = $('#graphPhysA'), b = $('#graphPhysB'), c = $('#graphPhysC');
    if (!a || !b || !c) return;
    PHYSICS_GRAPH_STATE[PHYSICS_GRAPH_TYPE] = [Number(a.value), Number(b.value), Number(c.value)].slice(0, meta.fields.length);
  }

  function graphPhysicsFillInputs() {
    var meta = graphPhysicsMeta();
    var state = PHYSICS_GRAPH_STATE[PHYSICS_GRAPH_TYPE] || [];
    ['A', 'B', 'C'].forEach(function (letter, index) {
      var field = $('#graphPhysField' + letter);
      var label = $('#graphPhysLabel' + letter);
      var input = $('#graphPhys' + letter);
      var item = meta.fields[index];
      if (!field || !label || !input) return;
      field.hidden = !item;
      if (item) {
        label.textContent = item.label;
        input.value = (state[index] === undefined ? item.value : state[index]);
        input.disabled = false;
      } else {
        input.disabled = true;
      }
    });
    var note = $('#graphPhysicsNote');
    if (note) note.textContent = meta.note;
    var dragTip = $('#graphPhysicsDragTip');
    if (dragTip) {
      dragTip.textContent = PHYSICS_GRAPH_TYPE === 'custom'
        ? '自由轴图像由表达式生成，没有可拖动的红点；修改横轴、表达式或 v₀ / a / t 上限后会自动重绘。'
        : PHYSICS_DRAG_TIP;
    }
    var customWrap = $('#graphPhysicsCustom');
    if (customWrap) customWrap.hidden = PHYSICS_GRAPH_TYPE !== 'custom';
    var standardPresets = $('#graphPhysicsPresets');
    if (standardPresets) standardPresets.hidden = PHYSICS_GRAPH_TYPE === 'custom';
    graphPhysicsFillCustomInputs();
  }

  function graphPhysicsRenderPresets() {
    var wrap = $('#graphPhysicsPresets');
    if (!wrap) return;
    if (PHYSICS_GRAPH_TYPE === 'custom') {
      wrap.innerHTML = '';
      wrap.hidden = true;
      return;
    }
    wrap.hidden = false;
    var meta = graphPhysicsMeta();
    var state = PHYSICS_GRAPH_STATE[PHYSICS_GRAPH_TYPE] || [];
    wrap.innerHTML = '';
    wrap.setAttribute('aria-label', meta.label + '预设');
    (meta.presets || []).forEach(function (preset) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.textContent = preset.label;
      var same = preset.values.every(function (value, index) {
        return Number(state[index]) === Number(value);
      });
      if (same) btn.classList.add('active');
      btn.addEventListener('click', function () {
        PHYSICS_GRAPH_STATE[PHYSICS_GRAPH_TYPE] = preset.values.slice();
        graphPhysicsFillInputs();
        graphPhysicsRenderPresets();
        drawGraph();
      });
      wrap.appendChild(btn);
    });
  }

  function graphPhysicsApplyType(type, redraw) {
    if (!PHYSICS_GRAPH_META[type]) type = 'xt';
    if (PHYSICS_GRAPH_READY && $('#graphPhysA')) graphPhysicsSaveInputs();
    PHYSICS_GRAPH_TYPE = type;
    store.set(PHYSICS_GRAPH_KEY, type);
    $$('#graphPhysicsTypes .chip[data-physics-type]').forEach(function (chip) {
      var active = chip.dataset.physicsType === type;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    graphPhysicsFillInputs();
    graphPhysicsRenderPresets();
    graphPhysicsRenderCustomPresets();
    PHYSICS_GRAPH_READY = true;
    if (GRAPH_MODEL_VIEW === 'physics') {
      var meta = graphPhysicsMeta();
      var badge = $('#graphViewBadge');
      if (badge) badge.textContent = meta.badge;
      var canvas = $('#graphCanvas');
      if (canvas) canvas.setAttribute('aria-label', meta.badge + '画布');
    }
    GRAPH_VIEW = null;
    GRAPH_POINTS = [];
    GRAPH_DRAG = null;
    if (redraw) drawGraph();
  }

  function graphViewApply(mode, redraw) {
    if (GRAPH_VIEW_MODES.indexOf(mode) < 0) mode = 'math';
    GRAPH_MODEL_VIEW = mode;
    store.set(GRAPH_VIEW_KEY, mode);
    $$('#graphViewTabs .chip[data-graph-view]').forEach(function (chip) {
      var active = chip.dataset.graphView === mode;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    var panes = {
      math: $('#graphPaneMath'),
      physics: $('#graphPanePhysics'),
      biology: $('#graphPaneBiology'),
      chemistry: $('#graphPaneChemistry')
    };
    Object.keys(panes).forEach(function (key) {
      if (panes[key]) panes[key].hidden = key !== mode;
    });
    var chemReference = $('#graphChemReference');
    if (chemReference) chemReference.hidden = mode !== 'chemistry';
    var extras = $('#graphMathExtras');
    if (extras) extras.hidden = mode !== 'math';
    var inspector = $('#graphInspector');
    if (inspector) inspector.hidden = mode !== 'math';
    var legend = $('#graphCurveLegend');
    if (legend) legend.hidden = mode !== 'math' || graphReadCurves().length <= 1;
    if (mode === 'physics') {
      graphPhysicsApplyType(PHYSICS_GRAPH_TYPE, false);
    } else {
      var badge = $('#graphViewBadge');
      if (badge) badge.textContent = GRAPH_VIEW_LABELS[mode];
      var canvas = $('#graphCanvas');
      if (canvas) canvas.setAttribute('aria-label', GRAPH_VIEW_LABELS[mode] + '画布');
    }
    GRAPH_VIEW = null;
    GRAPH_POINTS = [];
    GRAPH_DRAG = null;
    GRAPH_PAN = null;
    GRAPH_PINCH = null;
    GRAPH_POINTERS = {};
    GRAPH_TRACE = null;
    graphSetMathChrome(mode === 'math');
    if (redraw) drawGraph();
  }

  function drawGraph() {
    graphSetMathChrome(GRAPH_MODEL_VIEW === 'math');
    if (GRAPH_MODEL_VIEW === 'physics') { drawPhysicsGraph(); return; }
    if (GRAPH_MODEL_VIEW === 'biology') { drawBiologyGraph(); return; }
    if (GRAPH_MODEL_VIEW === 'chemistry') { drawChemistryGraph(); return; }
    drawMathGraph();
  }

  function graphPiStep(range, target) {
    var raw = Math.abs(range) / Math.max(1, target) / Math.PI;
    var steps = [0.125, 0.25, 0.5, 1, 2, 4, 8, 16];
    for (var i = 0; i < steps.length; i++) {
      if (steps[i] >= raw * 0.92) return steps[i] * Math.PI;
    }
    return 16 * Math.PI;
  }

  function drawMathGraph() {
    var frame = graphCanvasFrame();
    if (!frame) return;
    var canvas = frame.canvas;
    var ctx = frame.ctx;
    var cssW = frame.cssW;
    var cssH = frame.cssH;

    var curves = graphReadCurves();
    var active = graphActiveCurve();
    var activeIndex = graphActiveIndex();
    var expr = active ? active.expr : graphPrimaryExpr();
    if (!curves.length) {
      ctx.clearRect(0, 0, cssW, cssH);
      ctx.fillStyle = graphCss('--card', '#fff');
      ctx.fillRect(0, 0, cssW, cssH);
      GRAPH_MODEL = null;
      GRAPH_POINTS = [];
      GRAPH_VIEW = null;
      $('#graphInfo').textContent = '至少输入一条函数表达式。';
      graphClearOverlay();
      return;
    }

    var inputXmin = Number($('#graphXmin').value);
    var inputXmax = Number($('#graphXmax').value);
    if (!isFinite(inputXmin) || !isFinite(inputXmax) || inputXmin >= inputXmax) {
      $('#graphInfo').textContent = 'x 范围无效：请保证最小值 < 最大值。';
      graphClearOverlay();
      return;
    }

    var options = graphViewOptions();
    var stored = GRAPH_MATH_VIEW;
    var useStored = stored && isFinite(stored.xmin) && isFinite(stored.xmax) &&
      isFinite(stored.ymin) && isFinite(stored.ymax) && stored.xmin < stored.xmax && stored.ymin < stored.ymax &&
      (GRAPH_VIEW_HOLD || stored.expr === expr);

    var xmin = useStored ? stored.xmin : inputXmin;
    var xmax = useStored ? stored.xmax : inputXmax;
    if (!isFinite(xmin) || !isFinite(xmax) || xmin >= xmax) {
      $('#graphInfo').textContent = '视图范围无效，已恢复默认视图。';
      graphResetMathView(true);
      drawMathGraph();
      return;
    }

    var left = cssW < 560 ? 48 : 58;
    var right = cssW < 560 ? 14 : 24;
    var top = 20;
    var bottom = cssW < 560 ? 38 : 42;
    var plotW = Math.max(10, cssW - left - right);
    var plotH = Math.max(10, cssH - top - bottom);

    var steps = Math.max(460, Math.min(1150, Math.round(plotW * 1.05)));
    var samplesByCurve = [];
    var allFinite = [];
    curves.forEach(function (curve) {
      var samples = [];
      for (var i = 0; i <= steps; i++) {
        var x = xmin + (xmax - xmin) * i / steps;
        var y = graphEvalSafe(curve.expr, x);
        if (isFinite(y) && Math.abs(y) < 1e12) {
          samples.push({ x: x, y: y });
          allFinite.push(y);
        } else {
          samples.push({ x: x, y: NaN });
        }
      }
      samplesByCurve.push(samples);
    });

    var ymin, ymax;
    if (useStored) {
      ymin = stored.ymin;
      ymax = stored.ymax;
    } else if (!options.autoY && isFinite(options.ymin) && isFinite(options.ymax) && options.ymin < options.ymax) {
      ymin = options.ymin;
      ymax = options.ymax;
    } else {
      if (!allFinite.length) {
        $('#graphInfo').textContent = '当前函数在范围内没有可绘制的实数值。';
        graphClearOverlay();
        return;
      }
      allFinite.sort(function (a, b) { return a - b; });
      var lo = allFinite[Math.floor(allFinite.length * 0.02)];
      var hi = allFinite[Math.floor(allFinite.length * 0.98)];
      if (!isFinite(lo) || !isFinite(hi)) { lo = -1; hi = 1; }
      if (lo === hi) { lo -= 1; hi += 1; }
      var span = hi - lo;
      if (lo > 0 && lo < span * 0.35) lo = 0;
      if (hi < 0 && -hi < span * 0.35) hi = 0;
      var pad = Math.max(0.05, (hi - lo) * 0.12);
      ymin = lo - pad;
      ymax = hi + pad;
    }
    if (!isFinite(ymin) || !isFinite(ymax) || ymin >= ymax) {
      ymin = -10; ymax = 10;
    }

    if (options.equal) {
      var sx = xmax - xmin;
      var sy = ymax - ymin;
      var ratio = plotW / plotH;
      var cx = (xmin + xmax) / 2;
      var cy = (ymin + ymax) / 2;
      if (sx / sy < ratio) sx = sy * ratio;
      else sy = sx / ratio;
      xmin = cx - sx / 2;
      xmax = cx + sx / 2;
      ymin = cy - sy / 2;
      ymax = cy + sy / 2;
    }

    function px(x) { return left + (x - xmin) / (xmax - xmin) * plotW; }
    function py(y) { return top + (ymax - y) / (ymax - ymin) * plotH; }

    var bg = graphCss('--card', '#fff');
    var bgSoft = graphCss('--bg-soft', '#f2f5f4');
    var border = graphCss('--border', '#e5e7eb');
    var axisColor = graphCss('--text-soft', '#64748b');
    var textColor = graphCss('--text', '#17201f');
    var signal = graphCss('--signal', '#c6533f');
    var primary = graphCss('--primary', '#4f7cff');
    var usePi = curves.some(function (curve) { return /(sin|cos|tan)\s*\(/.test(curve.expr) && !/(sinh|cosh|tanh)/.test(curve.expr); });

    var xStep = usePi
      ? graphPiStep(xmax - xmin, Math.max(4, Math.round(plotW / 74)))
      : graphNiceStep(xmax - xmin, Math.max(4, Math.round(plotW / 68)));
    var yStep = graphNiceStep(ymax - ymin, Math.max(4, Math.round(plotH / 46)));
    if (options.equal) {
      var common = graphNiceStep(Math.max(xmax - xmin, ymax - ymin), Math.max(4, Math.round(Math.max(plotW, plotH) / 68)));
      xStep = common;
      yStep = common;
    }
    var xMinor = xStep / 5;
    var yMinor = yStep / 5;

    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = bgSoft;
    ctx.fillRect(left, top, plotW, plotH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.strokeRect(left + 0.5, top + 0.5, plotW - 1, plotH - 1);

    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, plotW, plotH);
    ctx.clip();

    if (options.grid) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.2;
      for (var mx2 = Math.ceil(xmin / xMinor) * xMinor; mx2 <= xmax + xMinor * 0.5; mx2 += xMinor) {
        ctx.beginPath(); ctx.moveTo(px(mx2), top); ctx.lineTo(px(mx2), top + plotH); ctx.stroke();
      }
      for (var my2 = Math.ceil(ymin / yMinor) * yMinor; my2 <= ymax + yMinor * 0.5; my2 += yMinor) {
        ctx.beginPath(); ctx.moveTo(left, py(my2)); ctx.lineTo(left + plotW, py(my2)); ctx.stroke();
      }
      ctx.globalAlpha = 0.46;
      for (var gx2 = Math.ceil(xmin / xStep) * xStep; gx2 <= xmax + xStep * 0.5; gx2 += xStep) {
        if (Math.abs(gx2) < xStep * 1e-7) continue;
        ctx.beginPath(); ctx.moveTo(px(gx2), top); ctx.lineTo(px(gx2), top + plotH); ctx.stroke();
      }
      for (var gy2 = Math.ceil(ymin / yStep) * yStep; gy2 <= ymax + yStep * 0.5; gy2 += yStep) {
        if (Math.abs(gy2) < yStep * 1e-7) continue;
        ctx.beginPath(); ctx.moveTo(left, py(gy2)); ctx.lineTo(left + plotW, py(gy2)); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (xmin <= 0 && xmax >= 0) {
      ctx.strokeStyle = axisColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(px(0), top); ctx.lineTo(px(0), top + plotH); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px(0) - 4, top + 7);
      ctx.lineTo(px(0), top + 1);
      ctx.lineTo(px(0) + 4, top + 7);
      ctx.fillStyle = axisColor;
      ctx.fill();
    }
    if (ymin <= 0 && ymax >= 0) {
      ctx.strokeStyle = axisColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(left, py(0)); ctx.lineTo(left + plotW, py(0)); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(left + plotW - 7, py(0) - 4);
      ctx.lineTo(left + plotW - 1, py(0));
      ctx.lineTo(left + plotW - 7, py(0) + 4);
      ctx.fillStyle = axisColor;
      ctx.fill();
    }

    var activePreset = GRAPH_ACTIVE_PRESET ? GRAPH_PRESETS[GRAPH_ACTIVE_PRESET] : null;
    if (activePreset && activePreset.guides && !GRAPH_DRAG) {
      ctx.save();
      ctx.strokeStyle = signal;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.fillStyle = graphCss('--text-soft', '#64748b');
      ctx.font = canvasType(10);
      (activePreset.guides.x || []).forEach(function (gx) {
        if (!gx || gx <= xmin || gx >= xmax) return;
        var sx = px(gx);
        ctx.globalAlpha = 0.42;
        ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx, top + plotH); ctx.stroke();
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillText('x = ' + graphFriendlyNumber(gx), sx + 5, top + 13);
        ctx.restore();
      });
      (activePreset.guides.y || []).forEach(function (gy) {
        if (!gy || gy <= ymin || gy >= ymax) return;
        var sy = py(gy);
        ctx.globalAlpha = 0.42;
        ctx.beginPath(); ctx.moveTo(left, sy); ctx.lineTo(left + plotW, sy); ctx.stroke();
        var label = 'y = ' + graphFriendlyNumber(gy);
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.textAlign = 'right';
        ctx.fillText(label, left + plotW - 6, sy - 5);
        ctx.restore();
      });
      var oblique = activePreset.guides.oblique;
      if (oblique && isFinite(oblique.m)) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(left, top, plotW, plotH);
        ctx.clip();
        ctx.globalAlpha = 0.36;
        ctx.beginPath();
        ctx.moveTo(px(xmin), py(oblique.m * xmin + (oblique.b || 0)));
        ctx.lineTo(px(xmax), py(oblique.m * xmax + (oblique.b || 0)));
        ctx.stroke();
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = 0.86;
        ctx.fillStyle = graphCss('--text-soft', '#64748b');
        ctx.textAlign = 'right';
        var obText = 'y = ' + (oblique.m === 1 ? '' : graphFriendlyNumber(oblique.m)) + 'x' +
          (oblique.b ? ' + ' + graphFriendlyNumber(oblique.b) : '');
        ctx.fillText(obText, left + plotW - 6, top + 14);
        ctx.restore();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    curves.forEach(function (curve, index) {
      var samples = samplesByCurve[index];
      var isActive = curve.index === activeIndex;
      ctx.strokeStyle = curve.color;
      ctx.lineWidth = isActive ? 2.4 : 1.65;
      ctx.globalAlpha = isActive ? 1 : 0.82;
      ctx.beginPath();
      var drawing = false;
      var lastX = NaN;
      var lastY = NaN;
      samples.forEach(function (point) {
        if (!isFinite(point.y)) { drawing = false; return; }
        var sx = px(point.x);
        var sy = py(point.y);
        var far = sy < top - plotH * 2.5 || sy > top + plotH * 2.5;
        if (far) { drawing = false; return; }
        if (drawing) {
          var dx = sx - lastX;
          var dy = Math.abs(sy - lastY);
          if (dy > plotH * 0.52 || (dx > plotW / 3 && Math.abs(point.y) > Math.abs(ymax - ymin))) {
            drawing = false;
          }
        }
        if (!drawing) { ctx.moveTo(sx, sy); drawing = true; }
        else ctx.lineTo(sx, sy);
        lastX = sx;
        lastY = sy;
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    GRAPH_VIEW = {
      xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax,
      left: left, top: top, plotW: plotW, plotH: plotH,
      px: px, py: py,
      xStep: xStep, yStep: yStep,
      equal: options.equal
    };

    GRAPH_MODEL = (GRAPH_DRAG && GRAPH_MODEL) ? GRAPH_MODEL : graphDetectModel(expr, xmin, xmax);
    GRAPH_POINTS = graphBuildPoints(GRAPH_MODEL, xmin, xmax, ymin, ymax);
    var pointFill = signal;
    var pointLine = bg;
    GRAPH_POINTS.forEach(function (point) {
      if (!isFinite(point.x) || !isFinite(point.y)) return;
      var sx = px(point.x), sy = py(point.y);
      if (sx < left - 8 || sx > left + plotW + 8 || sy < top - 8 || sy > top + plotH + 8) return;
      ctx.beginPath();
      ctx.arc(sx, sy, point.kind === 'vertex' || point.kind === 'extrema' ? 5.5 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pointFill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = pointLine;
      ctx.stroke();
      ctx.fillStyle = axisColor;
      ctx.font = canvasType(11);
      var labelY = sy - 9;
      if (labelY < top + 10) labelY = sy + 16;
      ctx.fillText(point.label, sx + 7, labelY);
    });

    if (activePreset && activePreset.features && !GRAPH_DRAG) {
      activePreset.features.forEach(function (point) {
        if (!point || point.kind === 'asym') return;
        if (!isFinite(point.x) || !isFinite(point.y)) return;
        var fx = px(point.x), fy = py(point.y);
        if (fx < left - 8 || fx > left + plotW + 8 || fy < top - 8 || fy > top + plotH + 8) return;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fillStyle = signal;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = bg;
        ctx.stroke();
        ctx.fillStyle = axisColor;
        ctx.font = canvasType(10.5, 600);
        var label = point.label || '';
        var lx = fx + 9;
        var labelWidth = ctx.measureText(label).width;
        if (lx + labelWidth > left + plotW - 4) lx = fx - 9 - labelWidth;
        var ly = fy - 9;
        if (ly < top + 13) ly = fy + 18;
        ctx.fillText(label, lx, ly);
      });
    }

    graphDrawAnalysis(ctx, expr, px, py, xmin, xmax, ymin, ymax, left, top, plotW, plotH);
    ctx.restore();

    ctx.fillStyle = axisColor;
    ctx.font = canvasType(11);
    ctx.textAlign = 'center';
    for (var xi = Math.ceil(xmin / xStep) * xStep; xi <= xmax + xStep * 0.5; xi += xStep) {
      var labelX = usePi ? graphPiTick(xi, xStep) : graphTickNumber(xi, xStep);
      var lx = px(xi);
      if (lx > left + 8 && lx < left + plotW - 8) {
        ctx.fillText(labelX, lx, cssH - 16);
        ctx.strokeStyle = border;
        ctx.beginPath(); ctx.moveTo(lx, top + plotH); ctx.lineTo(lx, top + plotH + 4); ctx.stroke();
      }
    }
    ctx.textAlign = 'right';
    for (var yi = Math.ceil(ymin / yStep) * yStep; yi <= ymax + yStep * 0.5; yi += yStep) {
      var labelY = graphTickNumber(yi, yStep);
      var ly = py(yi);
      if (ly > top + 9 && ly < top + plotH - 6) {
        ctx.fillText(labelY, left - 7, ly + 3);
        ctx.strokeStyle = border;
        ctx.beginPath(); ctx.moveTo(left - 4, ly); ctx.lineTo(left, ly); ctx.stroke();
      }
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = axisColor;
    ctx.font = canvasType(11, 600);
    ctx.fillText('x', left + plotW + 5, (ymin <= 0 && ymax >= 0 ? py(0) : top + plotH) + 4);
    ctx.save();
    ctx.translate(left + 4, top + 8);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y', 0, 0);
    ctx.restore();

    GRAPH_MATH_VIEW = {
      expr: expr,
      xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax,
      curves: curves.map(function (curve) { return curve.expr; }).join('|')
    };
    GRAPH_VIEW_HOLD = false;
    graphSyncDomainInputs();
    graphRenderParams(GRAPH_MODEL, GRAPH_FORCE);
    $('#graphInfo').textContent = 'PLOT · ' + curves.length + ' 条曲线 · x ∈ [' + calcFmt(xmin) + ', ' + calcFmt(xmax) +
      '] · y ∈ [' + calcFmt(ymin) + ', ' + calcFmt(ymax) + '] · ' + (options.equal ? '等比例' : '自适应比例') +
      ' · 拖动平移，滚轮 / 双指缩放';
    graphUpdateCurveLegend();
    if (!GRAPH_PAN && !GRAPH_PINCH && !GRAPH_DRAG) graphUpdateInspector(curves, active, xmin, xmax);
    graphDrawOverlay();
  }

  function graphMetricHtml(label, value, tone, math) {
    var body = math ? prettyMath(String(value)) : resEsc(String(value));
    var wide = (label === '预设结论' || label === '求法' || label === '分析对象') ? ' graph-metric-wide' : '';
    return '<div class="graph-metric' + wide + '" data-tone="' + (tone || '') + '"><span>' + resEsc(label) + '</span><b>' + body + '</b></div>';
  }

  function graphNumberPair(prefix, values, maxCount) {
    if (!values.length) return '未检出';
    var shown = values.slice(0, maxCount || 4).map(function (value) { return calcFmt(value); }).join('、');
    return prefix + shown + (values.length > (maxCount || 4) ? ' …' : '');
  }

  function graphIntersectionInfo(curves, xmin, xmax) {
    if (curves.length < 2) return { count: 0, text: '—' };
    var span = xmax - xmin;
    var total = 0;
    var points = [];
    for (var i = 0; i < curves.length; i++) {
      for (var j = i + 1; j < curves.length; j++) {
        var diffExpr = '(' + curves[i].expr + ') - (' + curves[j].expr + ')';
        var samples = graphSample(diffExpr, xmin, xmax, 260);
        var zeros = graphZeros(samples, span);
        total += zeros.length;
        zeros.slice(0, 2).forEach(function (x) {
          if (points.length < 4) points.push(x);
        });
      }
    }
    if (!total) return { count: 0, text: '未检出' };
    return {
      count: total,
      text: total + ' 处' + (points.length ? ' · x≈' + points.map(function (x) { return calcFmt(x); }).join('、') : '')
    };
  }

  function graphStudyFor(key) {
    var preset = GRAPH_PRESETS[key];
    if (!preset) return null;
    var study = GRAPH_STUDY[key] || {};
    var points = study.points;
    if (!points) {
      if (preset.features && preset.features.length) {
        points = '图中已标出：' + preset.features.map(function (point) { return point.label; }).join('、') + '；其余临界点令 f′(x)=0 后代入检验。';
      } else {
        points = '先看定义域、端点与不可导点；再令 f′(x)=0 求驻点，代入比较极值。';
      }
    }
    return {
      points: points,
      props: study.props || preset.analysis || '按图像与分析读数读定义域、值域、零点、极值、单调性与渐近线；当前模板用于观察函数形状。',
      proof: study.proof || preset.method || '用定义域与导数符号表证明单调性，再由单调性推极值；奇偶性比较 f(−x) 与 f(x)。'
    };
  }

  function graphFamilyFor(key, preset) {
    var label = preset.label || '当前函数';
    if (key === 'linear') {
      return {
        kind: '一次函数',
        recognize: '最高次为 1，图像是一条直线；k 决定上升或下降，b 决定与 y 轴的交点。',
        domain: '定义域为 R；若题目有实际背景，再把定义域缩到允许范围。',
        use: '求两直线交点、解一次不等式、判断一次模型的变化快慢。'
      };
    }
    if (key === 'quad' || key === 'vertex') {
      return {
        kind: key === 'vertex' ? '二次函数（顶点式）' : '二次函数（一般式）',
        recognize: '最高次为 2，图像是抛物线；先找对称轴和顶点，再由 a 的符号判断开口。',
        domain: '定义域为 R；值域由开口方向和顶点纵坐标决定。',
        use: '求最值、判断抛物线与 x 轴交点个数、解二次不等式、处理拱桥或面积最大问题。'
      };
    }
    if (key === 'cubic' || key === 'quartic') {
      return {
        kind: key === 'cubic' ? '三次函数' : '四次函数',
        recognize: '先看最高次与奇偶性；三次及以上函数通常要求导，用导数符号表找单调区间和极值。',
        domain: '定义域为 R；多项式函数没有分母和根号限制。',
        use: '判断单调区间、求极值、比较函数值、处理三次方程根的个数。'
      };
    }
    if (/rational|recipSquare|fraction|hook|quadOverLinear|bellFrac|oddFrac|evenFrac/.test(key)) {
      return {
        kind: '分式函数',
        recognize: '先找分母零点，再判断有没有水平或斜渐近线；分子分母同次时先做除法拆成“整式 + 真分式”。',
        domain: '分母不为 0；若分子含根号，还要让被开方数非负。',
        use: '求渐近线、值域、单调区间，处理分式不等式与恒成立问题。'
      };
    }
    if (/sqrt|abs/.test(key)) {
      return {
        kind: '根式 / 绝对值函数',
        recognize: '先看被开方数或绝对值内部；根式先定定义域，绝对值先找零点分段。',
        domain: '根式要求被开方数 ≥0；绝对值函数定义域通常为 R，但要去掉绝对值后分段讨论。',
        use: '求定义域、值域、最值，解根式方程或绝对值不等式。'
      };
    }
    if (/^sin|^cos|^tan/.test(key)) {
      return {
        kind: '三角函数',
        recognize: '先定周期、振幅与相位；正切还要排除 cos x=0 的点。',
        domain: key === 'tan' ? '定义域为 x≠π/2+kπ；其余三角函数定义域为 R。' : '定义域为 R；值域与振幅有关。',
        use: '求周期、单调区间、最值、解三角方程，处理图像变换。'
      };
    }
    if (/^exp|^log/.test(key)) {
      return {
        kind: /^log/.test(key) ? '对数函数' : '指数函数',
        recognize: '先看底数与真数的位置；对数要真数大于 0，指数要看增长或衰减方向。',
        domain: /^log/.test(key) ? '真数 >0；含绝对值或平移时先解不等式。' : '定义域为 R；值域看水平渐近线与单调方向。',
        use: '比较大小、解指数/对数方程、处理增长衰减模型与复合函数单调性。'
      };
    }
    if (/circle|ellipse|hyperbola|parabola/.test(key)) {
      return {
        kind: '圆锥曲线',
        recognize: '先化成标准方程，读出中心、顶点、焦点与准线；参数题再回到定义。',
        domain: '先看方程允许的 x、y 范围；实际问题还要加上第一象限等限制。',
        use: '求焦点弦、离心率、切线、范围与定点定值问题。'
      };
    }
    if (key === 'deriv') {
      return {
        kind: '导数与切线',
        recognize: '先确认切点横坐标，再求导数值作为斜率；切线方程用点斜式。',
        domain: '定义域内可导的点；切点必须在曲线上。',
        use: '求切线、法线、瞬时变化率，判断单调性与极值。'
      };
    }
    if (key === 'integral') {
      return {
        kind: '定积分',
        recognize: '先看积分区间与被积函数；面积有正负，几何面积要取绝对值或分段。',
        domain: '被积函数在积分区间上连续；区间端点决定上下限。',
        use: '求曲边梯形面积、变力做功、平均值与累积量。'
      };
    }
    return {
      kind: label,
      recognize: '先看表达式的最高次、分母、根号、绝对值与周期结构，再决定用配方、求导、换元还是图像变换。',
      domain: '先检查分母不为 0、根号内非负、对数真数为正、正切分母不为 0。',
      use: '把题目问法翻译成“求定义域 / 值域 / 零点 / 单调 / 最值 / 交点”，再选对应结论。'
    };
  }

  function graphTutorSteps(key, study, preset) {
    var family = graphFamilyFor(key, preset);
    var expr = (preset.curves || []).join('  /  ') || preset.label || '';
    return [
      {
        tag: '认',
        title: '第 1 步 · 先认函数，不急着画',
        ask: '先问：它属于哪一族？定义域有没有限制？',
        body: '表达式 y = ' + expr + '。' + family.recognize,
        why: '函数题的第一步不是描点，而是用表达式结构决定定义域和可用的方法；定义域错了，后面全错。',
        result: family.domain,
        use: '把定义域写在草稿纸左上角，后面每一步都先问“这个 x 允许吗”。'
      },
      {
        tag: '找',
        title: '第 2 步 · 找关键点与关键线',
        ask: '哪些点决定图像的骨架？',
        body: study.points,
        why: '零点决定图像在哪里穿轴，极值决定在哪里转折，渐近线决定两端往哪里走；先找骨架，描点才不会盲。',
        result: '把零点、极值点、端点、渐近线列成一张小表，再标到图上。',
        use: '解析解和图像读数互相校验：图上看到的点，代回表达式验证。'
      },
      {
        tag: '推',
        title: '第 3 步 · 从图像推出性质',
        ask: '图像在哪些区间上升、下降、对称？值域到哪里？',
        body: study.props,
        why: '性质不是背结论，而是把定义域、对称性、单调性和值域拼成一张草图；每一步都要有“为什么”。',
        result: '得到单调区间、奇偶性、周期、值域与渐近线；这些结论要能在图上指出来。',
        use: '先画趋势草图，再算具体值；用图像防止符号和范围错误。'
      },
      {
        tag: '证',
        title: '第 4 步 · 把性质证明成链',
        ask: '这个结论凭什么成立？条件用在哪一步？',
        body: study.proof,
        why: '证明要回到定义、配方或导数符号，不能只靠“图像看起来”。图像是证据，代数才是判决。',
        result: '写成“条件 → 变形 → 符号/非负 → 结论”的证明链；每一步都写清依据。',
        use: '考试写解答时，把这条链压缩成关键步骤；选择题可直接用结论，但要保留判断条件。'
      },
      {
        tag: '用',
        title: '第 5 步 · 把函数用进题里',
        ask: '题目到底问的是哪一类结论？',
        body: '适用题型：' + family.use,
        why: '考试不考复述，考的是在陌生题里选对结论；先翻译问法，再调用上面的性质。',
        result: '遇到“求值域 / 零点 / 单调 / 最值 / 交点 / 切线”，先回到定义域和关键点，再选公式。',
        use: '做完后用图像反查一次：定义域、端点、极值、渐近线有没有漏；把答案放回原题检验。'
      }
    ];
  }


  var graphTutorState = { key: '', index: 0, steps: [], study: null, preset: null };

  function graphTutorGo(delta, absolute) {
    var length = graphTutorState.steps.length;
    if (!length) return;
    var next = typeof absolute === 'number' ? absolute : graphTutorState.index + delta;
    next = Math.max(0, Math.min(length - 1, next));
    graphTutorState.index = next;
    graphRenderTutor(graphTutorState.key, graphTutorState.study, graphTutorState.preset);
  }

  function bindGraphTutorButtons() {
    var prev = $('#graphTutorPrev');
    var next = $('#graphTutorNext');
    var reset = $('#graphTutorReset');
    if (prev && !prev.dataset.tutorBound) {
      prev.dataset.tutorBound = '1';
      prev.addEventListener('click', function () { graphTutorGo(-1); });
    }
    if (next && !next.dataset.tutorBound) {
      next.dataset.tutorBound = '1';
      next.addEventListener('click', function () { graphTutorGo(1); });
    }
    if (reset && !reset.dataset.tutorBound) {
      reset.dataset.tutorBound = '1';
      reset.addEventListener('click', function () { graphTutorGo(0, 0); });
    }
  }

  function graphRenderTutor(key, study, preset) {
    var box = $('#graphTutor');
    if (!box || !study) return;
    if (graphTutorState.key !== key) {
      graphTutorState.key = key;
      graphTutorState.index = 0;
      graphTutorState.steps = graphTutorSteps(key, study, preset);
    }
    graphTutorState.study = study;
    graphTutorState.preset = preset;
    var steps = graphTutorState.steps;
    if (!steps.length) return;
    var index = Math.max(0, Math.min(steps.length - 1, graphTutorState.index));
    graphTutorState.index = index;
    var step = steps[index];
    var counter = $('#graphTutorCounter');
    var tag = $('#graphTutorTag');
    var title = $('#graphTutorTitle');
    var ask = $('#graphTutorAsk');
    var body = $('#graphTutorBody');
    var why = $('#graphTutorWhy');
    var result = $('#graphTutorResult');
    var use = $('#graphTutorUse');
    var progress = $('#graphTutorProgress');
    if (counter) counter.textContent = (index + 1) + ' / ' + steps.length;
    if (tag) tag.textContent = step.tag;
    if (title) title.textContent = step.title;
    if (ask) ask.textContent = step.ask || '';
    if (body) body.innerHTML = prettyMath(step.body || '');
    if (why) why.innerHTML = prettyMath(step.why || '');
    if (result) result.innerHTML = prettyMath(step.result || '');
    if (use) use.innerHTML = prettyMath(step.use || '');
    if (progress) progress.style.width = ((index + 1) / steps.length * 100) + '%';
    bindGraphTutorButtons();
    var prev = $('#graphTutorPrev');
    var next = $('#graphTutorNext');
    if (prev) prev.disabled = index === 0;
    if (next) next.disabled = index === steps.length - 1;
    var hint = $('#graphTutorHint');
    if (hint) {
      hint.textContent = index === steps.length - 1
        ? '最后一步：把结论压缩成自己的话，再回到题目验证。'
        : '先自己在草稿上写这一步，再点“下一步”对照。';
    }
  }

  function graphRenderStudy(key) {
    var card = $('#graphStudyCard');
    if (!card) return;
    var preset = GRAPH_PRESETS[key];
    if (!key || !preset) { card.hidden = true; return; }
    var study = graphStudyFor(key);
    if (!study) { card.hidden = true; return; }
    card.hidden = false;
    var title = $('#graphStudyTitle');
    var badge = $('#graphStudyBadge');
    var points = $('#graphStudyPoints');
    var props = $('#graphStudyProps');
    var proof = $('#graphStudyProof');
    if (title) title.textContent = '模板考点 · ' + preset.label;
    if (badge) badge.textContent = preset.label;
    if (points) points.innerHTML = prettyMath(study.points);
    if (props) props.innerHTML = prettyMath(study.props);
    if (proof) proof.innerHTML = prettyMath(study.proof);
    graphRenderTutor(key, study, preset);
  }

  function graphUpdateInspector(curves, active, xmin, xmax) {
    var box = $('#graphMetrics');
    var table = $('#graphValueTable');
    if (!box || !table) return;
    if (!active || !curves.length) {
      box.innerHTML = '<p class="muted small">当前没有可分析的函数。</p>';
      table.innerHTML = '<p class="muted small">当前没有可显示的数值。</p>';
      graphRenderStudy(null);
      return;
    }

    var samples = graphSample(active.expr, xmin, xmax, 260);
    var finite = samples.filter(function (point) { return isFinite(point.y); });
    var span = xmax - xmin;
    if (!finite.length) {
      box.innerHTML = graphMetricHtml('定义域', '当前视窗内无实数值', 'muted');
      table.innerHTML = '<p class="muted small">当前视窗内没有可显示的实数值。</p>';
      return;
    }
    var values = finite.map(function (point) { return point.y; });
    var low = Math.min.apply(null, values);
    var high = Math.max.apply(null, values);
    var zeros = graphZeros(samples, span);
    var extrema = graphExtrema(samples, span, active.expr);
    var intersections = graphIntersectionInfo(curves, xmin, xmax);

    var metrics = [];
    metrics.push(graphMetricHtml('分析对象', active.label + ' = ' + active.expr, '', true));
    var preset = GRAPH_ACTIVE_PRESET ? GRAPH_PRESETS[GRAPH_ACTIVE_PRESET] : null;
    if (preset) {
      if (preset.analysis) metrics.push(graphMetricHtml('预设结论', preset.analysis, 'signal'));
      if (preset.method) metrics.push(graphMetricHtml('求法', preset.method, ''));
    }
    metrics.push(graphMetricHtml('值域（采样）', '[' + calcFmt(low) + ', ' + calcFmt(high) + ']', ''));
    metrics.push(graphMetricHtml('零点（近似）', graphNumberPair('x ≈ ', zeros, 4), zeros.length ? '' : 'muted'));
    metrics.push(graphMetricHtml('极值（近似）', extrema.length ? extrema.map(function (point) {
      return (point.kind === '极大值' ? '极大' : '极小') + '(' + calcFmt(point.x) + ', ' + calcFmt(point.y) + ')';
    }).join(' · ') : '未检出', extrema.length ? 'signal' : 'muted'));
    metrics.push(graphMetricHtml('曲线交点', intersections.text, intersections.count ? '' : 'muted'));

    if (GRAPH_TANGENT_ON) {
      var x0 = Number($('#graphTangentX').value);
      var k = isFinite(x0) ? graphDerivative(active.expr, x0) : NaN;
      metrics.push(graphMetricHtml('切线斜率', isFinite(k) ? 'k = ' + calcFmt(k) + ' @ x₀=' + calcFmt(x0) : '当前点无实值', isFinite(k) ? 'signal' : 'muted'));
    } else {
      metrics.push(graphMetricHtml('切线', '开启“切线”后显示', 'muted'));
    }
    if (GRAPH_INTEGRAL_ON) {
      var a = Number($('#graphIntA').value);
      var b = Number($('#graphIntB').value);
      var area = isFinite(a) && isFinite(b) ? graphIntegralValue(active.expr, Math.min(a, b), Math.max(a, b)) : NaN;
      metrics.push(graphMetricHtml('定积分（梯形法）', isFinite(area) ? '∫ ≈ ' + calcFmt(area) : '当前区间不可积', isFinite(area) ? 'signal' : 'muted'));
    } else {
      metrics.push(graphMetricHtml('定积分', '开启“积分”后显示', 'muted'));
    }
    box.innerHTML = metrics.join('');
    graphRenderStudy(GRAPH_ACTIVE_PRESET);

    var header = '<tr><th>x</th>';
    curves.forEach(function (curve) { header += '<th>' + resEsc(curve.label) + '</th>'; });
    if (curves.some(function (curve) { return curve.index === active.index; })) header += '<th>' + resEsc(active.label) + '′</th>';
    header += '</tr>';

    var xs = [];
    for (var t = 0; t < 9; t++) xs.push(xmin + (xmax - xmin) * t / 8);
    zeros.slice(0, 2).forEach(function (x) { if (x > xmin && x < xmax) xs.push(x); });
    extrema.slice(0, 2).forEach(function (point) { if (point.x > xmin && point.x < xmax) xs.push(point.x); });
    if (GRAPH_TANGENT_ON && isFinite(Number($('#graphTangentX').value))) xs.push(Number($('#graphTangentX').value));
    xs = xs.filter(function (x, index, list) {
      return isFinite(x) && x >= xmin && x <= xmax && list.indexOf(x) === index;
    }).sort(function (a, b) { return a - b; }).slice(0, 12);

    var rows = '';
    xs.forEach(function (x) {
      rows += '<tr><td>' + resEsc(graphInputNumber(x)) + '</td>';
      curves.forEach(function (curve) {
        var y = graphEvalSafe(curve.expr, x);
        rows += '<td>' + (isFinite(y) ? resEsc(graphInputNumber(y)) : '—') + '</td>';
      });
      if (curves.some(function (curve) { return curve.index === active.index; })) {
        var d = graphDerivative(active.expr, x);
        rows += '<td>' + (isFinite(d) ? resEsc(graphInputNumber(d)) : '—') + '</td>';
      }
      rows += '</tr>';
    });
    table.innerHTML = '<table><thead>' + header + '</thead><tbody>' + rows + '</tbody></table>';
    var source = $('#graphAnalysisSource');
    if (source) source.title = active.expr;
  }

  function graphCsvText(steps) {
    var curves = graphReadCurves();
    var active = graphActiveCurve();
    var count = Math.max(2, Math.min(601, Number(steps) || 121));
    var xmin = GRAPH_MATH_VIEW ? GRAPH_MATH_VIEW.xmin : Number($('#graphXmin').value);
    var xmax = GRAPH_MATH_VIEW ? GRAPH_MATH_VIEW.xmax : Number($('#graphXmax').value);
    if (!isFinite(xmin) || !isFinite(xmax) || xmin >= xmax) throw new Error('当前没有有效视窗');
    var head = ['x'];
    curves.forEach(function (curve) { head.push(curve.label); });
    if (active && curves.some(function (curve) { return curve.index === active.index; })) head.push(active.label + '′');
    var lines = [head.join(',')];
    for (var i = 0; i < count; i++) {
      var x = xmin + (xmax - xmin) * i / (count - 1);
      var row = [graphInputNumber(x)];
      curves.forEach(function (curve) {
        var y = graphEvalSafe(curve.expr, x);
        row.push(isFinite(y) ? graphInputNumber(y) : '');
      });
      if (active && curves.some(function (curve) { return curve.index === active.index; })) {
        var d = graphDerivative(active.expr, x);
        row.push(isFinite(d) ? graphInputNumber(d) : '');
      }
      lines.push(row.join(','));
    }
    return lines.join('\r\n');
  }

  function graphDownloadUrl(url, name, hint) {
    var link = document.createElement('a');
    var ios = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    try {
      link.href = url;
      link.download = name;
      link.rel = 'noopener';
      if (ios) link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast(hint || ('已导出 ' + name));
    } catch (err) {
      try { window.open(url, '_blank'); } catch (err2) { toast('当前浏览器无法导出，请长按图像保存'); }
    }
  }

  function graphFileStamp() {
    var stamp = new Date();
    return String(stamp.getFullYear()) + graphPad2(stamp.getMonth() + 1) + graphPad2(stamp.getDate()) + '-' +
      graphPad2(stamp.getHours()) + graphPad2(stamp.getMinutes());
  }

  function graphExportCsvFile() {
    var text;
    try { text = graphCsvText(121); } catch (err) { toast(err.message || '当前没有可导出的数据'); return; }
    var name = 'moju-graph-' + graphFileStamp() + '.csv';
    var blob = null;
    try { blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' }); } catch (err) { blob = null; }
    if (blob && window.URL && URL.createObjectURL) {
      var url = URL.createObjectURL(blob);
      graphDownloadUrl(url, name, '已导出 ' + name);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (err) { /* 忽略 */ } }, 900);
    } else {
      graphDownloadUrl('data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + text), name, '已导出 ' + name);
    }
  }

  function graphCopyCsvText() {
    var text;
    try { text = graphCsvText(21); } catch (err) { toast(err.message || '当前没有可复制的数据'); return; }
    function done() { toast('已复制 21 行 CSV 到剪贴板'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { graphCopyCsvFallback(text, done); });
    } else {
      graphCopyCsvFallback(text, done);
    }
  }

  function graphCopyCsvFallback(text, done) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'readonly');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    if (ok) done();
    else toast('当前浏览器不允许自动复制，请使用“导出 CSV”');
  }

  function graphDerivative(expr, x) {
    var h = Math.max(1e-4, Math.abs(x) * 1e-4 + 1e-4);
    var y1 = graphEvalSafe(expr, x - h);
    var y2 = graphEvalSafe(expr, x + h);
    if (!isFinite(y1) || !isFinite(y2)) return NaN;
    return (y2 - y1) / (2 * h);
  }

  function graphIntegralValue(expr, a, b) {
    var n = Math.max(120, Math.min(900, Math.round(Math.abs(b - a) * 120)));
    var h = (b - a) / n;
    var sum = 0;
    var prev = graphEval(expr, a);
    for (var i = 1; i <= n; i++) {
      var x = a + h * i;
      var cur = graphEval(expr, x);
      if (isFinite(prev) && isFinite(cur)) sum += (prev + cur) * h / 2;
      prev = cur;
    }
    return sum;
  }

  function graphDrawAnalysis(ctx, expr, px, py, xmin, xmax, ymin, ymax, left, top, plotW, plotH) {
    if (!GRAPH_TANGENT_ON && !GRAPH_INTEGRAL_ON) return;
    var signal = graphCss('--signal', '#c6533f');
    var primary = graphCss('--primary', '#4f7cff');
    var axisColor = graphCss('--text-soft', '#64748b');
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, plotW, plotH);
    ctx.clip();

    if (GRAPH_INTEGRAL_ON) {
      var a = Number($('#graphIntA').value);
      var b = Number($('#graphIntB').value);
      if (!isFinite(a)) a = xmin;
      if (!isFinite(b)) b = xmax;
      var from = Math.min(a, b), to = Math.max(a, b);
      var area = graphIntegralValue(expr, from, to);
      var points = [];
      var n = Math.max(60, Math.min(240, Math.round(plotW / 3)));
      for (var i = 0; i <= n; i++) {
        var x = from + (to - from) * i / n;
        var y = graphEval(expr, x);
        points.push({ x: x, y: y });
      }
      if (points.some(function (p) { return isFinite(p.y); })) {
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(px(a), py(0));
        points.forEach(function (p) {
          if (isFinite(p.y)) ctx.lineTo(px(p.x), py(p.y));
        });
        ctx.lineTo(px(b), py(0));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = signal;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 4]);
        [a, b].forEach(function (bound) {
          ctx.beginPath();
          ctx.moveTo(px(bound), py(0));
          ctx.lineTo(px(bound), py(graphEval(expr, bound)));
          ctx.stroke();
        });
        ctx.setLineDash([]);
        ctx.fillStyle = signal;
        ctx.font = canvasType(11);
        ctx.textAlign = 'left';
        var areaText = isFinite(area) ? graphInputNumber(area) : '不可积';
        ctx.fillText('∫[' + graphInputNumber(a) + ', ' + graphInputNumber(b) + '] ≈ ' + areaText, left + 10, top + 16);
      }
    }

    if (GRAPH_TANGENT_ON) {
      var x0 = Number($('#graphTangentX').value);
      if (!isFinite(x0)) x0 = (xmin + xmax) / 2;
      x0 = Math.max(xmin, Math.min(xmax, x0));
      var y0 = graphEval(expr, x0);
      var k = graphDerivative(expr, x0);
      if (isFinite(y0) && isFinite(k)) {
        ctx.strokeStyle = signal;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(px(xmin), py(y0 + k * (xmin - x0)));
        ctx.lineTo(px(xmax), py(y0 + k * (xmax - x0)));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = signal;
        ctx.beginPath();
        ctx.arc(px(x0), py(y0), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = axisColor;
        ctx.font = canvasType(11);
        ctx.textAlign = 'left';
        var txLabel = 'x₀=' + graphInputNumber(x0) + ' · k=' + graphInputNumber(k);
        var labelY = py(y0) - 10;
        if (labelY < top + 12) labelY = py(y0) + 18;
        ctx.fillText(txLabel, px(x0) + 7, labelY);
      }
    }
    ctx.restore();
  }

  function graphDrawOverlay() {
    var frame = graphOverlayFrame();
    if (!frame) return;
    var ctx = frame.ctx;
    ctx.clearRect(0, 0, frame.cssW, frame.cssH);
    var readout = $('#graphReadout');
    if (GRAPH_MODEL_VIEW !== 'math' || !GRAPH_VIEW || !GRAPH_TRACE) {
      if (readout && !GRAPH_DRAG) readout.hidden = true;
      return;
    }
    var view = GRAPH_VIEW;
    var trace = GRAPH_TRACE;
    var x = trace.x;
    if (!isFinite(x) || x < view.xmin || x > view.xmax) {
      if (readout && !GRAPH_DRAG) readout.hidden = true;
      return;
    }
    var curves = graphReadCurves();
    var values = [];
    curves.forEach(function (curve) {
      values.push({ curve: curve, y: graphEvalSafe(curve.expr, x) });
    });
    var nearest = null;
    var nearestDist = Infinity;
    values.forEach(function (item) {
      if (!isFinite(item.y)) return;
      var dist = Math.abs(view.py(item.y) - trace.cursorY);
      if (dist < nearestDist) { nearestDist = dist; nearest = item; }
    });

    var sx = view.px(x);
    var cursorY = Math.max(view.top, Math.min(view.top + view.plotH, trace.cursorY));
    var primary = graphCss('--primary', '#4f7cff');
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.left, view.top, view.plotW, view.plotH);
    ctx.clip();
    ctx.strokeStyle = primary;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(sx, view.top); ctx.lineTo(sx, view.top + view.plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(view.left, cursorY); ctx.lineTo(view.left + view.plotW, cursorY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    values.forEach(function (item) {
      if (!isFinite(item.y)) return;
      var sy = view.py(item.y);
      if (sy < view.top - 20 || sy > view.top + view.plotH + 20) return;
      var active = item === nearest;
      ctx.fillStyle = item.curve.color;
      ctx.beginPath();
      ctx.arc(sx, sy, active ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = graphCss('--card', '#fff');
      ctx.lineWidth = active ? 1.8 : 1.2;
      ctx.stroke();
      if (active) {
        ctx.strokeStyle = item.curve.color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
    ctx.restore();

    if (readout) {
      readout.hidden = false;
      var text = 'x = ' + graphInputNumber(x);
      values.forEach(function (item) {
        text += '  ' + item.curve.label + ' = ' + (isFinite(item.y) ? graphInputNumber(item.y) : '无实值');
      });
      var activeCurve = graphActiveCurve();
      if (GRAPH_TANGENT_ON && activeCurve) {
        var k = graphDerivative(activeCurve.expr, x);
        if (isFinite(k)) text += '  ' + activeCurve.label + '′ = ' + graphInputNumber(k);
      }
      readout.textContent = text;
    }
  }

  function graphTraceAt(clientX, clientY) {
    if (GRAPH_MODEL_VIEW !== 'math' || !GRAPH_VIEW) return;
    var canvas = $('#graphCanvas');
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var sx = clientX - rect.left;
    var sy = clientY - rect.top;
    var view = GRAPH_VIEW;
    if (sx < view.left || sx > view.left + view.plotW || sy < view.top || sy > view.top + view.plotH) {
      graphClearOverlay();
      return;
    }
    var x = view.xmin + (sx - view.left) / view.plotW * (view.xmax - view.xmin);
    GRAPH_TRACE = { x: x, cursorY: sy };
    graphDrawOverlay();
  }

  function graphCurrentView() {
    if (GRAPH_MATH_VIEW) return GRAPH_MATH_VIEW;
    if (!GRAPH_VIEW) return null;
    return { xmin: GRAPH_VIEW.xmin, xmax: GRAPH_VIEW.xmax, ymin: GRAPH_VIEW.ymin, ymax: GRAPH_VIEW.ymax };
  }

  function graphZoomAt(factor, clientX, clientY) {
    if (GRAPH_MODEL_VIEW !== 'math') return;
    var view = graphCurrentView();
    var canvas = $('#graphCanvas');
    if (!view || !canvas || !isFinite(factor) || factor <= 0) return;
    var rect = canvas.getBoundingClientRect();
    var sx = clientX == null ? rect.width / 2 : clientX - rect.left;
    var sy = clientY == null ? rect.height / 2 : clientY - rect.top;
    var cx = view.xmin + (sx - (GRAPH_VIEW ? GRAPH_VIEW.left : 0)) / (GRAPH_VIEW ? GRAPH_VIEW.plotW : rect.width) * (view.xmax - view.xmin);
    var cy = view.ymax - (sy - (GRAPH_VIEW ? GRAPH_VIEW.top : 0)) / (GRAPH_VIEW ? GRAPH_VIEW.plotH : rect.height) * (view.ymax - view.ymin);
    var newW = (view.xmax - view.xmin) * factor;
    var newH = (view.ymax - view.ymin) * factor;
    if (newW < 1e-6 || newH < 1e-6 || newW > 1e9 || newH > 1e9) return;
    GRAPH_MATH_VIEW = {
      expr: graphPrimaryExpr(),
      xmin: cx - (cx - view.xmin) * factor,
      xmax: cx + (view.xmax - cx) * factor,
      ymin: cy - (cy - view.ymin) * factor,
      ymax: cy + (view.ymax - cy) * factor
    };
    GRAPH_VIEW_HOLD = true;
    graphSetAutoY(false);
    GRAPH_TRACE = null;
    graphSyncDomainInputs();
    graphRequestDraw();
  }

  function graphStartPinch() {
    var ids = Object.keys(GRAPH_POINTERS);
    if (ids.length < 2) return;
    var a = GRAPH_POINTERS[ids[0]];
    var b = GRAPH_POINTERS[ids[1]];
    var dist = Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
    var midX = (a.x + b.x) / 2;
    var midY = (a.y + b.y) / 2;
    var view = graphCurrentView();
    var canvas = $('#graphCanvas');
    if (!view || !canvas || !GRAPH_VIEW) return;
    var rect = canvas.getBoundingClientRect();
    var sx = midX - rect.left;
    var sy = midY - rect.top;
    GRAPH_PINCH = {
      distance: Math.max(8, dist),
      midX: midX,
      midY: midY,
      centerX: view.xmin + (sx - GRAPH_VIEW.left) / GRAPH_VIEW.plotW * (view.xmax - view.xmin),
      centerY: view.ymax - (sy - GRAPH_VIEW.top) / GRAPH_VIEW.plotH * (view.ymax - view.ymin),
      view: {
        xmin: view.xmin, xmax: view.xmax, ymin: view.ymin, ymax: view.ymax
      },
      plotW: GRAPH_VIEW.plotW,
      plotH: GRAPH_VIEW.plotH
    };
    GRAPH_PAN = null;
    GRAPH_DRAG = null;
  }

  function graphApplyPreset(key) {
    var preset = GRAPH_PRESETS[key];
    if (!preset) return;
    var defs = preset.curves || (preset.expr ? [preset.expr] : ['sin(x)']);
    graphRenderCurveRows(defs);
    if (preset.sameColor) {
      graphCurveRows().forEach(function (row) { row.setAttribute('data-color', GRAPH_CURVE_COLORS[0]); });
      graphRefreshCurveRows();
    }
    $('#graphXmin').value = graphInputNumber(preset.xmin);
    $('#graphXmax').value = graphInputNumber(preset.xmax);
    var y0 = $('#graphYmin'), y1 = $('#graphYmax');
    if (y0) y0.value = graphInputNumber(preset.ymin === undefined ? -5 : preset.ymin);
    if (y1) y1.value = graphInputNumber(preset.ymax === undefined ? 5 : preset.ymax);
    var eq = $('#graphEqualAspect');
    if (eq) eq.checked = !!preset.equal;
    var grid = $('#graphShowGrid');
    if (grid) grid.checked = true;
    graphSetAutoY(preset.autoY !== false);
    GRAPH_FORCE = 'auto';
    GRAPH_TANGENT_ON = !!preset.tangent;
    GRAPH_INTEGRAL_ON = !!preset.integral;
    if (preset.tangent && isFinite(preset.tangentX) && $('#graphTangentX')) $('#graphTangentX').value = graphInputNumber(preset.tangentX);
    if (preset.integral) {
      if (isFinite(preset.intA) && $('#graphIntA')) $('#graphIntA').value = graphInputNumber(preset.intA);
      if (isFinite(preset.intB) && $('#graphIntB')) $('#graphIntB').value = graphInputNumber(preset.intB);
    }
    graphResetMathView();
    graphSyncAnalysisUI();
    graphSyncViewControlState();
    GRAPH_ACTIVE_PRESET = key;
    $$('#graphMathPresets .chip[data-graph-preset]').forEach(function (chip) {
      chip.classList.toggle('active', chip.dataset.graphPreset === key);
    });
    graphRenderStudyMark();
    graphSyncPathActive();
    drawGraph();
    if (preset.analysis) {
      var info = $('#graphInfo');
      if (info) {
        info.innerHTML = prettyMath(preset.analysis) +
          (preset.method ? '<span class="graph-info-method"><b>求法</b>　' + prettyMath(preset.method) + '</span>' : '');
      }
    }
  }

  function graphRenderStudyMark() {
    var box = $('#graphStudyMark');
    if (!box) return;
    if (!GRAPH_ACTIVE_PRESET || !GRAPH_PRESETS[GRAPH_ACTIVE_PRESET]) {
      box.innerHTML = '<span class="study-mark-label">模型难度</span><span class="muted small">先点一个模型，再标难度</span>';
      return;
    }
    var preset = GRAPH_PRESETS[GRAPH_ACTIVE_PRESET];
    var mark = studyMarkGet('model', GRAPH_ACTIVE_PRESET);
    box.innerHTML = '<span class="study-mark-label">备考 · ' + resEsc(preset.label) + '</span>' +
      studyMarkChip('model', GRAPH_ACTIVE_PRESET, 'level', 'basic', '基础级', mark.level) +
      studyMarkChip('model', GRAPH_ACTIVE_PRESET, 'level', 'mid', '进阶级', mark.level) +
      studyMarkChip('model', GRAPH_ACTIVE_PRESET, 'level', 'hard', '压轴级', mark.level) +
      '<button class="study-mark-clear" type="button" data-study-clear="model" data-study-id="' + resEsc(GRAPH_ACTIVE_PRESET) + '">清除</button>';
  }

  function graphApplyLevelFilter() {
    $$('#graphMathPresets .chip[data-graph-preset]').forEach(function (chip) {
      var key = chip.getAttribute('data-graph-preset');
      var mark = studyMarkGet('model', key);
      var show = !GRAPH_LEVEL_FILTER ||
        (GRAPH_LEVEL_FILTER === 'none' ? !mark.level : mark.level === GRAPH_LEVEL_FILTER);
      chip.hidden = !show;
      chip.style.display = show ? '' : 'none';
      chip.classList.toggle('is-marked', !!mark.level);
    });
  }

  function graphRenderPath() {
    var block = $('#graphMathPath');
    var select = $('#graphPathSelect');
    var track = $('#graphPathTrack');
    var note = $('#graphPathNote');
    if (!block || !select || !track) return;
    var active = null;
    GRAPH_PATHS.forEach(function (path) { if (path.id === GRAPH_PATH_ID) active = path; });
    if (!active) { active = GRAPH_PATHS[0]; GRAPH_PATH_ID = active.id; }
    select.innerHTML = GRAPH_PATHS.map(function (path) {
      return '<option value="' + resEsc(path.id) + '">' + resEsc(path.name) + '</option>';
    }).join('');
    select.value = GRAPH_PATH_ID;
    track.innerHTML = active.nodes.map(function (node, index) {
      var preset = GRAPH_PRESETS[node.key];
      return (index ? '<span class="graph-path-arrow" aria-hidden="true">→</span>' : '') +
        '<button class="graph-path-node" type="button" data-graph-path-key="' + resEsc(node.key) + '">' +
          '<span class="graph-path-step">' + String(index + 1).padStart(2, '0') + ' · ' + resEsc(preset ? preset.label : node.key) + '</span>' +
          '<small>' + resEsc(node.gain) + '</small>' +
        '</button>';
    }).join('');
    if (note) note.textContent = active.note || '';
    graphSyncPathActive();
  }

  function graphSyncPathActive() {
    var track = $('#graphPathTrack');
    if (!track) return;
    $$('#graphPathTrack [data-graph-path-key]').forEach(function (node) {
      node.classList.toggle('is-current', node.getAttribute('data-graph-path-key') === GRAPH_ACTIVE_PRESET);
    });
  }

  function graphSyncAnalysisUI() {
    var tangent = $('#graphTangentToggle');
    var integral = $('#graphIntegralToggle');
    if (tangent) {
      tangent.setAttribute('aria-pressed', GRAPH_TANGENT_ON ? 'true' : 'false');
      tangent.classList.toggle('active', GRAPH_TANGENT_ON);
    }
    if (integral) {
      integral.setAttribute('aria-pressed', GRAPH_INTEGRAL_ON ? 'true' : 'false');
      integral.classList.toggle('active', GRAPH_INTEGRAL_ON);
    }
    var row = $('#graphAnalysisRow');
    if (row) row.hidden = !(GRAPH_TANGENT_ON || GRAPH_INTEGRAL_ON);
    var apply = $('#graphAnalysisApply');
    if (apply) apply.hidden = !(GRAPH_TANGENT_ON || GRAPH_INTEGRAL_ON);
    graphUpdateAnalysisTarget();
    graphSyncViewControlState();
  }

  function graphPad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function graphExportPng() {
    var base = $('#graphCanvas');
    if (!base) return;
    var url;
    try { url = base.toDataURL('image/png'); } catch (err) { toast('当前浏览器不支持导出 PNG'); return; }
    if (!url || url.indexOf('data:image') !== 0) { toast('当前浏览器不支持导出 PNG'); return; }
    var name = 'moju-graph-' + graphFileStamp() + '.png';
    graphDownloadUrl(url, name, '已导出 ' + name + '；若在手机上，可长按图像保存');
  }

  function physicsGraphValue(id) {
    var input = $('#' + id);
    if (!input || String(input.value).trim() === '') return NaN;
    return Number(input.value);
  }

  function physicsGraphError(message) {
    var frame = graphCanvasFrame();
    if (frame) frame.ctx.clearRect(0, 0, frame.cssW, frame.cssH);
    var stats = $('#graphPhysicsStats');
    if (stats) stats.innerHTML = '';
    $('#graphInfo').textContent = message;
  }

  function physicsGraphStats(items) {
    var stats = $('#graphPhysicsStats');
    if (!stats) return;
    stats.innerHTML = items.map(function (item) {
      return '<div class="graph-model-stat"><strong>' + resEsc(item.value) + '</strong>' + resEsc(item.label) + '</div>';
    }).join('');
  }

  function drawPhysicsLineGraph(spec) {
    var frame = graphCanvasFrame();
    if (!frame) return false;
    var ctx = frame.ctx, cssW = frame.cssW, cssH = frame.cssH;
    var steps = 720;
    var samples = [];
    for (var i = 0; i <= steps; i++) {
      var x = spec.xMax * i / steps;
      samples.push({ x: x, y: spec.f(x) });
    }
    var finite = samples.filter(function (p) { return isFinite(p.y); });
    if (!finite.length) return false;
    var vals = finite.map(function (p) { return p.y; });
    var dragView = (GRAPH_DRAG && GRAPH_DRAG_VIEW) ? GRAPH_DRAG_VIEW : null;
    var axisMax = dragView && dragView.xmax > 0 ? dragView.xmax : spec.xMax;
    var rawMin = Math.min(0, Math.min.apply(null, vals));
    var rawMax = Math.max(0, Math.max.apply(null, vals));
    if (rawMin === rawMax) { rawMin -= 1; rawMax += 1; }
    var pad = (rawMax - rawMin) * 0.12;
    var yStep = dragView && dragView.yStep ? dragView.yStep : graphNiceStep(rawMax - rawMin + pad * 2, 4);
    var ymin = dragView ? dragView.ymin : Math.floor((rawMin - pad) / yStep) * yStep;
    var ymax = dragView ? dragView.ymax : Math.ceil((rawMax + pad) / yStep) * yStep;
    if (!(ymax > ymin)) { ymin -= 1; ymax += 1; }
    var left = cssW < 560 ? 52 : 66, right = 18, top = 36, bottom = 42;
    var plotW = cssW - left - right;
    var plotH = cssH - top - bottom;
    function px(x) { return left + x / axisMax * plotW; }
    function py(y) { return top + (ymax - y) / (ymax - ymin) * plotH; }

    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = graphCss('--card', '#fff');
    ctx.fillRect(0, 0, cssW, cssH);

    var xStep = dragView && dragView.xStep ? dragView.xStep : graphNiceStep(axisMax, 5);
    var border = graphCss('--border', '#e5e7eb');
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    for (var gx = Math.ceil(0); gx <= axisMax + xStep * 1e-9; gx += xStep) {
      var gxx = px(gx);
      ctx.beginPath(); ctx.moveTo(gxx, top); ctx.lineTo(gxx, top + plotH); ctx.stroke();
    }
    for (var gy = Math.ceil(ymin / yStep - 1e-9) * yStep; gy <= ymax + yStep * 1e-9; gy += yStep) {
      var gyy = py(gy);
      ctx.beginPath(); ctx.moveTo(left, gyy); ctx.lineTo(left + plotW, gyy); ctx.stroke();
    }

    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var axisColor = graphCss('--text-soft', '#5d6f71');
    if (spec.fill) {
      ctx.save();
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      samples.forEach(function (p) { ctx.lineTo(px(p.x), py(p.y)); });
      ctx.lineTo(px(spec.xMax), py(0));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px(0), top); ctx.lineTo(px(0), top + plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, py(0)); ctx.lineTo(left + plotW, py(0)); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px(0) - 4, top + 7); ctx.lineTo(px(0), top + 1); ctx.lineTo(px(0) + 4, top + 7);
    ctx.fillStyle = axisColor; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(left + plotW - 7, py(0) - 4); ctx.lineTo(left + plotW - 1, py(0)); ctx.lineTo(left + plotW - 7, py(0) + 4);
    ctx.fill();

    ctx.fillStyle = axisColor;
    ctx.font = canvasType(10);
    ctx.textAlign = 'center';
    for (var tx = 0; tx <= axisMax + xStep * 1e-9; tx += xStep) {
      var txx = px(tx);
      if (txx < left + 7 || txx > left + plotW - 5) continue;
      ctx.fillText(graphFriendlyNumber(tx, 2, false), txx, top + plotH + 16);
    }
    ctx.textAlign = 'right';
    for (var ty = Math.ceil(ymin / yStep - 1e-9) * yStep; ty <= ymax + yStep * 1e-9; ty += yStep) {
      var tyy = py(ty);
      if (tyy < top + 9 || tyy > top + plotH - 5) continue;
      ctx.fillText(graphFriendlyNumber(ty, 2, false), left - 8, tyy + 4);
    }
    ctx.textAlign = 'left';
    ctx.font = canvasType(11);
    ctx.fillStyle = axisColor;
    ctx.fillText(spec.yAxis, 8, 18);
    ctx.textAlign = 'center';
    ctx.fillText(spec.xAxis, left + plotW / 2, cssH - 11);

    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px(samples[0].x), py(samples[0].y));
    samples.forEach(function (p) { ctx.lineTo(px(p.x), py(p.y)); });
    ctx.stroke();

    if (spec.slopeText) {
      var labelX = px(spec.xMax * 0.58);
      var labelY = py(spec.f(spec.xMax * 0.58)) - 12;
      if (labelY < top + 10) labelY = py(spec.f(spec.xMax * 0.58)) + 18;
      ctx.fillStyle = graphCss('--text-soft', '#5d6f71');
      ctx.font = canvasType(11);
      ctx.textAlign = 'left';
      ctx.fillText(spec.slopeText, labelX, labelY);
    }

    GRAPH_VIEW = {
      xmin: 0, xmax: axisMax, ymin: ymin, ymax: ymax,
      left: left, top: top, plotW: plotW, plotH: plotH,
      px: px, py: py, xStep: xStep, yStep: yStep
    };
    GRAPH_PHYS_SPEC = spec;
    GRAPH_POINTS = [];
    if (PHYSICS_GRAPH_TYPE !== 'xt') {
      GRAPH_POINTS.push({ x: 0, y: samples[0].y, label: '起点', kind: 'phys-start' });
    }
    GRAPH_POINTS.push({ x: spec.xMax, y: samples[samples.length - 1].y, label: '终点', kind: 'phys-end' });
    GRAPH_MODEL = null;
    graphDrawInteractivePoints(ctx);
    return true;
  }

  function graphPhysicsSeriesRange(values, includeZero) {
    var finite = values.filter(function (value) { return isFinite(value); });
    if (!finite.length) return null;
    var min = Math.min.apply(null, finite);
    var max = Math.max.apply(null, finite);
    if (includeZero) {
      min = Math.min(min, 0);
      max = Math.max(max, 0);
    }
    if (!(max > min)) {
      min -= 1;
      max += 1;
    }
    var pad = (max - min) * 0.1;
    var step = graphNiceStep(max - min + pad * 2, 4);
    var lo = Math.floor((min - pad) / step) * step;
    var hi = Math.ceil((max + pad) / step) * step;
    if (!(hi > lo)) hi = lo + step;
    return { min: lo, max: hi, step: step };
  }

  function graphPhysicsEvalExpression(expr, vars) {
    try {
      return calcEvaluate(expr, vars).value;
    } catch (err) {
      return NaN;
    }
  }

  function drawPhysicsCustomGraph(spec) {
    var frame = graphCanvasFrame();
    if (!frame) return false;
    var samples = (spec.samples || []).filter(function (point) {
      return point && isFinite(point.x) && isFinite(point.y) && Math.abs(point.x) < 1e12 && Math.abs(point.y) < 1e12;
    });
    if (samples.length < 2) return false;
    var xRange = graphPhysicsSeriesRange(samples.map(function (point) { return point.x; }), true);
    var yRange = graphPhysicsSeriesRange(samples.map(function (point) { return point.y; }), true);
    if (!xRange || !yRange) return false;
    var ctx = frame.ctx, cssW = frame.cssW, cssH = frame.cssH;
    var left = cssW < 560 ? 54 : 68, right = 18, top = 36, bottom = 42;
    var plotW = cssW - left - right;
    var plotH = cssH - top - bottom;
    function px(x) { return left + (x - xRange.min) / (xRange.max - xRange.min) * plotW; }
    function py(y) { return top + (yRange.max - y) / (yRange.max - yRange.min) * plotH; }

    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = graphCss('--card', '#fff');
    ctx.fillRect(0, 0, cssW, cssH);

    var border = graphCss('--border', '#e5e7eb');
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    var xStep = xRange.step, yStep = yRange.step;
    var eps = 1e-9;
    var gxStart = Math.ceil(xRange.min / xStep - eps) * xStep;
    for (var gx = gxStart; gx <= xRange.max + xStep * eps; gx += xStep) {
      var gxx = px(gx);
      ctx.beginPath(); ctx.moveTo(gxx, top); ctx.lineTo(gxx, top + plotH); ctx.stroke();
    }
    var gyStart = Math.ceil(yRange.min / yStep - eps) * yStep;
    for (var gy = gyStart; gy <= yRange.max + yStep * eps; gy += yStep) {
      var gyy = py(gy);
      ctx.beginPath(); ctx.moveTo(left, gyy); ctx.lineTo(left + plotW, gyy); ctx.stroke();
    }

    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var axisColor = graphCss('--text-soft', '#5d6f71');
    ctx.strokeStyle = axisColor;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px(0), top); ctx.lineTo(px(0), top + plotH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(left, py(0)); ctx.lineTo(left + plotW, py(0)); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px(0) - 4, top + 7); ctx.lineTo(px(0), top + 1); ctx.lineTo(px(0) + 4, top + 7);
    ctx.fillStyle = axisColor; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(left + plotW - 7, py(0) - 4); ctx.lineTo(left + plotW - 1, py(0)); ctx.lineTo(left + plotW - 7, py(0) + 4);
    ctx.fill();

    ctx.fillStyle = axisColor;
    ctx.font = canvasType(10);
    ctx.textAlign = 'center';
    for (var tx = gxStart; tx <= xRange.max + xStep * eps; tx += xStep) {
      var txx = px(tx);
      if (txx < left + 7 || txx > left + plotW - 5) continue;
      ctx.fillText(graphTickNumber(tx, xStep), txx, top + plotH + 16);
    }
    ctx.textAlign = 'right';
    for (var ty = gyStart; ty <= yRange.max + yStep * eps; ty += yStep) {
      var tyy = py(ty);
      if (tyy < top + 9 || tyy > top + plotH - 5) continue;
      ctx.fillText(graphTickNumber(ty, yStep), left - 8, tyy + 4);
    }
    ctx.textAlign = 'left';
    ctx.font = canvasType(11);
    ctx.fillStyle = axisColor;
    ctx.fillText(spec.yAxis, 8, 18);
    ctx.textAlign = 'center';
    ctx.fillText(spec.xAxis, left + plotW / 2, cssH - 11);

    ctx.strokeStyle = primary;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px(samples[0].x), py(samples[0].y));
    samples.forEach(function (point) { ctx.lineTo(px(point.x), py(point.y)); });
    ctx.stroke();

    var last = samples[samples.length - 1];
    ctx.beginPath();
    ctx.arc(px(last.x), py(last.y), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = signal;
    ctx.fill();

    GRAPH_VIEW = {
      xmin: xRange.min, xmax: xRange.max, ymin: yRange.min, ymax: yRange.max,
      left: left, top: top, plotW: plotW, plotH: plotH,
      px: px, py: py, xStep: xStep, yStep: yStep
    };
    GRAPH_PHYS_SPEC = spec;
    GRAPH_POINTS = [];
    GRAPH_MODEL = null;
    return true;
  }

  function graphPhysicsPrettyExpr(expr) {
    var sup = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
    return String(expr || '').replace(/\^(-?\d+)/g, function (match, digits) {
      return digits.split('').map(function (char) { return sup[char] || char; }).join('');
    });
  }

  function graphPhysicsCustomYLabel(expr) {
    var compact = String(expr || '').replace(/\s+/g, '').toLowerCase();
    if (compact === 'x/t') return 'y = x/t（平均速度）';
    if (compact === 'v/t') return 'y = v/t（平均加速度）';
    if (compact === 'v^2') return 'y = v²';
    if (compact === 'x') return 'x(t)';
    if (compact === 'v') return 'v(t)';
    if (compact === 'a') return 'a(t)';
    return '纵轴末值 y(t)';
  }

  function graphPhysicsCustomYUnit(expr) {
    var compact = String(expr || '').replace(/\s+/g, '').toLowerCase();
    if (compact === 'x/t' || compact === 'v') return 'm/s';
    if (compact === 'v/t' || compact === 'a') return 'm/s²';
    if (compact === 'v^2') return 'm²/s²';
    if (compact === 'x') return 'm';
    return '';
  }

  function drawPhysicsGraph() {
    var type = PHYSICS_GRAPH_TYPE;
    var meta = graphPhysicsMeta();
    var values = [
      physicsGraphValue('graphPhysA'),
      physicsGraphValue('graphPhysB'),
      physicsGraphValue('graphPhysC')
    ];
    PHYSICS_GRAPH_STATE[type] = values.slice(0, meta.fields.length);
    var v0, a, tmax, xmax, f0, k, emf, r, imax, area, endValue, avgValue, info, stats;

    if (type === 'custom') {
      v0 = values[0]; a = values[1]; tmax = values[2];
      if (!isFinite(v0) || !isFinite(a) || !isFinite(tmax) || tmax <= 0) {
        physicsGraphError('自由轴参数无效：初速度、加速度需为实数，时间上限需大于 0。');
        return;
      }
      var customConfig = graphPhysicsCustomConfig();
      var customSteps = 720;
      var customSamples = [];
      for (var ci = 0; ci <= customSteps; ci++) {
        var ct = tmax * ci / customSteps;
        var cx = v0 * ct + 0.5 * a * ct * ct;
        var cv = v0 + a * ct;
        var customVars = {
          t: ct, x: cx, v: cv, a: a, v0: v0, x0: 0, tmax: tmax,
          T: ct, X: cx, V: cv, A: a, V0: v0, X0: 0, Tmax: tmax
        };
        var axisValue = customConfig.xVar === 'x' ? cx : customConfig.xVar === 'v' ? cv : ct;
        customSamples.push({
          x: axisValue,
          y: graphPhysicsEvalExpression(customConfig.yExpr, customVars)
        });
      }
      var customXAxis = graphPhysicsCustomXAxis(customConfig.xVar);
      var customExprDisplay = graphPhysicsPrettyExpr(customConfig.yExpr);
      if (!drawPhysicsCustomGraph({
        samples: customSamples,
        xAxis: customXAxis,
        yAxis: 'y = ' + customExprDisplay
      })) {
        physicsGraphError('自由轴表达式无法绘制：请检查变量名、括号和分母是否为 0；可用 t、x、v、a、v0。');
        return;
      }
      var customXEnd = v0 * tmax + 0.5 * a * tmax * tmax;
      var customVEnd = v0 + a * tmax;
      var customVarsEnd = {
        t: tmax, x: customXEnd, v: customVEnd, a: a, v0: v0, x0: 0, tmax: tmax,
        T: tmax, X: customXEnd, V: customVEnd, A: a, V0: v0, X0: 0, Tmax: tmax
      };
      var customYEnd = graphPhysicsEvalExpression(customConfig.yExpr, customVarsEnd);
      var customYUnit = graphPhysicsCustomYUnit(customConfig.yExpr);
      physicsGraphStats([
        { value: calcFmt(customXEnd) + ' m', label: '位移 x(t)' },
        { value: calcFmt(customVEnd) + ' m/s', label: '末速度 v(t)' },
        { value: isFinite(customYEnd) ? calcFmt(customYEnd) + (customYUnit ? ' ' + customYUnit : '') : '—', label: graphPhysicsCustomYLabel(customConfig.yExpr) }
      ]);
      var customInfo = '自由轴：横轴 ' + customXAxis + '，纵轴 y = ' + customExprDisplay +
        '，t ∈ [0, ' + calcFmt(tmax) + ']；x(t) = v₀t + ½at²，v(t) = v₀ + at。';
      if (customConfig.xVar !== 't') {
        customInfo += ' 横轴不是时间，曲线按 t 采样后投影到横轴上，是参数曲线，不是 y=f(x) 的解析式。';
      }
      $('#graphInfo').textContent = customInfo;
      return;
    }

    if (type === 'xt' || type === 'vt') {
      v0 = values[0]; a = values[1]; tmax = values[2];
      if (!isFinite(v0) || !isFinite(a) || !isFinite(tmax) || tmax <= 0) {
        physicsGraphError(meta.label + ' 参数无效：初速度、加速度需为实数，时间上限需大于 0。');
        return;
      }
      if (type === 'xt') {
        if (!drawPhysicsLineGraph({
          xMax: tmax,
          f: function (t) { return v0 * t + 0.5 * a * t * t; },
          fill: false,
          xAxis: 't / s',
          yAxis: 'x / m',
          slopeText: '切线斜率 = v(t)'
        })) return;
        var xEnd = v0 * tmax + 0.5 * a * tmax * tmax;
        var vEndXt = v0 + a * tmax;
        var avgV = xEnd / tmax;
        physicsGraphStats([
          { value: calcFmt(xEnd) + ' m', label: '位移 Δx' },
          { value: calcFmt(vEndXt) + ' m/s', label: '末速度 v(t)' },
          { value: calcFmt(avgV) + ' m/s', label: '平均速度' }
        ]);
        var terms = [];
        if (v0 !== 0) terms.push((v0 > 0 ? '' : '−') + calcFmt(Math.abs(v0)) + 't');
        if (a !== 0) {
          var aSign = terms.length === 0 ? (a > 0 ? '' : '−') : (a > 0 ? '+' : '−');
          terms.push(aSign + calcFmt(Math.abs(a / 2)) + 't²');
        }
        var expr = terms.length ? terms[0] + (terms.length > 1 ? ' ' + terms[1].replace(/^([+−])/, '$1 ') : '') : '0';
        info = 'x = v₀t + ½at² = ' + expr + '，t ∈ [0, ' + calcFmt(tmax) + ']；位移 Δx = ' +
          calcFmt(xEnd) + ' m，末速度 v(' + calcFmt(tmax) + ') = ' + calcFmt(vEndXt) + ' m/s。';
        $('#graphInfo').textContent = info;
        return;
      }
      if (!drawPhysicsLineGraph({
        xMax: tmax,
        f: function (t) { return v0 + a * t; },
        fill: true,
        xAxis: 't / s',
        yAxis: 'v / (m·s⁻¹)',
        slopeText: '斜率 = ' + calcFmt(a) + ' m/s²'
      })) return;
      area = v0 * tmax + 0.5 * a * tmax * tmax;
      endValue = v0 + a * tmax;
      physicsGraphStats([
        { value: calcFmt(a) + ' m/s²', label: '加速度（斜率）' },
        { value: calcFmt(area) + ' m', label: '位移（有向面积）' },
        { value: calcFmt(endValue) + ' m/s', label: '末速度 v(t)' }
      ]);
      var aPart = a === 0 ? '' : (a > 0 ? ' + ' : ' − ') + calcFmt(Math.abs(a)) + 't';
      $('#graphInfo').textContent = 'v = v₀ + at = ' + calcFmt(v0) + aPart + '，t ∈ [0, ' + calcFmt(tmax) + ']；v(' +
        calcFmt(tmax) + ') = ' + calcFmt(endValue) + ' m/s，位移 ' + calcFmt(area) + ' m。';
      return;
    }

    if (type === 'at') {
      a = values[0]; tmax = values[1];
      if (!isFinite(a) || !isFinite(tmax) || tmax <= 0) {
        physicsGraphError('a-t 参数无效：加速度需为实数，时间上限需大于 0。');
        return;
      }
      if (!drawPhysicsLineGraph({
        xMax: tmax,
        f: function () { return a; },
        fill: true,
        xAxis: 't / s',
        yAxis: 'a / (m·s⁻²)',
        slopeText: 'a = ' + calcFmt(a) + ' m/s²'
      })) return;
      area = a * tmax;
      physicsGraphStats([
        { value: calcFmt(a) + ' m/s²', label: '加速度 a' },
        { value: calcFmt(area) + ' m/s', label: '速度变化 Δv（面积）' }
      ]);
      $('#graphInfo').textContent = 'a = ' + calcFmt(a) + ' m/s²，t ∈ [0, ' + calcFmt(tmax) + ']；面积 Δv = ' +
        calcFmt(area) + ' m/s。';
      return;
    }

    if (type === 'fx') {
      f0 = values[0]; k = values[1]; xmax = values[2];
      if (!isFinite(f0) || !isFinite(k) || !isFinite(xmax) || xmax <= 0) {
        physicsGraphError('F-x 参数无效：F₀、k 需为实数，位移上限需大于 0。');
        return;
      }
      if (!drawPhysicsLineGraph({
        xMax: xmax,
        f: function (x) { return f0 + k * x; },
        fill: true,
        xAxis: 'x / m',
        yAxis: 'F / N',
        slopeText: '斜率 = k = ' + calcFmt(k) + ' N/m'
      })) return;
      area = f0 * xmax + 0.5 * k * xmax * xmax;
      endValue = f0 + k * xmax;
      avgValue = f0 + 0.5 * k * xmax;
      physicsGraphStats([
        { value: calcFmt(area) + ' J', label: '功 W（有向面积）' },
        { value: calcFmt(avgValue) + ' N', label: '平均力' },
        { value: calcFmt(endValue) + ' N', label: '末力 F(x)' }
      ]);
      $('#graphInfo').textContent = 'F = F₀ + kx = ' + calcFmt(f0) + (k === 0 ? '' : (k > 0 ? ' + ' : ' − ') + calcFmt(Math.abs(k)) + 'x') +
        '，x ∈ [0, ' + calcFmt(xmax) + ']；功 W = ' + calcFmt(area) + ' J，末力 ' + calcFmt(endValue) + ' N。';
      return;
    }

    if (type === 'ft') {
      f0 = values[0]; k = values[1]; tmax = values[2];
      if (!isFinite(f0) || !isFinite(k) || !isFinite(tmax) || tmax <= 0) {
        physicsGraphError('F-t 参数无效：F₀、k 需为实数，时间上限需大于 0。');
        return;
      }
      if (!drawPhysicsLineGraph({
        xMax: tmax,
        f: function (t) { return f0 + k * t; },
        fill: true,
        xAxis: 't / s',
        yAxis: 'F / N',
        slopeText: '斜率 = k = ' + calcFmt(k) + ' N/s'
      })) return;
      area = f0 * tmax + 0.5 * k * tmax * tmax;
      endValue = f0 + k * tmax;
      avgValue = f0 + 0.5 * k * tmax;
      physicsGraphStats([
        { value: calcFmt(area) + ' N·s', label: '冲量 I（有向面积）' },
        { value: calcFmt(avgValue) + ' N', label: '平均力' },
        { value: calcFmt(endValue) + ' N', label: '末力 F(t)' }
      ]);
      $('#graphInfo').textContent = 'F = F₀ + kt = ' + calcFmt(f0) + (k === 0 ? '' : (k > 0 ? ' + ' : ' − ') + calcFmt(Math.abs(k)) + 't') +
        '，t ∈ [0, ' + calcFmt(tmax) + ']；冲量 I = ' + calcFmt(area) + ' N·s，末力 ' + calcFmt(endValue) + ' N。';
      return;
    }

    if (type === 'ui') {
      emf = values[0]; r = values[1]; imax = values[2];
      if (!isFinite(emf) || !isFinite(r) || !isFinite(imax) || r < 0 || imax <= 0) {
        physicsGraphError('U-I 参数无效：电动势、内阻需为实数，内阻不能为负，电流上限需大于 0。');
        return;
      }
      if (!drawPhysicsLineGraph({
        xMax: imax,
        f: function (i) { return emf - r * i; },
        fill: false,
        xAxis: 'I / A',
        yAxis: 'U / V',
        slopeText: r === 0 ? '斜率 = 0' : '斜率 = −r = ' + calcFmt(-r) + ' Ω'
      })) return;
      var uEnd = emf - r * imax;
      var isc = r > 0 ? calcFmt(emf / r) + ' A' : '—';
      var overShort = r > 0 && imax > emf / r + 1e-9;
      physicsGraphStats([
        { value: calcFmt(emf) + ' V', label: '电动势 E（纵截距）' },
        { value: calcFmt(r) + ' Ω', label: '内阻 r（斜率绝对值）' },
        { value: isc, label: '短路电流 I（U=0）' }
      ]);
      $('#graphInfo').textContent = 'U = E − rI = ' + calcFmt(emf) + (r === 0 ? '' : ' − ' + calcFmt(r) + 'I') +
        '，I ∈ [0, ' + calcFmt(imax) + ']；U(' + calcFmt(imax) + ') = ' + calcFmt(uEnd) + ' V，短路电流 ' + isc + '。' +
        (overShort ? ' I > ' + calcFmt(emf / r) + ' A 已超过短路电流，属于数学外推，实际电源不能工作在该区间。' : '');
      return;
    }

    physicsGraphError('请选择一个物理图像类型。');
  }

  var GRAPH_BIO_MODEL_DEFS = {
    water: { note: '结合水比例偏高通常对应抗逆、休眠；自由水比例偏高通常对应代谢活跃。输入相对值即可，画布会自动归一化。' },
    enzyme: {
      title: '酶活性—温度模型', xLabel: '温度 / °C', yLabel: '相对活性 / %',
      a: ['最适温度 / °C', 37], b: ['温度半宽 / °C', 10], c: ['峰值活性 / %', 100],
      note: '钟形曲线表示温度对酶活性的影响：最适温度前升温加快，超过最适温度后酶逐渐失活；低温抑制但通常可恢复，高温变性不可逆。'
    },
    photo: {
      title: '光合速率—光强模型', xLabel: '光强 / 相对单位', yLabel: '光合速率',
      a: ['光饱和点', 1200], b: ['半饱和光强', 300], c: ['最大速率', 100],
      note: '光强增加先提高光合速率，达到光饱和点后受 CO₂ 浓度、酶量或叶绿体数量限制而趋于平台；曲线用于读饱和点与限制因素，不代表真实测定值。'
    },
    population: {
      title: '种群增长—Logistic 模型', xLabel: '时间 / 代', yLabel: '种群数量 N',
      a: ['内禀增长率 r', 0.8], b: ['环境容纳量 K', 100], c: ['时间上限 / 代', 20],
      note: '“S”形增长：早期近似指数增长，资源约束后增长放缓，最终趋近 K；K/2 附近增长速率最大。'
    },
    genetics: {
      title: '遗传分离—表现型比例', xLabel: '表现型类别', yLabel: '子代数量',
      a: ['子代总数', 16], b: ['模式：1=分离 3:1；2=自由组合 9:3:3:1', 1], c: ['', 0],
      note: '分离定律的典型测交/自交比例与自由组合的 9:3:3:1 是模型化比例；实际子代数量有抽样波动，不能把少量个体比例当成必然。'
    },
    ecosystem: {
      title: '能量流动—营养级模型', xLabel: '营养级', yLabel: '能量 / 相对值',
      a: ['生产者能量', 10000], b: ['传递效率 / %', 15], c: ['营养级数', 4],
      note: '能量沿营养级逐级递减，传递效率通常按 10%–20% 处理；数量金字塔与能量金字塔不一定同形。'
    }
  };

  var GRAPH_CHEM_MODEL_DEFS = {
    micro: { note: '用粒子排布区分宏观状态：气体分子间距大、运动自由；溶液中有正负离子；晶体按晶格规则排列。' },
    ionic: {
      title: '离子反应—沉淀生成示意', xLabel: '反应进程', yLabel: '粒子数量',
      a: ['Ag⁺ 数量', 12], b: ['Cl⁻ 数量', 8], c: ['旁观离子数量', 6],
      note: 'Ag⁺ + Cl⁻ → AgCl↓：按最小数量关系生成沉淀，剩余离子与旁观离子留在溶液中；示意不表示真实尺度。'
    },
    types: {
      title: '四种基本反应类型', xLabel: '', yLabel: '',
      a: ['', 0], b: ['', 0], c: ['', 0],
      note: '化合、分解、置换、复分解是按反应物/生成物关系分类；复分解发生条件是有沉淀、气体或弱电解质生成。'
    },
    network: {
      title: '物质类别—反应网络', xLabel: '', yLabel: '',
      a: ['', 0], b: ['', 0], c: ['', 0],
      note: '金属/非金属单质 → 氧化物 → 酸或碱 → 盐，是高中无机反应网络的骨架；箭头表示常见转化方向，不是唯一路径。'
    },
    energy: {
      title: '反应能量—活化能模型', xLabel: '反应进程', yLabel: '能量',
      a: ['反应物能量', 60], b: ['生成物能量', 30], c: ['活化能', 40],
      note: '正反应活化能是反应物到过渡态的能垒；ΔH 只看始末态。催化剂降低活化能，不改变 ΔH。'
    },
    equilibrium: {
      title: '化学平衡—速率趋近模型', xLabel: '时间', yLabel: '反应速率',
      a: ['正反应速率系数', 2], b: ['逆反应速率系数', 1], c: ['时间上限', 10],
      note: '正、逆反应速率随时间接近并达到动态平衡；平衡不是“反应停止”，改变浓度、温度或压强会使平衡移动。'
    },
    titration: {
      title: '强酸—强碱滴定曲线', xLabel: '加入碱体积 / mL', yLabel: 'pH',
      a: ['酸浓度 / mol·L⁻¹', 1], b: ['碱浓度 / mol·L⁻¹', 1], c: ['滴定体积 / mL', 25],
      note: '强酸强碱滴定在等当点附近出现 pH 突跃；指示剂选择要看突跃范围，不能只看终点颜色。'
    },
    solubility: {
      title: '固体溶解度曲线', xLabel: '温度 / °C', yLabel: '溶解度 / g·100g⁻¹水',
      a: ['温度 / °C', 60], b: ['加入溶质 / g', 60], c: ['', 0],
      note: 'KNO₃ 溶解度随温度升高迅速增大，NaCl 受温度影响很小；曲线上的点是饱和状态，上方为过饱和会析出晶体，下方为不饱和。'
    },
    electrochem: {
      title: '原电池—电子流向示意', xLabel: '', yLabel: '',
      a: ['电流 / A', 1], b: ['时间 / s', 10], c: ['摩尔质量 / g·mol⁻¹', 65],
      note: '原电池把化学能转化为电能：负极氧化、正极还原，电子经外电路由负极流向正极；盐桥维持电荷平衡。'
    },
    particle: {
      note: '选择元素和粒子状态，观察核电荷数、电子层排布与最外层电子数；勾选水合离子后，中央离子周围用定向水分子表示水合作用。过渡金属的电子排布只作高中阶段的简化示意。'
    },
    classify: {
      note: '树状分类按组成层次逐级划分；交叉分类从不同标准同时给同一物质命名。氧化物、盐的细分和特殊物质是选择题高频易错点。'
    }
  };

  var CHEM_ELEMENT_DATA = {
    H:  { name: '氢', z: 1,  shells: [1] },
    He: { name: '氦', z: 2,  shells: [2] },
    Li: { name: '锂', z: 3,  shells: [2, 1] },
    Be: { name: '铍', z: 4,  shells: [2, 2] },
    B:  { name: '硼', z: 5,  shells: [2, 3] },
    C:  { name: '碳', z: 6,  shells: [2, 4] },
    N:  { name: '氮', z: 7,  shells: [2, 5] },
    O:  { name: '氧', z: 8,  shells: [2, 6] },
    F:  { name: '氟', z: 9,  shells: [2, 7] },
    Ne: { name: '氖', z: 10, shells: [2, 8] },
    Na: { name: '钠', z: 11, shells: [2, 8, 1] },
    Mg: { name: '镁', z: 12, shells: [2, 8, 2] },
    Al: { name: '铝', z: 13, shells: [2, 8, 3] },
    Si: { name: '硅', z: 14, shells: [2, 8, 4] },
    P:  { name: '磷', z: 15, shells: [2, 8, 5] },
    S:  { name: '硫', z: 16, shells: [2, 8, 6] },
    Cl: { name: '氯', z: 17, shells: [2, 8, 7] },
    Ar: { name: '氩', z: 18, shells: [2, 8, 8] },
    K:  { name: '钾', z: 19, shells: [2, 8, 8, 1] },
    Ca: { name: '钙', z: 20, shells: [2, 8, 8, 2] },
    Cr: { name: '铬', z: 24, shells: [2, 8, 13, 1] },
    Mn: { name: '锰', z: 25, shells: [2, 8, 13, 2] },
    Fe: { name: '铁', z: 26, shells: [2, 8, 14, 2] },
    Ni: { name: '镍', z: 28, shells: [2, 8, 16, 2] },
    Cu: { name: '铜', z: 29, shells: [2, 8, 18, 1] },
    Zn: { name: '锌', z: 30, shells: [2, 8, 18, 2] },
    As: { name: '砷', z: 33, shells: [2, 8, 18, 5] },
    Se: { name: '硒', z: 34, shells: [2, 8, 18, 6] },
    Br: { name: '溴', z: 35, shells: [2, 8, 18, 7] },
    Rb: { name: '铷', z: 37, shells: [2, 8, 18, 8, 1] },
    Sr: { name: '锶', z: 38, shells: [2, 8, 18, 8, 2] },
    Ag: { name: '银', z: 47, shells: [2, 8, 18, 18, 1] },
    Sn: { name: '锡', z: 50, shells: [2, 8, 18, 18, 4] },
    I:  { name: '碘', z: 53, shells: [2, 8, 18, 18, 7] },
    Cs: { name: '铯', z: 55, shells: [2, 8, 18, 18, 8, 1] },
    Ba: { name: '钡', z: 56, shells: [2, 8, 18, 18, 8, 2] },
    Hg: { name: '汞', z: 80, shells: [2, 8, 18, 32, 18, 2] },
    Pb: { name: '铅', z: 82, shells: [2, 8, 18, 32, 18, 4] }
  };

  var CHEM_SOLUBILITY_ROWS = [
    { key: 'H', label: 'H⁺' },
    { key: 'K', label: 'K⁺' },
    { key: 'Na', label: 'Na⁺' },
    { key: 'NH4', label: 'NH₄⁺' },
    { key: 'Ba', label: 'Ba²⁺' },
    { key: 'Ca', label: 'Ca²⁺' },
    { key: 'Mg', label: 'Mg²⁺' },
    { key: 'Al', label: 'Al³⁺' },
    { key: 'Fe2', label: 'Fe²⁺' },
    { key: 'Fe3', label: 'Fe³⁺' },
    { key: 'Cu', label: 'Cu²⁺' },
    { key: 'Ag', label: 'Ag⁺' }
  ];
  var CHEM_SOLUBILITY_COLS = [
    { key: 'OH', label: 'OH⁻' },
    { key: 'NO3', label: 'NO₃⁻' },
    { key: 'Cl', label: 'Cl⁻' },
    { key: 'SO4', label: 'SO₄²⁻' },
    { key: 'CO3', label: 'CO₃²⁻' },
    { key: 'HCO3', label: 'HCO₃⁻' }
  ];
  var CHEM_SOLUBILITY = {
    H:   ['溶', '溶', '溶', '溶', '—', '—'],
    K:   ['溶', '溶', '溶', '溶', '溶', '溶'],
    Na:  ['溶', '溶', '溶', '溶', '溶', '溶'],
    NH4: ['溶', '溶', '溶', '溶', '溶', '溶'],
    Ba:  ['溶', '溶', '溶', '不', '不', '溶'],
    Ca:  ['微', '溶', '溶', '微', '不', '溶'],
    Mg:  ['不', '溶', '溶', '溶', '微', '溶'],
    Al:  ['不', '溶', '溶', '溶', '—', '—'],
    Fe2: ['不', '溶', '溶', '溶', '不', '—'],
    Fe3: ['不', '溶', '溶', '溶', '—', '—'],
    Cu:  ['不', '溶', '溶', '溶', '不', '—'],
    Ag:  ['不', '溶', '不', '微', '不', '—']
  };

  function graphChemIonShells(shells, state, charge) {
    var result = shells.slice();
    var count = Math.max(0, Math.min(3, Math.round(charge || 1)));
    if (state === 'cation') {
      while (count > 0 && result.length) {
        var last = result.length - 1;
        if (result[last] > 0) {
          result[last]--;
          count--;
        }
        if (result[last] === 0) result.pop();
        if (!result.length) break;
      }
    } else if (state === 'anion') {
      while (count > 0) {
        if (!result.length) result.push(0);
        var outer = result.length - 1;
        if (result[outer] < 8) {
          result[outer]++;
          count--;
        } else {
          result.push(1);
          count--;
        }
      }
    }
    return result.filter(function (value) { return value > 0; });
  }

  function graphChemIonLabel(element, state, charge) {
    if (state === 'atom') return element;
    var sign = state === 'cation' ? '＋' : '－';
    var n = Math.max(1, Math.min(3, Math.round(charge || 1)));
    return element + (n > 1 ? n : '') + sign;
  }

  function renderChemReference() {
    var wrap = $('#graphChemSolubilityTable');
    if (!wrap) return;
    var statusClass = function (value) {
      return value === '不' ? 'is-insoluble' : value === '微' ? 'is-slight' : value === '溶' ? 'is-soluble' : 'is-none';
    };
    var html = '<table class="chem-solubility-table"><thead><tr><th class="chem-ion-head">阳离子 \\ 阴离子</th>';
    CHEM_SOLUBILITY_COLS.forEach(function (col) { html += '<th>' + col.label + '</th>'; });
    html += '</tr></thead><tbody>';
    CHEM_SOLUBILITY_ROWS.forEach(function (row) {
      var values = CHEM_SOLUBILITY[row.key] || [];
      html += '<tr><th class="chem-ion-row">' + row.label + '</th>';
      CHEM_SOLUBILITY_COLS.forEach(function (col, index) {
        var value = values[index] || '—';
        html += '<td class="' + statusClass(value) + '">' + value + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    wrap.innerHTML = html;
  }

  function graphChartNum(value, digits) {
    if (!isFinite(value)) return '—';
    var digitsN = digits === undefined ? 2 : digits;
    if (Math.abs(value) >= 1000) {
      if (Math.abs(value) >= 1000000) return (value / 1000000).toFixed(1) + 'M';
      return (value / 1000).toFixed(1) + 'k';
    }
    return graphFriendlyNumber(value, digitsN);
  }

  function graphFriendlyNumber(value, digits, allowFraction) {
    if (!isFinite(value)) return '—';
    var abs = Math.abs(value);
    if (abs >= 1000) return graphChartNum(value, digits);
    if (allowFraction !== false) {
      var fraction = graphFractionText(value, 4);
      if (fraction !== null && abs < 12) return fraction;
    }
    var digitsN = digits === undefined ? 2 : digits;
    return Number(value.toFixed(digitsN)).toString();
  }

  function graphChartFrame(ctx, cssW, cssH, cfg) {
    var left = cssW < 560 ? 48 : 58;
    var right = 18;
    var top = 54;
    var bottom = 44;
    var plotW = Math.max(70, cssW - left - right);
    var plotH = Math.max(80, cssH - top - bottom);
    var xmin = cfg.xmin, xmax = cfg.xmax, ymin = cfg.ymin, ymax = cfg.ymax;
    if (!(xmax > xmin)) xmax = xmin + 1;
    if (!(ymax > ymin)) ymax = ymin + 1;
    var px = function (x) { return left + (x - xmin) / (xmax - xmin) * plotW; };
    var py = function (y) { return top + plotH - (y - ymin) / (ymax - ymin) * plotH; };
    var border = graphCss('--border', '#e5e7eb');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    var grid = graphCss('--grid', 'rgba(20,40,38,.08)');
    var xStep = graphNiceStep(xmax - xmin, 5);
    var yStep = graphNiceStep(ymax - ymin, 4);
    var xTicks = [];
    var yTicks = [];
    for (var tx = Math.ceil(xmin / xStep - 1e-9) * xStep; tx <= xmax + xStep * 1e-9; tx += xStep) xTicks.push(tx);
    for (var ty = Math.ceil(ymin / yStep - 1e-9) * yStep; ty <= ymax + yStep * 1e-9; ty += yStep) yTicks.push(ty);
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    xTicks.forEach(function (x) {
      var xx = px(x);
      ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, top + plotH); ctx.stroke();
    });
    yTicks.forEach(function (y) {
      var yy = py(y);
      ctx.beginPath(); ctx.moveTo(left, yy); ctx.lineTo(left + plotW, yy); ctx.stroke();
    });
    ctx.strokeStyle = border;
    ctx.strokeRect(left, top, plotW, plotH);
    ctx.fillStyle = text;
    ctx.textAlign = 'left';
    ctx.font = canvasType(14, 600);
    ctx.fillText(cfg.title || '', left, 28);
    if (cfg.subtitle) {
      ctx.fillStyle = soft;
      ctx.font = canvasType(11);
      ctx.fillText(cfg.subtitle, left, 44);
    }
    ctx.fillStyle = soft;
    ctx.font = canvasType(10);
    ctx.textAlign = 'center';
    xTicks.forEach(function (x) {
      var xx = px(x);
      if (xx < left + 6 || xx > left + plotW - 6) return;
      ctx.fillText(graphFriendlyNumber(x), xx, top + plotH + 16);
    });
    ctx.textAlign = 'right';
    yTicks.forEach(function (y) {
      var yy = py(y);
      if (yy < top + 9 || yy > top + plotH - 5) return;
      ctx.fillText(graphFriendlyNumber(y), left - 8, yy + 4);
    });
    if (cfg.xLabel) {
      ctx.textAlign = 'center';
      ctx.fillStyle = soft;
      ctx.font = canvasType(10);
      ctx.fillText(cfg.xLabel, left + plotW / 2, cssH - 8);
    }
    if (cfg.yLabel) {
      ctx.save();
      ctx.translate(13, top + plotH / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center';
      ctx.fillText(cfg.yLabel, 0, 0);
      ctx.restore();
    }
    return { left: left, top: top, plotW: plotW, plotH: plotH, px: px, py: py, xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax };
  }

  function graphChartCurve(ctx, frame, fn, color, width) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2.2;
    ctx.beginPath();
    var started = false;
    for (var i = 0; i <= 220; i++) {
      var x = frame.xmin + (frame.xmax - frame.xmin) * i / 220;
      var y = fn(x);
      if (!isFinite(y)) { started = false; continue; }
      var sx = frame.px(x), sy = frame.py(y);
      if (!started) { ctx.moveTo(sx, sy); started = true; }
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function graphChartDot(ctx, frame, x, y, color, radius) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(frame.px(x), frame.py(y), radius || 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function graphChartInteraction(frame, points) {
    GRAPH_VIEW = {
      xmin: frame.xmin, xmax: frame.xmax, ymin: frame.ymin, ymax: frame.ymax,
      left: frame.left, top: frame.top, plotW: frame.plotW, plotH: frame.plotH,
      px: frame.px, py: frame.py
    };
    GRAPH_POINTS = (points || []).filter(function (point) {
      return isFinite(point.x) && isFinite(point.y);
    });
    GRAPH_MODEL = null;
  }

  function graphDrawInteractivePoints(ctx) {
    if (!GRAPH_VIEW || !GRAPH_POINTS.length) return;
    var signal = graphCss('--signal', '#c6533f');
    var card = graphCss('--card', '#fff');
    var soft = graphCss('--text-soft', '#5d6f71');
    GRAPH_POINTS.forEach(function (point) {
      var sx = GRAPH_VIEW.px(point.x);
      var sy = GRAPH_VIEW.py(point.y);
      if (sx < GRAPH_VIEW.left - 10 || sx > GRAPH_VIEW.left + GRAPH_VIEW.plotW + 10 ||
          sy < GRAPH_VIEW.top - 10 || sy > GRAPH_VIEW.top + GRAPH_VIEW.plotH + 10) return;
      var isPhysics = GRAPH_MODEL_VIEW === 'physics';
      ctx.fillStyle = card;
      ctx.beginPath(); ctx.arc(sx, sy, isPhysics ? 10 : 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = signal;
      ctx.globalAlpha = isPhysics ? 0.22 : 0.14;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, sy, isPhysics ? 13 : 10, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = signal;
      ctx.beginPath(); ctx.arc(sx, sy, isPhysics ? 6.2 : 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = card; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(sx, sy, isPhysics ? 6.2 : 5.5, 0, Math.PI * 2); ctx.stroke();
      if (point.label) {
        var label = point.label;
        if (isPhysics) label += ' (' + graphFriendlyNumber(point.x, 2, false) + ', ' + graphFriendlyNumber(point.y, 2, false) + ')';
        ctx.fillStyle = soft; ctx.font = canvasType(10);
        var atRight = sx > GRAPH_VIEW.left + GRAPH_VIEW.plotW - 58;
        ctx.textAlign = atRight ? 'right' : 'left';
        var tx = atRight ? sx - 11 : sx + 11;
        var ly = sy - 11;
        if (ly < GRAPH_VIEW.top + 10) ly = sy + 18;
        ctx.fillText(label, tx, ly);
      }
    });
  }

  function graphBioCurrentModel() {
    var active = $('#graphBioModels .chip.active');
    var model = active ? active.dataset.bioModel : 'water';
    return GRAPH_BIO_MODEL_DEFS[model] ? model : 'water';
  }

  function graphBioSyncFields() {
    var model = graphBioCurrentModel();
    var def = GRAPH_BIO_MODEL_DEFS[model];
    var water = $('#graphBioWaterFields');
    var chart = $('#graphBioChartFields');
    var presets = $('#graphBioWaterPresets');
    if (water) water.hidden = model !== 'water';
    if (chart) chart.hidden = model === 'water';
    if (presets) presets.hidden = model !== 'water';
    if (model !== 'water') {
      var A = $('#graphBioA'), B = $('#graphBioB'), C = $('#graphBioC');
      if (A) A.value = def.a[1];
      if (B) B.value = def.b[1];
      if (C) C.value = def.c[1];
      if ($('#graphBioLabelA')) $('#graphBioLabelA').textContent = def.a[0];
      if ($('#graphBioLabelB')) $('#graphBioLabelB').textContent = def.b[0];
      if ($('#graphBioLabelC')) $('#graphBioLabelC').textContent = def.c[0];
      if ($('#graphBioFieldC')) $('#graphBioFieldC').hidden = !def.c[0];
    }
    var note = $('#graphBioNote');
    if (note) note.textContent = def.note;
    var tip = $('#graphBioDragTip');
    if (tip) tip.hidden = model === 'water';
  }

  function graphBioSetModel(model) {
    $$('#graphBioModels .chip').forEach(function (chip) {
      var active = chip.dataset.bioModel === model;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    graphBioSyncFields();
    drawGraph();
  }

  function graphChemCurrentModel() {
    var select = $('#graphChemModel');
    return select && GRAPH_CHEM_MODEL_DEFS[select.value] ? select.value : 'micro';
  }

  function graphChemSolubility(salt, t) {
    var T = Math.max(0, Math.min(100, t));
    return salt === 'nacl' ? 35.7 + 0.042 * T : 13.3 + 0.561 * T + 0.01766 * T * T;
  }

  function graphChemSolubilityTemp(salt, s) {
    if (!(s > 0)) return 0;
    if (salt === 'nacl') {
      var tn = (s - 35.7) / 0.042;
      return tn >= 0 && tn <= 100 ? tn : null;
    }
    var disc = 0.561 * 0.561 - 4 * 0.01766 * (13.3 - s);
    if (disc < 0) return null;
    var tk = (-0.561 + Math.sqrt(disc)) / (2 * 0.01766);
    return tk >= 0 && tk <= 100 ? tk : null;
  }

  function graphChemTitrationPh(acidV, acidC, baseC, v) {
    var kw = 1e-14;
    var diff = (acidV * acidC - v * baseC) / Math.max(1e-6, acidV + v);
    var mag = Math.sqrt(diff * diff + 4 * kw);
    var h = diff >= 0 ? (diff + mag) / 2 : (2 * kw) / (mag - diff);
    return Math.max(0, Math.min(14, -Math.log10(Math.max(1e-14, h))));
  }

  function graphChemIndicatorState(indicator, ph) {
    if (indicator === 'mo') {
      if (ph < 3.1) return { text: '红色', color: '#e4573f' };
      if (ph <= 4.4) return { text: '橙色', color: '#e79a2f' };
      return { text: '黄色', color: '#e2c341' };
    }
    if (indicator === 'pp') {
      if (ph < 8.2) return { text: '无色', color: '#eef2f5' };
      if (ph <= 10) return { text: '粉红', color: '#e987ad' };
      return { text: '红色', color: '#d4487f' };
    }
    return null;
  }

  function graphChemStopTimers() {
    if (GRAPH_CHEM_TITRATION_TIMER) { clearInterval(GRAPH_CHEM_TITRATION_TIMER); GRAPH_CHEM_TITRATION_TIMER = 0; }
    if (GRAPH_CHEM_TEMP_RAF) { cancelAnimationFrame(GRAPH_CHEM_TEMP_RAF); GRAPH_CHEM_TEMP_RAF = 0; }
    var play = $('#graphChemTitrationPlay');
    if (play) play.textContent = '自动滴定';
  }

  function graphChemEquationData(model) {
    if (model === 'ionic') {
      return {
        tag: '离子方程式',
        rows: [
          { label: '化学方程式', formula: 'AgNO₃(aq) + NaCl(aq) → AgCl↓ + NaNO₃(aq)', note: '按 1:1 生成沉淀。' },
          { label: '离子方程式', formula: 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)↓', note: 'Na⁺、NO₃⁻ 不参与反应，是旁观离子。' }
        ]
      };
    }
    if (model === 'types') {
      return {
        tag: '典型方程式',
        rows: [
          { label: '化合', formula: '2H₂ + O₂ —点燃→ 2H₂O', note: '多变一。' },
          { label: '分解', formula: '2H₂O₂ —MnO₂→ 2H₂O + O₂↑', note: '一变多。' },
          { label: '置换', formula: 'Zn + CuSO₄ → ZnSO₄ + Cu', note: '单质 + 化合物 → 新单质 + 新化合物。' },
          { label: '复分解', formula: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃', note: '交换成分，靠沉淀、气体或弱电解质推动。' }
        ]
      };
    }
    if (model === 'network') {
      return {
        tag: '转化方程式',
        rows: [
          { label: '金属 → 氧化物', formula: '4Na + O₂ → 2Na₂O', note: '钠在常温下缓慢氧化。' },
          { label: '氧化物 → 碱', formula: 'Na₂O + H₂O → 2NaOH', note: '碱性氧化物与水反应。' },
          { label: '碱 → 盐', formula: 'NaOH + HCl → NaCl + H₂O', note: '中和反应，也是复分解的一种。' },
          { label: '金属 → 盐', formula: '2Na + 2H₂O → 2NaOH + H₂↑', note: '活泼金属与水反应，体现还原性。' }
        ]
      };
    }
    if (model === 'energy') {
      var er = Number($('#graphChemA').value);
      var ep = Number($('#graphChemB').value);
      var ea = Number($('#graphChemC').value);
      if (!isFinite(er)) er = 0;
      if (!isFinite(ep)) ep = 0;
      if (!isFinite(ea)) ea = 0;
      var exothermic = ep < er;
      return {
        tag: '热化学方程式',
        rows: [
          {
            label: exothermic ? '放热示例' : '吸热示例',
            formula: exothermic ? '2H₂(g) + O₂(g) → 2H₂O(g)' : 'CaCO₃(s) → CaO(s) + CO₂(g)',
            note: 'ΔH = ' + (ep < er ? '−' : '+') + graphFriendlyNumber(Math.abs(ep - er)) + '（模型能量单位）；正反应活化能 Eₐ = ' + graphFriendlyNumber(Math.max(0, ea)) + '。'
          },
          { label: '催化剂', formula: '反应物 —催化剂→ 生成物', note: '只降低活化能，不改变始末态能量差 ΔH。' }
        ]
      };
    }
    if (model === 'equilibrium') {
      return {
        tag: '可逆反应',
        rows: [
          { label: '合成氨', formula: 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g)', note: 'ΔH < 0；升温向逆反应方向移动，加压向正反应方向移动。' },
          { label: '速率关系', formula: 'v正 = v逆 时达到平衡', note: '平衡是动态的，反应仍在进行。' }
        ]
      };
    }
    if (model === 'titration') {
      return {
        tag: '中和反应',
        rows: [
          { label: '化学方程式', formula: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)', note: '强酸强碱完全中和。' },
          { label: '离子方程式', formula: 'H⁺(aq) + OH⁻(aq) → H₂O(l)', note: 'Na⁺、Cl⁻ 为旁观离子；等当点 pH = 7。' }
        ]
      };
    }
    if (model === 'solubility') {
      return {
        tag: '溶解平衡',
        rows: [
          { label: 'KNO₃ 溶解', formula: 'KNO₃(s) ⇌ K⁺(aq) + NO₃⁻(aq)', note: '曲线上的点饱和；温度升高，KNO₃ 溶解度迅速增大。' },
          { label: 'NaCl 溶解', formula: 'NaCl(s) ⇌ Na⁺(aq) + Cl⁻(aq)', note: 'NaCl 溶解度受温度影响很小；曲线下方不饱和，上方会析出晶体。' }
        ]
      };
    }
    if (model === 'electrochem') {
      return {
        tag: '电极反应',
        rows: [
          { label: '负极（氧化）', formula: 'Zn(s) − 2e⁻ → Zn²⁺(aq)', note: '锌失去电子，作还原剂。' },
          { label: '正极（还原）', formula: 'Cu²⁺(aq) + 2e⁻ → Cu(s)', note: '铜离子得到电子，作氧化剂。' },
          { label: '总反应', formula: 'Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)', note: '电子经外电路由负极流向正极，盐桥维持电荷平衡。' }
        ]
      };
    }
    return null;
  }

  function graphChemRenderEquation(model) {
    var panel = $('#graphChemEquation');
    var body = $('#graphChemEquationBody');
    var tag = $('#graphChemEquationTag');
    if (!panel || !body || !tag) return;
    var data = graphChemEquationData(model);
    if (!data) {
      panel.hidden = true;
      body.innerHTML = '';
      return;
    }
    panel.hidden = false;
    tag.textContent = data.tag;
    body.innerHTML = data.rows.map(function (row) {
      return '<div class="graph-chem-equation-row"><span>' + resEsc(row.label) + '</span><b>' + resEsc(row.formula) + '</b><em>' + resEsc(row.note) + '</em></div>';
    }).join('');
  }

  function graphChemSyncFields() {
    var model = graphChemCurrentModel();
    var def = GRAPH_CHEM_MODEL_DEFS[model];
    var micro = $('#graphChemMicroFields');
    var particle = $('#graphChemParticleFields');
    var chart = $('#graphChemChartFields');
    if (micro) micro.hidden = model !== 'micro';
    if (particle) particle.hidden = model !== 'particle';
    if (chart) chart.hidden = model === 'micro' || model === 'particle' || model === 'types' || model === 'network' || model === 'classify';
    if (model !== 'micro' && model !== 'particle' && model !== 'classify' && def.a) {
      var A = $('#graphChemA'), B = $('#graphChemB'), C = $('#graphChemC');
      if (A) A.value = def.a[1];
      if (B) B.value = def.b[1];
      if (C) C.value = def.c[1];
      if ($('#graphChemLabelA')) $('#graphChemLabelA').textContent = def.a[0];
      if ($('#graphChemLabelB')) $('#graphChemLabelB').textContent = def.b[0];
      if ($('#graphChemLabelC')) $('#graphChemLabelC').textContent = def.c[0];
      if ($('#graphChemFieldC')) $('#graphChemFieldC').hidden = !def.c[0];
    }
    graphChemStopTimers();
    var solFields = $('#graphChemSolFields');
    var catField = $('#graphChemCatalystField');
    var titFields = $('#graphChemTitrationFields');
    if (solFields) solFields.hidden = model !== 'solubility';
    if (catField) catField.hidden = model !== 'energy';
    if (titFields) titFields.hidden = model !== 'titration';
    if (model === 'titration') {
      var vMax = Math.max(5, Math.abs(Number($('#graphChemC') ? $('#graphChemC').value : 25) || 25));
      var vRange = $('#graphChemTitrationV');
      if (vRange) {
        vRange.max = String(vMax);
        if (Number(vRange.value) > vMax) vRange.value = String(vMax);
      }
      var vLabel = $('#graphChemTitrationVLabel');
      if (vLabel && vRange) vLabel.textContent = Number(vRange.value || 0).toFixed(2) + ' mL';
    }
    var charge = $('#graphChemCharge');
    var state = $('#graphChemParticleState');
    if (charge && state) charge.disabled = state.value === 'atom';
    var hydrate = $('#graphChemHydrate');
    if (hydrate && state) {
      hydrate.disabled = state.value === 'atom';
      if (hydrate.disabled) hydrate.checked = false;
    }
    var note = $('#graphChemNote');
    if (note) note.textContent = def.note;
    var tip = $('#graphChemDragTip');
    if (tip) tip.hidden = model !== 'energy';
    graphChemRenderEquation(model);
  }

  function graphModelStatBox(html) {
    var box = $('#graphBioStats');
    if (box) box.innerHTML = html;
  }

  function graphBioWater(ctx, cssW, cssH) {
    var bound = Number($('#graphBoundWater').value);
    var free = Number($('#graphFreeWater').value);
    if (!isFinite(bound) || !isFinite(free) || bound < 0 || free < 0 || bound + free <= 0) {
      ctx.clearRect(0, 0, cssW, cssH);
      $('#graphInfo').textContent = '比例参数无效：结合水与自由水需为非负数，且不能同时为 0。';
      return;
    }
    var total = bound + free;
    var bp = bound / total;
    var fp = free / total;
    var bpPct = Math.round(bp * 1000) / 10;
    var fpPct = Math.round(fp * 1000) / 10;
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = graphCss('--card', '#fff');
    ctx.fillRect(0, 0, cssW, cssH);
    var radius = Math.min(cssH * 0.3, cssW * 0.22);
    var cx = Math.max(radius + 28, cssW * 0.29);
    var cy = cssH * 0.5;
    var ringR = radius * 0.78;
    var ringW = Math.max(16, radius * 0.4);
    ctx.lineWidth = ringW;
    ctx.strokeStyle = graphCss('--border', '#e5e7eb');
    ctx.beginPath(); ctx.arc(cx, cy, ringR, -Math.PI / 2, Math.PI * 1.5); ctx.stroke();
    var start = -Math.PI / 2;
    if (bp > 0) {
      ctx.strokeStyle = primary;
      ctx.beginPath(); ctx.arc(cx, cy, ringR, start, start + Math.PI * 2 * bp); ctx.stroke();
      start += Math.PI * 2 * bp;
    }
    if (fp > 0) {
      ctx.strokeStyle = signal;
      ctx.beginPath(); ctx.arc(cx, cy, ringR, start, start + Math.PI * 2 * fp); ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = text;
    ctx.font = canvasType(25, 600);
    ctx.fillText(calcFmt(bpPct) + '%', cx, cy + 1);
    ctx.fillStyle = soft;
    ctx.font = canvasType(11);
    ctx.fillText('结合水占比', cx, cy + 21);
    ctx.fillText('总相对值 ' + calcFmt(total), cx, cy + 38);
    var lx = Math.min(cssW - 180, cx + radius + 28);
    if (lx < cx + radius + 12) lx = cx + radius + 12;
    var ly = Math.max(52, cy - 60);
    function row(y, color, label, value) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(lx, y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = text; ctx.textAlign = 'left'; ctx.font = canvasType(12);
      ctx.fillText(label, lx + 12, y + 4);
      ctx.fillStyle = soft; ctx.font = canvasType(11);
      ctx.fillText(value, lx + 12, y + 20);
    }
    row(ly, primary, '结合水', '相对值 ' + calcFmt(bound) + ' · ' + calcFmt(bpPct) + '%');
    row(ly + 56, signal, '自由水', '相对值 ' + calcFmt(free) + ' · ' + calcFmt(fpPct) + '%');
    ctx.fillStyle = soft; ctx.font = canvasType(11); ctx.textAlign = 'left';
    ctx.fillText('结合水 : 自由水 = ' + calcFmt(bp / (fp || 1)) + ' : 1', lx, ly + 118);
    ctx.fillStyle = signal;
    ctx.fillText(bp >= fp ? '比例偏向结合水：更接近抗逆 / 休眠' : '比例偏向自由水：更接近代谢活跃', lx, ly + 136);
    graphModelStatBox('<div class="graph-model-stat"><strong>' + calcFmt(bp / (fp || 1)) + ' : 1</strong>结合水 : 自由水</div>' +
      '<div class="graph-model-stat"><strong>' + calcFmt(bpPct) + '% / ' + calcFmt(fpPct) + '%</strong>两者占比</div>' +
      '<div class="graph-model-stat"><strong>' + (bp >= fp ? '结合水偏高' : '自由水偏高') + '</strong>比例倾向</div>');
    $('#graphInfo').textContent = '结合水 ' + calcFmt(bound) + '、自由水 ' + calcFmt(free) + '；归一化后 ' + calcFmt(bpPct) + '% / ' + calcFmt(fpPct) + '%，比值 ' + calcFmt(bp / (fp || 1)) + ' : 1。';
  }

  function drawBiologyGraph() {
    var frame = graphCanvasFrame();
    if (!frame) return;
    var ctx = frame.ctx, cssW = frame.cssW, cssH = frame.cssH;
    var model = graphBioCurrentModel();
    if (model === 'water') {
      graphBioWater(ctx, cssW, cssH);
      GRAPH_VIEW = null; GRAPH_POINTS = []; GRAPH_MODEL = null;
      return;
    }
    var A = Number($('#graphBioA').value);
    var B = Number($('#graphBioB').value);
    var C = Number($('#graphBioC').value);
    if (!isFinite(A)) A = 0;
    if (!isFinite(B)) B = 0;
    if (!isFinite(C)) C = 0;
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = graphCss('--card', '#fff');
    ctx.fillRect(0, 0, cssW, cssH);
    if (model === 'enzyme') {
      var opt = Math.max(0, Math.min(100, A));
      var width = Math.max(1, Math.abs(B));
      var peak = Math.max(1, Math.abs(C));
      var enzymeFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '酶活性—温度', subtitle: '最适温度 ' + graphChartNum(opt, 1) + ' °C · 半宽 ' + graphChartNum(width, 1) + ' °C',
        xmin: 0, xmax: 100, ymin: 0, ymax: peak * 1.15, xLabel: '温度 / °C', yLabel: '相对活性 / %'
      });
      ctx.fillStyle = 'rgba(47,125,109,.08)';
      ctx.fillRect(enzymeFrame.px(Math.max(0, opt - width)), enzymeFrame.top, enzymeFrame.px(Math.min(100, opt + width)) - enzymeFrame.px(Math.max(0, opt - width)), enzymeFrame.plotH);
      graphChartCurve(ctx, enzymeFrame, function (x) { return peak * Math.exp(-0.5 * Math.pow((x - opt) / width, 2)); }, primary, 2.4);
      ctx.strokeStyle = signal; ctx.setLineDash([4, 3]); ctx.beginPath();
      ctx.moveTo(enzymeFrame.px(opt), enzymeFrame.top); ctx.lineTo(enzymeFrame.px(opt), enzymeFrame.top + enzymeFrame.plotH); ctx.stroke(); ctx.setLineDash([]);
      graphChartDot(ctx, enzymeFrame, opt, peak, signal, 4);
      graphChartInteraction(enzymeFrame, [
        { x: opt, y: peak, label: '峰值', kind: 'bio-enzyme-peak' },
        { x: Math.min(100, opt + width), y: peak * Math.exp(-0.5), label: '半宽', kind: 'bio-enzyme-width' }
      ]);
      graphModelStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(opt, 1) + ' °C</strong>最适温度</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(peak, 0) + '%</strong>峰值活性</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(width, 1) + ' °C</strong>活性半宽</div>');
      $('#graphInfo').textContent = '酶活性—温度模型：最适温度 ' + graphChartNum(opt, 1) + ' °C；高于最适温度后活性下降，低温抑制但通常可恢复。';
    } else if (model === 'photo') {
      var sat = Math.max(10, Math.abs(A));
      var half = Math.max(1, Math.abs(B));
      var maxRate = Math.max(1, Math.abs(C));
      var photoFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '光合速率—光强', subtitle: '光饱和点 ' + graphChartNum(sat, 0) + ' · 半饱和 ' + graphChartNum(half, 0),
        xmin: 0, xmax: sat, ymin: 0, ymax: maxRate * 1.15, xLabel: '光强 / 相对单位', yLabel: '光合速率'
      });
      graphChartCurve(ctx, photoFrame, function (x) { return maxRate * x / (x + half); }, primary, 2.4);
      graphChartDot(ctx, photoFrame, sat, maxRate * sat / (sat + half), signal, 4);
      graphChartInteraction(photoFrame, [
        { x: sat, y: maxRate * sat / (sat + half), label: '饱和点', kind: 'bio-photo-sat' },
        { x: half, y: maxRate * half / (half + half), label: '半饱和', kind: 'bio-photo-half' }
      ]);
      graphModelStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(maxRate * sat / (sat + half), 0) + '</strong>饱和点附近速率</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(half, 0) + '</strong>半饱和光强</div>' +
        '<div class="graph-model-stat"><strong>' + (sat > half * 5 ? '光强已较充分' : '仍受光强限制') + '</strong>限制因素判断</div>');
      $('#graphInfo').textContent = '光合速率随光强增加而上升，超过光饱和点后受 CO₂、酶量或叶绿体数量限制；曲线是模型，不是实测数据。';
    } else if (model === 'population') {
      var r = Math.max(0.01, Math.abs(A));
      var K = Math.max(10, Math.abs(B));
      var tmax = Math.max(5, Math.abs(C));
      var N0 = Math.min(1, K * 0.04);
      var popFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '种群增长—Logistic', subtitle: 'r = ' + graphChartNum(r, 2) + ' · K = ' + graphChartNum(K, 0),
        xmin: 0, xmax: tmax, ymin: 0, ymax: K * 1.15, xLabel: '时间 / 代', yLabel: '种群数量 N'
      });
      graphChartCurve(ctx, popFrame, function (t) { return K / (1 + ((K - N0) / N0) * Math.exp(-r * t)); }, primary, 2.4);
      var halfTime = Math.log((K - N0) / N0) / r;
      ctx.strokeStyle = signal; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(popFrame.left, popFrame.py(K / 2)); ctx.lineTo(popFrame.left + popFrame.plotW, popFrame.py(K / 2)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(popFrame.px(halfTime), popFrame.top); ctx.lineTo(popFrame.px(halfTime), popFrame.top + popFrame.plotH); ctx.stroke();
      ctx.setLineDash([]);
      graphChartInteraction(popFrame, [
        { x: tmax, y: K, label: 'K', kind: 'bio-pop-k' },
        { x: halfTime, y: K / 2, label: 'K/2', kind: 'bio-pop-half' }
      ]);
      graphModelStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(K, 0) + '</strong>环境容纳量 K</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(r, 2) + '</strong>内禀增长率 r</div>' +
        '<div class="graph-model-stat"><strong>约 ' + graphChartNum(halfTime, 1) + ' 代</strong>达到 K/2</div>');
      $('#graphInfo').textContent = 'Logistic 增长：N 趋近 K；K/2 附近增长速率最大。曲线假设资源有限且无迁入迁出。';
    } else if (model === 'genetics') {
      var total = Math.max(4, Math.round(Math.abs(A)));
      var mode = B >= 2 ? 2 : 1;
      var ratios = mode === 2 ? [9, 3, 3, 1] : [3, 1];
      var labels = mode === 2 ? ['双显', '单显', '单隐', '双隐'] : ['显性', '隐性'];
      var sumRatio = 0; ratios.forEach(function (v) { sumRatio += v; });
      var maxCount = total;
      var genFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '遗传分离—表现型比例', subtitle: (mode === 2 ? '9:3:3:1' : '3:1') + ' · 子代总数 ' + total,
        xmin: 0, xmax: ratios.length, ymin: 0, ymax: maxCount * 1.15, xLabel: '表现型类别', yLabel: '子代数量'
      });
      var barW = genFrame.plotW / ratios.length * 0.55;
      ratios.forEach(function (ratio, index) {
        var count = total * ratio / sumRatio;
        var cx = genFrame.px(index + 0.5);
        var y0 = genFrame.py(0);
        var y1 = genFrame.py(count);
        ctx.fillStyle = index % 2 ? signal : primary;
        ctx.fillRect(cx - barW / 2, y1, barW, y0 - y1);
        ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.font = canvasType(11);
        ctx.fillText(labels[index], cx, y0 + 16);
        ctx.fillText(graphChartNum(count, 0), cx, y1 - 5);
      });
      graphChartInteraction(genFrame, [
        { x: 0.5, y: total * ratios[0] / sumRatio, label: '子代总数', kind: 'bio-genetics-total' }
      ]);
      graphModelStatBox('<div class="graph-model-stat"><strong>' + (mode === 2 ? '9:3:3:1' : '3:1') + '</strong>模型比例</div>' +
        '<div class="graph-model-stat"><strong>' + total + '</strong>子代总数</div>' +
        '<div class="graph-model-stat"><strong>' + labels.join(' / ') + '</strong>表现型</div>');
      $('#graphInfo').textContent = '遗传比例是概率模型：子代数量少时会出现抽样波动，不能把一次实验的比例当成必然。';
    } else if (model === 'ecosystem') {
      var startEnergy = Math.max(100, Math.abs(A));
      var eff = Math.max(5, Math.min(30, Math.abs(B))) / 100;
      var levels = Math.max(2, Math.min(5, Math.round(Math.abs(C))));
      var ecoFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '能量流动—营养级', subtitle: '传递效率 ' + graphChartNum(eff * 100, 0) + '% · ' + levels + ' 个营养级',
        xmin: 0, xmax: levels, ymin: 0, ymax: startEnergy * 1.1, xLabel: '营养级', yLabel: '能量 / 相对值'
      });
      var ecoBarW = ecoFrame.plotW / levels * 0.58;
      for (var level = 0; level < levels; level++) {
        var energy = startEnergy * Math.pow(eff, level);
        var ex = ecoFrame.px(level + 0.5);
        var ey = ecoFrame.py(energy);
        ctx.fillStyle = level === 0 ? primary : signal;
        ctx.globalAlpha = 0.9 - level * 0.12;
        ctx.fillRect(ex - ecoBarW / 2, ey, ecoBarW, ecoFrame.py(0) - ey);
        ctx.globalAlpha = 1;
        ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.font = canvasType(11);
        ctx.fillText('第' + (level + 1) + '级', ex, ecoFrame.py(0) + 16);
        ctx.fillText(graphChartNum(energy, 0), ex, ey - 5);
      }
      graphChartInteraction(ecoFrame, [
        { x: 0.5, y: startEnergy, label: '生产者', kind: 'bio-eco-energy' },
        { x: 1.5, y: startEnergy * eff, label: '传递效率', kind: 'bio-eco-eff' }
      ]);
      graphModelStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(eff * 100, 0) + '%</strong>传递效率</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(startEnergy, 0) + '</strong>生产者能量</div>' +
        '<div class="graph-model-stat"><strong>' + levels + ' 级</strong>营养级数</div>');
      $('#graphInfo').textContent = '能量金字塔逐级递减；传递效率按 10%–20% 是常见估算，具体生态系统会有差异。';
    }
    if (GRAPH_VIEW) graphDrawInteractivePoints(ctx);
  }

  function graphChemStatBox(html) {
    var box = $('#graphChemStats');
    if (box) box.innerHTML = html;
  }

  function drawChemMicro(ctx, cssW, cssH, preset, count) {
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    var seed = 7;
    for (var c = 0; c < (preset + count).length; c++) seed = (seed * 31 + preset.charCodeAt(c % preset.length) + count) % 99991;
    function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    var left = 28, right = 24, top = 48, bottom = 34;
    var plotW = cssW - left - right;
    var plotH = cssH - top - bottom;
    ctx.strokeStyle = graphCss('--border', '#e5e7eb');
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, plotW, plotH);
    ctx.fillStyle = text; ctx.textAlign = 'left'; ctx.font = canvasType(14, 600);
    ctx.fillText(preset === 'gas' ? '气体分子' : preset === 'ions' ? '溶液离子' : '晶体晶格', left, 29);
    ctx.fillStyle = soft; ctx.font = canvasType(11);
    ctx.fillText(count + ' 个粒子 · 微观示意，不代表真实尺度', left + 68, 29);
    if (preset === 'gas') {
      for (var i = 0; i < count; i++) {
        var x = left + 24 + rand() * (plotW - 48);
        var y = top + 20 + rand() * (plotH - 40);
        var r = 4 + rand() * 3;
        ctx.strokeStyle = primary; ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.35); ctx.lineTo(x + r, y - r * 0.35); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = primary;
        ctx.beginPath(); ctx.arc(x - r, y + r * 0.35, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = signal;
        ctx.beginPath(); ctx.arc(x + r, y - r * 0.35, r * 0.78, 0, Math.PI * 2); ctx.fill();
        if (i % 3 === 0) {
          ctx.strokeStyle = signal; ctx.globalAlpha = 0.55;
          ctx.beginPath(); ctx.arc(x, y, r + 7, -0.4, 0.9); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    } else if (preset === 'ions') {
      for (var w = 0; w < 12; w++) {
        var wx = left + 16 + rand() * (plotW - 32);
        var wy = top + 14 + rand() * (plotH - 28);
        ctx.fillStyle = soft; ctx.globalAlpha = 0.3;
        ctx.beginPath(); ctx.arc(wx, wy, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(wx + 5, wy + 2, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (var j = 0; j < count; j++) {
        var ix = left + 24 + rand() * (plotW - 48);
        var iy = top + 20 + rand() * (plotH - 40);
        var positive = j % 2 === 0;
        ctx.fillStyle = positive ? primary : signal;
        ctx.beginPath(); ctx.arc(ix, iy, positive ? 10 : 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = graphCss('--on-primary', '#fff'); ctx.font = canvasType(positive ? 14 : 12, 600); ctx.textAlign = 'center';
        ctx.fillText(positive ? '+' : '−', ix, iy + 5);
      }
    } else {
      var cols = Math.ceil(Math.sqrt(count * 1.25));
      var rows = Math.ceil(count / cols);
      var sx = plotW / (cols + 1), sy = plotH / (rows + 1);
      var points = [];
      for (var k = 0; k < count; k++) points.push({ x: left + sx * (k % cols + 1), y: top + sy * (Math.floor(k / cols) + 1) });
      ctx.strokeStyle = primary; ctx.globalAlpha = 0.36; ctx.lineWidth = 1.4;
      points.forEach(function (p, idx) {
        var rightP = idx % cols < cols - 1 ? points[idx + 1] : null;
        var downP = idx + cols < points.length ? points[idx + cols] : null;
        if (rightP) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(rightP.x, rightP.y); ctx.stroke(); }
        if (downP) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(downP.x, downP.y); ctx.stroke(); }
      });
      ctx.globalAlpha = 1;
      points.forEach(function (p, idx) {
        ctx.fillStyle = idx % 5 === 0 ? signal : primary;
        ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2); ctx.fill();
      });
    }
    var typeName = preset === 'gas' ? '气体分子' : preset === 'ions' ? '溶液离子' : '晶体晶格';
    var stats = $('#graphChemStats');
    if (stats) stats.innerHTML = '<div class="graph-model-stat"><strong>' + typeName + '</strong>示意类型</div>' +
      '<div class="graph-model-stat"><strong>' + count + '</strong>粒子数量</div>' +
      '<div class="graph-model-stat"><strong>' + (preset === 'lattice' ? '规则排列' : preset === 'ions' ? '正负分布' : '间距较大') + '</strong>结构特征</div>';
    $('#graphInfo').textContent = typeName + '：' + count + ' 个粒子；示意图用于区分间距、电荷与排列方式，不表示真实比例。';
  }

  function drawChemParticle(ctx, cssW, cssH) {
    var select = $('#graphChemElement');
    var element = select ? select.value : 'Na';
    var data = CHEM_ELEMENT_DATA[element] || CHEM_ELEMENT_DATA.Na;
    var stateSelect = $('#graphChemParticleState');
    var state = stateSelect ? stateSelect.value : 'atom';
    var chargeInput = $('#graphChemCharge');
    var charge = chargeInput ? Number(chargeInput.value) || 1 : 1;
    var hydrate = $('#graphChemHydrate') && $('#graphChemHydrate').checked && state !== 'atom';
    var shells = graphChemIonShells(data.shells, state, charge);
    var electrons = shells.reduce(function (sum, value) { return sum + value; }, 0);
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    var label = graphChemIonLabel(element, state, charge);
    var ionLabel = state === 'atom' ? element : element + (charge > 1 ? charge : '') + (state === 'cation' ? '⁺' : '⁻');
    var title = data.name + ' · ' + (state === 'atom' ? '原子结构示意' : hydrate ? '水合离子示意' : '离子结构示意');
    ctx.fillStyle = text; ctx.textAlign = 'left'; ctx.font = canvasType(14, 600);
    ctx.fillText(title, 22, 26);
    ctx.fillStyle = soft; ctx.font = canvasType(11);
    ctx.fillText('核电荷数 ' + data.z + ' · 电子数 ' + electrons + ' · 电子层 ' + (shells.join(',') || '0'), 22, 43);

    var cx = cssW / 2;
    var cy = Math.max(142, cssH * 0.53);
    var maxR = Math.min(cssW * 0.30, cssH * 0.30);
    if (hydrate) {
      ctx.fillStyle = 'rgba(63,109,240,.06)';
      ctx.beginPath(); ctx.arc(cx, cy, Math.min(120, Math.max(80, maxR * 0.9)), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = canvasType(14, 600); ctx.textAlign = 'center';
      ctx.fillText(ionLabel, cx, cy + 5);
      var anionWater = state === 'anion';
      for (var w = 0; w < 5; w++) {
        var angle = -Math.PI / 2 + w * Math.PI * 2 / 5;
        var dist = 55;
        var wx = cx + Math.cos(angle) * dist;
        var wy = cy + Math.sin(angle) * dist;
        var ox = anionWater ? wx + Math.cos(angle) * 12 : wx;
        var oy = anionWater ? wy + Math.sin(angle) * 12 : wy;
        ctx.strokeStyle = soft; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * 24, cy + Math.sin(angle) * 24);
        if (anionWater) {
          ctx.lineTo(wx - Math.cos(angle) * 6, wy - Math.sin(angle) * 6);
        } else {
          ctx.lineTo(wx - Math.cos(angle) * 12, wy - Math.sin(angle) * 12);
        }
        ctx.stroke();
        ctx.fillStyle = signal;
        ctx.beginPath(); ctx.arc(ox, oy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = canvasType(8, 600);
        ctx.fillText('O', ox, oy + 3);
        for (var h = 0; h < 2; h++) {
          var ha = angle + (anionWater ? Math.PI : 0) + (h ? 0.55 : -0.55);
          var hx = wx + Math.cos(ha) * 13;
          var hy = wy + Math.sin(ha) * 13;
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx, hy, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = soft; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = soft; ctx.font = canvasType(7); ctx.fillText('H', hx, hy + 2.5);
        }
      }
      ctx.fillStyle = soft; ctx.font = canvasType(11); ctx.textAlign = 'center';
      ctx.fillText('中央离子 + 定向水分子（二维示意，不表示真实配位数）', cx, cssH - 46);
      ctx.font = canvasType(10);
      ctx.fillText(state === 'cation' ? '阳离子吸引水分子带负电的 O 端' : '阴离子吸引水分子带正电的 H 端', cx, cssH - 28);
      graphChemStatBox('<div class="graph-model-stat"><strong>' + ionLabel + '</strong>' + (state === 'cation' ? '中心阳离子' : '中心阴离子') + '</div>' +
        '<div class="graph-model-stat"><strong>5</strong>水分子示意</div>' +
        '<div class="graph-model-stat"><strong>' + data.z + ' / ' + electrons + '</strong>质子数 / 电子数</div>');
      $('#graphInfo').textContent = data.name + ' ' + (state === 'cation' ? '阳离子' : '阴离子') + '水合示意：中心离子 ' + ionLabel + '，周围水分子定向排列；用于说明溶解与电离，不表示真实水合层结构。';
      return;
    }

    var shellR = maxR;
    shells.forEach(function (count, index) {
      var radius = maxR * (index + 1) / Math.max(1, shells.length);
      ctx.strokeStyle = 'rgba(63,109,240,.28)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy, radius, 0, Math.PI * 2); ctx.stroke();
      for (var e = 0; e < count; e++) {
        var ea = -Math.PI / 2 + e * Math.PI * 2 / count;
        var ex = cx + Math.cos(ea) * radius;
        var ey = cy + Math.sin(ea) * radius;
        ctx.fillStyle = primary;
        ctx.beginPath(); ctx.arc(ex, ey, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.fillStyle = signal;
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(17, maxR * 0.16), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = canvasType(13, 600); ctx.textAlign = 'center';
    ctx.fillText(ionLabel, cx, cy + 5);
    ctx.fillStyle = soft; ctx.font = canvasType(11); ctx.textAlign = 'left';
    var shellNames = 'K L M N O P Q'.split(' ');
    var shellLegend = shells.map(function (count, index) {
      return (shellNames[index] || 'Q') + ' ' + count;
    }).join(' · ');
    ctx.fillText('电子层：' + (shellLegend || '无'), 22, cssH - 30);
    var outer = shells.length ? shells[shells.length - 1] : 0;
    graphChemStatBox('<div class="graph-model-stat"><strong>' + data.z + '</strong>质子数</div>' +
      '<div class="graph-model-stat"><strong>' + electrons + '</strong>电子数</div>' +
      '<div class="graph-model-stat"><strong>' + outer + '</strong>最外层电子数</div>');
    $('#graphInfo').textContent = data.name + ' ' + (state === 'atom' ? '原子' : state === 'cation' ? '阳离子' : '阴离子') +
      '：电子排布 ' + (shells.join(',') || '0') + '，最外层 ' + outer + ' 个电子；' +
      (state === 'atom' ? '原子呈电中性。' : '离子电荷数 ' + charge + '。');
  }

  function drawChemClassify(ctx, cssW, cssH) {
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    var border = graphCss('--border', '#e5e7eb');
    var margin = 20;
    var usable = cssW - margin * 2;
    var compact = cssW < 600;
    function box(x, y, w, h, title, sub, tone) {
      ctx.fillStyle = tone === 'signal' ? 'rgba(198,83,63,.07)' : 'rgba(63,109,240,.07)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = tone === 'signal' ? signal : primary;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = text; ctx.textAlign = 'center'; ctx.font = canvasType(12, 600);
      ctx.fillText(title, x + w / 2, y + 20);
      if (sub && !compact) {
        ctx.fillStyle = soft; ctx.font = canvasType(9);
        ctx.fillText(sub, x + w / 2, y + h - 8);
      }
    }
    function line(x1, y1, x2, y2) {
      ctx.strokeStyle = border; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.fillStyle = text; ctx.textAlign = 'left'; ctx.font = canvasType(14, 600);
    ctx.fillText('物质分类树 · 第一单元', margin, 26);
    ctx.fillStyle = soft; ctx.font = canvasType(10);
    ctx.fillText('按组成层次逐级划分；交叉分类从不同标准同时命名', margin, 42);
    var rootW = 96, rootH = 32, rootY = 56;
    var rootX = cssW / 2 - rootW / 2;
    box(rootX, rootY, rootW, rootH, '物质', '', 'signal');
    var row2Y = 104, gap = 16, w2 = (usable - gap) / 2, row2H = compact ? 40 : 48;
    box(margin, row2Y, w2, row2H, '混合物', '溶液 / 胶体 / 浊液', '');
    box(margin + w2 + gap, row2Y, w2, row2H, '纯净物', '只由一种物质组成', '');
    line(cssW / 2, rootY + rootH, margin + w2 / 2, row2Y);
    line(cssW / 2, rootY + rootH, margin + w2 + gap + w2 / 2, row2Y);
    var row3Y = row2Y + row2H + 14, w3 = (w2 - 10) / 2, row3H = compact ? 36 : 44;
    var baseX = margin + w2 + gap;
    box(baseX, row3Y, w3, row3H, '单质', '金属 / 非金属 / 稀有气体', '');
    box(baseX + w3 + 10, row3Y, w3, row3H, '化合物', '不同元素组成的纯净物', '');
    line(baseX + w2 / 2, row2Y + row2H, baseX + w3 / 2, row3Y);
    line(baseX + w2 / 2, row2Y + row2H, baseX + w3 + 10 + w3 / 2, row3Y);
    var row4Y = row3Y + row3H + 14, gap4 = 8, w4 = (usable - gap4 * 3) / 4;
    var row4H = Math.max(34, Math.min(52, cssH - row4Y - 44));
    var leaves = ['氧化物', '酸', '碱', '盐'];
    var subs = ['酸性 / 碱性 / 两性 / 不成盐', '含氧酸 / 无氧酸', '可溶 / 难溶 / 两性', '正盐 / 酸式 / 碱式 / 复盐'];
    var compoundCenter = baseX + w3 + 10 + w3 / 2;
    leaves.forEach(function (leaf, index) {
      var lx = margin + index * (w4 + gap4);
      box(lx, row4Y, w4, row4H, leaf, subs[index], index === 3 ? 'signal' : '');
      line(compoundCenter, row3Y + row3H, lx + w4 / 2, row4Y);
    });
    ctx.fillStyle = soft; ctx.textAlign = 'center'; ctx.font = canvasType(9.5);
    ctx.fillText('氧化物：酸性 / 碱性 / 两性 / 不成盐 / 过氧化物', cssW / 2, cssH - 28);
    ctx.fillText('盐：正盐 / 酸式盐 / 碱式盐 / 复盐 · 特殊：Na₂O₂、Al₂O₃、CO、Fe₃O₄', cssW / 2, cssH - 13);
    graphChemStatBox('<div class="graph-model-stat"><strong>4 类</strong>化合物主干</div>' +
      '<div class="graph-model-stat"><strong>交叉分类</strong>同一物质多名称</div>' +
      '<div class="graph-model-stat"><strong>Na₂O₂ / Al₂O₃ / CO</strong>特殊氧化物</div>');
    $('#graphInfo').textContent = '物质分类树：混合物与纯净物分开；纯净物再分单质与化合物，化合物分氧化物、酸、碱、盐。盐再细分正盐、酸式盐、碱式盐、复盐；具体例子见下方交叉分类卡。';
  }

  function drawChemistryGraph() {
    var frame = graphCanvasFrame();
    if (!frame) return;
    var ctx = frame.ctx, cssW = frame.cssW, cssH = frame.cssH;
    var model = graphChemCurrentModel();
    graphChemRenderEquation(model);
    var primary = graphCss('--primary', '#3f6df0');
    var signal = graphCss('--signal', '#c6533f');
    var soft = graphCss('--text-soft', '#5d6f71');
    var text = graphCss('--text', '#17201f');
    GRAPH_VIEW = null; GRAPH_POINTS = []; GRAPH_MODEL = null;
    ctx.clearRect(0, 0, cssW, cssH);
    ctx.fillStyle = graphCss('--card', '#fff');
    ctx.fillRect(0, 0, cssW, cssH);
    var stats = $('#graphChemStats');
    if (model === 'micro') {
      var preset = $('#graphChemPreset') ? $('#graphChemPreset').value : 'gas';
      var count = Math.max(6, Math.min(36, Number($('#graphChemCount').value) || 18));
      drawChemMicro(ctx, cssW, cssH, preset, count);
      GRAPH_VIEW = null; GRAPH_POINTS = []; GRAPH_MODEL = null;
      return;
    }
    if (model === 'particle') {
      drawChemParticle(ctx, cssW, cssH);
      GRAPH_VIEW = null; GRAPH_POINTS = []; GRAPH_MODEL = null;
      return;
    }
    if (model === 'classify') {
      drawChemClassify(ctx, cssW, cssH);
      GRAPH_VIEW = null; GRAPH_POINTS = []; GRAPH_MODEL = null;
      return;
    }
    var A = Number($('#graphChemA').value);
    var B = Number($('#graphChemB').value);
    var C = Number($('#graphChemC').value);
    if (!isFinite(A)) A = 0;
    if (!isFinite(B)) B = 0;
    if (!isFinite(C)) C = 0;
    if (model === 'ionic') {
      var ag = Math.max(0, Math.round(Math.abs(A)));
      var cl = Math.max(0, Math.round(Math.abs(B)));
      var spectator = Math.max(0, Math.round(Math.abs(C)));
      var react = Math.min(ag, cl);
      var left = cssW < 560 ? 50 : 72;
      var top = 62;
      var beakerW = Math.min(cssW - left - 34, 340);
      var beakerH = Math.min(cssH - 150, 250);
      ctx.fillStyle = 'rgba(63,109,240,.06)';
      ctx.fillRect(left, top, beakerW, beakerH);
      ctx.strokeStyle = graphCss('--border', '#e5e7eb');
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, top + beakerH); ctx.lineTo(left + beakerW, top + beakerH); ctx.lineTo(left + beakerW, top); ctx.stroke();
      ctx.fillStyle = text; ctx.textAlign = 'left'; ctx.font = canvasType(14, 600);
      ctx.fillText('Ag⁺ + Cl⁻ → AgCl↓', left, 32);
      ctx.fillStyle = soft; ctx.font = canvasType(11);
      ctx.fillText('按最小数量关系反应；旁观离子留在溶液中', left, 48);
      var leftoverAg = ag - react, leftoverCl = cl - react;
      var ions = [];
      for (var i = 0; i < leftoverAg; i++) ions.push('Ag');
      for (var j = 0; j < leftoverCl; j++) ions.push('Cl');
      for (var k = 0; k < spectator; k++) ions.push(k % 2 ? 'Na' : 'NO3');
      var cols = Math.max(4, Math.ceil(Math.sqrt(ions.length * 1.5)));
      ions.forEach(function (ion, idx) {
        var ix = left + 18 + (idx % cols) * (beakerW - 36) / Math.max(1, cols - 1);
        var iy = top + 24 + Math.floor(idx / cols) * 32;
        if (iy > top + beakerH - 46) return;
        ctx.fillStyle = ion === 'Ag' ? primary : ion === 'Cl' ? signal : soft;
        ctx.beginPath(); ctx.arc(ix, iy, ion === 'Ag' ? 9 : ion === 'Cl' ? 7.5 : 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = canvasType(10, 600); ctx.textAlign = 'center';
        ctx.fillText(ion === 'Ag' ? 'Ag⁺' : ion === 'Cl' ? 'Cl⁻' : ion === 'Na' ? 'Na⁺' : 'NO₃⁻', ix, iy + 3);
      });
      for (var p = 0; p < react; p++) {
        var px = left + 16 + (p % 12) * (beakerW - 32) / 12;
        var py = top + beakerH - 12 - Math.floor(p / 12) * 7;
        ctx.fillStyle = signal; ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = canvasType(10); ctx.textAlign = 'left';
      var legendY = top + beakerH + 16;
      var legendX = left;
      [['Ag⁺', primary], ['Cl⁻', signal], ['旁观离子', soft], ['AgCl↓', signal]].forEach(function (item) {
        ctx.fillStyle = item[1];
        ctx.beginPath(); ctx.arc(legendX + 4, legendY - 3, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = soft; ctx.fillText(item[0], legendX + 10, legendY);
        legendX += item[0] === '旁观离子' ? 62 : 44;
      });
      if (stats) stats.innerHTML = '<div class="graph-model-stat"><strong>' + react + '</strong>生成 AgCl</div>' +
        '<div class="graph-model-stat"><strong>' + leftoverAg + ' / ' + leftoverCl + '</strong>剩余 Ag⁺ / Cl⁻</div>' +
        '<div class="graph-model-stat"><strong>' + spectator + '</strong>旁观离子</div>';
      $('#graphInfo').textContent = '离子反应示意：Ag⁺ 与 Cl⁻ 按 1:1 生成 AgCl 沉淀，剩余离子和旁观离子仍在水溶液中。';
    } else if (model === 'types') {
      var cards = [
        { title: '化合反应', eq: 'A + B → AB', hint: '多变一' },
        { title: '分解反应', eq: 'AB → A + B', hint: '一变多' },
        { title: '置换反应', eq: 'A + BC → AC + B', hint: '单质换单质' },
        { title: '复分解反应', eq: 'AB + CD → AD + CB', hint: '交换成分' }
      ];
      var cardW = (cssW - 56) / 2;
      var cardH = (cssH - 96) / 2;
      cards.forEach(function (card, index) {
        var x = 22 + (index % 2) * (cardW + 12);
        var y = 50 + Math.floor(index / 2) * (cardH + 12);
        ctx.fillStyle = index % 2 ? 'rgba(198,83,63,.06)' : 'rgba(63,109,240,.06)';
        ctx.fillRect(x, y, cardW, cardH);
        ctx.strokeStyle = index % 2 ? signal : primary; ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.fillStyle = text; ctx.font = canvasType(14, 600); ctx.textAlign = 'left';
        ctx.fillText(card.title, x + 14, y + 24);
        ctx.fillStyle = soft; ctx.font = canvasType(11);
        ctx.fillText(card.hint, x + 14, y + 42);
        ctx.fillStyle = index % 2 ? signal : primary; ctx.font = canvasType(14, 600);
        ctx.fillText(card.eq, x + 14, y + cardH - 24);
      });
      if (stats) stats.innerHTML = '<div class="graph-model-stat"><strong>4 类</strong>基本反应</div>' +
        '<div class="graph-model-stat"><strong>多变一</strong>化合</div>' +
        '<div class="graph-model-stat"><strong>交换成分</strong>复分解</div>';
      $('#graphInfo').textContent = '四种基本反应类型按反应物与生成物的组成关系分类；复分解反应需要沉淀、气体或弱电解质推动。';
    } else if (model === 'network') {
      var nodes = [
        { x: 24, y: 70, w: 120, h: 50, title: '金属单质', sub: 'Na、Mg、Al、Fe' },
        { x: 24, y: 158, w: 120, h: 50, title: '非金属单质', sub: 'H₂、O₂、Cl₂' },
        { x: 0, y: 0, w: 120, h: 50, title: '碱性氧化物', sub: 'Na₂O、CaO' },
        { x: 0, y: 0, w: 120, h: 50, title: '酸性氧化物', sub: 'CO₂、SO₂' },
        { x: 0, y: 0, w: 120, h: 50, title: '碱', sub: 'NaOH、Ca(OH)₂' },
        { x: 0, y: 0, w: 120, h: 50, title: '酸', sub: 'HCl、H₂SO₄' },
        { x: 0, y: 0, w: 120, h: 50, title: '盐', sub: 'NaCl、Na₂CO₃' }
      ];
      var colW = (cssW - 60) / 3;
      nodes[2].x = 24 + colW; nodes[2].y = 70;
      nodes[3].x = 24 + colW; nodes[3].y = 158;
      nodes[4].x = 24 + colW * 2; nodes[4].y = 70;
      nodes[5].x = 24 + colW * 2; nodes[5].y = 158;
      nodes[6].x = 24 + colW * 1.5 - 60; nodes[6].y = 246;
      nodes.forEach(function (node, idx) {
        ctx.fillStyle = idx % 2 ? 'rgba(198,83,63,.08)' : 'rgba(63,109,240,.08)';
        ctx.fillRect(node.x, node.y, node.w, node.h);
        ctx.strokeStyle = idx % 2 ? signal : primary; ctx.lineWidth = 1;
        ctx.strokeRect(node.x, node.y, node.w, node.h);
        ctx.fillStyle = text; ctx.font = canvasType(12, 600); ctx.textAlign = 'center';
        ctx.fillText(node.title, node.x + node.w / 2, node.y + 23);
        ctx.fillStyle = soft; ctx.font = canvasType(10);
        ctx.fillText(node.sub, node.x + node.w / 2, node.y + 39);
      });
      function arrow(x1, y1, x2, y2, label) {
        ctx.strokeStyle = primary; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = primary; ctx.beginPath(); ctx.arc(x2, y2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = soft; ctx.font = canvasType(9); ctx.textAlign = 'center';
        ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 - 4);
      }
      arrow(nodes[0].x + nodes[0].w, nodes[0].y + nodes[0].h / 2, nodes[2].x, nodes[2].y + nodes[2].h / 2, '+O₂');
      arrow(nodes[1].x + nodes[1].w, nodes[1].y + nodes[1].h / 2, nodes[3].x, nodes[3].y + nodes[3].h / 2, '+O₂');
      arrow(nodes[2].x + nodes[2].w, nodes[2].y + nodes[2].h / 2, nodes[4].x, nodes[4].y + nodes[4].h / 2, '+H₂O');
      arrow(nodes[3].x + nodes[3].w, nodes[3].y + nodes[3].h / 2, nodes[5].x, nodes[5].y + nodes[5].h / 2, '+H₂O');
      arrow(nodes[4].x + nodes[4].w / 2, nodes[4].y + nodes[4].h, nodes[6].x + nodes[6].w / 2, nodes[6].y, '+酸');
      arrow(nodes[5].x + nodes[5].w / 2, nodes[5].y + nodes[5].h, nodes[6].x + nodes[6].w / 2, nodes[6].y, '+碱');
      arrow(nodes[6].x + nodes[6].w, nodes[6].y + nodes[6].h / 2, nodes[0].x + 20, nodes[0].y + nodes[0].h, '置换');
      if (stats) stats.innerHTML = '<div class="graph-model-stat"><strong>金属 → 碱性氧化物 → 碱 → 盐</strong>一条主线</div>' +
        '<div class="graph-model-stat"><strong>非金属 → 酸性氧化物 → 酸 → 盐</strong>另一条主线</div>' +
        '<div class="graph-model-stat"><strong>复分解 / 置换</strong>交叉连接</div>';
      $('#graphInfo').textContent = '物质类别网络：单质 → 氧化物 → 酸/碱 → 盐；箭头是常见转化，不是唯一反应路径。';
    } else if (model === 'energy') {
      var er = A, ep = B, ea = Math.max(0, C);
      var catalyst = $('#graphChemCatalyst') && $('#graphChemCatalyst').checked;
      var eaCat = ea * 0.55;
      var low = Math.min(er, ep) - Math.max(5, ea * 0.2);
      var high = Math.max(er, ep) + Math.max(10, ea * 1.15);
      var eFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '反应能量—活化能', subtitle: (ep < er ? '放热反应' : '吸热反应') + ' · ΔH = ' + graphChartNum(ep - er, 1),
        xmin: 0, xmax: 1, ymin: low, ymax: high, xLabel: '反应进程', yLabel: '能量'
      });
      graphChartCurve(ctx, eFrame, function (t) {
        var base = er + (ep - er) * (t * t * (3 - 2 * t));
        return base + ea * Math.sin(Math.PI * t);
      }, primary, 2.4);
      if (catalyst) {
        ctx.setLineDash([5, 4]);
        graphChartCurve(ctx, eFrame, function (t) {
          var base = er + (ep - er) * (t * t * (3 - 2 * t));
          return base + eaCat * Math.sin(Math.PI * t);
        }, signal, 2.2);
        ctx.setLineDash([]);
        ctx.fillStyle = signal; ctx.font = canvasType(10); ctx.textAlign = 'center';
        ctx.fillText('加催化剂 Eₐ′ = ' + graphChartNum(eaCat, 1), eFrame.px(0.62), eFrame.py((er + ep) / 2 + eaCat) - 10);
      }
      ctx.strokeStyle = soft; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(eFrame.left, eFrame.py(er)); ctx.lineTo(eFrame.px(0.18), eFrame.py(er)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(eFrame.px(0.82), eFrame.py(ep)); ctx.lineTo(eFrame.left + eFrame.plotW, eFrame.py(ep)); ctx.stroke();
      ctx.setLineDash([]);
      var dhX = eFrame.px(0.9);
      ctx.strokeStyle = signal; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(dhX, eFrame.py(er)); ctx.lineTo(dhX, eFrame.py(ep)); ctx.stroke();
      ctx.beginPath();
      var dhDir = ep >= er ? -1 : 1;
      ctx.moveTo(dhX - 4, eFrame.py(ep) - dhDir * 5); ctx.lineTo(dhX, eFrame.py(ep)); ctx.lineTo(dhX + 4, eFrame.py(ep) - dhDir * 5); ctx.stroke();
      ctx.fillStyle = signal; ctx.font = canvasType(10); ctx.textAlign = 'right';
      ctx.fillText('ΔH = ' + (ep < er ? '−' : '+') + graphFriendlyNumber(Math.abs(ep - er)), dhX - 6, (eFrame.py(er) + eFrame.py(ep)) / 2 + 4);
      graphChartInteraction(eFrame, [
        { x: 0.06, y: er, label: '反应物', kind: 'chem-energy-reactant' },
        { x: 0.5, y: (er + ep) / 2 + ea, label: '过渡态', kind: 'chem-energy-peak' },
        { x: 0.94, y: ep, label: '生成物', kind: 'chem-energy-product' }
      ]);
      graphDrawInteractivePoints(ctx);
      graphChemStatBox('<div class="graph-model-stat"><strong>' + (ep < er ? '放热' : '吸热') + '</strong>反应类型</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(ep - er, 1) + '</strong>ΔH</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(ea, 1) + '</strong>正反应活化能</div>' +
        (catalyst ? '<div class="graph-model-stat"><strong>' + graphChartNum(eaCat, 1) + '</strong>加催化剂后 Eₐ′</div>' : ''));
      $('#graphInfo').textContent = '能量曲线：' + (ep < er ? '生成物能量低于反应物，放热；' : '生成物能量高于反应物，吸热；') + '催化剂降低活化能，不改变始末态能量差。可拖动反应物 / 生成物 / 过渡态三点直接改参数。';
    } else if (model === 'equilibrium') {
      var kf = Math.max(0.01, Math.abs(A));
      var kb = Math.max(0.01, Math.abs(B));
      var tMax = Math.max(2, Math.abs(C));
      var eqY = 0.5 * (kf + kb);
      var eqFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '化学平衡—速率趋近', subtitle: '正/逆速率系数 ' + graphChartNum(kf, 2) + ' / ' + graphChartNum(kb, 2),
        xmin: 0, xmax: tMax, ymin: 0, ymax: Math.max(kf, kb) * 1.18, xLabel: '时间', yLabel: '反应速率'
      });
      graphChartCurve(ctx, eqFrame, function (t) { return 0.08 + kf * Math.exp(-4 * t / tMax); }, primary, 2.3);
      graphChartCurve(ctx, eqFrame, function (t) { return 0.08 + kb * (1 - Math.exp(-4 * t / tMax)); }, signal, 2.3);
      ctx.strokeStyle = soft; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(eqFrame.left, eqFrame.py(eqY)); ctx.lineTo(eqFrame.left + eqFrame.plotW, eqFrame.py(eqY)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = soft; ctx.font = canvasType(10); ctx.textAlign = 'right';
      ctx.fillText('平衡线', eqFrame.left + eqFrame.plotW - 6, eqFrame.py(eqY) - 5);
      ctx.fillStyle = primary; ctx.textAlign = 'left'; ctx.font = canvasType(11); ctx.fillText('v正', eqFrame.left + 12, eqFrame.top + 18);
      ctx.fillStyle = signal; ctx.fillText('v逆', eqFrame.left + 12, eqFrame.top + 34);
      graphChemStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(eqY, 2) + '</strong>平衡附近速率</div>' +
        '<div class="graph-model-stat"><strong>v正 = v逆</strong>动态平衡</div>' +
        '<div class="graph-model-stat"><strong>' + (kf >= kb ? '正向先占优' : '逆向先占优') + '</strong>初始趋势</div>');
      $('#graphInfo').textContent = '正、逆反应速率随时间接近并趋于相等；平衡是动态的，不是反应停止。改变条件会使平衡发生移动。';
    } else if (model === 'titration') {
      var acidC = Math.max(0.001, Math.abs(A));
      var baseC = Math.max(0.001, Math.abs(B));
      var vMax = Math.max(5, Math.abs(C));
      var acidV = 25;
      var eqV = acidV * acidC / baseC;
      var indicator = $('#graphChemIndicator') ? $('#graphChemIndicator').value : 'pp';
      var cursorInput = $('#graphChemTitrationV');
      if (cursorInput) cursorInput.max = String(vMax);
      var cursorV = cursorInput ? Math.max(0, Math.min(vMax, Number(cursorInput.value) || 0)) : 0;
      var tFrame = graphChartFrame(ctx, cssW, cssH, {
        title: '强酸—强碱滴定', subtitle: '等当点约 ' + graphChartNum(eqV, 1) + ' mL',
        xmin: 0, xmax: vMax, ymin: 0, ymax: 14, xLabel: '加入碱体积 / mL', yLabel: 'pH'
      });
      var jumpLeft = Math.max(0, eqV - Math.max(0.5, vMax * 0.04));
      var jumpRight = Math.min(vMax, eqV + Math.max(0.5, vMax * 0.04));
      if (jumpRight > jumpLeft) {
        ctx.fillStyle = 'rgba(63,109,240,.07)';
        ctx.fillRect(tFrame.px(jumpLeft), tFrame.top, tFrame.px(jumpRight) - tFrame.px(jumpLeft), tFrame.plotH);
      }
      if (indicator !== 'none') {
        var bands = [
          { lo: 3.1, hi: 4.4, label: '甲基橙 3.1–4.4', strong: indicator === 'mo' },
          { lo: 8.2, hi: 10.0, label: '酚酞 8.2–10.0', strong: indicator === 'pp' }
        ];
        bands.forEach(function (band) {
          ctx.fillStyle = band.strong ? 'rgba(198,83,63,.16)' : 'rgba(198,83,63,.06)';
          ctx.fillRect(tFrame.left, tFrame.py(band.hi), tFrame.plotW, Math.max(1, tFrame.py(band.lo) - tFrame.py(band.hi)));
          ctx.fillStyle = band.strong ? signal : soft;
          ctx.font = canvasType(9); ctx.textAlign = 'left';
          ctx.fillText(band.label, tFrame.left + 4, tFrame.py(band.hi) + 11);
        });
      }
      ctx.strokeStyle = soft; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tFrame.left, tFrame.py(7)); ctx.lineTo(tFrame.left + tFrame.plotW, tFrame.py(7)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = soft; ctx.font = canvasType(10); ctx.textAlign = 'right';
      ctx.fillText('pH 7', tFrame.left + tFrame.plotW - 6, tFrame.py(7) - 5);
      graphChartCurve(ctx, tFrame, function (v) {
        return graphChemTitrationPh(acidV, acidC, baseC, v);
      }, primary, 2.4);
      if (eqV > 0 && eqV <= vMax) {
        ctx.strokeStyle = signal; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(tFrame.px(eqV), tFrame.top); ctx.lineTo(tFrame.px(eqV), tFrame.top + tFrame.plotH); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = signal; ctx.font = canvasType(10); ctx.textAlign = 'center'; ctx.fillText('等当点', tFrame.px(eqV), tFrame.top - 6);
      }
      var cursorPh = graphChemTitrationPh(acidV, acidC, baseC, cursorV);
      ctx.strokeStyle = text; ctx.globalAlpha = 0.45; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(tFrame.px(cursorV), tFrame.top); ctx.lineTo(tFrame.px(cursorV), tFrame.top + tFrame.plotH); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      graphChartDot(ctx, tFrame, cursorV, cursorPh, signal, 4.4);
      var indState = graphChemIndicatorState(indicator, cursorPh);
      var titRead = $('#graphChemTitrationVLabel');
      if (titRead) titRead.textContent = cursorV.toFixed(2) + ' mL · pH ' + cursorPh.toFixed(2) + (indState ? ' · ' + indState.text : '');
      graphChemStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(eqV, 1) + ' mL</strong>等当点体积</div>' +
        '<div class="graph-model-stat"><strong>pH ' + cursorPh.toFixed(2) + '</strong>当前 ' + cursorV.toFixed(2) + ' mL</div>' +
        (indState ? '<div class="graph-model-stat"><strong>' + indState.text + '</strong>' + (indicator === 'pp' ? '酚酞' : '甲基橙') + '颜色</div>' : '<div class="graph-model-stat"><strong>突跃</strong>指示剂选择依据</div>'));
      $('#graphInfo').textContent = '强酸强碱滴定：等当点体积 ' + graphChartNum(eqV, 1) + ' mL，等当点 pH = 7；突跃范围内指示剂变色。当前滴加 ' + cursorV.toFixed(2) + ' mL，pH = ' + cursorPh.toFixed(2) + '。';
    } else if (model === 'solubility') {
      var salt = $('#graphChemSalt') ? $('#graphChemSalt').value : 'kno3';
      var temp = Math.max(0, Math.min(100, A));
      var mass = Math.max(0, B);
      var sat = graphChemSolubility(salt, temp);
      var yMax = Math.max(salt === 'nacl' ? 60 : 260, mass * 1.08, sat * 1.08);
      var excess = Math.max(0, mass - sat);
      var shortfall = Math.max(0, sat - mass);
      var nearSat = Math.abs(mass - sat) < 1e-6;
      var solFrame = graphChartFrame(ctx, cssW, cssH, {
        title: (salt === 'nacl' ? 'NaCl' : 'KNO₃') + ' 溶解度曲线',
        subtitle: 'T = ' + graphChartNum(temp, 1) + ' ℃ · S = ' + graphChartNum(sat, 1) + ' g/100g 水 · ' + (nearSat ? '恰好饱和' : excess > 0 ? '过饱和' : '不饱和'),
        xmin: 0, xmax: 100, ymin: 0, ymax: yMax, xLabel: '温度 / ℃', yLabel: '溶解度 / g·100g⁻¹水'
      });
      graphChartCurve(ctx, solFrame, function (t) { return graphChemSolubility(salt, t); }, primary, 2.4);
      ctx.strokeStyle = soft; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(solFrame.left, solFrame.py(mass)); ctx.lineTo(solFrame.left + solFrame.plotW, solFrame.py(mass)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(solFrame.px(temp), solFrame.top); ctx.lineTo(solFrame.px(temp), solFrame.top + solFrame.plotH); ctx.stroke();
      ctx.setLineDash([]);
      var tCross = graphChemSolubilityTemp(salt, mass);
      if (tCross != null) {
        graphChartDot(ctx, solFrame, tCross, mass, signal, 3.8);
        ctx.fillStyle = signal; ctx.font = canvasType(9); ctx.textAlign = 'center';
        ctx.fillText('饱和 ' + graphFriendlyNumber(tCross, 1) + '℃', solFrame.px(tCross), solFrame.py(mass) + 15);
      }
      graphChartDot(ctx, solFrame, temp, sat, primary, 4.4);
      ctx.fillStyle = text; ctx.font = canvasType(10); ctx.textAlign = 'left';
      ctx.fillText('当前 ' + graphFriendlyNumber(temp, 1) + '℃', Math.min(solFrame.px(temp) + 6, solFrame.left + solFrame.plotW - 62), solFrame.py(sat) - 8);
      var bw = Math.min(140, solFrame.plotW * 0.34), bh = Math.min(116, solFrame.plotH * 0.42);
      var bx = solFrame.left + 12, by = solFrame.top + 12;
      ctx.fillStyle = graphCss('--card', '#fff');
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = graphCss('--border', '#e5e7eb'); ctx.lineWidth = 1.2;
      ctx.strokeRect(bx, by, bw, bh);
      var jarW = bw * 0.46, jarH = bh * 0.64, jx = bx + (bw - jarW) / 2, jy = by + bh - jarH - 12;
      ctx.fillStyle = 'rgba(63,109,240,.13)';
      ctx.fillRect(jx + 3, jy + jarH * 0.28, jarW - 6, jarH * 0.72 - 3);
      ctx.strokeStyle = graphCss('--text-soft', '#5d6f71'); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(jx, jy); ctx.lineTo(jx, jy + jarH); ctx.lineTo(jx + jarW, jy + jarH); ctx.lineTo(jx + jarW, jy); ctx.stroke();
      var crystalCount = excess > 0 ? Math.min(14, Math.max(1, Math.round(excess / Math.max(4, sat * 0.08)))) : 0;
      for (var ci = 0; ci < crystalCount; ci++) {
        var cx = jx + 8 + (ci % 7) * ((jarW - 16) / 6);
        var cy = jy + jarH - 8 - Math.floor(ci / 7) * 7;
        ctx.fillStyle = signal;
        ctx.fillRect(cx, cy, 5, 5);
      }
      ctx.fillStyle = soft; ctx.font = canvasType(9); ctx.textAlign = 'center';
      ctx.fillText('烧杯：100 g 水', bx + bw / 2, by + 13);
      graphChemStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(sat, 1) + ' g</strong>该温度溶解度</div>' +
        '<div class="graph-model-stat"><strong>' + (nearSat ? '恰好饱和' : excess > 0 ? '过饱和' : '不饱和') + '</strong>' + (excess > 0 ? '析出 ' + graphChartNum(excess, 1) + ' g 晶体' : shortfall > 0 ? '还可溶 ' + graphChartNum(shortfall, 1) + ' g' : '无多余溶质') + '</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(mass, 1) + ' g</strong>加入溶质</div>');
      $('#graphInfo').textContent = (salt === 'nacl' ? 'NaCl' : 'KNO₃') + ' 溶解度曲线：' + (salt === 'nacl' ? '受温度影响很小；' : '随温度升高迅速增大；') + '曲线上方过饱和会析出晶体，下方不饱和；曲线下方虚线是加入溶质质量。';
    } else if (model === 'electrochem') {
      var current = Math.max(0, Math.abs(A));
      var seconds = Math.max(0, Math.abs(B));
      var molar = Math.max(1, Math.abs(C));
      var mass = current * seconds * molar / (2 * 96485);
      var left = cssW * 0.16, right = cssW * 0.84, top = 82;
      var beakerY = top + 50, beakerH = Math.min(cssH - beakerY - 50, 180);
      ctx.fillStyle = 'rgba(63,109,240,.07)';
      ctx.fillRect(left - 46, beakerY, 76, beakerH);
      ctx.fillRect(right - 30, beakerY, 76, beakerH);
      ctx.strokeStyle = graphCss('--border', '#e5e7eb'); ctx.lineWidth = 1.4;
      ctx.strokeRect(left - 46, beakerY, 76, beakerH);
      ctx.strokeRect(right - 30, beakerY, 76, beakerH);
      ctx.fillStyle = primary; ctx.fillRect(left - 4, beakerY - 64, 8, 100);
      ctx.fillStyle = signal; ctx.fillRect(right - 4, beakerY - 64, 8, 100);
      ctx.fillStyle = text; ctx.font = canvasType(13, 600); ctx.textAlign = 'center';
      ctx.fillText('Zn（负极）', left, beakerY + beakerH + 22);
      ctx.fillText('Cu（正极）', right, beakerY + beakerH + 22);
      ctx.fillStyle = soft; ctx.font = canvasType(11);
      ctx.fillText('氧化：Zn − 2e⁻ → Zn²⁺', left, beakerY + 26);
      ctx.fillText('还原：Cu²⁺ + 2e⁻ → Cu', right, beakerY + 26);
      ctx.strokeStyle = primary; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(left, beakerY - 64); ctx.lineTo(left, 44); ctx.lineTo(right, 44); ctx.lineTo(right, beakerY - 64); ctx.stroke();
      ctx.fillStyle = primary; ctx.font = canvasType(11, 600); ctx.textAlign = 'center';
      ctx.fillText('e⁻ →', (left + right) / 2, 38);
      ctx.strokeStyle = signal; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo((left + right) / 2 - 30, beakerY + 70); ctx.lineTo((left + right) / 2 + 30, beakerY + 70); ctx.stroke();
      ctx.fillStyle = signal; ctx.font = canvasType(10); ctx.fillText('盐桥', (left + right) / 2, beakerY + 58);
      graphChemStatBox('<div class="graph-model-stat"><strong>' + graphChartNum(current, 2) + ' A</strong>电流</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(seconds, 0) + ' s</strong>通电时间</div>' +
        '<div class="graph-model-stat"><strong>' + graphChartNum(mass, 3) + ' g</strong>理论沉积质量（示意）</div>');
      $('#graphInfo').textContent = '原电池示意：负极 Zn 失电子、正极 Cu²⁺ 得电子，电子经外电路由负极流向正极，盐桥维持电荷平衡。';
    }
    if (!GRAPH_POINTS.length) {
      GRAPH_VIEW = null; GRAPH_MODEL = null;
    }
  }


  if ($('#graphDraw')) {
    $('#graphDraw').addEventListener('click', function () {
      if (GRAPH_LIVE_TIMER) { clearTimeout(GRAPH_LIVE_TIMER); GRAPH_LIVE_TIMER = 0; }
      GRAPH_FORCE = 'auto';
      graphResetMathView(true);
      drawGraph();
    });
    $('#graphReset').addEventListener('click', function () {
      graphRenderCurveRows(['sin(x)']);
      $('#graphXmin').value = '-10';
      $('#graphXmax').value = '10';
      $('#graphYmin').value = '-5';
      $('#graphYmax').value = '5';
      var auto = $('#graphAutoY');
      if (auto) auto.checked = true;
      var equal = $('#graphEqualAspect');
      if (equal) equal.checked = false;
      var grid = $('#graphShowGrid');
      if (grid) grid.checked = true;
      GRAPH_FORCE = 'auto';
      GRAPH_TANGENT_ON = false;
      GRAPH_INTEGRAL_ON = false;
      GRAPH_ACTIVE_PRESET = null;
      $$('#graphMathPresets .chip').forEach(function (chip) { chip.classList.remove('active'); });
      graphRenderStudyMark();
      graphResetMathView();
      graphSyncAnalysisUI();
      graphSyncViewControlState();
      drawGraph();
    });

    var exprList = $('#graphExprList');
    if (exprList) {
      exprList.addEventListener('input', function (event) {
        var input = event.target.closest ? event.target.closest('.graph-expr-input') : null;
        if (!input) return;
        var row = input.closest('.graph-expr-row');
        if (row) GRAPH_ACTIVE_CURVE = Number(row.getAttribute('data-graph-curve')) || 0;
        GRAPH_ACTIVE_PRESET = null;
        $$('#graphMathPresets .chip').forEach(function (chip) { chip.classList.remove('active'); });
        graphRenderStudyMark();
        graphUpdateAnalysisTarget();
        graphUpdateCurveLegend();
        graphUpdateExprDisplay();
        graphScheduleLiveDraw();
      });
      exprList.addEventListener('focusin', function (event) {
        var input = event.target.closest ? event.target.closest('.graph-expr-input') : null;
        if (!input) return;
        var row = input.closest('.graph-expr-row');
        if (row) GRAPH_ACTIVE_CURVE = Number(row.getAttribute('data-graph-curve')) || 0;
        graphSetActiveCurve(GRAPH_ACTIVE_CURVE);
      });
      exprList.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          if (GRAPH_LIVE_TIMER) { clearTimeout(GRAPH_LIVE_TIMER); GRAPH_LIVE_TIMER = 0; }
          graphResetMathView(true);
          drawGraph();
        }
      });
      exprList.addEventListener('click', function (event) {
        var remove = event.target.closest ? event.target.closest('.graph-curve-remove') : null;
        if (remove) {
          var row = remove.closest('.graph-expr-row');
          if (row) graphRemoveCurve(Number(row.getAttribute('data-graph-curve')) || 0);
          return;
        }
        var color = event.target.closest ? event.target.closest('.graph-curve-color') : null;
        if (color) {
          var colorRow = color.closest('.graph-expr-row');
          if (colorRow) graphCycleCurveColor(Number(colorRow.getAttribute('data-graph-curve')) || 0);
        }
      });
    }
    if ($('#graphAddExpr')) {
      $('#graphAddExpr').addEventListener('click', function () { graphAddCurve(''); });
    }
    if ($('#graphAutoY')) {
      $('#graphAutoY').addEventListener('change', function () {
        graphSyncViewControlState();
        graphResetMathView(true);
        drawGraph();
      });
    }
    if ($('#graphEqualAspect')) {
      $('#graphEqualAspect').addEventListener('change', function () {
        graphResetMathView(true);
        drawGraph();
      });
    }
    if ($('#graphShowGrid')) {
      $('#graphShowGrid').addEventListener('change', function () { drawGraph(); });
    }
    if ($('#graphFitView')) {
      $('#graphFitView').addEventListener('click', function () {
        graphSetAutoY(true);
        graphResetMathView(true);
        drawGraph();
        toast('已适配当前视窗内的曲线');
      });
    }
    if ($('#graphExportCsv')) {
      $('#graphExportCsv').addEventListener('click', graphExportCsvFile);
    }
    if ($('#graphCopyCsv')) {
      $('#graphCopyCsv').addEventListener('click', graphCopyCsvText);
    }
    if ($('#graphModelSelect')) {
      $('#graphModelSelect').addEventListener('change', function () {
        GRAPH_FORCE = this.value;
        graphResetMathView(true);
        drawGraph();
      });
    }
    if ($('#graphParams')) {
      $('#graphParams').addEventListener('input', function (event) {
        var input = event.target.closest('[data-graph-param]');
        if (!input || !GRAPH_MODEL) return;
        var key = input.dataset.graphParam;
        var value = Number(input.value);
        if (!isFinite(value)) return;
        if (GRAPH_MODEL.type === 'sin' && key === 'B' && Math.abs(value) < 1e-6) {
          input.value = calcFmtRaw(GRAPH_MODEL.B);
          toast('角频率 B 不能为 0');
          return;
        }
        GRAPH_MODEL[key] = graphSnap(value);
        graphApplyModel(GRAPH_MODEL);
      });
    }
    var graphCanvas = $('#graphCanvas');
    if (graphCanvas) {
      function graphEndPointer(event) {
        var wasPinch = !!GRAPH_PINCH;
        var panMoved = !!(GRAPH_PAN && GRAPH_PAN.pointerId === event.pointerId && GRAPH_PAN.moved);
        var wasDrag = !!GRAPH_DRAG;
        delete GRAPH_POINTERS[event.pointerId];
        if (GRAPH_PINCH && Object.keys(GRAPH_POINTERS).length < 2) {
          GRAPH_PINCH = null;
          graphSyncDomainInputs();
        }
        if (GRAPH_PAN && GRAPH_PAN.pointerId === event.pointerId) {
          if (GRAPH_PAN.moved) graphSyncDomainInputs();
          GRAPH_PAN = null;
        }
        GRAPH_DRAG = null;
        GRAPH_DRAG_VIEW = null;
        graphCanvas.style.cursor = 'default';
        if (GRAPH_MODEL_VIEW !== 'math' && wasDrag) {
          var dragReadout = $('#graphReadout');
          if (dragReadout) dragReadout.hidden = true;
        }
        if (GRAPH_MODEL_VIEW === 'math' && event.clientX != null) graphTraceAt(event.clientX, event.clientY);
        if (GRAPH_MODEL_VIEW === 'math') graphRequestDraw();
        else if (wasDrag) graphRequestDraw();
        if (GRAPH_MODEL_VIEW === 'math' && !wasPinch && !panMoved && event.pointerType !== 'mouse') {
          var now = Date.now();
          if (GRAPH_LAST_TAP && now - GRAPH_LAST_TAP.t < 380 &&
              Math.abs(event.clientX - GRAPH_LAST_TAP.x) < 28 &&
              Math.abs(event.clientY - GRAPH_LAST_TAP.y) < 28) {
            GRAPH_LAST_TAP = 0;
            graphSetAutoY(true);
            graphResetMathView(true);
            drawGraph();
            toast('已适配当前视窗');
          } else {
            GRAPH_LAST_TAP = { t: now, x: event.clientX, y: event.clientY };
          }
        }
      }

      graphCanvas.addEventListener('dblclick', function (event) {
        if (GRAPH_MODEL_VIEW !== 'math') return;
        event.preventDefault();
        graphSetAutoY(true);
        graphResetMathView(true);
        drawGraph();
        toast('已适配当前视窗');
      });

      graphCanvas.addEventListener('pointerdown', function (event) {
        GRAPH_POINTERS[event.pointerId] = { x: event.clientX, y: event.clientY };
        var count = Object.keys(GRAPH_POINTERS).length;
        if (GRAPH_MODEL_VIEW === 'math' && count >= 2) {
          event.preventDefault();
          graphStartPinch();
          return;
        }
        var hit = graphPointAt(event.clientX, event.clientY);
        if (hit) {
          event.preventDefault();
          GRAPH_DRAG = {
            view: GRAPH_MODEL_VIEW,
            index: hit.index,
            point: hit.point,
            a: GRAPH_MODEL ? GRAPH_MODEL.a : 0,
            other: hit.point.extra && hit.point.extra.other,
            D: GRAPH_MODEL ? GRAPH_MODEL.D : 0,
            sign: hit.point.extra && hit.point.extra.sign,
            k: GRAPH_MODEL ? GRAPH_MODEL.k : 0
          };
          GRAPH_DRAG_VIEW = GRAPH_VIEW ? {
            xmin: GRAPH_VIEW.xmin, xmax: GRAPH_VIEW.xmax,
            ymin: GRAPH_VIEW.ymin, ymax: GRAPH_VIEW.ymax,
            xStep: GRAPH_VIEW.xStep, yStep: GRAPH_VIEW.yStep,
            left: GRAPH_VIEW.left, top: GRAPH_VIEW.top,
            plotW: GRAPH_VIEW.plotW, plotH: GRAPH_VIEW.plotH
          } : null;
          graphCanvas.style.cursor = 'grabbing';
          try { graphCanvas.setPointerCapture(event.pointerId); } catch (e) { /* 兼容旧浏览器 */ }
          return;
        }
        if (GRAPH_MODEL_VIEW === 'math' && GRAPH_VIEW) {
          event.preventDefault();
          GRAPH_PAN = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            view: {
              xmin: GRAPH_VIEW.xmin, xmax: GRAPH_VIEW.xmax,
              ymin: GRAPH_VIEW.ymin, ymax: GRAPH_VIEW.ymax
            },
            moved: false
          };
          graphCanvas.style.cursor = 'grabbing';
          try { graphCanvas.setPointerCapture(event.pointerId); } catch (e) { /* 兼容旧浏览器 */ }
          return;
        }
        graphCanvas.style.cursor = hit ? 'grab' : 'default';
      });

      graphCanvas.addEventListener('pointermove', function (event) {
        if (GRAPH_POINTERS[event.pointerId]) {
          GRAPH_POINTERS[event.pointerId].x = event.clientX;
          GRAPH_POINTERS[event.pointerId].y = event.clientY;
        }
        if (GRAPH_PINCH && Object.keys(GRAPH_POINTERS).length >= 2) {
          var ids = Object.keys(GRAPH_POINTERS);
          var p1 = GRAPH_POINTERS[ids[0]];
          var p2 = GRAPH_POINTERS[ids[1]];
          var dist = Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
          var midX = (p1.x + p2.x) / 2;
          var midY = (p1.y + p2.y) / 2;
          var factor = GRAPH_PINCH.distance / Math.max(8, dist);
          if (isFinite(factor) && factor > 0.05 && factor < 20) {
            var pv = GRAPH_PINCH.view;
            var cx = GRAPH_PINCH.centerX - (midX - GRAPH_PINCH.midX) * (pv.xmax - pv.xmin) / GRAPH_PINCH.plotW;
            var cy = GRAPH_PINCH.centerY + (midY - GRAPH_PINCH.midY) * (pv.ymax - pv.ymin) / GRAPH_PINCH.plotH;
            GRAPH_MATH_VIEW = {
              expr: graphPrimaryExpr(),
              xmin: cx - (cx - pv.xmin) * factor,
              xmax: cx + (pv.xmax - cx) * factor,
              ymin: cy - (cy - pv.ymin) * factor,
              ymax: cy + (pv.ymax - cy) * factor
            };
            GRAPH_VIEW_HOLD = true;
            graphSetAutoY(false);
            GRAPH_TRACE = null;
            graphRequestDraw();
          }
          event.preventDefault();
          return;
        }
        if (GRAPH_PAN && GRAPH_PAN.pointerId === event.pointerId) {
          if (!GRAPH_VIEW) return;
          var rect = graphCanvas.getBoundingClientRect();
          var movedX = event.clientX - GRAPH_PAN.startX;
          var movedY = event.clientY - GRAPH_PAN.startY;
          if (Math.abs(movedX) + Math.abs(movedY) > 2) GRAPH_PAN.moved = true;
          var dx = movedX * (GRAPH_PAN.view.xmax - GRAPH_PAN.view.xmin) / GRAPH_VIEW.plotW;
          var dy = movedY * (GRAPH_PAN.view.ymax - GRAPH_PAN.view.ymin) / GRAPH_VIEW.plotH;
          GRAPH_MATH_VIEW = {
            expr: graphPrimaryExpr(),
            xmin: GRAPH_PAN.view.xmin - dx,
            xmax: GRAPH_PAN.view.xmax - dx,
            ymin: GRAPH_PAN.view.ymin + dy,
            ymax: GRAPH_PAN.view.ymax + dy
          };
          GRAPH_VIEW_HOLD = true;
          graphSetAutoY(false);
          GRAPH_TRACE = null;
          graphRequestDraw();
          event.preventDefault();
          return;
        }
        if (GRAPH_DRAG) {
          if (!GRAPH_VIEW) return;
          var dragRect = graphCanvas.getBoundingClientRect();
          var sx = event.clientX - dragRect.left;
          var sy = event.clientY - dragRect.top;
          var dataX = GRAPH_VIEW.xmin + (sx - GRAPH_VIEW.left) / GRAPH_VIEW.plotW * (GRAPH_VIEW.xmax - GRAPH_VIEW.xmin);
          var dataY = GRAPH_VIEW.ymax - (sy - GRAPH_VIEW.top) / GRAPH_VIEW.plotH * (GRAPH_VIEW.ymax - GRAPH_VIEW.ymin);
          var snapped = graphSnapDragData(dataX, dataY);
          if (GRAPH_DRAG.view === 'physics') graphPhysicsDrag(GRAPH_DRAG.point, snapped.x, snapped.y);
          else if (GRAPH_DRAG.view === 'biology') graphBioDrag(GRAPH_DRAG.point, snapped.x, snapped.y);
          else if (GRAPH_DRAG.view === 'chemistry') graphChemDrag(GRAPH_DRAG.point, snapped.x, snapped.y);
          else graphUpdateDrag(GRAPH_DRAG.point, snapped.x, snapped.y);
          return;
        }
        graphCanvas.style.cursor = graphPointAt(event.clientX, event.clientY) ? 'grab' : 'default';
        if (GRAPH_MODEL_VIEW === 'math') graphTraceAt(event.clientX, event.clientY);
      });
      graphCanvas.addEventListener('pointerup', graphEndPointer);
      graphCanvas.addEventListener('pointercancel', function (event) {
        delete GRAPH_POINTERS[event.pointerId];
        GRAPH_PINCH = null;
        GRAPH_PAN = null;
        GRAPH_DRAG = null;
        GRAPH_DRAG_VIEW = null;
        GRAPH_LAST_TAP = 0;
        var cancelReadout = $('#graphReadout');
        if (cancelReadout) cancelReadout.hidden = true;
        graphCanvas.style.cursor = 'default';
        graphSyncDomainInputs();
      });
      graphCanvas.addEventListener('contextmenu', function (event) {
        if (GRAPH_MODEL_VIEW === 'math') event.preventDefault();
      });
      graphCanvas.addEventListener('pointerleave', function (event) {
        if (!GRAPH_DRAG && !GRAPH_PAN && !GRAPH_PINCH) {
          graphCanvas.style.cursor = 'default';
          graphClearOverlay();
        }
      });
      graphCanvas.addEventListener('wheel', function (event) {
        if (GRAPH_MODEL_VIEW !== 'math' || !GRAPH_VIEW) return;
        event.preventDefault();
        var factor = Math.exp(event.deltaY * 0.0015);
        graphZoomAt(factor, event.clientX, event.clientY);
      }, { passive: false });
    }
    if ($('#graphViewReset')) {
      $('#graphViewReset').addEventListener('click', function () {
        graphResetMathView();
        drawGraph();
      });
    }
    if ($('#graphZoomIn')) {
      $('#graphZoomIn').addEventListener('click', function () { graphZoomAt(0.8); });
    }
    if ($('#graphZoomOut')) {
      $('#graphZoomOut').addEventListener('click', function () { graphZoomAt(1.25); });
    }
    if ($('#graphTangentToggle')) {
      $('#graphTangentToggle').addEventListener('click', function () {
        GRAPH_TANGENT_ON = !GRAPH_TANGENT_ON;
        if (GRAPH_TANGENT_ON && GRAPH_TRACE) $('#graphTangentX').value = graphInputNumber(GRAPH_TRACE.x);
        graphSyncAnalysisUI();
        drawGraph();
      });
    }
    if ($('#graphIntegralToggle')) {
      $('#graphIntegralToggle').addEventListener('click', function () {
        GRAPH_INTEGRAL_ON = !GRAPH_INTEGRAL_ON;
        graphSyncAnalysisUI();
        drawGraph();
      });
    }
    ['graphTangentX', 'graphIntA', 'graphIntB'].forEach(function (id) {
      var input = $('#' + id);
      if (input) input.addEventListener('change', function () { drawGraph(); });
    });
    if ($('#graphAnalysisApply')) {
      $('#graphAnalysisApply').addEventListener('click', drawGraph);
    }
    if ($('#graphExport')) {
      $('#graphExport').addEventListener('click', graphExportPng);
    }
    if ($('#graphLevelFilter')) {
      $('#graphLevelFilter').addEventListener('change', function () {
        GRAPH_LEVEL_FILTER = this.value;
        graphApplyLevelFilter();
      });
    }
    if ($('#graphStudyMark')) {
      $('#graphStudyMark').addEventListener('click', function (event) {
        var chip = event.target.closest('[data-study-field]');
        if (chip) {
          studyMarkToggle('model', GRAPH_ACTIVE_PRESET, chip.getAttribute('data-study-field'), chip.getAttribute('data-study-value'));
          graphRenderStudyMark();
          graphApplyLevelFilter();
          return;
        }
        var clear = event.target.closest('[data-study-clear]');
        if (clear) {
          studyMarkClear('model', clear.getAttribute('data-study-id') || GRAPH_ACTIVE_PRESET);
          graphRenderStudyMark();
          graphApplyLevelFilter();
        }
      });
    }
    graphRenderStudyMark();
    graphApplyLevelFilter();
    $$('#graphMathPresets .chip[data-graph-preset]').forEach(function (chip) {
      chip.addEventListener('click', function () { graphApplyPreset(chip.dataset.graphPreset); });
    });
    if ($('#graphPathSelect')) {
      $('#graphPathSelect').addEventListener('change', function () {
        GRAPH_PATH_ID = this.value;
        graphRenderPath();
      });
    }
    if ($('#graphPathTrack')) {
      $('#graphPathTrack').addEventListener('click', function (event) {
        var node = event.target.closest('[data-graph-path-key]');
        if (!node) return;
        graphApplyPreset(node.getAttribute('data-graph-path-key'));
      });
    }
    var graphTab = $('.tab[data-tool="graph"]');
    if (graphTab) graphTab.addEventListener('click', function () { setTimeout(drawGraph, 0); setTimeout(drawGraph, 220); });
    var graphResizeTimer = 0;
    function graphScheduleResize() {
      if (graphResizeTimer) clearTimeout(graphResizeTimer);
      graphResizeTimer = setTimeout(function () {
        graphResizeTimer = 0;
        if (!document.hidden) drawGraph();
      }, 140);
    }
    window.addEventListener('resize', graphScheduleResize);
    window.addEventListener('orientationchange', graphScheduleResize);
    var graphWrap = $('#graphWrap');
    if (graphWrap && window.ResizeObserver) {
      var graphObservedWidth = 0;
      var graphSizeObserver = new ResizeObserver(function (entries) {
        var width = entries && entries[0] ? entries[0].contentRect.width : 0;
        if (!width || Math.abs(width - graphObservedWidth) < 4) return;
        graphObservedWidth = width;
        GRAPH_VIEW_HOLD = !!GRAPH_MATH_VIEW;
        graphRequestDraw();
      });
      graphSizeObserver.observe(graphWrap);
    }
    if ($('#graphSaveMemory')) {
      $('#graphSaveMemory').addEventListener('click', function () { graphRememberCurrent(false); });
    }
    if ($('#graphSaveFormula')) {
      $('#graphSaveFormula').addEventListener('click', function () {
        var data;
        try { data = graphReadInputs(); } catch (err) { toast(err.message); return; }
        graphRememberCurrent(true);
        if (typeof saveGraphFormulaToLibrary === 'function') {
          saveGraphFormulaToLibrary(data.expr, data.xmin, data.xmax);
        }
      });
    }
    if ($('#graphRelRun')) {
      $('#graphRelRun').addEventListener('click', graphRunRelation);
    }

    $$('#graphViewTabs .chip[data-graph-view]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        graphViewApply(chip.dataset.graphView, true);
        setTimeout(drawGraph, 220);
      });
    });
    ['graphPhysA', 'graphPhysB', 'graphPhysC'].forEach(function (id) {
      var input = $('#' + id);
      if (input) {
        input.addEventListener('input', function () {
          if (GRAPH_MODEL_VIEW === 'physics') {
            graphPhysicsSaveInputs();
            graphPhysicsRenderPresets();
            drawGraph();
          }
        });
      }
    });
    $$('#graphPhysicsTypes .chip[data-physics-type]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        graphPhysicsApplyType(chip.dataset.physicsType, true);
      });
    });
    var customX = $('#graphCustomXSelect');
    if (customX) {
      customX.addEventListener('change', function () {
        PHYSICS_CUSTOM.xVar = customX.value;
        store.set(PHYSICS_CUSTOM_KEY, PHYSICS_CUSTOM);
        graphPhysicsRenderCustomPresets();
        drawGraph();
      });
    }
    var customY = $('#graphCustomYExpr');
    if (customY) {
      customY.addEventListener('input', function () {
        PHYSICS_CUSTOM.yExpr = customY.value;
        store.set(PHYSICS_CUSTOM_KEY, PHYSICS_CUSTOM);
        graphPhysicsRenderCustomPresets();
        drawGraph();
      });
    }
    ['graphPhysicsDraw', 'graphBioDraw', 'graphChemDraw'].forEach(function (id) {
      var button = $('#' + id);
      if (button) button.addEventListener('click', drawGraph);
    });
    $$('#graphBioModels [data-bio-model]').forEach(function (button) {
      button.addEventListener('click', function () {
        graphBioSetModel(button.dataset.bioModel);
      });
    });
    ['graphBioA', 'graphBioB', 'graphBioC'].forEach(function (id) {
      var input = $('#' + id);
      if (input) {
        input.addEventListener('input', function () {
          if (GRAPH_MODEL_VIEW === 'biology') drawGraph();
        });
      }
    });
    ['graphBoundWater', 'graphFreeWater'].forEach(function (id) {
      var input = $('#' + id);
      if (input) {
        input.addEventListener('input', function () {
          if (GRAPH_MODEL_VIEW === 'biology') drawGraph();
        });
      }
    });
    $$('#graphPaneBiology [data-bio-preset]').forEach(function (button) {
      button.addEventListener('click', function () {
        $$('#graphPaneBiology [data-bio-preset]').forEach(function (item) { item.classList.remove('active'); });
        button.classList.add('active');
        var preset = button.dataset.bioPreset;
        $('#graphBoundWater').value = preset === 'dormant' ? '70' : preset === 'growing' ? '45' : '60';
        $('#graphFreeWater').value = preset === 'dormant' ? '30' : preset === 'growing' ? '55' : '40';
        drawGraph();
      });
    });
    if ($('#graphPhysicsReset')) {
      $('#graphPhysicsReset').addEventListener('click', function () {
        var meta = graphPhysicsMeta();
        PHYSICS_GRAPH_STATE[PHYSICS_GRAPH_TYPE] = meta.fields.map(function (field) { return field.value; });
        if (PHYSICS_GRAPH_TYPE === 'custom') {
          PHYSICS_CUSTOM = { xVar: 't', yExpr: 'x/t' };
          store.set(PHYSICS_CUSTOM_KEY, PHYSICS_CUSTOM);
          graphPhysicsFillCustomInputs();
          graphPhysicsRenderCustomPresets();
        }
        graphPhysicsFillInputs();
        graphPhysicsRenderPresets();
        drawGraph();
      });
    }
    if ($('#graphBioReset')) {
      $('#graphBioReset').addEventListener('click', function () {
        if (graphBioCurrentModel() === 'water') {
          $('#graphBoundWater').value = '60';
          $('#graphFreeWater').value = '40';
          $$('#graphPaneBiology [data-bio-preset]').forEach(function (item) {
            item.classList.toggle('active', item.dataset.bioPreset === 'active');
          });
        } else {
          graphBioSyncFields();
        }
        drawGraph();
      });
    }
    if ($('#graphChemModel')) {
      $('#graphChemModel').addEventListener('change', function () {
        graphChemStopTimers();
        graphChemSyncFields();
        drawGraph();
      });
    }
    ['graphChemElement', 'graphChemParticleState', 'graphChemCharge', 'graphChemHydrate'].forEach(function (id) {
      var input = $('#' + id);
      if (input) input.addEventListener('change', function () {
        if (id === 'graphChemParticleState' || id === 'graphChemCharge') graphChemSyncFields();
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
      });
    });
    if ($('#graphChemPreset')) {
      $('#graphChemPreset').addEventListener('change', drawGraph);
    }
    if ($('#graphChemCount')) {
      $('#graphChemCount').addEventListener('input', drawGraph);
    }
    ['graphChemA', 'graphChemB', 'graphChemC'].forEach(function (id) {
      var input = $('#' + id);
      if (input) {
        input.addEventListener('input', function () {
          if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
        });
      }
    });
    if ($('#graphChemCatalyst')) {
      $('#graphChemCatalyst').addEventListener('change', function () {
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
      });
    }
    if ($('#graphChemSalt')) {
      $('#graphChemSalt').addEventListener('change', function () {
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
      });
    }
    if ($('#graphChemIndicator')) {
      $('#graphChemIndicator').addEventListener('change', function () {
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
      });
    }
    if ($('#graphChemTitrationV')) {
      $('#graphChemTitrationV').addEventListener('input', function () {
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
      });
    }
    if ($('#graphChemTitrationPlay')) {
      $('#graphChemTitrationPlay').addEventListener('click', function () {
        var range = $('#graphChemTitrationV');
        if (!range || graphChemCurrentModel() !== 'titration') return;
        if (GRAPH_CHEM_TITRATION_TIMER) {
          clearInterval(GRAPH_CHEM_TITRATION_TIMER);
          GRAPH_CHEM_TITRATION_TIMER = 0;
          $('#graphChemTitrationPlay').textContent = '自动滴定';
          return;
        }
        var vMax = Math.max(5, Math.abs(Number($('#graphChemC') ? $('#graphChemC').value : 25) || 25));
        range.max = String(vMax);
        range.value = '0';
        $('#graphChemTitrationPlay').textContent = '暂停滴定';
        drawGraph();
        GRAPH_CHEM_TITRATION_TIMER = setInterval(function () {
          var current = Number(range.value) || 0;
          var next = Math.min(vMax, current + vMax / 140);
          range.value = String(next);
          drawGraph();
          if (next >= vMax) {
            clearInterval(GRAPH_CHEM_TITRATION_TIMER);
            GRAPH_CHEM_TITRATION_TIMER = 0;
            $('#graphChemTitrationPlay').textContent = '自动滴定';
          }
        }, 55);
      });
    }
    function graphChemAnimateTemp(target) {
      if (GRAPH_CHEM_TEMP_RAF) cancelAnimationFrame(GRAPH_CHEM_TEMP_RAF);
      var input = $('#graphChemA');
      if (!input || graphChemCurrentModel() !== 'solubility') return;
      var from = Math.max(0, Math.min(100, Number(input.value) || 0));
      var start = 0;
      function step(ts) {
        if (!start) start = ts;
        var u = Math.min(1, (ts - start) / 520);
        var eased = u * u * (3 - 2 * u);
        input.value = String(graphPractical(from + (target - from) * eased));
        if (GRAPH_MODEL_VIEW === 'chemistry') drawGraph();
        if (u < 1) GRAPH_CHEM_TEMP_RAF = requestAnimationFrame(step);
        else {
          GRAPH_CHEM_TEMP_RAF = 0;
          input.value = String(target);
          drawGraph();
        }
      }
      GRAPH_CHEM_TEMP_RAF = requestAnimationFrame(step);
    }
    if ($('#graphChemSolCool')) {
      $('#graphChemSolCool').addEventListener('click', function () { graphChemAnimateTemp(20); });
    }
    if ($('#graphChemSolHeat')) {
      $('#graphChemSolHeat').addEventListener('click', function () { graphChemAnimateTemp(100); });
    }
    graphBioSyncFields();
    graphChemSyncFields();
    graphNormalizeCurveRows();
    graphSyncViewControlState();
    graphViewApply(GRAPH_MODEL_VIEW, false);
    graphSyncAnalysisUI();
    graphRenderMemory();
    graphRenderPath();
    drawGraph();
  }

  document.addEventListener('keydown', function (event) {
    if (!$('#panel-calc').classList.contains('active')) return;
    var tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;

    var key = event.key;
    if (/^[0-9.+\-*/^!%()]$/.test(key)) { handleCalcKey(key); event.preventDefault(); }
    else if (key === 'Enter' || key === '=') { handleCalcKey('='); event.preventDefault(); }
    else if (key === 'Backspace') { handleCalcKey('back'); event.preventDefault(); }
    else if (key === 'Escape') { handleCalcKey('C'); }
  });

  /* ---------- 单位换算 ---------- */
  var UNITS = window.MOJU_UNITS_FULL || {
    length: {
      label: '长度',
      units: [
        { key: 'nm', name: '纳米 nm', factor: 1e-9 },
        { key: 'um', name: '微米 μm', factor: 1e-6 },
        { key: 'mm', name: '毫米 mm', factor: 0.001 },
        { key: 'cm', name: '厘米 cm', factor: 0.01 },
        { key: 'dm', name: '分米 dm', factor: 0.1 },
        { key: 'm', name: '米 m', factor: 1 },
        { key: 'km', name: '千米 km', factor: 1000 },
        { key: 'in', name: '英寸 in', factor: 0.0254 },
        { key: 'ft', name: '英尺 ft', factor: 0.3048 },
        { key: 'yd', name: '码 yd', factor: 0.9144 },
        { key: 'mi', name: '英里 mi', factor: 1609.344 },
        { key: 'nmi', name: '海里 nmi', factor: 1852 },
        { key: 'li', name: '里', factor: 500 },
        { key: 'chi', name: '尺', factor: 1 / 3 },
        { key: 'cun', name: '寸', factor: 1 / 30 }
      ],
      defaults: ['m', 'cm']
    },
    area: {
      label: '面积',
      units: [
        { key: 'mm2', name: '平方毫米 mm²', factor: 1e-6 },
        { key: 'cm2', name: '平方厘米 cm²', factor: 1e-4 },
        { key: 'm2', name: '平方米 m²', factor: 1 },
        { key: 'dm2', name: '平方分米 dm²', factor: 0.01 },
        { key: 'km2', name: '平方千米 km²', factor: 1e6 },
        { key: 'ha', name: '公顷 ha', factor: 1e4 },
        { key: 'mu', name: '亩', factor: 666.6666667 },
        { key: 'ft2', name: '平方英尺 ft²', factor: 0.09290304 },
        { key: 'in2', name: '平方英寸 in²', factor: 0.00064516 }
      ],
      defaults: ['m2', 'cm2']
    },
    volume: {
      label: '体积',
      units: [
        { key: 'mm3', name: '立方毫米 mm³', factor: 1e-6 },
        { key: 'cm3', name: '立方厘米 cm³', factor: 0.001 },
        { key: 'ml', name: '毫升 mL', factor: 0.001 },
        { key: 'l', name: '升 L', factor: 1 },
        { key: 'm3', name: '立方米 m³', factor: 1000 },
        { key: 'galus', name: '加仑(美) gal', factor: 3.785411784 },
        { key: 'floz', name: '液量盎司(美) fl oz', factor: 0.0295735295625 },
        { key: 'galuk', name: '加仑(英) gal', factor: 4.54609 },
        { key: 'cup', name: '杯(美) cup', factor: 0.2365882365 }
      ],
      defaults: ['l', 'ml']
    },
    mass: {
      label: '质量',
      units: [
        { key: 'mg', name: '毫克 mg', factor: 1e-6 },
        { key: 'g', name: '克 g', factor: 0.001 },
        { key: 'kg', name: '千克 kg', factor: 1 },
        { key: 't', name: '吨 t', factor: 1000 },
        { key: 'lb', name: '磅 lb', factor: 0.45359237 },
        { key: 'oz', name: '盎司 oz', factor: 0.028349523125 },
        { key: 'jin', name: '斤', factor: 0.5 },
        { key: 'liang', name: '两', factor: 0.05 },
        { key: 'qian', name: '钱', factor: 0.005 }
      ],
      defaults: ['kg', 'g']
    },
    temperature: {
      label: '温度',
      units: [
        { key: 'c', name: '摄氏度 °C' },
        { key: 'f', name: '华氏度 °F' },
        { key: 'k', name: '开尔文 K' }
      ],
      defaults: ['c', 'f']
    },
    speed: {
      label: '速度',
      units: [
        { key: 'ms', name: '米/秒 m/s', factor: 1 },
        { key: 'kmh', name: '千米/时 km/h', factor: 1 / 3.6 },
        { key: 'mph', name: '英里/时 mph', factor: 0.44704 },
        { key: 'knot', name: '节 kn', factor: 0.5144444444 },
        { key: 'fts', name: '英尺/秒 ft/s', factor: 0.3048 }
      ],
      defaults: ['kmh', 'ms']
    },
    time: {
      label: '时间',
      units: [
        { key: 'ms', name: '毫秒 ms', factor: 0.001 },
        { key: 's', name: '秒 s', factor: 1 },
        { key: 'min', name: '分钟 min', factor: 60 },
        { key: 'h', name: '小时 h', factor: 3600 },
        { key: 'day', name: '天 d', factor: 86400 },
        { key: 'week', name: '周', factor: 604800 }
      ],
      defaults: ['h', 'min']
    },
    pressure: {
      label: '压强',
      units: [
        { key: 'pa', name: '帕 Pa', factor: 1 },
        { key: 'kpa', name: '千帕 kPa', factor: 1e3 },
        { key: 'mpa', name: '兆帕 MPa', factor: 1e6 },
        { key: 'bar', name: '巴 bar', factor: 1e5 },
        { key: 'atm', name: '标准大气压 atm', factor: 101325 },
        { key: 'mmhg', name: '毫米汞柱 mmHg', factor: 133.322387415 },
        { key: 'psi', name: '磅/平方英寸 psi', factor: 6894.757293168 }
      ],
      defaults: ['atm', 'kpa']
    },
    force: {
      label: '力',
      units: [
        { key: 'n', name: '牛顿 N', factor: 1 },
        { key: 'kn', name: '千牛 kN', factor: 1000 },
        { key: 'dyn', name: '达因 dyn', factor: 1e-5 },
        { key: 'kgf', name: '千克力 kgf', factor: 9.80665 },
        { key: 'lbf', name: '磅力 lbf', factor: 4.4482216152605 }
      ],
      defaults: ['n', 'kgf']
    },
    energy: {
      label: '能量',
      units: [
        { key: 'j', name: '焦 J', factor: 1 },
        { key: 'kj', name: '千焦 kJ', factor: 1000 },
        { key: 'cal', name: '卡 cal', factor: 4.184 },
        { key: 'kcal', name: '千卡 kcal', factor: 4184 },
        { key: 'wh', name: '瓦时 Wh', factor: 3600 },
        { key: 'kwh', name: '千瓦时 kWh', factor: 3.6e6 },
        { key: 'ev', name: '电子伏 eV', factor: 1.602176634e-19 },
        { key: 'btu', name: '英热单位 BTU', factor: 1055.05585262 }
      ],
      defaults: ['j', 'cal']
    },
    power: {
      label: '功率',
      units: [
        { key: 'w', name: '瓦 W', factor: 1 },
        { key: 'kw', name: '千瓦 kW', factor: 1000 },
        { key: 'mw', name: '兆瓦 MW', factor: 1e6 },
        { key: 'hp', name: '马力(英) hp', factor: 745.6998715823 },
        { key: 'ps', name: '马力(米制) PS', factor: 735.49875 }
      ],
      defaults: ['w', 'kw']
    },
    charge: {
      label: '电荷',
      units: [
        { key: 'c', name: '库仑 C', factor: 1 },
        { key: 'mc', name: '毫库 mC', factor: 0.001 },
        { key: 'uc', name: '微库 μC', factor: 1e-6 },
        { key: 'ah', name: '安时 Ah', factor: 3600 },
        { key: 'mah', name: '毫安时 mAh', factor: 3.6 }
      ],
      defaults: ['c', 'ah']
    },
    current: {
      label: '电流',
      units: [
        { key: 'a', name: '安培 A', factor: 1 },
        { key: 'ma', name: '毫安 mA', factor: 0.001 },
        { key: 'ua', name: '微安 μA', factor: 1e-6 },
        { key: 'ka', name: '千安 kA', factor: 1000 }
      ],
      defaults: ['a', 'ma']
    },
    voltage: {
      label: '电压',
      units: [
        { key: 'v', name: '伏特 V', factor: 1 },
        { key: 'mv', name: '毫伏 mV', factor: 0.001 },
        { key: 'kv', name: '千伏 kV', factor: 1000 }
      ],
      defaults: ['v', 'mv']
    },
    resistance: {
      label: '电阻',
      units: [
        { key: 'ohm', name: '欧姆 Ω', factor: 1 },
        { key: 'kohm', name: '千欧 kΩ', factor: 1000 },
        { key: 'mohm', name: '兆欧 MΩ', factor: 1e6 }
      ],
      defaults: ['ohm', 'kohm']
    },
    capacitance: {
      label: '电容',
      units: [
        { key: 'f', name: '法 F', factor: 1 },
        { key: 'mf', name: '毫法 mF', factor: 0.001 },
        { key: 'uf', name: '微法 μF', factor: 1e-6 },
        { key: 'nf', name: '纳法 nF', factor: 1e-9 },
        { key: 'pf', name: '皮法 pF', factor: 1e-12 }
      ],
      defaults: ['uf', 'nf']
    },
    frequency: {
      label: '频率',
      units: [
        { key: 'hz', name: '赫兹 Hz', factor: 1 },
        { key: 'khz', name: '千赫 kHz', factor: 1e3 },
        { key: 'mhz', name: '兆赫 MHz', factor: 1e6 },
        { key: 'ghz', name: '吉赫 GHz', factor: 1e9 }
      ],
      defaults: ['hz', 'khz']
    },
    angle: {
      label: '角度',
      units: [
        { key: 'rad', name: '弧度 rad', factor: 1 },
        { key: 'deg', name: '度 °', factor: Math.PI / 180 },
        { key: 'grad', name: '百分度 grad', factor: Math.PI / 200 },
        { key: 'turn', name: '圈 turn', factor: Math.PI * 2 }
      ],
      defaults: ['deg', 'rad']
    },
    data: {
      label: '数据量',
      units: [
        { key: 'bit', name: '比特 bit', factor: 0.125 },
        { key: 'b', name: '字节 B', factor: 1 },
        { key: 'kb', name: 'KB', factor: 1024 },
        { key: 'mb', name: 'MB', factor: 1024 * 1024 },
        { key: 'gb', name: 'GB', factor: 1024 * 1024 * 1024 },
        { key: 'tb', name: 'TB', factor: 1024 * 1024 * 1024 * 1024 }
      ],
      defaults: ['mb', 'gb']
    },
    amount: {
      label: '物质的量',
      units: [
        { key: 'mol', name: '摩尔 mol', factor: 1 },
        { key: 'mmol', name: '毫摩尔 mmol', factor: 0.001 },
        { key: 'umol', name: '微摩尔 μmol', factor: 1e-6 },
        { key: 'kmol', name: '千摩尔 kmol', factor: 1000 }
      ],
      defaults: ['mol', 'mmol']
    },
    concentration: {
      label: '摩尔浓度',
      units: [
        { key: 'moll', name: '摩尔/升 mol/L', factor: 1 },
        { key: 'mmoll', name: '毫摩尔/升 mmol/L', factor: 0.001 },
        { key: 'umoll', name: '微摩尔/升 μmol/L', factor: 1e-6 },
        { key: 'molm3', name: '摩尔/立方米 mol/m³', factor: 0.001 }
      ],
      defaults: ['moll', 'mmoll']
    },
    molarMass: {
      label: '摩尔质量',
      units: [
        { key: 'gmol', name: '克/摩尔 g/mol', factor: 1 },
        { key: 'kgmol', name: '千克/摩尔 kg/mol', factor: 1000 },
        { key: 'mgmol', name: '毫克/摩尔 mg/mol', factor: 0.001 }
      ],
      defaults: ['gmol', 'kgmol']
    },
    density: {
      label: '密度',
      units: [
        { key: 'kgm3', name: '千克/立方米 kg/m³', factor: 1 },
        { key: 'gcm3', name: '克/立方厘米 g/cm³', factor: 1000 },
        { key: 'gl', name: '克/升 g/L', factor: 1 },
        { key: 'kgl', name: '千克/升 kg/L', factor: 1000 },
        { key: 'tm3', name: '吨/立方米 t/m³', factor: 1000 }
      ],
      defaults: ['gcm3', 'kgl']
    }
  };

  var unitFrom = $('#unitFrom');
  var unitTo = $('#unitTo');
  var unitFromSelect = $('#unitFromSelect');
  var unitToSelect = $('#unitToSelect');
  var unitHint = $('#unitHint');
  var unitCatSelect = $('#unitCatSelect');
  var unitCatHint = $('#unitCatHint');
  var unitCat = 'length';

  function toCelsius(value, unit) {
    if (unit === 'f') return (value - 32) * 5 / 9;
    if (unit === 'k') return value - 273.15;
    if (unit === 'r') return value * 5 / 9 - 273.15;
    return value;
  }

  function fromCelsius(value, unit) {
    if (unit === 'f') return value * 9 / 5 + 32;
    if (unit === 'k') return value + 273.15;
    if (unit === 'r') return (value + 273.15) * 9 / 5;
    return value;
  }

  function convertUnit(value, from, to) {
    var config = UNITS[unitCat];
    if (unitCat === 'temperature') {
      return fromCelsius(toCelsius(value, from), to);
    }
    var fromUnit = config.units.filter(function (u) { return u.key === from; })[0];
    var toUnit = config.units.filter(function (u) { return u.key === to; })[0];
    return value * fromUnit.factor / toUnit.factor;
  }

  function unitName(key) {
    var unit = UNITS[unitCat].units.filter(function (u) { return u.key === key; })[0];
    return unit ? (unit.display || unit.name) : key;
  }

  function renderUnitOptions() {
    var config = UNITS[unitCat];
    var options = config.units.map(function (unit) {
      return '<option value="' + unit.key + '">' + (unit.display || unit.name) + '</option>';
    }).join('');
    unitFromSelect.innerHTML = options;
    unitToSelect.innerHTML = options;
    unitFromSelect.value = config.defaults[0];
    unitToSelect.value = config.defaults[1];
    if (unitCatHint) unitCatHint.textContent = (config.displayLabel || config.label) + ' · ' + config.units.length + ' 种单位';
    updateUnit();
  }

  function updateUnit() {
    var value = parseFloat(unitFrom.value);
    if (isNaN(value)) { unitTo.value = ''; return; }
    var result = convertUnit(value, unitFromSelect.value, unitToSelect.value);
    var rounded = Math.round(result * 1e8) / 1e8;
    unitTo.value = String(rounded);

    var one = convertUnit(1, unitFromSelect.value, unitToSelect.value);
    unitHint.textContent = '1 ' + unitName(unitFromSelect.value) + ' = ' +
      calcFmt(one) + ' ' + unitName(unitToSelect.value);
  }

  unitFrom.addEventListener('input', updateUnit);
  unitFromSelect.addEventListener('change', updateUnit);
  unitToSelect.addEventListener('change', updateUnit);

  $('#unitSwap').addEventListener('click', function () {
    var from = unitFromSelect.value;
    unitFromSelect.value = unitToSelect.value;
    unitToSelect.value = from;
    updateUnit();
  });

  if (unitCatSelect) {
    unitCatSelect.innerHTML = Object.keys(UNITS).map(function (key) {
      return '<option value="' + key + '">' + UNITS[key].label + '</option>';
    }).join('');
    unitCatSelect.value = unitCat;
    unitCatSelect.addEventListener('change', function () {
      unitCat = unitCatSelect.value;
      renderUnitOptions();
    });
  }

  if (window.MOJ_CORE) window.MOJ_CORE.ingestUnits(UNITS, 'app-fallback');
  renderUnitOptions();

  /* ---------- 公式库 ---------- */
  var FORMULA_CAT = 'math';
  var FORMULA_ID = '';
  var FORMULA_PATH = '';
  var FORMULA_KIND = 'all';
  var FORMULA_LEVEL = '';
  var FORMULA_USE = '';

  var FORMULAS = [
    {
      id: 'quad', cat: 'math', name: '一元二次方程求根', formula: 'x = (−b ± √(b²−4ac)) / 2a',
      desc: '判别式 Δ 决定实根个数；a 不能为 0。', unit: '',
      vars: [
        { k: 'a', label: '二次项系数 a', def: 1 },
        { k: 'b', label: '一次项系数 b', def: -3 },
        { k: 'c', label: '常数项 c', def: 2 }
      ],
      calc: function (v) {
        if (v.a === 0) throw new Error('a 不能为 0');
        var d = v.b * v.b - 4 * v.a * v.c;
        var steps = ['Δ = b² − 4ac = ' + calcSq(v.b) + '² − 4×' + calcFmt(v.a) + '×' + calcFmt(v.c) + ' = ' + calcFmt(d)];
        if (d < 0) {
          var re = -v.b / (2 * v.a);
          var im = Math.sqrt(-d) / (2 * v.a);
          steps.push('x₁ = ' + calcFmt(re) + ' + ' + calcFmt(Math.abs(im)) + 'i', 'x₂ = ' + calcFmt(re) + ' − ' + calcFmt(Math.abs(im)) + 'i');
          return { display: 'x₁ = ' + calcFmt(re) + ' + ' + calcFmt(Math.abs(im)) + 'i；x₂ = ' + calcFmt(re) + ' − ' + calcFmt(Math.abs(im)) + 'i', steps: steps };
        }
        var x1 = (-v.b + Math.sqrt(d)) / (2 * v.a);
        var x2 = (-v.b - Math.sqrt(d)) / (2 * v.a);
        steps.push('x₁ = (−b + √Δ) / 2a = ' + calcFmt(x1), 'x₂ = (−b − √Δ) / 2a = ' + calcFmt(x2));
        return { display: d === 0 ? 'x₁ = x₂ = ' + calcFmt(x1) : 'x₁ = ' + calcFmt(x1) + '；x₂ = ' + calcFmt(x2), steps: steps };
      }
    },
    {
      id: 'pyth', cat: 'math', name: '勾股定理', formula: 'c = √(a² + b²)', desc: '直角三角形斜边长度。', unit: '',
      vars: [{ k: 'a', label: '直角边 a', def: 3 }, { k: 'b', label: '直角边 b', def: 4 }],
      expr: 'sqrt(a^2+b^2)'
    },
    {
      id: 'arith', cat: 'math', name: '等差数列求和', formula: 'Sₙ = n(a₁ + aₙ) / 2', desc: '已知首项、末项与项数。', unit: '',
      vars: [{ k: 'a1', label: '首项 a₁', def: 1 }, { k: 'an', label: '末项 aₙ', def: 10 }, { k: 'n', label: '项数 n', def: 10 }],
      expr: 'n*(a1+an)/2'
    },
    {
      id: 'comb', cat: 'math', name: '组合数 C(n,k)', formula: 'C(n,k) = n!/[k!(n−k)!]', desc: 'n 个里选 k 个的方案数。', unit: '',
      vars: [{ k: 'n', label: '总数 n', def: 10 }, { k: 'k', label: '取出 k', def: 3 }],
      expr: 'n!/(k!*(n-k)!)'
    },
    {
      id: 'circle', cat: 'math', name: '圆面积', formula: 'S = πr²', desc: '半径求面积，π 取 3.14159。', unit: '',
      vars: [{ k: 'r', label: '半径 r', def: 2 }], expr: 'pi*r^2'
    },
    {
      id: 'dist', cat: 'math', name: '两点距离', formula: 'd = √((x₂−x₁)² + (y₂−y₁)²)', desc: '平面直角坐标系两点间距离。', unit: '',
      vars: [{ k: 'x1', label: 'x₁', def: 0 }, { k: 'y1', label: 'y₁', def: 0 }, { k: 'x2', label: 'x₂', def: 3 }, { k: 'y2', label: 'y₂', def: 4 }],
      expr: 'sqrt((x2-x1)^2+(y2-y1)^2)'
    },
    {
      id: 'v', cat: 'physics', name: '匀变速直线运动 · 速度', formula: 'v = v₀ + at', desc: '初速度、加速度与时间。', unit: 'm/s',
      vars: [{ k: 'v0', label: '初速度 v₀', def: 0, unit: 'm/s' }, { k: 'a', label: '加速度 a', def: 2, unit: 'm/s²' }, { k: 't', label: '时间 t', def: 3, unit: 's' }],
      expr: 'v0+a*t'
    },
    {
      id: 's', cat: 'physics', name: '匀变速直线运动 · 位移', formula: 's = v₀t + ½at²', desc: '由初速度、加速度与时间求位移。', unit: 'm',
      vars: [{ k: 'v0', label: '初速度 v₀', def: 0, unit: 'm/s' }, { k: 'a', label: '加速度 a', def: 2, unit: 'm/s²' }, { k: 't', label: '时间 t', def: 3, unit: 's' }],
      expr: 'v0*t+0.5*a*t^2'
    },
    {
      id: 'newton', cat: 'physics', name: '牛顿第二定律', formula: 'F = ma', desc: '质量与加速度求合外力。', unit: 'N',
      vars: [{ k: 'm', label: '质量 m', def: 2, unit: 'kg' }, { k: 'a', label: '加速度 a', def: 3, unit: 'm/s²' }],
      expr: 'm*a'
    },
    {
      id: 'ek', cat: 'physics', name: '动能', formula: 'Eₖ = ½mv²', desc: '质量与速度求动能。', unit: 'J',
      vars: [{ k: 'm', label: '质量 m', def: 2, unit: 'kg' }, { k: 'v', label: '速度 v', def: 3, unit: 'm/s' }],
      expr: '0.5*m*v^2'
    },
    {
      id: 'ep', cat: 'physics', name: '重力势能', formula: 'Eₚ = mgh', desc: 'g 默认取 9.8 m/s²。', unit: 'J',
      vars: [{ k: 'm', label: '质量 m', def: 2, unit: 'kg' }, { k: 'g', label: '重力加速度 g', def: 9.8, unit: 'm/s²' }, { k: 'h', label: '高度 h', def: 3, unit: 'm' }],
      expr: 'm*g*h'
    },
    {
      id: 'ohm', cat: 'physics', name: '欧姆定律', formula: 'U = IR', desc: '电流与电阻求电压。', unit: 'V',
      vars: [{ k: 'i', label: '电流 I', def: 2, unit: 'A' }, { k: 'r', label: '电阻 R', def: 5, unit: 'Ω' }],
      expr: 'i*r'
    },
    {
      id: 'power', cat: 'physics', name: '电功率', formula: 'P = UI', desc: '电压与电流求功率。', unit: 'W',
      vars: [{ k: 'u', label: '电压 U', def: 12, unit: 'V' }, { k: 'i', label: '电流 I', def: 2, unit: 'A' }],
      expr: 'u*i'
    },
    {
      id: 'work', cat: 'physics', name: '恒力做功', formula: 'W = Fs·cosθ', desc: 'θ 为力与位移夹角，按角度制。', unit: 'J',
      vars: [{ k: 'f', label: '力 F', def: 10, unit: 'N' }, { k: 's', label: '位移 s', def: 2, unit: 'm' }, { k: 'theta', label: '夹角 θ', def: 60, unit: '°' }],
      expr: 'f*s*cosd(theta)'
    },
    {
      id: 'pressure', cat: 'physics', name: '压强', formula: 'p = F/S', desc: '压力与受力面积。', unit: 'Pa',
      vars: [{ k: 'f', label: '压力 F', def: 100, unit: 'N' }, { k: 's', label: '面积 S', def: 0.5, unit: 'm²' }],
      expr: 'f/s'
    },
    {
      id: 'liquid', cat: 'physics', name: '液体压强', formula: 'p = ρgh', desc: 'ρ 为密度，g 取 9.8。', unit: 'Pa',
      vars: [{ k: 'rho', label: '密度 ρ', def: 1000, unit: 'kg/m³' }, { k: 'g', label: '重力加速度 g', def: 9.8, unit: 'm/s²' }, { k: 'h', label: '深度 h', def: 2, unit: 'm' }],
      expr: 'rho*g*h'
    },
    {
      id: 'buoy', cat: 'physics', name: '浮力', formula: 'F = ρgV', desc: '排开液体的体积。', unit: 'N',
      vars: [{ k: 'rho', label: '液体密度 ρ', def: 1000, unit: 'kg/m³' }, { k: 'g', label: '重力加速度 g', def: 9.8, unit: 'm/s²' }, { k: 'v', label: '排开体积 V', def: 0.002, unit: 'm³' }],
      expr: 'rho*g*v'
    },
    {
      id: 'gas', cat: 'physics', name: '理想气体状态方程', formula: 'p = nRT / V', desc: 'R 取 8.314 J/(mol·K)，T 用开尔文。', unit: 'Pa',
      vars: [{ k: 'n', label: '物质的量 n', def: 1, unit: 'mol' }, { k: 't', label: '温度 T', def: 300, unit: 'K' }, { k: 'v', label: '体积 V', def: 0.024, unit: 'm³' }],
      expr: 'n*8.314*t/v'
    },
    {
      id: 'wave', cat: 'physics', name: '波速公式', formula: 'v = λf', desc: '波长与频率。', unit: 'm/s',
      vars: [{ k: 'lambda', label: '波长 λ', def: 0.5, unit: 'm' }, { k: 'f', label: '频率 f', def: 2, unit: 'Hz' }],
      expr: 'lambda*f'
    },
    {
      id: 'amount', cat: 'chem', name: '物质的量', formula: 'n = m / M', desc: '质量除以摩尔质量。', unit: 'mol',
      vars: [{ k: 'm', label: '质量 m', def: 36, unit: 'g' }, { k: 'mm', label: '摩尔质量 M', def: 18, unit: 'g/mol' }],
      expr: 'm/mm'
    },
    {
      id: 'conc', cat: 'chem', name: '物质的量浓度', formula: 'c = n / V', desc: 'V 用升。', unit: 'mol/L',
      vars: [{ k: 'n', label: '物质的量 n', def: 0.5, unit: 'mol' }, { k: 'v', label: '溶液体积 V', def: 2, unit: 'L' }],
      expr: 'n/v'
    },
    {
      id: 'dilute', cat: 'chem', name: '溶液稀释', formula: 'c₂ = c₁V₁ / V₂', desc: '稀释前后溶质守恒。', unit: 'mol/L',
      vars: [{ k: 'c1', label: '原浓度 c₁', def: 1, unit: 'mol/L' }, { k: 'v1', label: '原体积 V₁', def: 0.1, unit: 'L' }, { k: 'v2', label: '稀释后体积 V₂', def: 0.5, unit: 'L' }],
      expr: 'c1*v1/v2'
    },
    {
      id: 'molar', cat: 'chem', name: '摩尔质量', formula: 'M = m / n', desc: '质量除以物质的量。', unit: 'g/mol',
      vars: [{ k: 'm', label: '质量 m', def: 18, unit: 'g' }, { k: 'n', label: '物质的量 n', def: 1, unit: 'mol' }],
      expr: 'm/n'
    },
    {
      id: 'gasvol', cat: 'chem', name: '标准状况气体体积', formula: 'V = n × 22.4', desc: '0 ℃、101 kPa 下的近似值，单位升。', unit: 'L',
      vars: [{ k: 'n', label: '物质的量 n', def: 2, unit: 'mol' }], expr: 'n*22.4'
    },
    {
      id: 'ph', cat: 'chem', name: 'pH 计算', formula: 'pH = −lg[H⁺]', desc: '输入氢离子浓度（mol/L）。', unit: '',
      vars: [{ k: 'h', label: '氢离子浓度 [H⁺]', def: 0.001, unit: 'mol/L' }],
      calc: function (v) {
        if (v.h <= 0) throw new Error('浓度必须大于 0');
        var ph = -Math.log10(v.h);
        return { value: ph, steps: ['pH = −lg(' + calcFmt(v.h) + ') = ' + calcFmt(ph)] };
      }
    },
    {
      id: 'cosine', cat: 'math', name: '余弦定理', formula: 'c = √(a² + b² − 2ab·cosC)', desc: '已知两边及夹角求第三边，C 按角度制。', unit: '',
      vars: [{ k: 'a', label: '边 a', def: 3 }, { k: 'b', label: '边 b', def: 4 }, { k: 'cc', label: '夹角 C', def: 90, unit: '°' }],
      expr: 'sqrt(a^2+b^2-2*a*b*cosd(cc))'
    },
    {
      id: 'sphere', cat: 'math', name: '球体积', formula: 'V = 4/3 πr³', desc: '半径求球的体积。', unit: '',
      vars: [{ k: 'r', label: '半径 r', def: 3 }], expr: '4/3*pi*r^3'
    },
    {
      id: 'geom', cat: 'math', name: '等比数列求和', formula: 'Sₙ = a₁(1−qⁿ)/(1−q)', desc: 'q = 1 时退化为 n·a₁。', unit: '',
      vars: [{ k: 'a1', label: '首项 a₁', def: 1 }, { k: 'q', label: '公比 q', def: 2 }, { k: 'n', label: '项数 n', def: 10 }],
      calc: function (v) {
        var s = v.q === 1 ? v.a1 * v.n : v.a1 * (1 - Math.pow(v.q, v.n)) / (1 - v.q);
        return { value: s, steps: ['Sₙ = ' + calcFmt(v.a1) + '×(1−' + calcFmt(v.q) + '^' + calcFmt(v.n) + ')/(1−' + calcFmt(v.q) + ')', '结果：' + calcFmt(s)] };
      }
    },
    {
      id: 'heat', cat: 'physics', name: '热量计算', formula: 'Q = cmΔt', desc: '比热容、质量与温度变化。', unit: 'J',
      vars: [{ k: 'c', label: '比热容 c', def: 4200, unit: 'J/(kg·℃)' }, { k: 'm', label: '质量 m', def: 1, unit: 'kg' }, { k: 'dt', label: '温差 Δt', def: 10, unit: '℃' }],
      expr: 'c*m*dt'
    },
    {
      id: 'parallel', cat: 'physics', name: '电阻并联', formula: 'R = R₁R₂ / (R₁ + R₂)', desc: '两个电阻并联后的总电阻。', unit: 'Ω',
      vars: [{ k: 'r1', label: '电阻 R₁', def: 6, unit: 'Ω' }, { k: 'r2', label: '电阻 R₂', def: 3, unit: 'Ω' }],
      expr: 'r1*r2/(r1+r2)'
    },
    {
      id: 'lorentz', cat: 'physics', name: '洛伦兹力', formula: 'F = qvB（v⊥B）', desc: '电荷垂直进入磁场受到的力。', unit: 'N',
      vars: [{ k: 'q', label: '电荷量 q', def: 0.001, unit: 'C' }, { k: 'v', label: '速度 v', def: 100, unit: 'm/s' }, { k: 'b', label: '磁感应强度 B', def: 0.5, unit: 'T' }],
      expr: 'q*v*b'
    },
    {
      id: 'gravity', cat: 'physics', name: '万有引力', formula: 'F = G·m₁m₂ / r²', desc: 'G 取 6.67×10⁻¹¹。', unit: 'N',
      vars: [{ k: 'm1', label: '质量 m₁', def: 2, unit: 'kg' }, { k: 'm2', label: '质量 m₂', def: 3, unit: 'kg' }, { k: 'r', label: '距离 r', def: 1, unit: 'm' }],
      expr: '6.67e-11*m1*m2/r^2'
    },
    {
      id: 'pendulum', cat: 'physics', name: '单摆周期', formula: 'T = 2π√(L/g)', desc: 'g 取 9.8 m/s²，结果单位秒。', unit: 's',
      vars: [{ k: 'l', label: '摆长 L', def: 1, unit: 'm' }, { k: 'g', label: '重力加速度 g', def: 9.8, unit: 'm/s²' }],
      expr: '2*pi*sqrt(l/g)'
    },
    {
      id: 'massfrac', cat: 'chem', name: '溶质质量分数', formula: 'w = m溶质 / m溶液 × 100%', desc: '结果为百分数。', unit: '%',
      vars: [{ k: 'ms', label: '溶质质量', def: 10, unit: 'g' }, { k: 'msol', label: '溶液质量', def: 100, unit: 'g' }],
      calc: function (v) {
        if (v.msol <= 0) throw new Error('溶液质量必须大于 0');
        var w = v.ms / v.msol * 100;
        return { value: w, steps: ['w = ' + calcFmt(v.ms) + ' / ' + calcFmt(v.msol) + ' × 100%', '结果：' + calcFmt(w) + '%'] };
      }
    }
  ];

  var FORMULA_MINE_KEY = 'ut.formulaSaved';
  var formulaMine = store.get(FORMULA_MINE_KEY, []);
  if (!Array.isArray(formulaMine)) formulaMine = [];
  formulaMine = formulaMine.filter(function (item) {
    return item && typeof item.expr === 'string' && item.expr.trim();
  }).slice(0, 24).map(function (item, index) {
    var xmin = Number(item.xmin);
    var xmax = Number(item.xmax);
    var safeXmin = isFinite(xmin) ? xmin : -10;
    var safeXmax = isFinite(xmax) && xmax > safeXmin ? xmax : safeXmin + 20;
    return {
      id: String(item.id || ('gf' + index + Date.now())),
      expr: item.expr.trim().slice(0, 120),
      xmin: safeXmin,
      xmax: safeXmax,
      canon: graphCanon(item.expr),
      savedAt: item.savedAt || ''
    };
  });

  function formulaMineToItem(entry) {
    return {
      id: 'mine_' + entry.id,
      cat: 'mine',
      topic: '图像记忆',
      name: 'y = ' + entry.expr,
      formula: 'y = ' + entry.expr,
      desc: '来自图像模型 · x ∈ [' + calcFmt(entry.xmin) + ', ' + calcFmt(entry.xmax) + ']；可在图像模型中重新打开。',
      unit: '',
      vars: [],
      refOnly: true,
      graph: { expr: entry.expr, xmin: entry.xmin, xmax: entry.xmax }
    };
  }

  function saveGraphFormulaToLibrary(expr, xmin, xmax) {
    var canon = graphCanon(expr);
    for (var i = 0; i < formulaMine.length; i++) {
      if (formulaMine[i].canon === canon) {
        toast('这个函数已在公式库「我的」中');
        return false;
      }
    }
    if (formulaMine.length >= 24) {
      toast('我的公式最多 24 条，先在公式库删一条');
      return false;
    }
    var entry = {
      id: 'gf' + Date.now().toString(36) + Math.floor(Math.random() * 100),
      expr: String(expr).trim().slice(0, 120),
      xmin: Number(xmin),
      xmax: Number(xmax),
      canon: canon,
      savedAt: new Date().toISOString()
    };
    formulaMine.unshift(entry);
    store.set(FORMULA_MINE_KEY, formulaMine);
    FORMULAS.push(formulaMineToItem(entry));
    if (FORMULA_CAT === 'mine') formulaRenderList(true);
    toast('已存入公式库「我的」');
    return true;
  }

  function removeFormulaMine(id) {
    formulaMine = formulaMine.filter(function (item) { return item.id !== id; });
    store.set(FORMULA_MINE_KEY, formulaMine);
    FORMULAS = FORMULAS.filter(function (item) { return item.id !== ('mine_' + id); });
    if (FORMULA_ID === ('mine_' + id)) FORMULA_ID = '';
    if (FORMULA_CAT === 'mine') formulaRenderList(true);
    toast('已从公式库删除');
  }
  var FORMULA_TOPIC_MAP = {
    quad: '方程与不等式', pyth: '平面几何', arith: '数列', comb: '排列组合', circle: '平面几何', dist: '解析几何',
    v: '运动学', s: '运动学', newton: '力与运动', ek: '功与能', ep: '功与能', ohm: '电学', power: '电学',
    work: '功与能', pressure: '流体与压强', liquid: '流体与压强', buoy: '流体与压强', gas: '热学', wave: '振动与波',
    amount: '化学计量', conc: '溶液', dilute: '溶液', molar: '化学计量', gasvol: '化学计量', ph: '溶液',
    cosine: '三角', sphere: '立体几何', geom: '数列', heat: '热学', parallel: '电学', lorentz: '磁场与电磁感应',
    gravity: '万有引力', pendulum: '振动与波', massfrac: '溶液'
  };
  var FORMULA_TOPIC_ORDER = ['方程与不等式', '函数', '三角', '数列', '排列组合', '集合', '平面几何', '立体几何',
    '解析几何', '向量', '概率统计', '导数与积分', '不等式', '运动学', '圆周运动', '万有引力', '力与运动',
    '功与能', '动量', '振动与波', '光学', '近代物理', '热学', '电学', '磁场与电磁感应', '交流电',
    '化学计量', '溶液', '反应速率', '反应原理', '电化学', '物质结构', '有机化学', '流体与压强', '图像记忆', '综合'];

  var FORMULA_PATHS = {
    math: [
      {
        id: 'equation', name: '方程：一次 → 二次',
        note: '先把未知量分离，再处理判别式与两根关系，最后把方程看成图像。',
        nodes: [
          { id: 'x1', label: '一元一次', gain: '移项，解一个未知量' },
          { id: 'quad', label: '求根公式', gain: '出现二次项，配方或套公式' },
          { id: 'x0', label: '判别式', gain: '先判实根个数，再解' },
          { id: 'x2', label: '两根之和', gain: '不解方程，直接读系数' },
          { id: 'x3', label: '两根之积', gain: '乘积关系，处理符号与范围' },
          { id: 'x5', label: '二次函数顶点', gain: '从方程转到图像，读对称轴与最值' }
        ]
      },
      {
        id: 'function', name: '函数：直线 → 曲线 → 反函数',
        note: '先变次数，再让指数变成变量，最后把指数关系与对数关系反过来读。',
        nodes: [
          { id: 'r135', label: '一次函数', gain: '一个斜率、一个截距，图像是直线' },
          { id: 'x5', label: '二次函数顶点', gain: '出现平方，图像弯曲，开始有最值' },
          { id: 'r139', label: '幂函数', gain: '指数固定，改变次数与定义域' },
          { id: 'r137', label: '指数函数', gain: '底数固定，让指数变成变量' },
          { id: 'r138', label: '对数函数', gain: '把指数关系反过来读' },
          { id: 'x9', label: '换底公式', gain: '不同底之间统一成一个底' }
        ]
      },
      {
        id: 'trig', name: '三角：定义 → 化简 → 解三角形',
        note: '先定义角，再做恒等变形；最后把式子放回三角形。',
        nodes: [
          { id: 'x11', label: '弧度与角度', gain: '先统一角的度量' },
          { id: 'r142', label: '同角关系', gain: '用平方关系在正弦、余弦间转换' },
          { id: 'r143', label: '诱导公式', gain: '把任意角化到锐角' },
          { id: 'x15', label: '两角和正弦', gain: '把两个角合起来' },
          { id: 'x16', label: '二倍角余弦', gain: '把和角缩成倍角' },
          { id: 'x17', label: '辅助角公式', gain: '把两项合成一个正弦' },
          { id: 'x14', label: '正弦定理', gain: '把边与角放进同一个三角形' },
          { id: 'cosine', label: '余弦定理', gain: '已知两边夹角，直接求第三边' }
        ]
      },
      {
        id: 'sequence', name: '数列：通项 → 求和 → 无穷',
        note: '先找第 n 项，再求前 n 项和，最后看无限项是否收敛。',
        nodes: [
          { id: 'x20', label: '等差通项', gain: '每步加同一个差' },
          { id: 'arith', label: '等差求和', gain: '把一列数配对相加' },
          { id: 'x21', label: '等比通项', gain: '每步乘同一个比' },
          { id: 'geom', label: '等比求和', gain: '把一列数错位相减' },
          { id: 'x22', label: '无穷等比和', gain: '公比绝对值小于 1 时，无限项有和' }
        ]
      },
      {
        id: 'analytic', name: '解析几何：点 → 线 → 圆锥曲线',
        note: '先把几何对象翻译成坐标，再用方程读位置关系。',
        nodes: [
          { id: 'dist', label: '两点距离', gain: '先会量两点之间' },
          { id: 'x43', label: '斜率', gain: '用倾斜程度描述方向' },
          { id: 'r152', label: '直线点斜式', gain: '一个点和一个斜率确定直线' },
          { id: 'x44', label: '点到直线距离', gain: '把“离得多远”写成公式' },
          { id: 'r155', label: '圆标准方程', gain: '到定点距离相等' },
          { id: 'r156', label: '椭圆标准方程', gain: '到两定点距离之和为常数' },
          { id: 'r157', label: '双曲线标准方程', gain: '到两定点距离之差为常数' },
          { id: 'r158', label: '抛物线标准方程', gain: '到定点与定直线距离相等' }
        ]
      },
      {
        id: 'derivative', name: '导数：定义 → 切线 → 积分',
        note: '先读瞬时变化，再读切线，最后把变化量累加回去。',
        nodes: [
          { id: 'r165', label: '导数定义', gain: '用极限读瞬时变化率' },
          { id: 'x60', label: '幂函数导数', gain: '把幂次降一阶' },
          { id: 'r166', label: '基本导数公式', gain: '把常见函数一次备齐' },
          { id: 'r167', label: '切线方程', gain: '用导数求切线' },
          { id: 'r168', label: '微积分基本定理', gain: '把积分与导数接起来' },
          { id: 'x61', label: '幂函数积分', gain: '把幂次升一阶' },
          { id: 'r215', label: '切线放缩', gain: '用切线给不等式找上界 / 下界' }
        ]
      }
    ],
    physics: [
      {
        id: 'motion', name: '运动：匀速 → 变速 → 平抛',
        note: '先会匀速，再加入加速度；最后把二维运动拆成两条一维链。',
        nodes: [
          { id: 'x63', label: '匀速直线', gain: '速度不变，位移 = vt' },
          { id: 'x64', label: '平均速度', gain: '用总位移除以总时间' },
          { id: 'v', label: '速度公式', gain: '加入加速度，速度随时间变' },
          { id: 's', label: '位移公式', gain: '位移里出现 t²' },
          { id: 'x65', label: '速度位移关系', gain: '消去时间，直接用速度与位移' },
          { id: 'x66', label: '自由落体', gain: '初速为 0，加速度取 g' },
          { id: 'x68', label: '平抛水平', gain: '水平方向仍按匀速' },
          { id: 'x69', label: '平抛竖直', gain: '竖直方向按自由落体' }
        ]
      },
      {
        id: 'energy', name: '力与能：受力 → 做功 → 守恒',
        note: '先找力，再算功；最后用动能定理或机械能守恒跳过过程细节。',
        nodes: [
          { id: 'newton', label: '牛顿第二定律', gain: '力改变加速度' },
          { id: 'x78', label: '重力', gain: '把质量换成重力' },
          { id: 'x79', label: '滑动摩擦力', gain: '加入接触面与正压力' },
          { id: 'work', label: '恒力做功', gain: '力乘位移，开始累计能量' },
          { id: 'ek', label: '动能', gain: '速度进入平方' },
          { id: 'ep', label: '重力势能', gain: '高度进入能量' },
          { id: 'r175', label: '动能定理', gain: '合外力做功等于动能变化' },
          { id: 'r176', label: '机械能守恒', gain: '只有重力做功时，动能与势能互换' }
        ]
      },
      {
        id: 'electric', name: '电学：电流 → 电阻 → 功率',
        note: '从一条电路出发，先串并联，再把电能转成热与功率。',
        nodes: [
          { id: 'x114', label: '电流定义', gain: '电荷随时间流过截面' },
          { id: 'ohm', label: '欧姆定律', gain: '电压、电流、电阻建立关系' },
          { id: 'x104', label: '电阻定律', gain: '电阻由材料与几何决定' },
          { id: 'x105', label: '串联总电阻', gain: '电流相同，电阻相加' },
          { id: 'x106', label: '并联总电阻', gain: '电压相同，电阻倒数相加' },
          { id: 'power', label: '电功率', gain: '电能随时间转化' },
          { id: 'x108', label: '焦耳定律', gain: '电流通过电阻发热' },
          { id: 'x112', label: '电容定义', gain: '电荷与电压的比例' }
        ]
      },
      {
        id: 'magnetic', name: '磁场：力 → 通量 → 感应',
        note: '先看磁场对电流的力，再看磁通量变化如何生电。',
        nodes: [
          { id: 'x115', label: '安培力', gain: '磁场对通电导线有力的作用' },
          { id: 'x116', label: '磁通量', gain: '把磁场穿过面积写成通量' },
          { id: 'x117', label: '法拉第定律', gain: '磁通量变化产生感应电动势' },
          { id: 'x118', label: '动生电动势', gain: '导体切割磁感线生电' },
          { id: 'r221', label: '洛伦兹力半径', gain: '带电粒子在磁场中做圆周运动' },
          { id: 'r222', label: '洛伦兹力周期', gain: '周期与速度无关' }
        ]
      }
    ],
    chem: [
      {
        id: 'amount', name: '化学计量：物质的量 → 浓度',
        note: '先把质量、微粒数、气体体积都换算成物质的量，再进入溶液。',
        nodes: [
          { id: 'amount', label: '物质的量', gain: '把宏观质量接到微粒数' },
          { id: 'molar', label: '摩尔质量', gain: '质量与物质的量互换' },
          { id: 'x122', label: '微粒数', gain: '用阿伏加德罗常数数微粒' },
          { id: 'gasvol', label: '气体体积', gain: '标准状况下体积与物质的量互换' },
          { id: 'conc', label: '物质的量浓度', gain: '进入溶液，用体积算浓度' },
          { id: 'dilute', label: '溶液稀释', gain: '加水时溶质物质的量不变' },
          { id: 'massfrac', label: '溶质质量分数', gain: '用质量比描述溶液' },
          { id: 'ph', label: 'pH', gain: '把氢离子浓度转成 pH' }
        ]
      },
      {
        id: 'reaction', name: '反应原理：速率 → 平衡 → 能量',
        note: '先看反应快慢，再看能否走到平衡，最后算能量与电子转移。',
        nodes: [
          { id: 'x126', label: '反应速率', gain: '用浓度变化除以时间' },
          { id: 'x134', label: '平衡常数', gain: '用生成物与反应物浓度比描述平衡' },
          { id: 'r195', label: '勒夏特列原理', gain: '条件改变时平衡往哪边移动' },
          { id: 'r231', label: '平衡转化率', gain: '看反应物实际转化了多少' },
          { id: 'x133', label: '反应热', gain: '用键能算吸热 / 放热' },
          { id: 'r196', label: '盖斯定律', gain: '把反应热当状态函数累加' },
          { id: 'r229', label: '氧化还原电子守恒', gain: '配平先守恒电子' },
          { id: 'r197', label: '原电池', gain: '把氧化还原拆成两个电极反应' }
        ]
      },
      {
        id: 'solution', name: '溶液：浓度 → 酸碱 → 电离',
        note: '从浓度出发，先稀释，再进入酸碱与电离平衡。',
        nodes: [
          { id: 'conc', label: '物质的量浓度', gain: '溶质物质的量除以溶液体积' },
          { id: 'dilute', label: '溶液稀释', gain: '加水不改溶质物质的量' },
          { id: 'massfrac', label: '质量分数', gain: '用质量比描述浓度' },
          { id: 'x125', label: '密度换算浓度', gain: '把质量分数与密度接起来' },
          { id: 'ph', label: 'pH', gain: '用氢离子浓度读酸碱度' },
          { id: 'x127', label: 'pOH', gain: '用氢氧根浓度读碱性' },
          { id: 'x128', label: '水的离子积', gain: 'pH 与 pOH 建立联系' },
          { id: 'r232', label: '电离常数', gain: '弱电解质只部分电离' }
        ]
      }
    ]
  };

  FORMULAS = FORMULAS.concat(window.MOJU_FORMULAS_EXTRA || []);
  FORMULAS = FORMULAS.concat(formulaMine.map(formulaMineToItem));
  FORMULAS.forEach(function (item) {
    if (!item.topic) item.topic = FORMULA_TOPIC_MAP[item.id] || (item.cat === 'math' ? '综合' : item.cat === 'physics' ? '综合' : '综合');
    if (!item.vars) item.vars = [];
  });
  if (window.MOJ_CORE) {
    FORMULAS.forEach(function (item) { window.MOJ_CORE.normalizeFormula(item); });
    window.MOJ_CORE.formulaCount = FORMULAS.length;
  }
  (function syncFormulaCounts() {
    var total = document.getElementById('formulaTotalCount');
    var sec = document.getElementById('formulaSecondaryCount');
    var secondary = FORMULAS.filter(function (item) { return item.kind === 'secondary'; }).length;
    if (total) total.textContent = String(FORMULAS.length);
    if (sec) sec.textContent = String(secondary);
  }());

  window.MOJ_FORMULA_CATALOG = {
    list: function () { return FORMULAS.slice(); },
    get: function (id) {
      for (var i = 0; i < FORMULAS.length; i += 1) {
        if (FORMULAS[i].id === id) return FORMULAS[i];
      }
      return null;
    }
  };

  function formulaVars(item) {
    var vars = {};
    item.vars.forEach(function (v) { vars[v.k] = Number(v.def); });
    return vars;
  }

  function formulaSubstitute(expr, vars) {
    return expr.replace(/\b([A-Za-z_][A-Za-z0-9_]*)\b/g, function (name) {
      if (vars.hasOwnProperty(name) && !CALC_FUNCS[name] && name !== 'pi' && name !== 'e') {
        var value = Number(vars[name]);
        var text = calcFmt(value);
        return value < 0 ? '(' + text + ')' : text;
      }
      return name;
    });
  }

  var FORMULA_TOPIC = '';
  var FORMULA_QUERY = '';
  var FORMULA_ORDER_KEY = 'ut.formulaOrder';

  function formulaOrderStore() {
    var raw = store.get(FORMULA_ORDER_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function formulaDefaultCategory(cat) {
    return FORMULAS.filter(function (item) { return item.cat === cat; });
  }

  function formulaOrderedCategory(cat) {
    var base = formulaDefaultCategory(cat);
    var saved = formulaOrderStore()[cat];
    if (!Array.isArray(saved) || !saved.length) return base;
    var byId = {};
    base.forEach(function (item) { byId[item.id] = item; });
    var ordered = [];
    saved.forEach(function (id) {
      if (byId[id] && ordered.indexOf(byId[id]) === -1) ordered.push(byId[id]);
    });
    base.forEach(function (item) { if (ordered.indexOf(item) === -1) ordered.push(item); });
    return ordered;
  }

  function formulaSaveOrder(cat, items) {
    var all = formulaOrderStore();
    all[cat] = items.map(function (item) { return item.id; });
    store.set(FORMULA_ORDER_KEY, all);
  }

  function formulaMove(id, delta) {
    var items = formulaOrderedCategory(FORMULA_CAT);
    var index = -1;
    for (var i = 0; i < items.length; i++) if (items[i].id === id) { index = i; break; }
    var target = index + delta;
    if (index < 0 || target < 0 || target >= items.length) return;
    var tmp = items[index];
    items[index] = items[target];
    items[target] = tmp;
    formulaSaveOrder(FORMULA_CAT, items);
    formulaRenderList(true);
    toast('已调整公式顺序');
  }

  function formulaMoveTo(id, targetId) {
    if (!id || !targetId || id === targetId) return;
    var items = formulaOrderedCategory(FORMULA_CAT);
    var from = -1, to = -1;
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) from = i;
      if (items[i].id === targetId) to = i;
    }
    if (from < 0 || to < 0) return;
    var moved = items.splice(from, 1)[0];
    if (from < to) to -= 1;
    items.splice(to, 0, moved);
    formulaSaveOrder(FORMULA_CAT, items);
    formulaRenderList(true);
    toast('已调整公式顺序');
  }

  function formulaResetOrder() {
    var all = formulaOrderStore();
    delete all[FORMULA_CAT];
    store.set(FORMULA_ORDER_KEY, all);
    formulaRenderList(true);
    toast('已恢复当前板块默认顺序');
  }

  function formulaFiltered() {
    return formulaOrderedCategory(FORMULA_CAT).filter(function (item) {
      if (FORMULA_KIND === 'secondary' && item.kind !== 'secondary') return false;
      if (FORMULA_TOPIC && item.topic !== FORMULA_TOPIC) return false;
      var mark = studyMarkGet('formula', item.id);
      if (FORMULA_LEVEL === 'none') {
        if (mark.level) return false;
      } else if (FORMULA_LEVEL && mark.level !== FORMULA_LEVEL) {
        return false;
      }
      if (FORMULA_USE && mark.use !== FORMULA_USE) return false;
      if (FORMULA_QUERY) {
        var kw = FORMULA_QUERY.toLowerCase();
        return (item.name + ' ' + item.formula + ' ' + item.desc + ' ' + item.topic + ' ' +
          (item.methods || []).join(' ') + ' ' + (item.kind || '')).toLowerCase().indexOf(kw) !== -1;
      }
      return true;
    });
  }

  function formulaRenderStudyMark() {
    var box = $('#formulaStudyMark');
    if (!box) return;
    var item = formulaCurrent();
    if (!item) { box.innerHTML = ''; return; }
    var mark = studyMarkGet('formula', item.id);
    box.innerHTML = '<span class="study-mark-label">备考标记</span>' +
      studyMarkChip('formula', item.id, 'level', 'basic', '基础级', mark.level) +
      studyMarkChip('formula', item.id, 'level', 'mid', '进阶级', mark.level) +
      studyMarkChip('formula', item.id, 'level', 'hard', '压轴级', mark.level) +
      '<span class="study-mark-break" aria-hidden="true"></span>' +
      studyMarkChip('formula', item.id, 'use', 'write', '默写级', mark.use) +
      studyMarkChip('formula', item.id, 'use', 'read', '理解级', mark.use) +
      '<button class="study-mark-clear" type="button" data-study-clear="formula" data-study-id="' + resEsc(item.id) + '">清除</button>';
  }

  function formulaRenderTopics() {
    var select = $('#formulaTopicSelect');
    if (!select) return;
    var topics = [];
    formulaOrderedCategory(FORMULA_CAT).forEach(function (item) {
      if (item.topic && topics.indexOf(item.topic) === -1) topics.push(item.topic);
    });
    topics.sort(function (a, b) {
      var ia = FORMULA_TOPIC_ORDER.indexOf(a);
      var ib = FORMULA_TOPIC_ORDER.indexOf(b);
      if (ia < 0) ia = 999;
      if (ib < 0) ib = 999;
      return ia - ib;
    });
    select.innerHTML = '<option value="">全部板块</option>' + topics.map(function (t) {
      return '<option value="' + resEsc(t) + '">' + resEsc(t) + '</option>';
    }).join('');
    if (FORMULA_TOPIC && topics.indexOf(FORMULA_TOPIC) === -1) FORMULA_TOPIC = '';
    select.value = FORMULA_TOPIC;
  }

  function formulaRenderPath() {
    var block = $('#formulaPathBlock');
    var select = $('#formulaPathSelect');
    var track = $('#formulaPathTrack');
    var note = $('#formulaPathNote');
    if (!block || !select || !track) return;
    var paths = FORMULA_PATHS[FORMULA_CAT] || [];
    if (!paths.length) { block.hidden = true; return; }
    block.hidden = false;
    var active = null;
    paths.forEach(function (path) { if (path.id === FORMULA_PATH) active = path; });
    if (!active) { active = paths[0]; FORMULA_PATH = active.id; }
    select.innerHTML = paths.map(function (path) {
      return '<option value="' + resEsc(path.id) + '">' + resEsc(path.name) + '</option>';
    }).join('');
    select.value = FORMULA_PATH;
    track.innerHTML = active.nodes.map(function (node, index) {
      var subject = FORMULAS.filter(function (item) { return item.id === node.id; })[0];
      var title = subject ? subject.name : node.label;
      return (index ? '<span class="formula-path-arrow" aria-hidden="true">→</span>' : '') +
        '<button class="formula-path-node" type="button" data-formula-path-id="' + resEsc(node.id) + '">' +
          '<span class="formula-path-step">' + String(index + 1).padStart(2, '0') + ' · ' + resEsc(node.label) + '</span>' +
          '<b>' + resEsc(title) + '</b>' +
          '<small>' + resEsc(node.gain) + '</small>' +
        '</button>';
    }).join('');
    if (note) note.textContent = active.note || '';
    formulaSyncPathActive();
  }

  function formulaSyncPathActive() {
    var track = $('#formulaPathTrack');
    if (!track) return;
    $$('#formulaPathTrack [data-formula-path-id]').forEach(function (node) {
      node.classList.toggle('is-current', node.getAttribute('data-formula-path-id') === FORMULA_ID);
    });
  }

  function formulaRenderCards() {
    var box = $('#formulaCardList');
    if (!box) return;
    var items = formulaFiltered();
    var ordered = formulaOrderedCategory(FORMULA_CAT);
    var hint = $('#formulaOrderHint');
    if (hint) hint.textContent = items.length + ' 条 · 箭头可调顺序 · 自动保存';
    if (!items.length) {
      box.innerHTML = '<p class="muted small formula-card-empty">当前筛选没有结果；换个关键词或板块试试。</p>';
      return;
    }
    box.innerHTML = items.map(function (item) {
      var pos = ordered.indexOf(item);
      var first = pos <= 0;
      var last = pos >= ordered.length - 1;
      var markText = studyMarkText(studyMarkGet('formula', item.id));
      return '<div class="formula-card' + (item.id === FORMULA_ID ? ' is-active' : '') + '" draggable="true" data-formula-id="' + resEsc(item.id) + '">' +
        '<button class="formula-card-select" type="button">' +
          '<span class="formula-card-title">' + resEsc(item.name) +
            (item.kind === 'secondary' ? '<span class="formula-card-kind">二级结论</span>' : '') + '</span>' +
          '<span class="formula-card-topic">' + resEsc(item.topic || '综合') + (item.refOnly ? ' · 速查' : '') + '</span>' +
          (markText ? '<span class="formula-card-mark">' + resEsc(markText) + '</span>' : '') +
          '<span class="formula-card-code">' + resEsc(item.formula) + '</span>' +
        '</button>' +
        '<span class="formula-card-tools">' +
          '<button type="button" data-formula-move="-1" aria-label="上移" title="上移"' + (first ? ' disabled' : '') + '>↑</button>' +
          '<button type="button" data-formula-move="1" aria-label="下移" title="下移"' + (last ? ' disabled' : '') + '>↓</button>' +
        '</span>' +
      '</div>';
    }).join('');
  }

  function formulaRenderList(keepId) {
    formulaRenderTopics();
    formulaRenderPath();
    var items = formulaFiltered();
    var select = $('#formulaSelect');
    if (!select) return;
    select.innerHTML = items.map(function (item) {
      return '<option value="' + item.id + '">' + resEsc(item.name) + (item.refOnly ? ' · 速查' : '') + '</option>';
    }).join('');
    $('#formulaNote').textContent = items.length + ' 个公式';
    if (items.length) {
      var exists = keepId && items.filter(function (item) { return item.id === FORMULA_ID; }).length;
      FORMULA_ID = exists ? FORMULA_ID : items[0].id;
      select.value = FORMULA_ID;
      formulaRenderCards();
      formulaRenderDetail();
    } else {
      FORMULA_ID = '';
      $('#formulaExpr').textContent = '—';
      $('#formulaDesc').textContent = FORMULA_CAT === 'mine'
        ? '还没有保存的图像公式；到图像模型点「存入公式库」。'
        : '没有匹配的公式，换一个关键词或板块试试。';
      var emptyBridge = $('#formulaBridge');
      if (emptyBridge) emptyBridge.innerHTML = '';
      var emptyKind = $('#formulaKind');
      if (emptyKind) emptyKind.hidden = true;
      $('#formulaInputs').innerHTML = '';
      $('#formulaValue').textContent = '—';
      $('#formulaValue').classList.remove('is-placeholder');
      $('#formulaUnit').textContent = '';
      $('#formulaSteps').innerHTML = '';
      formulaRenderStudyMark();
      formulaRenderCards();
    }
    formulaRenderTableIfOpen();
  }

  /* ---------- 公式库：可检索表（学科 / 专题 / 关键字） ---------- */
  var FORMULA_TABLE_ON = false;
  var FORMULA_TABLE_CAT = 'all';
  var FORMULA_TABLE_TOPIC = '';
  var FORMULA_CAT_LABEL = { math: '数学', physics: '物理', chem: '化学', mine: '我的' };
  function formulaTableItems() {
    var kw = FORMULA_QUERY.toLowerCase();
    return FORMULAS.filter(function (item) {
      if (FORMULA_TABLE_CAT !== 'all' && item.cat !== FORMULA_TABLE_CAT) return false;
      if (FORMULA_TABLE_TOPIC && (item.topic || '综合') !== FORMULA_TABLE_TOPIC) return false;
      if (kw) {
        var hay = (item.name + ' ' + item.formula + ' ' + (item.desc || '') + ' ' + (item.topic || '') + ' ' + (item.cat || '')).toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });
  }
  function formulaTableTopics() {
    var seen = [];
    FORMULAS.forEach(function (item) {
      if (FORMULA_TABLE_CAT !== 'all' && item.cat !== FORMULA_TABLE_CAT) return;
      var t = item.topic || '综合';
      if (seen.indexOf(t) === -1) seen.push(t);
    });
    return seen;
  }
  function formulaTableMode(item) {
    if (typeof item.calc === 'function') return '函数';
    if (item.expr && String(item.expr).trim()) return '可算';
    return '速查';
  }
  function formulaTableRender() {
    var body = $('#formulaTableBody');
    if (!body) return;
    var topicSel = $('#formulaTableTopic');
    if (topicSel) {
      var topics = formulaTableTopics();
      if (FORMULA_TABLE_TOPIC && topics.indexOf(FORMULA_TABLE_TOPIC) === -1) FORMULA_TABLE_TOPIC = '';
      topicSel.innerHTML = '<option value="">全部专题</option>' + topics.map(function (t) {
        return '<option value="' + resEsc(t) + '">' + resEsc(t) + '</option>';
      }).join('');
      topicSel.value = FORMULA_TABLE_TOPIC;
    }
    var items = formulaTableItems();
    var count = { math: 0, physics: 0, chem: 0, mine: 0 };
    items.forEach(function (item) { count[item.cat] = (count[item.cat] || 0) + 1; });
    var note = $('#formulaTableNote');
    if (note) note.textContent = '共 ' + items.length + ' 条（数学 ' + count.math + ' / 物理 ' + count.physics + ' / 化学 ' + count.chem + ' / 我的 ' + count.mine + '）';
    if (!items.length) {
      body.innerHTML = '<tr><td colspan="7" class="formula-table-empty">没有匹配的公式；换个学科、专题或关键词试试。</td></tr>';
      return;
    }
    body.innerHTML = items.map(function (item) {
      var mode = formulaTableMode(item);
      return '<tr class="formula-table-row' + (item.id === FORMULA_ID ? ' is-active' : '') + '" data-formula-table-id="' + resEsc(item.id) + '" tabindex="0">' +
        '<td>' + resEsc(FORMULA_CAT_LABEL[item.cat] || item.cat || '') + '</td>' +
        '<td class="formula-table-topic">' + resEsc(item.topic || '综合') + '</td>' +
        '<td class="formula-table-name">' + resEsc(item.name) + (item.kind === 'secondary' ? ' <span class="formula-card-kind">二级结论</span>' : '') + '</td>' +
        '<td class="formula-table-formula">' + resEsc(item.formula) + '</td>' +
        '<td><span class="formula-table-mode ' + (mode === '速查' ? 'is-ref' : 'is-calc') + '">' + mode + '</span></td>' +
        '<td>' + resEsc(item.unit || '—') + '</td>' +
        '<td class="formula-table-desc">' + resEsc(item.desc || '—') + '</td>' +
      '</tr>';
    }).join('');
  }
  function formulaRenderTableIfOpen() { if (FORMULA_TABLE_ON) formulaTableRender(); }
  function formulaTableSetOpen(open) {
    FORMULA_TABLE_ON = !!open;
    var block = $('#formulaTableBlock');
    var btn = $('#formulaTableToggle');
    if (block) block.hidden = !FORMULA_TABLE_ON;
    if (btn) {
      btn.setAttribute('aria-pressed', FORMULA_TABLE_ON ? 'true' : 'false');
      btn.textContent = FORMULA_TABLE_ON ? '收起可检索表' : '可检索表';
    }
    if (FORMULA_TABLE_ON) formulaTableRender();
  }
  function formulaTableJump(row) {
    if (!row) return;
    var id = row.getAttribute('data-formula-table-id');
    var target = FORMULAS.filter(function (item) { return item.id === id; })[0];
    if (target) formulaJumpTo(target);
  }

  function formulaCurrent() {
    return FORMULAS.filter(function (item) { return item.id === FORMULA_ID; })[0];
  }

  /* 轻量数学排版：分式、根号、上下角标。
     不引入外部公式库，保留零依赖与离线可用。 */
  function prettyMath(text) {
    var marks = [];
    function mark(html) {
      marks.push(html);
      return '\u0001' + (marks.length - 1) + '\u0001';
    }
    function stripOuterGroup(str) {
      var value = String(str || '').trim();
      while (value.length > 1 && (value[0] === '(' || value[0] === '[')) {
        var close = value[0] === '(' ? ')' : ']';
        if (matchingClose(value, 0, value[0], close) !== value.length - 1) break;
        value = value.slice(1, -1).trim();
      }
      return value;
    }
    function frac(num, den) {
      var top = stripOuterGroup(num);
      var bottom = stripOuterGroup(den);
      return '<span class="math-frac"><span class="math-num">' + prettyMath(top) + '</span><span class="math-den">' + prettyMath(bottom) + '</span></span>';
    }
    function radical(inner) {
      var radicand = stripOuterGroup(inner);
      return '<span class="math-sqrt"><span class="math-root" aria-hidden="true"><svg viewBox="0 0 12 24" preserveAspectRatio="none" focusable="false"><path d="M0 20 L3 18 L5 23 L10 0 H12" vector-effect="non-scaling-stroke"/></svg></span><span class="math-radicand">' + prettyMath(radicand) + '</span></span>';
    }
    function expandMarks(value) {
      var text = String(value || '');
      for (var pass = 0; pass < 8; pass++) {
        var before = text;
        text = text.replace(/\u0001(\d+)\u0001/g, function (_, index) { return marks[Number(index)] || ''; });
        if (text === before) break;
      }
      return text;
    }
    function radicalHtml(innerHtml) {
      return '<span class="math-sqrt"><span class="math-root" aria-hidden="true"><svg viewBox="0 0 12 24" preserveAspectRatio="none" focusable="false"><path d="M0 20 L3 18 L5 23 L10 0 H12" vector-effect="non-scaling-stroke"/></svg></span><span class="math-radicand">' + String(innerHtml || '') + '</span></span>';
    }
    var s = resEsc(String(text || '')).replace(/\bsqrt\s*\(/g, '√(');
    s = s.replace(/([0-9])\s*\*\s*([A-Za-z(])/g, '$1$2').replace(/\s*\*\s*/g, '·');

    var PRE_SUP = {
      '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
      '+': '⁺', '−': '⁻', '-': '⁻', '(': '⁽', ')': '⁾',
      'a': 'ᵃ', 'b': 'ᵇ', 'c': 'ᶜ', 'd': 'ᵈ', 'e': 'ᵉ', 'f': 'ᶠ', 'g': 'ᵍ', 'h': 'ʰ', 'i': 'ⁱ',
      'j': 'ʲ', 'k': 'ᵏ', 'l': 'ˡ', 'm': 'ᵐ', 'n': 'ⁿ', 'o': 'ᵒ', 'p': 'ᵖ', 'r': 'ʳ', 's': 'ˢ',
      't': 'ᵗ', 'u': 'ᵘ', 'v': 'ᵛ', 'w': 'ʷ', 'x': 'ˣ', 'y': 'ʸ', 'z': 'ᶻ'
    };
    var PRE_SUB = {
      '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
      '+': '₊', '−': '₋', '-': '₋', '(': '₍', ')': '₎',
      'a': 'ₐ', 'e': 'ₑ', 'h': 'ₕ', 'i': 'ᵢ', 'j': 'ⱼ', 'k': 'ₖ', 'l': 'ₗ', 'm': 'ₘ', 'n': 'ₙ',
      'o': 'ₒ', 'p': 'ₚ', 'r': 'ᵣ', 's': 'ₛ', 't': 'ₜ', 'u': 'ᵤ', 'v': 'ᵥ', 'x': 'ₓ'
    };
    function preScript(str) {
      return str.replace(/([\^_])(?:\{([^{}]*)\}|\(([^()]*)\)|([+\-−]?[A-Za-z0-9]+))/g, function (whole, op, braced, paren, word) {
        var value = braced !== undefined ? braced : (paren !== undefined ? paren : word);
        if (!value) return whole;
        var table = op === '^' ? PRE_SUP : PRE_SUB;
        var out = '';
        for (var k = 0; k < value.length; k++) {
          if (!table[value[k]]) return whole;
          out += table[value[k]];
        }
        return out;
      });
    }
    s = preScript(s);

    function atomChar(ch) {
      return !!ch && (/[A-Za-z0-9\u00C0-\u024F\u0370-\u03FF\u2070-\u209C\u1D2C-\u1D6A\u00B2\u00B3\u00B9\u3400-\u9FFF_.!]/).test(ch);
    }
    function matchingOpen(str, closeIndex, open, close) {
      var depth = 0;
      for (var i = closeIndex; i >= 0; i--) {
        if (str[i] === close) depth++;
        else if (str[i] === open) {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    }
    function matchingClose(str, openIndex, open, close) {
      var depth = 0;
      for (var i = openIndex; i < str.length; i++) {
        if (str[i] === open) depth++;
        else if (str[i] === close) {
          depth--;
          if (depth === 0) return i;
        }
      }
      return -1;
    }
    var MATH_FUNCTION_WORD = /^(ln|log|lg|sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|exp|abs|max|min|lim)$/;
    function wordBack(str, end) {
      var i = end;
      while (i > 0 && /[A-Za-z\u2080-\u209C]/.test(str[i - 1])) i--;
      return { start: i, word: str.slice(i, end) };
    }
    function wordForward(str, start) {
      var i = start;
      while (i < str.length && /[A-Za-z\u2080-\u209C]/.test(str[i])) i++;
      return { start: start, end: i, word: str.slice(start, i) };
    }
    function isMathFunction(word) {
      return MATH_FUNCTION_WORD.test(word) || /^log[\u2080-\u209C]+$/.test(word);
    }
    function atomRunEnd(str, start) {
      var i = start;
      while (i < str.length && atomChar(str[i])) i++;
      return i;
    }
    function groupPrefixStart(str, open) {
      var p = open - 1;
      while (p >= 0 && str[p] === ' ') p--;
      if (p >= 0 && str[p] === '√') return p;
      var token = wordBack(str, p + 1);
      if (token.word && isMathFunction(token.word)) return token.start;
      return open;
    }
    function functionEnd(str, start) {
      var token = wordForward(str, start);
      if (!token.word || !isMathFunction(token.word)) return -1;
      var end = token.end;
      while (end < str.length && str[end] === ' ') end++;
      if (str[end] === '(' || str[end] === '[') {
        var close = matchingClose(str, end, str[end], str[end] === '(' ? ')' : ']');
        return close < 0 ? -1 : close + 1;
      }
      var runEnd = atomRunEnd(str, end);
      return runEnd > end ? runEnd : -1;
    }
    function leftStart(str, slash) {
      var i = slash - 1;
      while (i >= 0 && str[i] === ' ') i--;
      if (i < 0) return -1;
      var ch = str[i];
      if (ch === ')' || ch === ']') {
        var open = ch === ')' ? '(' : '[';
        var start = matchingOpen(str, i, open, ch);
        return start < 0 ? i : groupPrefixStart(str, start);
      }
      if (ch === '|') {
        var prev = str.lastIndexOf('|', i - 1);
        return prev < 0 ? i : prev;
      }
      while (i >= 0 && atomChar(str[i])) i--;
      if (i >= 0 && (str[i] === '−' || str[i] === '-')) {
        var prevIndex = i - 1;
        while (prevIndex >= 0 && str[prevIndex] === ' ') prevIndex--;
        // 减号前还有操作数时，它是二元运算符，分子从减号后开始；否则保留负号。
        if (prevIndex >= 0 && (atomChar(str[prevIndex]) || str[prevIndex] === ')' || str[prevIndex] === ']')) return i + 1;
        return i;
      }
      var operandStart = i + 1;
      if (operandStart > 0 && str[operandStart - 1] === '√') return operandStart - 1;
      if (operandStart > 0 && str[operandStart - 1] === ' ') {
        var token = wordBack(str, operandStart - 1);
        if (token.word && isMathFunction(token.word)) return token.start;
      }
      return operandStart;
    }
    function rightEnd(str, slash, numericNumerator) {
      var i = slash + 1;
      while (i < str.length && str[i] === ' ') i++;
      if (i >= str.length) return -1;
      var ch = str[i];
      if (ch === '(' || ch === '[') {
        var end = matchingClose(str, i, ch, ch === '(' ? ')' : ']');
        return end < 0 ? i : end + 1;
      }
      if (ch === '√') {
        var radStart = i + 1;
        while (radStart < str.length && str[radStart] === ' ') radStart++;
        if (str[radStart] === '(' || str[radStart] === '[') {
          var radClose = matchingClose(str, radStart, str[radStart], str[radStart] === '(' ? ')' : ']');
          return radClose < 0 ? radStart : radClose + 1;
        }
        var radEnd = atomRunEnd(str, radStart);
        return radEnd > radStart ? radEnd : i + 1;
      }
      if (ch === '|') {
        var next = str.indexOf('|', i + 1);
        return next < 0 ? i : next + 1;
      }
      var fnEnd = functionEnd(str, i);
      if (fnEnd > i) return fnEnd;
      if (numericNumerator && /[0-9]/.test(ch)) {
        while (i < str.length && /[0-9.]/.test(str[i])) i++;
        return i;
      }
      while (i < str.length && atomChar(str[i])) i++;
      return i;
    }

    // 逐个替换最内层的分式，支持括号内再套括号
    for (var guard = 0; guard < 120; guard++) {
      var slash = -1;
      for (var i = 0; i < s.length; i++) {
        if (s[i] === '/') {
          slash = i;
          break;
        }
      }
      if (slash < 0) break;
      var left = leftStart(s, slash);
      if (left < 0) break;
      var num = s.slice(left, slash).replace(/^\s+|\s+$/g, '');
      var numeric = /^\d+$/.test(num.replace(/\s/g, ''));
      var right = rightEnd(s, slash, numeric);
      if (right <= slash + 1) break;
      var den = s.slice(slash + 1, right).replace(/^\s+|\s+$/g, '');
      if (!num || !den) break;
      s = s.slice(0, left) + mark(frac(num, den)) + s.slice(right);
    }

    // 根号由外向内替换；括号配对后再递归排版被开方式，避免只剩一层括号
    for (var radicalGuard = 0; radicalGuard < 24; radicalGuard++) {
      var rootIndex = -1;
      var rootInner = '';
      var rootEnd = -1;
      for (var ri = 0; ri < s.length; ri++) {
        if (s[ri] !== '√') continue;
        var openAt = ri + 1;
        while (openAt < s.length && s[openAt] === ' ') openAt++;
        if (openAt >= s.length) continue;
        var open = s[openAt];
        if (open === '(' || open === '[') {
          var close = matchingClose(s, openAt, open, open === '(' ? ')' : ']');
          if (close > openAt) {
            rootIndex = ri;
            rootInner = s.slice(openAt + 1, close);
            rootEnd = close;
            break;
          }
        } else {
          var atomEnd = atomRunEnd(s, openAt);
          if (atomEnd > openAt) {
            rootIndex = ri;
            rootInner = s.slice(openAt, atomEnd);
            rootEnd = atomEnd - 1;
            break;
          }
        }
      }
      if (rootIndex < 0) break;
      s = s.slice(0, rootIndex) + mark(radicalHtml(expandMarks(rootInner))) + s.slice(rootEnd + 1);
    }

    for (var pass = 0; pass < 8; pass++) {
      var before = s;
      s = s.replace(/\u0001(\d+)\u0001/g, function (_, index) { return marks[Number(index)] || ''; });
      if (s === before) break;
    }
    // 大小写混合角标（如 U_AB、K_sp）无法用 Unicode 下标完整表示，用行内小字兜底。
    s = s.replace(/([\^_])(?:\{([^{}]*)\}|\(([^()]*)\)|([+\-−]?[A-Za-z0-9]+))/g, function (whole, op, braced, paren, word) {
      var value = braced !== undefined ? braced : (paren !== undefined ? paren : word);
      if (!value) return whole;
      return '<span class="math-' + (op === '^' ? 'sup' : 'sub') + '">' + value + '</span>';
    });

    var SUP = {
      '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
      '⁺': '+', '⁻': '−', '⁼': '=', '⁽': '(', '⁾': ')', 'ⁿ': 'n', 'ⁱ': 'i', 'ᵃ': 'a', 'ᵇ': 'b',
      'ᶜ': 'c', 'ᵈ': 'd', 'ᵉ': 'e', 'ᶠ': 'f', 'ᵍ': 'g', 'ʰ': 'h', 'ʲ': 'j', 'ᵏ': 'k', 'ˡ': 'l',
      'ᵐ': 'm', 'ᵒ': 'o', 'ᵖ': 'p', 'ʳ': 'r', 'ˢ': 's', 'ᵗ': 't', 'ᵘ': 'u', 'ᵛ': 'v', 'ʷ': 'w',
      'ˣ': 'x', 'ʸ': 'y', 'ᶻ': 'z'
    };
    var SUB = {
      '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
      '₊': '+', '₋': '−', '₌': '=', '₍': '(', '₎': ')', 'ₐ': 'a', 'ₑ': 'e', 'ₕ': 'h', 'ᵢ': 'i',
      'ⱼ': 'j', 'ₖ': 'k', 'ₗ': 'l', 'ₘ': 'm', 'ₙ': 'n', 'ₒ': 'o', 'ₚ': 'p', 'ᵣ': 'r', 'ₛ': 's',
      'ₜ': 't', 'ᵤ': 'u', 'ᵥ': 'v', 'ₓ': 'x', 'ₔ': 'ə'
    };
    function scriptChars(str) {
      var out = '';
      var buf = '';
      var mode = '';
      function flush() {
        if (!buf) return;
        out += '<' + mode + '>' + buf + '</' + mode + '>';
        buf = '';
        mode = '';
      }
      for (var index = 0; index < str.length; index++) {
        var ch = str.charAt(index);
        var sup = SUP[ch];
        var sub = SUB[ch];
        if (sup) {
          if (mode !== 'sup') flush();
          mode = 'sup';
          buf += sup;
        } else if (sub) {
          if (mode !== 'sub') flush();
          mode = 'sub';
          buf += sub;
        } else {
          flush();
          out += ch;
        }
      }
      flush();
      return out;
    }
    function caretChars(str) {
      return str.replace(/([\^_])(?:\{([^{}]*)\}|\(([^()]*)\)|([A-Za-z0-9\u0370-\u03FF]+))/g, function (whole, op, braced, paren, word) {
        var value = braced !== undefined ? braced : (paren !== undefined ? paren : word);
        if (!value) return whole;
        return '<' + (op === '^' ? 'sup' : 'sub') + '>' + value + '</' + (op === '^' ? 'sup' : 'sub') + '>';
      });
    }
    function typesetHtml(html) {
      html = caretChars(html);
      return html.split(/(<[^>]+>)/g).map(function (part) {
        if (!part || /^<[^>]+>$/.test(part)) return part;
        return scriptChars(part);
      }).join('');
    }

    return typesetHtml(s);
  }

  function formulaBridgeLinks(item) {
    var bridge = window.MOJU_FORMULA_BRIDGE || {};
    var note = (bridge.notes || {})[item.name] || {};
    var links = [];
    var seen = {};
    function push(name, type) {
      if (!name || name === item.name || seen[name]) return;
      var target = FORMULAS.filter(function (x) { return x.name === name; })[0];
      if (!target) return;
      seen[name] = true;
      links.push({ name: name, type: type || '相关', target: target });
    }
    (note.links || []).forEach(function (link) { push(link.name, link.type); });
    if (!(note.links || []).length) {
      FORMULAS.filter(function (x) {
        return x.cat === item.cat && x.topic === item.topic && x.name !== item.name;
      }).slice(0, 3).forEach(function (x) { push(x.name, '同板块'); });
    }
    return links.slice(0, 6);
  }

  function formulaBridgeHtml(item) {
    var bridge = window.MOJU_FORMULA_BRIDGE || {};
    var note = (bridge.notes || {})[item.name] || {};
    var steps = (note.derive || []).slice(0, 7);
    var links = formulaBridgeLinks(item);
    var from = (note.from || item.from || []).slice(0, 5);
    var methods = (note.methods || item.methods || []).slice(0, 5);
    if (!steps.length && !links.length && !from.length && !item.topic) return '';
    var parts = [];
    if (from.length) {
      parts.push('<div class="formula-chain" aria-label="推导链">' +
        from.map(function (name) {
          return '<span class="formula-chain-node">' + resEsc(name) + '</span>';
        }).join('<span class="formula-chain-op">+</span>') +
        '<span class="formula-chain-op">→</span>' +
        '<span class="formula-chain-node is-result">' + resEsc(item.name) + '</span></div>');
    }
    if (methods.length || note.tag) {
      parts.push('<div class="formula-method-row">' +
        (note.tag ? '<span class="formula-method-label">' + resEsc(note.tag) + '</span>' : '') +
        methods.map(function (name) {
          return '<span class="formula-method-chip">' + resEsc(name) + '</span>';
        }).join('') + '</div>');
    }
    if (note.condition || note.use || note.trap) {
      parts.push('<div class="formula-note-grid">' +
        (note.condition ? '<div class="formula-note-item"><b>适用条件</b><span>' + prettyMath(note.condition) + '</span></div>' : '') +
        (note.use ? '<div class="formula-note-item"><b>考场用法</b><span>' + prettyMath(note.use) + '</span></div>' : '') +
        (note.trap ? '<div class="formula-note-item is-warn"><b>易错边界</b><span>' + prettyMath(note.trap) + '</span></div>' : '') +
        '</div>');
    }
    if (steps.length) {
      parts.push('<div class="formula-bridge-section">' +
        '<div class="formula-bridge-head">推导</div>' +
        '<ol class="formula-bridge-steps">' + steps.map(function (line) {
          return '<li>' + prettyMath(line) + '</li>';
        }).join('') + '</ol></div>');
    } else {
      parts.push('<p class="muted small formula-bridge-empty">该条在当前库中作为结论 / 规律使用，暂无逐步推导；可先看下方关联公式。</p>');
    }
    if (links.length) {
      parts.push('<div class="formula-bridge-section">' +
        '<div class="formula-bridge-head">关联公式</div>' +
        '<div class="formula-link-list">' + links.map(function (link) {
          return '<button class="formula-link" type="button" data-formula-link="' + resEsc(link.name) + '">' +
            '<span class="formula-link-name">' + resEsc(link.name) + '</span>' +
            '<span class="formula-link-type">' + resEsc(link.type) + '</span></button>';
        }).join('') + '</div></div>');
    }
    if (item.topic) {
      parts.push('<div class="btn-row formula-board-row">' +
        '<button class="btn ghost sm" id="formulaToBoard" type="button" data-query="' + resEsc(item.topic) + '">去解行相应 · ' + resEsc(item.topic) + '</button>' +
        '</div>');
    }
    var summaryNote = (item.kind === 'secondary' ? '二级结论 · ' : '') +
      (steps.length ? '含 ' + steps.length + ' 步推导 · ' + links.length + ' 条关联' : links.length + ' 条关联');
    return '<details class="fold-native formula-bridge">' +
      '<summary><span class="goal-summary-main">推导与关联</span><span class="goal-summary-note">' + summaryNote + '</span></summary>' +
      '<div class="formula-bridge-body">' + parts.join('') + '</div></details>';
  }

  function formulaSendToBoard(item) {
    var payload = {
      type: 'wb-open-board',
      query: item.topic || item.name || '',
      name: item.name || '',
      cat: item.cat || ''
    };
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(payload, '*');
        toast('已交给工作台定位：' + (payload.query || payload.name));
        return;
      } catch (error) {}
    }
    toast('在工作台内打开这条公式，才能跳到解行相应');
  }

  function formulaJumpTo(target) {
    if (!target) return;
    FORMULA_CAT = target.cat;
    FORMULA_TOPIC = '';
    FORMULA_QUERY = '';
    FORMULA_KIND = 'all';
    var search = $('#formulaSearch');
    if (search) search.value = '';
    $$('#formulaCats .chip').forEach(function (chip) {
      chip.classList.toggle('active', chip.dataset.cat === FORMULA_CAT);
    });
    $$('#formulaKinds .chip').forEach(function (chip) {
      chip.classList.toggle('active', chip.dataset.kind === 'all');
    });
    FORMULA_ID = target.id;
    formulaRenderList(true);
    var select = $('#formulaSelect');
    if (select) select.value = FORMULA_ID;
    formulaRenderDetail();
    var expr = $('#formulaExpr');
    if (expr && expr.scrollIntoView) expr.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function formulaJump(name) {
    var target = FORMULAS.filter(function (x) { return x.name === name; })[0];
    formulaJumpTo(target);
  }

  function formulaJumpId(id) {
    var target = FORMULAS.filter(function (x) { return x.id === id; })[0];
    formulaJumpTo(target);
  }

  function formulaRenderDetail() {
    var item = formulaCurrent();
    if (!item) return;
    FORMULA_ID = item.id;
    formulaSyncPathActive();
    $('#formulaExpr').innerHTML = prettyMath(item.formula);
    $('#formulaDesc').innerHTML = item.desc ? prettyMath(item.desc) : '';
    formulaRenderStudyMark();
    var kindEl = $('#formulaKind');
    if (kindEl) {
      kindEl.hidden = item.kind !== 'secondary';
      kindEl.textContent = item.kind === 'secondary' ? '二级结论' : '';
    }
    var bridge = $('#formulaBridge');
    if (bridge) {
      bridge.innerHTML = formulaBridgeHtml(item);
      var toBoard = bridge.querySelector('#formulaToBoard');
      if (toBoard) toBoard.addEventListener('click', function () { formulaSendToBoard(item); });
    }
    var valueEl = $('#formulaValue');
    valueEl.textContent = item.refOnly ? '速查' : '待计算';
    valueEl.classList.toggle('is-placeholder', !item.refOnly);
    $('#formulaUnit').textContent = '';
    $('#formulaSteps').innerHTML = '';
    var runBtn = $('#formulaRun');
    var fillBtn = $('#formulaFill');
    if (runBtn) runBtn.disabled = !!item.refOnly;
    if (fillBtn) fillBtn.disabled = !!item.refOnly;
    var box = $('#formulaInputs');
    if (item.graph) {
      $('#formulaValue').textContent = '图像';
      box.innerHTML = '<p class="muted small">这条来自图像模型，保留原表达式与 x 区间；需要数值时回计算器或选择普通公式。</p>' +
        '<div class="btn-row"><button class="btn ghost sm" id="formulaOpenGraph" type="button">在图像模型中打开</button>' +
        '<button class="btn ghost sm" id="formulaDeleteMine" type="button">删除此条</button></div>';
      var openBtn = $('#formulaOpenGraph');
      var deleteBtn = $('#formulaDeleteMine');
      if (openBtn) {
        openBtn.addEventListener('click', function () {
          graphViewApply('math', false);
          graphRenderCurveRows([item.graph.expr]);
          $('#graphXmin').value = String(item.graph.xmin);
          $('#graphXmax').value = String(item.graph.xmax);
          graphResetMathView(true);
          var graphTab = $('.tab[data-tool="graph"]');
          if (graphTab) graphTab.click();
        });
      }
      if (deleteBtn) {
        deleteBtn.addEventListener('click', function () {
          removeFormulaMine(item.id.replace(/^mine_/, ''));
        });
      }
      return;
    }
    if (item.refOnly) {
      box.innerHTML = '<p class="muted small">此条为关系式 / 恒等式 / 规律，供理解与速查；需要数值计算时请用计算器或选择可计算条目。</p>';
      return;
    }
    box.innerHTML = item.vars.map(function (v) {
      return '<label class="formula-field"><span>' + resEsc(v.label) + (v.unit ? '（' + resEsc(v.unit) + '）' : '') + '</span>' +
        '<input type="number" step="any" data-var="' + v.k + '" value="' + v.def + '" /></label>';
    }).join('');
  }

  function formulaReadVars() {
    var item = formulaCurrent();
    var vars = {};
    item.vars.forEach(function (v) {
      var input = $('[data-var="' + v.k + '"]');
      var value = input ? Number(input.value) : NaN;
      if (!isFinite(value)) throw new Error('请填写 ' + v.label);
      vars[v.k] = value;
    });
    return vars;
  }

  function formulaRun() {
    var item = formulaCurrent();
    if (!item || item.refOnly) return;
    try {
      var vars = formulaReadVars();
      var steps = ['公式：' + item.formula];
      var result;
      var display = '';
      var unit = item.unit || '';
      if (item.calc) {
        result = item.calc(vars);
        if (Array.isArray(result.steps)) steps = steps.concat(result.steps);
        if (result.display) display = result.display;
        else display = calcFmt(result.value);
        if (result.unit) unit = result.unit;
      } else {
        steps.push('代入：' + formulaSubstitute(item.expr, vars));
        var run = calcEvaluate(item.expr, vars);
        display = calcFmt(run.value);
        steps.push('结果：' + display + (unit ? ' ' + unit : ''));
      }
      $('#formulaValue').textContent = display;
      $('#formulaValue').classList.remove('is-placeholder');
      $('#formulaUnit').textContent = unit;
      var list = $('#formulaSteps');
      list.innerHTML = '';
      steps.forEach(function (line) {
        var li = document.createElement('li');
        li.textContent = line;
        list.appendChild(li);
      });
    } catch (err) {
      $('#formulaValue').textContent = err.message || '无法计算';
      $('#formulaValue').classList.remove('is-placeholder');
      $('#formulaUnit').textContent = '';
      $('#formulaSteps').innerHTML = '';
    }
  }

  if ($('#panel-formula')) {
    $$('#formulaCats .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        FORMULA_CAT = chip.dataset.cat;
        FORMULA_TOPIC = '';
        FORMULA_QUERY = '';
        var search = $('#formulaSearch');
        if (search) search.value = '';
        $$('#formulaCats .chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
        formulaRenderList();
      });
    });
    $$('#formulaKinds .chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        FORMULA_KIND = chip.dataset.kind || 'all';
        FORMULA_TOPIC = '';
        $$('#formulaKinds .chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
        formulaRenderList(true);
      });
    });
    if ($('#formulaTopicSelect')) {
      $('#formulaTopicSelect').addEventListener('change', function () {
        FORMULA_TOPIC = this.value;
        formulaRenderList(true);
      });
    }
    if ($('#formulaSearch')) {
      $('#formulaSearch').addEventListener('input', function () {
        FORMULA_QUERY = this.value.trim();
        formulaRenderList(true);
      });
    }
    if ($('#formulaTableToggle')) {
      $('#formulaTableToggle').addEventListener('click', function () {
        formulaTableSetOpen(!FORMULA_TABLE_ON);
      });
    }
    if ($('#formulaTableCat')) {
      $('#formulaTableCat').addEventListener('change', function () {
        FORMULA_TABLE_CAT = this.value;
        FORMULA_TABLE_TOPIC = '';
        formulaTableRender();
      });
    }
    if ($('#formulaTableTopic')) {
      $('#formulaTableTopic').addEventListener('change', function () {
        FORMULA_TABLE_TOPIC = this.value;
        formulaTableRender();
      });
    }
    if ($('#formulaTableBody')) {
      $('#formulaTableBody').addEventListener('click', function (event) {
        formulaTableJump(event.target.closest('[data-formula-table-id]'));
      });
      $('#formulaTableBody').addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        var row = event.target.closest('[data-formula-table-id]');
        if (!row) return;
        event.preventDefault();
        formulaTableJump(row);
      });
    }
    if ($('#formulaLevelFilter')) {
      $('#formulaLevelFilter').addEventListener('change', function () {
        FORMULA_LEVEL = this.value;
        formulaRenderList(true);
      });
    }
    if ($('#formulaUseFilter')) {
      $('#formulaUseFilter').addEventListener('change', function () {
        FORMULA_USE = this.value;
        formulaRenderList(true);
      });
    }
    if ($('#formulaStudyMark')) {
      $('#formulaStudyMark').addEventListener('click', function (event) {
        var chip = event.target.closest('[data-study-field]');
        if (chip) {
          studyMarkToggle('formula', FORMULA_ID, chip.getAttribute('data-study-field'), chip.getAttribute('data-study-value'));
          formulaRenderStudyMark();
          formulaRenderCards();
          return;
        }
        var clear = event.target.closest('[data-study-clear]');
        if (clear) {
          studyMarkClear('formula', clear.getAttribute('data-study-id') || FORMULA_ID);
          formulaRenderStudyMark();
          formulaRenderCards();
        }
      });
    }
    if ($('#formulaPathSelect')) {
      $('#formulaPathSelect').addEventListener('change', function () {
        FORMULA_PATH = this.value;
        formulaRenderPath();
      });
    }
    if ($('#formulaPathTrack')) {
      $('#formulaPathTrack').addEventListener('click', function (event) {
        var node = event.target.closest('[data-formula-path-id]');
        if (!node) return;
        formulaJumpId(node.getAttribute('data-formula-path-id'));
      });
    }
    $('#formulaSelect').addEventListener('change', function () {
      FORMULA_ID = this.value;
      formulaRenderCards();
      formulaRenderDetail();
    });
    $('#panel-formula').addEventListener('click', function (event) {
      var link = event.target.closest('[data-formula-link]');
      if (!link) return;
      event.preventDefault();
      formulaJump(link.getAttribute('data-formula-link'));
    });
    if ($('#formulaCardList')) {
      var formulaDragId = null;
      $('#formulaCardList').addEventListener('dragstart', function (event) {
        var card = event.target.closest('.formula-card');
        if (!card || event.target.closest('.formula-card-tools')) {
          event.preventDefault();
          return;
        }
        formulaDragId = card.getAttribute('data-formula-id');
        card.classList.add('is-dragging');
        try {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', formulaDragId);
        } catch (e) { /* 旧浏览器忽略 */ }
      });
      $('#formulaCardList').addEventListener('dragend', function () {
        $$('#formulaCardList .formula-card').forEach(function (card) {
          card.classList.remove('is-dragging', 'is-drop-target');
        });
        formulaDragId = null;
      });
      $('#formulaCardList').addEventListener('dragover', function (event) {
        var card = event.target.closest('.formula-card');
        if (!card || !formulaDragId) return;
        event.preventDefault();
        $$('#formulaCardList .formula-card').forEach(function (item) { item.classList.remove('is-drop-target'); });
        card.classList.add('is-drop-target');
        try { event.dataTransfer.dropEffect = 'move'; } catch (e) { /* 忽略 */ }
      });
      $('#formulaCardList').addEventListener('drop', function (event) {
        var card = event.target.closest('.formula-card');
        if (!card || !formulaDragId) return;
        event.preventDefault();
        formulaMoveTo(formulaDragId, card.getAttribute('data-formula-id'));
        formulaDragId = null;
      });
      $('#formulaCardList').addEventListener('click', function (event) {
        var move = event.target.closest('[data-formula-move]');
        if (move) {
          event.preventDefault();
          var card = move.closest('.formula-card');
          if (card) formulaMove(card.getAttribute('data-formula-id'), Number(move.getAttribute('data-formula-move')));
          return;
        }
        var card = event.target.closest('.formula-card');
        if (!card) return;
        FORMULA_ID = card.getAttribute('data-formula-id');
        formulaRenderCards();
        formulaRenderDetail();
        var select = $('#formulaSelect');
        if (select) select.value = FORMULA_ID;
      });
    }
    if ($('#formulaOrderReset')) $('#formulaOrderReset').addEventListener('click', formulaResetOrder);
    $('#formulaRun').addEventListener('click', formulaRun);
    $('#formulaFill').addEventListener('click', function () {
      var item = formulaCurrent();
      if (!item) return;
      item.vars.forEach(function (v) {
        var input = $('[data-var="' + v.k + '"]');
        if (input) input.value = v.def;
      });
      formulaRun();
    });
    $('#formulaInputs').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); formulaRun(); }
    });
    formulaRenderList();
  }

  /* ---------- 密码生成器 ---------- */
  var pwdValue = $('#pwdValue');
  var pwdLength = $('#pwdLength');
  var pwdLengthLabel = $('#pwdLengthLabel');
  var pwdStrength = $('#pwdStrength');
  var SETS = {
    upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
    lower: 'abcdefghijkmnopqrstuvwxyz',
    number: '23456789',
    symbol: '!@#$%^&*()-_=+[]{}?'
  };

  function randomInt(max) {
    if (window.crypto && window.crypto.getRandomValues) {
      var buffer = new Uint32Array(1);
      var limit = Math.floor(4294967296 / max) * max;
      do { window.crypto.getRandomValues(buffer); } while (buffer[0] >= limit);
      return buffer[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function generatePassword() {
    var selected = [];
    if ($('#optUpper').checked) selected.push(SETS.upper);
    if ($('#optLower').checked) selected.push(SETS.lower);
    if ($('#optNumber').checked) selected.push(SETS.number);
    if ($('#optSymbol').checked) selected.push(SETS.symbol);

    if (!selected.length) {
      pwdValue.textContent = '请至少勾选一种字符类型';
      pwdStrength.textContent = '';
      return;
    }

    var length = Math.max(Number(pwdLength.value), selected.length);
    var pool = selected.join('');
    var chars = [];

    selected.forEach(function (set) { chars.push(set[randomInt(set.length)]); });

    for (var i = chars.length; i < length; i++) {
      chars.push(pool[randomInt(pool.length)]);
    }

    for (var j = chars.length - 1; j > 0; j--) {
      var k = randomInt(j + 1);
      var temp = chars[j];
      chars[j] = chars[k];
      chars[k] = temp;
    }

    var password = chars.join('');
    pwdValue.textContent = password;

    var entropy = length * Math.log2(pool.length);
    var level = entropy < 50 ? 'weak' : (entropy < 80 ? 'ok' : 'strong');
    pwdStrength.className = 'strength ' + level;
    pwdStrength.textContent = level === 'weak' ? '强度：较弱' : (level === 'ok' ? '强度：中等' : '强度：很强');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy') ? resolve() : reject(new Error('copy failed'));
      } catch (e) { reject(e); }
      document.body.removeChild(area);
    });
  }

  $('#pwdGen').addEventListener('click', generatePassword);

  $('#pwdCopy').addEventListener('click', function () {
    var text = pwdValue.textContent;
    if (!text || text.indexOf('请') === 0) { toast('请先生成密码'); return; }
    copyText(text).then(function () { toast('密码已复制'); }, function () { toast('复制失败，请手动选择'); });
  });

  pwdLength.addEventListener('input', function () {
    pwdLengthLabel.textContent = pwdLength.value;
    generatePassword();
  });

  ['#optUpper', '#optLower', '#optNumber', '#optSymbol'].forEach(function (selector) {
    $(selector).addEventListener('change', generatePassword);
  });

  generatePassword();

  /* ---------- 数据格式 ---------- */
  var jsonInput = $('#jsonInput');
  var jsonOutput = $('#jsonOutput');
  var jsonStatus = $('#jsonStatus');
  var jsonError = $('#jsonError');
  var jsonStats = $('#jsonStats');
  var jsonPreview = $('#jsonPreview');
  var jsonFileNote = $('#jsonFileNote');
  var jsonFileInput = $('#jsonFile');
  var jsonFileNoteIdle = jsonFileNote ? jsonFileNote.textContent : '';

  function readSharedTextFile(file) {
    if (window.MOJ_WORDS && typeof window.MOJ_WORDS.readTextFile === 'function') {
      return window.MOJ_WORDS.readTextFile(file);
    }
    if (file && /\.docx$/i.test(file.name) && window.MOJU_LAZY && typeof window.MOJU_LAZY.ensure === 'function') {
      return window.MOJU_LAZY.ensure('words').then(function () {
        if (window.MOJ_WORDS && typeof window.MOJ_WORDS.readTextFile === 'function') return window.MOJ_WORDS.readTextFile(file);
        throw new Error('文档抽取层尚未加载');
      });
    }
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('没有选择文件')); return; }
      if (!/\.(txt|md|markdown|csv|tsv|json|log|tex|html|htm|xml|yaml|yml)$/i.test(file.name) && !/^text\//i.test(file.type)) {
        reject(new Error('这个格式暂不能直接抽取文字；docx 请在词句镜中读取'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsText(file, 'utf-8');
    });
  }

  function renderFileChips(box, files, labels) {
    if (!box) return;
    box.innerHTML = '';
    (files || []).forEach(function (file, index) {
      var chip = document.createElement('div');
      chip.className = 'solve-file-chip';
      var name = document.createElement('b');
      name.textContent = file.name;
      var tag = document.createElement('span');
      tag.textContent = labels && labels[index] ? labels[index] : '本地读取';
      chip.appendChild(name);
      chip.appendChild(tag);
      box.appendChild(chip);
    });
    box.hidden = !(files && files.length);
  }

  function importJsonFile(file) {
    if (!file) return;
    readSharedTextFile(file).then(function (text) {
      jsonInput.value = text;
      jsonInput.dispatchEvent(new Event('input', { bubbles: true }));
      renderJson('pretty');
      renderFileChips(jsonPreview, [file], [/\.docx$/i.test(file.name) ? 'docx 抽字' : '文本']);
      if (jsonFileNote) jsonFileNote.textContent = '已读入 ' + file.name + '；可继续格式化或转换。';
      toast('已读入 ' + file.name);
    }).catch(function (error) {
      toast(error && error.message ? error.message : '文件读取失败');
    });
  }

  if (jsonFileInput) {
    jsonFileInput.addEventListener('change', function () {
      var file = jsonFileInput.files && jsonFileInput.files[0];
      if (file) importJsonFile(file);
      jsonFileInput.value = '';
    });
  }

  var jsonIndent = $('#jsonIndent');
  var jsonInputFormat = $('#jsonInputFormat');
  var jsonOutputFormat = $('#jsonOutputFormat');
  var jsonTimer = null;
  var jsonLastMode = 'pretty';

  function jsonIndentString() {
    return jsonIndent.value === 'tab' ? '\t' : new Array(Number(jsonIndent.value) + 1).join(' ');
  }

  function jsonTypeName(value) {
    if (Array.isArray(value)) return '数组';
    if (value === null) return 'null';
    var type = typeof value;
    if (type === 'object') return '对象';
    if (type === 'string') return '字符串';
    if (type === 'number') return '数字';
    return '布尔值';
  }

  function jsonDepth(value, depth) {
    if (value === null || typeof value !== 'object') return depth;
    var max = depth;
    var isArray = Array.isArray(value);
    var list = isArray ? value : Object.keys(value);
    for (var i = 0; i < list.length; i++) {
      var child = isArray ? list[i] : value[list[i]];
      var childDepth = jsonDepth(child, depth + 1);
      if (childDepth > max) max = childDepth;
    }
    return max;
  }

  function describeJsonError(error, text) {
    var message = String(error && error.message ? error.message : '无法解析');
    var posMatch = /position\s+(\d+)/i.exec(message);
    var lineMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
    if (lineMatch) {
      return '解析失败：第 ' + lineMatch[1] + ' 行第 ' + lineMatch[2] + ' 列附近有语法错误（' + message + '）';
    }
    if (posMatch) {
      var position = Math.min(Number(posMatch[1]), text.length);
      var before = text.slice(0, position);
      var line = before.split('\n').length;
      var column = position - before.lastIndexOf('\n');
      return '解析失败：第 ' + line + ' 行第 ' + column + ' 列附近有语法错误（' + message + '）';
    }
    return '解析失败：' + message;
  }

  function setJsonBadge(text, isError) {
    jsonStatus.textContent = text;
    jsonStatus.classList.toggle('warn', !!isError);
  }

  var DATA_FORMAT_LABELS = { json: 'JSON', yaml: 'YAML', xml: 'XML', csv: 'CSV', tsv: 'TSV' };

  function dataFormatLabel(key) {
    return DATA_FORMAT_LABELS[key] || String(key).toUpperCase();
  }

  function dataDetectFormat(text) {
    var source = String(text || '').trim();
    if (!source) return 'json';
    if (/^[\[{]/.test(source)) return 'json';
    if (/^</.test(source)) return 'xml';
    if (/\t/.test(source)) return 'tsv';
    if (/^\s*(?:-\s+)?[^,\n]+:\s/m.test(source)) return 'yaml';
    if (/,/.test(source.split('\n')[0] || '')) return 'csv';
    return 'json';
  }

  function dataYamlComment(text) {
    var quote = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (quote) {
        if (ch === quote && text.charAt(i - 1) !== '\\') quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '#') {
        return text.slice(0, i);
      }
    }
    return text;
  }

  function dataYamlColon(text) {
    var quote = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (quote) {
        if (ch === quote && text.charAt(i - 1) !== '\\') quote = '';
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ':' && (i === text.length - 1 || /\s/.test(text.charAt(i + 1)))) {
        return i;
      }
    }
    return -1;
  }

  function dataYamlScalar(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    if (/^(null|~)$/i.test(text)) return null;
    if (/^(true|false)$/i.test(text)) return text.toLowerCase() === 'true';
    if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text)) return Number(text);
    if ((text.charAt(0) === '"' && text.charAt(text.length - 1) === '"') ||
        (text.charAt(0) === "'" && text.charAt(text.length - 1) === "'")) {
      return text.slice(1, -1).replace(/\\(["'])/g, '$1');
    }
    if (/^\[/.test(text) || /^\{/.test(text)) {
      try { return JSON.parse(text.replace(/'/g, '"')); } catch (err) { return text; }
    }
    return text;
  }

  function dataParseYaml(text) {
    var lines = [];
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (line, index) {
      var raw = line.replace(/\t/g, '  ');
      var indent = (raw.match(/^ */) || [''])[0].length;
      var content = dataYamlComment(raw.slice(indent)).trim();
      if (content) lines.push({ indent: indent, text: content, no: index });
    });
    if (!lines.length) return {};
    var index = 0;

    function parseMap(indent) {
      var obj = {};
      var guard = 0;
      while (index < lines.length && lines[index].indent === indent && !/^-/.test(lines[index].text)) {
        if (guard++ > 2000) throw new Error('YAML 结构过深或存在循环缩进');
        var line = lines[index];
        var colon = dataYamlColon(line.text);
        if (colon < 0) throw new Error('YAML 第 ' + (line.no + 1) + ' 行缺少键值冒号');
        var key = dataYamlScalar(line.text.slice(0, colon));
        var rest = line.text.slice(colon + 1).trim();
        index++;
        if (!rest) {
          if (index < lines.length && lines[index].indent > indent) obj[key] = parseBlock(lines[index].indent);
          else obj[key] = null;
        } else {
          obj[key] = dataYamlScalar(rest);
        }
      }
      return obj;
    }

    function parseList(indent) {
      var list = [];
      var guard = 0;
      while (index < lines.length && lines[index].indent === indent && /^-/.test(lines[index].text)) {
        if (guard++ > 2000) throw new Error('YAML 列表过深');
        var line = lines[index];
        var rest = line.text.replace(/^-\s*/, '');
        index++;
        if (!rest) {
          if (index < lines.length && lines[index].indent > indent) list.push(parseBlock(lines[index].indent));
          else list.push(null);
          continue;
        }
        var colon = dataYamlColon(rest);
        if (colon >= 0) {
          var obj = {};
          var key = dataYamlScalar(rest.slice(0, colon));
          var value = rest.slice(colon + 1).trim();
          if (value) obj[key] = dataYamlScalar(value);
          else if (index < lines.length && lines[index].indent > indent) obj[key] = parseBlock(lines[index].indent);
          else obj[key] = null;
          if (index < lines.length && lines[index].indent > indent && !/^-/.test(lines[index].text)) {
            var extra = parseMap(lines[index].indent);
            Object.keys(extra).forEach(function (extraKey) { obj[extraKey] = extra[extraKey]; });
          }
          list.push(obj);
        } else {
          list.push(dataYamlScalar(rest));
        }
      }
      return list;
    }

    function parseBlock(indent) {
      if (index >= lines.length) return null;
      if (/^-/.test(lines[index].text)) return parseList(indent);
      return parseMap(indent);
    }

    var result = parseBlock(lines[0].indent);
    if (index < lines.length) throw new Error('YAML 第 ' + (lines[index].no + 1) + ' 行缩进不一致');
    return result;
  }

  function dataYamlText(value, level) {
    var pad = new Array((level || 0) + 1).join('  ');
    if (Array.isArray(value)) {
      if (!value.length) return [pad + '[]'];
      return value.reduce(function (lines, item) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          lines.push(pad + '-');
          return lines.concat(dataYamlText(item, (level || 0) + 1));
        }
        lines.push(pad + '- ' + dataYamlScalarText(item));
        return lines;
      }, []);
    }
    if (value && typeof value === 'object') {
      var keys = Object.keys(value);
      if (!keys.length) return [pad + '{}'];
      return keys.reduce(function (lines, key) {
        var item = value[key];
        if (item && typeof item === 'object') {
          lines.push(pad + key + ':');
          return lines.concat(dataYamlText(item, (level || 0) + 1));
        }
        lines.push(pad + key + ': ' + dataYamlScalarText(item));
        return lines;
      }, []);
    }
    return [pad + dataYamlScalarText(value)];
  }

  function dataYamlScalarText(value) {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'boolean') return value ? 'true' : 'false';
    if (typeof value === 'number') return String(value);
    var text = String(value);
    if (!text) return '""';
    if (/^(?:true|false|null|~|-?\d+(?:\.\d+)?)$/i.test(text)) return JSON.stringify(text);
    if (!/[\n\r\t]/.test(text) && !/^[\s\-?:,\[\]{}#&*!|>'"%@`]/.test(text) && !/:\s| #/.test(text)) return text;
    return JSON.stringify(text);
  }

  function dataParseXml(text) {
    if (typeof DOMParser === 'undefined') throw new Error('当前浏览器不支持 XML 解析');
    var doc = new DOMParser().parseFromString(text, 'application/xml');
    var errorNode = doc.querySelector('parsererror');
    if (errorNode) throw new Error(errorNode.textContent.replace(/\s+/g, ' ').trim() || 'XML 格式错误');
    if (!doc.documentElement) throw new Error('XML 缺少根元素');
    function nodeValue(node) {
      var obj = {};
      var attrs = [];
      for (var i = 0; i < node.attributes.length; i++) attrs.push(node.attributes[i]);
      if (attrs.length) attrs.forEach(function (attr) { obj['@' + attr.name] = attr.value; });
      var children = [];
      for (var j = 0; j < node.children.length; j++) children.push(node.children[j]);
      if (!children.length) {
        var textValue = (node.textContent || '').trim();
        if (!attrs.length) return textValue;
        if (textValue) obj['#text'] = textValue;
        return obj;
      }
      children.forEach(function (child) {
        var childValue = nodeValue(child);
        if (Object.prototype.hasOwnProperty.call(obj, child.tagName)) {
          if (!Array.isArray(obj[child.tagName])) obj[child.tagName] = [obj[child.tagName]];
          obj[child.tagName].push(childValue);
        } else {
          obj[child.tagName] = childValue;
        }
      });
      return obj;
    }
    var root = {};
    root[doc.documentElement.tagName] = nodeValue(doc.documentElement);
    return root;
  }

  function dataXmlEscape(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function dataXmlLines(value, name, level) {
    var pad = new Array((level || 0) + 1).join('  ');
    if (Array.isArray(value)) {
      return value.reduce(function (lines, item) {
        return lines.concat(dataXmlLines(item, name, level));
      }, []);
    }
    if (value && typeof value === 'object') {
      var attrs = [];
      var text = '';
      var children = [];
      Object.keys(value).forEach(function (key) {
        if (key === '#text') text = String(value[key]);
        else if (key.charAt(0) === '@') attrs.push(' ' + key.slice(1) + '="' + dataXmlEscape(value[key]) + '"');
        else children.push(key);
      });
      var open = '<' + name + attrs.join('') + '>';
      if (!children.length) {
        return [pad + open + dataXmlEscape(text) + '</' + name + '>'];
      }
      var lines = [pad + open];
      children.forEach(function (key) {
        lines = lines.concat(dataXmlLines(value[key], key, (level || 0) + 1));
      });
      if (text) lines.push(pad + '  ' + dataXmlEscape(text));
      lines.push(pad + '</' + name + '>');
      return lines;
    }
    return [pad + '<' + name + '>' + dataXmlEscape(value === null || value === undefined ? '' : value) + '</' + name + '>'];
  }

  function dataParseDelimited(text, delimiter) {
    var rows = [];
    var row = [];
    var cell = '';
    var quoted = false;
    var source = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (var i = 0; i < source.length; i++) {
      var ch = source.charAt(i);
      if (quoted) {
        if (ch === '"') {
          if (source.charAt(i + 1) === '"') { cell += '"'; i++; } else { quoted = false; }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === delimiter) {
        row.push(cell);
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
    if (cell !== '' || row.length) {
      row.push(cell);
      rows.push(row);
    }
    if (!rows.length) return [];
    var head = rows.shift();
    return rows.filter(function (item) { return item.length > 1 || item[0] !== ''; }).map(function (item) {
      var obj = {};
      head.forEach(function (key, index) {
        obj[key || ('列' + (index + 1))] = item[index] === undefined ? '' : item[index];
      });
      return obj;
    });
  }

  function dataDelimitedText(value, delimiter) {
    var rows = Array.isArray(value) ? value : [value];
    var keys = [];
    rows.forEach(function (row) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        Object.keys(row).forEach(function (key) { if (keys.indexOf(key) === -1) keys.push(key); });
      }
    });
    if (!keys.length) keys = ['value'];
    function cell(item) {
      if (item === null || item === undefined) return '';
      var text = typeof item === 'object' ? JSON.stringify(item) : String(item);
      return new RegExp('["' + delimiter + '\\n\\r]').test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    }
    return [keys.join(delimiter)].concat(rows.map(function (row) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return cell(row);
      return keys.map(function (key) { return cell(row[key]); }).join(delimiter);
    })).join('\n');
  }

  function dataParseInput(text, format) {
    if (format === 'json') return JSON.parse(text);
    if (format === 'yaml') return dataParseYaml(text);
    if (format === 'xml') return dataParseXml(text);
    if (format === 'csv') return dataParseDelimited(text, ',');
    if (format === 'tsv') return dataParseDelimited(text, '\t');
    throw new Error('不支持的输入格式：' + format);
  }

  function dataStringifyOutput(data, format, minify) {
    if (format === 'json') return minify ? JSON.stringify(data) : JSON.stringify(data, null, jsonIndentString());
    if (format === 'yaml') return dataYamlText(data, 0).join('\n');
    if (format === 'xml') return '<?xml version="1.0" encoding="UTF-8"?>\n' + dataXmlLines(data, 'root', 0).join('\n');
    if (format === 'csv') return dataDelimitedText(data, ',');
    if (format === 'tsv') return dataDelimitedText(data, '\t');
    throw new Error('不支持的输出格式：' + format);
  }

  function resetJsonResult() {
    jsonOutput.value = '';
    jsonError.hidden = true;
    jsonStats.textContent = '粘贴一段 JSON，即可实时校验格式。';
  }

  function renderJson(mode) {
    jsonLastMode = mode || 'pretty';
    var text = jsonInput.value;
    jsonError.hidden = true;

    if (!text.trim()) {
      resetJsonResult();
      setJsonBadge('待输入', false);
      return;
    }

    var requestedInput = jsonInputFormat ? jsonInputFormat.value : 'auto';
    var inputFormat = requestedInput === 'auto' ? dataDetectFormat(text) : requestedInput;
    var outputFormat = jsonOutputFormat ? jsonOutputFormat.value : 'json';
    var data;
    try {
      data = dataParseInput(text, inputFormat);
    } catch (error) {
      jsonOutput.value = '';
      setJsonBadge('格式错误', true);
      jsonError.hidden = false;
      jsonError.textContent = inputFormat === 'json'
        ? describeJsonError(error, text)
        : '按 ' + dataFormatLabel(inputFormat) + ' 解析失败：' + error.message;
      jsonStats.textContent = '未能解析，请检查输入格式或改用其他格式。';
      return;
    }

    var output;
    try {
      output = dataStringifyOutput(data, outputFormat, mode === 'min');
    } catch (error) {
      jsonOutput.value = '';
      setJsonBadge('无法转换', true);
      jsonError.hidden = false;
      jsonError.textContent = '转换为 ' + dataFormatLabel(outputFormat) + ' 失败：' + error.message;
      jsonStats.textContent = '数据已解析，但无法按当前输出格式生成结果，请换一种输出格式。';
      return;
    }

    jsonOutput.value = output;
    setJsonBadge('通过 · ' + dataFormatLabel(inputFormat) + ' → ' + dataFormatLabel(outputFormat), false);

    var ratio = text.length ? Math.round((1 - output.length / text.length) * 100) : 0;
    var ratioText = ratio === 0 ? '体积持平' : (ratio > 0 ? '减少 ' + ratio + '%' : '增加 ' + Math.abs(ratio) + '%');
    jsonStats.textContent = '实际输入 ' + dataFormatLabel(inputFormat) + ' · 顶层为' + jsonTypeName(data) +
      ' · 最大嵌套 ' + jsonDepth(data, 1) + ' 层 · 原 ' + text.length + ' 字符 → 结果 ' +
      output.length + ' 字符（' + ratioText + '）';
  }

  function checkJsonBadge() {
    var text = jsonInput.value;
    if (!text.trim()) { resetJsonResult(); setJsonBadge('待输入', false); return; }
    var requested = jsonInputFormat ? jsonInputFormat.value : 'auto';
    var format = requested === 'auto' ? dataDetectFormat(text) : requested;
    try {
      dataParseInput(text, format);
      setJsonBadge('校验通过 · ' + dataFormatLabel(format), false);
    } catch (error) {
      setJsonBadge('格式错误', true);
      jsonError.hidden = true;
      jsonStats.textContent = '当前内容无法按 ' + dataFormatLabel(format) + ' 解析，点「格式化 / 转换」查看具体原因。';
    }
  }

  jsonInput.addEventListener('input', function () {
    clearTimeout(jsonTimer);
    jsonTimer = setTimeout(checkJsonBadge, 350);
  });

  jsonIndent.addEventListener('change', function () {
    if (jsonInput.value.trim()) renderJson(jsonLastMode);
  });

  [jsonInputFormat, jsonOutputFormat].forEach(function (select) {
    if (!select) return;
    select.addEventListener('change', function () {
      if (jsonInput.value.trim()) renderJson(jsonLastMode);
    });
  });

  $('#jsonFormat').addEventListener('click', function () { renderJson('pretty'); });
  $('#jsonCompress').addEventListener('click', function () {
    if (jsonOutputFormat) jsonOutputFormat.value = 'json';
    renderJson('min');
  });

  $('#jsonCopy').addEventListener('click', function () {
    var text = jsonOutput.value;
    if (!text) { toast('还没有可复制的结果'); return; }
    copyText(text).then(function () { toast('结果已复制'); }, function () { toast('复制失败，请手动选择'); });
  });

  $('#jsonSample').addEventListener('click', function () {
    var versionEl = document.getElementById('siteVersion');
    var version = versionEl ? versionEl.textContent.trim() : '';
    var moduleCount = (window.MOJ_MODULES && MOJ_MODULES.list) ? MOJ_MODULES.list().length : 0;
    var sample = { name: '巧传成范', tools: ['待办清单', '番茄钟', '格式处理'], offline: true };
    if (version) sample.version = version;
    if (moduleCount) sample.modules = moduleCount;
    jsonInput.value = JSON.stringify(sample, null, 2);
    if (jsonInputFormat) jsonInputFormat.value = 'json';
    if (jsonOutputFormat) jsonOutputFormat.value = 'json';
    renderJson('pretty');
  });

  $('#jsonClear').addEventListener('click', function () {
    jsonInput.value = '';
    resetJsonResult();
    setJsonBadge('待输入', false);
    if (jsonPreview) { jsonPreview.innerHTML = ''; jsonPreview.hidden = true; }
    if (jsonFileNote) jsonFileNote.textContent = jsonFileNoteIdle;
    if (jsonFileInput) jsonFileInput.value = '';
    jsonInput.focus();
  });

  /* ---------- 文本处理 ---------- */
  var textInput = $('#textInput');
  var textBadge = $('#textBadge');
  var textFileInput = $('#textFile');
  var textFileNote = $('#textFileNote');
  var textPreview = $('#textPreview');
  var textFileNoteIdle = textFileNote ? textFileNote.textContent : '';
  var tChars = $('#tChars');
  var tCharsNoSpace = $('#tCharsNoSpace');
  var tLines = $('#tLines');
  var tWords = $('#tWords');
  var tParas = $('#tParas');

  function importTextFiles(files) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    Promise.all(list.map(function (file) {
      return readSharedTextFile(file).then(function (text) {
        return { name: file.name, text: String(text || '') };
      });
    })).then(function (items) {
      var combined = items.map(function (item) { return item.text; }).filter(function (text) { return text.trim(); }).join('\n\n');
      if (!combined.trim()) { toast('这些文件没有可抽取的文字'); return; }
      var current = textInput.value.trim();
      textInput.value = current ? current + '\n\n' + combined : combined;
      renderTextStats();
      renderFileChips(textPreview, list, list.map(function (file) { return /\.docx$/i.test(file.name) ? 'docx 抽字' : '文本'; }));
      if (textFileNote) textFileNote.textContent = '已读入 ' + items.length + ' 个文件；可继续统计或清洗。';
      toast('已读入 ' + items.length + ' 个文件');
    }).catch(function (error) {
      toast(error && error.message ? error.message : '文件读取失败');
    });
  }

  if (textFileInput) {
    textFileInput.addEventListener('change', function () {
      importTextFiles(textFileInput.files);
      textFileInput.value = '';
    });
  }

  function initTextVoice() {
    if (!window.MOJ_VOICE || !$('#textMic')) return;
    window.MOJ_VOICE.attach({
      button: $('#textMic'),
      input: textInput,
      lang: 'zh-CN',
      onStatus: function (state, message) {
        if (state === 'error' || state === 'starting') toast(message);
      }
    });
  }
  setTimeout(initTextVoice, 0);

  function initSolveVoice() {
    if (!window.MOJ_VOICE || !$('#solveMicInput') || !$('#solveInput')) return;
    window.MOJ_VOICE.attach({
      button: $('#solveMicInput'),
      input: $('#solveInput'),
      lang: 'zh-CN',
      onStatus: function (state, message) {
        if (state === 'error' || state === 'starting') toast(message);
      }
    });
  }
  setTimeout(initSolveVoice, 0);


  function countWords(text) {
    var latin = text.match(/[A-Za-z0-9_]+/g) || [];
    var cjk = text.match(/[\u4e00-\u9fa5]/g) || [];
    return latin.length + cjk.length;
  }

  function renderTextStats() {
    var text = textInput.value;
    var chars = text.length;
    var noSpace = text.replace(/\s/g, '').length;
    var lines = text ? text.split('\n').length : 0;
    var trimmed = text.trim();
    var paras = trimmed ? trimmed.split(/\n\s*\n/).filter(function (block) { return block.trim(); }).length : 0;

    tChars.textContent = chars;
    tCharsNoSpace.textContent = noSpace;
    tLines.textContent = lines;
    tWords.textContent = countWords(text);
    tParas.textContent = paras;
    textBadge.textContent = chars + ' 字符';
  }

  function applyText(transform, message) {
    textInput.value = transform(textInput.value);
    renderTextStats();
    if (message) toast(message);
  }

  var TEXT_ACTIONS = {
    upper: function () { applyText(function (t) { return t.toUpperCase(); }, '已转为大写'); },
    lower: function () { applyText(function (t) { return t.toLowerCase(); }, '已转为小写'); },
    dropEmpty: function () {
      applyText(function (t) {
        return t.split('\n').filter(function (line) { return line.trim(); }).join('\n');
      }, '已删除空行');
    },
    dedupe: function () {
      applyText(function (t) {
        var seen = Object.create(null);
        var out = [];
        t.split('\n').forEach(function (line) {
          var key = line.trim();
          if (!key) {
            if (out.length && out[out.length - 1] !== '') out.push('');
            return;
          }
          if (seen[key]) return;
          seen[key] = true;
          out.push(line);
        });
        return out.join('\n').replace(/\n+$/, '');
      }, '已删除重复行');
    },
    squeeze: function () {
      applyText(function (t) { return t.replace(/[ \t\u3000]+/g, ' ').replace(/\n{3,}/g, '\n\n'); }, '已合并多余空白');
    },
    copy: function () {
      var text = textInput.value;
      if (!text) { toast('还没有内容可复制'); return; }
      copyText(text).then(function () { toast('全文已复制'); }, function () { toast('复制失败，请手动选择'); });
    },
    clear: function () {
      textInput.value = '';
      renderTextStats();
      if (textPreview) { textPreview.innerHTML = ''; textPreview.hidden = true; }
      if (textFileNote) textFileNote.textContent = textFileNoteIdle;
      if (textFileInput) textFileInput.value = '';
      textInput.focus();
    }
  };

  $$('[data-text-action]').forEach(function (button) {
    button.addEventListener('click', function () {
      var action = TEXT_ACTIONS[button.dataset.textAction];
      if (action) action();
    });
  });

  textInput.addEventListener('input', renderTextStats);

  /* ---------- 记账本 ---------- */
  var LEDGER_CATEGORIES = {
    expense: ['餐饮', '交通', '购物', '居住', '娱乐', '医疗', '学习', '其他'],
    income: ['工资', '奖金', '理财', '兼职', '红包', '其他']
  };

  var ledgerForm = $('#ledgerForm');
  var ledgerAmount = $('#ledgerAmount');
  var ledgerCategory = $('#ledgerCategory');
  var ledgerNote = $('#ledgerNote');
  var ledgerDate = $('#ledgerDate');
  var ledgerTypeWrap = $('#ledgerType');
  var ledgerList = $('#ledgerList');
  var ledgerEmpty = $('#ledgerEmpty');
  var ledgerBadge = $('#ledgerBadge');
  var ledgerMonthSelect = $('#ledgerMonth');
  var ledgerIncome = $('#ledgerIncome');
  var ledgerExpense = $('#ledgerExpense');
  var ledgerBalance = $('#ledgerBalance');
  var ledger = store.get('ut.ledger', []);
  var ledgerType = 'expense';
  var ledgerMonth = '';

  if (!Array.isArray(ledger)) ledger = [];

  function pad2(number) { return (number < 10 ? '0' : '') + number; }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  }

  function currentMonthKey() { return todayISO().slice(0, 7); }

  function monthLabel(key) {
    var parts = key.split('-');
    return parts[0] + ' 年 ' + Number(parts[1]) + ' 月';
  }

  function formatMoney(value) {
    var negative = value < 0;
    var parts = Math.abs(value).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (negative ? '\u2212' : '') + '\u00a5' + parts.join('.');
  }

  function saveLedger() { store.set('ut.ledger', ledger); }

  function renderCategories() {
    ledgerCategory.innerHTML = LEDGER_CATEGORIES[ledgerType].map(function (name) {
      return '<option value="' + name + '">' + name + '</option>';
    }).join('');
  }

  function ledgerMonths() {
    var months = {};
    ledger.forEach(function (item) { months[item.date.slice(0, 7)] = true; });
    months[currentMonthKey()] = true;
    return Object.keys(months).sort(function (a, b) { return a < b ? 1 : -1; });
  }

  function renderLedgerMonths() {
    var months = ledgerMonths();
    if (months.indexOf(ledgerMonth) === -1) ledgerMonth = months[0];
    ledgerMonthSelect.innerHTML = months.map(function (key) {
      return '<option value="' + key + '"' + (key === ledgerMonth ? ' selected' : '') + '>' + monthLabel(key) + '</option>';
    }).join('');
    ledgerMonthSelect.value = ledgerMonth;
  }

  function renderLedger() {
    var monthItems = ledger.filter(function (item) { return item.date.slice(0, 7) === ledgerMonth; });
    monthItems.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return b.created - a.created;
    });

    var income = 0;
    var expense = 0;
    monthItems.forEach(function (item) {
      if (item.type === 'income') income += item.amount;
      else expense += item.amount;
    });

    ledgerIncome.textContent = formatMoney(income);
    ledgerExpense.textContent = formatMoney(expense);
    ledgerBalance.textContent = formatMoney(income - expense);
    ledgerBadge.textContent = monthItems.length + ' 笔';

    ledgerList.innerHTML = '';
    monthItems.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'ledger-item' + (item.type === 'income' ? ' income' : '');

      var dot = document.createElement('span');
      dot.className = 'dot';

      var meta = document.createElement('div');
      meta.className = 'meta';
      var title = document.createElement('b');
      title.textContent = item.category;
      var sub = document.createElement('span');
      sub.textContent = item.date.slice(5) + (item.note ? ' · ' + item.note : '');
      meta.appendChild(title);
      meta.appendChild(sub);

      var amt = document.createElement('span');
      amt.className = 'amt';
      amt.textContent = (item.type === 'income' ? '+' : '−') + formatMoney(item.amount);

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = '×';
      del.setAttribute('aria-label', '删除这条记录');
      del.addEventListener('click', function () {
        ledger = ledger.filter(function (entry) { return entry.id !== item.id; });
        saveLedger();
        renderLedgerMonths();
        renderLedger();
      });

      li.appendChild(dot);
      li.appendChild(meta);
      li.appendChild(amt);
      li.appendChild(del);
      ledgerList.appendChild(li);
    });

    ledgerEmpty.style.display = monthItems.length ? 'none' : 'block';
  }

  $$('#ledgerType .seg-btn').forEach(function (button) {
    button.addEventListener('click', function () {
      ledgerType = button.dataset.type;
      $$('#ledgerType .seg-btn').forEach(function (other) {
        other.classList.toggle('active', other === button);
      });
      renderCategories();
    });
  });

  ledgerMonthSelect.addEventListener('change', function () {
    ledgerMonth = ledgerMonthSelect.value;
    renderLedger();
  });

  ledgerForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var amount = Number(ledgerAmount.value);
    if (!isFinite(amount) || amount <= 0) { toast('请输入大于 0 的金额'); ledgerAmount.focus(); return; }

    var date = ledgerDate.value || todayISO();
    ledger.push({
      id: 'l' + Date.now() + Math.floor(Math.random() * 1000),
      type: ledgerType,
      amount: Math.round(amount * 100) / 100,
      category: ledgerCategory.value,
      note: ledgerNote.value.trim(),
      date: date,
      created: Date.now()
    });
    saveLedger();

    ledgerMonth = date.slice(0, 7);
    ledgerAmount.value = '';
    ledgerNote.value = '';
    renderLedgerMonths();
    renderLedger();
    toast((ledgerType === 'income' ? '已记一笔收入 ' : '已记一笔支出 ') + formatMoney(amount));
    ledgerAmount.focus();
  });

  $('#ledgerClear').addEventListener('click', function () {
    if (!ledger.length) { toast('还没有任何记录'); return; }
    if (!window.confirm('确定清空全部记账记录？清空后无法恢复。')) return;
    ledger = [];
    saveLedger();
    ledgerMonth = currentMonthKey();
    renderLedgerMonths();
    renderLedger();
    toast('已清空全部记录');
  });

  ledgerDate.value = todayISO();
  ledgerMonth = currentMonthKey();
  renderCategories();
  renderLedgerMonths();
  renderLedger();

  /* ---------- 本机数据备份：跨设备 / 跨年份迁移 ---------- */
  (function backupModule() {
    var exportBtn = $('#exportData');
    var importBtn = $('#importData');
    var fileInput = $('#importFile');
    if (!exportBtn || !importBtn || !fileInput) return;

    function currentPrefix() {
      return profilePrefix(activeProfileId);
    }

    function logicalKey(key) {
      if (isGlobalStoreKey(key)) return null;
      var prefix = currentPrefix();
      if (prefix) {
        return key.indexOf(prefix) === 0 ? key.slice(prefix.length) : null;
      }
      if (key.indexOf('ut.p.') === 0) return null;
      return key.indexOf('ut.') === 0 ? key : null;
    }

    function collect() {
      var data = {};
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var rawKey = localStorage.key(i);
          var key = logicalKey(rawKey);
          if (key) data[key] = localStorage.getItem(rawKey);
        }
      } catch (err) { /* 隐私模式下无法读取，忽略 */ }
      return data;
    }

    exportBtn.addEventListener('click', function () {
      var data = collect();
      var payload = {
        app: '巧传成范',
        version: 2,
        exportedAt: new Date().toISOString(),
        profile: { id: activeProfileId, name: activeProfile().name },
        keys: data
      };
      var text = JSON.stringify(payload, null, 2);
      var stamp = new Date().toISOString().slice(0, 10);
      var safeName = (activeProfile().name || '默认').replace(/[\\/:*?"<>|]/g, '').slice(0, 12);
      var fileName = 'moju-backup-' + stamp + '-' + safeName + '.json';

      if (window.Blob && window.URL && window.URL.createObjectURL) {
        var blob = new Blob([text], { type: 'application/json' });
        var url = window.URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () { window.URL.revokeObjectURL(url); }, 1000);
      } else {
        var win = window.open('', '_blank');
        if (win) {
          win.document.write('<pre>' + text.replace(/</g, '&lt;') + '</pre>');
          win.document.title = fileName.replace(/\.json$/, '');
        }
      }
      toast('已导出「' + activeProfile().name + '」的 ' + Object.keys(data).length + ' 项数据');
    });

    importBtn.addEventListener('click', function () { fileInput.click(); });

    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;

      var reader = new FileReader();
      reader.onload = function () {
        var payload = null;
        try {
          payload = JSON.parse(String(reader.result));
        } catch (err) {
          toast('备份文件不是有效的 JSON');
          return;
        }

        var data = payload && payload.keys ? payload.keys : payload;
        if (!data || typeof data !== 'object') { toast('备份内容无法识别'); return; }

        var prefix = currentPrefix();
        var cleanData = {};
        Object.keys(data).forEach(function (key) {
          if (isGlobalStoreKey(key)) return;
          var base = key;
          if (prefix && base.indexOf(prefix) === 0) base = base.slice(prefix.length);
          if (base.indexOf('ut.p.') === 0) return;
          if (base.indexOf('ut.') === 0) cleanData[base] = data[key];
        });

        var keys = Object.keys(cleanData);
        if (!keys.length) { toast('备份中没有可恢复的数据'); return; }
        if (!window.confirm('将把备份导入「' + activeProfile().name + '」档案，覆盖当前 ' + keys.length + ' 项数据，确定继续？')) {
          fileInput.value = '';
          return;
        }

        try {
          keys.forEach(function (key) {
            localStorage.setItem(prefix + key, String(cleanData[key]));
          });
          toast('已导入「' + activeProfile().name + '」，页面即将刷新');
          setTimeout(function () { location.reload(); }, 900);
        } catch (err) {
          toast('写入失败：' + (err.message || '浏览器存储不可用'));
        }
      };
      reader.readAsText(file, 'utf-8');
      fileInput.value = '';
    });
  })();

  /* ---------- 站点内容注入：后台可维护，静态部署时自动降级 ---------- */
  (function loadSiteContent() {
    function setText(el, text) {
      if (el && typeof text === 'string' && text) el.textContent = text;
    }

    function applyContent(site, tools) {
      if (site) {
        setText($('#siteName'), site.name);
        setText($('#siteTagline'), site.tagline);
        setText($('#footerBrand'), site.name);
        if (site.name) document.title = site.name;

        var notice = $('#siteNotice');
        if (notice) {
          if (site.announcement) {
            notice.textContent = site.announcement;
            notice.hidden = false;
          } else {
            notice.hidden = true;
            notice.textContent = '';
          }
        }
      }

      if (!tools || !tools.length) return;

      var ordered = tools.slice().sort(function (a, b) {
        return (a.order === undefined ? 0 : a.order) - (b.order === undefined ? 0 : b.order);
      });

      ordered.forEach(function (tool) {
        var tab = $('.tab[data-tool="' + tool.key + '"]');
        var panel = $('#panel-' + tool.key);
        if (!tab || !panel) return;

        if (tool.visible === false) {
          tab.hidden = true;
          panel.hidden = true;
          return;
        }
        tab.hidden = false;
        panel.hidden = false;

        var label = $('.tab-label', tab);
        if (label && tool.name) label.textContent = tool.name;

        var title = $('.card-head h2', panel);
        if (title && tool.name) title.textContent = tool.name;

        var desc = $('.card-head p', panel);
        if (desc && tool.tagline) desc.textContent = tool.tagline;

        if (tool.name) panel.setAttribute('aria-label', tool.name);
      });

      var active = $('.tab.active');
      if (active && active.hidden) {
        var visible = $$('.tab').filter(function (tab) { return !tab.hidden; });
        if (visible.length) visible[0].click();
      }
    }

    function parse(payload) {
      if (!payload) return;
      var body = payload.data || payload;
      if (body.site || body.tools) applyContent(body.site, body.tools);
    }

    function fetchJson(url, done) {
      if (!window.fetch) { done(null); return; }
      var finished = false;
      var timer = setTimeout(function () {
        if (!finished) { finished = true; done(null); }
      }, 4000);

      window.fetch(url, { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(function (data) {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          done(data);
        })
        .catch(function () {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          done(null);
        });
    }

    /* 单文件发布时由构建脚本注入静态内容；本地/服务端仍走接口或快照 */
    if (window.__MOJU_CONTENT) {
      parse(window.__MOJU_CONTENT);
      return;
    }

    /* 1) 本地服务接口；2) 静态快照 content.json；3) 均不可用时保留内置默认文案 */
    fetchJson('/api/site', function (data) {
      if (data) { parse(data); return; }
      fetchJson('content.json?ts=' + Date.now(), function (snapshot) { parse(snapshot); });
    });
  })();

  /* ============================================================
     控制台：今日概览 / 最近使用 / 我的资料（当前设备）
     ============================================================ */
  var LIB_DB_NAME = 'moju-library-v1';
  var LIB_STORE = 'files';
  var LIB_MAX_BYTES = 80 * 1024 * 1024;
  var libraryItems = [];
  var libraryDbPromise = null;
  var libraryError = '';

  function cxNumber(value, fallback) {
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }

  function cxMonthKey() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2);
  }

  function cxMoney(n) {
    var fixed = Math.abs(Number(n) || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + '¥' + fixed;
  }

  var CONSOLE_CHAINS = [
    {
      key: 'math',
      label: '数学',
      tag: 'MATH',
      tone: 'math',
      summary: '条件 → 结论',
      nodes: [
        { index: '01', title: '定义与条件', note: '先圈定定义域、变量范围、已知与未知', tool: 'formula', cat: 'math', topic: '函数', link: '公式库 · 函数' },
        { index: '02', title: '公式与定理', note: '选公式，核对适用条件，不急着代数', tool: 'formula', cat: 'math', topic: '三角', link: '公式库 · 三角' },
        { index: '03', title: '变形与二级结论', note: '换元、消元，或调用已验证的结论', tool: 'formula', cat: 'math', topic: '导数与积分', link: '公式库 · 导数' },
        { index: '04', title: '图像与模型', note: '用图像核对趋势、交点、对称与极值', tool: 'graph', view: 'math', expr: 'sin(x)', link: '图像模型 · 数学' },
        { index: '05', title: '代入与计算', note: '数值求解，检查符号和边界', tool: 'calc', mode: 'science', link: '科学计算器' },
        { index: '06', title: '结论与行动', note: '把结论写成下一步，回到待办或表达', tool: 'todo', link: '待办清单' }
      ]
    },
    {
      key: 'physics',
      label: '物理',
      tag: 'PHYSICS',
      tone: 'physics',
      summary: '物理量 → 规律',
      nodes: [
        { index: '01', title: '物理量与单位', note: '明确量、符号、单位和方向', tool: 'unit', unitCat: 'length', link: '单位换算 · 长度' },
        { index: '02', title: '定律与条件', note: '选定律，先看成立条件和参考系', tool: 'formula', cat: 'physics', topic: '力与运动', link: '公式库 · 力与运动' },
        { index: '03', title: '模型与图像', note: '把过程画成运动学图像，先读斜率、再看面积', tool: 'graph', view: 'physics', physicsType: 'vt', link: '图像模型 · 速度—时间' },
        { index: '04', title: '量纲与边界', note: '检查单位、数量级和极端情况', tool: 'unit', unitCat: 'force', link: '单位换算 · 力' },
        { index: '05', title: '代入与计算', note: '数值求解，保留中间量与过程', tool: 'calc', mode: 'advanced', link: '进阶计算器' },
        { index: '06', title: '结论与行动', note: '把结论写回待办，形成下一次实验', tool: 'todo', link: '待办清单' }
      ]
    },
    {
      key: 'chem',
      label: '化学',
      tag: 'CHEM',
      tone: 'chem',
      summary: '物质 → 反应',
      nodes: [
        { index: '01', title: '物质与反应', note: '先写清反应物、生成物和条件', tool: 'formula', cat: 'chem', topic: '化学计量', link: '公式库 · 化学计量' },
        { index: '02', title: '计量与守恒', note: '用物质的量、浓度和守恒配平', tool: 'formula', cat: 'chem', topic: '溶液', link: '公式库 · 溶液' },
        { index: '03', title: '方程式与平衡', note: '看反应原理、平衡移动和限制条件', tool: 'formula', cat: 'chem', topic: '反应原理', link: '公式库 · 反应原理' },
        { index: '04', title: '现象与微观示意', note: '用气体 / 溶液 / 晶格示意核对微观结构', tool: 'graph', view: 'chemistry', link: '图像模型 · 化学微观' },
        { index: '05', title: '计算与验证', note: '用计算器复核物质的量和结果', tool: 'calc', mode: 'science', link: '科学计算器' },
        { index: '06', title: '结论与行动', note: '把反应结论落成待办或下一次实验', tool: 'todo', link: '待办清单' }
      ]
    },
    {
      key: 'biology',
      label: '生物',
      tag: 'BIO',
      tone: 'bio',
      summary: '情境 → 证据 → 结论',
      nodes: [
        { index: '01', title: '情境与对象', note: '明确实验对象、条件与观测指标', tool: 'text', link: '文本处理 · 读题' },
        { index: '02', title: '变量与对照', note: '找自变量、因变量和无关变量', tool: 'logic', logicSubject: 'biology', link: '逻辑与思维 · 生物' },
        { index: '03', title: '模型与过程', note: '把生理过程画成比例、曲线或关系图', tool: 'graph', view: 'biology', link: '图像模型 · 生物比例' },
        { index: '04', title: '因果与实验', note: '用对照、证据和机理链解释现象', tool: 'logic', logicSubject: 'biology', link: '逻辑与思维 · 生物' },
        { index: '05', title: '数据与计算', note: '算比例、速率或遗传概率，保留单位', tool: 'calc', mode: 'science', link: '科学计算器' },
        { index: '06', title: '结论与行动', note: '写结论、误差和下一步验证', tool: 'todo', link: '待办清单' }
      ]
    },
    {
      key: 'chinese',
      label: '语文',
      tag: 'CHINESE',
      tone: 'chinese',
      summary: '文本 → 证据 → 表达',
      nodes: [
        { index: '01', title: '题型与要求', note: '先看问什么、文体和分值，不先想答案', tool: 'text', link: '文本处理 · 读题' },
        { index: '02', title: '文本与层次', note: '分层、圈点关键句，先读懂再作答', tool: 'text', link: '文本处理 · 分层' },
        { index: '03', title: '证据与手法', note: '每个判断都回到原文找依据', tool: 'text', link: '文本处理 · 对照' },
        { index: '04', title: '结构与逻辑', note: '先搭骨架，再安排详略和过渡', tool: 'logic', logicSubject: 'chinese', link: '逻辑与思维 · 语文' },
        { index: '05', title: '表达与规范', note: '分点、术语、字数；避免空泛', tool: 'text', link: '文本处理 · 字数' },
        { index: '06', title: '检查与复盘', note: '回读题干，查漏点、错字和格式', tool: 'todo', link: '待办清单' }
      ]
    },
    {
      key: 'english',
      label: '英语',
      tag: 'ENGLISH',
      tone: 'english',
      summary: '语篇 → 证据 → 表达',
      nodes: [
        { index: '01', title: '题型与语篇', note: '先看文体、题干和选项限制', tool: 'text', link: '文本处理 · 读题' },
        { index: '02', title: '关键词与定位', note: '圈人名、时间、转折和因果连接', tool: 'text', link: '文本处理 · 定位' },
        { index: '03', title: '语法与成分', note: '先判句子成分，再定词形和时态', tool: 'logic', logicSubject: 'english', link: '逻辑与思维 · 英语' },
        { index: '04', title: '同义与证据', note: '找原文同义替换，不凭印象作答', tool: 'text', link: '文本处理 · 证据' },
        { index: '05', title: '表达与书写', note: '分点、句式、拼写和字数一起过关', tool: 'text', link: '文本处理 · 写作' },
        { index: '06', title: '检查与复盘', note: '时态、单复数、冠词放到最后统一查', tool: 'todo', link: '待办清单' }
      ]
    }
  ];

  var CONSOLE_CHAIN_ORDER = {
    chinese: 0,
    math: 1,
    english: 2,
    physics: 3,
    chem: 4,
    biology: 5
  };

  function consoleNodeAttrs(node) {
    var attrs = ' data-tool="' + resEsc(node.tool) + '"';
    if (node.cat) attrs += ' data-formula-cat="' + resEsc(node.cat) + '"';
    if (node.topic) attrs += ' data-formula-topic="' + resEsc(node.topic) + '"';
    if (node.unitCat) attrs += ' data-unit-cat="' + resEsc(node.unitCat) + '"';
    if (node.expr) attrs += ' data-graph-expr="' + resEsc(node.expr) + '"';
    if (node.view) attrs += ' data-graph-view="' + resEsc(node.view) + '"';
    if (node.physicsType) attrs += ' data-physics-type="' + resEsc(node.physicsType) + '"';
    if (node.mode) attrs += ' data-calc-mode="' + resEsc(node.mode) + '"';
    if (node.logicSubject) attrs += ' data-logic-subject="' + resEsc(node.logicSubject) + '"';
    return attrs;
  }

  function renderConsoleChains() {
    var wrap = $('#consoleChains');
    if (!wrap) return;
    wrap.innerHTML = CONSOLE_CHAINS.slice().sort(function (a, b) {
      return (CONSOLE_CHAIN_ORDER[a.key] || 0) - (CONSOLE_CHAIN_ORDER[b.key] || 0);
    }).map(function (lane, laneIndex) {
      var nodes = lane.nodes.map(function (node, nodeIndex) {
        return '<button class="logic-node" type="button"' + consoleNodeAttrs(node) +
          ' style="--node-index:' + nodeIndex + '">' +
          '<span class="logic-node-index">' + resEsc(node.index) + '</span>' +
          '<span class="logic-node-title">' + resEsc(node.title) + '</span>' +
          '<span class="logic-node-note">' + resEsc(node.note) + '</span>' +
          '<span class="logic-node-link">' + resEsc(node.link) + ' →</span>' +
          '</button>' +
          (nodeIndex < lane.nodes.length - 1 ? '<span class="logic-arrow" aria-hidden="true">→</span>' : '');
      }).join('');
      return '<section class="logic-lane tone-' + resEsc(lane.tone) + '" style="--lane-index:' + laneIndex + '" aria-label="' + resEsc(lane.label) + '推理链">' +
        '<div class="logic-lane-head"><div class="logic-lane-title">' +
        '<span class="logic-lane-tag">' + resEsc(lane.tag) + '</span>' +
        '<h4>' + resEsc(lane.label) + '</h4>' +
        '<span>' + resEsc(lane.summary) + '</span>' +
        '</div><span class="muted small">6 步</span></div>' +
        '<div class="logic-chain">' + nodes + '</div>' +
        '</section>';
    }).join('');
  }

  function renderConsoleToolChips() {
    var wrap = $('#consoleToolChips');
    if (!wrap) return;
    wrap.innerHTML = '';
    $$('.tab').forEach(function (tab) {
      if (tab.dataset.tool === 'console') return;
      if (tab.getAttribute('data-module-hidden') === '1') return;
      var label = $('.tab-label', tab);
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'console-tool-chip';
      button.setAttribute('data-tool', tab.dataset.tool);
      button.textContent = label ? label.textContent : tab.dataset.tool;
      wrap.appendChild(button);
    });
    updateConsoleQuickCount();
  }

  function updateConsoleQuickCount() {
    var label = $('#consoleQuickCount');
    if (!label) return;
    var count = $$('.console-quick-btn').filter(function (button) {
      return button.getAttribute('data-module-hidden') !== '1';
    }).length;
    label.textContent = count + ' 个入口';
  }

  function consoleDispatchChange(el) {
    if (!el) return;
    try {
      if (typeof Event === 'function') {
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        var evt = document.createEvent('Event');
        evt.initEvent('change', true, false);
        el.dispatchEvent(evt);
      }
    } catch (err) { /* 旧浏览器忽略筛选跳转，不影响打开面板 */ }
  }

  function consoleNavigate(target) {
    var tool = target.getAttribute('data-tool') || target.getAttribute('data-console-go');
    if (!tool) return;
    var tab = $('.tab[data-tool="' + tool + '"]');
    if (!tab || tab.getAttribute('data-module-hidden') === '1') return;

    if (tool === 'graph') {
      var graphView = target.getAttribute('data-graph-view');
      if (graphView) graphViewApply(graphView, false);
      if (graphView === 'physics' && target.getAttribute('data-physics-type')) {
        graphPhysicsApplyType(target.getAttribute('data-physics-type'), false);
      }
      if (target.getAttribute('data-graph-expr')) {
        graphViewApply('math', false);
        graphRenderCurveRows([target.getAttribute('data-graph-expr')]);
        graphResetMathView(true);
      }
    }

    target.classList.add('is-routing');
    setTimeout(function () { target.classList.remove('is-routing'); }, 380);
    tab.click();

    if (tool === 'formula') {
      var cat = target.getAttribute('data-formula-cat');
      var topic = target.getAttribute('data-formula-topic');
      if (cat) {
        setTimeout(function () {
          var chip = $('#formulaCats .chip[data-cat="' + cat + '"]');
          if (chip) chip.click();
          if (topic) {
            setTimeout(function () {
              var select = $('#formulaTopicSelect');
              if (!select) return;
              select.value = topic;
              consoleDispatchChange(select);
            }, 0);
          }
        }, 0);
      }
    } else if (tool === 'unit') {
      var unitCat = target.getAttribute('data-unit-cat');
      if (unitCat) {
        setTimeout(function () {
          var select = $('#unitCatSelect');
          if (!select) return;
          select.value = unitCat;
          consoleDispatchChange(select);
        }, 0);
      }
    } else if (tool === 'calc') {
      var mode = target.getAttribute('data-calc-mode');
      if (mode) {
        setTimeout(function () {
          var chip = $('#calcModes .chip[data-calc-mode="' + mode + '"]');
          if (chip) chip.click();
        }, 0);
      }
    } else if (tool === 'logic') {
      var logicSubject = target.getAttribute('data-logic-subject');
      if (logicSubject) {
        setTimeout(function () {
          var chip = $('#logicSubjectTabs .chip[data-logic-subject="' + logicSubject + '"]');
          if (chip) chip.click();
        }, 0);
      }
    }
  }

  function bindConsoleNavigation() {
    var panel = $('#panel-console');
    if (!panel) return;
    panel.addEventListener('click', function (event) {
      var target = event.target.closest ? event.target.closest('[data-tool], [data-console-go]') : null;
      if (!target || !panel.contains(target)) return;
      consoleNavigate(target);
    });
  }

  function renderConsoleRecent() {
    var wrap = $('#consoleRecentPath');
    if (!wrap) return;
    var recent = store.get('ut.recent', []);
    wrap.innerHTML = '';
    if (!recent.length) {
      var empty = document.createElement('p');
      empty.className = 'console-recent-empty';
      empty.textContent = '还没有记录；从上方任一节点开始一条推理链。';
      wrap.appendChild(empty);
      return;
    }
    var visible = 0;
    recent.slice(0, 6).forEach(function (key) {
      var tab = $('.tab[data-tool="' + key + '"]');
      if (!tab || tab.getAttribute('data-module-hidden') === '1') return;
      if (visible) {
        var arrow = document.createElement('span');
        arrow.className = 'console-recent-arrow';
        arrow.textContent = '→';
        wrap.appendChild(arrow);
      }
      visible += 1;
      var label = tab ? $('.tab-label', tab) : null;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'console-recent-chip';
      button.setAttribute('data-tool', key);
      button.textContent = label ? label.textContent : key;
      wrap.appendChild(button);
    });
  }

  function consoleTaskItems(limit) {
    var todos = store.get('ut.todos', []);
    var active = todos.filter(function (item) { return !item.done; });
    var done = todos.filter(function (item) { return item.done; });
    return { todos: todos, active: active, done: done, visible: active.slice(0, limit || 3) };
  }

  function updateConsoleTaskList() {
    var list = $('#consoleTaskList');
    var count = $('#consoleTaskCount');
    var data = consoleTaskItems(3);
    if (count) count.textContent = data.active.length + ' 项';
    if (!list) return;
    list.innerHTML = '';
    if (!data.visible.length) {
      list.innerHTML = '<li class="is-empty">没有未完成待办；可以在上方快速记一条。</li>';
      return;
    }
    data.visible.forEach(function (item) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="dot"></span><span class="text"></span>';
      li.querySelector('.text').textContent = item.text;
      list.appendChild(li);
    });
    if (data.active.length > data.visible.length) {
      var more = document.createElement('li');
      more.className = 'is-empty';
      more.textContent = '还有 ' + (data.active.length - data.visible.length) + ' 项，打开清单查看';
      list.appendChild(more);
    }
  }

  function updateConsoleSchedule() {
    var list = $('#consoleTodaySchedule');
    var count = $('#consoleScheduleCount');
    if (!list) return;
    var items = scheduleTodayItems();
    if (count) count.textContent = items.length + ' 节';
    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<li class="is-empty">今天没有排课；可在待办页的课程表里安排。</li>';
      return;
    }
    items.slice(0, 3).forEach(function (item) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="time"></span><span class="dot"></span><span class="text"></span>';
      li.querySelector('.time').textContent = item.period.time;
      li.querySelector('.text').textContent = item.text;
      list.appendChild(li);
    });
    if (items.length > 3) {
      var more = document.createElement('li');
      more.className = 'is-empty';
      more.textContent = '今天还有 ' + (items.length - 3) + ' 节';
      list.appendChild(more);
    }
  }

  function refreshConsole() {
    var todos = store.get('ut.todos', []);
    var left = todos.filter(function (item) { return !item.done; }).length;
    var pomoDate = store.get('ut.pomoDate', '');
    var pomoCount = pomoDate === new Date().toDateString() ? cxNumber(store.get('ut.pomoCount', 0), 0) : 0;
    var ledger = store.get('ut.ledger', []);
    var month = cxMonthKey();
    var income = 0;
    var expense = 0;
    var records = 0;

    ledger.forEach(function (item) {
      if (String(item.date || '').slice(0, 7) !== month) return;
      records += 1;
      if (item.type === 'income') income += cxNumber(item.amount, 0);
      else expense += cxNumber(item.amount, 0);
    });

    if ($('#cTodo')) $('#cTodo').textContent = String(left);
    if ($('#cPomo')) $('#cPomo').textContent = String(pomoCount);
    if ($('#cBalance')) $('#cBalance').textContent = cxMoney(income - expense);
    if ($('#cRecords')) $('#cRecords').textContent = String(records);
    if ($('#consoleDate')) {
      $('#consoleDate').textContent = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' });
    }
    var focusEl = $('#consoleFocus');
    var todayItems = scheduleTodayItems();
    var nextTask = todos.filter(function (item) { return !item.done; })[0];
    if (focusEl) {
      if (nextTask) focusEl.textContent = '下一件：' + nextTask.text + '；完成后回到这里换下一项。';
      else if (todayItems.length) focusEl.textContent = '今天有 ' + todayItems.length + ' 节课，最早 ' + todayItems[0].period.time + '：' + todayItems[0].text + '。';
      else if (pomoCount) focusEl.textContent = '今天已完成 ' + pomoCount + ' 个番茄；可以继续一段专注，或把明天要做的先记下来。';
      else focusEl.textContent = '还没有待办或课程；先在下方写一条，或从课表开始安排今天。';
    }
    updateConsoleTaskList();
    updateConsoleSchedule();
    renderConsoleRecent();
  }

  if ($('#consoleQuickForm')) {
    $('#consoleQuickForm').addEventListener('submit', function (event) {
      event.preventDefault();
      var input = $('#consoleQuickInput');
      var value = input ? input.value.trim() : '';
      if (!value) return;
      todos.unshift({ id: Date.now() + '' + Math.floor(Math.random() * 1000), text: value, done: false });
      saveTodos();
      if (input) input.value = '';
      renderTodos();
      refreshConsole();
      toast('已加入今日待办');
    });
  }

  function libEsc(text) {
    return String(text === undefined || text === null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function resEsc(text) { return libEsc(text); }

  function libSize(bytes) {
    var n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }

  function libKind(name) {
    var parts = String(name || '').split('.');
    if (parts.length < 2) return 'FILE';
    return parts.pop().toUpperCase().slice(0, 4);
  }

  function libDate(ts) {
    var d = new Date(Number(ts) || Date.now());
    return d.toLocaleDateString('zh-CN');
  }

  function libDb() {
    if (libraryDbPromise) return libraryDbPromise;
    if (!window.indexedDB) return Promise.reject(new Error('当前浏览器不支持本地资料库'));
    libraryDbPromise = new Promise(function (resolve, reject) {
      var req;
      try {
        req = window.indexedDB.open(LIB_DB_NAME, 1);
      } catch (error) {
        reject(error);
        return;
      }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(LIB_STORE)) {
          db.createObjectStore(LIB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('无法打开本地资料库')); };
    });
    return libraryDbPromise;
  }

  function libAll() {
    return libDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(LIB_STORE, 'readonly');
        var req = tx.objectStore(LIB_STORE).getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function libPut(record) {
    return libDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(LIB_STORE, 'readwrite');
        tx.objectStore(LIB_STORE).put(record);
        tx.oncomplete = function () { resolve(record); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function libGet(id) {
    return libDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(LIB_STORE, 'readonly');
        var req = tx.objectStore(LIB_STORE).get(id);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function libDelete(id) {
    return libDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(LIB_STORE, 'readwrite');
        tx.objectStore(LIB_STORE).delete(id);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function libClearAll() {
    return libDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(LIB_STORE, 'readwrite');
        tx.objectStore(LIB_STORE).clear();
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  }

  function renderLibrary() {
    var list = $('#libList');
    if (!list) return;
    var count = $('#libCount');
    if (count) count.textContent = libraryItems.length + ' 个文件';
    if (!libraryItems.length) {
      list.innerHTML = '<li class="lib-empty">' + (libraryError
        ? '本地资料库不可用：' + libEsc(libraryError) + '。请换用 Chrome / Edge，或允许本站存储。'
        : '还没有上传资料。文件只保存在当前设备；换手机或换浏览器时需要重新上传。') + '</li>';
      return;
    }
    list.innerHTML = libraryItems.map(function (item) {
      return '<li>' +
        '<span class="res-tag">' + libEsc(libKind(item.name)) + '</span>' +
        '<div class="res-main"><div class="res-title">' + libEsc(item.name) + '</div>' +
        '<div class="res-path">' + libEsc(libSize(item.size)) + ' · ' + libEsc(libDate(item.addedAt)) + '</div></div>' +
        '<button type="button" data-lib-open="' + libEsc(item.id) + '">打开</button>' +
        '<button type="button" data-lib-del="' + libEsc(item.id) + '">移除</button>' +
      '</li>';
    }).join('');
  }

  function loadLibrary() {
    return libAll().then(function (items) {
      libraryItems = items.slice().sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
      libraryError = '';
      renderLibrary();
    }).catch(function (error) {
      libraryError = (error && error.message) || '浏览器拒绝了存储';
      libraryItems = [];
      renderLibrary();
    });
  }

  function addLibraryFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var accepted = [];
    files.forEach(function (file) {
      if (file.size > LIB_MAX_BYTES) {
        toast('「' + file.name + '」超过 80 MB，未加入');
        return;
      }
      accepted.push(file);
    });
    if (!accepted.length) return;
    var stamp = Date.now();
    var records = accepted.map(function (file, index) {
      return {
        id: 'lib_' + stamp + '_' + index,
        name: file.name || '未命名文件',
        size: file.size || 0,
        type: file.type || '',
        addedAt: stamp,
        blob: file
      };
    });
    Promise.all(records.map(libPut)).then(function () {
      return loadLibrary();
    }).then(function () {
      toast('已加入 ' + records.length + ' 个文件到当前设备');
    }).catch(function (error) {
      libraryError = (error && error.message) || '浏览器拒绝了存储';
      renderLibrary();
      toast('未能写入本地资料库：' + libraryError);
    });
  }

  function openLibraryItem(id) {
    var item = libraryItems.filter(function (entry) { return entry.id === id; })[0];
    if (!item) return;
    libGet(id).then(function (record) {
      if (!record || !record.blob) {
        toast('文件已不在本地，请重新上传');
        return;
      }
      var url = URL.createObjectURL(record.blob);
      var opened = null;
      try { opened = window.open(url, '_blank'); } catch (error) { opened = null; }
      if (!opened) {
        var link = document.createElement('a');
        link.href = url;
        link.download = record.name || item.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    }).catch(function () {
      toast('打不开这个文件；可重新上传再用');
    });
  }

  function removeLibraryItem(id) {
    var item = libraryItems.filter(function (entry) { return entry.id === id; })[0];
    if (!item) return;
    if (!window.confirm('从当前设备移除「' + item.name + '」？')) return;
    libDelete(id).then(loadLibrary).then(function () {
      toast('已移除');
    }).catch(function () {
      toast('移除失败，请重试');
    });
  }

  function exportLibrary() {
    var payload = {
      site: '巧传成范',
      exportedAt: new Date().toISOString(),
      note: '这里只导出文件清单；文件本体仍保存在当前浏览器。',
      files: libraryItems.map(function (item) {
        return { name: item.name, size: item.size, type: item.type, addedAt: item.addedAt };
      })
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = '巧传成范-我的资料清单-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    toast('清单已导出');
  }

  function initLibrary() {
    var drop = $('#libDrop');
    var input = $('#libFile');
    if (!drop || !input) return;
    drop.addEventListener('click', function (event) {
      if (event.target === input) return;
      input.click();
    });
    drop.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        input.click();
      }
    });
    input.addEventListener('change', function () {
      addLibraryFiles(input.files);
      input.value = '';
    });
    drop.addEventListener('dragover', function (event) {
      event.preventDefault();
      drop.classList.add('is-drag');
    });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-drag'); });
    drop.addEventListener('drop', function (event) {
      event.preventDefault();
      drop.classList.remove('is-drag');
      addLibraryFiles(event.dataTransfer && event.dataTransfer.files);
    });
    var list = $('#libList');
    if (list) {
      list.addEventListener('click', function (event) {
        var open = event.target.closest ? event.target.closest('[data-lib-open]') : null;
        var del = event.target.closest ? event.target.closest('[data-lib-del]') : null;
        if (open) openLibraryItem(open.getAttribute('data-lib-open'));
        if (del) removeLibraryItem(del.getAttribute('data-lib-del'));
      });
    }
    var exportBtn = $('#libExport');
    if (exportBtn) exportBtn.addEventListener('click', exportLibrary);
    var clearBtn = $('#libClear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      if (!libraryItems.length) { toast('还没有资料可清空'); return; }
      if (!window.confirm('清空当前设备上的全部资料？清单与文件都会被删除。')) return;
      libClearAll().then(loadLibrary).then(function () { toast('已清空'); }).catch(function () { toast('清空失败，请重试'); });
    });
  }


  function copyText(text, message, sourceEl) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(message); }, function () { legacyCopy(text, message, sourceEl); });
      return;
    }
    legacyCopy(text, message, sourceEl);
  }

  function legacyCopy(text, message, sourceEl) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var done = false;
    try { done = document.execCommand('copy'); } catch (err) { done = false; }
    document.body.removeChild(area);
    if (done) { toast(message); return; }
    if (sourceEl && sourceEl.select) {
      try { sourceEl.focus(); sourceEl.select(); } catch (err) { /* 只读或隐藏元素忽略 */ }
      toast('复制受限：已选中正文，请按 Ctrl+C');
      return;
    }
    toast('复制失败，请手动选中');
  }

  $$('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.dataset.tool;
      var recent = store.get('ut.recent', []).filter(function (item) { return item !== key; });
      recent.unshift(key);
      store.set('ut.recent', recent.slice(0, 6));
      if (key === 'console') refreshConsole();
    });
  });

  /* ============================================================
     格式转换
     ============================================================ */
  var CONV_HINTS = {
    b64enc: '把文本按 UTF-8 编码为 Base64。',
    b64dec: '把 Base64 解回 UTF-8 文本。',
    urlenc: '按 encodeURIComponent 规则做 URL 编码。',
    urldec: '还原 URL 编码。',
    ts2date: '输入秒级或毫秒级时间戳，输出本地时间与 ISO。',
    date2ts: '输入可被 Date 解析的日期，输出毫秒与秒时间戳。',
    color: '输入 #RRGGBB / #RGB / rgb(...) / hsl(...)，输出其余格式。',
    case: '输入任意命名，一次给出 camel / pascal / snake / kebab / constant。',
    md2html: '把常见 Markdown 语法转成 HTML 片段（输出为源码，不渲染）。',
    json2ts: '输入 JSON 样本，生成 TypeScript interface。'
  };

  function cvEscapeHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function cvJsonToCsv(text) {
    var data = JSON.parse(text);
    var rows = Array.isArray(data) ? data : [data];
    if (!rows.length) return '';
    var keys = [];
    rows.forEach(function (row) {
      if (row && typeof row === 'object') {
        Object.keys(row).forEach(function (key) { if (keys.indexOf(key) === -1) keys.push(key); });
      }
    });
    function cell(value) {
      if (value === null || value === undefined) return '';
      var text2 = typeof value === 'object' ? JSON.stringify(value) : String(value);
      return /[",\n]/.test(text2) ? '"' + text2.replace(/"/g, '""') + '"' : text2;
    }
    return [keys.join(',')].concat(rows.map(function (row) {
      return keys.map(function (key) { return cell(row ? row[key] : ''); }).join(',');
    })).join('\n');
  }

  function cvCsvToJson(text) {
    var rows = [];
    var row = [];
    var cell = '';
    var quoted = false;
    var i;
    for (i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (quoted) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cell += '"'; i++; } else { quoted = false; }
        } else { cell += ch; }
      } else if (ch === '"') {
        quoted = true;
      } else if (ch === ',') {
        row.push(cell); cell = '';
      } else if (ch === '\n') {
        row.push(cell); rows.push(row); row = []; cell = '';
      } else if (ch !== '\r') {
        cell += ch;
      }
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return '[]';
    var head = rows.shift();
    var objects = rows.filter(function (item) { return item.length > 1 || item[0] !== ''; }).map(function (item) {
      var obj = {};
      head.forEach(function (key, index) { obj[key || ('列' + (index + 1))] = item[index] === undefined ? '' : item[index]; });
      return obj;
    });
    return JSON.stringify(objects, null, 2);
  }

  function cvB64Encode(text) {
    return btoa(encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, function (match, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    }));
  }

  function cvB64Decode(text) {
    var binary = atob(String(text).replace(/\s+/g, ''));
    return decodeURIComponent(binary.split('').map(function (ch) {
      return '%' + ('00' + ch.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
  }

  function cvTsToDate(text) {
    var raw = String(text).trim();
    var num = Number(raw);
    if (!isFinite(num)) throw new Error('不是有效的时间戳');
    var ms = raw.length >= 13 ? num : num * 1000;
    var date = new Date(ms);
    if (isNaN(date.getTime())) throw new Error('时间戳超出范围');
    return [
      '本地时间 : ' + date.toLocaleString('zh-CN'),
      'ISO 8601 : ' + date.toISOString(),
      '毫秒     : ' + ms,
      '秒       : ' + Math.floor(ms / 1000)
    ].join('\n');
  }

  function cvDateToTs(text) {
    var date = new Date(String(text).trim());
    if (isNaN(date.getTime())) throw new Error('无法解析该日期');
    return '毫秒 : ' + date.getTime() + '\n秒   : ' + Math.floor(date.getTime() / 1000) + '\nISO  : ' + date.toISOString();
  }

  function cvRgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (n) {
      return ('0' + Math.max(0, Math.min(255, Math.round(n))).toString(16)).slice(-2);
    }).join('').toUpperCase();
  }

  function cvRgbToHsl(r, g, b, a) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    var d = max - min;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return 'hsl(' + Math.round(h) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)' + (a !== undefined ? ' / ' + a : '');
  }

  function cvColor(text) {
    var raw = String(text).trim().toLowerCase();
    var hexMatch = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(raw);
    if (hexMatch) {
      var v = hexMatch[1];
      if (v.length === 3) v = v.charAt(0) + v.charAt(0) + v.charAt(1) + v.charAt(1) + v.charAt(2) + v.charAt(2);
      var r = parseInt(v.slice(0, 2), 16);
      var g = parseInt(v.slice(2, 4), 16);
      var b = parseInt(v.slice(4, 6), 16);
      return 'HEX : #' + v.toUpperCase() + '\nRGB : rgb(' + r + ', ' + g + ', ' + b + ')\nHSL : ' + cvRgbToHsl(r, g, b);
    }
    var rgbMatch = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/.exec(raw);
    if (rgbMatch) {
      return 'HEX : ' + cvRgbToHex(+rgbMatch[1], +rgbMatch[2], +rgbMatch[3]) + '\nHSL : ' + cvRgbToHsl(+rgbMatch[1], +rgbMatch[2], +rgbMatch[3], rgbMatch[4]);
    }
    throw new Error('支持 #RRGGBB、#RGB、rgb()、hsl() 几种写法');
  }

  function cvCase(text) {
    var words = String(text)
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .split(/[^A-Za-z0-9]+/)
      .filter(function (item) { return item.length; })
      .map(function (item) { return item.toLowerCase(); });
    if (!words.length) throw new Error('没有可用字母');
    function upperFirst(word) { return word.charAt(0).toUpperCase() + word.slice(1); }
    return [
      'camelCase  : ' + words[0] + words.slice(1).map(upperFirst).join(''),
      'PascalCase : ' + words.map(upperFirst).join(''),
      'snake_case : ' + words.join('_'),
      'kebab-case : ' + words.join('-'),
      'CONSTANT   : ' + words.join('_').toUpperCase(),
      'Title Case : ' + words.map(upperFirst).join(' ')
    ].join('\n');
  }

  function cvMdToHtml(text) {
    var inCode = false;
    var lines = String(text).replace(/\r\n/g, '\n').split('\n');
    var html = [];
    var listOpen = false;

    function inline(str) {
      var out = cvEscapeHtml(str);
      out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
      out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" />');
      out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return out;
    }

    lines.forEach(function (line) {
      if (/^```/.test(line)) {
        if (inCode) { html.push('</code></pre>'); inCode = false; }
        else { html.push('<pre><code>'); inCode = true; }
        return;
      }
      if (inCode) { html.push(cvEscapeHtml(line) + '\n'); return; }

      var heading = /^(#{1,4})\s+(.*)$/.exec(line);
      var bullet = /^\s*[-*+]\s+(.*)$/.exec(line);
      if (heading) {
        if (listOpen) { html.push('</ul>'); listOpen = false; }
        html.push('<h' + heading[1].length + '>' + inline(heading[2]) + '</h' + heading[1].length + '>');
      } else if (bullet) {
        if (!listOpen) { html.push('<ul>'); listOpen = true; }
        html.push('  <li>' + inline(bullet[1]) + '</li>');
      } else if (!line.trim()) {
        if (listOpen) { html.push('</ul>'); listOpen = false; }
      } else {
        if (listOpen) { html.push('</ul>'); listOpen = false; }
        html.push('<p>' + inline(line) + '</p>');
      }
    });
    if (listOpen) html.push('</ul>');
    if (inCode) html.push('</code></pre>');
    return html.join('\n');
  }

  function cvJsonToTs(text) {
    var data = JSON.parse(text);
    var out = [];
    var names = {};
    function pascal(name) {
      var clean = String(name || 'Root').replace(/[^A-Za-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
      var result = clean.map(function (word) { return word.charAt(0).toUpperCase() + word.slice(1); }).join('');
      return result || 'Root';
    }
    function safe(key) {
      return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : "'" + key + "'";
    }
    function typeOf(value, hint) {
      if (value === null || value === undefined) return 'null';
      if (Array.isArray(value)) {
        if (!value.length) return 'any[]';
        var inner = typeOf(value[0], hint);
        return /^(string|number|boolean|null|any)/.test(inner) ? inner + '[]' : inner + '[]';
      }
      if (typeof value === 'object') return emit(value, hint);
      if (typeof value === 'string') return 'string';
      if (typeof value === 'number') return 'number';
      if (typeof value === 'boolean') return 'boolean';
      return 'any';
    }
    function emit(obj, hint) {
      var iface = pascal(hint);
      if (names[iface]) return iface;
      names[iface] = true;
      var body = Object.keys(obj).map(function (key) {
        return '  ' + safe(key) + ': ' + typeOf(obj[key], key);
      });
      out.push('export interface ' + iface + ' {\n' + body.join('\n') + '\n}');
      return iface;
    }
    if (Array.isArray(data)) {
      out.push('export type Root = ' + typeOf(data, 'Item') + ';');
    } else if (data && typeof data === 'object') {
      emit(data, 'Root');
    } else {
      throw new Error('JSON 顶层需为对象或数组');
    }
    return out.reverse().join('\n\n');
  }

  function runConvert() {
    var type = $('#convType').value;
    var input = $('#convInput').value;
    var out = $('#convOutput');
    var err = $('#convError');
    var badge = $('#convBadge');
    err.hidden = true;
    out.value = '';
    badge.className = 'pill';

    if (!input.trim()) {
      err.textContent = '请先输入内容';
      err.hidden = false;
      return;
    }

    try {
      var result;
      if (type === 'b64enc') result = cvB64Encode(input);
      else if (type === 'b64dec') result = cvB64Decode(input);
      else if (type === 'urlenc') result = encodeURIComponent(input);
      else if (type === 'urldec') result = decodeURIComponent(input);
      else if (type === 'ts2date') result = cvTsToDate(input);
      else if (type === 'date2ts') result = cvDateToTs(input);
      else if (type === 'color') result = cvColor(input);
      else if (type === 'case') result = cvCase(input);
      else if (type === 'md2html') result = cvMdToHtml(input);
      else if (type === 'json2ts') result = cvJsonToTs(input);
      else throw new Error('未知类型');

      out.value = result;
      badge.textContent = '完成';
      toast('转换完成');
    } catch (e) {
      err.textContent = '转换失败：' + (e.message || e);
      err.hidden = false;
      badge.textContent = '失败';
      badge.className = 'pill warn';
    }
  }

  if ($('#convRun')) {
    $('#convType').addEventListener('change', function () {
      $('#convHint').textContent = CONV_HINTS[$('#convType').value] || '';
      $('#convBadge').textContent = '就绪';
      $('#convBadge').className = 'pill';
    });
    $('#convRun').addEventListener('click', runConvert);
    $('#convSwap').addEventListener('click', function () {
      var value = $('#convOutput').value;
      if (!value) { toast('还没有结果'); return; }
      $('#convInput').value = value;
      $('#convOutput').value = '';
      toast('已放回输入框');
    });
    $('#convCopy').addEventListener('click', function () {
      if (!$('#convOutput').value) { toast('还没有结果'); return; }
      copyText($('#convOutput').value, '结果已复制');
    });
    $('#convClear').addEventListener('click', function () {
      $('#convInput').value = '';
      $('#convOutput').value = '';
      $('#convError').hidden = true;
    });
    $('#convHint').textContent = CONV_HINTS[$('#convType').value] || '';
  }

  /* ============================================================
     逻辑与思维：真值表
     ============================================================ */
  var LG_OPS = [
    ['<->', 'iff'], ['<=>', 'iff'], ['->', 'imp'], ['=>', 'imp'],
    ['&&', 'and'], ['||', 'or'], ['&', 'and'], ['|', 'or'],
    ['~', 'not'], ['!', 'not'], ['¬', 'not'], ['∧', 'and'], ['∨', 'or'], ['→', 'imp'], ['↔', 'iff']
  ];

  function lgTokenize(src) {
    var tokens = [];
    var i = 0;
    while (i < src.length) {
      var ch = src.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '(') { tokens.push({ t: 'lp' }); i++; continue; }
      if (ch === ')') { tokens.push({ t: 'rp' }); i++; continue; }
      var matched = '';
      for (var k = 0; k < LG_OPS.length; k++) {
        var op = LG_OPS[k][0];
        if (src.substr(i, op.length) === op) { matched = op; break; }
      }
      if (matched) {
        tokens.push({ t: LG_OPS.filter(function (item) { return item[0] === matched; })[0][1] });
        i += matched.length;
        continue;
      }
      if (/[A-Za-z]/.test(ch)) {
        tokens.push({ t: 'var', name: ch.toUpperCase() });
        i++;
        continue;
      }
      throw new Error('无法识别的字符「' + ch + '」');
    }
    return tokens;
  }

  function lgParse(tokens) {
    var pos = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }

    function parseIff() {
      var node = parseImp();
      while (peek() && peek().t === 'iff') { next(); node = { t: 'bin', op: 'iff', a: node, b: parseImp() }; }
      return node;
    }
    function parseImp() {
      var node = parseOr();
      if (peek() && peek().t === 'imp') { next(); return { t: 'bin', op: 'imp', a: node, b: parseImp() }; }
      return node;
    }
    function parseOr() {
      var node = parseAnd();
      while (peek() && peek().t === 'or') { next(); node = { t: 'bin', op: 'or', a: node, b: parseAnd() }; }
      return node;
    }
    function parseAnd() {
      var node = parseNot();
      while (peek() && peek().t === 'and') { next(); node = { t: 'bin', op: 'and', a: node, b: parseNot() }; }
      return node;
    }
    function parseNot() {
      if (peek() && peek().t === 'not') { next(); return { t: 'not', a: parseNot() }; }
      return parseAtom();
    }
    function parseAtom() {
      var token = next();
      if (!token) throw new Error('公式不完整');
      if (token.t === 'var') return { t: 'var', name: token.name };
      if (token.t === 'lp') {
        var node = parseIff();
        if (!peek() || peek().t !== 'rp') throw new Error('括号未闭合');
        next();
        return node;
      }
      throw new Error('这里需要一个变量或左括号');
    }

    var root = parseIff();
    if (pos < tokens.length) throw new Error('公式结尾有多余字符');
    return root;
  }

  function lgVars(node, bag) {
    if (node.t === 'var') { if (bag.indexOf(node.name) === -1) bag.push(node.name); }
    else if (node.t === 'not') lgVars(node.a, bag);
    else { lgVars(node.a, bag); lgVars(node.b, bag); }
    return bag;
  }

  function lgEval(node, env) {
    if (node.t === 'var') return Boolean(env[node.name]);
    if (node.t === 'not') return !lgEval(node.a, env);
    var left = lgEval(node.a, env);
    if (node.op === 'and') return left && lgEval(node.b, env);
    if (node.op === 'or') return left || lgEval(node.b, env);
    if (node.op === 'imp') return !left || lgEval(node.b, env);
    return left === lgEval(node.b, env);
  }

  function lgRenderTable(formula) {
    var err = $('#logicError');
    var table = $('#logicTable');
    var verdict = $('#logicVerdict');
    var badge = $('#logicBadge');
    err.hidden = true;
    table.innerHTML = '';
    verdict.innerHTML = '';

    if (!formula.trim()) {
      err.textContent = '请先输入命题公式';
      err.hidden = false;
      return;
    }

    try {
      var ast = lgParse(lgTokenize(formula));
      var vars = lgVars(ast, []);
      if (vars.length > 6) throw new Error('变量最多 6 个，否则真值表过大');
      vars.sort();

      var rows = Math.pow(2, vars.length);
      var headCells = vars.concat(['结果']);
      var html = '<thead><tr>' + headCells.map(function (name) { return '<th>' + name + '</th>'; }).join('') + '</tr></thead><tbody>';
      var trues = 0;

      for (var r = 0; r < rows; r++) {
        var env = {};
        vars.forEach(function (name, index) {
          env[name] = Boolean(r & (1 << (vars.length - index - 1)));
        });
        var value = lgEval(ast, env);
        if (value) trues++;
        html += '<tr>' + vars.map(function (name) {
          return '<td class="' + (env[name] ? 'on' : 'off') + '">' + (env[name] ? 1 : 0) + '</td>';
        }).join('') + '<td class="result ' + (value ? 'on' : 'off') + '">' + (value ? 1 : 0) + '</td></tr>';
      }
      html += '</tbody>';
      table.innerHTML = html;

      var type = trues === rows ? '重言式（永真）' : (trues === 0 ? '矛盾式（永假）' : '可满足式');
      verdict.innerHTML = '判定：<strong>' + type + '</strong> · 变量 ' + vars.length + ' 个 · 共 ' + rows + ' 行 · 真值行 ' + trues;
      badge.textContent = type.replace('（永真）', '').replace('（永假）', '');
      badge.className = 'pill' + (trues === 0 ? ' warn' : '');
    } catch (e) {
      err.textContent = '解析失败：' + (e.message || e);
      err.hidden = false;
      badge.textContent = '语法错误';
      badge.className = 'pill warn';
    }
  }

  var LG_FALLACIES = [
    { name: '稻草人', form: '把对方观点改写得更弱，再攻击这个改写版。', fix: '复述原论点，确认无误再反驳。' },
    { name: '人身攻击', form: '不谈理由，只攻击提出者的身份或动机。', fix: '把人和主张分开评估。' },
    { name: '滑坡', form: '断言第一步必然导致极端后果，却不给链条证据。', fix: '逐环追问概率与机制。' },
    { name: '循环论证', form: '结论被当作前提使用，理由只是换了说法的结论。', fix: '找独立于结论的外部依据。' },
    { name: '诉诸权威', form: '以权威身份代替论证，且权威未必在本领域。', fix: '看权威的依据，而非头衔。' },
    { name: '虚假两难', form: '只给两个选项，忽略中间方案与第三种可能。', fix: '补全选项谱系再选择。' },
    { name: '以偏概全', form: '用少量样本或个例推出整体结论。', fix: '检查样本量、随机性与代表性。' },
    { name: '因果倒置', form: '把相关当因果，或把结果当原因。', fix: '追问时间顺序与第三变量。' },
    { name: '诉诸无知', form: '未被证明为假，就当作真；反之亦然。', fix: '区分「无证据」与「证据不存在」。' },
    { name: '转移话题', form: '回避原论点，改谈另一个更容易的话题。', fix: '把讨论拉回原始命题。' },
    { name: '合成与分割', form: '由部分属性推整体，或由整体推每个部分。', fix: '检查属性是否可加总。' },
    { name: '错误类比', form: '仅凭表面相似就推出相同结论。', fix: '列出关键差异，看类比是否成立。' }
  ];

  function lgTruth(formula) {
    var ast = lgParse(lgTokenize(formula));
    var vars = lgVars(ast, []).sort();
    if (vars.length > 6) throw new Error('变量最多 6 个');
    var rows = Math.pow(2, vars.length);
    var trues = 0;
    for (var r = 0; r < rows; r++) {
      var env = {};
      vars.forEach(function (name, index) { env[name] = Boolean(r & (1 << (vars.length - index - 1))); });
      if (lgEval(ast, env)) trues++;
    }
    return { vars: vars, rows: rows, trues: trues, tautology: trues === rows, contradiction: trues === 0 };
  }

  function lgCondition() {
    var out = $('#logicCondOut');
    var p = $('#logicP').value.trim();
    var q = $('#logicQ').value.trim();
    try {
      var pq = lgTruth('(' + p + ') -> (' + q + ')');
      var qp = lgTruth('(' + q + ') -> (' + p + ')');
      var label, detail;
      if (pq.tautology && qp.tautology) {
        label = 'p 是 q 的充分必要条件（充要条件）';
        detail = 'p⇒q 与 q⇒p 都是永真式，p、q 等价。';
      } else if (pq.tautology) {
        label = 'p 是 q 的充分不必要条件';
        detail = 'p⇒q 永真，但 q⇒p 不永真。';
      } else if (qp.tautology) {
        label = 'p 是 q 的必要不充分条件';
        detail = 'q⇒p 永真，但 p⇒q 不永真。';
      } else {
        label = 'p 是 q 的既不充分也不必要条件';
        detail = 'p⇒q 与 q⇒p 都不是永真式。';
      }
      out.innerHTML = '<strong>' + label + '</strong><br />' + detail +
        '<br /><span class="muted small">p⇒q：' + (pq.tautology ? '永真' : '非永真') + '；q⇒p：' + (qp.tautology ? '永真' : '非永真') + '</span>';
    } catch (e) {
      out.textContent = '解析失败：' + (e.message || e);
    }
  }

  function logicPropositions() {
    var out = $('#logicPropOut');
    var raw = $('#logicProp').value.trim();
    var m = raw.match(/^(?:若|如果)\s*(.*?)\s*(?:，|,)?\s*(?:则|那么)\s*(.*)$/);
    if (!m) {
      out.textContent = '请按「若 p，则 q」的格式输入。';
      return;
    }
    var p = m[1].trim();
    var q = m[2].trim();
    var items = [
      ['原命题', '若 ' + p + '，则 ' + q],
      ['逆命题', '若 ' + q + '，则 ' + p],
      ['否命题', '若 ¬(' + p + ')，则 ¬(' + q + ')'],
      ['逆否命题', '若 ¬(' + q + ')，则 ¬(' + p + ')']
    ];
    out.innerHTML = '<ul class="logic-list">' + items.map(function (it) {
      return '<li><b>' + it[0] + '</b><span>' + resEsc(it[1]) + '</span></li>';
    }).join('') + '</ul><p class="muted small">原命题与逆否命题同真同假；逆命题与否命题同真同假。</p>';
  }

  function logicQuantifier() {
    var out = $('#logicQuantOut');
    var raw = $('#logicQuant').value.trim();
    var m = raw.match(/([∀∃])\s*([^,，]+)[,，]\s*(.+)$/);
    if (!m) {
      out.textContent = '未找到量词，否定为：¬(' + raw + ')';
      return;
    }
    var quant = m[1] === '∀' ? '∃' : '∀';
    var domain = m[2].trim();
    var body = m[3].trim();
    var negBody = body.replace(/≥|≤|>|<|=|≠/g, function (ch) {
      return ({ '≥': '<', '≤': '>', '>': '≤', '<': '≥', '=': '≠', '≠': '=' })[ch];
    });
    if (negBody === body) negBody = '¬(' + body + ')';
    out.innerHTML = '<strong>否定：' + resEsc(quant + domain + '，' + negBody) + '</strong><br />' +
      '<span class="muted small">规则：¬∀x P(x) ⇔ ∃x ¬P(x)；¬∃x P(x) ⇔ ∀x ¬P(x)。</span>';
  }

  function logicSets() {
    var out = $('#logicSetOut');
    function parseSet(text) {
      return text.split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean);
    }
    var A = parseSet($('#logicSetA').value);
    var B = parseSet($('#logicSetB').value);
    function uniq(arr) { var r = []; arr.forEach(function (x) { if (r.indexOf(x) === -1) r.push(x); }); return r; }
    function show(arr) {
      var list = uniq(arr);
      var allNum = list.every(function (x) { return x !== '' && !isNaN(Number(x)); });
      if (allNum) list.sort(function (a, b) { return Number(a) - Number(b); });
      return list.length ? list.join(', ') : '∅';
    }
    var both = A.filter(function (x) { return B.indexOf(x) !== -1; });
    var all = uniq(A.concat(B));
    var diff = A.filter(function (x) { return B.indexOf(x) === -1; });
    var subset = A.every(function (x) { return B.indexOf(x) !== -1; });
    out.innerHTML = '<ul class="logic-list">' +
      '<li><b>A ∩ B</b><span>' + resEsc(show(both)) + '</span></li>' +
      '<li><b>A ∪ B</b><span>' + resEsc(show(all)) + '</span></li>' +
      '<li><b>A − B</b><span>' + resEsc(show(diff)) + '</span></li>' +
      '<li><b>A ⊆ B</b><span>' + (subset ? '成立' : '不成立') + '</span></li>' +
      '<li><b>子集个数</b><span>' + Math.pow(2, uniq(A).length) + ' 个（含空集与自身）</span></li>' +
      '</ul>';
  }

  function renderFallacies() {
    var list = $('#fallacyList');
    if (!list) return;
    list.innerHTML = '';
    LG_FALLACIES.forEach(function (item) {
      var li = document.createElement('li');
      li.innerHTML = '<b>' + item.name + '</b><span>形式：' + item.form + '<br />破法：' + item.fix + '</span>';
      list.appendChild(li);
    });
  }

  function logicMethodCard(method) {
    var steps = (method.how || []).map(function (step) { return '<li>' + resEsc(step) + '</li>'; }).join('');
    return '<details class="fold-native logic-method-card">' +
      '<summary><span class="logic-method-level">L3</span><span class="goal-summary-main">' + resEsc(method.name) + '</span><span class="goal-summary-note">' + resEsc(method.tag || '方法') + '</span></summary>' +
      '<div class="logic-method-body">' +
      '<p><span class="logic-method-label">是什么</span>' + resEsc(method.what) + '</p>' +
      '<div class="logic-method-how"><span class="logic-method-label">怎么做</span><ol>' + steps + '</ol></div>' +
      '<div class="logic-method-foot">' +
      '<div><span class="logic-method-label">题里怎么用</span>' + resEsc(method.exam) + '</div>' +
      '<div class="logic-method-fail"><span class="logic-method-label">失效条件</span>' + resEsc(method.fail) + '</div>' +
      '</div></div></details>';
  }

  function logicMethodFamilyHtml(family) {
    var methods = family.methods || [];
    return '<section class="logic-method-family">' +
      '<div class="logic-family-head"><span class="logic-family-level">L2</span><div><h4>' + resEsc(family.name) + '</h4><p>' + resEsc(family.note || '') + '</p></div><em>' + methods.length + ' 张</em></div>' +
      '<div class="logic-method-list">' + methods.map(logicMethodCard).join('') + '</div>' +
      '</section>';
  }

  function renderLogicLibraries() {
    var data = window.MOJU_LOGIC_METHODS;
    if (!data) return;
    Array.prototype.forEach.call(document.querySelectorAll('[data-logic-methods]'), function (host) {
      var id = host.getAttribute('data-logic-methods');
      var subject = (data.subjects || []).filter(function (item) { return item.id === id; })[0];
      if (!subject) return;
      host.innerHTML = (subject.families || []).map(logicMethodFamilyHtml).join('');
    });
    var thinking = document.querySelector('[data-logic-thinking]');
    if (thinking && data.thinking) {
      thinking.innerHTML = (data.thinking.families || []).map(logicMethodFamilyHtml).join('');
    }
  }

  var LOGIC_VIEW_LABELS = {
    basics: '逻辑基础',
    function: '函数分析',
    proposition: '命题逻辑',
    subjects: '学科思维',
    solve: '解题逻辑',
    write: '写作逻辑',
    think: '思维方法'
  };

  function setLogicView(view) {
    var label = LOGIC_VIEW_LABELS[view] || '逻辑基础';
    Array.prototype.forEach.call(document.querySelectorAll('#logicViewTabs .chip'), function (btn) {
      var active = btn.getAttribute('data-logic-view') === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#panel-logic .logic-pane'), function (pane) {
      pane.hidden = pane.id !== 'logicPane' + view.charAt(0).toUpperCase() + view.slice(1);
    });
    if ($('#logicViewBadge')) $('#logicViewBadge').textContent = label;
  }

  function setLogicSubject(subject) {
    Array.prototype.forEach.call(document.querySelectorAll('#logicSubjectTabs .chip'), function (btn) {
      var active = btn.getAttribute('data-logic-subject') === subject;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#logicPaneSubjects .logic-subject-pane'), function (pane) {
      pane.hidden = pane.id !== 'logicSubject' + subject.charAt(0).toUpperCase() + subject.slice(1);
    });
  }

  function buildLogicArgument() {
    var out = $('#logicWriteOut');
    if (!out) return;
    var claim = $('#logicClaim').value.trim();
    var grounds = $('#logicGrounds').value.trim();
    var warrant = $('#logicWarrant').value.trim();
    if (!claim || !grounds || !warrant) {
      out.textContent = '三项都要填：主张、理由、隐含保证。缺一项，骨架就不完整。';
      return;
    }
    out.textContent = [
      '主张：' + claim,
      '理由：' + grounds,
      '隐含保证：' + warrant,
      '',
      '支撑：补一条独立证据（数据 / 事实 / 例子），说明它为什么能支持这条保证。',
      '限定：在……范围内成立（写清对象、时间、条件）。',
      '反驳条件：除非……，否则这条保证不成立。',
      '反驳：最强的反例是什么？如果答不出，论证还没被真正检查。',
      '',
      '自检：理由能否推出主张？隐含保证是否可信？证据是否相干、充分？'
    ].join('\n');
  }

  if ($('#logicViewTabs')) {
    renderLogicLibraries();
    Array.prototype.forEach.call(document.querySelectorAll('#logicViewTabs .chip'), function (btn) {
      btn.addEventListener('click', function () { setLogicView(btn.getAttribute('data-logic-view')); });
    });
  }

  if ($('#logicSubjectTabs')) {
    Array.prototype.forEach.call(document.querySelectorAll('#logicSubjectTabs .chip'), function (btn) {
      btn.addEventListener('click', function () { setLogicSubject(btn.getAttribute('data-logic-subject')); });
    });
  }

  if ($('#logicBuild')) {
    $('#logicBuild').addEventListener('click', buildLogicArgument);
    $('#logicClaim').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); buildLogicArgument(); }
    });
    $('#logicGrounds').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); buildLogicArgument(); }
    });
    $('#logicWarrant').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); buildLogicArgument(); }
    });
    $('#logicWriteSample').addEventListener('click', function () {
      $('#logicClaim').value = '校内使用手机应当分场景管理，而不是一律禁止';
      $('#logicGrounds').value = '手机在学习检索、家校联系和应急场景中有不可替代的作用';
      $('#logicWarrant').value = '管理规则应当按使用场景区分，而不是按工具本身一刀切';
      buildLogicArgument();
    });
    $('#logicWriteClear').addEventListener('click', function () {
      $('#logicClaim').value = '';
      $('#logicGrounds').value = '';
      $('#logicWarrant').value = '';
      $('#logicWriteOut').textContent = '等待输入：先写一句你真正想让人接受的主张。';
    });
  }

  if ($('#logicRun')) {
    $('#logicRun').addEventListener('click', function () { lgRenderTable($('#logicInput').value); });
    $('#logicInput').addEventListener('keydown', function (event) {
      if (event.key === 'Enter') { event.preventDefault(); lgRenderTable($('#logicInput').value); }
    });
    $('#logicSample').addEventListener('click', function () {
      $('#logicInput').value = '(P ∧ Q) → R';
      lgRenderTable($('#logicInput').value);
    });
    $('#logicClear').addEventListener('click', function () {
      $('#logicInput').value = '';
      $('#logicTable').innerHTML = '';
      $('#logicVerdict').innerHTML = '';
      $('#logicError').hidden = true;
      $('#logicBadge').textContent = '待输入';
    });
    if ($('#logicCondRun')) $('#logicCondRun').addEventListener('click', lgCondition);
    if ($('#logicPropRun')) $('#logicPropRun').addEventListener('click', logicPropositions);
    if ($('#logicQuantRun')) $('#logicQuantRun').addEventListener('click', logicQuantifier);
    if ($('#logicSetRun')) $('#logicSetRun').addEventListener('click', logicSets);
    renderFallacies();
  }

  /* ============================================================
     权衡矩阵
     ============================================================ */
  var MT_STATE = store.get('ut.matrix', null);

  function mtDefault() {
    return {
      criteria: [
        { id: 'c1', name: '成本', weight: 3 },
        { id: 'c2', name: '收益', weight: 5 },
        { id: 'c3', name: '风险', weight: 2 }
      ],
      options: [
        { id: 'o1', name: '方案 A', scores: { c1: 4, c2: 3, c3: 3 } },
        { id: 'o2', name: '方案 B', scores: { c1: 2, c2: 4, c3: 4 } }
      ]
    };
  }

  if (!MT_STATE || !MT_STATE.criteria || !MT_STATE.options) MT_STATE = mtDefault();

  function mtSave() { store.set('ut.matrix', MT_STATE); }

  function mtTotals() {
    var weightSum = MT_STATE.criteria.reduce(function (sum, item) { return sum + (cxNumber(item.weight, 0) || 0); }, 0) || 1;
    return MT_STATE.options.map(function (option) {
      var total = 0;
      MT_STATE.criteria.forEach(function (criteria) {
        var w = cxNumber(criteria.weight, 0) / weightSum;
        total += w * cxNumber(option.scores[criteria.id], 0);
      });
      return { id: option.id, name: option.name, total: total };
    }).sort(function (a, b) { return b.total - a.total; });
  }

  function mtRenderRank() {
    var rank = $('#matrixRank');
    if (!rank) return;
    var rows = mtTotals();
    var max = rows.length ? rows[0].total || 1 : 1;
    rank.innerHTML = rows.map(function (row, index) {
      var width = Math.max(2, Math.round((row.total / max) * 100));
      return '<div class="rank-item' + (index === 0 ? ' first' : '') + '">' +
        '<span class="no">' + (index + 1) + '</span>' +
        '<span>' + resEsc(row.name) + '</span>' +
        '<span class="bar"><i style="width:' + width + '%"></i></span>' +
        '<b>' + row.total.toFixed(2) + '</b></div>';
    }).join('');
  }

  function mtRenderTable() {
    var table = $('#matrixTable');
    if (!table) return;
    var html = '<thead><tr><th>方案</th>';
    MT_STATE.criteria.forEach(function (criteria) {
      html += '<th>' + cvEscapeHtml(criteria.name) +
        '<span class="w">权重 <input type="number" min="0" step="0.5" data-cid="' + criteria.id + '" value="' + criteria.weight + '" />' +
        '<button type="button" data-del-cid="' + criteria.id + '" style="border:none;background:none;color:inherit;cursor:pointer;font-size:0.6875rem;">×</button></span></th>';
    });
    html += '<th>加权得分</th><th>操作</th></tr></thead><tbody>';

    MT_STATE.options.forEach(function (option, index) {
      html += '<tr><td class="name"><input type="text" data-oid="' + option.id + '" value="' + cvEscapeHtml(option.name) + '" /></td>';
      MT_STATE.criteria.forEach(function (criteria) {
        var score = option.scores[criteria.id];
        html += '<td class="score"><input type="number" min="0" max="10" step="1" data-oid="' + option.id + '" data-cid="' + criteria.id + '" value="' + (score === undefined ? '' : score) + '" /></td>';
      });
      html += '<td class="total" data-total="' + option.id + '">–</td>' +
        '<td class="del"><button type="button" data-del-oid="' + option.id + '">删除</button></td></tr>';
    });

    html += '</tbody>';
    table.innerHTML = html;

    $$('#matrixTable input[data-cid][data-oid]').forEach(function (input) {
      input.addEventListener('input', function () {
        var option = null;
        MT_STATE.options.forEach(function (item) { if (item.id === input.dataset.oid) option = item; });
        if (option) option.scores[input.dataset.cid] = cxNumber(input.value, 0);
        mtSave();
        mtRefreshTotals();
      });
    });

    $$('#matrixTable input[data-cid]:not([data-oid])').forEach(function (input) {
      input.addEventListener('input', function () {
        MT_STATE.criteria.forEach(function (item) { if (item.id === input.dataset.cid) item.weight = cxNumber(input.value, 0); });
        mtSave();
        mtRefreshTotals();
      });
    });

    $$('#matrixTable input[data-oid]:not([data-cid])').forEach(function (input) {
      input.addEventListener('input', function () {
        MT_STATE.options.forEach(function (item) { if (item.id === input.dataset.oid) item.name = input.value; });
        mtSave();
        mtRefreshTotals();
      });
    });

    $$('#matrixTable [data-del-oid]').forEach(function (button) {
      button.addEventListener('click', function () {
        MT_STATE.options = MT_STATE.options.filter(function (item) { return item.id !== button.dataset.delOid; });
        mtSave();
        mtRenderTable();
      });
    });

    $$('#matrixTable [data-del-cid]').forEach(function (button) {
      button.addEventListener('click', function () {
        var cid = button.getAttribute('data-del-cid');
        MT_STATE.criteria = MT_STATE.criteria.filter(function (item) { return item.id !== cid; });
        MT_STATE.options.forEach(function (option) { delete option.scores[cid]; });
        mtSave();
        mtRenderTable();
      });
    });

    mtRefreshTotals();
  }

  function mtRefreshTotals() {
    var rows = mtTotals();
    rows.forEach(function (row) {
      var cell = $('#matrixTable td[data-total="' + row.id + '"]');
      if (cell) cell.textContent = row.total.toFixed(2);
      var option = null;
      MT_STATE.options.forEach(function (item) { if (item.id === row.id) option = item; });
      if (option) row.name = option.name;
    });
    mtRenderRank();
  }

  if ($('#matrixTable')) {
    mtRenderTable();
    $('#matrixAddOption').addEventListener('click', function () {
      MT_STATE.options.push({
        id: 'o' + Date.now().toString(36),
        name: '方案 ' + (MT_STATE.options.length + 1),
        scores: {}
      });
      mtSave();
      mtRenderTable();
    });
    $('#matrixAddCriteria').addEventListener('click', function () {
      MT_STATE.criteria.push({ id: 'c' + Date.now().toString(36), name: '准则 ' + (MT_STATE.criteria.length + 1), weight: 1 });
      mtSave();
      mtRenderTable();
    });
    $('#matrixSample').addEventListener('click', function () {
      MT_STATE = mtDefault();
      mtSave();
      mtRenderTable();
      toast('已填入示例');
    });
    $('#matrixClear').addEventListener('click', function () {
      if (!window.confirm('清空当前矩阵？')) return;
      MT_STATE = { criteria: [{ id: 'c1', name: '准则 1', weight: 1 }], options: [{ id: 'o1', name: '方案 1', scores: {} }] };
      mtSave();
      mtRenderTable();
    });
  }

  /* ============================================================
     AI 工坊：令牌粗估 + 提示词模板
     ============================================================ */
  var AI_PROMPTS = (window.MOJ_PROMPTS && Array.isArray(window.MOJ_PROMPTS.templates)) ? window.MOJ_PROMPTS.templates : [];
  var AI_MODEL_NOTE = (window.MOJ_PROMPTS && window.MOJ_PROMPTS.modelNote) || '主文保持模型无关；模型差异只在文末列出。';
  var AI_VERSION = store.get('ut.aiVersion', 'classic');
  var AI_DRAFTS = {};

  function aiAllTemplates() {
    var custom = store.get('ut.prompts', []);
    if (!Array.isArray(custom)) custom = [];
    var builtins = AI_PROMPTS.map(function (item) {
      return {
        id: item.id,
        group: item.group || '其他场景',
        name: item.name,
        scene: item.scene || '',
        classic: item.classic || '',
        pro: item.pro || '',
        fallback: item.fallback || '',
        custom: false
      };
    });
    return builtins.concat(custom.map(function (item) {
      return {
        id: item.id,
        name: item.name,
        group: '我的模板',
        scene: '你保存的自定义模板；可直接改正文后复制。',
        classic: item.body || '',
        pro: item.body || '',
        fallback: '若输出不符合要求，保留可用部分，只重做缺失段落；不要补造材料。',
        custom: true
      };
    }));
  }

  function aiFindTemplate(id) {
    var found = null;
    aiAllTemplates().forEach(function (item) { if (item.id === id) found = item; });
    return found;
  }

  function aiBody(item) {
    if (!item) return '';
    if (item.custom) return item.classic;
    return item[AI_VERSION] || item.classic || '';
  }

  function aiScaffold(item, body) {
    var text = String(body || '').trim();
    if (!item || item.custom) return text;
    if (!/只问一个|只问我一个|一次只问/.test(text)) {
      text += '\n信息不足时，只问我一个最关键的问题，并先给出默认假设继续推进。';
    }
    return text;
  }

  function aiSyncVersionButtons(item) {
    $$('#aiVersions .chip').forEach(function (chip) {
      var version = chip.dataset.aiVersion;
      chip.classList.toggle('active', version === AI_VERSION);
      chip.disabled = !!(item && item.custom && version === 'pro');
      chip.setAttribute('aria-pressed', version === AI_VERSION ? 'true' : 'false');
    });
  }

  function aiFitPrompt() {
    var prompt = $('#aiPrompt');
    var stats = $('#aiPromptStats');
    var toggle = $('#aiPromptExpand');
    if (!prompt) return;
    if (!prompt.getClientRects().length) return;
    var expanded = prompt.dataset.expanded === '1';
    var maxHeight = expanded ? 12000 : 900;
    var before = prompt.style.height;
    prompt.style.height = 'auto';
    var full = prompt.scrollHeight;
    var visible = Math.min(full, maxHeight);
    prompt.style.height = visible + 'px';
    if (before === visible + 'px') prompt.style.height = before;
    var clipped = full > maxHeight + 2;
    if (stats) {
      var chars = prompt.value.length;
      var state = clipped ? (expanded ? '已展开 · 余下可滚动' : '还有内容未展开') : (expanded ? '已展开全文' : '已显示全文');
      stats.textContent = chars + ' 字 · ' + state;
    }
    if (toggle) {
      toggle.hidden = !clipped && !expanded;
      toggle.textContent = expanded ? '收起' : '展开全文';
      toggle.setAttribute('aria-pressed', expanded ? 'true' : 'false');
    }
  }

  function aiLoadTemplate() {
    var select = $('#aiTemplate');
    var prompt = $('#aiPrompt');
    if (!select || !prompt) return;
    var item = aiFindTemplate(select.value);
    if (!item) return;
    if (item.custom) AI_VERSION = 'classic';
    var key = item.id + ':' + AI_VERSION;
    $('#aiSceneGroup').textContent = item.group;
    $('#aiSceneBrief').textContent = item.scene;
    $('#aiModelNote').textContent = AI_MODEL_NOTE;
    $('#aiFallback').textContent = item.fallback;
    prompt.dataset.expanded = '0';
    prompt.value = aiScaffold(item, AI_DRAFTS[key] !== undefined ? AI_DRAFTS[key] : aiBody(item));
    aiSyncVersionButtons(item);
    aiFitPrompt();
  }

  function aiFillSelect() {
    var select = $('#aiTemplate');
    if (!select) return;
    var current = select.value;
    select.innerHTML = '';
    var groups = {};
    aiAllTemplates().forEach(function (item) {
      var group = item.group || '其他';
      if (!groups[group]) {
        groups[group] = document.createElement('optgroup');
        groups[group].label = group;
        select.appendChild(groups[group]);
      }
      var opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.name;
      groups[group].appendChild(opt);
    });
    if (current) select.value = current;
    if (!select.value && select.options.length) select.selectedIndex = 0;
    aiLoadTemplate();
  }


  function aiEstimate(text) {
    var cjk = (text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/g) || []).length;
    var total = text.length;
    var tokens = Math.max(0, Math.round(cjk * 1 + (total - cjk) / 4));
    var bytes = 0;
    try {
      bytes = new TextEncoder().encode(text).length;
    } catch (err) {
      bytes = encodeURIComponent(text).replace(/%[0-9A-F]{2}/g, 'x').length;
    }
    return { chars: total, cjk: cjk, tokens: tokens, bytes: bytes };
  }

  function aiStats() {
    var text = $('#aiText').value;
    var data = aiEstimate(text);
    $('#aiChars').textContent = String(data.chars);
    $('#aiCjk').textContent = String(data.cjk);
    $('#aiTokens').textContent = String(data.tokens);
    $('#aiBytes').textContent = String(data.bytes);
    var limit = Number($('#aiWindow').value) || 8192;
    var pct = data.tokens / limit * 100;
    var reserve = Math.floor(limit * 0.3);
    var left = limit - reserve - data.tokens;
    var label = (limit / 1024).toFixed(0) + 'K';
    if (data.tokens > limit) {
      $('#aiBudget').textContent = '按 ' + label + ' 估算：已超过上下文上限，建议先压缩材料或换用更大上下文的模型。';
    } else if (left < 0) {
      $('#aiBudget').textContent = '按 ' + label + ' 估算：已用 ' + pct.toFixed(1) + '%，留给输出的余量不足 30%，建议拆成多轮。';
    } else {
      $('#aiBudget').textContent = '按 ' + label + ' 估算：已用 ' + pct.toFixed(1) + '%，给输出预留 30% 后还可放约 ' + left + ' token。';
    }
  }

  if ($('#aiText')) {
    var aiWindow = $('#aiWindow');
    var savedWindow = String(store.get('ut.aiWindow', 8192));
    if (['4096', '8192', '32768', '131072'].indexOf(savedWindow) !== -1) aiWindow.value = savedWindow;
    aiWindow.addEventListener('change', function () {
      store.set('ut.aiWindow', Number(aiWindow.value));
      aiStats();
    });
    $('#aiText').addEventListener('input', aiStats);
    aiFillSelect();
    aiStats();
    aiFitPrompt();
    $('#aiTemplate').addEventListener('change', aiLoadTemplate);
    $('#aiPrompt').addEventListener('input', function () {
      AI_DRAFTS[$('#aiTemplate').value + ':' + AI_VERSION] = $('#aiPrompt').value;
      aiFitPrompt();
    });
    if ($('#aiPromptExpand')) {
      $('#aiPromptExpand').addEventListener('click', function () {
        var prompt = $('#aiPrompt');
        prompt.dataset.expanded = prompt.dataset.expanded === '1' ? '0' : '1';
        aiFitPrompt();
      });
    }
    if ($('#aiPromptFold')) {
      $('#aiPromptFold').addEventListener('moju:foldopen', function () {
        setTimeout(aiFitPrompt, 30);
      });
    }
    var aiResizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(aiResizeTimer);
      aiResizeTimer = setTimeout(function () {
        if (document.querySelector('#panel-ai.active')) aiFitPrompt();
      }, 120);
    });
    if ($('#aiVersions')) {
      $('#aiVersions').addEventListener('click', function (event) {
        var chip = event.target.closest('.chip[data-ai-version]');
        if (!chip || chip.disabled) return;
        var item = aiFindTemplate($('#aiTemplate').value);
        AI_DRAFTS[$('#aiTemplate').value + ':' + AI_VERSION] = $('#aiPrompt').value;
        AI_VERSION = chip.dataset.aiVersion === 'pro' ? 'pro' : 'classic';
        store.set('ut.aiVersion', AI_VERSION);
        aiLoadTemplate();
      });
    }
    $('#aiCopyPrompt').addEventListener('click', function () {
      var text = $('#aiPrompt').value.trim();
      if (!text) { toast('模板为空'); return; }
      copyText(text, '模板正文已复制，可直接粘贴', $('#aiPrompt'));
    });
    $('#aiSavePrompt').addEventListener('click', function () {
      var body = $('#aiPrompt').value.trim();
      if (!body) { toast('先写点内容'); return; }
      var name = window.prompt('给这个模板起个名字', '我的模板 ' + (store.get('ut.prompts', []).length + 1));
      if (!name) return;
      var custom = store.get('ut.prompts', []);
      custom.push({ id: 'u' + Date.now().toString(36), name: name.slice(0, 20), body: body });
      store.set('ut.prompts', custom);
      aiFillSelect();
      $('#aiTemplate').value = custom[custom.length - 1].id;
      aiLoadTemplate();
      toast('已保存为我的模板');
    });
    $('#aiDeletePrompt').addEventListener('click', function () {
      var id = $('#aiTemplate').value;
      var custom = store.get('ut.prompts', []);
      if (!custom.some(function (item) { return item.id === id; })) { toast('内置模板不可删除'); return; }
      if (!window.confirm('删除这个自定义模板？')) return;
      store.set('ut.prompts', custom.filter(function (item) { return item.id !== id; }));
      aiFillSelect();
      toast('已删除');
    });

    /* ---- 本地模型（Ollama 兼容接口，可选） ---- */
    var aiCfg = store.get('ut.aiCfg', null) || { endpoint: 'http://127.0.0.1:11434', model: 'qwen2.5:3b' };
    if (aiCfg.endpoint) $('#aiEndpoint').value = aiCfg.endpoint;
    if (aiCfg.model) $('#aiModel').value = aiCfg.model;

    function aiLocalMsg(text, isError) {
      var el = $('#aiLocalMsg');
      el.textContent = text;
      el.className = 'muted small' + (isError ? ' err' : '');
    }

    function aiSaveCfg() {
      var cfg = {
        endpoint: $('#aiEndpoint').value.trim().replace(/\/+$/, '') || 'http://127.0.0.1:11434',
        model: $('#aiModel').value.trim()
      };
      store.set('ut.aiCfg', cfg);
      return cfg;
    }

    $('#aiEndpoint').addEventListener('change', aiSaveCfg);
    $('#aiModel').addEventListener('change', aiSaveCfg);

    function aiFetch(url, options, ms) {
      var opts = options || {};
      if (typeof AbortController !== 'function') return fetch(url, opts);
      var controller = new AbortController();
      opts.signal = controller.signal;
      var timer = setTimeout(function () { controller.abort(); }, ms || 8000);
      return fetch(url, opts).then(function (res) {
        clearTimeout(timer);
        return res;
      }, function (err) {
        clearTimeout(timer);
        throw err;
      });
    }

    $('#aiCheck').addEventListener('click', function () {
      var cfg = aiSaveCfg();
      aiLocalMsg('正在检测 ' + cfg.endpoint + ' …');
      aiFetch(cfg.endpoint + '/api/tags', { headers: { 'Accept': 'application/json' } }, 8000)
        .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status)); })
        .then(function (data) {
          var names = (data.models || []).map(function (item) { return item.name; });
          var hasModel = names.indexOf(cfg.model) !== -1 || names.some(function (name) { return name.indexOf(cfg.model + ':') === 0; });
          aiLocalMsg('连接成功 · 已安装 ' + names.length + ' 个模型' + (names.length ? '：' + names.slice(0, 5).join('、') : '') +
            (hasModel ? '' : '（当前模型名不在列表里，先 ollama pull ' + cfg.model + '）'), !hasModel);
        })
        .catch(function () {
          aiLocalMsg('连不上本地服务。确认已安装并运行 Ollama；若被跨域拦截，设置 OLLAMA_ORIGINS 包含 ' + location.origin + ' 后重启服务。', true);
        });
    });

    $('#aiRun').addEventListener('click', function () {
      var cfg = aiSaveCfg();
      var prompt = $('#aiText').value.trim() || $('#aiPrompt').value.trim();
      if (!prompt) { toast('先写要问模型的内容'); return; }
      if (!cfg.model) { toast('先填模型名，例如 qwen2.5:3b'); return; }
      $('#aiRun').disabled = true;
      aiLocalMsg('正在调用 ' + cfg.model + ' …');
      aiFetch(cfg.endpoint + '/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ model: cfg.model, prompt: prompt, stream: false })
      }, 120000)
        .then(function (res) { return res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status)); })
        .then(function (data) {
          $('#aiOutput').value = data.response || '（无输出）';
          var meta = [];
          if (data.eval_count) meta.push('输出 ' + data.eval_count + ' token');
          if (data.total_duration) meta.push('用时 ' + Math.round(data.total_duration / 1e9) + ' 秒');
          aiLocalMsg('完成' + (meta.length ? ' · ' + meta.join(' · ') : ''));
        })
        .catch(function (err) {
          aiLocalMsg('调用失败：' + (err && err.message ? err.message : '未知错误') + '。确认模型已 pull，且服务未拦截本站来源。', true);
        })
        .then(function () { $('#aiRun').disabled = false; });
    });
  }

  /* ============================================================
     命令面板
     ============================================================ */
  var PL_ACTIONS = [
    { id: 'act-theme', name: '切换深色 / 浅色', kind: '设置', keywords: '深色 浅色 主题 外观 夜间 日间 dark light', run: function () { $('#themeToggle').click(); } },
    { id: 'act-profile', name: '本机档案 / 切换档案', kind: '设置', keywords: '本机 档案 切换 用户 profile', run: function () { $('#profileBtn').click(); } },
    { id: 'act-export', name: '导出本机数据', kind: '动作', keywords: '导出 备份 数据 本机', run: function () { $('#exportData').click(); } },
    { id: 'act-top', name: '回到使用说明', kind: '动作', keywords: '使用说明 首页 开始 guide', run: function () { var tab = $('.tab[data-tool="guide"]'); if (tab) tab.click(); } },
    { id: 'act-words-en', name: '英语查词 / 单词', kind: '英语', keywords: '英语 英文 english 查词 单词 词汇 词典 词义', run: function () { openWordsPanel('input'); } },
    { id: 'act-words-sentence', name: '英语长难句拆解', kind: '英语', keywords: '英语 英文 english 长难句 句子 语法 结构 拆句', run: function () { openWordsPanel('input'); } },
    { id: 'act-words-roots', name: '英语词根 / 词缀', kind: '英语', keywords: '英语 英文 english 词根 词缀 构词 词源', run: function () { openWordsPanel('input'); } },
    { id: 'act-words-speak', name: '英语朗读 / 发音', kind: '英语', keywords: '英语 英文 english 朗读 发音 语音 voice 音色', run: function () { openWordsPanel('voice'); } },
    { id: 'act-solve-en', name: '英语读后续写 / 应用文', kind: '英语', keywords: '英语 英文 english 读后续写 续写 应用文 作文 写作', run: function () { openSolvePanel(); } },
    { id: 'act-logic-en', name: '英语写作逻辑 / 续写', kind: '英语', keywords: '英语 英文 english 写作逻辑 读后续写 续写 作文', run: function () { openLogicWriting(); } },
    { id: 'act-ai-en', name: '英语学习提示词', kind: '英语', keywords: '英语 英文 english 提示词 AI 学习 prompt', run: function () { openAiPanel(); } }
  ];

  var PALETTE_TOOL_ALIASES = {
    console: ['控制台', '首页', '总览', '今日', '快捷入口'],
    todo: ['待办', '任务', '周计划', '目标', '计划'],
    pomodoro: ['番茄', '专注', '计时', '音效', '番茄钟'],
    calc: ['计算器', '算术', '科学计算', '公式速算', '数学', '计算'],
    unit: ['单位', '换算', '温度', '长度', '质量', '物理单位', '数学', '物理', '化学'],
    formula: ['公式', '定理', '数学公式', '物理公式', '化学公式', '二级结论', '公式链', '数学', '物理', '化学'],
    graph: ['图像', '函数', '画图', '绘图', '抛物线', '图像模型', '数学', '物理', '化学', '生物'],
    solve: ['解题', '题面', '试卷', '作文', '语文作文', '英语作文', '读后续写', '应用文', '数学', '物理', '化学', '生物', 'english'],
    words: ['英语', '英文', 'english', '单词', '词汇', '查词', '词典', '词根', '词缀', '长难句', '语法', '朗读', '发音', '语文', '文言文', '古文', '字典', '英语单词', '英语词汇', '英语查词', '英语语法', '英语长难句', '英语词根', '英语词缀', '英语朗读', '英语发音', '英语阅读'],
    chem: ['化学', '反应', '方程式', '离子', '氧化还原'],
    password: ['密码', '安全', '随机'],
    text: ['文本', '字数', '清洗', '替换', '语文'],
    ledger: ['记账', '收支', '账本', '月度'],
    convert: ['格式', 'JSON', 'YAML', 'XML', 'CSV', 'TSV', 'Base64', 'URL', '时间戳'],
    logic: ['逻辑', '思维', '命题', '推理', '论证', '写作逻辑', '读后续写', '哲学', '语文', '英语', 'english', '数学', '物理', '化学', '生物', '英语写作', '英语续写', '英语读后续写'],
    matrix: ['矩阵', '权衡', '决策', '权重'],
    ai: ['AI', '提示词', '模型', '英语提示词', '英语学习', '学习', 'prompt', 'english'],
    guide: ['说明', '帮助', '教程', '快捷键', '维护', '自检']
  };

  function openToolPanel(id) {
    var tab = $('.tab[data-tool="' + id + '"]');
    if (!tab || tab.hidden) return false;
    tab.click();
    return true;
  }

  function paletteReveal(el) {
    if (!el) return;
    var details = el.closest ? el.closest('details') : null;
    if (details) details.open = true;
    var fold = el.closest ? el.closest('.fold') : null;
    while (fold) {
      var toggle = fold.querySelector('.fold-toggle');
      if (toggle && toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
      fold = fold.parentElement && fold.parentElement.closest ? fold.parentElement.closest('.fold') : null;
    }
    if (el.scrollIntoView) el.scrollIntoView({ block: 'center' });
  }

  function openWordsPanel(mode) {
    if (!openToolPanel('words')) return;
    setTimeout(function () {
      var en = $('#wordsLangSwitch [data-words-lang="en"]');
      if (en) en.click();
      if (mode === 'voice') {
        var voice = $('#wordsVoice');
        paletteReveal(voice);
        if (voice) voice.focus();
      } else {
        var input = $('#wordsInput');
        if (input) {
          input.focus();
          if (input.select) input.select();
        }
      }
    }, 120);
  }

  function openSolvePanel() {
    if (!openToolPanel('solve')) return;
    setTimeout(function () {
      var input = $('#solveInput');
      if (input) {
        input.focus();
        if (input.select) input.select();
      }
    }, 120);
  }

  function openLogicWriting() {
    if (!openToolPanel('logic')) return;
    setTimeout(function () {
      var writeTab = $('#logicViewTabs [data-logic-view="write"]');
      if (writeTab) writeTab.click();
      setTimeout(function () {
        var target = $('#logicReadAfterWrite') || $$('.logic-subhead').filter(function (el) {
          return el.textContent.indexOf('读后续写') !== -1;
        })[0];
        paletteReveal(target);
      }, 80);
    }, 120);
  }

  function openAiPanel() {
    if (!openToolPanel('ai')) return;
    setTimeout(function () {
      var prompt = $('#aiPrompt');
      paletteReveal(prompt);
      if (prompt) prompt.focus();
    }, 120);
  }

  function paletteItems(keyword) {
    var tools = $$('.tab').filter(function (tab) { return !tab.hidden; }).map(function (tab) {
      var label = $('.tab-label', tab);
      var id = tab.dataset.tool;
      var mod = window.MOJ_MODULES && window.MOJ_MODULES.get(id);
      var aliases = (PALETTE_TOOL_ALIASES[id] || []).join(' ');
      var keywords = [aliases, mod && mod.summary, mod && mod.group].join(' ');
      return {
        id: 'tool-' + id, name: label ? label.textContent : id, kind: '工具',
        keywords: keywords,
        run: function () { tab.click(); }
      };
    });
    /* 空关键词时把「最近使用」前置：先给下一步，再给全表 */
    if (!String(keyword || '').trim()) {
      var recent = store.get('ut.recent', []);
      if (recent.length) {
        var rank = function (item) {
          var index = recent.indexOf(item.id.replace(/^tool-/, ''));
          return index === -1 ? 99 : index;
        };
        tools.sort(function (a, b) { return rank(a) - rank(b); });
      }
    }
    var resources = libraryItems.map(function (item) {
      return {
        id: 'lib-' + item.id, name: item.name, kind: '我的资料',
        keywords: item.name + ' 资料 我的资料',
        run: function () { openLibraryItem(item.id); }
      };
    });
    return tools.concat(PL_ACTIONS, resources);
  }

  function paletteScore(item, keyword) {
    var name = String(item.name || '').toLowerCase();
    var key = String(item.keywords || '').toLowerCase();
    var kind = String(item.kind || '').toLowerCase();
    var score = 0;
    if (name === keyword) score += 70;
    else if (name.indexOf(keyword) === 0) score += 45;
    else if (name.indexOf(keyword) !== -1) score += 25;
    if (kind === keyword) score += 20;
    else if (key.split(/\s+/).indexOf(keyword) !== -1) score += 18;
    else if (key.indexOf(keyword) !== -1) score += 10;
    return score;
  }

  function paletteMatches(keyword) {
    var typed = String(keyword || '');
    var raw = typed.trim().toLowerCase();
    var items = paletteItems(typed);
    var quick = [];
    if (raw && window.MOJ_QUICK && window.MOJ_QUICK.detect) {
      try { quick = window.MOJ_QUICK.detect(typed) || []; } catch (err) { quick = []; }
    }
    if (!raw) {
      /* 空关键词：最近使用一组在前，其余归入全表 */
      var recentKeys = store.get('ut.recent', []);
      var used = 0;
      items.forEach(function (item) {
        var id = String(item.id || '').replace(/^tool-/, '');
        if (item.kind === '工具' && recentKeys.indexOf(id) !== -1 && used < 6) {
          item.group = '最近使用';
          used += 1;
        } else {
          item.group = '全部工具与动作';
        }
      });
      return items;
    }
    var tokens = raw.split(/\s+/).filter(function (token) { return token; });
    var matched = items.filter(function (item) {
      var text = [item.name, item.kind, item.keywords].join(' ').toLowerCase();
      return tokens.every(function (token) { return text.indexOf(token) !== -1; });
    });
    var ranked = matched.map(function (item, index) {
      return { item: item, index: index, score: paletteScore(item, raw) };
    }).sort(function (a, b) {
      return b.score - a.score || a.index - b.index;
    }).map(function (entry) { return entry.item; });
    /* 认得出内容时，「直接用」排在最前；认不出就只剩工具搜索结果 */
    return quick.concat(ranked);
  }

  var paletteIndex = 0;

  function renderPalette(keyword) {
    var list = $('#paletteList');
    var items = paletteMatches(keyword);
    list.innerHTML = '';
    if (!items.length) {
      list.innerHTML = '<li class="palette-empty">没有匹配项' +
        '<span class="palette-empty-tip">可直接粘贴算式、单词、100km mi、JSON、时间戳或 Base64</span></li>';
      list.setAttribute('data-count', '0');
      return;
    }
    paletteIndex = Math.min(paletteIndex, items.length - 1);
    if (paletteIndex < 0) paletteIndex = 0;
    var lastGroup = '';
    items.forEach(function (item, index) {
      if (item.group && item.group !== lastGroup) {
        lastGroup = item.group;
        var head = document.createElement('li');
        head.className = 'palette-group';
        head.setAttribute('aria-hidden', 'true');
        head.textContent = item.group;
        list.appendChild(head);
      }
      var li = document.createElement('li');
      li.className = (index === paletteIndex ? 'active' : '') + (item.isQuick ? ' is-quick' : '');
      var main = document.createElement('span');
      main.className = 'palette-main';
      var name = document.createElement('span');
      name.className = 'palette-name';
      name.textContent = item.name;
      var preview = null;
      if (item.preview) {
        preview = document.createElement('span');
        preview.className = 'palette-preview';
        preview.textContent = item.preview;
      }
      /* 直取行先给结果再给输入，扫一眼就知道能不能用 */
      if (item.isQuick && preview) {
        main.appendChild(preview);
        main.appendChild(name);
      } else {
        main.appendChild(name);
        if (preview) main.appendChild(preview);
      }
      var kind = document.createElement('span');
      kind.className = 'kind';
      kind.textContent = item.kind;
      li.appendChild(main);
      li.appendChild(kind);
      li.addEventListener('click', function () {
        item.run();
        closePalette();
      });
      list.appendChild(li);
    });
    list.setAttribute('data-count', String(items.length));
  }

  function currentPaletteItems() {
    return paletteMatches($('#paletteInput').value);
  }

  function openPalette() {
    $('#palette').hidden = false;
    $('#paletteInput').value = '';
    paletteIndex = 0;
    renderPalette('');
    setTimeout(function () { $('#paletteInput').focus(); }, 30);
  }

  function closePalette() {
    $('#palette').hidden = true;
  }

  if ($('#palette')) {
    $('#palette').addEventListener('click', function (event) {
      if (event.target === $('#palette')) closePalette();
    });
    $('#paletteInput').addEventListener('input', function () {
      paletteIndex = 0;
      renderPalette($('#paletteInput').value);
    });
    $('#paletteInput').addEventListener('keydown', function (event) {
      var items = currentPaletteItems();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        paletteIndex = Math.min(paletteIndex + 1, items.length - 1);
        renderPalette($('#paletteInput').value);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        paletteIndex = Math.max(paletteIndex - 1, 0);
        renderPalette($('#paletteInput').value);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        if (items[paletteIndex]) { items[paletteIndex].run(); closePalette(); }
      } else if (event.key === 'Escape') {
        closePalette();
      }
    });
    $('#paletteBtn').addEventListener('click', openPalette);
    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && (event.key === 'k' || event.key === 'K')) {
        event.preventDefault();
        if ($('#palette').hidden) openPalette(); else closePalette();
      }
    });
  }

  /* ---------- 使用说明 ---------- */
  function renderGuide() {
    var guide = window.MOJU_GUIDE;
    var box = $('#guideContent');
    if (!box || !guide) return;
    if ($('#guideUpdated')) $('#guideUpdated').textContent = '更新于 ' + (guide.updated || '—');
    var html = guide.intro ? '<p class="guide-intro">' + resEsc(guide.intro) + '</p>' : '';
    (guide.sections || []).forEach(function (section, index) {
      var tone = /^[a-z]+$/.test(section.tone || '') ? section.tone : 'blue';
      html += '<details class="guide-section guide-tone-' + tone + '"' + (index === 0 ? ' open' : '') + '>' +
        '<summary><span class="guide-section-title">' + resEsc(section.title) + '</span><span class="guide-count">' + (section.items || []).length + ' 条</span></summary>' +
        '<div class="guide-items">' +
        (section.items || []).map(function (item) {
          var steps = item.steps && item.steps.length
            ? '<ol class="guide-steps">' + item.steps.map(function (step) { return '<li>' + resEsc(step) + '</li>'; }).join('') + '</ol>'
            : '';
          return '<article class="guide-item"><h4>' + resEsc(item.title) + '</h4>' +
            '<p>' + resEsc(item.body) + '</p>' + steps + '</article>';
        }).join('') +
        '</div></details>';
    });
    box.innerHTML = html;
  }
  /* ---------- 计算器：基础公式速算（引用公式库条目，只做代入求值） ---------- */
  var CALC_FORMULA_SPECS = [
    { cat: 'math', name: '判别式', group: '代数' },
    { cat: 'math', name: '一元一次方程', group: '代数' },
    { cat: 'math', name: '二次函数对称轴', group: '代数' },
    { cat: 'math', name: '勾股定理', group: '几何' },
    { cat: 'math', name: '三角形面积（底×高）', group: '几何' },
    { cat: 'math', name: '梯形面积', group: '几何' },
    { cat: 'math', name: '圆周长', group: '几何' },
    { cat: 'math', name: '圆面积', group: '几何' },
    { cat: 'math', name: '两点距离', group: '几何' },
    { cat: 'math', name: '余弦定理', group: '几何' },
    { cat: 'math', name: '球体积', group: '几何' },
    { cat: 'math', name: '等差数列求和', group: '数列' },
    { cat: 'math', name: '等比数列求和', group: '数列' },
    { cat: 'math', name: '组合数 C(n,k)', group: '组合与统计' },
    { cat: 'math', name: '平均数（已知总和）', group: '组合与统计' },
    { cat: 'math', name: '斜率', group: '解析几何' },
    { cat: 'math', name: '向量模', group: '解析几何' },
    { cat: 'physics', name: '匀速直线运动', group: '运动' },
    { cat: 'physics', name: '匀变速直线运动 · 速度', group: '运动' },
    { cat: 'physics', name: '匀变速直线运动 · 位移', group: '运动' },
    { cat: 'physics', name: '牛顿第二定律', group: '力与能量' },
    { cat: 'physics', name: '动能', group: '力与能量' },
    { cat: 'physics', name: '重力势能', group: '力与能量' },
    { cat: 'physics', name: '功率（功/时间）', group: '力与能量' },
    { cat: 'physics', name: '热量计算', group: '力与能量' },
    { cat: 'physics', name: '欧姆定律', group: '电学' },
    { cat: 'physics', name: '电功率', group: '电学' },
    { cat: 'physics', name: '理想气体状态方程', group: '气体与波' },
    { cat: 'physics', name: '波速公式', group: '气体与波' },
    { cat: 'chem', name: '物质的量', group: '化学计量' },
    { cat: 'chem', name: '摩尔质量', group: '化学计量' },
    { cat: 'chem', name: '物质的量浓度', group: '溶液' },
    { cat: 'chem', name: '溶液稀释', group: '溶液' },
    { cat: 'chem', name: '溶质质量分数', group: '溶液' },
    { cat: 'chem', name: 'pH 计算', group: '溶液' },
    { cat: 'chem', name: '产率', group: '反应' }
  ];
  var CALC_FORMULA_ENTRIES = [];
  var calcFormulaSelect = $('#calcFormulaSelect');
  var calcFormulaPreview = $('#calcFormulaPreview');
  var calcFormulaVars = $('#calcFormulaVars');
  var calcFormulaOut = $('#calcFormulaOut');
  var calcFormulaRunBtn = $('#calcFormulaRun');

  function calcFormulaBuildCatalog() {
    CALC_FORMULA_ENTRIES = [];
    CALC_FORMULA_SPECS.forEach(function (spec) {
      var item = FORMULAS.filter(function (candidate) {
        return candidate.cat === spec.cat && candidate.name === spec.name;
      })[0];
      if (item) CALC_FORMULA_ENTRIES.push({ group: spec.group, item: item });
    });
  }

  function calcFormulaEntry() {
    if (!calcFormulaSelect) return null;
    return CALC_FORMULA_ENTRIES.filter(function (entry) {
      return entry.item.id === calcFormulaSelect.value;
    })[0] || CALC_FORMULA_ENTRIES[0] || null;
  }

  function calcFormulaRender() {
    var entry = calcFormulaEntry();
    if (!entry) return;
    var item = entry.item;
    if (calcFormulaPreview) {
      calcFormulaPreview.innerHTML = prettyMath(item.formula) +
        (item.desc ? '<span class="calc-formula-desc">' + prettyMath(item.desc) + '</span>' : '');
    }
    if (calcFormulaVars) {
      calcFormulaVars.innerHTML = item.vars.map(function (v) {
        return '<label class="formula-field"><span>' + resEsc(v.label) + (v.unit ? '（' + resEsc(v.unit) + '）' : '') + '</span>' +
          '<input type="number" step="any" data-cfvar="' + resEsc(v.k) + '" value="' + resEsc(v.def) + '" /></label>';
      }).join('');
    }
    if (calcFormulaOut) calcFormulaOut.textContent = '改好变量后点「代入计算」，只输出数值与代入步骤。';
  }

  function calcFormulaRun() {
    var entry = calcFormulaEntry();
    if (!entry) return;
    var item = entry.item;
    var vars = {};
    try {
      item.vars.forEach(function (v) {
        var input = $('[data-cfvar="' + v.k + '"]');
        var value = input ? Number(input.value) : NaN;
        if (!isFinite(value)) throw new Error('请填写 ' + v.label);
        vars[v.k] = value;
      });
      var steps = ['公式：' + item.formula];
      var display = '';
      var unit = item.unit || '';
      var run;
      if (item.calc) {
        run = item.calc(vars);
        if (Array.isArray(run.steps)) steps = steps.concat(run.steps);
        display = run.display || calcFmt(run.value);
        if (run.unit) unit = run.unit;
      } else {
        steps.push('代入：' + formulaSubstitute(item.expr, vars));
        run = calcEvaluate(item.expr, vars);
        display = calcFmt(run.value);
        steps.push('结果：' + display + (unit ? ' ' + unit : ''));
      }
      if (calcFormulaOut) {
        calcFormulaOut.innerHTML = '<strong>结果：' + resEsc(display + (unit ? ' ' + unit : '')) + '</strong>' +
          '<span class="calc-formula-steps">' + steps.map(resEsc).join('<br>') + '</span>';
      }
    } catch (err) {
      if (calcFormulaOut) calcFormulaOut.textContent = err.message || '无法计算';
    }
  }

  function calcFormulaOpenLibrary() {
    var entry = calcFormulaEntry();
    if (!entry) return;
    var item = entry.item;
    var tab = $('.tab[data-tool="formula"]');
    if (!tab) return;
    tab.click();
    FORMULA_CAT = item.cat;
    FORMULA_TOPIC = '';
    FORMULA_QUERY = '';
    var search = $('#formulaSearch');
    if (search) search.value = '';
    $$('#formulaCats .chip').forEach(function (chip) {
      chip.classList.toggle('active', chip.dataset.cat === item.cat);
    });
    formulaRenderList();
    var select = $('#formulaSelect');
    if (select) select.value = item.id;
    FORMULA_ID = item.id;
    formulaRenderDetail();
  }

  (function initCalcFormulas() {
    if (!calcFormulaSelect) return;
    calcFormulaBuildCatalog();
    var group = '';
    var html = '';
    CALC_FORMULA_ENTRIES.forEach(function (entry) {
      if (entry.group !== group) {
        if (group) html += '</optgroup>';
        html += '<optgroup label="' + resEsc(entry.group) + '">';
        group = entry.group;
      }
      html += '<option value="' + resEsc(entry.item.id) + '">' + resEsc(entry.item.name) + '</option>';
    });
    if (group) html += '</optgroup>';
    calcFormulaSelect.innerHTML = html;
    calcFormulaSelect.addEventListener('change', calcFormulaRender);
    if (calcFormulaRunBtn) calcFormulaRunBtn.addEventListener('click', calcFormulaRun);
    if (calcFormulaVars) {
      calcFormulaVars.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') { event.preventDefault(); calcFormulaRun(); }
      });
    }
    var libBtn = $('#calcFormulaLib');
    if (libBtn) libBtn.addEventListener('click', calcFormulaOpenLibrary);
    calcFormulaRender();
  })();

  function initFolds() {
    var index = 0;
    $$('.fold').forEach(function (fold) {
      if (fold.dataset.foldReady) return;
      var title = fold.getAttribute('data-fold-title') || '展开内容';
      var meta = fold.getAttribute('data-fold-meta') || '';
      var body = document.createElement('div');
      body.className = 'fold-body';
      body.id = 'fold-body-' + (++index);
      while (fold.firstChild) body.appendChild(fold.firstChild);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fold-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', body.id);
      btn.innerHTML = '<span class="fold-mark" aria-hidden="true">+</span>' +
        '<span class="fold-copy"><span class="fold-title"></span>' +
        (meta ? '<span class="fold-meta"></span>' : '') + '</span>' +
        '<span class="fold-action">展开</span>' +
        '<span class="fold-chevron" aria-hidden="true"></span>';
      btn.querySelector('.fold-title').textContent = title;
      if (meta) btn.querySelector('.fold-meta').textContent = meta;

      fold.appendChild(btn);
      fold.appendChild(body);
      fold.dataset.foldReady = '1';

      function setFold(open) {
        body.hidden = !open;
        fold.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.querySelector('.fold-mark').textContent = open ? '−' : '+';
        btn.querySelector('.fold-action').textContent = open ? '收起' : '展开';
        if (open) {
          try {
            fold.dispatchEvent(new CustomEvent('moju:foldopen', { bubbles: true, detail: { fold: fold } }));
          } catch (e) { /* 旧浏览器忽略自定义事件 */ }
        }
      }
      btn.addEventListener('click', function () {
        setFold(!!body.hidden);
      });
      setFold(fold.hasAttribute('data-fold-open'));
    });
  }

  function initGraphSectionFolds() {
    var panel = $('#panel-graph');
    if (!panel) return;
    var sections = $$('.graph-console-card, .graph-model-shelf, .graph-inspector-card, .graph-study-card, .graph-chem-equation', panel);
    sections.forEach(function (section, index) {
      if (section.dataset.sectionFoldReady) return;
      var head = section.querySelector('.graph-console-head, .graph-shelf-head, .graph-inspector-head, .graph-study-head, .graph-chem-equation-head');
      if (!head) return;
      var body = document.createElement('div');
      body.className = 'graph-section-body';
      body.id = 'graph-section-body-' + (index + 1);
      var node = head.nextSibling;
      while (node) {
        var next = node.nextSibling;
        body.appendChild(node);
        node = next;
      }
      section.appendChild(body);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'graph-section-toggle';
      btn.setAttribute('aria-expanded', 'true');
      btn.setAttribute('aria-controls', body.id);
      btn.innerHTML = '<span class="label">收起</span><span class="chev" aria-hidden="true">⌃</span>';
      head.appendChild(btn);
      section.dataset.sectionFoldReady = '1';
      btn.addEventListener('click', function () {
        var open = body.hidden;
        body.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.querySelector('.label').textContent = open ? '收起' : '展开';
        btn.querySelector('.chev').textContent = open ? '⌃' : '⌄';
        section.classList.toggle('is-section-collapsed', !open);
      });
    });
  }

  /* 面板信息点：标题旁只保留信息圆点，不提供整块面板收起 */
  function initPanelChrome() {
    if (document.getElementById('panelInfoPop')) return;
    var pop = document.createElement('div');
    pop.id = 'panelInfoPop';
    pop.className = 'panel-info-pop';
    pop.setAttribute('role', 'tooltip');
    pop.hidden = true;
    document.body.appendChild(pop);

    var current = null;
    var pinned = null;

    function place(btn) {
      var rect = btn.getBoundingClientRect();
      var w = pop.offsetWidth || 280;
      var h = pop.offsetHeight || 42;
      var left = Math.max(12, Math.min(window.innerWidth - w - 12, rect.left + rect.width / 2 - w / 2));
      var top = rect.bottom + 10;
      if (top + h > window.innerHeight - 12) top = Math.max(12, rect.top - h - 10);
      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    }

    function show(btn, pin) {
      var text = btn._panelIntro ? btn._panelIntro.textContent.trim() : '';
      if (!text) return;
      current = btn;
      if (pin) pinned = btn;
      pop.textContent = text;
      pop.hidden = false;
      pop.classList.add('show');
      btn.setAttribute('aria-expanded', 'true');
      place(btn);
    }

    function hide() {
      if (current) current.setAttribute('aria-expanded', 'false');
      current = null;
      pinned = null;
      pop.classList.remove('show');
      pop.hidden = true;
    }

    $$('.panel').forEach(function (panel) {
      var head = panel.querySelector('.card-head');
      if (!head) return;
      var h2 = head.querySelector('h2');
      if (!h2) return;
      var intro = h2.parentNode.querySelector('p') || head.querySelector('p');
      var titleLine = document.createElement('div');
      titleLine.className = 'panel-title-line';
      h2.parentNode.insertBefore(titleLine, h2);
      titleLine.appendChild(h2);

      if (intro) {
        var info = document.createElement('button');
        info.type = 'button';
        info.className = 'info-dot';
        info.title = '面板说明';
        info.setAttribute('aria-label', '查看「' + (h2.textContent || '面板').trim() + '」说明');
        info.setAttribute('aria-expanded', 'false');
        info.setAttribute('aria-controls', 'panelInfoPop');
        info.innerHTML = '<span aria-hidden="true">i</span>';
        info._panelIntro = intro;
        intro.hidden = true;
        titleLine.appendChild(info);
        info.addEventListener('mouseenter', function () { if (!pinned) show(info, false); });
        info.addEventListener('mouseleave', function () { if (pinned !== info) hide(); });
        info.addEventListener('focus', function () { show(info, false); });
        info.addEventListener('blur', function () { if (pinned !== info) hide(); });
        info.addEventListener('click', function (event) {
          event.preventDefault();
          if (pinned === info) hide(); else show(info, true);
        });
      }

    });

    document.addEventListener('pointerdown', function (event) {
      if (pinned && !pinned.contains(event.target)) hide();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hide();
    });
    window.addEventListener('resize', function () { if (current) place(current); });
    window.addEventListener('scroll', function () { if (current) place(current); }, true);
  }

  renderGuide();

  renderChemReference();
  $$('[data-math]').forEach(function (el) {
    var source = el.getAttribute('data-math');
    if (source && !el.getAttribute('data-math-ready')) {
      el.innerHTML = prettyMath(source);
      el.setAttribute('data-math-ready', '1');
    }
  });
  initPanelChrome();
  initFolds();
  initGraphSectionFolds();
  syncCalcFolds(CALC_MODE);
  renderConsoleChains();
  if (window.MOJ_CONSOLE_MODULE && typeof window.MOJ_CONSOLE_MODULE.mount === 'function') {
    window.MOJ_CONSOLE_MODULE.mount({ root: document, store: store, toast: toast });
  }
  document.addEventListener('moju:modules-changed', function () {
    renderConsoleToolChips();
    renderConsoleRecent();
  });
  renderConsoleToolChips();
  bindConsoleNavigation();
  refreshConsole();
  initLibrary();
  loadLibrary();

  /* 直取层要用的三件事：算一次、换一次、把换算结果落到单位面板 */
  function appCalcProbe(src) {
    try {
      var run = calcEvaluate(String(src == null ? '' : src));
      return { ok: true, value: run.value, text: calcFmt(run.value) };
    } catch (err) {
      return { ok: false, message: (err && err.message) || '无法计算' };
    }
  }

  function appCalc(src) {
    expression = String(src == null ? '' : src).trim();
    renderCalc(true);
    var probe = appCalcProbe(expression);
    if (probe.ok) commitResult();
    return probe;
  }

  function appConvert(value, cat, from, to) {
    var config = UNITS[cat];
    if (!config) return NaN;
    if (cat === 'temperature') return fromCelsius(toCelsius(value, from), to);
    var fromUnit = config.units.filter(function (u) { return u.key === from; })[0];
    var toUnit = config.units.filter(function (u) { return u.key === to; })[0];
    if (!fromUnit || !toUnit) return NaN;
    return value * fromUnit.factor / toUnit.factor;
  }

  function appUnitApply(value, cat, from, to) {
    if (!UNITS[cat]) return false;
    unitCat = cat;
    if (unitCatSelect) unitCatSelect.value = cat;
    renderUnitOptions();
    if (from) unitFromSelect.value = from;
    if (to) unitToSelect.value = to;
    unitFrom.value = String(value);
    updateUnit();
    return true;
  }

  /* 模块公共接口：新增模块只通过这里读写本站能力，不去碰 app.js 的内部变量 */
  window.MOJ_APP = {
    store: store,
    toast: toast,
    formulas: function () { return window.MOJ_FORMULA_CATALOG ? window.MOJ_FORMULA_CATALOG.list() : FORMULAS.slice(); },
    math: prettyMath,
    fmt: calcFmt,
    calcProbe: appCalcProbe,
    calc: appCalc,
    convert: appConvert,
    unitApply: appUnitApply,
    navigate: function (tool) {
      var tab = $('.tab[data-tool="' + String(tool || '').replace(/"/g, '\\"') + '"]');
      if (!tab || tab.getAttribute('data-module-hidden') === '1') {
        toast('这个模块暂未启用');
        return false;
      }
      tab.click();
      return true;
    }
  };

  /* 深链接最后落地：等所有模块（词句镜、解题台等）都注册完再回填 */
  function applyDeepLink() {
    if (window.MOJ_QUICK && window.MOJ_QUICK.applyHash) window.MOJ_QUICK.applyHash();
  }
  if (document.readyState === 'complete') setTimeout(applyDeepLink, 0);
  else window.addEventListener('load', function () { setTimeout(applyDeepLink, 0); });
})();



/* ---------- 守中致通 → 巧传成范 返程条（M5D1 跨产品交接） ---------- */
(function initWorkbenchReturnBar() {
  function mount() {
    var params = new URLSearchParams(location.search || '');
    if (params.get('from') !== 'workbench') return;
    var returnUrl = params.get('return') || '';
    if (!returnUrl) return;
    var target;
    try { target = new URL(returnUrl, location.href); } catch (e) { return; }
    if (!/^(https?:|file:)$/.test(target.protocol)) return;
    if (location.protocol !== 'file:' && target.origin !== location.origin) return;

    var bar = document.createElement('div');
    bar.className = 'wb-return-bar';
    bar.setAttribute('data-wb-return', '1');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', '来自守中致通的返程');

    var label = document.createElement('span');
    label.className = 'wb-return-label';
    label.textContent = '来源：守中致通';
    bar.appendChild(label);

    var back = document.createElement('a');
    back.href = target.href;
    back.textContent = '← 返回守中致通';
    bar.appendChild(back);

    var task = params.get('task') || '';
    if (/^[A-Za-z0-9_-]{1,64}$/.test(task)) {
      var doneUrl = new URL(target.href);
      doneUrl.searchParams.set('taskDone', task);
      var done = document.createElement('a');
      done.className = 'wb-return-done';
      done.href = doneUrl.href;
      done.textContent = '练习完成，标记任务并返回';
      done.title = '回到守中致通后，把对应今日任务标记为完成';
      bar.appendChild(done);
    }

    var app = document.querySelector('.app');
    if (app) app.insertBefore(bar, app.firstChild);
    else document.body.insertBefore(bar, document.body.firstChild);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
