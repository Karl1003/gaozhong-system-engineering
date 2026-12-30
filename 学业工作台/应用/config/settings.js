/* ============================================================
   settings.js — 工作台设置中心（真实生效）
   版本：A1.4 / 2026-12-09
   ------------------------------------------------------------
   原则：面板里的每一项都在保存后落到真实页面；取消则回滚到上次已保存值。
   存储：localStorage['wb-settings-v1']
   入口：导航 [data-nav="settings"]，或 Ctrl/Cmd + ,
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'wb-settings-v1';
  var DEFAULTS = {
    // 外观
    base: 'coldlight', theme: 'auto', eye: 'soft',
    wallpaper: '', wallpaperOpacity: 0.14,
    // 阅读（全局默认；每个阅读面板可就地覆盖）
    zoom: 1, lineHeight: 1.72, density: 'normal', contentMax: 1180,
    rdSize: 16, rdLine: 1.72, rdMeasure: 72, rdContrast: 1,
    // 动效
    motion: true, micro: true, kinetic: true, parallax: true, cursor: true,
    // 布局
    railIcon: false, rightRail: false, startView: 'today', openMode: 'current',
    fontBody: 'noto-sans-sc', fontDisplay: 'noto-serif-sc', fontMono: 'jetbrains-mono',
    fontReading: 'noto-serif-sc', fontUi: 'inter', fontData: 'jetbrains-mono', fontAccent: 'lxgw-wenkai',
    // 通用
    taskMinutes: 15, showDock: true, showMethod: true, showStatus: true,
    // 声音：三层分开、默认安静；事件级 sfxEvents 先留键，首发界面只露总开关 / 音色套 / 总档位
    voice: '', voiceEn: '', voiceTemplate: 'xiaoxiao', voiceEnTemplate: 'ava', voiceRate: 1, duckOthers: true,
    sfx: false, sfxKit: 'auto', sfxLevel: 'mid', sfxEvents: {},
    bgm: false, bgmPick: 'auto', bgmTrack: 'auto', bgmLevel: 'low', bgmDuck: 'mute', bgmFlow: 'rotate'
  };
  /* 基底＝配色、材质与结构的完整底子；现役 core 只进设置网格，archived 仅兼容旧存储。 */
  /* 基底语义唯一源在 config/bases.js（window.WB_BASES）；这里只取用，不复制文案 */
  var BASES = (window.WB_BASES || []).map(function (b) {
    return { k: b.id, n: b.name, c: b.c, tier: b.tier || 'core', feature: b.feature || null, d: b.semantic, doc: b.doctrine, recipe: (b.recipe || []).slice() };
  });
  var ACTIVE_BASES = BASES.filter(function (b) { return b.tier === 'core'; });
  function baseOf(k) {
    for (var i = 0; i < BASES.length; i++) if (BASES[i].k === k) return BASES[i];
    return BASES[0] || { k: 'coldlight', n: '轨道控制', c: '#48d6b0', d: '', doc: '', recipe: [] };
  }
  /* 字体档位：id 与 config/fonts-catalog.json 对应；契约与 @font-face 在 config/fonts.css */
  var FONTS = {
    body: [['noto-sans-sc', '思源黑体 + DM Sans'], ['lxgw-neoxihei', '霞鹜新晰黑'], ['lxgw-wenkai', '霞鹜文楷'], ['inter', 'Inter'], ['ibm-plex-sans', 'IBM Plex Sans']],
    display: [['noto-serif-sc', '思源宋体 + Playfair'], ['smiley-sans', '得意黑'], ['lxgw-wenkai', '霞鹜文楷'], ['newsreader', 'Newsreader'], ['playfair-display', 'Playfair'], ['inter', 'Inter'], ['space-grotesk', 'Space Grotesk'], ['oswald', 'Oswald']],
    mono: [['jetbrains-mono', 'JetBrains Mono'], ['fira-code', 'Fira Code'], ['ibm-plex-mono', 'IBM Plex Mono'], ['space-grotesk', 'Space Grotesk']],
    reading: [['noto-serif-sc', '思源宋体 + Libre Baskerville'], ['libre-baskerville', 'Libre Baskerville'], ['source-serif-4', 'Source Serif 4'], ['newsreader', 'Newsreader'], ['lxgw-wenkai', '霞鹜文楷'], ['lxgw-neoxihei', '霞鹜新晰黑'], ['noto-sans-sc', '思源黑体']],
    ui: [['inter', 'Inter + 新晰黑'], ['lxgw-neoxihei', '霞鹜新晰黑'], ['dm-sans', 'DM Sans'], ['manrope', 'Manrope'], ['ibm-plex-sans', 'IBM Plex Sans'], ['noto-sans-sc', '思源黑体']],
    data: [['jetbrains-mono', 'JetBrains Mono'], ['space-grotesk', 'Space Grotesk'], ['bebas-neue', 'Bebas Neue'], ['fira-code', 'Fira Code'], ['ibm-plex-mono', 'IBM Plex Mono'], ['inter', 'Inter']],
    accent: [['lxgw-wenkai', '霞鹜文楷 + Cormorant'], ['cormorant-garamond', 'Cormorant'], ['playfair-display', 'Playfair'], ['smiley-sans', '得意黑'], ['bebas-neue', 'Bebas Neue'], ['noto-serif-sc', '思源宋体 + Playfair'], ['oswald', 'Oswald'], ['space-grotesk', 'Space Grotesk']]
  };
  function normalize(s) {
    var LEGACY = { ainative: 1, claude: 1, deepseek: 1, gpt: 1, gemini: 1 };
    if (Object.prototype.hasOwnProperty.call(LEGACY, s.base)) s.base = 'coldlight';
    ['skel', 'palette', 'noAiColor', 'accent'].forEach(function (k) { delete s[k]; });
    s.voiceRate = snapRate(s.voiceRate);
    if (!s.voiceTemplate) s.voiceTemplate = 'xiaoxiao';
    if (!s.voiceEnTemplate) s.voiceEnTemplate = 'ava';
    if (['std', 'soft', 'deep'].indexOf(s.eye) < 0) s.eye = 'soft';
    if (s.bgmTrack && BGM_LEGACY[s.bgmTrack]) s.bgmTrack = BGM_LEGACY[s.bgmTrack];
    if (s.bgmPick === 'classic' || s.bgmPick === 'classical') s.bgmPick = 'auto';
    if (s.bgmFlow !== 'loop') s.bgmFlow = 'rotate';
    for (var i = 0; i < BASES.length; i++) if (BASES[i].k === s.base) return s;
    s.base = 'coldlight';
    return s;
  }
  var VIEWS = [['today', '今日'], ['methods', '方法'], ['practice', '练习'], ['knowledge', '解行相应'], ['toolbox', '巧传成范'], ['status', '状态']];
  /* 声音：四档分段对应 20261218 音量曲线的 关 / 0.22·0.26 / 0.32·0.38 / 0.42·0.50 */
  var SOUND_LEVELS = [['off', '关'], ['low', '低'], ['mid', '中'], ['high', '高']];
  var SOUND_KITS = [['auto', '跟随基底'], ['coldlight', '轨道控制'], ['soviet', '苏维埃波']];
  var SFX_UI_CATS = [['select', '轻触'], ['confirm', '确认'], ['panel-open', '面板打开'], ['panel-close', '面板关闭'], ['complete', '完成'], ['alert', '告警'], ['nav', '导航']];
  var SFX_RECITE_CATS = [['open', '开页'], ['page', '翻页'], ['read', '背诵开始'], ['mark', '已背确认']];
  var VOICE_RATES = [['0.8', '0.8×'], ['1', '1×'], ['1.5', '1.5×'], ['2', '2×']];
  function snapRate(r) {
    r = Number(r) || 1;
    var best = 1, diff = Infinity;
    VOICE_RATES.forEach(function (p) { var v = +p[0]; var d = Math.abs(v - r); if (d <= diff) { diff = d; best = v; } });
    return best;
  }
  var BGM_LEGACY = {
    'coldlight-main-reading': 'coldlight-sector', 'coldlight-focus-practice': 'coldlight-pulse', 'coldlight-engineering-console': 'coldlight-data-packet',
    'classical-mozart-piano': 'classical-mozart-40', 'classical-ode': 'classical-beethoven-5', 'classical-elise': 'classical-canon',
    'classical-wagner-pilgrim': 'classical-wagner-valkyrie', 'classical-newworld': 'classical-swan', 'classical-spring': 'classical-nutcracker',
    'classical-radetzky': 'classical-beethoven-5', 'classical-dawn': 'classical-mozart-nacht',
    'soviet-moscow-nights': 'soviet-victory', 'soviet-sacred-war': 'soviet-stalingrad', 'soviet-kalinka': 'soviet-katyusha', 'soviet-red-army': 'soviet-army-march'
  };
  var bgmFilter = { base: 'all', cat: 'all', q: '' };
  var BGM_BASE_TABS = [['all', '全部基底'], ['coldlight', '轨道控制'], ['soviet', '苏维埃波']];
  var BGM_CAT_TABS = [['all', '全部类别'], ['ordinary', '普通 BGM'], ['recite', '必背配乐'], ['legacy', '旧版 / 短段']];
  function allBgmTracks() {
    return (window.WBSOUND && window.WBSOUND.bgm && window.WBSOUND.bgm.tracks) || [];
  }
  function bgmDurationText(s) {
    var n = Number(s);
    if (!isFinite(n) || n <= 0) return '';
    var sec = Math.round(n), m = Math.floor(sec / 60), r = sec % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function bgmMeta(t) {
    var label = String(t.label || t.id || '');
    var parts = label.split(/\s*·\s*/);
    var rawKind = parts.length > 2 ? parts[1] : '';
    var title = parts.length > 2 ? parts.slice(2).join(' · ') : label;
    var cat = 'ordinary';
    if (String(t.id).indexOf('recite-') === 0 || rawKind.indexOf('必背') >= 0) cat = 'recite';
    else if (rawKind.indexOf('旧版') >= 0 || t.id === 'soviet-march') cat = 'legacy';
    var composer = String(t.composer || '');
    if (composer === '—') composer = '';
    var performer = String(t.performer || '');
    var tags = Array.isArray(t.tags) ? t.tags.join(' ') : '';
    var scene = String(t.scene || '');
    var durationText = bgmDurationText(t.duration);
    var detail = [composer, performer, durationText].filter(Boolean).join(' · ');
    var baseName = baseOf(t.base).n;
    var catLabel = cat === 'recite' ? '必背配乐' : cat === 'legacy' ? '旧版 / 短段' : '普通 BGM';
    return {
      id: t.id, base: t.base, baseName: baseName, title: title,
      kind: rawKind || 'BGM', cat: cat, catLabel: catLabel,
      composer: composer, performer: performer, tags: tags, scene: scene, durationText: durationText,
      detail: detail, source: String(t.source || ''),
      search: [title, label, baseName, catLabel, composer, performer, tags, scene].join(' ').toLowerCase(),
      raw: t
    };
  }
  function bgmTrackById(id) {
    var list = allBgmTracks();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function bgmTracks() {
    return allBgmTracks().map(function (t) { return [t.id, t.label]; });
  }
  function bgmFiltered() {
    var q = String(bgmFilter.q || '').trim().toLowerCase();
    return allBgmTracks().map(bgmMeta).filter(function (t) {
      if (bgmFilter.base !== 'all' && t.base !== bgmFilter.base) return false;
      if (bgmFilter.cat !== 'all' && t.cat !== bgmFilter.cat) return false;
      if (q && t.search.indexOf(q) < 0) return false;
      return true;
    });
  }
  function bgmNowTitle() {
    if (!DRAFT) return '';
    if (DRAFT.bgmPick === 'manual') {
      var t = bgmTrackById(DRAFT.bgmTrack);
      return t ? bgmMeta(t).title : '尚未选择固定曲目';
    }
    return '跟随基底自动切曲';
  }
  function bgmFlowLabel() { return DRAFT && DRAFT.bgmFlow === 'loop' ? '单曲循环' : '播完轮播下一首'; }
  function bgmNowSub() {
    if (!DRAFT) return '';
    if (DRAFT.bgmPick === 'manual') {
      var t = bgmTrackById(DRAFT.bgmTrack);
      if (!t) return '在曲库点「选用」，或切回跟随基底';
      var m = bgmMeta(t);
      return m.baseName + ' · ' + bgmFlowLabel();
    }
    return bgmFlowLabel() + ' · 可在曲库点「选用」固定';
  }
  function bgmLibraryHtml() {
    var list = bgmFiltered();
    if (!list.length) return '<div class="wb-track-empty">没有匹配的曲目。清空搜索或切回「全部基底 / 全部类别」。</div>';
    return list.map(function (t) {
      var sel = DRAFT.bgmPick === 'manual' && DRAFT.bgmTrack === t.id;
      return '<article class="wb-track' + (sel ? ' on' : '') + '" data-track-id="' + t.id + '"' + (t.source ? ' title="来源：' + t.source + '"' : '') + '>' +
        '<div class="wb-track__meta">' +
          '<span class="wb-track__tag wb-track__tag--base ' + (t.base === 'soviet' ? 'is-soviet' : 'is-coldlight') + '">' + t.baseName + '</span>' +
          '<span class="wb-track__tag">' + t.catLabel + '</span>' +
          (t.scene ? '<span class="wb-track__tag">' + t.scene + '</span>' : '') +
        '</div>' +
        '<b class="wb-track__title">' + t.title + '</b>' +
        '<small class="wb-track__sub">' + (t.detail ? t.kind + ' · ' + t.detail : t.kind + (t.cat === 'legacy' ? ' · 仅手动试听' : '')) + '</small>' +
        '<div class="wb-track__acts">' +
          '<button class="wb-btn wb-track__preview" type="button" data-bgm-preview="' + t.id + '">▶ 试听</button>' +
          '<button class="wb-btn wb-track__pick' + (sel ? ' on' : '') + '" type="button" data-bgm-pick="' + t.id + '">' + (sel ? '✓ 已选' : '选用') + '</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  var S = load();
  var DRAFT = null;
  var root = null;
  var lastFocus = null;
  var previewRaf = 0;

  /* ---------- 存储与色值 ---------- */
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      var s = Object.assign({}, DEFAULTS, raw);
      /* 右栏是可选面板：默认收起，只有用户点顶栏 ◫ 才打开；一次性重置上一版自动打开的状态，之后完全听用户的 */
      if (raw.railChoiceV2 !== 1) { s.railChoiceV2 = 1; s.rightRail = false; s.railFloatV2 = 1; }
      /* 旧版右栏悬浮便签迁移兼容 */
      else if (!raw.railFloatV2) { s.rightRail = false; s.railFloatV2 = 1; }
      /* 旧版只有 xy-theme：首次迁移成明确昼/夜，之后只认 wb-settings-v1 */
      if (!raw.theme) {
        var legacy = null;
        try { legacy = localStorage.getItem('xy-theme'); } catch (e) {}
        if (legacy === 'dark') s.theme = 'night';
        else if (legacy === 'light') s.theme = 'day';
      }
      /* 旧设置里视差/指针默认是关的；一次性打开，之后仍可手动关 */
      if (Object.keys(raw).length && raw.fxTuned !== 1) {
        s.parallax = true; s.cursor = true; s.fxTuned = 1;
        persist(s);
      }
      /* 旧朗读音色/语速键仅作存档兼容（2026-12-27 朗读功能已下掉，不再有朗读引擎读取） */
      if (raw.voice === undefined || raw.voiceEn === undefined || raw.voiceRate === undefined) {
        try {
          if (raw.voice === undefined) s.voice = localStorage.getItem('wb-voice-v1') || '';
          if (raw.voiceEn === undefined) s.voiceEn = localStorage.getItem('wb-voice-en-v1') || '';
          if (raw.voiceRate === undefined) s.voiceRate = Number(localStorage.getItem('wb-voice-rate-v1')) || 1;
        } catch (e) {}
      }
      /* 旧版默认把本机机械音排在前面；首次升级改用自然声音模板，已有明确选择仍保留 */
      if (raw.voiceTemplate === undefined) {
        if (/Huihui|Kangkang|Yaoyao/i.test(String(s.voice || ''))) s.voice = '';
      }
      if (raw.voiceEnTemplate === undefined) {
        if (/Huihui|Kangkang|Yaoyao/i.test(String(s.voiceEn || ''))) s.voiceEn = '';
      }
      return normalize(s);
    } catch (e) { return normalize(Object.assign({}, DEFAULTS)); }
  }
  function persist(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function autoTheme() { var h = new Date().getHours(); return (h >= 19 || h < 7) ? 'night' : 'day'; }
  function resolveTheme(t) { return (!t || t === 'auto') ? autoTheme() : t; }

  function hexToRgb(hex) {
    var m = String(hex || '').trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) return null;
    return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length === 1 ? '0' + s : s;
    }).join('');
  }
  function mix(a, b, t) {
    var x = hexToRgb(a), y = hexToRgb(b);
    if (!x || !y) return a;
    return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
  }
  function alpha(hex, a) {
    var c = hexToRgb(hex);
    if (!c) return 'transparent';
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  function relLum(rgb) {
    var a = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  function contrastRatio(a, b) {
    if (!a || !b) return 21;
    var l1 = relLum(a), l2 = relLum(b);
    if (l1 < l2) { var t = l1; l1 = l2; l2 = t; }
    return (l1 + 0.05) / (l2 + 0.05);
  }
  /* 弱文字向正文色靠，直到达到 4.5:1（R34） */
  function readable(fg, bg, tx, min) {
    var f = hexToRgb(fg), b = hexToRgb(bg), t = hexToRgb(tx);
    if (!f || !b || !t) return fg;
    for (var k = 0; k <= 0.85; k += 0.08) {
      var c = rgbToHex([f[0] + (t[0] - f[0]) * k, f[1] + (t[1] - f[1]) * k, f[2] + (t[2] - f[2]) * k]);
      if (contrastRatio(hexToRgb(c), b) >= (min || 4.5)) return c;
    }
    return fg;
  }

  /* ---------- 应用 ---------- */
  function apply(s, opts) {
    opts = opts || {};
    var html = document.documentElement, body = document.body;
    var app = document.querySelector('.app');
    var night = resolveTheme(s.theme) === 'night';
    var TOKENS = ['--bg', '--panel', '--tx', '--tx2', '--tx3', '--line', '--acc', '--acc2', '--on', '--r'];
    /* 先摘掉上一轮写下的内联令牌，否则切基底时读到的是旧值 */
    [html, body, app].forEach(function (h) {
      if (!h) return;
      TOKENS.forEach(function (k) { h.style.removeProperty(k); });
    });

    if (app) {
      app.setAttribute('data-base', s.base);
      app.setAttribute('data-theme', night ? 'night' : 'day');
      app.setAttribute('data-inc', [s.micro ? 'micro' : '', s.kinetic ? 'kinetic' : '', s.parallax ? 'parallax' : ''].filter(Boolean).join(' '));
      app.setAttribute('data-eye', s.eye || 'soft');
    }
    html.setAttribute('data-base', s.base);
    html.setAttribute('data-font-body', s.fontBody || 'noto-sans-sc');
    html.setAttribute('data-font-display', s.fontDisplay || 'noto-serif-sc');
    html.setAttribute('data-font-mono', s.fontMono || 'jetbrains-mono');
    html.setAttribute('data-font-reading', s.fontReading || 'noto-serif-sc');
    html.setAttribute('data-font-ui', s.fontUi || 'inter');
    html.setAttribute('data-font-data', s.fontData || 'jetbrains-mono');
    html.setAttribute('data-font-accent', s.fontAccent || 'lxgw-wenkai');
    html.setAttribute('data-theme', night ? 'night' : 'day');
    html.setAttribute('data-eye', s.eye || 'soft');
    html.setAttribute('data-inc', [s.micro ? 'micro' : '', s.kinetic ? 'kinetic' : '', s.parallax ? 'parallax' : ''].filter(Boolean).join(' '));
    body.dataset.wbBase = s.base;
    body.dataset.theme = night ? 'dark' : 'light';
    try {
      localStorage.setItem('wb-lab-base-v1', s.base === 'soviet' ? 'soviet' : 'coldlight');
      localStorage.setItem('wb-lab-theme-v1', night ? 'night' : 'day');
    } catch (e) {}
    if (!opts.preview && opts.syncLegacy) {
      try { localStorage.setItem('xy-theme', body.dataset.theme); localStorage.setItem('dsh-theme', body.dataset.theme); } catch (e) {}
    }

    /* 派生次级面，保证基底换色后没有「旧色残留」；写到 html 让设置面板也同色 */
    if (app) {
      var cs = getComputedStyle(app);
      var bg = cs.getPropertyValue('--bg').trim();
      var panel = cs.getPropertyValue('--panel').trim();
      var line = cs.getPropertyValue('--line').trim();
      var tx = cs.getPropertyValue('--tx').trim();
      var tx2 = cs.getPropertyValue('--tx2').trim();
      var tx3 = cs.getPropertyValue('--tx3').trim();
      /* 基底令牌同步到 body：设置面板、吐司、抽屉在 .app 之外，必须同色 */
      TOKENS.forEach(function (k) {
        var v = cs.getPropertyValue(k).trim();
        if (v) body.style.setProperty(k, v);
      });
      /* 次级/弱文字按 R34 抬到 4.5:1；同时对比卡片面和页面底，避免白卡达标、灰底不达标 */
      var safe2 = readable(tx2, panel, tx, 4.5);
      safe2 = readable(safe2, bg, tx, 4.5);
      var safe3 = readable(tx3, panel, tx, 4.5);
      safe3 = readable(safe3, bg, tx, 4.5);
      [html, body, app].forEach(function (h) {
        h.style.setProperty('--tx2', safe2);
        h.style.setProperty('--tx3', safe3);
      });
      var holders2 = [html, body, app];
      if (hexToRgb(bg) && hexToRgb(tx)) {
        holders2.forEach(function (h) {
          h.style.setProperty('--bg2', mix(bg, tx, night ? 0.07 : 0.035));
          h.style.setProperty('--panel2', mix(panel, tx, night ? 0.08 : 0.03));
        });
      }
      if (hexToRgb(line) && hexToRgb(tx)) holders2.forEach(function (h) { h.style.setProperty('--line2', mix(line, tx, 0.28)); });
    }

    /* 基底即完整配色：清掉旧版自定义强调色残留的内联令牌 */
    [html, body, app].forEach(function (h) {
      if (!h) return;
      ['--acc', '--acc2', '--accent', '--accent-ink', '--brand', '--clay', '--clay-strong', '--clay-ink', '--clay-weak', '--on'].forEach(function (k) { h.style.removeProperty(k); });
    });
    if (!opts.noEvent) { try { window.dispatchEvent(new CustomEvent('wb:apply', { detail: { preview: !!opts.preview } })); } catch (e) {} }

    /* 阅读全局默认：就地阅读条读这组令牌，面板内覆盖只写面板自己 */
    [html, body].forEach(function (h) {
      h.style.setProperty('--rd-size', (s.rdSize || 16) + 'px');
      h.style.setProperty('--rd-line', String(s.rdLine || 1.72));
      h.style.setProperty('--rd-measure', String(s.rdMeasure || 72));
      h.style.setProperty('--rd-contrast', String(s.rdContrast || 1));
    });

    /* 阅读 */
    var main = document.querySelector('.main');
    if (main) main.style.zoom = String(s.zoom || 1);
    html.style.setProperty('--wb-content-max', s.contentMax ? s.contentMax + 'px' : 'none');
    body.classList.toggle('wb-compact', s.density === 'compact');
    body.classList.toggle('wb-loose', s.density === 'loose');

    /* 壁纸 */
    if (s.wallpaper) {
      body.classList.add('wp');
      body.style.setProperty('--wp-img', 'url("' + String(s.wallpaper).replace(/"/g, '') + '")');
      body.style.setProperty('--wp-op', String(s.wallpaperOpacity == null ? 0.14 : s.wallpaperOpacity));
    } else {
      body.classList.remove('wp');
      body.style.removeProperty('--wp-img');
      body.style.removeProperty('--wp-op');
    }

    /* 动效：三个开关必须各自落到真实类名，不能只改 data-inc */
    body.classList.toggle('no-motion', !s.motion);
    html.classList.toggle('fx-off', !s.motion);
    body.classList.toggle('wb-micro', !!s.motion && !!s.micro);
    body.classList.toggle('wb-kinetic', !!s.motion && !!s.kinetic);
    body.classList.toggle('wb-parallax', !!s.motion && !!s.parallax);
    body.classList.add('wb-reading');
    if (!s.motion) body.classList.remove('is-scrolled');
    if (!s.parallax) {
      body.style.removeProperty('--px');
      body.style.removeProperty('--py');
    }

    /* 阅读行高要压过组件里写死的 line-height */
    html.style.setProperty('--reading-lh', String(s.lineHeight || 1.72));

    /* 布局：侧栏只有紧凑态；图标态在此基础上再去掉文字 */
    body.classList.add('rail-compact');
    body.classList.toggle('rail-icon', !!s.railIcon);
    body.classList.toggle('no-right', s.rightRail === false);

    /* 今日页版块显隐 */
    
    /* 声音：提示音与 BGM 挂到 html，素材入库后由播放层读同一份；旧朗读键仅保留存档镜像（2026-12-27 朗读功能已下掉） */
    try {
      localStorage.setItem('wb-voice-v1', s.voice || '');
      localStorage.setItem('wb-voice-en-v1', s.voiceEn || '');
      localStorage.setItem('wb-voice-tpl-v1', s.voiceTemplate || 'xiaoxiao');
      localStorage.setItem('wb-voice-en-tpl-v1', s.voiceEnTemplate || 'ava');
      localStorage.setItem('wb-voice-rate-v1', String(s.voiceRate || 1));
    } catch (e) {}
    html.setAttribute('data-voice-rate', String(s.voiceRate || 1));
    html.setAttribute('data-sfx', s.sfx ? ((s.sfxKit || 'auto') + ':' + (s.sfxLevel || 'mid')) : 'off');
    html.setAttribute('data-bgm', s.bgm ? ((s.bgmPick || 'auto') + ':' + (s.bgmTrack || 'auto') + ':' + (s.bgmLevel || 'low')) : 'off');
    html.setAttribute('data-sound-duck', s.duckOthers === false ? 'off' : 'on');

    /* 光标：精确指针且未关闭特效时保留跟手准星（减弱动态下只保留静态随动，不消失） */
    var cursorOn = false;
    try {
      cursorOn = s.cursor !== false && !/[?&]fx=0(&|$)/.test(location.search) &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    } catch (e) { cursorOn = false; }
    setCursor(cursorOn);
    refreshMotion();

    window.__WB_APPLIED = {
      base: s.base, theme: night ? 'night' : 'day',
      inc: ['micro', 'kinetic'].filter(function (k) { return s[k]; }).concat([s.parallax ? 'parallax' : '']).filter(Boolean)
    };
    if (opts.announce && typeof window.toast === 'function') {
      window.toast('设置已保存并生效');
    }
  }

  /* 顶栏 ☾/☀ 与设置「昼/夜」共用这一个入口 */
  function toggleTheme() {
    var night = resolveTheme(S.theme) === 'night';
    S = Object.assign({}, S, { theme: night ? 'day' : 'night' });
    persist(S);
    apply(S, { syncLegacy: true });
    if (DRAFT && root && root.classList.contains('open')) {
      DRAFT.theme = S.theme;
      paintDraft();
    }
    if (typeof window.toast === 'function') window.toast(night ? '已切到昼间' : '已切到夜间');
  }

  /* ---------- 自定义光标 ---------- */
  var cursorEl = null, cursorBound = false;
  function setCursor(on) {
    if (!cursorEl) {
      cursorEl = document.createElement('div');
      cursorEl.className = 'ui-cursor';
      cursorEl.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cursorEl);
    }
    cursorEl.classList.toggle('on', !!on);
    document.documentElement.classList.toggle('wb-cursor-on', !!on);
    if (on && !cursorBound) {
      cursorBound = true;
      document.addEventListener('pointermove', function (e) {
        cursorEl.style.left = e.clientX + 'px';
        cursorEl.style.top = e.clientY + 'px';
        document.documentElement.style.setProperty('--mx', e.clientX + 'px');
        document.documentElement.style.setProperty('--my', e.clientY + 'px');
        var hit = e.target.closest && e.target.closest('a,button,[data-cursor],input,select,textarea');
        cursorEl.classList.toggle('grow', !!hit);
      }, { passive: true });
    }
  }

  /* ---------- Z 轴：三层平面 + 滚动层级 + 进场编排 ---------- */
  function stagger() {
    if (!document.body.classList.contains('wb-kinetic')) return;
    var lists = [
      '#view .page > *', '#view .page .overview-grid > *', '#view .page .stack > *',
      '#view .page .card-grid > *', '#view .page .pin-grid > *',
      '#view .page .kn-node', '#view .page .sv-item', '#view .page .card',
      '#view .page .pin-tile', '#view .page .method-card', '#view .page .tool-card',
      '#view .page .board-card', '#rightRail .card'
    ];
    var seen = [];
    lists.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el, i) {
        if (seen.indexOf(el) >= 0) return;
        seen.push(el);
        if (!el.classList.contains('wb-reveal')) {
          el.classList.add('wb-reveal');
          el.style.setProperty('--wb-i', String(Math.min(i, 7)));
        }
      });
    });
  }
  function refreshMotion() {
    if (document.body.classList.contains('wb-kinetic')) stagger();
  }
  function initDepth() {
    if (!document.body.dataset.depthReady) {
      document.body.dataset.depthReady = '1';
      var onScroll = function () {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var sy = Math.max(0, Math.min(1, window.scrollY / max));
        document.body.style.setProperty('--sy', sy.toFixed(4));
        document.body.classList.toggle('is-scrolled', window.scrollY > 8);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
    decorateHero();
    bindHeroPointer();
    stagger();
  }

  function decorateHero() {
    document.querySelectorAll('.overview-hero, .hero').forEach(function (hero) {
      if (hero.dataset.depth === '1') return;
      hero.dataset.depth = '1';
      var box = document.createElement('div');
      box.className = 'wb-depth';
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = '<span class="wb-plane wb-plane--grid"></span><span class="wb-plane wb-plane--bloom"></span><span class="wb-plane wb-plane--ticks"></span>';
      hero.insertBefore(box, hero.firstChild);
    });
  }

  function bindHeroPointer() {
    if (document.body.dataset.heroPointer === '1') return;
    document.body.dataset.heroPointer = '1';
    var raf = 0, nx = 0, ny = 0;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    document.addEventListener('pointermove', function (e) {
      /* 只给精确指针；聚光坐标始终跟手（减弱动态也保留静态光斑）；视差与 rAF 才受减弱动态/开关管 */
      if (!fine.matches) return;
      document.documentElement.style.setProperty('--mx', e.clientX + 'px');
      document.documentElement.style.setProperty('--my', e.clientY + 'px');
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!document.body.classList.contains('wb-parallax')) return;
      nx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      ny = e.clientY / Math.max(1, window.innerHeight) - 0.5;
      if (!raf) raf = requestAnimationFrame(function () {
        raf = 0;
        document.body.style.setProperty('--px', nx.toFixed(3));
        document.body.style.setProperty('--py', ny.toFixed(3));
      });
    }, { passive: true });
    var reset = function () {
      document.body.style.setProperty('--px', '0');
      document.body.style.setProperty('--py', '0');
    };
    document.addEventListener('pointerleave', reset);
    window.addEventListener('blur', reset);
  }

  
  /* ---------- 面板 ---------- */
  var PANES = [
    ['appearance', '外观', '◐'], ['reading', '阅读', 'A'], ['motion', '动效', '≈'], ['sound', '声音', '♪'],
    ['general', '通用', '⌘']
  ];
    PANES.push(['data', '数据', '⤓'], ['about', '关于', 'i']);

  function buildUI() {
    var wrap = document.createElement('div');
    wrap.className = 'wb-set';
    wrap.id = 'wbSet';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML =
      '<div class="wb-set__scrim" data-close="1"></div>' +
      '<section class="wb-set__sheet" role="dialog" aria-modal="true" aria-labelledby="wbSetTitle">' +
        '<header class="wb-set__head">' +
          '<div class="wb-set__title"><span class="k">WORKBENCH / SETTINGS</span><h2 id="wbSetTitle">设置</h2></div>' +
          '<div class="wb-set__meta" id="wbSetMeta"></div>' +
          '<button class="wb-set__x" data-close="1" title="关闭（Esc）">✕</button>' +
        '</header>' +
        '<div class="wb-set__body">' +
          '<nav class="wb-set__nav" id="wbSetNav">' +
            PANES.map(function (p, i) {
              return '<button data-pane="' + p[0] + '" class="' + (i === 0 ? 'on' : '') + '"><i>' + p[2] + '</i>' + p[1] + '</button>';
            }).join('') +
          '</nav>' +
          '<div class="wb-set__panes" id="wbSetPanes"></div>' +
        '</div>' +
        '<footer class="wb-set__foot">' +
          '<span class="wb-dirty" id="wbDirty">未改动</span>' +
          '<span class="wb-set__hint">Esc 关闭并保留当前预览 · Ctrl/⌘ + , 打开</span>' +
          '<span class="sp"></span>' +
          '<button class="wb-btn" id="wbReset">恢复默认</button>' +
          '<button class="wb-btn" id="wbCancel" data-close="1">关闭</button>' +
          '<button class="wb-btn wb-btn--pri" id="wbSave">保存并应用</button>' +
        '</footer>' +
      '</section>';
    document.body.appendChild(wrap);
    root = wrap;

    document.getElementById('wbSetPanes').innerHTML = panesHTML();
    bindUI();
    refreshMeta();
  }

  function baseDocHtml(k) {
    var b = baseOf(k);
    var archived = b.tier === 'archived'
      ? '<p class="wb-base-archived">已归档：仅兼容旧配置；其表格或阅读特征已拆到对应局部位置。</p>'
      : '';
    return '<div class="wb-base-doc" id="wbBaseDoc">' +
      '<b>' + b.n + ' · ' + b.d + '</b>' + archived +
      '<p>' + b.doc + '</p>' +
      recipeHtml(b) +
      '</div>';
  }
  /* 配方：风格名、占比、分工三栏，占比合计 100，是这一套基底的合成比例 */
  function recipeHtml(b) {
    var list = b.recipe || [];
    if (!list.length) return '';
    var sum = list.reduce(function (s, x) { return s + (x.share || 0); }, 0);
    return '<table class="wb-recipe"><thead><tr><th>风格</th><th>占比</th><th>分工</th></tr></thead><tbody>' +
      list.map(function (x) {
        return '<tr><td>' + x.style + '</td><td>' + x.share + '%</td><td>' + x.role + '</td></tr>';
      }).join('') +
      '</tbody><tfoot><tr><td>合计</td><td>' + sum + '%</td><td>四种风格合成一套基底</td></tr></tfoot></table>';
  }
  function baseIcon(k) {
    if (k === 'soviet') {
      return '<i class="wb-base-ic" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M16 2.6l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7-6.2 3.7 1.6-7L6 9.9l7.1-.7z" fill="currentColor"/><path d="M8 26.6h16M11 29.4h10" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg></i>';
    }
    return '<i class="wb-base-ic" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="16" cy="16" r="10.2"/><circle cx="16" cy="16" r="5.4" opacity=".72"/><path d="M16 2v6M16 24v6M2 16h6M24 16h6"/><circle cx="16" cy="16" r="1.8" fill="currentColor" stroke="none"/></svg></i>';
  }
  function panesHTML() {
    if (!DRAFT) DRAFT = normalize(Object.assign({}, S));
    return '' +
    pane('appearance',
      '<h3>外观</h3><p class="d">基底给配色、材质与结构；选中即整套生效。</p>' +
      row('基底', '现役两套完整基底；归档旧配置仅保留兼容，不供新选。',
        '<div class="wb-bases" id="wbBases">' + ACTIVE_BASES.map(function (b) {
          return '<button class="wb-base" data-base="' + b.k + '"><b style="background:' + b.c + '"></b>' + baseIcon(b.k) + '<span>' + b.n + '</span><small>' + b.d + '</small></button>';
        }).join('') + '</div>', true) +
      baseDocHtml(DRAFT.base) +
      row('明暗', '与顶栏 ☾/☀ 同一套状态：在这里改，顶栏图标立刻跟着变；选「自动」时按 19:00–7:00 判夜。',
        seg('theme', [['auto', '自动'], ['day', '昼'], ['night', '夜']])) +
      row('护眼组合', '借鉴设备级护眼、不靠整屏灰雾：①白点封顶（亮面、纸面、输入面按档压亮）②去毛玻璃减透明（顶栏与浮层改实底）③中心清晰、四周径向收光 ④压低网格/高光/霓虹与红旗金饰峰值 ⑤夜间深底控白 ⑥辅助文字对比度钳制 ≥4.5:1，并跟随系统「减少透明度」偏好。薄纱仅留极轻基底同温收边，不改色相。三档：标准 → 柔和（默认）→ 深柔。',
        seg('eye', [['std', '标准'], ['soft', '柔和'], ['deep', '深柔']])) +
      row('正文字体', '自托管 woff2，断网也能显示一致；中文按区段分片，缺字回退系统栈。默认中文思源黑体 + 英文 DM Sans。', 
        seg('fontBody', FONTS.body)) +
      row('标题字体', '只作用于标题与眉标。默认中文思源宋体 + 英文 Playfair Display；苏维埃大字可取得意黑。', seg('fontDisplay', FONTS.display)) +
      row('等宽字体', '代码、公式、数字表用这一档；Fira Code 带连字。', seg('fontMono', FONTS.mono)) +
      '<details class="set-font-roles"><summary>分场景字体 · 阅读 / 界面 / 数据 / 引文</summary><p class="d">不同场景用不同字族；这里只定全局默认。具体卡片、标题、段落、表格可就地改，改哪块只作用哪块，自动记住。</p>' +
        row('阅读字体', '长文、教材、古诗文与现代文阅读；默认中文思源宋体 + 英文 Libre Baskerville。', seg('fontReading', FONTS.reading)) +
        row('界面字体', '侧栏、导航、标签、按钮与表单；默认英文 Inter + 中文霞鹜新晰黑。', seg('fontUi', FONTS.ui)) +
        row('数据字体', '数字、编号、指标、表格与大号计数；默认 JetBrains Mono，可换 Bebas Neue 大数字。', seg('fontData', FONTS.data)) +
        row('引文字体', '眉标、引文、古诗文题引与主题口号；默认英文 Cormorant Garamond + 中文霞鹜文楷。', seg('fontAccent', FONTS.accent)) +
      '</details>' +
      row('壁纸', '只做背景，不压正文；透明度 4%–30%。请填可访问的图片 URL 或站内相对路径（如 assets/壁纸.jpg），留空关闭。',
        '<input type="text" id="wbWallpaper" placeholder="图片 URL 或站内相对路径，留空关闭" style="min-width:260px">') +
      row('壁纸透明度', '默认 14%。壁纸会自动降低亮度与饱和度并叠一层主题中性遮罩，避免干扰正文。',
        '<input type="range" id="wbWpOp" min="4" max="30" step="1"><span id="wbWpOpVal" style="font:11px var(--mono,monospace);color:var(--tx3)"></span>')
    ) +
    pane('reading',
      '<h3>阅读</h3><p class="d">解决「字小、行挤、太宽看不下去」。缩放作用于内容区，侧栏不动。</p>' +
      row('内容缩放', '90%–116%，整块内容等比缩放。', seg('zoom', [['0.9', '90%'], ['1', '100%'], ['1.08', '108%'], ['1.16', '116%']])) +
      row('行高', '正文、表格、注释同步。', seg('lineHeight', [['1.55', '紧凑'], ['1.72', '标准'], ['1.9', '宽松']])) +
      row('密度', '只改间距，不改字号。', seg('density', [['compact', '紧凑'], ['normal', '标准'], ['loose', '宽松']])) +
      row('内容宽度', '宽屏阅读别拉太满。', seg('contentMax', [['980', '窄 980'], ['1180', '中 1180'], ['1360', '宽 1360'], ['0', '通栏']])) +
      row('正文字号', '只作全局默认；教材、长文、代码面板里可就地改，就地改的只作用于该面板。', seg('rdSize', [['14', '14'], ['15', '15'], ['16', '16'], ['17', '17'], ['18', '18']])) +
      row('正文行距', '同上，全局默认。', seg('rdLine', [['1.55', '紧凑'], ['1.72', '标准'], ['1.95', '宽松']])) +
      row('正文行宽', '每行多少字。', seg('rdMeasure', [['56', '窄 56'], ['72', '中 72'], ['96', '宽 96']])) +
      row('正文字重对比', '加强会把次要文字提到正文色。', seg('rdContrast', [['1', '标准'], ['2', '加强']]))
    ) +
    pane('motion',
      '<h3>动效</h3><p class="d">总开关关掉后，全部动效退化为状态切换；功能不受影响。系统「减弱动态效果」优先。</p>' +
      row('动效总开关', '关掉即全站静止。', sw('motion')) +
      row('微交互', '卡片上浮 6px，按钮上浮 2px；只在鼠标悬停时发生。', sw('micro')) +
      row('进场编排', '进入视口逐条上浮，间隔 42ms；同一页操作不重播。', sw('kinetic')) +
      row('视差', '指针与滚动驱动三层平面；门厅文字、统计再分前后景。', sw('parallax')) +
      ''
    ) +
    pane('sound',
      '<h3>声音</h3><p class="d">先看当前背景音乐与规则；要换曲再展开曲库，不让一长串曲目压住开关。</p>' +
      '<div class="wb-sound-group">背景音乐</div>' +
      '<div class="wb-sound-hero" id="wbBgmHero">' +
        '<div class="wb-sound-hero__main">' +
          '<span class="wb-sound-kicker">BGM / 当前方案 <em class="wb-sound-state" id="wbBgmState"></em></span>' +
          '<b id="wbBgmNow">' + bgmNowTitle() + '</b>' +
          '<small id="wbBgmNowSub">' + bgmNowSub() + '</small>' +
        '</div>' +
        '<div class="wb-sound-hero__acts">' +
          '<button class="wb-btn" type="button" id="wbBgmTry">▶ 试听当前</button>' +
          '<button class="wb-btn" type="button" id="wbBgmPickOpen">挑曲目</button>' +
        '</div>' +
      '</div>' +
      '<div class="wb-sound-rules">' +
        row('背景音乐', '关闭后不加载曲目，也不占资源。', sw('bgm')) +
        row('选曲方式', '跟随基底自动匹配；手动固定后从曲库选用。', seg('bgmPick', [['auto', '跟随基底'], ['manual', '手动固定']])) +
        row('播完衔接', '轮播会接同基底下一首；循环只放当前这首。', seg('bgmFlow', [['rotate', '轮播下一首'], ['loop', '单曲循环']])) +
        row('音量', '按环境调总音量。', seg('bgmLevel', SOUND_LEVELS)) +
      '</div>' +
      '<details class="wb-sound-lib" id="wbBgmLib">' +
        '<summary><span class="wb-sound-lib__title">全部曲库</span><span class="wb-sound-count">' + allBgmTracks().length + ' 首</span><small>按需展开：筛选 · 搜曲名 · 试听 · 选用</small></summary>' +
        '<div class="wb-sound-lib__body">' +
          '<div class="wb-bgm-toolbar">' +
            '<div class="wb-bgm-chips" id="wbBgmBaseTabs" role="group" aria-label="按基底筛选">' + BGM_BASE_TABS.map(function (t) {
              return '<button class="wb-chip' + (bgmFilter.base === t[0] ? ' on' : '') + '" type="button" data-bgm-filter-base="' + t[0] + '">' + t[1] + '</button>';
            }).join('') + '</div>' +
            '<div class="wb-bgm-chips" id="wbBgmCatTabs" role="group" aria-label="按类别筛选">' + BGM_CAT_TABS.map(function (t) {
              return '<button class="wb-chip' + (bgmFilter.cat === t[0] ? ' on' : '') + '" type="button" data-bgm-filter-cat="' + t[0] + '">' + t[1] + '</button>';
            }).join('') + '</div>' +
            '<label class="wb-bgm-search"><span>⌕</span><input type="search" id="wbBgmSearch" placeholder="搜曲名 / 作曲家 / 演奏者 / 标签 / 场景" autocomplete="off" aria-label="搜索曲库"><span class="wb-bgm-count" id="wbBgmCount">' + bgmFiltered().length + ' / ' + allBgmTracks().length + '</span></label>' +
          '</div>' +
          '<div class="wb-track-grid" id="wbBgmList">' + bgmLibraryHtml() + '</div>' +
        '</div>' +
      '</details>' +
      '<div class="wb-actions-row"><button class="wb-btn" type="button" id="wbSoundReset">只恢复声音默认</button></div>' +
      '<div class="wb-sound-group">界面提示音</div>' +
      row('提示音', '', sw('sfx') + '<button class="wb-btn" type="button" id="wbSfxTry">▶ 试听</button>') +
      row('音色套', '', seg('sfxKit', SOUND_KITS)) +
      row('总档位', '', seg('sfxLevel', SOUND_LEVELS)) +
      '<div class="wb-sound-group">提示音试听</div>' +
      '<div class="wb-actions-row" id="wbSfxBoard">' + SFX_UI_CATS.map(function (c) {
        return '<button class="wb-btn" type="button" data-sfx-cat="' + c[0] + '">▶ ' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="wb-actions-row" id="wbReciteBoard">' + SFX_RECITE_CATS.map(function (c) {
        return '<button class="wb-btn" type="button" data-sfx-recite="' + c[0] + '">▶ ' + c[1] + '</button>';
      }).join('') + '</div>'
    ) +
        pane('general',
      '<h3>通用</h3><p class="d">软件层面的日常行为都在这里：启动进入哪一页、界面语言、助手记忆、窗口与后台、通知与数据备份。侧栏、右栏便签、总览面板与任务时长都在各自页面或顶栏就地改，不再放进设置页。</p>' +
      row('启动时打开', '下次打开工作台直接进入这一页；日常临时切换仍点左侧导航。', '<select id="wbStartView">' + VIEWS.map(function (v) {
        return '<option value="' + v[0] + '">' + v[1] + '</option>';
      }).join('') + '</select>') +
      row('默认打开方式', '工具、实验室与学科入口默认怎么打开；每个入口仍可临时选另一种。', '<select id="wbOpenMode"><option value="current">当前页打开</option><option value="new">新窗口打开</option></select>') +
      row('界面语言', '当前版本只提供简体中文，选择器保留为后续多语言入口。', '<span class="wb-tag" style="font:11px var(--mono,monospace);color:var(--tx3)">简体中文（中国）· 固定</span>') +
      row('新手引导', '第一次打开会自动出现，教你认识主架构与各板块；随时可跳过或按 Esc 退出。这里可以随时重看，网页版同样可用。', '<div class="wb-actions-row"><button class="wb-btn" type="button" data-action="open-onboarding">从头看架构</button><button class="wb-btn" type="button" data-action="open-onboarding-current">看当前板块</button></div>') +
      '<div class="wb-sound-group">助手记忆</div>' +
      '<div class="wb-assist-mem" id="wbAssistMemBox"></div>' +
      '<div class="wb-note">设置只作用于本机浏览器（localStorage）。换机器或换浏览器可到「数据」页导出配置带走；任务、笔记等学习数据请用桌面版的备份。</div>' +
      (window.WBDesktop ? softwareSection() : '')
    ) +
    pane('data',
      '<h3>数据</h3><p class="d">配置只在本地；导出的是一个 JSON，可带到别的机器。</p>' +
      '<dl class="wb-kv"><dt>配置键</dt><dd>wb-settings-v1</dd><dt>本机占用</dt><dd id="wbUsage">—</dd><dt>已保存基底</dt><dd id="wbSavedBase">—</dd></dl>' +
      '<div class="wb-actions-row">' +
        '<button class="wb-btn" id="wbExport">导出配置 JSON</button>' +
        '<button class="wb-btn" id="wbImportBtn">导入配置</button>' +
        '<input type="file" id="wbImport" accept=".json,application/json" style="display:none">' +
        '<button class="wb-btn wb-btn--danger" id="wbWipe">清空本机配置</button>' +
      '</div>' +
      '<div class="wb-note">清空只删设置，不动任务、笔记与知识库内容。</div>'
    ) +
    pane('about',
      '<h3>关于</h3><p class="d">当前运行状态，用于排查「看起来没生效」的问题。</p>' +
      '<dl class="wb-kv">' +
        '<dt>产品版本</dt><dd>' + (window.APP_VERSION || '—') + '</dd>' +
        '<dt>样式库</dt><dd>A1.4 · bases + depth + increments</dd>' +
        '<dt>当前基底</dt><dd id="wbAbBase">—</dd>' +
        '<dt>当前明暗</dt><dd id="wbAbTheme">—</dd>' +
        '<dt>当前增量</dt><dd id="wbAbInc">—</dd>' +
        '<dt>内容缩放</dt><dd id="wbAbZoom">—</dd>' +
      '</dl>' +
      '<div class="wb-note">若某项改了没变化：先确认已点「保存并应用」（底部圆点变琥珀即未保存）；再看本页「当前基底」是否与所选一致。</div>' +
      '<div class="wb-actions-row"><button class="wb-btn" id="wbDiag">打印诊断到控制台</button></div>'
    );
  }

  function softwareSection() {
    return '<div class="wb-sound-group" id="wbDeskSection">桌面软件 · 窗口与后台</div>' +
      row('关闭窗口时', '开启后关闭主窗口只收进系统托盘，学习计时、到期检查与背景音乐继续在后台运行；从托盘菜单「退出」才完全结束。',
        '<span class="wb-sw"><input type="checkbox" data-dpref="closeToTray"><i></i></span>') +
      row('开机自启', '随 Windows 登录静默启动到托盘；关闭后不写入启动项。',
        '<span class="wb-sw"><input type="checkbox" data-dpref="autoStart"><i></i></span>') +
      row('到期通知', '后台发现到期卡片时发系统通知；主窗口正在前台时不打扰。',
        '<span class="wb-sw"><input type="checkbox" data-dpref="notifications"><i></i></span>') +
      '<div class="wb-sound-group">数据备份</div>' +
      '<div class="wb-actions-row">' +
        '<button class="wb-btn" type="button" id="wbDeskBackup">立即备份到 JSON</button>' +
        '<button class="wb-btn" type="button" id="wbDeskRestore">从备份恢复…</button>' +
        '<button class="wb-btn" type="button" id="wbDeskDataDir">打开数据目录</button>' +
      '</div>' +
      '<div class="wb-note" id="wbDeskMsg">备份包含本机学习数据（任务、笔记、进度、偏好与速记附件）；只备份配置可到「数据」页导出 JSON。</div>' +
      '<div class="wb-sound-group">软件操作</div>' +
      '<div class="wb-actions-row">' +
        '<button class="wb-btn" type="button" id="wbDeskAbout">关于守中致通</button>' +
        '<button class="wb-btn" type="button" id="wbDeskNotes">本版更新说明</button>' +
        '<button class="wb-btn" type="button" id="wbDeskReload">重新加载界面</button>' +
        '<button class="wb-btn" type="button" id="wbDeskRestart">重启软件</button>' +
        '<button class="wb-btn wb-btn--danger" type="button" id="wbDeskQuit">退出软件</button>' +
      '</div>' +
      '<div class="wb-actions-row">' +
        '<button class="wb-btn" type="button" id="wbDeskLogDir">打开日志目录</button>' +
        '<button class="wb-btn" type="button" id="wbDeskDiag">复制诊断信息</button>' +
      '</div>' +
      '<div class="wb-sound-group">运行信息</div>' +
      '<dl class="wb-kv">' +
        '<dt>软件版本</dt><dd id="wbDeskVer">—</dd>' +
        '<dt>构建号</dt><dd id="wbDeskBuild">—</dd>' +
        '<dt>运行内核</dt><dd id="wbDeskKernel">—</dd>' +
        '<dt>数据目录</dt><dd id="wbDeskData">—</dd>' +
        '<dt>工作台目录</dt><dd id="wbDeskRoot">—</dd>' +
        '<dt>日志文件</dt><dd id="wbDeskLog">—</dd>' +
        '<dt>旧版迁移</dt><dd id="wbDeskMig">—</dd>' +
      '</dl>' +
      '<div class="wb-note">快捷键：F11 全屏／退出全屏，Ctrl + + / − / 0 缩放，Ctrl + R 刷新界面。后台播放：窗口最小化、失焦、被遮挡或收进托盘时，背景音乐保持播放；可用托盘菜单「背景音乐」或键盘媒体键播放/暂停、上一首、下一首。桌面软件区改动即时生效，不随底部「恢复默认」重置。单击托盘图标切换主窗口，双击直接显示主窗口。</div>';
  }
  function pane(id, html) { return '<section class="wb-pane' + (id === 'appearance' ? ' on' : '') + '" data-pane="' + id + '">' + html + '</section>'; }
  function row(label, hint, ctl, full) {
    return '<div class="wb-row' + (full ? ' wb-row--full' : '') + '"><label>' + label + (hint ? '<span>' + hint + '</span>' : '') + '</label><div class="ctl">' + ctl + '</div></div>';
  }
  function seg(key, opts) {
    return '<div class="wb-seg" data-seg="' + key + '">' + opts.map(function (o) {
      return '<button data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function sw(key) {
    return '<span class="wb-sw"><input type="checkbox" data-sw="' + key + '"><i></i></span>';
  }
  function soundSay(msg) {
    if (typeof window.toast === 'function') window.toast(msg);
  }
  function previewSound(kind, extra) {
    var api = window.WBSound;
    var fn = (kind === 'bgm') ? (api && api.previewBgm) : (api && api.previewSfx);
    if (typeof fn === 'function') {
      var arg = (kind === 'bgm')
        ? { pick: DRAFT.bgmPick, track: DRAFT.bgmTrack, level: DRAFT.bgmLevel }
        : { kit: DRAFT.sfxKit, level: DRAFT.sfxLevel };
      if (extra) Object.keys(extra).forEach(function (k) { arg[k] = extra[k]; });
      var ok = fn(arg);
      if (ok === false) soundSay(kind === 'bgm' ? '当前没有可试听的曲目；先检查曲库加载或切回跟随基底' : '先在总档位里选低 / 中 / 高再试听');
      return;
    }
    soundSay(kind === 'bgm' ? 'BGM 引擎尚未就绪' : '提示音引擎尚未就绪');
  }
  function paintBgmSummary() {
    if (!root || !DRAFT) return;
    var now = document.getElementById('wbBgmNow');
    if (now) now.textContent = bgmNowTitle();
    var sub = document.getElementById('wbBgmNowSub');
    if (sub) sub.textContent = bgmNowSub();
    var stateEl = document.getElementById('wbBgmState');
    if (stateEl) {
      var on = !!(DRAFT && DRAFT.bgm);
      stateEl.textContent = on ? '已开启' : '已关闭';
      stateEl.classList.toggle('is-on', on);
      stateEl.classList.toggle('is-off', !on);
    }
    var hero = document.getElementById('wbBgmHero');
    if (hero) hero.classList.toggle('is-off', !(DRAFT && DRAFT.bgm));
  }
  function syncBgmFilterUI() {
    if (!root) return;
    root.querySelectorAll('[data-bgm-filter-base]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-bgm-filter-base') === bgmFilter.base);
    });
    root.querySelectorAll('[data-bgm-filter-cat]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-bgm-filter-cat') === bgmFilter.cat);
    });
    var q = document.getElementById('wbBgmSearch');
    if (q && q.value !== bgmFilter.q) q.value = bgmFilter.q;
  }
  function syncBgmPreviewUI() {
    if (!root || !root.classList.contains('open')) return;
    var st = (window.WBSound && typeof window.WBSound.state === 'function') ? window.WBSound.state() : null;
    var pid = st && st.preview ? st.bgmTrack : '';
    root.querySelectorAll('#wbBgmList [data-bgm-preview]').forEach(function (btn) {
      var on = !!pid && btn.getAttribute('data-bgm-preview') === pid;
      btn.classList.toggle('is-on', on);
      btn.textContent = on ? '■ 停止' : '▶ 试听';
      var card = btn.closest('.wb-track');
      if (card) card.classList.toggle('is-previewing', on);
    });
    var heroId = '';
    if (DRAFT && DRAFT.bgmPick === 'manual') heroId = DRAFT.bgmTrack || '';
    else if (window.WBSound && typeof window.WBSound.resolveTrack === 'function') {
      var rt = window.WBSound.resolveTrack();
      heroId = rt && rt.id || '';
    }
    var heroOn = !!pid && pid === heroId;
    var hero = document.getElementById('wbBgmHero');
    if (hero) hero.classList.toggle('is-previewing', heroOn);
    var tryBtn = document.getElementById('wbBgmTry');
    if (tryBtn) tryBtn.textContent = heroOn ? '■ 停止试听' : '▶ 试听当前';
  }
  function renderBgmLibrary() {
    var box = document.getElementById('wbBgmList');
    if (!box) return;
    box.innerHTML = bgmLibraryHtml();
    var c = document.getElementById('wbBgmCount');
    if (c) c.textContent = bgmFiltered().length + ' / ' + allBgmTracks().length;
    syncBgmFilterUI();
    syncBgmPreviewUI();
  }

  /* ---------- 绑定 ---------- */
  function rerenderPanes() {
    var box = document.getElementById('wbSetPanes');
    if (!box) return;
    /* 重绘保留当前页签与滚动位置：切音色套 / 选曲方式 / 选用曲目后不跳回顶部 */
    var navOn = root && root.querySelector('.wb-set__nav button.on');
    var active = navOn ? navOn.dataset.pane : '';
    var sc = box.scrollTop;
    var lib = box.querySelector('#wbBgmLib');
    var libOpen = !!(lib && lib.open);
    box.innerHTML = panesHTML();
    if (active) box.querySelectorAll('.wb-pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === active); });
    if (active === 'sound' && libOpen) { var keepLib = box.querySelector('#wbBgmLib'); if (keepLib) keepLib.open = true; }
    bindUI();
    paintDraft();
    box.scrollTop = sc;
  }
  function bindUI() {
    var wrap = root;
    if (!bindUI.__once) {
      bindUI.__once = true;
      wrap.querySelectorAll('[data-close]').forEach(function (el) {
        el.addEventListener('click', function () { close(false); });
      });
      document.getElementById('wbSetNav').addEventListener('click', function (e) {
        var b = e.target.closest('[data-pane]');
        if (!b) return;
        activatePane(b.dataset.pane);
        if (b.dataset.pane === 'general') hydrateSoftwarePane();
      });
      /* 页脚按钮不随页签重绘，只在建面板时绑定一次，避免多次点击叠加 */
      document.getElementById('wbSave').addEventListener('click', saveAndApply);
      window.addEventListener('wb:sound-state', function () {
        if (root && root.classList.contains('open')) syncBgmPreviewUI();
      });
      document.getElementById('wbReset').addEventListener('click', function () {
        DRAFT = normalize(Object.assign({}, DEFAULTS));
        persist(DRAFT); S = Object.assign({}, DRAFT);
        apply(S, { announce: true, syncLegacy: true });
        paintDraft(); markDirty(false); refreshMeta();
      });
    }

    document.getElementById('wbBases').addEventListener('click', function (e) {
      var b = e.target.closest('[data-base]');
      if (!b) return;
      DRAFT.base = b.dataset.base;
      rerenderPanes(); markDirty();
    });
    document.getElementById('wbWallpaper').addEventListener('change', function (e) {
      DRAFT.wallpaper = e.target.value.trim(); paintDraft(); markDirty();
    });
    document.getElementById('wbWpOp').addEventListener('input', function (e) {
      DRAFT.wallpaperOpacity = +e.target.value / 100;
      document.getElementById('wbWpOpVal').textContent = e.target.value + '%';
      paintDraft(); markDirty();
    });
    wrap.querySelectorAll('[data-seg]').forEach(function (g) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]');
        if (!b) return;
        var k = g.dataset.seg;
        var v = b.dataset.v;
        DRAFT[k] = (k === 'zoom' || k === 'lineHeight' || k === 'contentMax' || k === 'rdSize' || k === 'rdLine' || k === 'rdMeasure' || k === 'rdContrast') ? +v : (k === 'railIcon' || k === 'rightRail') ? (v === '1') : v;
        if (k === 'bgmPick') {
          if (v === 'manual' && (!DRAFT.bgmTrack || DRAFT.bgmTrack === 'auto' || !bgmTrackById(DRAFT.bgmTrack))) {
            var firstOrd = allBgmTracks().filter(function (t) { return bgmMeta(t).cat === 'ordinary'; })[0] || allBgmTracks()[0];
            DRAFT.bgmTrack = firstOrd ? firstOrd.id : 'auto';
          }
          rerenderPanes();
          if (v === 'manual') {
            var openLib = document.querySelector('#wbBgmLib');
            if (openLib) { openLib.open = true; try { openLib.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
          }
        } else { paintDraft(); }
        markDirty();
      });
    });
    wrap.querySelectorAll('[data-sw]').forEach(function (el) {
      el.addEventListener('change', function () {
        DRAFT[el.dataset.sw] = el.checked;
        paintDraft(); markDirty();
      });
    });
    var wbOpenModeEl = document.getElementById('wbOpenMode');
    if (wbOpenModeEl) wbOpenModeEl.addEventListener('change', function (e) { DRAFT.openMode = e.target.value === 'new' ? 'new' : 'current'; markDirty(); });
    document.getElementById('wbStartView').addEventListener('change', function (e) {
      DRAFT.startView = e.target.value; markDirty();
    });
    var wbTaskMinEl = document.getElementById('wbTaskMin');
    if (wbTaskMinEl) wbTaskMinEl.addEventListener('input', function (e) {
      DRAFT.taskMinutes = Math.max(5, Math.min(120, +e.target.value || 15)); markDirty();
    });

    /* 声音页：各控件按存在与否绑定，重绘（切音色套/选曲方式）后可重复挂载 */
    var wbSfxTry = document.getElementById('wbSfxTry');
    if (wbSfxTry) wbSfxTry.addEventListener('click', function () { previewSound('sfx'); });
    wrap.querySelectorAll('[data-sfx-cat]').forEach(function (b) {
      b.addEventListener('click', function () { previewSound('sfx', { category: b.dataset.sfxCat }); });
    });
    wrap.querySelectorAll('[data-sfx-recite]').forEach(function (b) {
      b.addEventListener('click', function () { previewSound('sfx', { recite: b.dataset.sfxRecite }); });
    });
    var wbBgmTry = document.getElementById('wbBgmTry');
    if (wbBgmTry) wbBgmTry.addEventListener('click', function () {
      previewSound('bgm');
      setTimeout(syncBgmPreviewUI, 40);
    });
    var wbBgmPickOpen = document.getElementById('wbBgmPickOpen');
    if (wbBgmPickOpen) wbBgmPickOpen.addEventListener('click', function () {
      var lib = document.getElementById('wbBgmLib');
      if (!lib) return;
      lib.open = true;
      try { lib.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
      var q = document.getElementById('wbBgmSearch');
      if (q) setTimeout(function () { q.focus(); }, 80);
    });
    var wbBgmBaseTabs = document.getElementById('wbBgmBaseTabs');
    if (wbBgmBaseTabs) wbBgmBaseTabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bgm-filter-base]');
      if (!b) return;
      bgmFilter.base = b.getAttribute('data-bgm-filter-base');
      renderBgmLibrary();
    });
    var wbBgmCatTabs = document.getElementById('wbBgmCatTabs');
    if (wbBgmCatTabs) wbBgmCatTabs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bgm-filter-cat]');
      if (!b) return;
      bgmFilter.cat = b.getAttribute('data-bgm-filter-cat');
      renderBgmLibrary();
    });
    var wbBgmSearch = document.getElementById('wbBgmSearch');
    if (wbBgmSearch) wbBgmSearch.addEventListener('input', function (e) {
      bgmFilter.q = e.target.value || '';
      renderBgmLibrary();
    });
    var wbBgmList = document.getElementById('wbBgmList');
    if (wbBgmList) wbBgmList.addEventListener('click', function (e) {
      var pv = e.target.closest('[data-bgm-preview]');
      if (pv) {
        previewSound('bgm', { pick: 'manual', track: pv.getAttribute('data-bgm-preview') });
        setTimeout(syncBgmPreviewUI, 40);
        return;
      }
      var pk = e.target.closest('[data-bgm-pick]');
      if (pk) {
        DRAFT.bgmPick = 'manual';
        DRAFT.bgmTrack = pk.getAttribute('data-bgm-pick');
        markDirty();
        rerenderPanes();
      }
    });
    var wbSoundReset = document.getElementById('wbSoundReset');
    if (wbSoundReset) wbSoundReset.addEventListener('click', function () {
      if (window.WBSound && typeof window.WBSound.stopPreview === 'function') window.WBSound.stopPreview();
      Object.keys(DEFAULTS).forEach(function (k) { if (/^(voice|voiceRate|duckOthers|sfx|bgm)/.test(k)) DRAFT[k] = DEFAULTS[k]; });
      rerenderPanes(); markDirty(true);
    });

    document.getElementById('wbExport').addEventListener('click', exportCfg);
    document.getElementById('wbImportBtn').addEventListener('click', function () {
      document.getElementById('wbImport').click();
    });
    document.getElementById('wbImport').addEventListener('change', importCfg);
    document.getElementById('wbWipe').addEventListener('click', wipe);
    document.getElementById('wbDiag').addEventListener('click', diag);
    bindDesktopPane();
  }

  function bindDesktopPane() {
    if (!window.WBDesktop) return;
    var pane = root.querySelector('.wb-pane[data-pane="general"]');
    if (!pane) return;
    var msg = pane.querySelector('#wbDeskMsg');
    function say(text) { if (msg) msg.textContent = text; }
    pane.querySelectorAll('[data-dpref]').forEach(function (el) {
      el.addEventListener('change', function () {
        var key = el.dataset.dpref;
        el.disabled = true;
        WBDesktop.setPref(key, el.checked).then(function (p) {
          el.disabled = false;
          if (key === 'autoStart') el.checked = !!(p && p.autoStart);
          else el.checked = !!(p && p[key]);
          say('已更新：' + (key === 'closeToTray' ? '关闭窗口时收进托盘' : key === 'autoStart' ? '开机自启' : '到期通知') + '。');
        }).catch(function (err) {
          el.disabled = false; el.checked = !el.checked;
          say('设置失败：' + String((err && err.message) || err));
        });
      });
    });
    var bk = pane.querySelector('#wbDeskBackup');
    if (bk) bk.addEventListener('click', function () {
      bk.disabled = true; say('正在打包本机学习数据…');
      WBDesktop.backup().then(function (r) {
        bk.disabled = false;
        if (!r || r.canceled) { say('已取消备份。'); return; }
        if (!r.ok) { say('备份失败：' + (r.error || '未知错误')); return; }
        say('已备份到 ' + r.path + '（配置 ' + (r.keys || 0) + ' 项，速记附件 ' + (r.files || 0) + ' 个）。');
      }).catch(function (err) { bk.disabled = false; say('备份失败：' + String((err && err.message) || err)); });
    });
    var rs = pane.querySelector('#wbDeskRestore');
    if (rs) rs.addEventListener('click', function () {
      rs.disabled = true; say('请选择要恢复的备份文件；确认后会覆盖当前本机学习数据。');
      WBDesktop.restore().then(function (r) {
        rs.disabled = false;
        if (!r || r.canceled) { say('已取消恢复。'); return; }
        if (!r.ok) { say('恢复失败：' + (r.error || '未知错误')); return; }
        say('已恢复，正在重新加载工作台…');
      }).catch(function (err) { rs.disabled = false; say('恢复失败：' + String((err && err.message) || err)); });
    });
    var dir = pane.querySelector('#wbDeskDataDir');
    if (dir) dir.addEventListener('click', function () { WBDesktop.openDataDir(); });
    var about = pane.querySelector('#wbDeskAbout');
    if (about) about.addEventListener('click', function () { WBDesktop.about(); });
    var notes = pane.querySelector('#wbDeskNotes');
    if (notes) notes.addEventListener('click', function () { WBDesktop.updateNotes(); });
    var reload = pane.querySelector('#wbDeskReload');
    if (reload) reload.addEventListener('click', function () { WBDesktop.reload(); say('已重新加载界面。'); });
    var restart = pane.querySelector('#wbDeskRestart');
    if (restart) restart.addEventListener('click', function () { restart.disabled = true; say('正在重启软件…'); WBDesktop.restart(); });
    var quit = pane.querySelector('#wbDeskQuit');
    if (quit) quit.addEventListener('click', function () { quit.disabled = true; say('正在退出软件…'); WBDesktop.quit(); });
    var logDir = pane.querySelector('#wbDeskLogDir');
    if (logDir) logDir.addEventListener('click', function () { WBDesktop.openLogDir(); say('已请求打开日志目录。'); });
    var diag = pane.querySelector('#wbDeskDiag');
    if (diag) diag.addEventListener('click', function () {
      WBDesktop.copyDiagnostics().then(function (r) {
        say(r && r.ok ? '已复制诊断信息到剪贴板。' : '复制失败：' + ((r && r.error) || '未知错误'));
      }).catch(function (err) { say('复制失败：' + String((err && err.message) || err)); });
    });
  }

  function memEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function hydrateAssistMemBox() {
    var box = root && root.querySelector('#wbAssistMemBox');
    if (!box) return;
    var A = window.WBAssist;
    if (!A || typeof A.memories !== 'function') {
      box.innerHTML = '<div class="wb-note">助手加载后显示记忆；语音说「记住…」或「以后…」会先出改写稿，确认后保存在这里。</div>';
      return;
    }
    var arr = A.memories() || [];
    if (!arr.length) {
      box.innerHTML = '<div class="wb-note">还没有记忆约定。在问一问里说「记住… / 以后…」，确认改写稿后会出现在这里。</div>';
      return;
    }
    var names = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语', ALL: '通用' };
    box.innerHTML = arr.map(function (it) {
      return '<div class="wb-mem-item"><span class="wb-tag">' + memEsc(names[it.subject] || '通用') + '</span><span class="wb-mem-text">' + memEsc(it.text) + '</span><button class="wb-btn" type="button" data-wb-mem-del="' + memEsc(it.id) + '">删除</button></div>';
    }).join('');
    box.querySelectorAll('[data-wb-mem-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        try { A.removeMemory(btn.getAttribute('data-wb-mem-del')); } catch (e) {}
        hydrateAssistMemBox();
      });
    });
  }

  function hydrateSoftwarePane() {
    hydrateAssistMemBox();
    if (!window.WBDesktop || !root || !root.classList.contains('open')) return;
    var pane = root.querySelector('.wb-pane[data-pane="general"]');
    if (!pane) return;
    WBDesktop.info().then(function (info) {
      if (!root || !root.classList.contains('open')) return;
      var p = (info && info.prefs) || {};
      pane.querySelectorAll('[data-dpref]').forEach(function (el) {
        var k = el.dataset.dpref;
        el.checked = k === 'autoStart' ? !!info.autoStart : !!p[k];
      });
      var ver = pane.querySelector('#wbDeskVer');
      if (ver) ver.textContent = 'v' + (info.version || '—') + '（' + (info.appName || '守中致通') + '）';
      var build = pane.querySelector('#wbDeskBuild');
      if (build) build.textContent = info.buildVersion || '—';
      var kernel = pane.querySelector('#wbDeskKernel');
      if (kernel) kernel.textContent = 'Electron ' + (info.electron || '—') + ' / Chromium ' + (info.chrome || '—');
      var data = pane.querySelector('#wbDeskData');
      if (data) data.textContent = info.dataDir || '—';
      var wr = pane.querySelector('#wbDeskRoot');
      if (wr) wr.textContent = info.webRoot || '—';
      var logPath = pane.querySelector('#wbDeskLog');
      if (logPath) logPath.textContent = info.logFile || '—';
      var mig = pane.querySelector('#wbDeskMig');
      if (mig) {
        var m = info.migration || {};
        mig.textContent = m.done ? ('已从旧版迁移' + (m.copied && m.copied.length ? '（' + m.copied.length + ' 项）' : '')) : '无需迁移';
      }
    }).catch(function () {});
  }

  /* 键盘入口独立于面板构建：Ctrl/⌘+, 在面板未建过之前也要能用 */
  function bindKeys() {
    if (bindKeys.done) return;
    bindKeys.done = true;
    document.addEventListener('keydown', function (e) {
      if (document.querySelector('#wbOnboard.open')) return;
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        /* 已打开时不重置草稿，避免误触丢弃未保存改动 */
        if (!root || !root.classList.contains('open')) open();
        return;
      }
      if (!root || !root.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key === 'Tab') trapTab(e);
    });
  }

  /* ---------- 状态渲染 ---------- */
  function paintDraft() {
    var d = DRAFT;
    root.querySelectorAll('[data-base]').forEach(function (b) { b.classList.toggle('on', b.dataset.base === d.base); });
    root.querySelector('#wbWallpaper').value = d.wallpaper || '';
    root.querySelector('#wbWpOp').value = Math.round((d.wallpaperOpacity || 0.14) * 100);
    root.querySelector('#wbWpOpVal').textContent = Math.round((d.wallpaperOpacity || 0.14) * 100) + '%';
    root.querySelectorAll('[data-seg]').forEach(function (g) {
      var k = g.dataset.seg;
      var cur = (k === 'railIcon' || k === 'rightRail') ? (d[k] ? '1' : '0') : String(d[k]);
      g.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === cur); });
    });
    root.querySelectorAll('[data-sw]').forEach(function (el) { el.checked = !!d[el.dataset.sw]; });
    root.querySelector('#wbStartView').value = d.startView;
    var wbOpenModePaint = root.querySelector('#wbOpenMode'); if (wbOpenModePaint) wbOpenModePaint.value = d.openMode || 'current';
    var wbTaskMinPaint = root.querySelector('#wbTaskMin');
    if (wbTaskMinPaint) wbTaskMinPaint.value = d.taskMinutes;
    paintBgmSummary();
    syncBgmPreviewUI();
    var usage = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); usage += (k.length + String(localStorage.getItem(k) || '').length); } } catch (e) {}
    var u = root.querySelector('#wbUsage'); if (u) u.textContent = (usage / 1024).toFixed(1) + ' KB';
    var sb = root.querySelector('#wbSavedBase'); if (sb) sb.textContent = baseOf(S.base).n + ' / ' + (resolveTheme(S.theme) === 'night' ? '夜' : '昼');
    refreshMeta();
    schedulePreview();
  }
  function schedulePreview() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(function () {
      previewRaf = 0;
      if (DRAFT) apply(DRAFT, { preview: true });
    });
  }

  function refreshMeta() {
    var d = DRAFT || S;
    var m = document.getElementById('wbSetMeta');
    if (m) m.textContent = baseOf(d.base).n + ' · ' + (resolveTheme(d.theme) === 'night' ? '夜' : '昼') + ' · ' + Math.round(d.zoom * 100) + '%';
    var ab = document.getElementById('wbAbBase');
    if (ab) {
      var app = document.querySelector('.app');
      ab.textContent = app ? (app.getAttribute('data-base') || '—') : '—';
      var th = document.getElementById('wbAbTheme');
      if (th) th.textContent = document.body.dataset.theme === 'dark' ? '夜' : '昼';
      var ic = document.getElementById('wbAbInc');
      if (ic) ic.textContent = (document.documentElement.getAttribute('data-inc') || '—');
      var zm = document.getElementById('wbAbZoom');
      if (zm) zm.textContent = Math.round((d.zoom || 1) * 100) + '%';
    }
  }

  function markDirty(on) {
    var el = document.getElementById('wbDirty');
    if (!el) return;
    if (on === false) { el.classList.remove('on'); el.textContent = '未改动'; return; }
    if (on === 'saved') { el.classList.remove('on'); el.textContent = '已保存'; return; }
    el.classList.add('on'); el.textContent = '未保存';
  }

  /* ---------- 开 / 关 / 保存 ---------- */
  function trapTab(e) {
    var all = root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])');
    var f = Array.prototype.filter.call(all, function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function setBackgroundInert(on) {
    var app = document.querySelector('.app');
    if (app && 'inert' in app) app.inert = !!on;
  }
  function activatePane(id) {
    if (!root || !id) return;
    var btn = root.querySelector('.wb-set__nav button[data-pane="' + id + '"]');
    var pane = root.querySelector('.wb-pane[data-pane="' + id + '"]');
    if (!btn || !pane) return;
    root.querySelectorAll('.wb-set__nav button').forEach(function (x) { x.classList.toggle('on', x === btn); });
    root.querySelectorAll('.wb-pane').forEach(function (p) { p.classList.toggle('on', p === pane); });
    root.dataset.pane = id;
    var panes = document.getElementById('wbSetPanes');
    if (panes) panes.scrollTop = 0;
  }
  function open(paneId) {
    var wantDesk = paneId === 'software';
    if (wantDesk) paneId = 'general';
    if (paneId === 'layout') paneId = 'appearance';
    if (!root) buildUI();
    lastFocus = document.activeElement;
    DRAFT = Object.assign({}, S);
    rerenderPanes(); markDirty(false);
    if (paneId) activatePane(paneId);
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    hydrateSoftwarePane();
    setTimeout(function () {
      var f = root.querySelector('.wb-pane.on .wb-base.on') || root.querySelector('#wbSave');
      if (f) f.focus({ preventScroll: true });
      if (wantDesk) {
        var sec = root.querySelector('#wbDeskSection');
        if (sec) sec.scrollIntoView({ block: 'start' });
      }
    }, 60);
  }
  function close() {
    if (!root) return;
    if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
    setBackgroundInert(false);
    if (DRAFT) {
      S = normalize(Object.assign({}, DRAFT));
      persist(S);
      apply(S, { syncLegacy: true });
    } else {
      S = load();
      apply(S);
    }
    root.classList.remove('open');
    root.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && document.contains(lastFocus)) {
      setTimeout(function () { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }, 0);
    }
    lastFocus = null;
  }
  function saveAndApply() {
    var prevStart = S.startView;
    if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
    S = normalize(Object.assign({}, DRAFT));
    persist(S);
    apply(S, { announce: true, syncLegacy: true });
    markDirty('saved');
    refreshMeta();
    paintDraft();
    if (S.startView && S.startView !== prevStart && typeof window.navigate === 'function') {
      if (location.hash.replace('#', '') !== S.startView) {
        try { window.navigate(S.startView); } catch (e) {}
      }
    }
    setTimeout(function () { close(false); }, 220);
  }

  /* ---------- 数据 ---------- */
  function exportCfg() {
    var blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'workbench-settings-A1.2.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function importCfg(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var o = JSON.parse(String(r.result || '{}'));
    DRAFT = normalize(Object.assign({}, DEFAULTS, o));
        paintDraft(); markDirty(true);
        if (typeof window.toast === 'function') window.toast('已读入配置，点「保存并应用」生效');
      } catch (err) {
        if (typeof window.toast === 'function') window.toast('配置 JSON 解析失败');
      }
    };
    r.readAsText(f);
    e.target.value = '';
  }
  function wipe() {
    try { localStorage.removeItem(KEY); localStorage.removeItem('xy-theme'); localStorage.removeItem('dsh-theme'); } catch (e) {}
    S = Object.assign({}, DEFAULTS); DRAFT = Object.assign({}, DEFAULTS);
    apply(S);
    paintDraft(); markDirty(false);
    if (typeof window.toast === 'function') window.toast('已清空本机配置');
  }
  function diag() {
    console.log('[WBSettings] saved=', S, 'draft=', DRAFT, 'applied=', window.__WB_APPLIED);
    if (typeof window.toast === 'function') window.toast('诊断已打印到控制台');
  }

  /* ---------- 公共 API：脚本一执行就挂上，不等 boot ---------- */
  window.WBSettings = {
    get: function () { return Object.assign({}, S); },
    /* quiet=true：只改状态不等同「保存并应用」，不广播 wb:apply，避免预览试听被打断 */
    set: function (patch, opts) { S = normalize(Object.assign({}, S, patch)); persist(S); apply(S, { syncLegacy: true, noEvent: !!(opts && opts.quiet) }); },
    toggleTheme: toggleTheme,
    open: open,
    close: close,
    save: saveAndApply,
    cancel: function () { close(); },
    apply: apply,
    reveal: stagger,
    defaults: DEFAULTS,
    bases: BASES,
    paneHtml: function () { if (!DRAFT) DRAFT = normalize(Object.assign({}, S)); return panesHTML(); },
    ready: false
  };

  /* ---------- 启动 ---------- */
  function boot() {
    apply(S);
    initDepth();

    /* 挂载点在本文件内：捕获阶段接管所有 [data-nav="settings"]，含后渲染的按钮 */
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-nav="settings"]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      open();
    }, true);
    bindKeys();
    /* 视图重绘后补平面 */
    var view = document.getElementById('view');
    if (view && 'MutationObserver' in window) {
      var raf = 0;
      new MutationObserver(function () {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          decorateHero();
          refreshMotion();
        });
      }).observe(view, { childList: true, subtree: true });
    }
    /* 首屏启动视图 */
    if (S.startView && S.startView !== 'today' && !location.hash && typeof window.navigate === 'function') {
      setTimeout(function () { try { window.navigate(S.startView); } catch (e) {} }, 120);
    }
    window.WBSettings.ready = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

