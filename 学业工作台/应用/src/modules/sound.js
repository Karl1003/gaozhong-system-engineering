(function () {
  'use strict';
  var P = window.WBSOUND;
  if (!P) return;
  var root = document.documentElement;
  var CAN_PLAY = typeof Audio !== 'undefined';
  var gestureSeen = false;
  var userPaused = false;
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
  function fade(audio, target, ms, done, curve) {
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
      var shaped = curve === 'in' ? Math.sin(p * Math.PI / 2) : curve === 'out' ? 1 - Math.cos(p * Math.PI / 2) : p;
      audio.volume = clamp(from + (target - from) * shaped, 0, 1);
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
    ['playing', 'pause'].forEach(function (ev) {
      a.addEventListener(ev, function () {
        if (current && current.audio === a) updateDiag();
      });
    });
    decks[name] = a;
    return a;
  }
  function deck(name) { return decks[name] || makeDeck(name); }
  function stopDeck(audio, ms, curve) {
    if (!audio) return;
    fade(audio, 0, ms == null ? 400 : ms, function () {
      try { audio.pause(); } catch (e) {}
    }, curve === 'linear' ? 'linear' : 'out');
  }
  function seekLeadIn(audio, sec) {
    if (!audio || !(sec > 0)) return;
    var jump = function () {
      try {
        if (!isFinite(audio.duration) || audio.duration <= 1) return;
        var t = Math.min(sec, Math.max(0, audio.duration - 1));
        if (audio.currentTime < t - 0.05) audio.currentTime = t;
      } catch (e) {}
    };
    if (audio.readyState >= 1) jump();
    else {
      try { audio.addEventListener('loadedmetadata', jump, { once: true }); } catch (e) {}
    }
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
    var night = root.getAttribute('data-theme') === 'night';
    if (base === 'soviet') {
      if (v === 'progress') return trackById('soviet-stalingrad');
      if (v === 'labkit') return trackById('soviet-internationale');
      if (readingView(v)) return trackById(night ? 'soviet-victory' : 'soviet-katyusha');
      if (v === 'practice') return trackById('soviet-v-path');
      if (v === 'recite') return trackById('soviet-internationale');
      if (v === 'build') return trackById('soviet-slavianka');
      if (v === 'toolbox') return trackById('soviet-black-sea');
      if (v === 'status') return trackById('soviet-anthem');
      if (v === 'today') return trackById('soviet-katyusha');
      return trackById('soviet-guards-glory');
    }
    if (v === 'progress') return trackById('classical-nutcracker');
    if (v === 'labkit') return trackById('classical-canon');
    if (readingView(v)) return trackById(night ? 'classical-moonlight' : 'classical-mozart-nacht');
    if (v === 'practice') return trackById('classical-mozart-40');
    if (v === 'recite') return trackById('classical-canon');
    if (v === 'build') return trackById('classical-wagner-valkyrie');
    if (v === 'toolbox') return trackById('classical-swan');
    if (v === 'status') return trackById('classical-beethoven-5');
    if (v === 'today') return trackById('classical-mozart-nacht');
    return trackById('classical-beethoven-5');
  }
  function resolveTrack(s, base, opts) {
    opts = opts || {};
    var pick = opts.pick || s.bgmPick || 'auto';
    var id = opts.track || s.bgmTrack;
    if (pick === 'manual') {
      var manual = trackById(id);
      if (manual) return manual;
    }
    return pickForBase(viewNow(), base);
  }
  function flowMode(s) { return s && s.bgmFlow === 'loop' ? 'loop' : 'rotate'; }
  function trackCategory(t) {
    if (!t) return 'ordinary';
    if (t.loop === false || /仅播一次/.test(t.label || '')) return 'one-shot';
    if (String(t.id).indexOf('recite-') === 0) return 'recite';
    if (String(t.label || '').indexOf('旧版') >= 0) return 'legacy';
    return 'ordinary';
  }
  function nextTrackFor(c) {
    if (!c || c.preview) return null;
    var s = settings();
    if (flowMode(s) === 'loop') return null;
    var cur = c.track, cat = trackCategory(cur);
    if (!cur || cur.loop === false || !cur.crossfade || cat === 'recite' || cat === 'one-shot') return null;
    var pick = c.pick || 'auto';
    if (pick === 'auto' && cat !== 'ordinary') return null;
    var tracks = P.bgm.tracks || [], idx = -1, wantCat = pick === 'auto' ? 'ordinary' : cat;
    for (var i = 0; i < tracks.length; i++) if (tracks[i].id === cur.id) { idx = i; break; }
    if (idx < 0) return null;
    for (var step = 1; step <= tracks.length; step++) {
      var t = tracks[(idx + step) % tracks.length];
      if (t && t.id !== cur.id && t.base === cur.base && t.loop !== false && t.crossfade && trackCategory(t) === wantCat) return t;
    }
    return null;
  }
  function crossfadeSecFor(c, dur) {
    var cfg = P.bgm.crossfadeSec || {}, d = isFinite(dur) && dur > 0 ? dur : 60;
    var x = d >= (P.bgm.longSec || 240) ? (cfg.long == null ? 8 : cfg.long) : d >= 120 ? (cfg.song == null ? 5 : cfg.song) : (cfg.cue == null ? 4 : cfg.cue);
    return Math.max(1, Math.min(x, Math.max(1, d - 2)));
  }
  function preloadNext(c, next) {
    if (!c || !next || !CAN_PLAY) return;
    var audio = deck(c.which === 'a' ? 'b' : 'a'), src = encodeURI(P.assets.bgmBase + next.file);
    if (audio.__wbSrc === src) return;
    fade(audio, 0, 0);
    try { audio.pause(); } catch (e) {}
    audio.__wbSrc = src; audio.preload = 'auto'; audio.src = src; audio.volume = 0;
    try { audio.load(); } catch (e) {}
  }
  function advanceBgm(next, opts) {
    opts = opts || {};
    if (!current || current.transitioning || !next) return;
    var c = current, dur = isFinite(c.audio.duration) && c.audio.duration > 0 ? c.audio.duration : 60;
    var xf = crossfadeSecFor(c, dur);
    c.transitioning = true;
    playDeck(next, { preview: false, level: c.level, pick: c.pick, anchorId: opts.anchorId || c.anchorId, view: opts.view || c.view, rotated: opts.rotated == null ? true : !!opts.rotated, flowOverride: c.flow, afterOneShot: c.afterOneShot, afterOneShotId: c.afterOneShotId, fadeIn: Math.round(xf * 1000), fadeOut: Math.round(xf * 1000), equalPower: true });
  }
  function ensureTicker() {
    if (bgmTicker) return;
    bgmTicker = setInterval(function () {
      if (!current) return;
      var cur = current;
      var a = cur.audio;
      if (!cur.preview) {
        var s = settings();
        if (!s.bgm) { stopBgm(300); return; }
        cur.flow = flowMode(s);
        var g = computeBgmGain(cur.track, s, { level: cur.level });
        if (Math.abs((cur.appliedGain || 0) - g) > 0.0005) {
          cur.appliedGain = g;
          fade(a, g, 180);
        }
      }
      if (cur.preview || cur.transitioning) return;
      if (cur.track.maxSeconds && a.currentTime >= cur.track.maxSeconds - 0.2) { onTrackEnded(); return; }
      var dur = a.duration;
      var pending = cur.pendingId && cur.pendingId !== cur.track.id ? trackById(cur.pendingId) : null;
      if (pending && (pending.base !== cur.base || !pending.crossfade || trackCategory(pending) !== 'ordinary')) pending = null;
      var next = pending || ((cur.track.loop !== false && cur.track.crossfade) ? nextTrackFor(cur) : null);
      var shouldLoop = !!cur.track.loop && (cur.flow === 'loop' || !next);
      if (a.loop !== shouldLoop) { try { a.loop = shouldLoop; } catch (e) {} }
      if (cur.flow !== 'rotate' || !next || a.paused) return;
      if (!isFinite(dur) || dur <= 3) return;
      var xf = crossfadeSecFor(cur, dur);
      var remain = dur - a.currentTime;
      var lead = xf + (P.bgm.preloadSec == null ? 15 : P.bgm.preloadSec);
      if (remain <= lead) preloadNext(cur, next);
      if (remain <= xf && remain > 0.05) {
        cur.nextId = next.id;
        advanceBgm(next, pending ? { anchorId: pending.id, view: cur.pendingView, rotated: false } : null);
      }
    }, 120);
  }
  function playDeck(track, opts) {
    opts = opts || {};
    if (!CAN_PLAY || !track) return false;
    var which = opts.which || (lastWhich === 'a' ? 'b' : 'a');
    var audio = deck(which);
    var prev = current;
    if (prev && prev.audio !== audio) stopDeck(prev.audio, opts.fadeOut == null ? 700 : opts.fadeOut);
    lastWhich = which;
    var s = settings();
    var level = opts.level || s.bgmLevel || 'low';
    var gain = computeBgmGain(track, s, { preview: !!opts.preview, level: level });
    var flow = opts.flowOverride || flowMode(s);
    var fadeMs = opts.fadeIn == null ? 600 : opts.fadeIn;
    var src = encodeURI(P.assets.bgmBase + track.file);
    try { audio.pause(); } catch (e) {}
    if (audio.__wbSrc !== src) {
      audio.__wbSrc = src;
      audio.preload = 'auto';
      audio.src = src;
    }
    audio.loop = !opts.preview && !!track.loop && flow === 'loop';
    try { audio.currentTime = 0; } catch (e) {}
    audio.volume = 0;
    seekLeadIn(audio, track.leadIn || 0);
    current = {
      track: track, base: track.base, audio: audio, which: which, preview: !!opts.preview, level: level,
      pick: opts.pick || s.bgmPick || 'auto', anchorId: opts.anchorId || track.id, view: opts.view || viewNow(),
      flow: flow, rotated: !!opts.rotated, afterOneShot: !!opts.afterOneShot, afterOneShotId: opts.afterOneShotId || '',
      nextId: '', pendingId: '', pendingView: '', transitioning: false, appliedGain: gain
    };
    playEl(audio);
    fade(audio, gain, fadeMs, null, 'in');
    ensureTicker();
    updateDiag();
    return true;
  }
  function stopBgm(ms) {
    clearTimeout(previewTimer);
    previewTimer = 0;
    current = null;
    userPaused = false;
    Object.keys(decks).forEach(function (k) {
      var a = decks[k];
      if (a) stopDeck(a, ms == null ? 400 : ms);
    });
    if (bgmTicker) { clearInterval(bgmTicker); bgmTicker = 0; }
    updateDiag();
  }
  function pauseBgm() {
    Object.keys(decks).forEach(function (k) {
      var a = decks[k];
      if (a && !a.paused) { try { a.pause(); } catch (e) {} }
    });
    if (current && current.audio && !current.audio.paused) {
      try { current.audio.pause(); } catch (e) {}
    }
  }
  function isPlayingBgm() {
    return !!(current && !current.preview && !current.audio.paused && !userPaused);
  }
  function userPauseBgm() {
    userPaused = true;
    pauseBgm();
    updateDiag();
    return state();
  }
  function resumeBgm() {
    var s = settings();
    if (!s.bgm) return false;
    userPaused = false;
    gestureSeen = true;
    syncBgm();
    updateDiag();
    return true;
  }
  function toggleBgm() {
    if (isPlayingBgm()) return userPauseBgm();
    if (userPaused || (current && !current.preview && current.audio.paused)) {
      resumeBgm();
      return state();
    }
    resumeBgm();
    return state();
  }
  function stepTrackFor(c, dir) {
    if (!c || c.preview) return null;
    var s = settings();
    var cur = c.track, cat = trackCategory(cur);
    var pick = c.pick || s.bgmPick || 'auto';
    var wantCat = pick === 'auto' ? 'ordinary' : cat;
    var tracks = P.bgm.tracks || [], idx = -1;
    for (var i = 0; i < tracks.length; i++) if (tracks[i].id === cur.id) { idx = i; break; }
    if (idx < 0) return null;
    var n = tracks.length, step = dir < 0 ? -1 : 1;
    for (var k = 1; k <= n; k++) {
      var t = tracks[(idx + k * step + n * k) % n];
      if (t && t.id !== cur.id && t.base === cur.base && t.loop !== false && t.crossfade && trackCategory(t) === wantCat) return t;
    }
    return null;
  }
  function stepBgm(dir) {
    if (!current || current.preview) { resumeBgm(); return state(); }
    var next = stepTrackFor(current, dir);
    if (!next) return state();
    userPaused = false;
    gestureSeen = true;
    var c = current, s = settings();
    playDeck(next, {
      preview: false,
      level: c.level || s.bgmLevel || 'low',
      pick: c.pick || s.bgmPick || 'auto',
      anchorId: next.id,
      view: viewNow(),
      rotated: false,
      flowOverride: flowMode(s),
      fadeIn: 420,
      fadeOut: 420
    });
    return state();
  }
  function nextBgm() { return stepBgm(1); }
  function prevBgm() { return stepBgm(-1); }
  function desktopCommand(cmd) {
    var name = String(cmd || '').toLowerCase();
    if (name === 'play') { resumeBgm(); return state(); }
    if (name === 'pause') return userPauseBgm();
    if (name === 'toggle') return toggleBgm();
    if (name === 'next') return nextBgm();
    if (name === 'prev' || name === 'previous') return prevBgm();
    return state();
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
    if (userPaused) return;
    if (!gestureSeen) return;
    var base = baseNow(), pick = s.bgmPick || 'auto', view = viewNow(), level = s.bgmLevel || 'low', flow = flowMode(s);
    var track = resolveTrack(s, base);
    if (!track) { stopBgm(300); return; }
    if (reduceNow() && track.id === 'soviet-march') { stopBgm(300); return; }
    var c = current;
    if (c && c.pick === pick && c.base === track.base && (c.track.id === track.id || flow === 'loop')) {
      if (flow !== 'loop' && c.anchorId !== track.id) { c.anchorId = track.id; c.view = view; c.rotated = false; }
      c.pendingId = ''; c.pendingView = ''; c.level = level; c.flow = flow;
      var next = nextTrackFor(c);
      try { c.audio.loop = !!c.track.loop && (flow === 'loop' || !next); } catch (e) {}
      if (c.audio.paused) playEl(c.audio);
      applyLive(200); ensureTicker(); return;
    }
    if (c && c.pick === pick && c.base === track.base && flow === 'rotate' && pick === 'auto' && trackCategory(track) === 'ordinary' && c.track.loop !== false && c.track.crossfade) {
      c.pendingId = track.id; c.pendingView = view; c.level = level; c.flow = flow;
      if (c.audio.paused) playEl(c.audio);
      applyLive(200); ensureTicker(); return;
    }
    if (c) { c.pendingId = ''; c.pendingView = ''; }
    playDeck(track, { preview: false, level: level, pick: pick, anchorId: track.id, view: view, fadeIn: 900, fadeOut: 900 });
  }
  function onTrackEnded() {
    var c = current;
    if (!c) return;
    if (c.preview) {
      try { c.audio.pause(); } catch (e) {}
      current = null;
      clearTimeout(previewTimer);
      previewTimer = 0;
      updateDiag();
      syncBgm();
      return;
    }
    var pending = c.pendingId && c.pendingId !== c.track.id ? trackById(c.pendingId) : null;
    if (pending && (pending.base !== c.track.base || !pending.crossfade || trackCategory(pending) !== 'ordinary')) pending = null;
    var next = pending || nextTrackFor(c);
    if (next) {
      c.transitioning = true;
      playDeck(next, { preview: false, level: c.level, pick: c.pick, anchorId: pending ? pending.id : c.anchorId, view: pending ? c.pendingView : c.view, rotated: !pending, flowOverride: c.flow, afterOneShot: c.afterOneShot, afterOneShotId: c.afterOneShotId, fadeIn: 1200, fadeOut: 0, equalPower: true });
      return;
    }
    if (c.track && c.track.loop === false) {
      var fb = trackById(c.afterOneShotId || '') || pickForBase(viewNow(), c.track.base);
      if (fb && fb.id !== c.track.id && !(reduceNow() && fb.id === 'soviet-march')) {
        playDeck(fb, { preview: false, level: c.level, pick: 'manual', anchorId: c.anchorId, view: viewNow(), rotated: false, afterOneShot: true, afterOneShotId: c.track.id, fadeIn: 1200, fadeOut: 0, equalPower: true });
        return;
      }
    }
    if (c.track && c.track.loop) {
      playDeck(c.track, { preview: false, level: c.level, pick: c.pick, anchorId: c.anchorId, view: c.view, rotated: c.rotated, flowOverride: c.flow, afterOneShot: c.afterOneShot, afterOneShotId: c.afterOneShotId, fadeIn: 900, fadeOut: 0, equalPower: true });
      return;
    }
    try { c.audio.pause(); } catch (e) {}
    current = null;
    updateDiag();
    syncBgm();
  }
  function previewBgm(opts) {
    opts = opts || {};
    var s = settings();
    var pick = opts.pick || s.bgmPick || 'auto';
    var merged = Object.assign({}, s, { bgmPick: pick, bgmTrack: opts.track || s.bgmTrack || 'auto' });
    var track = resolveTrack(merged, baseNow(), opts);
    if (!track) return false;
    if (current && current.preview && current.track.id === track.id && !opts.restart) {
      stopBgm(250);
      setTimeout(syncBgm, 280);
      return true;
    }
    var level = opts.level || s.bgmLevel || 'low';
    if ((P.bgm.levelMul[level] || 0) <= 0) level = 'low';
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () {
      if (current && current.preview) {
        stopBgm(300);
        setTimeout(syncBgm, 320);
      }
    }, 10000);
    return playDeck(track, { preview: true, level: level, pick: pick, fadeIn: 300, fadeOut: 350 });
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
      bgmFlow: flowMode(s),
      bgmTrack: current ? current.track.id : null,
      bgmAnchor: current ? current.anchorId : null,
      bgmNext: current && current.nextId ? current.nextId : null,
      bgmPending: current && current.pendingId ? current.pendingId : null,
      bgmLoop: current ? !!current.audio.loop : false,
      preview: !!(current && current.preview),
      previewSfx: !!previewSfxEl,
      activeSfx: activeSfx.length,
      playing: !!(current && !current.audio.paused),
      paused: userPaused,
      hasTrack: !!(current && !current.preview),
      gain: current ? +current.audio.volume.toFixed(4) : 0,
      time: current ? +current.audio.currentTime.toFixed(2) : 0,
      narration: isNarration(),
      reduced: reduceNow(),
      hidden: hidden || blurred,
      gesture: gestureSeen,
      view: viewNow(),
      recite: reciteSubject()
    };
  }
  function updateMediaSession() {
    try {
      if (!('mediaSession' in navigator)) return;
      if (!current || current.preview) {
        navigator.mediaSession.playbackState = 'none';
        return;
      }
      var title = current.track.label || current.track.id;
      var artist = current.base === 'soviet' ? '苏维埃波 · 苏俄金曲' : '轨道控制 · 古典';
      if (typeof MediaMetadata !== 'undefined') {
        if (!navigator.mediaSession.metadata || navigator.mediaSession.metadata.title !== title) {
          navigator.mediaSession.metadata = new MediaMetadata({ title: title, artist: artist, album: '守中致通' });
        }
      }
      navigator.mediaSession.playbackState = isPlayingBgm() ? 'playing' : 'paused';
    } catch (e) {}
  }
  function updateDiag() {
    root.setAttribute('data-sound', current ? current.track.id + (current.preview ? ':preview' : '') : 'idle');
    var detail = {
      id: current ? current.track.id : '',
      label: current ? (current.track.label || current.track.id) : '',
      preview: !!(current && current.preview),
      playing: !!(current && !current.audio.paused && !userPaused),
      paused: userPaused,
      hasTrack: !!(current && !current.preview),
      loop: current ? !!current.audio.loop : false
    };
    try { window.dispatchEvent(new CustomEvent('wb:sound-state', { detail: detail })); } catch (e) {}
    try {
      if (window.WBDesktop && typeof window.WBDesktop.reportSoundState === 'function') window.WBDesktop.reportSoundState(detail);
    } catch (e) {}
    updateMediaSession();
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
    try {
      if ('mediaSession' in navigator) {
        var setMedia = function (name, fn) {
          try { navigator.mediaSession.setActionHandler(name, fn); } catch (e) {}
        };
        setMedia('play', function () { resumeBgm(); });
        setMedia('pause', function () { userPauseBgm(); });
        setMedia('stop', function () { userPauseBgm(); });
        setMedia('nexttrack', function () { nextBgm(); });
        setMedia('previoustrack', function () { prevBgm(); });
      }
    } catch (e) {}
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
    window.addEventListener('wb:apply', function (e) {
      if (e && e.detail && e.detail.preview) return;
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
      if (hidden) stopSfx();
      else syncBgm();
      updateDiag();
    });
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var ae = document.activeElement;
        if (ae && ae.tagName === 'IFRAME') return;
        blurred = true;
        updateDiag();
      }, 30);
    });
    window.addEventListener('focus', function () {
      if (!blurred) return;
      blurred = false;
      syncBgm();
      updateDiag();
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
    play: resumeBgm,
    pause: userPauseBgm,
    toggle: toggleBgm,
    next: nextBgm,
    prev: prevBgm,
    desktopCommand: desktopCommand,
    sync: syncBgm,
    resolveTrack: function () { return resolveTrack(settings(), baseNow()); },
    state: state
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();