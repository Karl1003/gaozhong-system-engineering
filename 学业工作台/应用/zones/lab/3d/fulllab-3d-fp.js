





(function () {
  'use strict';
  var root = window, C = root.FullLab3DCore, WD = root.FullLab3DWorld, P = root.FullLab3DPhysics, N = root.FullLab3DNotes, FD = root.FullLabFPData;
  if (!C || !WD || !P || !N || !FD) return;
  var D = root.FullLabData, STN = root.FullLabFPStations, BENCH = root.FullLabFPBench;
  var EYE = 1.55, SPEED = 2.65, RUN = 4.2, TURN = 2.1, NEAR_T = 0.55, EYE_PITCH = -0.05, FRAME_MIN = 24;
  var KEYS = [
    { keys: ['W', 'A', 'S', 'D', '↑', '↓'], act: '移动 / 平移（↑↓ 前后）' }, { keys: ['Q', 'E', '←', '→'], act: '左转 / 右转视角' },
    { keys: ['Shift'], act: '加速行走' }, { keys: ['空格', 'Enter'], act: '操作准星对准的设备 / 打开实验台' },
    { keys: ['N'], act: '实验便签：本台做什么、怎么用（可开合）' }, { keys: ['V'], act: '设备批注：每台设备怎么用、读数怎么看' }, { keys: ['G'], act: '俯瞰视角 / 回到第一人称' },
    { keys: ['L'], act: '显示 / 隐藏 3D 读数标签' }, { keys: ['1', '2', '3'], act: '切换化学 / 生物 / 物理实验区' }, { keys: ['C'], act: '一键穿戴本区所需防护' },
    { keys: ['M'], act: '收起 / 展开小地图' }, { keys: ['T'], act: '性能读数（FPS · 面数）' }, { keys: ['P'], act: '暂停 / 继续渲染' }, { keys: ['H', 'Esc'], act: 'H 开关本说明；Esc 先关面板 / 便签，再退出漫游' }
  ];
  var S = { open: false, subject: 'chem', running: false, paused: false, overhead: false, scale: 1, dpr: 1, W: 960, H: 540, fps: 0, frameMs: 0, faces: 0, frames: 0, renders: 0, ema: 16, keys: {}, target: null, device: null, stationOpen: null, near: null, helpOpen: false, notesOpen: false, annotOpen: false, mapHidden: false, labelsOn: true, perfHud: false, touch: false, stick: null, drag: null, world: null, sessions: {}, ppe: {}, toastTimer: null, simT: {}, lastLabels: {}, uiDirty: true, safe: null, obstacles: [], cullOn: true, labelStats: null, cam: null, lastDraw: 0, fpsEma: 16.7 };
  var el = {};
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  
  function session(sub) { if (!S.sessions[sub]) { var sp = FD.subjects[sub].spawn; S.sessions[sub] = { p: { x: sp.x, z: sp.y, ang: sp.ang, pitch: EYE_PITCH, bob: 0, phase: 0 }, done: {}, memory: {}, sim: {}, simT: {} }; } return S.sessions[sub]; }
  function ensureStream(w) { if (!w) return null; if (!w.stream && root.FullLab3DStream) { try { root.FullLab3DStream.attach(w); } catch (e) { w.stream = null; } } return w.stream || null; }
  function ensureWorld(sub) { if (!S.world || S.world.subject !== sub) { S.world = WD.build(sub, FD, D, N); ensureStream(S.world); } return S.world; }
  function streamState() {
    var st = S.world && S.world.stream; if (!st) return null; var g = st.stats, c = st.cfg;
    return { version: st.version, enabled: st.enabled !== false, mode: g.mode, chunks: g.chunks, live: g.live, warm: g.warm, warming: g.warming, cold: g.cold, totalItems: g.totalItems, residentItems: g.residentItems, detailItems: g.detailItems, totalFaces: g.totalFaces, residentFaces: g.residentFaces, activeItems: g.activeItems, activeDetail: g.activeDetail, activeDetailFaces: g.activeDetailFaces, activeFaces: g.activeFaces, prepares: g.prepares, syncLoads: g.syncLoads, evictions: g.evictions, budgetOverruns: g.budgetOverruns, lastPrepItems: g.lastPrepItems, lastPrepMs: g.lastPrepMs, lastUpdateMs: g.lastUpdateMs, cfg: { cell: c.cell, nearRadius: c.nearRadius, viewRadius: c.viewRadius, prefetchMargin: c.prefetchMargin, evictIdleMs: c.evictIdleMs, budgetMs: c.budgetMs, maxPrepPerTick: c.maxPrepPerTick } };
  }
  function ppeState() { try { if (root.FullLab && root.FullLab.state) return (root.FullLab.state().rooms[S.subject] || {}).ppe || {}; } catch (e) {  } S.ppe[S.subject] = S.ppe[S.subject] || {}; return S.ppe[S.subject]; }
  function ppeDefs() { return (D && D.subjects[S.subject] && D.subjects[S.subject].ppe) || [{ id: 'goggles', name: '护目镜' }, { id: 'coat', name: '实验服' }, { id: 'gloves', name: '手套' }]; }
  function missingPpe(req) { var st = ppeState(); return (req || []).filter(function (id) { return !st[id]; }).map(function (id) { var n = id; ppeDefs().forEach(function (p) { if (p.id === id) n = p.name; }); return { id: id, name: n }; }); }
  function togglePpe(id) { if (root.FullLab && root.FullLab.togglePpe) root.FullLab.togglePpe(id); else { var st = ppeState(); st[id] = !st[id]; } renderPpe(); if (STN && STN.isOpen()) STN.refresh(); }

  
  function api() {
    var ses = session(S.subject);
    return {
      subject: S.subject, memory: ses.memory, ppeList: ppeDefs,
      hasPpe: function (id) { return !!ppeState()[id]; }, missingPpe: missingPpe, togglePpe: togglePpe,
      isDone: function (id) { return !!ses.done[id]; },
      record: function (st, exp, sum) { ses.done[st.id] = true; if (root.LabNotebook) root.LabNotebook.add({ lab: '全真实验室 · 3D 第一人称', experiment: exp, summary: sum }); toast('已记入实验记录本：' + exp, 'ok'); renderStatus(); },
      toast: toast, subjectName: function () { return FD.colors[S.subject].label; },
      solutionName: function (id) { if (id === 'neutral') return '中和后的溶液'; var rs = D && D.subjects.chem.reagents || []; for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i].name; return id; },
      weighName: function (id) { return ({ paper: '称量纸（空白）', nacl: 'NaCl 固体', cuso4: 'CuSO₄·5H₂O 晶体', filter: '滤纸' })[id] || id; },
      onPanelClosed: function () { S.stationOpen = null; S.live = null; renderLive(); beginNearBack(); renderPrompt(); },
      setSim: function (kind, params) { var id = S.stationOpen; if (id) { session(S.subject).sim[id] = Object.assign({}, session(S.subject).sim[id] || {}, params); session(S.subject).simT[id] = 0; } },
      model: function (kind) { return evalModel(S.stationOpen, kind); }
    };
  }
  function toast(msg, tone) { if (!el.toast) return; el.toast.textContent = msg; el.toast.className = 'f3d-toast on' + (tone ? ' tone-' + tone : ''); clearTimeout(S.toastTimer); S.toastTimer = setTimeout(function () { el.toast.className = 'f3d-toast'; }, 2400); }

  
  

  function hostTake() {
    var o = $('f3dOverlay'); if (!o) return;
    ['fpPanel', 'fpBench'].forEach(function (id) {
      var h = $(id); if (!h || o.contains(h)) return;
      if (!h.__f3dHome) h.__f3dHome = { parent: h.parentNode, next: h.nextSibling };
      var tpl = o.querySelector('#' + id);
      if (tpl) { tpl.parentNode.replaceChild(h, tpl); h.__f3dTpl = tpl; } else o.appendChild(h);
    });
    var pc = o.querySelector('#fpPanelClose'); if (pc && !pc.__f3dBound) { pc.__f3dBound = 1; pc.addEventListener('click', closeStation); }
    var bc = o.querySelector('#fpBenchClose'); if (bc && !bc.__f3dBound) { bc.__f3dBound = 1; bc.addEventListener('click', function () { if (BENCH) BENCH.close(); }); }
  }
  function hostRestore() {
    var o = $('f3dOverlay'); if (!o) return;
    ['fpPanel', 'fpBench'].forEach(function (id) {
      var h = $(id); if (!h || !h.__f3dHome) return;
      var home = h.__f3dHome; h.__f3dHome = null;
      if (o.contains(h) && h.__f3dTpl && h.parentNode) h.parentNode.replaceChild(h.__f3dTpl, h);
      h.__f3dTpl = null;
      if (home.parent) { if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(h, home.next); else home.parent.appendChild(h); }
    });
  }
  function ensureDom() {
    if ($('f3dOverlay')) return;
    var o = document.createElement('section'); o.id = 'f3dOverlay'; o.className = 'f3d-overlay'; o.setAttribute('aria-hidden', 'true'); o.setAttribute('aria-label', '全真实验室 3D 第一人称');
    o.innerHTML = '<div class="f3d-wrap" id="f3dWrap"><canvas id="f3dCanvas" class="f3d-canvas"></canvas><div class="f3d-vignette"></div><div class="f3d-cross"><i></i><i></i><b></b></div></div>' +
      '<div class="f3d-top"><div class="f3d-brand"><b>全真实验室 · 真 3D 内核</b><span id="f3dSubject"></span><div class="f3d-switch" id="f3dSwitch" role="tablist" aria-label="切换实验区"></div></div>' +
      '<div class="f3d-actions"><button type="button" id="f3dTasks">安全引导</button><button type="button" id="f3dCurr">实验目录</button><button type="button" id="f3dHelp">帮助 H</button><button type="button" id="f3dNote">便签 N</button><button type="button" id="f3dAnnot">批注 V</button><button type="button" id="f3dTop">俯瞰 G</button><button type="button" id="f3dPerf">性能 T</button><button type="button" id="f3dExit">退出 Esc</button></div></div>' +
      '<div class="f3d-ppe" id="f3dPpe" aria-label="个人防护"></div><div class="f3d-status"><span id="f3dZone"></span><span id="f3dDone"></span><span id="f3dPerfHud" hidden></span></div>' +
      '<div class="f3d-live" id="f3dLive" aria-live="polite"></div>' +
      '<div class="f3d-toast" id="f3dToast" role="status"></div><div class="f3d-prompt idle" id="f3dPrompt"></div>' +
      '<div class="f3d-map" id="f3dMapBox"><canvas id="f3dMap" width="180" height="132"></canvas><span>实验区平面 · 视野扇区</span></div>' +
      '<div class="f3d-help" id="f3dHelpBox" hidden></div>' +
      '<aside class="f3d-notes" id="f3dNotes" aria-hidden="true" aria-label="实验便签与设备批注"><div class="f3d-notes-head"><div><span class="f3d-kicker">实验便签 · 设备批注</span><h3 id="f3dNoteTitle"></h3></div><button type="button" id="f3dNoteClose">收起</button></div><div class="f3d-notes-body" id="f3dNoteBody"></div></aside>' +
      '<div class="f3d-touch" id="f3dTouch" hidden><div class="f3d-stick" id="f3dStick"><i id="f3dKnob"></i></div><div class="f3d-touch-btns"><button type="button" id="f3dAct">操作</button><button type="button" id="f3dTouchNote">便签</button></div></div>' +
      '<section class="fp-bench" id="fpBench" aria-hidden="true"><div class="fp-bench-head"><div><span class="fp-panel-kicker" id="fpBenchKicker"></span><h3 id="fpBenchTitle"></h3></div><button type="button" class="fp-btn" id="fpBenchClose">收起近景</button></div><div class="fp-bench-tabs" id="fpBenchTabs"></div><div class="fp-bench-stage" id="fpBenchStage"><canvas id="fpBenchCanvas"></canvas><div class="fp-bench-hud"><p class="fp-bench-note" id="fpBenchNote"></p><ul id="fpBenchReadout"></ul><p class="fp-bench-link" id="fpBenchLink"></p></div></div></section>' +
      '<aside class="fp-panel" id="fpPanel" aria-label="仪器操作面板"><div class="fp-panel-head"><div><span class="fp-panel-kicker" id="fpPanelKicker"></span><h3 id="fpPanelTitle"></h3></div><button type="button" class="fp-btn" id="fpPanelClose">关闭</button></div><div class="fp-panel-body" id="fpPanelBody"></div></aside>';
    document.body.appendChild(o);
    cache();
  }
  function cache() {
    el = { overlay: $('f3dOverlay'), wrap: $('f3dWrap'), canvas: $('f3dCanvas'), subject: $('f3dSubject'), sw: $('f3dSwitch'), ppe: $('f3dPpe'), zone: $('f3dZone'), done: $('f3dDone'), perfHud: $('f3dPerfHud'), toast: $('f3dToast'), prompt: $('f3dPrompt'), map: $('f3dMapBox'), help: $('f3dHelpBox'), notes: $('f3dNotes'), noteTitle: $('f3dNoteTitle'), noteBody: $('f3dNoteBody'), touch: $('f3dTouch'), stick: $('f3dStick'), knob: $('f3dKnob'), panel: $('fpPanel'), panelBody: $('fpPanelBody'), live: $('f3dLive') };
    el.ctx = el.canvas.getContext('2d'); el.mapCtx = $('f3dMap').getContext('2d');
  }
  function bindUi() {
    $('f3dHelp').addEventListener('click', function () { toggleHelp(); }); $('f3dNote').addEventListener('click', function () { toggleNotes(); }); $('f3dAnnot').addEventListener('click', function () { toggleAnnot(); });
    $('f3dTop').addEventListener('click', function () { toggleOverhead(); }); $('f3dPerf').addEventListener('click', function () { togglePerf(); }); $('f3dExit').addEventListener('click', function () { close(); });
    $('f3dNoteClose').addEventListener('click', function () { S.notesOpen = false; S.annotOpen = false; renderNotes(); });
    $('f3dAct').addEventListener('click', interact); $('f3dTouchNote').addEventListener('click', toggleNotes);
    el.sw.addEventListener('click', function (e) { var b = e.target.closest('[data-sub]'); if (b) switchSubject(b.getAttribute('data-sub')); });
    el.ppe.addEventListener('click', function (e) { var b = e.target.closest('[data-ppe]'); if (b) togglePpe(b.getAttribute('data-ppe')); });
    el.noteBody.addEventListener('click', function (e) { var b = e.target.closest('[data-dev]'); if (b) { S.deviceSel = b.getAttribute('data-dev'); renderNotes(); } });
    window.addEventListener('resize', resize);
    root.addEventListener('blur', function () { S.keys = {}; resetStick(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { S.keys = {}; resetStick(); } });
  }
  function toggleHelp() { S.helpOpen = !S.helpOpen; el.help.hidden = !S.helpOpen; if (S.helpOpen) el.help.innerHTML = '<b>操作说明（与 state().helpOpen 同步）</b>' + KEYS.map(function (k) { return '<p><span class="f3d-kbd">' + k.keys.map(function (x) { return '<kbd>' + esc(x) + '</kbd>'; }).join('') + '</span>' + esc(k.act) + '</p>'; }).join('') + '<p class="f3d-dim">触屏：左下摇杆移动，拖动画面转向，点按画面 = 操作；「便签」按钮 = N，批注在便签面板内。行走时保持稳定平视，靠近工位自动取景；看整层平面用 G 俯瞰。</p>'; }
  function toggleNotes() { var t = targetStation(); if (!S.notesOpen && !t) { toast('先走到实验台前并对准设备（准星高亮），再按 N 看便签', 'warn'); return; } S.notesOpen = !S.notesOpen; renderNotes(); }
  function toggleAnnot() { var t = targetStation(); if (!S.annotOpen && !t) { toast('对准设备后按 V 查看该台设备批注', 'warn'); return; } S.annotOpen = !S.annotOpen; if (S.annotOpen) S.notesOpen = true; renderNotes(); }
  function togglePerf() { S.perfHud = !S.perfHud; el.perfHud.hidden = !S.perfHud; }
  function toggleOverhead() { S.overhead = !S.overhead; S.near = null; applyOverhead(); if (S.stationOpen) closeStation(); toast(S.overhead ? '俯瞰视角：整层平面，G 返回第一人称' : '回到第一人称', ''); }
  function applyOverhead() {
    if (!S.world) return;
    S.world.items.forEach(function (it) { if (it.wall || it.ceil) it.visible = !S.overhead; });
    if (el.overlay) el.overlay.classList.toggle('overhead', S.overhead);
    renderLive();
    S.uiDirty = true;
  }
  function renderSwitch() { el.sw.innerHTML = WD.SUBJECTS.map(function (k) { return '<button type="button" role="tab" class="f3d-chip' + (S.subject === k ? ' on' : '') + '" data-sub="' + k + '" aria-selected="' + (S.subject === k) + '">' + esc(k === 'chem' ? '1 化学' : k === 'bio' ? '2 生物' : '3 物理') + '</button>'; }).join(''); }
  function renderPpe() { var st = ppeState(); el.ppe.innerHTML = '<span class="f3d-ppe-lbl">个人防护</span>' + ppeDefs().map(function (p) { return '<button type="button" class="f3d-chip' + (st[p.id] ? ' on' : '') + '" data-ppe="' + esc(p.id) + '">' + esc(p.name) + (st[p.id] ? ' · 已穿戴' : ' · 未穿戴') + '</button>'; }).join(''); }
  function zoneName() { if (!S.world) return ''; if (S.stationOpen) { var so = S.world.stations.filter(function (x) { return x.id === S.stationOpen; })[0]; if (so) return so.name; } var p = session(S.subject).p, best = null, bd = 2.6; S.world.stations.forEach(function (st) { var d = Math.hypot(st.x - p.x, st.z - p.z); if (d < bd) { bd = d; best = st; } }); return best ? best.name : '实验区走道'; }
  function renderStatus() { var ses = session(S.subject), n = Object.keys(ses.done).length, total = S.world.stations.length; el.subject.textContent = FD.colors[S.subject].label; el.zone.textContent = zoneName(); el.done.textContent = '已记录 ' + n + ' / ' + total + ' 站 · 便签 N · 批注 V'; }
  function targetStation() { if (S.stationOpen) return S.world.stations.filter(function (s) { return s.id === S.stationOpen; })[0] || null; return S.target ? S.world.stations.filter(function (s) { return s.id === S.target; })[0] || null : null; }
  function renderPrompt() {
    var t = targetStation();
    if (S.stationOpen) { el.prompt.className = 'f3d-prompt'; el.prompt.innerHTML = '<span>面板已打开 · <kbd>Esc</kbd> 关闭返回</span>'; return; }
    if (S.target === 'terminal') { el.prompt.className = 'f3d-prompt on'; el.prompt.innerHTML = '<kbd>空格</kbd><span><b>电子终端</b> · 实验信息屏 · 打开当前实验读数与模型</span>'; return; }
    if (t) { var dev = S.device && t.devices.filter(function (d) { return d.id === S.device; })[0]; el.prompt.className = 'f3d-prompt on'; el.prompt.innerHTML = '<kbd>空格</kbd><span><b>' + esc(t.name) + '</b>' + (dev ? ' · ' + esc(dev.name) : '') + ' · ' + esc(t.prompt) + '</span><kbd>N</kbd><span>便签</span><kbd>V</kbd><span>批注</span>'; }
    else { el.prompt.className = 'f3d-prompt idle'; el.prompt.innerHTML = '<span>WASD 走动 · Q / E 转向 · 拖动画面转向 · 空格 操作 · N 便签 · V 批注 · G 俯瞰 · H 帮助</span>'; }
  }
  function renderNotes() {
    S.uiDirty = true;
    var t = targetStation(), note = t && N.get(S.subject, t.kind);
    el.notes.classList.toggle('open', !!(S.notesOpen && note)); el.notes.setAttribute('aria-hidden', String(!(S.notesOpen && note)));
    $('f3dNote').classList.toggle('on', !!(S.notesOpen && note)); $('f3dAnnot').classList.toggle('on', !!(S.annotOpen && note));
    if (!note) { el.noteBody.innerHTML = ''; return; }
    el.noteTitle.textContent = note.title.indexOf(t.name) === 0 ? note.title : t.name + ' · ' + note.title;
    var html = (note.venue ? '<p class="f3d-venue"><b>真实场景</b> ' + esc(note.venue) + '</p>' : '') + '<p class="f3d-what">' + esc(note.what) + '</p><ol class="f3d-how">' + note.how.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ol>';
    var CUR = root.FullLab3DCurriculum, covers = CUR && CUR.primaryAt ? CUR.primaryAt(S.subject, t.kind) : [];
    if (covers.length) html += '<h4 class="f3d-cover-h">本工位承接的高中实验 <span>' + covers.length + ' 项</span></h4><ul class="f3d-covers">' + covers.map(function (e) { return '<li><b>' + esc(e.name) + '</b><em>' + esc(e.module) + ' · ' + esc(e.type) + '</em></li>'; }).join('') + '</ul>';
    html += '<h4 class="f3d-annot-h">设备批注 <span>' + note.devices.length + ' 台 · ' + (S.annotOpen ? '展开' : '折叠') + '</span></h4>';
    if (S.annotOpen) html += '<ul class="f3d-devs">' + note.devices.map(function (d) { var sel = S.deviceSel === d.id || (S.device === d.id && !S.deviceSel); return '<li class="' + (sel ? 'sel' : '') + '"><button type="button" data-dev="' + esc(d.id) + '"><b>' + esc(d.name) + '</b><span>' + esc(d.howTo) + '</span><em>读数：' + esc(d.readout) + '</em></button></li>'; }).join('') + '</ul>';
    else html += '<p class="f3d-dim">' + note.devices.map(function (d) { return esc(d.name); }).join(' · ') + '</p>';
    el.noteBody.innerHTML = html;
    renderLive();
  }

  
  function bindKeys() {
    window.addEventListener('keydown', function (e) {
      if (!S.open) return;
      var c = e.code;
      if (root.LabDataBridge && typeof root.LabDataBridge.isTerminalOpen === 'function' && root.LabDataBridge.isTerminalOpen()) {
        if (c === 'Escape') { e.preventDefault(); root.LabDataBridge.closeTerminal(); }
        return;
      }
      if (c === 'Escape') { e.preventDefault(); if (S.stationOpen) closeStation(); else if (S.notesOpen) { S.notesOpen = false; S.annotOpen = false; renderNotes(); } else close(); return; }
      if (S.stationOpen && (c === 'Space' || c === 'Enter')) return;
      if (c === 'Space' || c === 'Enter' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight') e.preventDefault();
      if (e.repeat) { S.keys[c] = true; return; }
      if (c === 'KeyH') { toggleHelp(); return; } if (c === 'KeyN') { toggleNotes(); return; } if (c === 'KeyV') { toggleAnnot(); return; }
      if (c === 'KeyG') { toggleOverhead(); return; } if (c === 'KeyL') { S.labelsOn = !S.labelsOn; renderLive(); toast(S.labelsOn ? '3D 读数标签：显示' : '3D 读数标签：隐藏', ''); return; }
      if (c === 'KeyT') { togglePerf(); return; } if (c === 'KeyP') { S.paused = !S.paused; toast(S.paused ? '渲染已暂停（P 继续）' : '渲染继续', ''); return; }
      if (c === 'KeyM') { S.mapHidden = !S.mapHidden; el.map.classList.toggle('off', S.mapHidden); return; }
      if (c === 'KeyC') { autoPpe(); return; }
      if (c === 'Digit1' || c === 'Digit2' || c === 'Digit3') { var sub = ['chem', 'bio', 'phy'][Number(c.slice(5)) - 1]; if (sub && sub !== S.subject) switchSubject(sub); return; }
      if (c === 'Space' || c === 'Enter') { interact(); return; }
      S.keys[c] = true;
    });
    window.addEventListener('keyup', function (e) { delete S.keys[e.code]; });
  }
  function autoPpe() { var req = []; S.world.stations.forEach(function (st) { (st.requires || []).forEach(function (id) { if (req.indexOf(id) < 0) req.push(id); }); }); var miss = missingPpe(req); if (!miss.length) { toast('当前实验区所需防护已穿戴齐全', 'ok'); return; } miss.forEach(function (m) { togglePpe(m.id); }); toast('已一键穿戴：' + miss.map(function (m) { return m.name; }).join('、'), 'ok'); }
  function bindPointer() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) {
      if (!S.open) return; if (e.target.closest('button,a,input,select,#f3dStick')) return; if (e.pointerType === 'mouse' && e.button !== 0) return;
      S.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), moved: false };
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {  }
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!S.drag || S.drag.id !== e.pointerId) return; var p = session(S.subject).p;
      var dx = e.clientX - S.drag.x; if (Math.abs(e.clientX - S.drag.sx) + Math.abs(e.clientY - S.drag.sy) > 5) S.drag.moved = true;
      p.ang += dx * 0.0042; S.drag.x = e.clientX; S.drag.y = e.clientY;
    });
    function up(e) { if (!S.drag || S.drag.id !== e.pointerId) return; var d = S.drag; S.drag = null; if (!d.moved && performance.now() - d.t < 380) clickPick(e.clientX, e.clientY); }
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', function (e) { if (S.drag && S.drag.id === e.pointerId) S.drag = null; });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function resetStick() { S.stick = null; S.moveX = 0; S.moveY = 0; if (el.knob) el.knob.style.transform = 'translate(-50%,-50%)'; }
  function bindStick() {
    var stick = el.stick;
    function mv(e) { if (!S.stick) return; var r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width * 0.34, dx = e.clientX - cx, dy = e.clientY - cy, len = Math.hypot(dx, dy); if (len > max) { dx = dx / len * max; dy = dy / len * max; } S.moveX = dx / max; S.moveY = dy / max; el.knob.style.transform = 'translate(calc(-50% + ' + dx.toFixed(1) + 'px), calc(-50% + ' + dy.toFixed(1) + 'px))'; }
    stick.addEventListener('pointerdown', function (e) { e.preventDefault(); S.stick = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (err) {  } mv(e); });
    stick.addEventListener('pointermove', function (e) { if (S.stick === e.pointerId) mv(e); });
    stick.addEventListener('pointerup', function (e) { if (S.stick === e.pointerId) resetStick(); }); stick.addEventListener('pointercancel', function (e) { if (S.stick === e.pointerId) resetStick(); });
  }

  
  function update(dt) {
    var ses = session(S.subject), p = ses.p, k = S.keys, fwd = 0, strafe = 0, turn = 0;
    if (!S.stationOpen) {
      if (k.KeyW || k.ArrowUp) fwd += 1; if (k.KeyS || k.ArrowDown) fwd -= 1; if (k.KeyA) strafe -= 1; if (k.KeyD) strafe += 1;
      if (S.moveY) fwd += -S.moveY; if (S.moveX) strafe += S.moveX;
      var speed = (k.ShiftLeft || k.ShiftRight) ? RUN : SPEED, len = Math.hypot(fwd, strafe); if (len > 1) { fwd /= len; strafe /= len; }
      if (len > 0.02) { var c = Math.cos(p.ang), s = Math.sin(p.ang), vx = (c * fwd - s * strafe) * speed, vz = (s * fwd + c * strafe) * speed; WD.move(S.world, p, vx * dt, vz * dt, WD.PLAYER_R); p.phase += dt * speed * 3.4; p.bob += (Math.sin(p.phase) * 0.012 - p.bob) * Math.min(1, dt * 10); }
      else p.bob += (0 - p.bob) * Math.min(1, dt * 9);
    }
    if (k.KeyQ || k.ArrowLeft) turn -= 1; if (k.KeyE || k.ArrowRight) turn += 1;
    p.ang += turn * TURN * dt;
    S.tick = (S.tick || 0) + 1; if ((S.tick & 1) === 0) updateTarget(); syncModels(dt);
  }
  function camSnapshot() { var p = session(S.subject).p; return { x: p.x, y: EYE + p.bob, z: p.z, yaw: p.ang, pitch: p.pitch }; }
  
  function overheadCamera() {
    var H = S.H, W = S.W, focal = (H / 2) / Math.tan(62 * Math.PI / 360), sf = W / Math.max(1, el.wrap.clientWidth || 960);
    var topPx = 152 * sf, botPx = H - 64 * sf, availH = Math.max(80, botPx - topPx - 20), availW = W * 0.92;
    var d = Math.max(11 * focal / availH, 15 * focal / availW, 9.5), cy = (topPx + botPx) / 2, camZ = 5.5 - (cy - H / 2) * d / focal;
    return C.makeCamera({ x: 7.5, y: d, z: camZ, yaw: -Math.PI / 2, pitch: -Math.PI / 2 + 0.0005, w: W, h: H, far: 40 });
  }
  function camera(dt) {
    var p = session(S.subject).p, cam;
    if (S.overhead) { cam = overheadCamera(); return cam; }
    var base = camSnapshot();
    if (S.near) {
      var n = S.near; n.t = Math.min(1, n.t + dt / NEAR_T); var e = n.t < 0.5 ? 2 * n.t * n.t : 1 - Math.pow(-2 * n.t + 2, 2) / 2;
      var to = n.to || n.from; if (n.back && n.t >= 1) S.near = null;
      cam = C.makeCamera({ x: base.x + (to.x - base.x) * (n.back ? 1 - e : e), y: base.y + (to.y - base.y) * (n.back ? 1 - e : e), z: base.z + (to.z - base.z) * (n.back ? 1 - e : e), yaw: lerpAngle(base.yaw, to.yaw, n.back ? 1 - e : e), pitch: base.pitch + (to.pitch - base.pitch) * (n.back ? 1 - e : e), w: S.W, h: S.H });
      return cam;
    }
    cam = C.makeCamera({ x: base.x, y: base.y, z: base.z, yaw: base.yaw, pitch: base.pitch, w: S.W, h: S.H }); return cam;
  }
  function lerpAngle(a, b, t) { var d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; }
  function nearTarget(st) {
    var p = session(S.subject).p, dx = p.x - st.x, dz = p.z - st.z, L = Math.hypot(dx, dz) || 1;
    var W = S.W || 960, H = S.H || 540, focal = (H / 2) / Math.tan(31 * Math.PI / 180), wrapR = el.wrap.getBoundingClientRect(), rw = Math.max(1, wrapR.width);
    var left = wrapR.left + 8, right = wrapR.right - 8, r, pn = $('fpPanel');
    if (pn && pn.classList.contains('open')) { r = pn.getBoundingClientRect(); if (r.width > 0 && (r.left + r.right) / 2 > wrapR.left + rw / 2) right = Math.min(right, r.left - 4); }
    var gapFrac = Math.max(0.5, Math.min(1, (right - left) / rw)), cxFrac = 0.43;
    var ux = dx / L, uz = dz / L;
    var half = Math.max(0.45, Math.abs(uz) * st.hx + Math.abs(ux) * st.hy);
    var tx = Math.abs(ux) > 1e-5 ? st.hx / Math.abs(ux) : 1e9, tz = Math.abs(uz) > 1e-5 ? st.hy / Math.abs(uz) : 1e9, front = Math.min(tx, tz);
    var d = Math.max(1.05, Math.min(3.2, 2 * half * 1.06 * focal / (gapFrac * 0.92 * W)));
    var eye = 1.42, ay = (st.kind === 'hood' || st.kind === 'culture') ? 1.45 : st.aimY - 0.02;
    var tallTop = { hood: 2.3, culture: 2.32, store: 2.05, safety: 2.82, ppe: 1.86, wash: 1.78 }[st.kind];
    if (tallTop) {
      ay = st.kind === 'safety' ? 1.35 : (st.kind === 'hood' || st.kind === 'culture') ? 1.2 : st.kind === 'wash' ? 1.04 : 1.05;
      var halfH = Math.max(ay * 0.92, tallTop - ay) * 1.04 + 0.08;
      var dFaceV = halfH * focal / (H * 0.32), dFaceW = half * 1.06 * focal / (W * 0.5 * gapFrac * 0.92);
      d = Math.min(5.2, Math.max(front + 0.4, Math.max(dFaceV, dFaceW) + front));
    }
    var maxRoom = 99;
    if (ux > 1e-4) maxRoom = Math.min(maxRoom, (14.4 - st.x) / ux); else if (ux < -1e-4) maxRoom = Math.min(maxRoom, (0.6 - st.x) / ux);
    if (uz > 1e-4) maxRoom = Math.min(maxRoom, (10.4 - st.z) / uz); else if (uz < -1e-4) maxRoom = Math.min(maxRoom, (0.6 - st.z) / uz);
    var minD = front + 0.24, maxD = Math.max(minD, Math.min(d, maxRoom, L + 0.12));
    d = Math.min(maxD, Math.max(minD, d));
    var x = st.x + ux * d, z = st.z + uz * d, w = S.world, tries = 0;
    while (w && d > minD + 0.02 && tries++ < 40) {
      if (x > 0.7 && x < 14.3 && z > 0.7 && z < 10.3 && WD.inside(w, x, z, 0.16)) break;
      d -= 0.07; x = st.x + ux * d; z = st.z + uz * d;
    }
    var yaw = Math.atan2(st.z - z, st.x - x) + Math.atan((0.5 - cxFrac) * W / focal);
    var dpr = S.dpr || 1, cyPx = (152 + (H / dpr - 64)) / 2 * dpr;
    return { x: x, y: eye, z: z, yaw: yaw, pitch: Math.atan2(ay - eye, d) + (cyPx - H / 2) / focal, st: st, d: d };
  }
  function pickAt(sx, sy) {
    var cam = camera(0), eye = [cam.x, cam.y, cam.z], dir = C.rayFromScreen(cam, sx, sy), stream = S.world.stream, picks = stream && stream.enabled !== false ? stream.pickables : S.world.pickables, hit = C.pickRay(picks, eye, dir, 12), st = null, dev = null;
    if (hit && hit.pick === 'terminal') {
      var tm = S.world.terminal, pp = session(S.subject).p;
      if (tm && Math.hypot(tm.x - pp.x, tm.z - pp.z) <= tm.range + 0.4) return { terminal: true, station: null, device: null };
      hit = null;
    }
    if (hit && hit.pick !== 'terminal') { var parts = String(hit.pick).split('.'); st = S.world.stations.filter(function (s) { return s.id === parts[0]; })[0] || null; dev = parts[1] || null; }
    if (!st) { var best = null, bt = 1e9; S.world.colliders.forEach(function (c) { if (!c.station) return; var t = C.rayAABB(eye, dir, c); if (t >= 0 && t < bt) { bt = t; best = c.station; } }); if (best) st = S.world.stations.filter(function (s) { return s.id === best; })[0]; }
    if (!st) return null;
    var p = session(S.subject).p, d = Math.hypot(st.x - p.x, st.z - p.z); if (d > st.range + 0.9) return null;
    return { station: st, device: dev };
  }
  function updateTarget() { var r = pickAt(S.W / 2, S.H / 2); var prev = S.target; S.target = r ? (r.terminal ? 'terminal' : r.station.id) : null; S.device = r && !r.terminal ? r.device : null; if (prev !== S.target) { S.deviceSel = null; renderPrompt(); if (S.notesOpen) renderNotes(); } }
  function terminalNearStation() {
    var p = session(S.subject).p, best = '', bd = 4.2;
    S.world.stations.forEach(function (st) { var d = Math.hypot(st.x - p.x, st.z - p.z); if (d < bd) { bd = d; best = st.id; } });
    return best;
  }
  function openTerminalFrom3D() {
    if (!(root.LabDataBridge && typeof root.LabDataBridge.openTerminal === 'function')) { toast('电子终端未挂载（LabDataBridge 未加载）', 'warn'); return false; }
    S.keys = {}; resetStick();
    root.LabDataBridge.openTerminal({ subject: S.subject, stationId: terminalNearStation(), from3d: true });
    return true;
  }
  function clickPick(sx, sy) {
    if (S.stationOpen) return;
    var r = el.canvas.getBoundingClientRect(), x = (sx - r.left) * (S.W / r.width), y = (sy - r.top) * (S.H / r.height), hit = pickAt(x, y);
    if (hit && hit.terminal) { S.target = 'terminal'; S.device = null; openTerminalFrom3D(); return; }
    if (hit) { S.target = hit.station.id; S.device = hit.device; openStation(hit.station); } else toast('走近并对准设备后再操作（空格）', 'warn');
  }

  
  var ADAPT = {
    bench: function (m) { var x = m.mix || {}; return { a: x.a, b: x.b, mixed: !!(x.result && x.result.ok) }; }, hood: function (m) { var x = m.mix || {}; return { a: x.a, b: x.b, mixed: !!(x.result && x.result.ok) }; },
    instrument: function (m) { var i = m.instrument || {}; return { mode: i.mode, solution: i.solution, calibrated: i.calibrated, rinsed: i.rinsed, massSample: i.weighSample, leveled: i.leveled, tare: i.tare, weighing: i.mass != null }; },
    micro: function (m) { var i = m.micro || {}; return { objective: i.objective, focus: i.focus, light: i.light, sample: i.sample }; },
    mech: function (m) { var i = m.mech || {}; return { tilt: i.tilt, dist: i.dist, ran: i.ran }; },
    elec: function (m) { var i = m.elec || {}; return { u: i.u, r: i.r, closed: i.closed }; },
    optics: function (m) { var i = m.optics || {}; return { mode: i.mode, lambda: i.lambda, d: i.d, L: i.L, dd: i.dd, angle: i.angle }; },
    thermal: function (m) { var i = m.thermal || {}; return { m1: i.m1, t1: i.t1, m2: i.m2, t2: i.t2, mixed: i.mixed }; },
    modern: function (m) { var i = m.modern || {}; return { lambda: i.lambda, w: i.w, intensity: i.intensity, on: i.on }; },
    culture: function (m) { var i = m.culture || {}; return { sample: i.sample, medium: i.medium, hours: i.done ? 24 : 2, done: !!i.done }; },
    wash: function (m) { var i = m.wash || {}; return { on: i.stage >= 4 && i.stage < 6, t: (i.phase || 0) * 60 }; },
    prep: function (m) { var i = m.slide || {}; return { sample: i.sample, stain: i.stain, step: i.progress }; },
    store: function (m) { var i = m.store || {}; return { idx: i.idx || 0 }; }
  };
  function evalModel(stId, kind) { var ses = session(S.subject), mem = ses.memory[stId] || {}, base = ADAPT[kind] ? ADAPT[kind](mem) : {}, params = Object.assign({}, base, ses.sim[stId] || {}); return P.eval(kind, params, ses.simT[stId] || 0, { FD: FD, D: D, kind: kind }); }
  function syncModels(dt) {
    var p = session(S.subject).p, ses = session(S.subject);
    S.world.stations.forEach(function (st) {
      var d = Math.hypot(st.x - p.x, st.z - p.z); if (d > 9) return;
      ses.simT[st.id] = (ses.simT[st.id] || 0) + dt;
      var kind = st.kind, r = evalModel(st.id, kind), v = r ? Object.assign({}, r.visual) : {};
      if (st.kind === 'hood') { var air = P.eval('hoodAir', ses.sim[st.id] || { sash: 0.3, fan: true }, 0, {}); v.sash = +air.visual.sash; v.airflow = air.visual.airflow; WD.setVisual(S.world, st.id, v); ses.sim[st.id] = ses.sim[st.id] || { sash: 0.3, fan: true }; writeReadouts(st, air.readouts.concat(r.readouts.slice(0, 2)), air.warn); return; }
      if (st.kind === 'culture' && r) { v.sash = 0.2; WD.setVisual(S.world, st.id, v); writeReadouts(st, r.readouts, r.warn); return; }
      WD.setVisual(S.world, st.id, v); if (r) writeReadouts(st, r.readouts, r.warn);
    });
  }
  function renderLive() {
    if (!el.live) return; var lv = S.live, on = !!(S.stationOpen && lv && S.labelsOn && !S.overhead);
    el.live.classList.toggle('on', on); el.live.classList.toggle('shift', !!(el.notes && el.notes.classList.contains('open')));
    if (!on) { el.live.innerHTML = ''; return; }
    el.live.innerHTML = '<b>' + esc(lv.name) + '</b>' + lv.rows.map(function (r) { return '<span>' + esc(r) + '</span>'; }).join('') + (lv.warn ? '<em>' + esc(lv.warn) + '</em>' : '');
  }
  function writeReadouts(st, rows, warn) {
    var lb = S.readLabels[st.id]; if (!lb) return; var p = session(S.subject).p, d = Math.hypot(st.x - p.x, st.z - p.z), show = S.labelsOn && d < 4.6 && !S.overhead && !S.stationOpen;
    lb.forEach(function (l, i) { var row = rows && rows[i]; l.hidden = !show || !row; l.text = row ? row.label + ' ' + row.value + row.unit : ''; });
    lb.warn.hidden = !show || !warn; lb.warn.text = warn || '';
    if (st.id === S.stationOpen) { var rs = (rows || []).map(function (r) { return r.label + ' ' + r.value + r.unit; }), key = st.name + '|' + rs.join('|') + '|' + (warn || ''); if (!S.live || S.live.key !== key) { S.live = { key: key, name: st.name, rows: rs, warn: warn || '' }; renderLive(); } }
  }
  function buildReadLabels() {
    if (S.world.baseLabels == null) S.world.baseLabels = S.world.labels.length; S.world.labels.length = S.world.baseLabels; S.tagLabels = [];
    S.readLabels = {}; S.world.stations.forEach(function (st) { var arr = [], top = (st.kind === 'hood' || st.kind === 'culture') ? 2.6 : 1.75; for (var i = 0; i < 3; i++) { var l = { p: [st.x + 0.0, top + (2 - i) * 0.2, st.z], text: '', size: 11, color: '#bfe9ff', bg: 'rgba(6,20,30,0.72)', maxDist: 8, bold: false, hidden: true, pin: true, prio: 2 }; arr.push(l); S.world.labels.push(l); } var w = { p: [st.x, top + 0.72, st.z], text: '', size: 11, color: '#ffd27a', bg: 'rgba(40,24,6,0.78)', maxDist: 8, hidden: true, prio: 3 }; S.world.labels.push(w); arr.warn = w; S.readLabels[st.id] = arr;
      var tag = { p: [st.x, (st.kind === 'hood' || st.kind === 'culture') ? 2.35 : (st.kind === 'ppe' || st.kind === 'store' || st.kind === 'safety' || st.kind === 'wash') ? 2.1 : 1.3, st.z], text: st.name, size: 12, color: '#e9f6f7', bg: 'rgba(6,18,26,0.7)', maxDist: 9, pin: false, prio: 1 }; S.world.labels.push(tag); S.tagLabels = S.tagLabels || []; S.tagLabels.push({ st: st, l: tag });
    });
  }

  
  function resize() {
    S.uiDirty = true;
    if (!el.wrap) return; var r = el.wrap.getBoundingClientRect(), rw = Math.max(320, r.width || 960), rh = Math.max(200, r.height || 540);
    S.dpr = Math.min(1, window.devicePixelRatio || 1) * S.scale; S.W = Math.round(rw * S.dpr); S.H = Math.round(rh * S.dpr); el.canvas.width = S.W; el.canvas.height = S.H;
  }
  
  function safeRect() {
    var wrapR = el.wrap.getBoundingClientRect(), rw = Math.max(1, wrapR.width), sf = (S.W || 960) / rw, L = 8 * sf, T = 112 * sf, R = S.W - 8 * sf, B = S.H - 64 * sf, nb = $('f3dNotes'), pn = $('fpPanel'), r, cx = wrapR.left + rw / 2;
    if (nb && nb.classList.contains('open')) { r = nb.getBoundingClientRect(); if (r.width && r.right > wrapR.left) { if ((r.left + r.right) / 2 < cx) L = Math.max(L, (r.right - wrapR.left + 6) * sf); else R = Math.min(R, (r.left - wrapR.left - 6) * sf); } }
    if (pn && pn.classList.contains('open')) { r = pn.getBoundingClientRect(); if (r.width && r.left < wrapR.right) { if ((r.left + r.right) / 2 < cx) L = Math.max(L, (r.right - wrapR.left + 6) * sf); else R = Math.min(R, (r.left - wrapR.left - 6) * sf); } }
    if (R < L + 80) R = Math.max(L + 80, S.W * 0.5);
    return { minX: L, maxX: R, minY: T, maxY: B };
  }
  function hudObstacles() {
    var wrapR = el.wrap.getBoundingClientRect(), rw = Math.max(1, wrapR.width), sf = (S.W || 960) / rw, out = [], pad = 6 * sf;
    var list = [
      { n: document.querySelector('.f3d-top'), id: 'top' }, { n: $('f3dPpe'), id: 'ppe' }, { n: document.querySelector('.f3d-status'), id: 'status' },
      { n: $('f3dPrompt'), id: 'prompt' }, { n: $('f3dMapBox'), id: 'map' }, { n: $('f3dLive'), id: 'live' }
    ];
    list.forEach(function (o) {
      var n = o.n; if (!n || n.hidden) return; if (n.classList.contains('off')) return;
      if (o.id === 'live' && !n.classList.contains('on')) return;
      var r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return;
      out.push({ x0: (r.left - wrapR.left) * sf - pad, y0: (r.top - wrapR.top) * sf - pad, x1: (r.right - wrapR.left) * sf + pad, y1: (r.bottom - wrapR.top) * sf + pad, id: o.id });
    });
    return out;
  }
  function render(dt) {
    var t0 = performance.now(), cam = camera(dt), bi, baseN = S.world.baseLabels || 0;
    S.cam = cam;
    for (bi = 0; bi < baseN; bi++) S.world.labels[bi].hidden = S.overhead || !!S.stationOpen;
    (S.tagLabels || []).forEach(function (t) {
      var d = Math.hypot(t.st.x - cam.x, t.st.z - cam.z);
      if (t.h == null) t.h = t.l.p[1];
      t.l.maxDist = S.overhead ? 40 : 4.6; t.l.p[1] = S.overhead ? 0.2 : t.h; t.l.size = S.overhead ? 14 : 12;
      t.l.hidden = S.overhead ? false : (S.stationOpen ? t.st.id !== S.stationOpen : d > 4.6);
      t.l.prio = S.overhead ? (S.target === t.st.id ? 2 : 1) : 1;
      t.l.color = S.target === t.st.id ? '#ffe08a' : '#e9f6f7';
    });
    if (!S.safe || S.uiDirty || (S.frames % 20) === 0) { S.safe = safeRect(); S.obstacles = hudObstacles(); S.uiDirty = false; }
    if (S.readLabels) {
      var pp = session(S.subject).p, off = !S.labelsOn || S.overhead || !!S.stationOpen;
      S.world.stations.forEach(function (st) { var lb = S.readLabels[st.id]; if (!lb) return; var hide = off || Math.hypot(st.x - pp.x, st.z - pp.z) > 4.6; if (hide) { lb.forEach(function (l) { l.hidden = true; }); lb.warn.hidden = true; } });
    }
    S.world.safe = S.safe; S.world.obstacles = S.obstacles; S.world.cull = !!S.cullOn; S.world.shiftLabels = true;
    if (S.world.stream && S.world.stream.update) S.world.stream.update(cam, dt == null ? 0.016 : dt, S.overhead);
    var stats = C.render(el.ctx, cam, S.world);
    S.faces = stats.drawn; S.renderMs = stats.ms; S.labelStats = stats.labelStats || null;
    drawMap();
  }
  function drawMap() {
    if (!el.mapCtx) return; var c = el.mapCtx, w = S.world, cell = 10, ox = 15, oy = 11, p = session(S.subject).p;
    c.clearRect(0, 0, 180, 132); c.fillStyle = 'rgba(5,20,27,0.74)'; c.fillRect(0, 0, 180, 132);
    for (var y = 0; y < 11; y++) for (var x = 0; x < 15; x++) { var st = nearest(w.stations, x + 0.5, y + 0.5), k = st.d < 2.4 ? 0.25 * (1 - st.d / 2.8) : 0, t = FD.zoneTints[st.i % FD.zoneTints.length]; c.fillStyle = 'rgb(' + (16 + t[0] * k | 0) + ',' + (42 + t[1] * k | 0) + ',' + (52 + t[2] * k | 0) + ')'; c.fillRect(ox + x * cell, oy + y * cell, cell - 1, cell - 1); }
    c.strokeStyle = 'rgba(84,126,140,0.9)'; c.lineWidth = 2; c.strokeRect(ox, oy, 150, 110);
    var ses = session(S.subject); w.stations.forEach(function (s, i) { var t = FD.zoneTints[i % FD.zoneTints.length]; c.fillStyle = 'rgb(' + t.join(',') + ')'; c.beginPath(); c.arc(ox + s.x * cell, oy + s.z * cell, 3.2, 0, Math.PI * 2); c.fill(); if (ses.done[s.id]) { c.strokeStyle = '#9af0d4'; c.lineWidth = 1.2; c.stroke(); } });
    var px = ox + p.x * cell, py = oy + p.z * cell, ang = p.ang, ac = FD.colors[S.subject].accent;
    c.fillStyle = 'rgba(' + ac.join(',') + ',0.25)'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, 30, ang - 0.65, ang + 0.65); c.closePath(); c.fill();
    c.fillStyle = '#f4fbfa'; c.beginPath(); c.moveTo(px + Math.cos(ang) * 5.5, py + Math.sin(ang) * 5.5); c.lineTo(px + Math.cos(ang + 2.5) * 4, py + Math.sin(ang + 2.5) * 4); c.lineTo(px + Math.cos(ang - 2.5) * 4, py + Math.sin(ang - 2.5) * 4); c.closePath(); c.fill();
  }
  function nearest(sts, x, y) { var best = { d: 1e9, i: 0 }; sts.forEach(function (s, i) { var d = Math.hypot(s.x - x, s.z - y); if (d < best.d) best = { d: d, i: i }; }); return best; }
  function frame(now) {
    if (!S.open || !S.running || S.loopToken !== this.token) return;
    requestAnimationFrame(frame.bind(this));
    var gap = now - (S.last || now); S.last = now;
    var dt = Math.min(0.05, gap / 1000 || 0.016);
    if (S.paused) return;
    if (S.lastDraw && now - S.lastDraw < FRAME_MIN) { update(dt); return; }
    var drewGap = S.lastDraw ? Math.max(FRAME_MIN, now - S.lastDraw) : 16.7; S.lastDraw = now; S.frames++; S.renders++;
    var t0 = performance.now(); update(dt); render(dt); var work = performance.now() - t0;
    S.ema = S.ema * 0.9 + work * 0.1; S.frameMs = +S.ema.toFixed(2);
    S.fpsEma = S.fpsEma * 0.9 + drewGap * 0.1; S.fps = +(1000 / Math.max(FRAME_MIN, S.fpsEma)).toFixed(1);
    if (S.perfHud && el.perfHud) el.perfHud.textContent = 'FPS ' + S.fps + ' · 帧 ' + S.frameMs + ' ms · ' + S.faces + ' 面 · 分辨率 ' + S.W + '×' + S.H + (S.world && S.world.stream ? ' · 细节 ' + S.world.stream.stats.live + '/' + S.world.stream.stats.chunks + ' 块' : '') + (S.paused ? ' · 暂停' : '');
    adapt();
  }
  function adapt() {
    if (S.frames % 45) return;
    if (S.fpsEma > 39 && S.scale > 0.55) { S.scale = Math.max(0.55, S.scale - 0.12); resize(); } else if (S.fpsEma < 29 && S.ema < 16 && S.scale < 1) { S.scale = Math.min(1, S.scale + 0.1); resize(); }
  }
  function bench(n) { n = n || 60; var t0 = performance.now(), faces = 0; for (var i = 0; i < n; i++) { S.paused = false; render(1 / 60); faces += S.faces; } var ms = (performance.now() - t0) / n; return { frames: n, avgMs: +ms.toFixed(2), facesPerFrame: Math.round(faces / n), width: S.W, height: S.H, rafFps: S.fps, rafFrameMs: S.frameMs }; }
  function beginNearBack() {
    var p = session(S.subject).p; p.pitch = EYE_PITCH;
    var cur = S.cam, to = cur ? { x: cur.x, y: cur.y, z: cur.z, yaw: cur.yaw, pitch: cur.pitch } : null;
    S.near = to ? { back: true, t: 0, from: camSnapshot(), to: to } : null;
  }

  
  function openStation(st) {
    if (!st) return false; S.stationOpen = st.id; session(S.subject).p.pitch = EYE_PITCH; el.overlay.classList.add('station-open'); S.keys = {}; resetStick(); S.near = { t: 0, from: camSnapshot(), to: nearTarget(st), back: false };
    if (BENCH) { try { BENCH.open(st); } catch (e) {  } }
    if (STN) STN.open(st, api()); else { el.panel.classList.add('open'); el.panel.setAttribute('aria-hidden', 'false'); $('fpPanelKicker').textContent = st.tag; $('fpPanelTitle').textContent = st.name; el.panelBody.innerHTML = '<div class="fp-note"><b>' + esc(st.name) + '</b><p>' + esc(st.note) + '</p><p>本页未加载精细面板（FullLabFPStations），3D 读数与形态仍由物理模型驱动；按 N 看便签、V 看批注。</p></div>'; }
    S.near.to = nearTarget(st); S.uiDirty = true; S.live = null;
    Object.keys(S.readLabels || {}).forEach(function (id) { if (id !== st.id) S.readLabels[id].forEach(function (l) { l.hidden = true; }); });
    renderNotes(); renderPrompt(); renderLive(); toast('已靠近「' + st.name + '」· 面板可操作 · N 便签 · V 批注 · Esc 返回', 'ok'); return true;
  }
  function closeStation() { S.uiDirty = true; S.live = null; renderLive(); el.overlay.classList.remove('station-open'); if (BENCH) BENCH.close(); if (STN && STN.isOpen()) STN.close(); else { S.stationOpen = null; beginNearBack(); el.panel.classList.remove('open'); el.panel.setAttribute('aria-hidden', 'true'); renderPrompt(); } }
  function interact() { if (!S.open || S.stationOpen) return; if (S.target === 'terminal') { openTerminalFrom3D(); return; } var t = targetStation(); if (t) openStation(t); else toast('走近并对准仪器后再操作（空格）', 'warn'); }

  
  function open(sub) {
    if (!FD.subjects[sub]) sub = 'chem'; if (S.open) close(true);
    ensureDom(); hostTake(); cache(); S.subject = sub; ensureWorld(sub); session(sub); buildReadLabels(); applyOverhead();
    if (root.FullLab && root.FullLab.state && root.FullLab.switch) { try { if (root.FullLab.state().subject !== sub) root.FullLab.switch(sub); } catch (e) {  } }
    S.open = true; S.paused = false; S.stationOpen = null; S.near = null; S.target = null; S.device = null; S.keys = {}; resetStick(); S.lastDraw = 0; S.frames = 0; S.renders = 0; S.tick = 0; S.cam = null; S.fpsEma = 16.7;
    el.overlay.classList.add('open'); el.overlay.setAttribute('aria-hidden', 'false'); document.body.classList.add('f3d-lock');
    S.touch = !!(root.matchMedia && root.matchMedia('(pointer:coarse)').matches); el.touch.hidden = !S.touch; el.overlay.classList.toggle('touch', S.touch);
    renderSwitch(); renderPpe(); S.helpOpen = false; el.help.hidden = true; renderNotes(); renderStatus(); renderPrompt(); el.map.classList.toggle('off', S.mapHidden);
    resize(); start(); toast('已进入 ' + FD.colors[sub].label + ' · WASD 走动 · 拖动看 · 空格 操作 · N 便签 · V 批注', 'ok');
  }
  function close(silent) { if (!S.open) return; if (BENCH) BENCH.close(); if (STN && STN.isOpen()) STN.close(); session(S.subject).p.pitch = EYE_PITCH; S.open = false; S.running = false; S.loopToken = (S.loopToken || 0) + 1; S.stationOpen = null; S.live = null; renderLive(); el.overlay.classList.remove('station-open'); S.keys = {}; resetStick(); el.overlay.classList.remove('open'); el.overlay.setAttribute('aria-hidden', 'true'); hostRestore(); document.body.classList.remove('f3d-lock'); if (!silent) toast('已退出 3D 漫游', ''); }
  function switchSubject(sub) { if (!FD.subjects[sub] || sub === S.subject) return; close(true); open(sub); }
  function start() { if (S.running || !S.open) return; S.running = true; S.last = performance.now(); S.lastDraw = 0; var loop = { token: (S.loopToken = (S.loopToken || 0) + 1) }; requestAnimationFrame(frame.bind(loop)); }
  function teleport(x, z, ang, pitch) { var p = session(S.subject).p; p.x = x; p.z = z; p.ang = ang == null ? p.ang : ang; p.pitch = pitch == null ? p.pitch : pitch; updateTarget(); }
  function lookAt(st) { if (typeof st === 'string') st = S.world.stations.filter(function (s) { return s.id === st; })[0]; if (!st) return false; var p = session(S.subject).p; p.ang = Math.atan2(st.z - p.z, st.x - p.x); p.pitch = Math.atan2(st.aimY - EYE, Math.hypot(st.x - p.x, st.z - p.z)); updateTarget(); return true; }
  root.FullLabFP3D = {
    version: '1.5.0', KEYS: KEYS, open: open, close: close, switch: switchSubject, interact: interact,
    openStation: function (id) { if (!S.open || !S.world) return false; var st = S.world.stations.filter(function (s) { return s.id === id; })[0]; return st ? openStation(st) : false; },
    closeStation: closeStation, api: api, teleport: teleport, lookAt: lookAt, bench: bench, notes: function (kind) { return N.get(S.subject, kind); }, stations: function () { return S.world ? S.world.stations.map(function (s) { var CUR = root.FullLab3DCurriculum; return { id: s.id, kind: s.kind, name: s.name, fpName: s.fpName || s.name, venue: s.venue || '', furn: s.furn || '', x: s.x, z: s.z, hx: s.hx, hy: s.hy, aimY: s.aimY, range: s.range, covers: CUR && CUR.primaryAt ? CUR.primaryAt(S.subject, s.kind).length : 0, devices: s.devices.map(function (d) { return d.id; }) }; }) : []; },
    setSim: function (stId, params) { var ses = session(S.subject); ses.sim[stId] = Object.assign({}, ses.sim[stId] || {}, params); ses.simT[stId] = 0; },
    model: function (stId) { var st = S.world.stations.filter(function (s) { return s.id === stId; })[0]; return st ? evalModel(st.id, st.kind) : null; },
    state: function () { var s = session(S.subject), p = s.p, cm = S.cam; return { open: S.open, subject: S.subject, renderer: 'canvas2d-software', x: +p.x.toFixed(3), y: +p.z.toFixed(3), z: +p.z.toFixed(3), ang: +p.ang.toFixed(4), pitch: +p.pitch.toFixed(4), cam: cm ? { x: +cm.x.toFixed(3), y: +cm.y.toFixed(3), z: +cm.z.toFixed(3), yaw: +cm.yaw.toFixed(4), pitch: +cm.pitch.toFixed(4) } : null, nearTo: S.near && S.near.to ? { x: +S.near.to.x.toFixed(3), y: +S.near.to.y.toFixed(3), z: +S.near.to.z.toFixed(3), pitch: +S.near.to.pitch.toFixed(4), d: S.near.to.d != null ? +S.near.to.d.toFixed(3) : null } : null, zone: zoneName(), target: S.target, device: S.device, stationOpen: S.stationOpen, terminal: S.world && S.world.terminal ? { x: S.world.terminal.x, z: S.world.terminal.z, range: S.world.terminal.range } : null, nearView: !!S.near, done: Object.keys(s.done), memory: s.memory, helpOpen: S.helpOpen, mapHidden: S.mapHidden, notesOpen: S.notesOpen, annotOpen: S.annotOpen, overhead: S.overhead, paused: S.paused, labelsOn: S.labelsOn, perfHud: S.perfHud, touch: S.touch, ppe: ppeState(), fps: S.fps, frameMs: S.frameMs, renderMs: S.renderMs, faces: S.faces, width: S.W, height: S.H, scale: S.scale, dpr: +S.dpr.toFixed(3), frames: S.frames, renders: S.renders, stations: S.world ? S.world.stations.length : 0, labelStats: S.labelStats, obstacles: S.obstacles ? S.obstacles.length : 0, stream: streamState() }; }
  };
  function init() { ensureDom(); bindUi(); bindKeys(); bindPointer(); bindStick(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
