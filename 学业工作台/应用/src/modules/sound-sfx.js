(function () {
  'use strict';
  window.WBSoundSfx = {
    create: function (deps) {
      var P = deps.P;
      var activeSfx = [];
      var lastAt = {};
      var previewSfxEl = null;
      var sfxDuckTimer = 0;
      var sfxDuckFactor = 1;

      function playSfxEl(base, cat, variant, gain, onStart) {
        try {
          var file = P.ui[base] && (P.ui[base][variant] || P.ui[base][cat]);
          if (!file) return;
          var a = new Audio(encodeURI(P.assets.uiBase + file));
          a.preload = 'auto';
          a.volume = deps.clamp(gain, 0, 1);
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
          deps.playEl(a);
        } catch (e) {}
      }

      function duckBgm(base) {
        var duckCfg = P.sfx.bgmDuck[base];
        if (duckCfg && deps.bgmActive()) {
          sfxDuckFactor = deps.lin(duckCfg.db);
          deps.applyLive(120);
          clearTimeout(sfxDuckTimer);
          sfxDuckTimer = setTimeout(function () {
            sfxDuckFactor = 1;
            deps.applyLive(220);
          }, duckCfg.ms || 300);
        }
      }

      function emit(category, opts) {
        opts = opts || {};
        if (category === 'panel') category = opts.close ? 'panel-close' : 'panel-open';
        var cat = category.indexOf('panel-') === 0 ? 'panel' : category;
        if (['select', 'confirm', 'panel', 'complete', 'alert', 'nav'].indexOf(cat) < 0) return false;
        var s = deps.settings();
        if (!s.sfx) return false;
        var base = deps.kitNow(s, opts);
        var level = opts.level || s.sfxLevel || 'mid';
        var val = deps.levelVal(base, level);
        if (!(val > 0)) return false;
        var reduce = deps.reduceNow();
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
        if (deps.isNarration() && s.duckOthers !== false) factor *= 0.25;
        var override = s.sfxEvents && typeof s.sfxEvents[cat] === 'number' ? s.sfxEvents[cat] : 1;
        var peak = (P.sfx.peaksDb[base] && (P.sfx.peaksDb[base][cat] || P.sfx.peaksDb[base].other)) || -22;
        var gain = deps.lin(peak) * val * factor * override;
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
        var s = deps.settings();
        if (!s.sfx) return false;
        var base = deps.kitNow(s, opts);
        var file = R.sfx[base] && R.sfx[base][kind];
        if (!file) return false;
        var level = opts.level || s.sfxLevel || 'mid';
        var val = deps.levelVal(base, level);
        if (!(val > 0)) return false;
        var reduce = deps.reduceNow();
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
        if (deps.isNarration() && s.duckOthers !== false) factor *= 0.25;
        var peak = (R.peaksDb[base] && R.peaksDb[base][kind]) || -24;
        var gain = deps.lin(peak) * val * factor;
        if (!(gain > 0)) return false;
        try {
          var a = new Audio(encodeURI(P.assets.uiBase + file));
          a.preload = 'auto';
          a.volume = deps.clamp(gain, 0, 1);
          activeSfx.push({ el: a, cat: 'recite', base: base });
          var clear = function () { activeSfx = activeSfx.filter(function (x) { return x.el !== a; }); };
          a.addEventListener('ended', clear);
          a.addEventListener('error', clear);
          a.addEventListener('loadedmetadata', function () {
            var ms = isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 + 180 : 1400;
            setTimeout(clear, ms);
          });
          setTimeout(clear, 2600);
          deps.playEl(a);
        } catch (e) { return false; }
        duckBgm(base);
        return true;
      }

      function previewSfx(opts) {
        opts = opts || {};
        var s = deps.settings();
        var base = deps.kitNow(s, opts);
        var level = opts.level || s.sfxLevel || 'mid';
        var val = deps.levelVal(base, level);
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
          a.volume = deps.clamp(deps.lin(peak) * val, 0, 1);
          var clear = function () { if (previewSfxEl === a) previewSfxEl = null; };
          a.addEventListener('ended', clear);
          a.addEventListener('error', clear);
          a.addEventListener('loadedmetadata', function () {
            var ms = isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 + 150 : 1600;
            setTimeout(clear, ms);
          });
          deps.playEl(a);
        } catch (e) { return false; }
        return true;
      }

      function stopSfx() {
        activeSfx.forEach(function (x) { try { x.el.pause(); } catch (e) {} });
        activeSfx = [];
        if (previewSfxEl) { try { previewSfxEl.pause(); } catch (e) {} previewSfxEl = null; }
      }

      function activeCount() {
        activeSfx = activeSfx.filter(function (x) { return x.el && !x.el.paused && !x.el.ended; });
        return activeSfx.length;
      }

      return {
        emit: emit,
        emitRecite: emitRecite,
        previewSfx: previewSfx,
        stopSfx: stopSfx,
        activeCount: activeCount,
        previewActive: function () { return !!previewSfxEl; },
        duckFactor: function () { return sfxDuckFactor; }
      };
    }
  };
})();