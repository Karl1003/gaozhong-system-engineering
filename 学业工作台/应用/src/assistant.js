/* 页内助手 v0.4 · 一句话 → 找 / 去 / 推荐 / 检查 / 回报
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
    ['逻辑地涂', '逻辑地图'], ['真实题酷', '真实题库']
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function count(k) { try { return Number(window.COUNT && window.COUNT[k]) || 0; } catch (e) { return 0; } }
  function today() { return new Date().toISOString().slice(0, 10); }
  function hashDate() {
    var d = new Date();
    return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }
  function normText(s) {
    var t = String(s || '').replace(/[\s，。！？、,.!?；;：:\u3000]/g, '');
    ALIAS.forEach(function (a) { t = t.split(a[0]).join(a[1]); });
    var prev;
    do {
      prev = t;
      t = t.replace(/^(嗯|啊|哎|那个|就是|请|麻烦|帮我|帮忙|给我|我想|我要|我看看|看看|能不能帮我|能不能|你可以|可以|现在|然后)+/, '');
    } while (t !== prev);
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
      '<div class="wa-head"><b>页内助手</b><span id="wbAssistCtx">找 · 去 · 推荐 · 检查</span>' +
      '<button type="button" data-wa-report-head title="遇到问题，一键回报" aria-label="回报问题" style="font-size:12px">报</button>' +
      '<button type="button" data-wa-close aria-label="关闭">×</button></div>' +
      '<div class="wa-in"><input id="wbAssistIn" aria-label="对助手说一句话" placeholder="说一句：哪有离子反应 / 打开化学第三章 / 检查一下" autocomplete="off">' +
      '<button type="button" class="wa-mic" data-wa-mic title="语音输入"><span class="wa-wave"><i></i><i></i><i></i></span><span class="wa-mic-tx">听</span></button><button type="button" class="wa-go" data-wa-go>办</button></div>' +
      '<div class="wa-chips"><button type="button" data-wa-chip="今天该干什么">今天该干什么</button><button type="button" data-wa-chip="检查一下">检查一下</button><button type="button" data-wa-chip="哪有离子反应">哪有离子反应</button><button type="button" data-wa-chip="记一下">记一下</button></div>' +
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
        if (t === '记一下') return reportUi('');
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
    out('<div class="wa-t">现在是「' + esc(page) + '」。直接说，不必记口令：</div>' +
      '<div class="wa-row" data-wa-hint>「今天该干什么」<small>按任务、到期卡与学科待办给出三件先做的事</small></div>' +
      '<div class="wa-row" data-wa-hint>「哪有离子反应」<small>在工作台里找内容，点一条直达；没命中会把听到的词留在输入框供你改</small></div>' +
      '<div class="wa-row" data-wa-hint>「检查一下」<small>逐项自检，分清是网站、助手还是环境</small></div>' +
      '<div class="wa-row" data-wa-hint>「记一下」<small>按四行格式生成问题件，可下载</small></div>' +
      '<div class="wa-t">语音：点「听」说一句，说完自动停；按住说、松手即停；Esc 取消。优先走本机小模型（离线），不可用时退到浏览器语音或打字。</div>');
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
    if (/^(记一下|记录|报一下|反馈一下|反馈|上报|回报)/.test(t)) return reportUi(t.replace(/^(记一下|记录|报一下|反馈一下|反馈|上报|回报)/, ''));
    if (/(检查|自检|有没有问题|坏了|报错|打不开|白屏|没反应|不动了|出问题)/.test(t)) return runCheck(text);
    if (/(推荐|该干什么|干什么|今天|接下来|不知道|帮我选|合适|先做)/.test(t)) return recommend();
    if (/^(练习|做题|刷题|题库|错题本|错题|找题)$/.test(t)) return out('<div class="wa-t">真实题库已接入：只收高考真题、导引例题与教材原题，不再自造题。</div><div class="wa-row" data-wa-hint>打开「真实题库」可按来源和学科练习；自产题仍隔离在后台，不参与练习与判分。</div>');
    if (/^(配图库|图库|配图|总览|首页|解行相应|真实题库|方法|巧传成范|工具箱|法依程式|建设区|状态|周期表|元素表|逻辑地图|地图)$/.test(t)) return go(t);
    if (/^(打开|去|进入|跳转|到)/.test(t)) return go(t.replace(/^(打开|去|进入|跳转|到)/, '').replace(/^一下/, ''));
    if (/(哪有|哪里|在哪|哪里能|找一找|找找|找|搜|查|有没有)/.test(t)) {
      return search(t.replace(/^(哪有|哪里能|在哪里|在哪|哪里|找一找|找找|找|搜一下|搜|查一下|查|有没有)/, ''));
    }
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
      '<div class="wa-row" data-wa-hint>「哪有离子反应」<small>在工作台里找内容，点一条直达</small></div>' +
      '<div class="wa-row" data-wa-hint>「打开化学第三章」<small>按学科、章、节、段跳页</small></div>' +
      '<div class="wa-row" data-wa-hint>「今天该干什么」<small>按今天的任务、到期卡与学科待办给三条</small></div>' +
      '<div class="wa-row" data-wa-hint>「检查一下」<small>逐项自检；红了会说清是网站、助手还是环境</small></div>' +
      '<div class="wa-row" data-wa-hint>「记一下」<small>按四行格式生成问题件，可下载</small></div>' +
      '<div class="wa-row" data-wa-hint>「返回」<small>退回上一次跳转前所在的页</small></div>' +
      '<div class="wa-t">电脑可按 Alt+Q；手机或输入法不响应快捷键时，点右下角「问一问」即可。</div>' +
      '<div class="wa-t">语音：' + esc(voiceSummary()) + '。点「听」开始，说完自动停；按住说松手即停。</div>');
  }

  function search(kw) {
    kw = String(kw || '').replace(/^[的把了]|$/g, '').trim();
    if (!kw) return out('<div class="wa-t">要给个词，比如「离子反应」。</div>');
    var hits = [];
    try { hits = (typeof searchHits === 'function' ? searchHits(kw) : []) || []; } catch (e) { hits = []; }
    if (!hits.length && kw.length > 3) {
      var short = kw.slice(0, 2);
      try { hits = (typeof searchHits === 'function' ? searchHits(short) : []) || []; } catch (e) {}
      if (hits.length) kw = short;
    }
    if (!hits.length) {
      lastMiss = { kind: 'content', text: kw };
      if (lastSource === 'voice' && lastHeard) prefillInput(lastHeard.text);
      out('<div class="wa-t">没找到「' + esc(kw) + '」</div>' +
        '<div class="wa-row" data-wa-hint>换一个更短的名词试，比如把「离子反应方程式怎么写」换成「离子反应」。' + (lastSource === 'voice' ? '听到的词已留在输入框，改完按回车。' : '') + '</div>' +
        '<div class="wa-t">这不是网站坏了，是词没命中索引。</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-report>记一下这个词没命中</button>' + (lastSource === 'voice' ? '<button type="button" class="wa-btn" data-wa-mic-retry>重说</button>' : '') + '</div>');
      bindReport();
      bindRetry();
      return;
    }
    var html = '<div class="wa-t">找到 ' + hits.length + ' 条（点一条直接去）</div>';
    hits.forEach(function (x, i) {
      html += '<div class="wa-row" data-wa-hit="' + i + '"><i>' + esc(x.type) + '</i>' + esc(x.title) + '<small>' + esc(x.meta) + '</small></div>';
    });
    out(html);
    document.querySelectorAll('#wbAssistOut [data-wa-hit]').forEach(function (el) {
      el.addEventListener('click', function () { jump(hits[Number(el.getAttribute('data-wa-hit'))]); });
    });
  }

  function jump(x) {
    if (!x) return;
    if (x.type === '知识卡' || x.cardId) return nav('#card/' + x.cardId);
    if (x.type === '板块' || x.boardId || (x.type === '板块' && x.id)) return nav('#board/' + (x.boardId || x.id));
    if (x.type === '工具') return nav('#toolbox');
    if (x.type === '方法') return nav('#methods');
    if (x.type === '元素') return nav('#periodic');
    if (x.type === '表') return nav('#build');
    if (x.type === '任务') return nav('#today');
    if (x.type === '视图' && x.view) return nav('#' + x.view);
    nav('#knowledge');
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
    if (/练习|做题|刷题|题库/.test(t) && !/真实题库/.test(t)) t = '真实题库';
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
    if (hash.indexOf('#map') === 0) return '图里点节点看上下游；右上「这一节的图」可回到同一节。';
    if (hash.indexOf('#card/') === 0) return '卡上有一图、三行话、一条判据、外部讲解。';
    if (hash.indexOf('#subject/') === 0) return '页内分九段：逻辑地图、方法、本科视图、实验卡、必背、作文、阅读、答题、目录。';
    if (hash === '#practice') return '真实题库只收高考真题、导引例题与教材原题；按来源与学科分片加载，自产题不参与练习。';
    return '左侧栏随时可换页，顶栏 ← 回上一层；说「返回」可退回刚才那页。';
  }

  function recommend() {
    var s = {};
    try { s = state || {}; } catch (e) { s = {}; }
    var undone = 0;
    try { undone = (s.tasks || []).filter(function (t) { return !t.done; }).length; } catch (e) {}
    var due = 0;
    try {
      var td = today();
      due = Object.keys(s.review || {}).filter(function (k) { return (s.review[k].due || '') && s.review[k].due <= td; }).length;
    } catch (e) {}
    var rows = [];
    rows.push({ h: '#today', t: undone ? '先把今天的 ' + undone + ' 件任务收掉' : '今天任务已收口，看「今日推进」换一章', m: '总览 → 开始下一件' });
    if (due) rows.push({ h: '#today', t: '复习到期 ' + due + ' 张卡', m: '总览 → 今日复习（1/2/4/7/15 天推）' });
    if (rows.length < 3) rows.push({ h: '#knowledge', t: '先看这一节的结构图，再回知识卡与考试栏', m: '解行相应 → 点节 → 这一节的图' });
    if (rows.length < 3) rows.push({ h: '#progress', t: '看六科待办与到期复习，排下一件', m: '学情 → 六科看板' });

    var html = '<div class="wa-t">按你现在的状态，先做这三件</div>';
    rows.slice(0, 3).forEach(function (r, i) {
      html += '<div class="wa-row" data-wa-go="' + esc(r.h) + '"><i>0' + (i + 1) + '</i>' + esc(r.t) + '<small>' + esc(r.m) + '</small></div>';
    });
    html += '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-check>先检查一下环境</button></div>';
    out(html);
    document.querySelectorAll('#wbAssistOut [data-wa-go]').forEach(function (el) {
      el.addEventListener('click', function () { nav(el.getAttribute('data-wa-go')); });
    });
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
  window.WBAssist = {
    open: toggle,
    close: function () { if (open) toggle(false); },
    ask: handle,
    check: runCheck,
    report: reportUi,
    probe: probeAsr,
    voiceState: function () { return { voice: voice.state, asr: asrState, heard: lastHeard }; }
  };
})();