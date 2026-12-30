/* 页内助手 v0.5 · 一句话 → 找 / 去 / 记速记 / 推荐 / 检查 / 回报
   0.5：口述速记直写学习速记（可撤回、可去总览看）；搜索与推荐支持「第一个 / 第二条」指代；做题口令直达真实题库。
   自包含：只加一个 <script>，不改 app.js、不改 index.html 结构。
   语音三层：本机小模型（8090 /api/asr，离线）→ 浏览器语音 → 打字；每层失败都说清原因并能一键回报。
   为什么复用 searchHits：全局搜索已有索引，另建一套会出现两处口径。 */
(function () {
  'use strict';
  if (document.getElementById('wbAssistBtn')) return;

  var open = false;
  var lastSay = '';
  var lastCheck = null;
  var lastMiss = null;
  var lastHeard = null;
  var lastSource = 'text';
  var heardPrefix = '';
  var prevHash = '';
  var history = [];
  var lastChoices = [];
  var CHECK_TIMEOUT_MS = 1500;
  var ASR_TIMEOUT_MS = 30000;
  var SILENCE_STOP_MS = 1300;
  var MAX_TALK_MS = 15000;
  var NO_SPEECH_MS = 6000;

  var asrState = { checked: false, available: false, model: '', warm: false, reason: '', base: '', at: 0 };
  var asrProbe = null;

  var voice = {
    state: 'idle',
    stream: null,
    recorder: null,
    sr: null,
    chunks: [],
    mime: '',
    meter: 0,
    ctx: null,
    analyser: null,
    data: null,
    startedAt: 0,
    speech: false,
    silentMs: 0,
    noise: 0.04,
    cancelled: false,
    pendingStop: false,
    error: '',
    noVad: false,
    finalText: '',
    srError: ''
  };
  var press = { at: 0, held: false, wasIdle: true };
  var lastReleaseAt = 0;

  var SUBJ = [['语文', 'YW'], ['数学', 'SX'], ['英语', 'YY'], ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW'], ['逻辑与思维', 'LJ']];
  var SEC = [
    ['概念', 'concept'], ['方法', 'method'], ['模型', 'model'], ['词汇', 'vocab'], ['语法', 'grammar'],
    ['古文', 'guwen'], ['写作', 'writing'], ['实验卡', 'labs'], ['实验', 'experiment'], ['教材', 'textbook'],
    ['导图', 'map'], ['目的', 'teach'], ['深化', 'deepen'], ['必背', 'recite'], ['背诵', 'recite'],
    ['作文', 'write'], ['阅读', 'read'], ['答题', 'answer'], ['目录', 'tax']
  ];
  var PAGES = [
    { words: ['设置', '外观', '主题', '夜间', '白天'], settings: true },
    { words: ['总览', '首页', '今天', '今日'], hash: '#today' },
    { words: ['配图库', '配图', '图库', '插图'], hash: '#figures' },
    { words: ['解行相应', '知识库', '知识'], hash: '#knowledge' },
    { words: ['真实题库', '练习', '做题', '刷题', '题库', '真题'], hash: '#practice' },
    { words: ['方法'], hash: '#methods' },
    { words: ['工具', '工具箱', '巧传成范'], hash: '#toolbox' },
    { words: ['建设区', '法依程式', '法条', '决策'], hash: '#build' },
    { words: ['状态', '自检'], hash: '#status' },
    { words: ['周期表', '元素表'], hash: '#periodic' },
    { words: ['导图', '逻辑地图', '地图'], hash: '#map' }
  ];
  var ALIAS = [
    ['解行相印', '解行相应'], ['解行箱应', '解行相应'], ['解形相应', '解行相应'], ['结行相应', '解行相应'], ['解行向应', '解行相应'],
    ['巧传成帆', '巧传成范'], ['巧传神范', '巧传成范'], ['巧传成饭', '巧传成范'], ['巧传程范', '巧传成范'], ['巧传成犯', '巧传成范'],
    ['法医程式', '法依程式'], ['法依程序', '法依程式'], ['法医程序', '法依程式'], ['法一程式', '法依程式'], ['法依成式', '法依程式'],
    ['配图裤', '配图库'], ['配图书', '配图库'], ['陪图库', '配图库'],
    ['学清', '学情'], ['总缆', '总览'], ['纵览', '总览'], ['字检', '自检'], ['自见', '自检'],
    ['逻辑地涂', '逻辑地图'], ['真实题酷', '真实题库'],
    ['既速即', '记速记'], ['记速即', '记速记'], ['既速记', '记速记'], ['机速记', '记速记'],
    ['纪速记', '记速记'], ['即速记', '记速记'], ['既速计', '记速记'], ['计速记', '记速记'], ['记速计', '记速记'],
    ['以数计', '记速记'], ['以速记', '记速记'], ['已速记', '记速记'], ['一速记', '记速记'], ['议速记', '记速记'],
    ['易速记', '记速记'], ['及速记', '记速记'], ['依速记', '记速记'], ['以速计', '记速记'], ['已速计', '记速记'],
    ['错提', '错题'], ['错体', '错题']
  ];
  var QN_SUB = [['逻辑与思维', 'ALL'], ['语文', 'YW'], ['数学', 'SX'], ['英语', 'YY'], ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW']];
  var QN_KIND = [['错题', 'wrong'], ['疑问', 'question'], ['待办', 'todo'], ['复盘', 'review'], ['总结', 'review'], ['知识点', 'point'], ['要点', 'point']];
  var QN_SUB_NAME = { SX: '数学', YW: '语文', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
  var QN_KIND_NAME = { point: '要点', wrong: '错题', question: '疑问', todo: '待办', review: '复盘' };
  var draftState = null;
  function AD() { return (window.WB && WB.assistantDraft) || {}; }
  function readMemories() { return typeof AD().readMemories === 'function' ? AD().readMemories() : []; }
  function addMemory(t, s) { return typeof AD().addMemory === 'function' ? AD().addMemory(t, s) : null; }
  function removeMemory(id) { if (typeof AD().removeMemory === 'function') AD().removeMemory(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function count(k) { try { return Number(window.COUNT && window.COUNT[k]) || 0; } catch (e) { return 0; } }
  function hashDate() {
    var d = new Date();
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function normText(s) {
    var decimals = [];
    var text = String(s || '').replace(/\d+(?:\.\d+)+/g, function (m) {
      decimals.push(m);
      return '__DEC' + (decimals.length - 1) + '__';
    });
    var t = text.replace(/[\s，。！？、,.!?；;：:\u3000]/g, '');
    ALIAS.forEach(function (a) { t = t.split(a[0]).join(a[1]); });
    var prev;
    do {
      prev = t;
      t = t.replace(/^(嗯|啊|哎|那个|就是|请|麻烦|帮我|帮忙|给我|我想|我要|我看看|看看|能不能帮我|能不能|你可以|可以|现在|然后)+/, '');
    } while (t !== prev);
    decimals.forEach(function (d, i) { t = t.split('__DEC' + i + '__').join(d); });
    return t;
  }

  function asrBase() {
    if (window.WB_ASR_BASE) return String(window.WB_ASR_BASE).replace(/\/?$/, '/');
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return 'http://127.0.0.1:8090/';
    return '';
  }

  function fetchTimeout(url, opts, ms) {
    return new Promise(function (resolve, reject) {
      var ctl = window.AbortController ? new AbortController() : null;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (ctl) { try { ctl.abort(); } catch (e) {} }
        reject(new Error('timeout'));
      }, ms);
      var o = Object.assign({}, opts || {});
      if (ctl) o.signal = ctl.signal;
      fetch(url, o).then(function (r) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve(r);
      }, function (e) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  function probeAsr(force) {
    if (asrProbe && !force) return asrProbe;
    var base = asrBase();
    if (!base) {
      asrState = { checked: true, available: false, model: '', warm: false, reason: '不在本机页面（或线上版），未接本地语音', base: '', at: Date.now() };
      asrProbe = Promise.resolve(asrState);
      return asrProbe;
    }
    asrProbe = fetchTimeout(base + 'api/asr/health', { cache: 'no-store' }, CHECK_TIMEOUT_MS).then(function (r) {
      return r.json();
    }).then(function (j) {
      var d = (j && j.ok && j.data) || {};
      if (d.available) {
        asrState = {
          checked: true, available: true, model: d.model || 'small', warm: !!d.warm,
          reason: '本机小模型（faster-whisper ' + (d.model || 'small') + '）', base: base, at: Date.now()
        };
      } else {
        asrState = {
          checked: true, available: false, model: '', warm: false,
          reason: '本地语音服务在线，但未装齐：' + ((d.missing && d.missing.join('/')) || '见健康接口'),
          base: base, at: Date.now()
        };
      }
      return asrState;
    }).catch(function () {
      asrState = { checked: true, available: false, model: '', warm: false, reason: '本地语音服务未启动（127.0.0.1:8090）', base: base, at: Date.now() };
      return asrState;
    }).then(function (st) {
      var mic = document.querySelector('#wbAssist [data-wa-mic]');
      if (mic) mic.title = micTip();
      return st;
    });
    return asrProbe;
  }

  function ensureAsrFresh() {
    if (!asrState.checked || Date.now() - asrState.at > 5000) return probeAsr(true);
    return Promise.resolve(asrState);
  }

  function hasSR() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function hasMedia() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }

  function voiceSummary() {
    if (!asrState.checked) return '语音检查中……';
    if (asrState.available) return '本机小模型（离线）';
    if (hasSR()) return '浏览器语音（需联网）；本地语音未就绪：' + asrState.reason;
    return '仅打字：' + asrState.reason;
  }
  function micTip() {
    return '语音：' + voiceSummary() + '。点一下开始，说完自动停；按住说、松手即停；Esc 取消';
  }

  function shell() {
    var dock = document.getElementById('wbDock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'wbDock';
      dock.className = 'wb-dock';
      dock.setAttribute('role', 'group');
      dock.setAttribute('aria-label', '快捷操作');
      document.body.appendChild(dock);
    }
    var btn = document.createElement('button');
    btn.id = 'wbAssistBtn';
    btn.className = 'wb-dock-btn wb-dock-ask';
    btn.type = 'button';
    btn.title = '打开页内助手（Alt+Q）';
    btn.setAttribute('aria-label', '打开页内助手');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="dock-ico">◉</span><span class="dock-tx">问一问</span>';
    var box = document.createElement('div');
    box.id = 'wbAssist';
    box.innerHTML =
      '<div class="wa-head"><b>页内助手</b><span id="wbAssistCtx">找 · 去 · 记 · 推荐 · 检查</span>' +
      '<button type="button" data-wa-report-head title="遇到问题，一键回报" aria-label="回报问题" style="font-size:12px">报</button>' +
      '<button type="button" data-wa-close aria-label="关闭">×</button></div>' +
      '<div class="wa-in"><input id="wbAssistIn" aria-label="对助手说一句话" placeholder="说一句：下一步 / 哪有离子反应 / 记速记 化学 错题 …" autocomplete="off">' +
      '<button type="button" class="wa-mic" data-wa-mic title="语音输入"><span class="wa-wave"><i></i><i></i><i></i></span><span class="wa-mic-tx">听</span></button><button type="button" class="wa-go" data-wa-go>办</button></div>' +
      '<div class="wa-chips"><button type="button" data-wa-chip="今天该干什么">今天该干什么</button><button type="button" data-wa-chip="检查一下">检查一下</button><button type="button" data-wa-chip="哪有离子反应">哪有离子反应</button><button type="button" data-wa-chip="记速记">记速记</button></div>' +
      '<div class="wa-chips" id="wbAssistRecent" style="display:none"></div>' +
      '<div class="wa-out" id="wbAssistOut" aria-live="polite"></div>';
    dock.appendChild(btn);
    document.body.appendChild(box);

    btn.addEventListener('click', function () { toggle(); });
    box.querySelector('[data-wa-close]').addEventListener('click', function () { toggle(false); });
    box.querySelector('[data-wa-report-head]').addEventListener('click', function () { reportUi(''); });
    box.querySelector('[data-wa-go]').addEventListener('click', submit);
    box.querySelectorAll('[data-wa-chip]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-wa-chip');
        if (t === '记速记') {
          prefillInput('记速记 ');
          var inp = document.getElementById('wbAssistIn');
          if (inp) inp.placeholder = '记速记 化学 错题 离子反应没看懂（学科和类型可省）';
          return;
        }
        document.getElementById('wbAssistIn').value = t;
        submit();
      });
    });
    var recent = document.getElementById('wbAssistRecent');
    recent.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-wa-recent]') : null;
      if (!b) return;
      var t = b.getAttribute('data-wa-recent');
      lastHeard = null;
      lastSource = 'text';
      handle(t, 'text');
    });
    var mic = box.querySelector('[data-wa-mic]');
    mic.addEventListener('pointerdown', function (e) {
      if (e.button != null && e.button !== 0) return;
      press.at = Date.now();
      press.held = true;
      press.wasIdle = voice.state === 'idle';
      if (voice.state === 'idle') micActivate();
    });
    function releasePress() {
      if (!press.held) return;
      press.held = false;
      lastReleaseAt = Date.now();
      var heldMs = Date.now() - press.at;
      if (voice.state === 'starting' && heldMs >= 450) { voice.pendingStop = true; return; }
      if (voice.state !== 'recording' && voice.state !== 'browser') return;
      if (heldMs >= 450 || !press.wasIdle) stopVoice(true);
    }
    mic.addEventListener('pointerup', releasePress);
    mic.addEventListener('pointercancel', releasePress);
    mic.addEventListener('click', function (e) {
      if (e.detail === 0) {
        if (voice.state === 'idle') micActivate();
        else stopVoice(true);
      }
    });
    document.getElementById('wbAssistIn').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (e.key === 'Escape') {
        if (voice.state === 'recording' || voice.state === 'browser' || voice.state === 'starting') {
          e.preventDefault();
          cancelVoice();
          out('<div class="wa-t">已取消语音。</div>');
        } else {
          toggle(false);
        }
      }
      e.stopPropagation();
    });
    document.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); toggle(); return; }
      if (e.key === 'Escape' && open) {
        if (voice.state === 'recording' || voice.state === 'browser' || voice.state === 'starting') {
          e.preventDefault();
          cancelVoice();
          out('<div class="wa-t">已取消语音。</div>');
          return;
        }
        toggle(false);
      }
    });
    document.addEventListener('pointerdown', function (e) {
      if (!open || !e.target.closest) return;
      if (e.target.closest('#wbAssist') || e.target.closest('#wbDock')) return;
      toggle(false);
    }, true);
    probeAsr(false);
  }

  function ctxLabel() {
    var k = ((document.querySelector('#view .page-head .kicker') || {}).textContent || '').trim();
    var t = ((document.getElementById('crumbTitle') || {}).textContent || '').trim();
    if (!k) return t.slice(0, 32) || '当前页';
    if (!t || k === t || k.slice(-t.length) === t) return k.slice(0, 32);
    return (k + ' · ' + t).slice(0, 32);
  }

  function hello() {
    var el = document.getElementById('wbAssistOut');
    if (!el) return;
    var page = ctxLabel();
    var ctx = document.getElementById('wbAssistCtx');
    if (ctx) ctx.textContent = page;
    out('<div class="wa-t">现在是「' + esc(page) + '」，直接说，不必记口令：</div>' +
      '<div class="wa-row" data-wa-hint>找内容 / 去页面<small>例：哪有离子反应、打开化学第三章</small></div>' +
      '<div class="wa-row" data-wa-hint>取走零件或卡片<small>例：取走 view.map、取走 离子反应；也可说「取用模块」</small></div>' +
      '<div class="wa-row" data-wa-hint>下一步 · 快速记一笔<small>例：说「下一步」直接开最该做的；说「记一笔」开速记抽屉</small></div>' +
      '<div class="wa-row" data-wa-hint>记速记 · 检查一下 · 今天该干什么<small>语音点「听」；Alt+Q 开关</small></div>');
  }

  function toggle(force) {
    open = typeof force === 'boolean' ? force : !open;
    var box = document.getElementById('wbAssist');
    var btn = document.getElementById('wbAssistBtn');
    if (!box) return;
    if (open && window.WB && WB.exportUi && typeof WB.exportUi.close === 'function') WB.exportUi.close();
    if (!open) cancelVoice();
    box.classList.toggle('on', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      probeAsr(false);
      if (!document.getElementById('wbAssistOut').innerHTML.trim()) hello();
      else { var ctx = document.getElementById('wbAssistCtx'); if (ctx) ctx.textContent = ctxLabel(); }
      setTimeout(function () { var inp = document.getElementById('wbAssistIn'); if (inp) inp.focus(); }, 30);
    }
  }

  function out(html) {
    if (heardPrefix) { html = heardPrefix + html; heardPrefix = ''; }
    var el = document.getElementById('wbAssistOut');
    if (!el) return;
    el.innerHTML = html;
    el.classList.remove('wa-fresh');
    void el.offsetWidth;
    el.classList.add('wa-fresh');
  }

  function submit() {
    var input = document.getElementById('wbAssistIn');
    var text = String(input.value || '').trim();
    if (!text) return;
    input.value = '';
    lastHeard = null;
    lastSource = 'text';
    handle(text, 'text');
  }

  function prefillInput(text) {
    var inp = document.getElementById('wbAssistIn');
    if (!inp) return;
    inp.value = String(text || '');
    inp.focus();
    try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {}
  }

  function pushHistory(text) {
    if (!text) return;
    if (history[history.length - 1] !== text) history.push(text);
    if (history.length > 6) history = history.slice(-6);
    renderRecent();
  }

  function renderRecent() {
    var box = document.getElementById('wbAssistRecent');
    if (!box) return;
    var items = history.slice(-4).reverse();
    if (!items.length) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.style.display = '';
    box.innerHTML = '<span class="wa-t" style="width:100%;margin:0">最近</span>' + items.map(function (t) {
      return '<button type="button" data-wa-recent="' + esc(t) + '">' + esc(t.length > 16 ? t.slice(0, 16) + '…' : t) + '</button>';
    }).join('');
  }

  function wireChoice(el, fn) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.addEventListener('click', fn);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
    });
  }

  function parseQuickNote(t) {
    var m = String(t || '').match(/^(?:记速记|记笔记|记一条|记个速记|速记一下|速记|记到速记|写条速记)/);
    if (!m) return null;
    var rest = t.slice(m[0].length);
    var subject = '', kind = '', changed = true;
    while (rest && changed && (!subject || !kind)) {
      changed = false;
      if (!subject) {
        for (var i = 0; i < QN_SUB.length; i++) {
          if (rest.indexOf(QN_SUB[i][0]) === 0) { subject = QN_SUB[i][1]; rest = rest.slice(QN_SUB[i][0].length); changed = true; break; }
        }
        if (changed) continue;
      }
      if (!kind) {
        for (var j = 0; j < QN_KIND.length; j++) {
          if (rest.indexOf(QN_KIND[j][0]) === 0) { kind = QN_KIND[j][1]; rest = rest.slice(QN_KIND[j][0].length); changed = true; break; }
        }
      }
    }
    return { subject: subject || 'ALL', kind: kind || 'point', content: rest };
  }

  function pickChoice(raw) {
    if (!lastChoices.length) {
      return out('<div class="wa-t">现在没有候选列表。</div><div class="wa-row" data-wa-hint>先问「哪有离子反应」或「今天该干什么」，出列表后再按序号说「第一个 / 第二个」。</div>');
    }
    var n = cnNum(raw);
    if (!n || n > lastChoices.length) {
      return out('<div class="wa-t">只有 ' + lastChoices.length + ' 条，选 1–' + lastChoices.length + '。</div>');
    }
    var c = lastChoices[n - 1];
    out('<div class="wa-t">选 ' + n + '：' + esc(c.label) + '</div>');
    c.run();
  }

  function quickNote(t) {
    var p = parseQuickNote(t);
    if (!p || !p.content) {
      return out('<div class="wa-t">要记什么？</div><div class="wa-row" data-wa-hint>说「记速记 化学 错题 离子反应没看懂」<small>学科与类型（错题 / 疑问 / 待办 / 复盘 / 要点）可省</small></div>');
    }
    var qn = window.WB && window.WB.quickNotes;
    if (!qn || typeof qn.add !== 'function') {
      return fail('助手', '速记接口没加载（WB.quickNotes 不可用，today 模块未就绪）', '记速记');
    }
    var note;
    try { note = qn.add(p.content, p.subject, p.kind); } catch (e) {
      return fail('助手', '写入速记出错：' + (e.message || e), '记速记');
    }
    if (!note) return fail('助手', '速记没写进去（内容为空或保存失败）', '记速记');
    var subName = QN_SUB_NAME[p.subject] || p.subject;
    var kindName = QN_KIND_NAME[p.kind] || p.kind;
    out('<div class="wa-t">已记入学习速记：' + esc(subName) + ' · ' + esc(kindName) + '</div>' +
      '<div class="wa-row" data-wa-hint>「' + esc(p.content) + '」<small>存在本机学习速记里，与总览页是同一份</small></div>' +
      '<div class="wa-row" data-wa-hint>总览「学习速记」能看、能补附件标记已处理；补录时对 AI 说「补录速记」或点「复制给 AI」。</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-qn-open>去总览看</button><button type="button" class="wa-btn" data-wa-qn-undo>撤回这条</button></div>');
    var openB = document.querySelector('#wbAssistOut [data-wa-qn-open]');
    if (openB) openB.addEventListener('click', function () {
      var cur = '';
      try { cur = state.view; } catch (e) {}
      if (String(location.hash || '').replace(/^#\/?/, '') !== 'today') location.hash = '#today';
      if (cur === 'today' && typeof window.render === 'function') { try { window.render(); } catch (e) {} }
      out('<div class="wa-t">已到 #today</div><div class="wa-row" data-wa-hint>学习速记在总览第一块，刚记的那条在最上面。</div>');
      setTimeout(function () { if (open) toggle(false); }, 650);
    });
    var undoB = document.querySelector('#wbAssistOut [data-wa-qn-undo]');
    if (undoB) undoB.addEventListener('click', function () {
      try { qn.remove(note.id); } catch (e) {}
      out('<div class="wa-t">已撤回这条速记。</div>');
    });
  }

  function cleanSpeech(t) { return typeof AD().cleanSpeech === 'function' ? AD().cleanSpeech(t) : String(t || '').trim(); }
  function inferIntent(t) { return typeof AD().inferIntent === 'function' ? AD().inferIntent(t) : 'search'; }
  function makeDraft(t, k, v) { return AD().makeDraft(t, k, v); }
  function draftHtml(d) { return AD().draftHtml(d); }
  function readDraftForm() {
    var d = draftState; if (!d) return null;
    var q = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
    var titleEl = document.getElementById('wbDraftTitle');
    if (titleEl) d.title = titleEl.value;
    var noteEl = document.getElementById('wbDraftNote');
    if (noteEl) d.note = noteEl.value;
    var minEl = document.getElementById('wbDraftMin');
    if (minEl) d.minutes = Math.max(5, Math.min(240, +minEl.value || 15));
    var contentEl = document.getElementById('wbDraftContent');
    if (contentEl) d.content = contentEl.value;
    var subjEl = document.getElementById('wbDraftSubj');
    if (subjEl) d.subject = subjEl.value || 'ALL';
    var targetEl = document.getElementById('wbDraftTarget');
    if (targetEl) d.target = targetEl.value;
    var nkEl = document.getElementById('wbDraftNoteKind');
    if (nkEl) d.noteKind = nkEl.value;
    return d;
  }
  function showDraft(d) {
    draftState = d;
    lastChoices = [];
    out(draftHtml(d));
    bindDraft();
  }
  function saveDraft() {
    var d = readDraftForm(); if (!d) return;
    var orig = d.raw;
    if (d.kind === 'plan') {
      var title = String(d.title || '').trim() || cleanSpeech(orig);
      if (!title) return out('<div class="wa-t">行动写空了，先补一句要做什么。</div>');
      if (d.target === 'task') {
        var addTask = window.WB && WB.tasks && typeof WB.tasks.add === 'function' ? WB.tasks.add : null;
        if (addTask) {
          var task = addTask({ title: title, note: String(d.note || ''), minutes: d.minutes || 15, subject: d.subject && d.subject !== 'ALL' ? d.subject : '' });
          if (task) {
            draftState = null;
            out('<div class="wa-t">已加入今日任务：' + esc(task.title) + '</div><div class="wa-row" data-wa-hint>预计 ' + (task.minutes || 15) + ' 分钟' + (d.note ? ' · ' + esc(d.note) : '') + '<small>在总览「今日任务」里，和手动添加的任务同一份</small></div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-qn-open>去总览看</button></div>');
            bindSavedOpen('task');
            return;
          }
        }
        d.target = 'plan';
      }
      var qn = window.WB && WB.quickNotes;
      if (!qn || typeof qn.add !== 'function') return fail('助手', '速记接口不可用，无法保存规划', '保存规划');
      var planText = '【规划】' + title + (d.when && d.when !== '今天' ? '（' + d.when + '）' : '') + (d.note ? ' · ' + d.note : '');
      var pnote = qn.add(planText, d.subject || 'ALL', 'todo');
      if (!pnote) return fail('助手', '规划没写进去', '保存规划');
      draftState = null;
      out('<div class="wa-t">已记成规划（学习速记·待办）</div><div class="wa-row" data-wa-hint>「' + esc(planText) + '」<small>在总览「学习速记」里，可补录为正式计划</small></div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-qn-open>去总览看</button><button type="button" class="wa-btn" data-wa-qn-undo>撤回这条</button></div>');
      bindSavedOpen('note');
      bindUndoNote(qn, pnote.id);
      return;
    }
    if (d.kind === 'memory') {
      var content = String(d.content || '').trim();
      if (!content) return out('<div class="wa-t">记忆内容是空的。</div>');
      var item = addMemory(content, d.subject);
      if (!item) return fail('助手', '这条记忆没写进去', '记忆');
      draftState = null;
      out('<div class="wa-t">已记住这条约定</div><div class="wa-row" data-wa-hint>「' + esc(item.text) + '」<small>长期保存在本机；可在 设置 → 通用 → 助手记忆 查看或删除</small></div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-mem-open>去设置查看</button></div>');
      var mb = document.querySelector('#wbAssistOut [data-wa-mem-open]');
      if (mb) mb.addEventListener('click', function () { try { window.WBSettings && WBSettings.open('general'); } catch (e) {} });
      return;
    }
    var noteContent = String(d.content || '').trim();
    if (!noteContent) return out('<div class="wa-t">速记内容是空的。</div>');
    var qn2 = window.WB && WB.quickNotes;
    if (!qn2 || typeof qn2.add !== 'function') return fail('助手', '速记接口不可用', '速记');
    var n2 = qn2.add(noteContent, d.subject || 'ALL', d.noteKind || 'point');
    if (!n2) return fail('助手', '速记没写进去', '速记');
    draftState = null;
    out('<div class="wa-t">已记入学习速记：' + esc(QN_SUB_NAME[d.subject] || '通用') + ' · ' + esc(QN_KIND_NAME[d.noteKind] || '要点') + '</div><div class="wa-row" data-wa-hint>「' + esc(noteContent) + '」<small>在总览「学习速记」里，与手动记的同一份</small></div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-qn-open>去总览看</button><button type="button" class="wa-btn" data-wa-qn-undo>撤回这条</button></div>');
    bindSavedOpen('note');
    bindUndoNote(qn2, n2.id);
  }
  function bindSavedOpen(kind) {
    var openB = document.querySelector('#wbAssistOut [data-wa-qn-open]');
    if (openB) openB.addEventListener('click', function () {
      location.hash = '#today';
      out('<div class="wa-t">已到总览</div><div class="wa-row" data-wa-hint>' + (kind === 'task' ? '刚加的任务在「今日任务」里。' : '刚记的内容在「学习速记」里。') + '</div>');
      setTimeout(function () { if (open) toggle(false); }, 650);
    });
  }
  function bindUndoNote(qn, id) {
    var undoB = document.querySelector('#wbAssistOut [data-wa-qn-undo]');
    if (undoB) undoB.addEventListener('click', function () {
      try { qn.remove(id); } catch (e) {}
      out('<div class="wa-t">已撤回这条内容。</div>');
    });
  }
  function bindDraft() {
    var save = document.querySelector('#wbAssistOut [data-wa-draft-save]');
    if (save) save.addEventListener('click', saveDraft);
    var redo = document.querySelector('#wbAssistOut [data-wa-draft-redo]');
    if (redo) redo.addEventListener('click', function () {
      if (!draftState) return;
      var cur = readDraftForm();
      var next = makeDraft(cur.raw, cur.kind, (cur.variant || 1) + 1);
      next.subject = cur.subject || next.subject;
      next.target = cur.target || next.target;
      showDraft(next);
    });
    var srch = document.querySelector('#wbAssistOut [data-wa-draft-search]');
    if (srch) srch.addEventListener('click', function () {
      if (!draftState) return;
      search(draftState.raw);
    });
  }
  function bindDraftFallback(kw) {
    var b = document.querySelector('#wbAssistOut [data-wa-draft-fallback]');
    if (!b) return;
    b.addEventListener('click', function () {
      var d = makeDraft(kw, inferIntent(kw) === 'search' ? 'note' : inferIntent(kw), 1);
      showDraft(d);
    });
  }

  var lastCoreState = null;
  function coreTry(text) {
    var core = window.WB && WB.assistantCore, all = window.WB && WB.palette && typeof WB.palette.allHits === 'function' ? WB.palette.allHits : null;
    if (!core || typeof core.ask !== 'function' || !all) return null;
    function hits(q) {
      var raw = []; try { raw = all(q) || []; } catch (e) { raw = []; }
      return raw.map(function (h) { var type = (h && h.type) || '', id = (h && (h.id || h.cardId || h.boardId || h.labId || h.title)) || ''; var ref = (h && (h.ref || h.hash)) || (type === '题号' ? ('question:' + (h.title || id)) : ('hit:' + type + ':' + id)); return Object.assign({}, h, { ref: ref, kind: (h && h.kind) || (type === '题号' ? 'question' : '') }); });
    }
    var admission = (WB.assistantEvidence && WB.assistantEvidence.admission) || window.WB_ASSIST_ADMISSION || {};
    return core.ask(text, { allHits: hits, resolve: WB.router && WB.router.resolve, suggestions: ['#today', '#map', '#practice'], admission: admission });
  }
  function coreRefClick(ref, d) { if (!ref) return; var hits = d && Array.isArray(d.hits) ? d.hits : []; for (var i = 0; i < hits.length; i += 1) if (hits[i] && hits[i].ref === ref) { jump(hits[i]); return; } if (ref.charAt(0) === '#') { nav(ref); return; } if (ref.indexOf('hit:') === 0 || ref.indexOf('question:') === 0) { var tail = ref.split(':').pop(); if (tail) search(tail); } }
  function coreChoiceClick(choice) { if (!choice) return; var d = coreTry(choice.label || ''); if (d && d.status === 'OK' && d.html) { renderCoreDecision(d); return; } if (choice.ref && choice.ref.charAt(0) === '#') { nav(choice.ref); return; } out('<div class="wa-t">已选：' + esc(choice.label || '') + '</div><div class="wa-row" data-wa-hint>可以继续用更短的关键词找，或直接说「打开总览」。</div>'); }
  function coreActClick(actionId, d) { if (actionId === 'act.start') return doNextBest(); if (actionId === 'act.alternate') return doNextBestAlt(); if (actionId === 'act.dismiss') return doDismissBest(); if (actionId === 'act.undo') return undoNav(); if (actionId === 'act.note') return openQuickNote(); if (actionId === 'act.plan') return recommend(); if (actionId === 'act.memory') return showDraft(makeDraft(lastSay || '', 'memory', 1)); if (actionId === 'act.filter') return go('真实题库'); if (actionId === 'act.take') { try { if (window.WB && WB.exportUi && typeof WB.exportUi.openParts === 'function') WB.exportUi.openParts(''); } catch (e) {} return out('<div class="wa-t">已打开模块零件库。</div><div class="wa-row" data-wa-hint>点任一行「取走」存进零件架。</div>'); } if (actionId === 'act.open') { var first = d && d.hits && d.hits[0]; return first ? jump(first) : nav('#today'); } out('<div class="wa-t">已收到。</div><div class="wa-row" data-wa-hint>需要时可直接继续问，或说「打开总览」。</div>'); }
  function renderCoreDecision(d) {
    if (!d || !d.html) return false;
    out(d.html); lastCoreState = d;
    if (d.status === 'AMBIGUOUS' && Array.isArray(d.choices)) lastChoices = d.choices.map(function (c) { return { label: c.label || '', run: function () { coreChoiceClick(c); } }; });
    else if (Array.isArray(d.hits)) lastChoices = d.hits.slice(0, 9).map(function (h) { return { label: (h.title || h.label || ''), run: function () { jump(h); } }; });
    var rootEl = document.getElementById('wbAssistOut');
    if (rootEl) { rootEl.querySelectorAll('[data-wa-act]').forEach(function (b) { b.addEventListener('click', function () { coreActClick(b.getAttribute('data-wa-act'), d); }); }); rootEl.querySelectorAll('button[data-wa-ref]').forEach(function (b) { b.addEventListener('click', function () { coreRefClick(b.getAttribute('data-wa-ref'), d); }); }); rootEl.querySelectorAll('[data-wa-choice]').forEach(function (b) { b.addEventListener('click', function () { coreChoiceClick(d && d.choices && d.choices[Number(b.getAttribute('data-wa-choice')) - 1]); }); }); }
    return true;
  }
  function tryCoreCard(text) { var d = coreTry(text); return !!(d && d.html && (d.status === 'OK' || d.status === 'AMBIGUOUS') && renderCoreDecision(d)); }

  function handle(text, source) {
    text = String(text || '').trim();
    if (!text) return;
    lastSay = text;
    lastSource = source || 'text';
    lastMiss = null;
    pushHistory(text);
    if (lastSource === 'voice' && lastHeard) {
      heardPrefix = '<div class="wa-t" data-wa-heard>听到「' + esc(lastHeard.text) + '」<small> · ' +
        (lastHeard.engine === 'local' ? '本地小模型' : '浏览器语音') +
        (lastHeard.ms ? ' ' + (lastHeard.ms / 1000).toFixed(1) + 's' : '') +
        ' · 听错了可直接在输入框改</small></div>';
    }
    var t = normText(text);

    if (/^(返回|回去|撤销|退回去|退回|上一个|上一页|后退|返回上一页)$/.test(t)) return undoNav();
    if (/^(你是谁|怎么用|帮助|help|能干什么|你会什么|怎么用你)$/i.test(t)) return sayHelp();
    var askCmd = t.match(/^(?:问一问|帮我整理一下|整理一下|整理成|记成计划|规划一下|计划一下)[，,：:\s]*(.+)$/);
    if (askCmd && askCmd[1] && askCmd[1].length > 1) {
      var askKind = inferIntent(askCmd[1]);
      return showDraft(makeDraft(askCmd[1], askKind === 'search' ? 'note' : askKind, 1));
    }
    if (/^(?:记住|记牢|以后|从今以后)/.test(t)) return showDraft(makeDraft(text, 'memory', 1));
    var om = t.match(/^(?:就|选|打开|去)?第?([一二三四五六七八九十\d]+)(?:个|条|项|张|题)?$/);
    if (om) return pickChoice(om[1]);
    lastChoices = [];
    var what = t.match(/^(?:什么是|啥是|解释一下|解释|讲讲|说说)(.+?)(?:是什么|是啥|啥|的意思|怎么理解)?$/);
    if (what && what[1]) {
      var term = what[1].replace(/(是什么|是啥|啥|的意思|怎么理解)$/g, '').trim();
      if (term && window.WB && WB.glossary && typeof WB.glossary.explain === 'function') {
        var box = document.getElementById('wbAssist');
        var r = box ? box.getBoundingClientRect() : null;
        var entry = WB.glossary.explain(term, r ? Math.round(r.left) : undefined, r ? Math.round(r.top) : undefined);
        if (entry) {
          var c0 = entry.cards && entry.cards[0];
          if (c0) return out('<div class="wa-t">已调出知识卡便签：<b>' + esc(c0.title) + '</b>（' + esc(c0.subject || '') + ' · ' + esc(c0.board || '') + '）</div><div class="wa-row" data-wa-hint>便签里可直接打开这张卡或取走；点别的术语会替换便签。</div>');
        }
      }
    }
    if (/^(取用模块|模块零件|零件库|取用器|模块库)$/.test(t)) {
      var ex0 = window.WB && WB.exportUi;
      if (ex0 && typeof ex0.openParts === 'function') ex0.openParts('');
      return out('<div class="wa-t">已打开模块零件库。</div><div class="wa-row" data-wa-hint>点任一行「取走」存进零件架，可「装回」或「克隆」；也可以直接说「取走 view.map」。</div>');
    }
    var take = t.match(/^(?:取走|取用|带走|导出)(?:这张卡|卡片|知识卡)?(.+)$/);
    if (take && take[1]) {
      var kw = take[1].replace(/^(这张卡|卡片|知识卡)/, '').trim();
      var g = window.WB && WB.glossary;
      var ex = window.WB && WB.exportUi;
      if (!kw) return out('<div class="wa-t">要取走什么？</div><div class="wa-row" data-wa-hint>说「取走 view.map」取模块零件，或说「取走 离子反应」取知识卡；点右下角「取用」可看全部模块。</div>');
      if (ex && typeof ex.findModule === 'function' && ex.findModule(kw) && typeof ex.takeModule === 'function') {
        var mm = ex.findModule(kw);
        out('<div class="wa-t">已命中模块零件「' + esc(mm.name) + '」（' + esc(mm.kind) + '）…</div>');
        ex.takeModule(kw).then(function (name) {
          out('<div class="wa-t">已取走模块「' + esc(name) + '」并加入零件架。</div><div class="wa-row" data-wa-hint>可随时装回；点右下角「取用」继续克隆或生成壳子。</div>');
        }).catch(function (e) { fail('网站', (e && e.message) || '取走模块失败', '取走模块'); });
        return;
      }
      if (g && ex && typeof g.find === 'function' && typeof ex.takeCard === 'function') {
        var found = g.find(kw);
        if (!found.length) return out('<div class="wa-t">没找到知识卡「' + esc(kw) + '」。</div><div class="wa-row" data-wa-hint>换一个更短的名词，比如「离子反应」。</div>');
        var card = found[0];
        out('<div class="wa-t">正在整理「' + esc(card.title) + '」（' + esc(card.subject || '') + ' · ' + esc(card.board || '') + '）…</div>');
        ex.takeCard(card.id).then(function (name) {
          out('<div class="wa-t">已取走：' + esc(name) + '.html</div><div class="wa-row" data-wa-hint>单卡 HTML 已下载，可离线打开；要继续取别的，说「取走 板块名」或点右下角「取用」。</div>');
        }).catch(function (e) {
          fail('网站', (e && e.message) || '取走失败', '取走知识卡');
        });
        return;
      }
    }
    if (/^(下一步|开始下一步|一键下一步|继续下一步)$/.test(t)) return doNextBest();
    if (/^(换一个|换一条|换个建议|换一个下一步|下一条建议)$/.test(t)) return doNextBestAlt();
    if (/^(先不做|暂不做|暂时不做|跳过这条|今天先不做|这条先不做|先不做这条)$/.test(t)) return doDismissBest();
    if (/^(快速记一笔|记一笔|打开速记)$/.test(t)) return openQuickNote();
    if (/^(记速记|记笔记|记一条|记个速记|速记一下|速记|记到速记|写条速记)/.test(t)) return quickNote(t);
    if (/^(记一下|记录|报一下|反馈一下|反馈|上报|回报)/.test(t)) return reportUi(t.replace(/^(记一下|记录|报一下|反馈一下|反馈|上报|回报)/, ''));
    if (/(检查|自检|有没有问题|坏了|报错|打不开|白屏|没反应|不动了|出问题)/.test(t)) return runCheck(text);
    if (/(推荐|该干什么|干什么|今天|接下来|不知道|帮我选|合适|先做)/.test(t)) return recommend();
    if (/^(错题本|错题)$/.test(t)) return go('真实题库');
    if (/^练(语文|数学|英语|物理|化学|生物)$/.test(t) || /^(做|练|刷)(语文|数学|英语|物理|化学|生物)题?$/.test(t)) return go('真实题库');
    if (/^(练习|做题|刷题|题库|找题)$/.test(t) || /(做题|刷题|练题|练习题|真题|来几道|练(语文|数学|英语|物理|化学|生物))/.test(t)) return go(t);
    if (/^(配图库|图库|配图|总览|首页|解行相应|真实题库|方法|巧传成范|工具箱|法依程式|建设区|状态|周期表|元素表|逻辑地图|地图)$/.test(t)) return go(t);
    if (/^(打开|去|进入|跳转|到)/.test(t)) return go(t.replace(/^(打开|去|进入|跳转|到)/, '').replace(/^一下/, ''));
    if (/(哪有|哪里|在哪|哪里能|找一找|找找|找|搜|查|有没有)/.test(t)) {
      return search(t.replace(/^(哪有|哪里能|在哪里|在哪|哪里|找一找|找找|找|搜一下|搜|查一下|查|有没有)/, ''));
    }
    var dk = inferIntent(text);
    if (dk !== 'search' && (lastSource === 'voice' || text.length >= 10 || /[，,。；;]/.test(text))) return showDraft(makeDraft(text, dk, 1));
    if (lastSource === 'voice' && text.length >= 6) return showDraft(makeDraft(text, 'note', 1));
    return search(t);
  }

  function undoNav() {
    if (!prevHash) return out('<div class="wa-t">还没有上一页可返回。</div>');
    var target = prevHash;
    prevHash = '';
    nav(target, false);
    out('<div class="wa-t">已返回 ' + esc(target) + '</div>');
  }

  function sayHelp() {
    out('<div class="wa-t">直接说，不必记口令</div>' +
      '<div class="wa-row" data-wa-hint>「哪有离子反应」<small>在工作台里找内容；出列表后说「第一个」直达</small></div>' +
      '<div class="wa-row" data-wa-hint>「取走 view.map / 取走 离子反应」<small>取模块零件或知识卡</small></div>' +
      '<div class="wa-row" data-wa-hint>「下一步」<small>直接执行顶栏下一步：开始最该做的学习块</small></div>' +
      '<div class="wa-row" data-wa-hint>「换一个 / 今天先不做」<small>切换下一条可执行建议，或把这条从今天优先里移出（可撤销）</small></div>' +
      '<div class="wa-row" data-wa-hint>「快速记一笔 / 记速记 化学 错题 …」<small>开速记抽屉，或直接写进「学习速记」</small></div>' +
      '<div class="wa-row" data-wa-hint>「明天晚上复习化学离子反应」<small>语音或整句话先改写成计划 / 速记草稿，可编辑、可再改一版，确认才保存</small></div>' +
      '<div class="wa-row" data-wa-hint>「以后晚上先学数学」<small>改写成一条长期记忆约定，可在设置 → 通用 → 助手记忆查看</small></div>' +
      '<div class="wa-row" data-wa-hint>「今天该干什么 / 检查一下」<small>给三件先做的事 / 逐项自检</small></div>' +
      '<div class="wa-t">Alt+Q 开关；语音点「听」开始，说完自动停；不明确的话会先出改写稿。</div>');
  }

  function search(kw) {
    kw = String(kw || '').replace(/^[的把了]|$/g, '').trim();
    if (!kw) return out('<div class="wa-t">要给个词，比如「离子反应」。</div>');
    if (tryCoreCard(kw)) return;
    var decimals = kw.match(/\d+(?:\.\d+)+/g) || [];
    var clean = decimals.length ? decimals[0] : (kw.replace(/(的功能|的作用|怎么学|怎么理解|怎么用|是什么|是啥|怎么样|的|一下)/g, '').trim() || kw);
    var hits = [];
    try { hits = (typeof searchHits === 'function' ? searchHits(clean) : []) || []; } catch (e) { hits = []; }
    if (!hits.length && clean !== kw) {
      try { hits = (typeof searchHits === 'function' ? searchHits(kw) : []) || []; } catch (e) { hits = []; }
    }
    if (!hits.length) {
      lastMiss = { kind: 'content', text: kw };
      if (lastSource === 'voice' && lastHeard) prefillInput(lastHeard.text);
      out('<div class="wa-t">没找到「' + esc(kw) + '」</div>' +
        '<div class="wa-row" data-wa-hint>换一个更短的名词试，比如把「离子反应方程式怎么写」换成「离子反应」。' + (lastSource === 'voice' ? '听到的词已留在输入框，改完按回车。' : '') + '</div>' +
        '<div class="wa-t">这不是网站坏了，是词没命中索引。</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn wa-btn-main" data-wa-draft-fallback>把这句话整理成计划 / 速记</button><button type="button" class="wa-btn" data-wa-report>记一下这个词没命中</button>' + (lastSource === 'voice' ? '<button type="button" class="wa-btn" data-wa-mic-retry>重说</button>' : '') + '</div>');
      bindReport();
      bindRetry();
      bindDraftFallback(kw);
      return;
    }
    var html = '<div class="wa-t">找到 ' + hits.length + ' 条（点一条，或说「第一个 / 第二条」直接去）</div>';
    hits.forEach(function (x, i) {
      html += '<div class="wa-row" data-wa-hit="' + i + '"><i>' + (i + 1) + ' · ' + esc(x.type) + '</i>' + esc(x.title) + '<small>' + esc(x.meta) + '</small></div>';
    });
    out(html);
    lastChoices = hits.slice(0, 9).map(function (x) {
      return { label: x.type + ' ' + x.title, run: function () { jump(x); } };
    });
    document.querySelectorAll('#wbAssistOut [data-wa-hit]').forEach(function (el) {
      wireChoice(el, function () { jump(hits[Number(el.getAttribute('data-wa-hit'))]); });
    });
  }

  function jump(x) {
    if (!x) return;
    if (typeof x.run === 'function') { try { x.run(); return; } catch (e) {} }
    if (x.type === '知识卡' || x.cardId) return nav('#card/' + x.cardId);
    if (x.type === '板块' || x.boardId || (x.type === '板块' && x.id)) return nav('#board/' + (x.boardId || x.id));
    if (x.type === '实验' && x.labId) return nav('#labkit/' + encodeURIComponent(x.labId), true);
    if (x.type === '工具') {
      if (!x.id) return nav('#toolbox');
      return jumpExact('#toolbox', function () { if (typeof openTool === 'function') openTool(x.id); });
    }
    if (x.type === '方法') {
      if (!x.id) return nav('#methods');
      return jumpExact('#methods', function () { if (typeof openMethod === 'function') openMethod(x.id); });
    }
    if (x.type === '表') {
      if (!x.dom) return nav('#build');
      return jumpExact('#build', function () { if (typeof openBuildTable === 'function') openBuildTable(x.dom); });
    }
    if (x.type === '元素') {
      if (!x.z) return nav('#periodic');
      return jumpExact('#periodic', function () { if (typeof openElement === 'function') openElement(x.z); });
    }
    if (x.type === '入口' && x.action === 'open-recite') {
      try { if (typeof handleAction === 'function') return handleAction({ dataset: { action: 'open-recite' } }); } catch (e) {}
    }
    if (x.type === '任务') {
      nav('#today');
      if (x.taskId) focusTodayItem('.task[data-task-id="' + attrSafe(x.taskId) + '"]');
      return;
    }
    if (x.type === '速记') {
      nav('#today');
      if (x.noteId) focusTodayItem('.qn-note[data-qn-id="' + attrSafe(x.noteId) + '"]');
      return;
    }
    if (x.type === '视图' && x.view) return nav('#' + x.view);
    nav('#knowledge');
  }
  function attrSafe(v) { return String(v || '').replace(/["\\]/g, ''); }
  function focusTodayItem(sel) {
    setTimeout(function () {
      var el = document.querySelector(sel);
      if (!el) return;
      var fold = el.closest('details'); if (fold) fold.open = true;
      try { el.scrollIntoView({ behavior: (document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth'), block: 'center' }); } catch (e) {}
      el.classList.add('focus');
      setTimeout(function () { el.classList.remove('focus'); }, 1800);
    }, 180);
  }
  function jumpExact(hash, after) {
    if (hash && location.hash !== hash) prevHash = location.hash || '#today';
    location.hash = hash;
    try { if (typeof window.render === 'function') window.render(); } catch (e) {}
    if (after) setTimeout(after, 40);
    setTimeout(function () { if (open) toggle(false); }, 650);
  }

  function cnNum(s) {
    var m = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
    if (/^\d+$/.test(s)) return Number(s);
    if (s.length === 1) return m[s] || 0;
    if (s.charAt(0) === '十') return 10 + (m[s.charAt(1)] || 0);
    if (s.charAt(1) === '十') return (m[s.charAt(0)] || 0) * 10 + (m[s.charAt(2)] || 0);
    return 0;
  }

  function go(text) {
    var t = String(text || '');
    if (/练习|做题|刷题|题库|练题|真题|来几道/.test(t) && !/真实题库/.test(t)) t = '真实题库';
    if (!t) return out('<div class="wa-t">要打开哪里？说「打开解行相应」「打开真实题库」。</div>');
    var code = '';
    SUBJ.forEach(function (s) { if (!code && t.indexOf(s[0]) >= 0) code = s[1]; });
    if (/设置|外观|主题|夜间|白天/.test(t)) {
      try { window.WBSettings.open(); return out('<div class="wa-t">已打开设置：昼/夜、基底、密度、字号都在这儿。</div>'); } catch (e) {}
    }
    var cm = t.match(/第?([一二三四五六七八九十\d]+)\s*章/);
    var sm = t.match(/第?([一二三四五六七八九十\d]+)\s*节/);
    if (code && /配图|图库|插图/.test(t)) {
      var hf = '#figures/' + code;
      if (!resolveOk(hf)) return fail('网站', '路由不认 ' + hf, '配图库');
      return nav(hf, true);
    }
    if (code && (cm || sm)) {
      var ci = cm ? cnNum(cm[1]) - 1 : 0;
      var si = sm ? cnNum(sm[1]) - 1 : 0;
      var h2 = '#map/' + code + '/' + (ci + 1) + (sm ? '/' + (si + 1) : '');
      if (!resolveOk(h2)) h2 = '#subject/' + code;
      return nav(h2, true);
    }
    if (code) {
      var sec = '';
      SEC.forEach(function (s) { if (!sec && t.indexOf(s[0]) >= 0) sec = s[1]; });
      var h = '#subject/' + code + (sec ? '/' + sec : '');
      if (!resolveOk(h)) return fail('网站', '学科路由不认 ' + h, '学科页');
      return nav(h, true);
    }
    for (var i = 0; i < PAGES.length; i++) {
      var p = PAGES[i];
      if (p.words.some(function (w) { return t.indexOf(w) >= 0; })) {
        if (p.settings) { try { window.WBSettings.open(); } catch (e) {} return out('<div class="wa-t">已打开设置。</div>'); }
        if (!resolveOk(p.hash)) return fail('网站', '路由不认 ' + p.hash, '页面跳转');
        return nav(p.hash, true, p.after);
      }
    }
    if (lastSource === 'voice' && lastHeard) prefillInput(lastHeard.text);
    out('<div class="wa-t">不知道要去哪一页。</div><div class="wa-row" data-wa-hint>可以说：总览 / 解行相应 / 配图库 / 真实题库 / 方法 / 巧传成范 / 法依程式 / 状态 / 化学第三章第二节。</div>' +
      (lastSource === 'voice' ? '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重说</button></div>' : ''));
    bindRetry();
  }

  function resolveOk(hash) {
    try { return window.WB.router.resolve(hash).view !== 'missing'; } catch (e) { return true; }
  }

  function nav(hash, brief) {
    if (hash && location.hash !== hash) prevHash = location.hash || '#today';
    location.hash = hash;
    if (brief) {
      out('<div class="wa-t">已到 ' + esc(hash) + '</div><div class="wa-row" data-wa-hint>' + esc(hintFor(hash)) + '</div>');
    }
    setTimeout(function () { if (open) toggle(false); }, 650);
  }

  function hintFor(hash) {
    var h = String(hash || '').replace(/^#\/?/, '#');
    if (h.indexOf('#map') === 0) return '图里点节点看上下游；右上「这一节的图」可回到同一节。';
    if (h.indexOf('#card/') === 0) return '卡上有一图、三行话、一条判据、外部讲解。';
    if (h.indexOf('#subject/') === 0) return '页内分九段：逻辑地图、方法、本科视图、实验卡（必修一）、必背、作文、阅读、答题、目录。';
    if (h.indexOf('#labkit/') === 0) return '已直达这一项实验对应的演示或实验卡；可继续切换目录或看分步演示。';
    if (h.indexOf('#lab/') === 0) return '这是实验卡；点「在实验台看：交互演示」会直达这一项实验，不用再找。';
    if (h === '#practice') return '真实题库只收高考真题、导引例题与教材原题；顶部先选来源与学科再作答，自产题不参与练习；说「返回」回刚才那页。';
    return '左侧栏随时可换页，顶栏 ← 回上一层；说「返回」可退回刚才那页。';
  }

  function doNextBest() {
    var nb = window.WB && WB.nextBest;
    if (!nb || typeof nb.run !== 'function') return out('<div class="wa-t">下一步功能还没加载，刷新页面再试。</div>');
    var pick = nb.peek ? nb.peek() : null;
    var ok = nb.run();
    if (ok === false) return out('<div class="wa-t">这一步暂时没启动起来，看顶部提示或稍后再试。</div>');
    out('<div class="wa-t">已执行下一步：' + esc((pick && pick.label) || '直接开始') + (pick && pick.reason ? '<br><small>依据：' + esc(pick.reason) + '</small>' : '') + '</div>');
  }

  function doNextBestAlt() {
    var nb = window.WB && WB.nextBest;
    if (!nb || typeof nb.cycle !== 'function') return out('<div class="wa-t">换一个功能还没加载，刷新页面再试。</div>');
    if (nb.cycle() === false) return out('<div class="wa-t">当前只有这一条建议，先做它；或说「今天先不做」。</div>');
    var next = nb.peek ? nb.peek() : null;
    out('<div class="wa-t">已换到并开始：' + esc((next && next.label) || '下一条建议') + (next && next.reason ? '<br><small>依据：' + esc(next.reason) + '</small>' : '') + '</div>');
  }

  function doDismissBest() {
    var nb = window.WB && WB.nextBest;
    if (!nb || typeof nb.dismiss !== 'function') return out('<div class="wa-t">暂不做功能还没加载，刷新页面再试。</div>');
    var pick = nb.peek ? nb.peek() : null;
    if (nb.dismiss() === false) return out('<div class="wa-t">现在这条是任务或复习类直接动作，暂时不能跳过；可先完成，或说「换一个」。</div>');
    out('<div class="wa-t">今天先不做：' + esc((pick && pick.label) || '这条建议') + '<br><small>已从今天的优先建议里移除；可在提示条撤销，说「下一步」会重新挑一条。</small></div>');
  }

  function openQuickNote() {
    var qb = document.getElementById('quickNoteBtn');
    if (!qb) return out('<div class="wa-t">快速记一笔入口还没加载，刷新页面再试。</div>');
    qb.click();
    out('<div class="wa-t">已打开「快速记一笔」，写完点「记下」。</div>');
  }

  function recommend() {
    var nb = window.WB && WB.nextBest;
    var pick = nb && nb.peek ? nb.peek() : null;
    var rows = [];
    rows.push({ h: '#today', t: pick && pick.label ? '下一步：' + pick.label : '先处理今天最该做的一件', m: '说「下一步」或点顶栏 ▶ 直接开始' });
    if (rows.length < 3) rows.push({ h: '#knowledge', t: '先看这一节的结构图，再回知识卡与考试栏', m: '解行相应 → 点节 → 这一节的图' });
    if (rows.length < 3) rows.push({ h: '#progress', t: '看六科待办与到期复习，排下一件', m: '学情 → 六科看板' });

    var top = rows.slice(0, 3);
    var html = '<div class="wa-t">按你现在的状态，先做这三件（点一条，或说「第一个 / 第二个」直接去）</div>';
    top.forEach(function (r, i) {
      html += '<div class="wa-row" data-wa-go="' + esc(r.h) + '"><i>0' + (i + 1) + '</i>' + esc(r.t) + '<small>' + esc(r.m) + '</small></div>';
    });
    html += '<div class="wa-ask">' + (nb && typeof nb.run === 'function' ? '<button type="button" class="wa-btn" data-wa-next>▶ 直接下一步</button>' : '') + '<button type="button" class="wa-btn" data-wa-check>先检查一下环境</button></div>';
    out(html);
    lastChoices = top.map(function (r) {
      return { label: r.t, run: function () { nav(r.h); } };
    });
    document.querySelectorAll('#wbAssistOut [data-wa-go]').forEach(function (el) {
      wireChoice(el, function () { nav(el.getAttribute('data-wa-go')); });
    });
    var nbBtn = document.querySelector('#wbAssistOut [data-wa-next]');
    if (nbBtn) nbBtn.addEventListener('click', function () { doNextBest(); });
    var cb = document.querySelector('#wbAssistOut [data-wa-check]');
    if (cb) cb.addEventListener('click', function () { runCheck('检查一下'); });
  }

  function runCheck(why) {
    out('<div class="wa-t">正在检查……</div>');
    probeAsr(true).then(function () { renderCheck(why); });
  }

  function renderCheck(why) {
    var items = [];
    var ver = window.APP_VERSION || '';
    var brand = (document.getElementById('brandVersion') || {}).textContent || '';
    items.push({ k: '版本号', ok: !!ver && brand.replace(/^v/, '') === ver.split('-')[0], d: '页面 ' + (ver || '空') + ' / 顶栏 ' + (brand || '空'), owner: '网站' });

    var cards = count('cards'), quiz = count('quiz'), boards = count('boards');
    items.push({ k: '数据体量', ok: cards > 1000 && boards > 30, d: '板块 ' + boards + ' / 卡 ' + cards, owner: '网站' });
    items.push({ k: '真实题库', ok: quiz > 0, d: quiz > 0 ? '真实题库 ' + quiz + ' 题已接入，自产题隔离' : '真实题库为空或未接入', owner: '网站' });

    var bad = [];
    try {
      (window.WB.router.VIEWS || []).forEach(function (v) {
        if (window.WB.router.resolve('#' + v).view !== v) bad.push(v);
      });
      items.push({ k: '路由表', ok: bad.length === 0, d: bad.length ? '不认：' + bad.join('、') : (window.WB.router.VIEWS.length + ' 条视图全通'), owner: '网站' });
    } catch (e) { items.push({ k: '路由表', ok: false, d: 'router 未加载', owner: '网站' }); }

    var subs = 0, chaps = 0, secs = 0;
    try {
      var m = window.WB_MAP || {};
      subs = (m.subjects || []).length;
      (m.subjects || []).forEach(function (s) {
        chaps += (s.chapters || []).length;
        (s.chapters || []).forEach(function (c) { secs += (c.sections || []).length; });
      });
    } catch (e) {}
    items.push({ k: '逻辑地图', ok: subs >= 6 && chaps >= 20 && secs >= 100, d: subs + ' 科 / ' + chaps + ' 章 / ' + secs + ' 节', owner: '网站' });

    var figs = 0;
    try { figs = Object.keys(window.WB_FIGURES || {}).length; } catch (e) {}
    items.push({ k: '配图', ok: figs > 0, d: figs + ' 张在 figures', owner: '网站' });

    var dead = 0;
    try { dead = (window.__deadActions || []).length; } catch (e) {}
    items.push({ k: '动作登记', ok: dead === 0, d: dead ? dead + ' 个动作没登记（点了会只弹提示）' : '本页没有未登记动作', owner: '网站' });

    items.push({
      k: '本地语音', ok: !!asrState.available, soft: true,
      d: asrState.available ? '可用 · ' + asrState.reason : asrState.reason,
      owner: '环境'
    });
    items.push({
      k: '浏览器语音', ok: hasSR() || hasMedia(), soft: true,
      d: hasSR() ? '有 SpeechRecognition（云端识别，需联网与麦克风授权）' : (hasMedia() ? '可录音，但没有浏览器语音识别；需本地语音服务' : '浏览器不支持语音，只能打字'),
      owner: '环境'
    });

    lastCheck = { items: items, at: new Date().toLocaleString('zh-CN'), why: why || '' };
    var siteBad = items.filter(function (i) { return !i.ok && i.owner === '网站'; });
    var envBad = items.filter(function (i) { return !i.ok && i.owner === '环境' && !i.soft; });
    var softBad = items.filter(function (i) { return !i.ok && i.soft; });
    var verdict = siteBad.length ? '网站本身' : (envBad.length ? '环境（浏览器/语音服务）' : (softBad.length ? '基本正常，语音降级' : '都正常'));

    var html = '<div class="wa-t">' + (verdict === '都正常' ? items.length + ' 项自检全过' : '结论：' + verdict) + '</div>';
    items.forEach(function (i) {
      html += '<div class="wa-row" data-wa-item><i class="' + (i.ok ? 'wa-ok' : 'wa-bad') + '">' + (i.ok ? '✓' : '✗') + '</i>' + esc(i.k) +
        '<small>' + esc(i.d) + '</small></div>';
    });
    if (siteBad.length || envBad.length || softBad.length) {
      html += '<div class="wa-t">这不影响你查内容；要报就给主线一件问题件。</div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-report>生成问题件</button></div>';
    }
    out(html);
    document.querySelectorAll('#wbAssistOut [data-wa-report]').forEach(function (b) {
      b.addEventListener('click', function () {
        var lines = items.filter(function (i) { return !i.ok; }).map(function (i) { return i.k + '：' + i.d; }).join('；');
        reportUi(lines);
      });
    });
  }

  function fail(owner, detail, where) {
    var name = owner === '网站' ? '网站本身' : (owner === '助手' ? '助手没接住' : '环境');
    out('<div class="wa-t">这一步没成，原因在「' + name + '」</div>' +
      '<div class="wa-row" data-wa-hint>' + esc(detail) + '</div>' +
      '<div class="wa-row" data-wa-hint>受影响的步骤：' + esc(where) + '</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-report>记一下这个问题</button></div>');
    bindReport(detail);
  }

  function reportUi(prefill) {
    var c = lastCheck;
    if (!prefill) {
      if (c) prefill = c.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.k + '：' + i.d; }).join('；');
      if (!prefill && lastMiss) prefill = '搜「' + lastMiss.text + '」没有命中';
      if (!prefill) prefill = String(lastSay || '').replace(/^(记一下|记录|报一下|反馈|上报)/, '');
    }
    var auto = '';
    if (c) {
      auto = c.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.k + '（' + i.owner + '）：' + i.d; }).join('；') || '全部通过';
    } else {
      auto = '尚未自检';
    }
    out('<div class="wa-t">问题件 · 四行，改一改再存</div>' +
      '<textarea id="wbAssistNote" style="width:100%;min-height:86px;padding:8px;border:1px solid var(--line,rgba(0,0,0,.16));border-radius:8px;background:var(--panel,#fff);color:inherit;font:inherit;resize:vertical">' +
      esc(prefill || lastSay || '') + '</textarea>' +
      '<div class="wa-t">自检记录：' + esc(auto) + '</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-save>下载问题件</button><button type="button" class="wa-btn" data-wa-copy>复制到剪贴板</button></div>');
    var save = document.querySelector('#wbAssistOut [data-wa-save]');
    var copy = document.querySelector('#wbAssistOut [data-wa-copy]');
    if (save) save.addEventListener('click', function () { saveReport(true); });
    if (copy) copy.addEventListener('click', function () { saveReport(false); });
  }

  function bindReport(detail) {
    var b = document.querySelector('#wbAssistOut [data-wa-report]');
    if (b) b.addEventListener('click', function () { reportUi(detail || ''); });
  }

  function bindRetry() {
    var b = document.querySelector('#wbAssistOut [data-wa-mic-retry]');
    if (b) b.addEventListener('click', function () { micActivate(); });
  }

  function buildReport() {
    var note = (document.getElementById('wbAssistNote') || {}).value || lastSay || '';
    var c = lastCheck;
    var fails = c ? c.items.filter(function (i) { return !i.ok; }) : [];
    var lines = [];
    var page = (document.getElementById('crumbTitle') || {}).textContent || '';
    var voiceHow = lastSource === 'voice' ? ('语音（' + (lastHeard && lastHeard.engine === 'local' ? '本地小模型' : '浏览器语音') + '）说') : '输入';
    lines.push('# ' + hashDate() + ' ' + note.split('\n')[0].slice(0, 40));
    lines.push('');
    lines.push('- 现象：' + note.replace(/\n/g, ' '));
    lines.push('- 复现：在「' + page + '」页（' + location.hash + '）' + voiceHow + '「' + lastSay + '」→ 期望助手给出结果 / 实际如上');
    lines.push('- 我试了什么：助手自检 ' + (c ? c.items.length : 0) + ' 项，红 ' + fails.length + ' 项' +
      (fails.length ? '（' + fails.map(function (i) { return i.k + '：' + i.d; }).join('；') + '）' : '') +
      '；语音状态：' + voiceSummary());
    lines.push('- 建议改法：' + (fails.length ? fails.map(function (i) { return i.owner + ' → ' + i.k; }).join('；') : '待主线判断'));
    lines.push('- 版本：' + (window.APP_VERSION || ''));
    return lines.join('\n');
  }

  function saveReport(download) {
    var md = buildReport();
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(md);
    if (!download) {
      out('<div class="wa-t">已复到剪贴板</div><div class="wa-row" data-wa-hint>粘到 学业工作台\\工作台账\\人机连接\\' + hashDate() + '-xxx.md 即可。</div>');
      return;
    }
    var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = hashDate() + '-助手回报.md';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    out('<div class="wa-t">已下载问题件，落到 学业工作台\\工作台账\\人机连接\\</div>' + '<div class="wa-row" data-wa-hint>文件名带日期；一件一事，别覆盖旧件。</div>');
  }

  function setMic(state, label) {
    var btn = document.querySelector('#wbAssist [data-wa-mic]');
    if (!btn) return;
    btn.classList.toggle('rec', state === 'recording' || state === 'browser');
    var tx = btn.querySelector('.wa-mic-tx');
    if (tx) tx.textContent = label || '听';
    btn.title = micTip();
  }

  function stopStream(stream) {
    try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
  }

  function pickMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
    for (var i = 0; i < list.length; i++) {
      try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
    }
    return '';
  }

  function micActivate() {
    if (voice.state === 'starting' || voice.state === 'transcribing') return;
    if (voice.state === 'recording' || voice.state === 'browser') { stopVoice(true); return; }
    voice.state = 'starting';
    voice.cancelled = false;
    voice.pendingStop = false;
    setMic('starting', '……');
    out('<div class="wa-t">正在准备语音……</div>');
    ensureAsrFresh().then(function (st) {
      if (voice.state !== 'starting') return;
      if (voice.cancelled) { voice.state = 'idle'; setMic('idle', '听'); return; }
      if (st.available && hasMedia()) return startRecording();
      if (hasSR()) return startBrowserSR();
      voice.state = 'idle';
      setMic('idle', '听');
      var why = st.available ? '这台浏览器不支持网页录音' : st.reason;
      out('<div class="wa-t">语音用不了：' + esc(why) + '</div>' +
        '<div class="wa-row" data-wa-hint>打字一样能找 / 去 / 推荐 / 检查；这属环境问题，不算网站故障。</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重试语音</button></div>');
      bindRetry();
    });
  }

  function setupAnalyser(stream) {
    voice.noVad = true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      voice.ctx = new AC();
      var src = voice.ctx.createMediaStreamSource(stream);
      voice.analyser = voice.ctx.createAnalyser();
      voice.analyser.fftSize = 512;
      src.connect(voice.analyser);
      voice.data = new Float32Array(voice.analyser.fftSize);
      voice.noVad = false;
    } catch (e) {
      voice.noVad = true;
    }
  }

  function rmsNow() {
    if (!voice.analyser || !voice.data) return -1;
    try {
      voice.analyser.getFloatTimeDomainData(voice.data);
      var sum = 0;
      for (var i = 0; i < voice.data.length; i++) sum += voice.data[i] * voice.data[i];
      return Math.sqrt(sum / voice.data.length);
    } catch (e) {
      return -1;
    }
  }

  function tickMeter() {
    if (voice.state !== 'recording') return;
    var elapsed = Date.now() - voice.startedAt;
    var rms = rmsNow();
    var el = document.getElementById('wbAssistHear');
    if (rms < 0) {
      if (el) el.textContent = '在听……' + (elapsed / 1000).toFixed(1) + 's · 说完点「停」（Esc 取消）';
      if (elapsed >= MAX_TALK_MS) stopVoice(true);
      return;
    }
    if (elapsed < 400) voice.noise = Math.min(voice.noise, rms);
    var thr = Math.max(0.018, voice.noise * 3.2);
    if (rms > thr) {
      voice.speech = true;
      voice.silentMs = 0;
    } else if (voice.speech) {
      voice.silentMs += 100;
    }
    var bars = ['▁', '▂', '▃', '▄', '▅', '▆', '▇'];
    var lv = Math.min(bars.length - 1, Math.max(0, Math.round(rms * 55)));
    if (el) {
      el.textContent = (voice.speech ? '在听' : '在听（等你开口）') + ' ' + (elapsed / 1000).toFixed(1) + 's · 音量 ' + bars[lv].repeat(3) + ' · 说完自动停 / 点「停」提前收 / Esc 取消';
    }
    if (voice.speech && voice.silentMs >= SILENCE_STOP_MS) return stopVoice(true);
    if (!voice.speech && elapsed >= NO_SPEECH_MS) {
      cancelVoice(true);
      voice.state = 'idle';
      setMic('idle', '听');
      out('<div class="wa-t">没听到开口（6 秒）。麦克风可能在静音或离得太远。</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重说</button></div>');
      bindRetry();
      return;
    }
    if (elapsed >= MAX_TALK_MS) stopVoice(true);
  }

  function cleanupRecording() {
    if (voice.meter) { clearInterval(voice.meter); voice.meter = 0; }
    if (voice.ctx) { try { voice.ctx.close(); } catch (e) {} }
    voice.ctx = null;
    voice.analyser = null;
    voice.data = null;
    if (voice.stream) stopStream(voice.stream);
    voice.stream = null;
    voice.recorder = null;
    voice.cancelled = false;
  }

  function startRecording() {
    navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then(function (stream) {
      if (!open || voice.cancelled) { stopStream(stream); voice.state = 'idle'; setMic('idle', '听'); return; }
      var mime = pickMime();
      var rec;
      try {
        rec = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 24000 }) : new MediaRecorder(stream);
      } catch (e) {
        try { rec = new MediaRecorder(stream); } catch (e2) { stopStream(stream); voice.state = 'idle'; setMic('idle', '听'); return voiceFail('环境', '这台浏览器录不了音：' + (e2.message || e2)); }
      }
      voice.stream = stream;
      voice.recorder = rec;
      voice.chunks = [];
      voice.mime = rec.mimeType || mime || 'audio/webm';
      voice.startedAt = Date.now();
      voice.speech = false;
      voice.silentMs = 0;
      voice.noise = 0.04;
      voice.error = '';
      voice.state = 'recording';
      setupAnalyser(stream);
      rec.ondataavailable = function (e) { if (e.data && e.data.size) voice.chunks.push(e.data); };
      rec.onstart = function () { if (voice.pendingStop) { voice.pendingStop = false; stopVoice(true); } };
      rec.onstop = function () {
        var blob = new Blob(voice.chunks, { type: voice.mime });
        var cancelled = voice.cancelled;
        var err = voice.error;
        if (voice.meter) { clearInterval(voice.meter); voice.meter = 0; }
        cleanupRecording();
        if (cancelled) { voice.state = 'idle'; setMic('idle', '听'); return; }
        if (err) { voice.state = 'idle'; setMic('idle', '听'); return voiceFail('环境', '录音出错：' + err); }
        if (blob.size < 400) { voice.state = 'idle'; setMic('idle', '听'); return voiceNoSpeech(); }
        transcribeBlob(blob, voice.mime);
      };
      rec.onerror = function (e) { voice.error = (e && e.error && e.error.message) || '录音器出错'; };
      setMic('recording', '停');
      out('<div class="wa-t" id="wbAssistHear">在听……说完自动停；按住说松手即停；Esc 取消</div>');
      try { rec.start(); } catch (e) {
        cleanupRecording();
        voice.state = 'idle';
        setMic('idle', '听');
        return voiceFail('环境', '录音启动失败：' + (e.message || e));
      }
      voice.meter = setInterval(tickMeter, 100);
    }, function (err) {
      voice.state = 'idle';
      setMic('idle', '听');
      var name = (err && err.name === 'NotAllowedError') ? '麦克风没授权'
        : (err && err.name === 'NotFoundError') ? '没找到麦克风'
        : (err && err.message) || '打不开麦克风';
      out('<div class="wa-t">语音没成，原因在「环境」</div>' +
        '<div class="wa-row" data-wa-hint>' + esc(name) + '（去地址栏或系统设置给麦克风权限）</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重说</button><button type="button" class="wa-btn" data-wa-report>记一下这个问题</button></div>');
      bindRetry();
      bindReport(name);
    });
  }

  function stopVoice(commit) {
    if (voice.state === 'recording' && voice.recorder) {
      if (!commit) {
        voice.cancelled = true;
        try { voice.recorder.stop(); } catch (e) { cleanupRecording(); voice.state = 'idle'; setMic('idle', '听'); }
        return;
      }
      voice.cancelled = false;
      try { voice.recorder.stop(); } catch (e) {}
      return;
    }
    if (voice.state === 'browser' && voice.sr) {
      if (!commit) { voice.state = 'idle'; try { voice.sr.abort(); } catch (e) {} voice.sr = null; setMic('idle', '听'); return; }
      try { voice.sr.stop(); } catch (e) {}
    }
  }

  function cancelVoice() {
    if (voice.state === 'starting') { voice.cancelled = true; voice.state = 'idle'; setMic('idle', '听'); return; }
    if (voice.state === 'recording') { stopVoice(false); return; }
    if (voice.state === 'browser' && voice.sr) {
      voice.state = 'idle';
      try { voice.sr.abort(); } catch (e) {}
      voice.sr = null;
      setMic('idle', '听');
    }
  }

  function startBrowserSR() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      voice.state = 'idle';
      setMic('idle', '听');
      return voiceFail('环境', '既没有本机语音服务，也没有浏览器语音接口，只能打字');
    }
    var r = new SR();
    voice.sr = r;
    voice.state = 'browser';
    voice.finalText = '';
    voice.srError = '';
    r.lang = 'zh-CN';
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    setMic('browser', '停');
    out('<div class="wa-t" id="wbAssistHear">在听（浏览器语音，需联网）……说完自动办；Esc 取消</div>');
    r.onresult = function (e) {
      var interim = '', fin = '';
      for (var i = e.resultIndex; i < e.results.length; i++) {
        var t = e.results[i][0].transcript || '';
        if (e.results[i].isFinal) fin += t;
        else interim += t;
      }
      var h = document.getElementById('wbAssistHear');
      if (interim && h) h.textContent = '在听：「' + interim + '」';
      if (fin) voice.finalText = fin;
    };
    r.onerror = function (e) {
      var map = {
        'not-allowed': '麦克风没授权，去地址栏给权限',
        'service-not-allowed': '浏览器禁用了语音服务',
        network: '连不上浏览器语音服务（国内网络常见）',
        'no-speech': '没听到声音',
        aborted: ''
      };
      voice.srError = map[e.error] != null ? map[e.error] : e.error;
    };
    r.onend = function () {
      var txt = String(voice.finalText || '').trim();
      var err = voice.srError;
      voice.sr = null;
      if (voice.state !== 'browser') return;
      voice.state = 'idle';
      setMic('idle', '听');
      if (err) return voiceFail('环境', '浏览器语音失败：' + err + '；本机语音服务也未就绪（' + asrState.reason + '）');
      if (!txt) return voiceNoSpeech();
      var clean = txt.replace(/[。？?！!，,]+$/g, '').trim();
      lastHeard = { text: clean, engine: 'browser', ms: 0, at: Date.now() };
      handle(clean, 'voice');
    };
    try { r.start(); } catch (e) {
      voice.sr = null;
      voice.state = 'idle';
      setMic('idle', '听');
      voiceFail('环境', '浏览器语音启动失败：' + (e.message || e));
    }
  }

  function voiceNoSpeech() {
    out('<div class="wa-t">没听清或没听到人声。</div>' +
      '<div class="wa-row" data-wa-hint>靠近麦克风再说一次，或者直接在输入框打字。</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重说</button><button type="button" class="wa-btn" data-wa-report>记一下这个问题</button></div>');
    bindRetry();
    bindReport('语音转写为空');
  }

  function voiceFail(owner, detail) {
    lastMiss = { kind: 'voice', text: detail };
    out('<div class="wa-t">语音没成，原因在「' + (owner === '环境' ? '环境' : owner) + '」</div>' +
      '<div class="wa-row" data-wa-hint>' + esc(detail) + '</div>' +
      '<div class="wa-row" data-wa-hint>受影响：语音输入（找 / 去 / 推荐 / 检查都能改用打字）</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-mic-retry>重说</button><button type="button" class="wa-btn" data-wa-report>记一下这个问题</button></div>');
    bindRetry();
    bindReport(detail);
  }

  function transcribeBlob(blob, mime) {
    voice.state = 'transcribing';
    setMic('transcribing', '…');
    out('<div class="wa-t">转写中……（' + Math.max(1, Math.round(blob.size / 1024)) + ' KB，本机小模型）</div>');
    var base = asrBase();
    fetchTimeout(base + 'api/asr', {
      method: 'POST',
      headers: { 'Content-Type': mime || 'audio/webm' },
      body: blob
    }, ASR_TIMEOUT_MS).then(function (r) {
      return r.json().then(function (j) { return { r: r, j: j }; }, function () { return { r: r, j: null }; });
    }).then(function (x) {
      voice.state = 'idle';
      setMic('idle', '听');
      var j = x.j;
      if (!x.r.ok || !j || !j.ok) {
        var code = j && j.error && j.error.code;
        var msg = (j && j.error && j.error.message) || ('HTTP ' + x.r.status);
        if (code === 'ASR_NOT_INSTALLED') return voiceFail('环境', '本地语音未装齐：' + msg);
        if (code === 'ASR_TIMEOUT') return voiceFail('环境', '转写超时：' + msg);
        return voiceFail('环境', '本地语音服务出错：' + msg);
      }
      var d = j.data || {};
      var text = String(d.text || '').replace(/[。．.？?！!，,]+$/g, '').trim();
      if (!text) return voiceNoSpeech();
      lastHeard = { text: text, engine: 'local', model: d.model || '', ms: d.ms || 0, audioSeconds: d.audioSeconds || 0, at: Date.now() };
      handle(text, 'voice');
    }).catch(function () {
      voice.state = 'idle';
      setMic('idle', '听');
      probeAsr(true);
      voiceFail('环境', '连不上本地语音服务（127.0.0.1:8090）。用「启动学业工作台.cmd」启动后重试，或先用打字。');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', shell);
  else shell();
  function askOpen(text) {
    toggle(true);
    if (text) setTimeout(function () { handle(String(text), 'text'); }, 70);
    else setTimeout(function () { var inp = document.getElementById('wbAssistIn'); if (inp) inp.focus(); }, 40);
  }
  window.WBAssist = {
    version: '0.6',
    open: toggle,
    close: function () { if (open) toggle(false); },
    ask: handle,
    askOpen: askOpen,
    check: runCheck,
    report: reportUi,
    probe: probeAsr,
    memories: readMemories,
    removeMemory: removeMemory,
    draft: function (text, kind, variant) { return makeDraft(text, kind, variant); },
    askCore: coreTry,
    coreCard: tryCoreCard,
    coreState: function () { return lastCoreState; },
    inferIntent: inferIntent,
    voiceState: function () { return { voice: voice.state, asr: asrState, heard: lastHeard }; }
  };
})();