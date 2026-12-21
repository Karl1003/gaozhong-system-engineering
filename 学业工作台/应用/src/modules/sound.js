(function () {
  'use strict';
  var P = window.WBSOUND;
  if (!P) return;
  var root = document.documentElement;
  var CAN_PLAY = typeof Audio !== 'undefined';
  var gestureSeen = false;
  var speechOn = false;
  var narrEls = [];
  var hidden = !!document.hidden;
  var blurred = false;
  var activeSfx = [];
  var lastAt = {};
  var previewSfxEl = null;
  var current = null;
  var lastWhich = 'b';
  var bgmTicker = 0;
  var previewTimer = 0;
  var sfxDuckTimer = 0;
  var sfxDuckFactor = 1;
  var decks = {};
  var reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var actions = {};
  Object.keys(P.events || {}).forEach(function (cat) {
    (P.events[cat] || []).forEach(function (name) { actions[name] = cat; });
  });

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lin(db) { return Math.pow(10, db / 20); }
  function settings() { return (window.WBSettings && window.WBSettings.get && window.WBSettings.get()) || {}; }
  function baseNow() { return root.getAttribute('data-base') === 'soviet' ? 'soviet' : 'coldlight'; }
  function viewNow() { return String(location.hash || '').replace(/^#\/?/, '').split(/[\/?]/)[0] || 'today'; }
  function isNarration() { return speechOn || narrEls.length > 0; }
  function reduceNow() { return !!(reduceMq && reduceMq.matches); }
  function trackById(id) {
    var list = P.bgm.tracks || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function reciteSubject() {
    try {
      if (typeof state !== 'undefined' && state && state.view === 'subject') {
        if (state.secFocus === 'recite' && (state.subjectPage === 'YW' || state.subjectPage === 'YY')) return state.subjectPage;
        return '';
      }
    } catch (e) {}
    var h = String(location.hash || '');
    var m = h.match(/^#\/?subject\/(YW|YY)\/recite(?:\?|$)/);
    if (m) return m[1];
    if (/^#\/?recite(?:\?|$)/.test(h)) return 'YW';
    return '';
  }
  function reciteTrack(base) {
    if (!P.recitation || !P.recitation.tracks) return null;
    var subj = reciteSubject();
    if (!subj) return null;
    var byBase = P.recitation.tracks[subj];
    return byBase && byBase[base] ? trackById(byBase[base]) : null;
  }
  function kitNow(s, override) {
    var k = (override && override.kit) || s.sfxKit || 'auto';
    return k === 'auto' ? baseNow() : k;
  }
  function levelVal(base, level) {
    var set = P.sfx.levels[base] || P.sfx.levels.coldlight;
    return set && set[level] != null ? set[level] : set.mid;
  }
  function fade(audio, target, ms, done) {
    if (!audio) return;
    target = clamp(target, 0, 1);
    var id = (audio.__fade || 0) + 1;
    audio.__fade = id;
    var from = isFinite(audio.volume) ? audio.volume : 0;
    var t0 = Date.now();
    if (!(ms > 0)) {
      audio.volume = target;
      if (done) done();
      return;
    }
    var timer = setInterval(function () {
      if (audio.__fade !== id) { clearInterval(timer); return; }
      var p = clamp((Date.now() - t0) / ms, 0, 1);
      audio.volume = clamp(from + (target - from) * p, 0, 1);
      if (p >= 1) {
        clearInterval(timer);
        if (done) done();
      }
    }, 24);
  }
  function playEl(audio) {
    try {
      var pr = audio.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function makeDeck(name) {
    var a = new Audio();
    a.setAttribute('data-wb-bgm', '1');
    a.preload = 'none';
    a.volume = 0;
    a.addEventListener('ended', function () {
      if (current && current.audio === a) onTrackEnded();
    });
    decks[name] = a;
    return a;
  }
  function deck(name) { return decks[name] || makeDeck(name); }
  function stopDeck(audio, ms) {
    if (!audio) return;
    fade(audio, 0, ms == null ? 400 : ms, function () {
      try { audio.pause(); } catch (e) {}
    });
  }
  function computeBgmGain(track, s, opts) {
    opts = opts || {};
    var level = opts.level || s.bgmLevel || 'low';
    var mul = P.bgm.levelMul[level];
    if (mul == null) mul = P.bgm.levelMul.low;
    if (!opts.preview && mul <= 0) return 0;
    if (opts.preview && mul <= 0) mul = P.bgm.levelMul.low;
    var g = lin(track.gainDb || 0) * mul;
    var cap = track.maxGain || P.bgm.maxGain || 0.35;
    if (opts.preview) cap = Math.max(cap, 0.35);
    if (g > cap) g = cap;
    if (!opts.preview) {
      if (reduceNow()) {
        if (track.id === 'soviet-march') return 0;
        if (track.id === 'coldlight-pulse' || track.id === 'soviet-machines') g *= 0.708;
      }
      var duck = s.bgmDuck || 'mute';
      if (isNarration() && s.duckOthers !== false) {
        if (track.noDuringNarration || duck === 'mute') return 0;
        g *= track.id === 'coldlight-pulse' ? 0.10 : 0.08;
      }
      if (hidden || blurred) return 0;
      g *= sfxDuckFactor;
    }
    return clamp(g, 0, 1);
  }
  function readingView(v) {
    return ['knowledge', 'subject', 'board', 'card', 'methods', 'topic', 'figures', 'subview', 'map'].indexOf(v) >= 0;
  }
  function pickForBase(v, base) {
    var rt = reciteTrack(base);
    if (rt) return rt;
    if (base === 'soviet') {
      if (readingView(v)) return trackById(root.getAttribute('data-theme') === 'night' ? 'soviet-moscow-nights' : 'soviet-katyusha');
      if (v === 'practice' || v === 'recite') return trackById('soviet-moscow-nights');
      if (v === 'build') return trackById('soviet-slavianka');
      if (v === 'today') return trackById('soviet-katyusha');
      return trackById('soviet-red-army');
    }
    if (readingView(v)) return trackById(root.getAttribute('data-theme') === 'night' ? 'classical-moonlight' : 'classical-newworld');
    if (v === 'practice') return trackById('classical-mozart-piano');
    if (v === 'recite') return trackById('classical-elise');
    if (v === 'build') return trackById('classical-wagner-pilgrim');
    if (v === 'today') return trackById('classical-mozart-nacht');
    return trackById('classical-ode');
  }
  function resolveTrack(s, base, opts) {
    opts = opts || {};
    var pick = opts.pick || s.bgmPick || 'auto';
    var id = opts.track || s.bgmTrack;
    if (pick === 'manual') {
      var manual = trackById(id);
      if (manual && (manual.base === base || manual.base === 'any')) return manual;
    }
    return pickForBase(viewNow(), base);
  }
  function ensureTicker() {
    if (bgmTicker) return;
    bgmTicker = setInterval(function () {
      if (!current) return;
      if (!current.preview) {
        var s = settings();
        if (!s.bgm) { stopBgm(300); return; }
        var g = computeBgmGain(current.track, s, { level: current.level });
        if (Math.abs((current.appliedGain || 0) - g) > 0.0005) {
          current.appliedGain = g;
          fade(current.audio, g, 180);
        }
      }
      var a = current.audio;
      if (current.track.loop && current.track.crossfade && !current.transitioning && !a.paused && isFinite(a.duration) && a.duration > 3) {
        if (a.currentTime >= a.duration - 1.5) crossLoop();
      }
    }, 120);
  }
  function crossLoop() {
    if (!current || current.transitioning) return;
    var c = current;
    c.transitioning = true;
    playDeck(c.track, { preview: c.preview, level: c.level, pick: c.pick, fadeIn: 1500, fadeOut: 1500 });
  }
  function playDeck(track, opts) {
    opts = opts || {};
    if (!CAN_PLAY || !track) return false;
    var which = opts.which || (lastWhich === 'a' ? 'b' : 'a');
    var audio = deck(which);
    if (current && current.audio !== audio) stopDeck(current.audio, opts.fadeOut == null ? 700 : opts.fadeOut);
    lastWhich = which;
    var s = settings();
    var level = opts.level || s.bgmLevel || 'low';
    var gain = computeBgmGain(track, s, { preview: !!opts.preview, level: level });
    try { audio.pause(); } catch (e) {}
    audio.src = encodeURI(P.assets.bgmBase + track.file);
    audio.loop = !!track.loop && !track.crossfade;
    audio.currentTime = 0;
    audio.volume = 0;
    current = {
      track: track,
      base: track.base,
      audio: audio,
      which: which,
      preview: !!opts.preview,
      level: level,
      pick: opts.pick || s.bgmPick || 'auto',
      transitioning: false,
      appliedGain: gain
    };
    playEl(audio);
    fade(audio, gain, opts.fadeIn == null ? 600 : opts.fadeIn);
    ensureTicker();
    updateDiag();
    return true;
  }
  function stopBgm(ms) {
    clearTimeout(previewTimer);
    previewTimer = 0;
    if (current) {
      stopDeck(current.audio, ms == null ? 400 : ms);
      current = null;
    }
    if (bgmTicker) { clearInterval(bgmTicker); bgmTicker = 0; }
    updateDiag();
  }
  function pauseBgm() {
    if (current && current.audio && !current.audio.paused) {
      try { current.audio.pause(); } catch (e) {}
    }
  }
  function applyLive(ms) {
    if (!current || current.preview) return;
    var s = settings();
    var g = computeBgmGain(current.track, s, { level: current.level });
    current.appliedGain = g;
    fade(current.audio, g, ms == null ? 180 : ms);
  }
  function applyBgm() { applyLive(180); }
  function syncBgm() {
    if (!CAN_PLAY) return;
    if (current && current.preview) return;
    var s = settings();
    if (!s.bgm) { stopBgm(450); return; }
    if (hidden || blurred) { pauseBgm(); applyBgm(); return; }
    if (!gestureSeen) return;
    var base = baseNow();
    var track = resolveTrack(s, base);
    if (!track) { stopBgm(300); return; }
    if (reduceNow() && track.id === 'soviet-march') { stopBgm(300); return; }
    if (current && current.track.id === track.id) {
      current.level = s.bgmLevel || 'low';
      current.pick = s.bgmPick || 'auto';
      if (current.audio.paused) playEl(current.audio);
      applyLive(200);
      return;
    }
    playDeck(track, { preview: false, level: s.bgmLevel || 'low', pick: s.bgmPick || 'auto', fadeIn: 900, fadeOut: 900 });
  }
  function onTrackEnded() {
    var wasPreview = current && current.preview;
    if (current) {
      try { current.audio.pause(); } catch (e) {}
      current = null;
    }
    if (wasPreview) {
      clearTimeout(previewTimer);
      previewTimer = 0;
      updateDiag();
      syncBgm();
    } else {
      updateDiag();
      syncBgm();
    }
  }
  function previewBgm(opts) {
    opts = opts || {};
    if (current && current.preview) {
      stopBgm(250);
      setTimeout(syncBgm, 280);
      return true;
    }
    var s = settings();
    var merged = Object.assign({}, s, { bgmPick: opts.pick || s.bgmPick || 'auto', bgmTrack: opts.track || s.bgmTrack || 'auto' });
    var level = opts.level || s.bgmLevel || 'low';
    if ((P.bgm.levelMul[level] || 0) <= 0) return false;
    var track = resolveTrack(merged, baseNow(), opts);
    if (!track) return false;
    if (current) {
      stopDeck(current.audio, 300);
      current = null;
      if (bgmTicker) { clearInterval(bgmTicker); bgmTicker = 0; }
    }
    previewTimer = setTimeout(function () {
      if (current && current.preview) {
        stopBgm(300);
        setTimeout(syncBgm, 320);
      }
    }, 8000);
    return playDeck(track, { preview: true, level: level, pick: merged.bgmPick, fadeIn: 350, fadeOut: 350 });
  }
  function playSfxEl(base, cat, variant, gain, onStart) {
    try {
      var file = P.ui[base] && (P.ui[base][variant] || P.ui[base][cat]);
      if (!file) return;
      var a = new Audio(encodeURI(P.assets.uiBase + file));
      a.preload = 'auto';
      a.volume = clamp(gain, 0, 1);
      if (onStart) onStart(a);
      var clear = function () {
        activeSfx = activeSfx.filter(function (x) { return x.el !== a; });
      };
      a.addEventListener('ended', clear);
      a.addEventListener('error', clear);
      a.addEventListener('loadedmetadata', function () {
        var ms = isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 + 180 : 1400;
        setTimeout(clear, ms);
      });
      setTimeout(clear, 2600);
      playEl(a);
    } catch (e) {}
  }
  function duckBgm(base) {
    var duckCfg = P.sfx.bgmDuck[base];
    if (duckCfg && current && !current.preview && !current.audio.paused) {
      sfxDuckFactor = lin(duckCfg.db);
      applyLive(120);
      clearTimeout(sfxDuckTimer);
      sfxDuckTimer = setTimeout(function () {
        sfxDuckFactor = 1;
        applyLive(220);
      }, duckCfg.ms || 300);
    }
  }
  function emit(category, opts) {
    opts = opts || {};
    if (category === 'panel') category = opts.close ? 'panel-close' : 'panel-open';
    var cat = category.indexOf('panel-') === 0 ? 'panel' : category;
    if (['select', 'confirm', 'panel', 'complete', 'alert', 'nav'].indexOf(cat) < 0) return false;
    var s = settings();
    if (!s.sfx) return false;
    var base = kitNow(s, opts);
    var level = opts.level || s.sfxLevel || 'mid';
    var val = levelVal(base, level);
    if (!(val > 0)) return false;
    var reduce = reduceNow();
    if (reduce) {
      var rm = P.sfx.reducedMotion[base] || { allowed: [], factor: 1 };
      if ((rm.allowed || []).indexOf(cat) < 0) return false;
    }
    var th = P.sfx.throttleMs[base] || { select: 80, other: 150 };
    var group = cat === 'select' ? 'select' : 'other';
    var now = Date.now();
    if (lastAt[base + group] && now - lastAt[base + group] < th[group]) return false;
    lastAt[base + group] = now;
    activeSfx = activeSfx.filter(function (x) { return x.el && !x.el.paused && !x.el.ended; });
    if (activeSfx.length >= (P.sfx.concurrency[base] || 1)) return false;
    var factor = 1;
    if (reduce) factor *= (P.sfx.reducedMotion[base].factor != null ? P.sfx.reducedMotion[base].factor : 1);
    if (isNarration() && s.duckOthers !== false) factor *= 0.25;
    var override = s.sfxEvents && typeof s.sfxEvents[cat] === 'number' ? s.sfxEvents[cat] : 1;
    var peak = (P.sfx.peaksDb[base] && (P.sfx.peaksDb[base][cat] || P.sfx.peaksDb[base].other)) || -22;
    var gain = lin(peak) * val * factor * override;
    if (!(gain > 0)) return false;
    var variant = category === 'panel-close' ? 'panel-close' : (category === 'panel-open' ? 'panel-open' : cat);
    playSfxEl(base, cat, variant, gain, function (el) { activeSfx.push({ el: el, cat: cat, base: base }); });
    duckBgm(base);
    return true;
  }
  function emitRecite(kind, opts) {
    opts = opts || {};
    var R = P.recitation;
    if (!R || !R.sfx) return false;
    var s = settings();
    if (!s.sfx) return false;
    var base = kitNow(s, opts);
    var file = R.sfx[base] && R.sfx[base][kind];
    if (!file) return false;
    var level = opts.level || s.sfxLevel || 'mid';
    var val = levelVal(base, level);
    if (!(val > 0)) return false;
    var reduce = reduceNow();
    if (reduce) {
      var rm = P.sfx.reducedMotion[base] || { allowed: [], factor: 1 };
      if ((rm.allowed || []).indexOf('confirm') < 0) return false;
    }
    var now = Date.now();
    var key = base + 'recite';
    if (lastAt[key] && now - lastAt[key] < (R.throttleMs || 110)) return false;
    lastAt[key] = now;
    activeSfx = activeSfx.filter(function (x) { return x.el && !x.el.paused && !x.el.ended; });
    if (activeSfx.length >= (P.sfx.concurrency[base] || 1)) return false;
    var factor = 1;
    if (reduce) factor *= (P.sfx.reducedMotion[base].factor != null ? P.sfx.reducedMotion[base].factor : 1);
    if (isNarration() && s.duckOthers !== false) factor *= 0.25;
    var peak = (R.peaksDb[base] && R.peaksDb[base][kind]) || -24;
    var gain = lin(peak) * val * factor;
    if (!(gain > 0)) return false;
    try {
      var a = new Audio(encodeURI(P.assets.uiBase + file));
      a.preload = 'auto';
      a.volume = clamp(gain, 0, 1);
      activeSfx.push({ el: a, cat: 'recite', base: base });
      var clear = function () { activeSfx = activeSfx.filter(function (x) { return x.el !== a; }); };
      a.addEventListener('ended', clear);
      a.addEventListener('error', clear);
      a.addEventListener('loadedmetadata', function () {
        var ms = isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 + 180 : 1400;
        setTimeout(clear, ms);
      });
      setTimeout(clear, 2600);
      playEl(a);
    } catch (e) { return false; }
    duckBgm(base);
    return true;
  }
  function previewSfx(opts) {
    opts = opts || {};
    var s = settings();
    var base = kitNow(s, opts);
    var level = opts.level || s.sfxLevel || 'mid';
    var val = levelVal(base, level);
    if (!(val > 0)) return false;
    var recite = opts.recite || '';
    var file = '';
    var peak = -19;
    if (recite) {
      file = P.recitation && P.recitation.sfx && P.recitation.sfx[base] && P.recitation.sfx[base][recite];
      if (!file) return false;
      peak = (P.recitation.peaksDb && P.recitation.peaksDb[base] && P.recitation.peaksDb[base][recite]) || -22;
    } else {
      var cat = opts.category || 'confirm';
      var variant = cat === 'panel' ? (opts.close ? 'panel-close' : 'panel-open') : cat;
      file = P.ui && P.ui[base] && P.ui[base][variant];
      if (!file) return false;
      peak = (P.sfx.peaksDb[base] && P.sfx.peaksDb[base][cat]) || -19;
    }
    if (previewSfxEl) {
      try { previewSfxEl.pause(); } catch (e) {}
      previewSfxEl = null;
    }
    try {
      var a = new Audio(encodeURI(P.assets.uiBase + file));
      previewSfxEl = a;
      a.volume = clamp(lin(peak) * val, 0, 1);
      var clear = function () { if (previewSfxEl === a) previewSfxEl = null; };
      a.addEventListener('ended', clear);
      a.addEventListener('error', clear);
      a.addEventListener('loadedmetadata', function () {
        var ms = isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 + 150 : 1600;
        setTimeout(clear, ms);
      });
      playEl(a);
    } catch (e) { return false; }
    return true;
  }
  function stopSfx() {
    activeSfx.forEach(function (x) { try { x.el.pause(); } catch (e) {} });
    activeSfx = [];
    if (previewSfxEl) { try { previewSfxEl.pause(); } catch (e) {} previewSfxEl = null; }
  }
  function state() {
    var s = settings();
    activeSfx = activeSfx.filter(function (x) { return x.el && !x.el.paused && !x.el.ended; });
    return {
      ready: true,
      sfx: !!s.sfx,
      kit: kitNow(s),
      sfxLevel: s.sfxLevel || 'mid',
      bgm: !!s.bgm,
      bgmPick: s.bgmPick || 'auto',
      bgmTrack: current ? current.track.id : null,
      preview: !!(current && current.preview),
      previewSfx: !!previewSfxEl,
      activeSfx: activeSfx.length,
      playing: !!(current && !current.audio.paused),
      gain: current ? +current.audio.volume.toFixed(4) : 0,
      narration: isNarration(),
      reduced: reduceNow(),
      hidden: hidden || blurred,
      gesture: gestureSeen,
      view: viewNow(),
      recite: reciteSubject()
    };
  }
  function updateDiag() {
    root.setAttribute('data-sound', current ? current.track.id + (current.preview ? ':preview' : '') : 'idle');
  }
  function handleActionClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var nav = t.closest('[data-nav]');
    var act = t.closest('[data-action]');
    var name = act ? act.getAttribute('data-action') : '';
    if (act) setTimeout(syncBgm, 60);
    if (name === 'bibei-mark' && reciteSubject()) { emitRecite('mark'); return; }
    if (name === 'bibei-filter' && reciteSubject()) { emitRecite('page'); return; }
    if (name === 'recite-pick' && reciteSubject()) { emitRecite('page'); return; }
    if (name === 'recite-tab' && reciteSubject()) { emit('select'); return; }
    if (name === 'open-recite' || (name === 'subject-focus' && act.getAttribute('data-sec') === 'recite')) {
      setTimeout(function () { emitRecite('open'); }, 50);
      return;
    }
    if (name && actions[name]) { emit(actions[name]); return; }
    if (name === 'open-tool-window' || name === 'float-tool') { emit('panel-open'); return; }
    if (t.closest('#wbSave')) { emit('confirm'); return; }
    if (t.closest('#wbReset')) { emit('select'); return; }
    if (nav && !act) {
      var v = nav.getAttribute('data-nav');
      if (v && v !== 'settings') emit('nav');
    }
  }
  function watchClass(el, cls, onOpen, onClose) {
    if (!el || !('MutationObserver' in window)) return;
    var was = el.classList.contains(cls);
    new MutationObserver(function () {
      var now = el.classList.contains(cls);
      if (now === was) return;
      was = now;
      if (now && onOpen) onOpen();
      if (!now && onClose) onClose();
    }).observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  function wireLabFrame(frame) {
    if (!frame || frame.tagName !== 'IFRAME') return;
    var src = String(frame.getAttribute('src') || '');
    if (src.indexOf('zones/lab/') < 0) return;
    var doc, win;
    try { win = frame.contentWindow; doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !win || !doc.documentElement) return;
    if (doc.documentElement.getAttribute('data-wb-lab-sound') === '1' || win.WBLabSound) return;
    try {
      var script = doc.createElement('script');
      script.src = new URL('lab-sound.js', win.location.href).href;
      script.setAttribute('data-wb-lab-sound', '1');
      (doc.head || doc.documentElement).appendChild(script);
      doc.documentElement.setAttribute('data-wb-lab-sound', '1');
    } catch (e) {}
  }
  function wireLabFrames() {
    var frames = document.querySelectorAll('iframe');
    for (var i = 0; i < frames.length; i++) wireLabFrame(frames[i]);
  }
  function init() {
    root.setAttribute('data-sound-engine', '1');
    updateDiag();
    document.addEventListener('click', handleActionClick, true);
    document.addEventListener('load', function (e) {
      if (e.target && e.target.tagName === 'IFRAME') wireLabFrame(e.target);
    }, true);
    wireLabFrames();
    var drawer = document.getElementById('drawer');
    watchClass(drawer, 'show', function () { emit('panel-open'); }, function () { emit('panel-close'); });
    var wbSet = document.querySelector('.wb-set');
    watchClass(wbSet, 'open', function () { emit('panel-open'); }, function () { emit('panel-close'); });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, function () {
        if (gestureSeen) return;
        gestureSeen = true;
        syncBgm();
      }, { passive: true, capture: true });
    });
    window.addEventListener('wb:apply', function () {
      if (current && current.preview) stopBgm(250);
      syncBgm();
    });
    window.addEventListener('wb:sfx', function (e) {
      var d = e.detail || {};
      emit(d.type || d.category || d.cat || 'select', d);
    });
    window.addEventListener('wb:narration', function (e) {
      var on = !!(e.detail && e.detail.on);
      if (on === speechOn) { applyBgm(); return; }
      speechOn = on;
      if (on && reciteSubject()) emitRecite('read');
      applyBgm();
    });
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.source !== 'wb-lab' || d.type !== 'lab-sfx') return;
      var fromLab = false;
      var frames = document.querySelectorAll('iframe');
      for (var i = 0; i < frames.length; i++) {
        if (frames[i].contentWindow === e.source) { fromLab = true; break; }
      }
      if (!fromLab) return;
      var category = d.category || 'select';
      if (category === 'step' || category === 'reset') category = 'select';
      if (['select', 'confirm', 'complete', 'alert', 'nav', 'panel-open', 'panel-close'].indexOf(category) < 0) return;
      emit(category, { close: category === 'panel-close' });
    });
    window.addEventListener('hashchange', function () {
      if (current && current.preview) stopBgm(250);
      syncBgm();
      setTimeout(wireLabFrames, 0);
    });
    window.addEventListener('popstate', syncBgm);
    document.addEventListener('visibilitychange', function () {
      hidden = !!document.hidden;
      if (hidden) { stopSfx(); pauseBgm(); }
      else syncBgm();
      updateDiag();
    });
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var ae = document.activeElement;
        if (ae && ae.tagName === 'IFRAME') return;
        blurred = true;
        pauseBgm();
        applyBgm();
      }, 30);
    });
    window.addEventListener('focus', function () {
      if (!blurred) return;
      blurred = false;
      syncBgm();
    });
    document.addEventListener('play', function (e) {
      var el = e.target;
      if (!el || el.tagName !== 'AUDIO' || el.hasAttribute('data-wb-bgm')) return;
      if (narrEls.indexOf(el) < 0) narrEls.push(el);
      applyBgm();
    }, true);
    ['pause', 'ended'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var el = e.target;
        if (!el || el.tagName !== 'AUDIO' || el.hasAttribute('data-wb-bgm')) return;
        var i = narrEls.indexOf(el);
        if (i >= 0) narrEls.splice(i, 1);
        applyBgm();
      }, true);
    });
    if (reduceMq && reduceMq.addEventListener) {
      reduceMq.addEventListener('change', function () {
        if (reduceNow() && current && current.track.id === 'soviet-march') stopBgm(200);
        else syncBgm();
      });
    }
    window.addEventListener('pagehide', function () {
      stopSfx();
      stopBgm(0);
    });
    syncBgm();
  }
  window.WBSound = {
    policy: P,
    emit: emit,
    emitRecite: emitRecite,
    reciteSubject: reciteSubject,
    previewSfx: previewSfx,
    previewBgm: previewBgm,
    stop: stopBgm,
    stopPreview: function () {
      if (current && current.preview) { stopBgm(250); setTimeout(syncBgm, 280); }
    },
    sync: syncBgm,
    resolveTrack: function () { return resolveTrack(settings(), baseNow()); },
    state: state
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();