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
    base: 'coldlight', skel: 'none', palette: '', noAiColor: false, theme: 'auto', accent: 'auto',
    wallpaper: '', wallpaperOpacity: 0.14,
    // 阅读（全局默认；每个阅读面板可就地覆盖）
    zoom: 1, lineHeight: 1.72, density: 'normal', contentMax: 1180,
    rdSize: 16, rdLine: 1.72, rdMeasure: 72, rdContrast: 1,
    // 动效
    motion: true, micro: true, kinetic: true, parallax: true, cursor: true,
    // 布局
    railIcon: false, rightRail: true, startView: 'today',
    fontBody: 'noto-sans-sc', fontDisplay: 'noto-serif-sc', fontMono: 'jetbrains-mono',
    // 通用
    taskMinutes: 15, showDock: true, showMethod: true, showStatus: true,
    // 声音：三层分开、默认安静；事件级 sfxEvents 先留键，首发界面只露总开关 / 音色套 / 总档位
    voice: '', voiceRate: 1, duckOthers: true,
    sfx: false, sfxKit: 'auto', sfxLevel: 'mid', sfxEvents: {},
    bgm: false, bgmPick: 'auto', bgmTrack: 'auto', bgmLevel: 'low', bgmDuck: 'mute'
  };
  /* 基底＝配色与材质的底子；现役 core 只进设置网格，archived 仅兼容旧存储。
     AI 原生是骨架（结构层：衬线正文 + 细边），与配色无关；
     选中骨架才出现「AI 配色」组，四家各自整套换色。 */
  /* 基底语义唯一源在 config/bases.js（window.WB_BASES）；这里只取用，不复制文案 */
  var BASES = (window.WB_BASES || []).map(function (b) {
    return { k: b.id, n: b.name, c: b.c, tier: b.tier || 'core', feature: b.feature || null, d: b.semantic, doc: b.doctrine, recipe: (b.recipe || []).slice() };
  });
  var ACTIVE_BASES = BASES.filter(function (b) { return b.tier === 'core'; });
  function baseOf(k) {
    for (var i = 0; i < BASES.length; i++) if (BASES[i].k === k) return BASES[i];
    return BASES[0] || { k: 'coldlight', n: '冷光', c: '#48d6b0', d: '', doc: '', recipe: [] };
  }
  var SKELS = [['none', '基底自带'], ['ai', 'AI 原生骨架']];
  /* 三档字体：id 与 config/fonts-catalog.json 对应；契约与 @font-face 在 config/fonts.css */
  var FONTS = {
    body: [['noto-sans-sc', '思源黑体'], ['lxgw-wenkai', '霞鹜文楷'], ['inter', 'Inter'], ['ibm-plex-sans', 'IBM Plex Sans']],
    display: [['noto-serif-sc', '思源宋体'], ['newsreader', 'Newsreader'], ['lxgw-wenkai', '霞鹜文楷'], ['inter', 'Inter']],
    mono: [['jetbrains-mono', 'JetBrains Mono'], ['ibm-plex-mono', 'IBM Plex Mono']]
  };
  var AI_PALETTES = [
    { k: 'claude', n: 'Claude', c: '#d97757' },
    { k: 'deepseek', n: 'DeepSeek', c: '#4d6bfe' },
    { k: 'gpt', n: 'GPT', c: '#10a37f' },
    { k: 'gemini', n: 'Gemini', c: '#4285f4', multi: ['#ea4335', '#fbbc05', '#34a853', '#4285f4'] }
  ];
  var ACCENTS = ['#d97757', '#c96442', '#0e7c9b', '#4d6bfe', '#10a37f', '#7b5cff', '#b23a2b', '#2f5d62'];
  function paletteHex(k) {
    for (var i = 0; i < AI_PALETTES.length; i++) if (AI_PALETTES[i].k === k) return AI_PALETTES[i].c;
    return '';
  }
  function normalize(s) {
    var LEGACY = { ainative: '', claude: 'claude', deepseek: 'deepseek', gpt: 'gpt' };
    if (Object.prototype.hasOwnProperty.call(LEGACY, s.base)) {
      if (s.base !== 'ainative') s.palette = s.palette || s.base;
      s.base = 'coldlight';
      s.skel = 'ai';
    }
    if (s.skel !== 'ai') s.skel = 'none';
    if (!paletteHex(s.palette)) s.palette = '';
    s.noAiColor = !!s.noAiColor;
    s.voiceRate = snapRate(s.voiceRate);
    for (var i = 0; i < BASES.length; i++) if (BASES[i].k === s.base) return s;
    s.base = 'coldlight';
    return s;
  }
  var VIEWS = [['today', '今日'], ['methods', '方法'], ['practice', '练习'], ['knowledge', '解行相应'], ['toolbox', '巧传成范'], ['status', '状态']];
  /* 声音：四档分段对应 20261218 音量曲线的 关 / 0.22·0.26 / 0.32·0.38 / 0.42·0.50 */
  var SOUND_LEVELS = [['off', '关'], ['low', '低'], ['mid', '中'], ['high', '高']];
  var SOUND_KITS = [['auto', '跟随基底'], ['coldlight', '冷光'], ['soviet', '苏维埃波']];
  var VOICE_RATES = [['0.8', '0.8×'], ['1', '1×'], ['1.5', '1.5×'], ['2', '2×']];
  function snapRate(r) {
    r = Number(r) || 1;
    var best = 1, diff = Infinity;
    VOICE_RATES.forEach(function (p) { var v = +p[0]; var d = Math.abs(v - r); if (d <= diff) { diff = d; best = v; } });
    return best;
  }
  var BGM_TRACKS = [
    ['coldlight-main-reading', '冷光 · 主界面与长文阅读'],
    ['coldlight-focus-practice', '冷光 · 做题专注（稳定脉冲）'],
    ['coldlight-engineering-console', '冷光 · 建设区控制台'],
    ['soviet-machines', '苏维埃波 · 总览与任务看板'],
    ['soviet-streets', '苏维埃波 · 夜读（百拍稳走）'],
    ['soviet-march', '苏维埃波 · 结算短段（不循环）']
  ];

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
      /* 朗读音色/语速旧键迁入总表；之后由 apply 反向镜像回旧键 */
      if (raw.voice === undefined || raw.voiceRate === undefined) {
        try {
          if (raw.voice === undefined) s.voice = localStorage.getItem('wb-voice-v1') || '';
          if (raw.voiceRate === undefined) s.voiceRate = Number(localStorage.getItem('wb-voice-rate-v1')) || 1;
        } catch (e) {}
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
      app.setAttribute('data-skel', s.skel === 'ai' ? 'ai' : 'none');
      app.setAttribute('data-theme', night ? 'night' : 'day');
      app.setAttribute('data-inc', [s.micro ? 'micro' : '', s.kinetic ? 'kinetic' : '', s.parallax ? 'parallax' : ''].filter(Boolean).join(' '));
    }
    html.setAttribute('data-base', s.base);
    html.setAttribute('data-skel', s.skel === 'ai' ? 'ai' : 'none');
    html.setAttribute('data-font-body', s.fontBody || 'noto-sans-sc');
    html.setAttribute('data-font-display', s.fontDisplay || 'noto-serif-sc');
    html.setAttribute('data-font-mono', s.fontMono || 'jetbrains-mono');
    html.setAttribute('data-theme', night ? 'night' : 'day');
    html.setAttribute('data-inc', [s.micro ? 'micro' : '', s.kinetic ? 'kinetic' : '', s.parallax ? 'parallax' : ''].filter(Boolean).join(' '));
    body.dataset.wbBase = s.base;
    body.dataset.theme = night ? 'dark' : 'light';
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

    /* 强调色取值顺序：禁用 AI 配色 → 只留基底原色；否则自定义色优先；
       再否则骨架为 AI 且选了配色组 → 该家主色；都没有 → 跟随基底。 */
    var wantAccent = 'auto';
    if (!s.noAiColor) {
      if (s.accent && s.accent !== 'auto' && hexToRgb(s.accent)) wantAccent = s.accent;
      else if (s.skel === 'ai' && paletteHex(s.palette)) wantAccent = paletteHex(s.palette);
    }
    var custom = hexToRgb(wantAccent);
    var holders = [html, body];
    if (app) holders.push(app);
    var accSafe = null, accOn = '#ffffff';
    if (custom) {
      var baseCs = getComputedStyle(app || html);
      var accBg = baseCs.getPropertyValue('--bg').trim() || '#ffffff';
      var accPanel = baseCs.getPropertyValue('--panel').trim() || accBg;
      var accTx = baseCs.getPropertyValue('--tx').trim() || '#111111';
      /* 正文底与卡片面都要过 3:1：先按页面底校正，再按卡片面校正一次 */
      accSafe = (hexToRgb(accBg) && hexToRgb(accTx)) ? readable(wantAccent, accBg, accTx, 3.0) : wantAccent;
      accSafe = (hexToRgb(accPanel) && hexToRgb(accTx)) ? readable(accSafe, accPanel, accTx, 3.0) : accSafe;
      var lum = relLum(hexToRgb(accSafe));
      accOn = lum > 0.45 ? '#121212' : '#ffffff';
    }
    holders.forEach(function (h) {
      if (!custom) {
        ['--acc', '--acc2', '--accent', '--accent-ink', '--brand', '--clay', '--clay-strong', '--clay-ink', '--clay-weak', '--on'].forEach(function (k) { h.style.removeProperty(k); });
        return;
      }
      var sec = mix(accSafe, night ? '#ffffff' : '#000000', 0.22);
      h.style.setProperty('--acc', accSafe);
      h.style.setProperty('--acc2', sec);
      h.style.setProperty('--clay', accSafe);
      h.style.setProperty('--clay-strong', mix(accSafe, accOn, 0.12));
      h.style.setProperty('--clay-ink', mix(accSafe, accOn, 0.55));
      h.style.setProperty('--clay-weak', alpha(accSafe, 0.10));
      h.style.setProperty('--brand', accSafe);
      h.style.setProperty('--accent', accSafe);
      h.style.setProperty('--accent-ink', accOn);
      h.style.setProperty('--on', accOn);
    });
    if (!opts.noEvent) { try { window.dispatchEvent(new CustomEvent('wb:apply')); } catch (e) {} }

    /* 阅读全局默认：就地阅读条读这组令牌，面板内覆盖只写面板自己 */
    [html, body].forEach(function (h) {
      h.style.setProperty('--rd-size', (s.rdSize || 16) + 'px');
      h.style.setProperty('--rd-line', String(s.rdLine || 1.72));
      h.style.setProperty('--rd-measure', String(s.rdMeasure || 72));
      h.style.setProperty('--rd-contrast', String(s.rdContrast || 1));
    });
    body.classList.toggle('wb-accent', !!custom);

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
    body.classList.toggle('hide-dock', s.showDock === false);
    body.classList.toggle('hide-method', s.showMethod === false);
    body.classList.toggle('hide-status', s.showStatus === false);

    /* 声音：朗读音色/语速镜像回旧键（朗读引擎读旧键，预览即生效）；提示音与 BGM 挂到 html，素材入库后由播放层读同一份 */
    try {
      localStorage.setItem('wb-voice-v1', s.voice || '');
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
      base: s.base, theme: night ? 'night' : 'day', accent: s.accent,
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
    ['layout', '布局', '▤'], ['general', '通用', '⌘'], ['data', '数据', '⤓'], ['about', '关于', 'i']
  ];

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
  function panesHTML() {
    if (!DRAFT) DRAFT = normalize(Object.assign({}, S));
    return '' +
    pane('appearance',
      '<h3>外观</h3><p class="d">基底给配色与材质，骨架给结构；两者分开选，互不冒充。</p>' +
      row('基底', '现役两套完整基底；归档旧配置仅保留兼容，不供新选。',
        '<div class="wb-bases" id="wbBases">' + ACTIVE_BASES.map(function (b) {
          return '<button class="wb-base" data-base="' + b.k + '"><b style="background:' + b.c + '"></b><span>' + b.n + '</span><small>' + b.d + '</small></button>';
        }).join('') + '</div>', true) +
      baseDocHtml(DRAFT.base) +
      row('骨架', 'AI 原生是结构层（衬线正文 + 1px 细边），不是一套配色；关掉只留基底自身结构。',
        seg('skel', SKELS)) +
      (DRAFT.skel === 'ai'
        ? row('AI 配色', '选一家即整套换色：Claude 橙 / DeepSeek 蓝 / GPT 绿 / Gemini 多色。勾「禁用 AI 配色」后整套失效，只留基底原色。',
            '<div class="wb-swatches" id="wbPalettes">' + AI_PALETTES.map(function (x) {
              return '<button class="wb-preset" data-palette="' + x.k + '"><i style="background:' + (x.multi ? 'linear-gradient(90deg,' + x.multi.join(',') + ')' : x.c) + '"></i>' + x.n + '</button>';
            }).join('') + '</div><div class="wb-row-sub">' + rowInline('禁用 AI 配色', sw('noAiColor')) + '</div>', true)
        : '') +
      row('明暗', '与顶栏 ☾/☀ 同一套状态：在这里改，顶栏图标立刻跟着变；选「自动」时按 19:00–7:00 判夜。',
        seg('theme', [['auto', '自动'], ['day', '昼'], ['night', '夜']])) +
      row('正文字体', '自托管 woff2，断网也能显示一致；中文按区段分片，缺字回退系统栈。',
        seg('fontBody', FONTS.body)) +
      row('标题字体', '只作用于标题与眉标。', seg('fontDisplay', FONTS.display)) +
      row('等宽字体', '代码、公式、数字表用这一档。', seg('fontMono', FONTS.mono)) +
      row('强调色', '「基」＝跟随当前基底原色。选任一色则接管主按钮、选中导航与标题眉，并自动按底色把对比度抬到 3:1。',
        '<div class="wb-swatches" id="wbSwatches">' +
          '<button class="wb-swatch wb-swatch--auto" data-accent="auto" title="跟随基底">基</button>' +
          ACCENTS.map(function (c) {
            return '<button class="wb-swatch" data-accent="' + c + '" style="background:' + c + '" title="' + c + '"></button>';
          }).join('') + '<input type="color" id="wbAccent" value="' + (hexToRgb(S.accent) ? S.accent : ACCENTS[0]) + '"></div>') +
      row('壁纸', '只做背景，不压正文；透明度 4%–30%。',
        '<input type="text" id="wbWallpaper" placeholder="图片地址或本地路径，留空关闭" style="min-width:260px">') +
      row('壁纸透明度', '默认 14%。',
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
      '<h3>声音</h3><p class="d">三层分开、默认安静：朗读优先级最高，提示音与背景音乐默认关闭；全部只在本机播放，不接云端。</p>' +
      '<div class="wb-sound-group">朗读（最高优先级）</div>' +
      row('朗读音色', '只列本机音色；选完立即用该音色念示例句。朗读条上的弹出层改的是同一个值。',
        '<select id="wbVoice">' + voiceOptionsHtml(DRAFT.voice) + '</select>' +
        '<button class="wb-btn" type="button" id="wbVoiceTry">▶ 试听</button>') +
      row('语速', '朗读条弹出层里的四档与这里同步。', seg('voiceRate', VOICE_RATES)) +
      row('朗读时压低其他声音', '朗读一开始，提示音与背景音乐自动让位。', sw('duckOthers')) +
      '<div class="wb-sound-group">界面提示音</div>' +
      row('提示音', '总开关，默认关；开启后只在状态变化时短响，悬停不出声。',
        sw('sfx') + '<button class="wb-btn" type="button" id="wbSfxTry">▶ 试听</button>') +
      row('音色套', '跟随基底＝冷光与苏维埃波各自一套；切换基底自动换套并按该套增益重算。', seg('sfxKit', SOUND_KITS)) +
      row('总档位', '四档分段；低 / 中 / 高落在既定音量曲线上，不新增未校准数值。', seg('sfxLevel', SOUND_LEVELS)) +
      '<div class="wb-note">提示音素材尚未入库：这里的开关、音色套与总档位会先记住，六类事件（轻触 / 确认 / 开合 / 完成 / 告警 / 导航）逐类覆盖的键已预留，素材入库后按同口径生效。</div>' +
      '<div class="wb-sound-group">背景音乐</div>' +
      row('背景音乐', '独立开关，默认关；开启前不加载任何曲目。',
        sw('bgm') + '<button class="wb-btn" type="button" id="wbBgmTry">▶ 试听</button>') +
      row('选曲', '自动＝按当前视图与基底挑曲；手动＝固定一首。', seg('bgmPick', [['auto', '跟随场景'], ['manual', '手动选择']])) +
      (DRAFT.bgmPick === 'manual'
        ? row('曲目', '手动固定时一直用这一首，循环曲目自动交叉淡入淡出。', '<select id="wbBgmTrack">' + BGM_TRACKS.map(function (t) {
            return '<option value="' + t[0] + '">' + t[1] + '</option>';
          }).join('') + '</select>')
        : '') +
      row('音量', '四档分段；低 / 中 / 高落在 BGM 的低存在感区间。', seg('bgmLevel', SOUND_LEVELS)) +
      row('朗读时', '读到哪一段，背景音乐按这里让位。', seg('bgmDuck', [['mute', '静音'], ['low', '压低']])) +
      '<div class="wb-actions-row"><button class="wb-btn" type="button" id="wbSoundReset">只恢复声音默认</button></div>' +
      '<div class="wb-note">BGM 素材尚未入库：曲目清单按 20261218 方案的场景命名预留，入库并校准响度后再接播放。</div>'
    ) +
    pane('layout',
      '<h3>布局</h3><p class="d">把常看的东西留在第一屏。</p>' +
      row('侧栏', '紧凑 176 可拖宽到 320；图标态只留图标，悬停看名称，点顶部按钮或双击窄栏恢复。', seg('railIcon', [['0', '紧凑'], ['1', '图标']])) +
      row('右栏', '状态与快捷面板；窄屏自动隐藏。关掉后正文自动加宽，不留空列。', seg('rightRail', [['1', '显示'], ['0', '隐藏']])) +
      row('启动视图', '下次打开直接进入。', '<select id="wbStartView">' + VIEWS.map(function (v) {
        return '<option value="' + v[0] + '">' + v[1] + '</option>';
      }).join('') + '</select>')
    ) +
    pane('general',
      '<h3>通用</h3><p class="d">不属于外观，但会改变日常用法。改动点保存后立即生效。</p>' +
      row('新任务默认时长', '新增任务时预填的分钟数。', '<input type="number" id="wbTaskMin" min="5" max="120" step="5" style="min-width:96px">') +
      row('显示总览快捷', '关掉后今日页不再出现「总览快捷」整块。', sw('showDock')) +
      row('显示今日方法', '关掉后今日页右列不再出现方法卡。', sw('showMethod')) +
      row('显示系统状态', '关掉后今日页右列不再出现状态卡。', sw('showStatus')) +
      row('数据口径', '外观不改任何内容：板块、卡片、题库、门禁数字均只读。', '<span class="wb-tag" style="font:11px var(--mono,monospace);color:var(--tx3)">只读</span>') +
      '<div class="wb-note">这一版设置只作用于本机浏览器（localStorage）。换机器或换浏览器需要重新设置，可用「数据」页导出配置带走。</div>'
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
        '<dt>产品版本</dt><dd>2.1.0-M5D9</dd>' +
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
  function rowInline(label, ctl) {
    return '<span class="wb-inline"><b>' + label + '</b>' + ctl + '</span>';
  }
  /* 本机音色：与 store.js 的 zhVoices/localFirst 同口径，只读浏览器清单 */
  function soundVoices() {
    var vs = [];
    try { vs = window.speechSynthesis.getVoices() || []; } catch (e) { vs = []; }
    var zh = vs.filter(function (v) {
      return /^(zh|cmn|yue|wuu|zhs|zht)/i.test(v.lang || '') || /中文|普通话|国语|Chinese/i.test(v.name || '');
    });
    vs = zh.length ? zh : vs;
    return vs.slice().sort(function (a, b) { return Number(a.localService === false) - Number(b.localService === false); });
  }
  function voiceOptionsHtml(sel) {
    var vs = soundVoices();
    if (!vs.length) return '<option value="">系统默认（音色清单加载中）</option>';
    return '<option value="">系统默认</option>' + vs.map(function (v) {
      var name = String(v.name || '').replace(/"/g, '&quot;');
      return '<option value="' + name + '"' + (v.name === sel ? ' selected' : '') + '>' + name + '（' + v.lang + (v.localService === false ? ' · 远程' : ' · 本机') + '）</option>';
    }).join('');
  }
  function soundSay(msg) {
    if (typeof window.toast === 'function') window.toast(msg);
  }
  function tryVoice() {
    if (!('speechSynthesis' in window)) { soundSay('这个浏览器不支持朗读'); return; }
    if (typeof window.WBSpeakSample === 'function') {
      window.WBSpeakSample('先听这一句，再开始读。', DRAFT.voice || '', Number(DRAFT.voiceRate) || 1);
    } else soundSay('朗读引擎未就绪');
  }
  function previewSound(kind) {
    var api = window.WBSound;
    var fn = (kind === 'bgm') ? (api && api.previewBgm) : (api && api.previewSfx);
    if (typeof fn === 'function') { fn(); return; }
    soundSay(kind === 'bgm' ? 'BGM 素材尚未入库，入库后这里可试听' : '提示音素材尚未入库，入库后这里可试听');
  }

  /* ---------- 绑定 ---------- */
  function rerenderPanes() {
    var box = document.getElementById('wbSetPanes');
    if (!box) return;
    /* 重绘保留当前页签：切音色套 / 选曲方式 / 音色异步加载后不能跳回外观页 */
    var navOn = root && root.querySelector('.wb-set__nav button.on');
    var active = navOn ? navOn.dataset.pane : '';
    box.innerHTML = panesHTML();
    if (active) box.querySelectorAll('.wb-pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === active); });
    bindUI();
    paintDraft();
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
        wrap.querySelectorAll('.wb-set__nav button').forEach(function (x) { x.classList.toggle('on', x === b); });
        wrap.querySelectorAll('.wb-pane').forEach(function (p) { p.classList.toggle('on', p.dataset.pane === b.dataset.pane); });
        document.getElementById('wbSetPanes').scrollTop = 0;
      });
    }

    document.getElementById('wbBases').addEventListener('click', function (e) {
      var b = e.target.closest('[data-base]');
      if (!b) return;
      DRAFT.base = b.dataset.base;
      rerenderPanes(); markDirty();
    });
    function pickAccent(e) {
      var b = e.target.closest('[data-accent]');
      if (!b) return;
      DRAFT.accent = b.dataset.accent;
      paintDraft(); markDirty();
    }
    var swBox = document.getElementById('wbSwatches');
    if (swBox) swBox.addEventListener('click', pickAccent);
    var palBox = document.getElementById('wbPalettes');
    if (palBox) palBox.addEventListener('click', function (e) {
      var b = e.target.closest('[data-palette]');
      if (!b) return;
      DRAFT.palette = b.dataset.palette;
      DRAFT.accent = 'auto';
      paintDraft(); markDirty();
    });
    document.getElementById('wbAccent').addEventListener('input', function (e) {
      DRAFT.accent = e.target.value; paintDraft(); markDirty();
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
        DRAFT[k] = (k === 'zoom' || k === 'lineHeight' || k === 'contentMax' || k === 'rdSize' || k === 'rdLine' || k === 'rdMeasure' || k === 'rdContrast' || k === 'voiceRate') ? +v : (k === 'railIcon' || k === 'rightRail') ? (v === '1') : v;
        if (k === 'bgmPick') DRAFT.bgmTrack = (v === 'manual') ? (DRAFT.bgmTrack && DRAFT.bgmTrack !== 'auto' ? DRAFT.bgmTrack : BGM_TRACKS[0][0]) : 'auto';
        if (k === 'skel' || k === 'bgmPick') { rerenderPanes(); } else { paintDraft(); }
        markDirty();
        if (k === 'voiceRate') tryVoice();
      });
    });
    wrap.querySelectorAll('[data-sw]').forEach(function (el) {
      el.addEventListener('change', function () {
        DRAFT[el.dataset.sw] = el.checked;
        paintDraft(); markDirty();
      });
    });
    document.getElementById('wbStartView').addEventListener('change', function (e) {
      DRAFT.startView = e.target.value; markDirty();
    });
    document.getElementById('wbTaskMin').addEventListener('input', function (e) {
      DRAFT.taskMinutes = Math.max(5, Math.min(120, +e.target.value || 15)); markDirty();
    });

    /* 声音页：各控件按存在与否绑定，重绘（切音色套/选曲方式）后可重复挂载 */
    var wbVoice = document.getElementById('wbVoice');
    if (wbVoice) wbVoice.addEventListener('change', function (e) {
      DRAFT.voice = e.target.value; paintDraft(); markDirty(true);
      tryVoice();
    });
    var wbVoiceTry = document.getElementById('wbVoiceTry');
    if (wbVoiceTry) wbVoiceTry.addEventListener('click', tryVoice);
    var wbSfxTry = document.getElementById('wbSfxTry');
    if (wbSfxTry) wbSfxTry.addEventListener('click', function () { previewSound('sfx'); });
    var wbBgmTry = document.getElementById('wbBgmTry');
    if (wbBgmTry) wbBgmTry.addEventListener('click', function () { previewSound('bgm'); });
    var wbBgmTrack = document.getElementById('wbBgmTrack');
    if (wbBgmTrack) wbBgmTrack.addEventListener('change', function (e) { DRAFT.bgmTrack = e.target.value; markDirty(); });
    var wbSoundReset = document.getElementById('wbSoundReset');
    if (wbSoundReset) wbSoundReset.addEventListener('click', function () {
      Object.keys(DEFAULTS).forEach(function (k) { if (/^(voice|voiceRate|duckOthers|sfx|bgm)/.test(k)) DRAFT[k] = DEFAULTS[k]; });
      rerenderPanes(); markDirty(true);
    });

    document.getElementById('wbSave').addEventListener('click', saveAndApply);
    document.getElementById('wbReset').addEventListener('click', function () {
      DRAFT = normalize(Object.assign({}, DEFAULTS));
      persist(DRAFT); S = Object.assign({}, DRAFT);
      apply(S, { announce: true, syncLegacy: true });
      paintDraft(); markDirty(false); refreshMeta();
    });
    document.getElementById('wbExport').addEventListener('click', exportCfg);
    document.getElementById('wbImportBtn').addEventListener('click', function () {
      document.getElementById('wbImport').click();
    });
    document.getElementById('wbImport').addEventListener('change', importCfg);
    document.getElementById('wbWipe').addEventListener('click', wipe);
    document.getElementById('wbDiag').addEventListener('click', diag);
  }

  /* 键盘入口独立于面板构建：Ctrl/⌘+, 在面板未建过之前也要能用 */
  function bindKeys() {
    if (bindKeys.done) return;
    bindKeys.done = true;
    document.addEventListener('keydown', function (e) {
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
    root.querySelectorAll('[data-accent]').forEach(function (b) { b.classList.toggle('on', b.dataset.accent === d.accent); });
    root.querySelectorAll('[data-palette]').forEach(function (b) { b.classList.toggle('on', b.dataset.palette === d.palette); });
    root.querySelector('#wbAccent').value = hexToRgb(d.accent) ? d.accent : '#d97757';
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
    root.querySelector('#wbTaskMin').value = d.taskMinutes;
    var wbVoiceSel = root.querySelector('#wbVoice');
    if (wbVoiceSel) wbVoiceSel.value = d.voice || '';
    var wbBgmSel = root.querySelector('#wbBgmTrack');
    if (wbBgmSel) wbBgmSel.value = (d.bgmTrack && d.bgmTrack !== 'auto') ? d.bgmTrack : BGM_TRACKS[0][0];
    var usage = 0;
    try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); usage += (k.length + String(localStorage.getItem(k) || '').length); } } catch (e) {}
    var u = root.querySelector('#wbUsage'); if (u) u.textContent = (usage / 1024).toFixed(1) + ' KB';
    var sb = root.querySelector('#wbSavedBase'); if (sb) sb.textContent = S.base + ' / ' + resolveTheme(S.theme);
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
    if (m) m.textContent = d.base + ' · ' + resolveTheme(d.theme) + ' · ' + Math.round(d.zoom * 100) + '%';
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
  function open() {
    if (!root) buildUI();
    lastFocus = document.activeElement;
    DRAFT = Object.assign({}, S);
    paintDraft(); markDirty(false);
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    setTimeout(function () { var f = root.querySelector('.wb-base.on') || root.querySelector('#wbSave'); if (f) f.focus({ preventScroll: true }); }, 60);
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
    /* quiet=true：只改状态不等同「保存并应用」，不广播 wb:apply，避免在朗读中换音色/语速时打断当前朗读 */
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
    skeletons: SKELS,
    aiPalettes: AI_PALETTES,
    paletteHex: paletteHex,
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
    /* 浏览器异步加载音色后，若设置面板开着则重绘声音页 */
    if ('speechSynthesis' in window && window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', function () {
        if (root && root.classList.contains('open')) rerenderPanes();
      });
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

