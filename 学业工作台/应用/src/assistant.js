/* 页内助手 v0.3 · 一句话 → 找 / 去 / 推荐 / 检查 / 回报
   自包含：只加一个 <script>，不改 app.js、不改 index.html 结构。
   为什么复用 searchHits：全局搜索已有索引，另建一套会出现两处口径。 */
(function () {
  'use strict';
  if (document.getElementById('wbAssistBtn')) return;

  var STYLE_ID = 'wbAssistStyle';
  var open = false;
  var lastSay = '';
  var lastCheck = null;
  var lastMiss = null;

  var SUBJ = [['语文', 'YW'], ['数学', 'SX'], ['英语', 'YY'], ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW'], ['逻辑与思维', 'LJ']];
  var SEC = [
    ['概念', 'concept'], ['方法', 'method'], ['模型', 'model'], ['词汇', 'vocab'], ['语法', 'grammar'],
    ['古文', 'guwen'], ['写作', 'writing'], ['实验卡', 'labs'], ['实验', 'experiment'], ['教材', 'textbook'],
    ['导图', 'map'], ['目的', 'teach'], ['深化', 'deepen'], ['必背', 'recite'], ['背诵', 'recite'],
    ['作文', 'write'], ['阅读', 'read'], ['答题', 'answer'], ['目录', 'tax']
  ];
  var PAGES = [
    { words: ['设置', '外观', '主题', '夜间', '白天'], settings: true },
    { words: ['错题本', '错题'], hash: '#practice', after: 'wrong' },
    { words: ['总览', '首页', '今天', '今日'], hash: '#today' },
    { words: ['配图库', '配图', '图库', '插图'], hash: '#figures' },
    { words: ['解行相应', '知识库', '知识'], hash: '#knowledge' },
    { words: ['练习', '做题', '刷题'], hash: '#practice' },
    { words: ['方法'], hash: '#methods' },
    { words: ['工具', '工具箱', '巧传成范'], hash: '#toolbox' },
    { words: ['建设区', '法依程式', '法条', '决策'], hash: '#build' },
    { words: ['状态', '自检'], hash: '#status' },
    { words: ['周期表', '元素表'], hash: '#periodic' },
    { words: ['导图', '逻辑地图', '地图'], hash: '#map' }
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

  function style() {
    if (document.getElementById(STYLE_ID)) return;
    var el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = [
      '#wbAssistBtn{position:fixed;right:22px;bottom:22px;width:46px;height:46px;border-radius:50%;border:1px solid var(--line,rgba(0,0,0,.14));background:var(--panel,#fff);color:var(--acc,#2f5d62);font-size:20px;line-height:1;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.16);z-index:9000}',
      '#wbAssistBtn:hover{transform:translateY(-1px)}',
      '#wbAssist{position:fixed;right:22px;bottom:78px;width:392px;max-width:calc(100vw - 32px);max-height:64vh;display:none;flex-direction:column;background:var(--bg,#fff);color:var(--tx,#151515);border:1px solid var(--line,rgba(0,0,0,.14));border-radius:calc(var(--r,8px) + 4px);box-shadow:0 18px 48px rgba(0,0,0,.22);z-index:9001;overflow:hidden;font-size:13.5px}',
      '#wbAssist.on{display:flex}',
      '#wbAssist .wa-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line,rgba(0,0,0,.1))}',
      '#wbAssist .wa-head b{font-weight:600;flex:1}',
      '#wbAssist .wa-head span{font-size:11.5px;color:var(--tx3,#888)}',
      '#wbAssist .wa-head button{border:0;background:none;color:var(--tx2,#666);font-size:16px;cursor:pointer;line-height:1}',
      '#wbAssist .wa-in{display:flex;gap:6px;padding:10px 12px}',
      '#wbAssist .wa-in input{flex:1;min-width:0;padding:8px 10px;border:1px solid var(--line,rgba(0,0,0,.16));border-radius:8px;background:var(--panel,#fff);color:inherit;font:inherit}',
      '#wbAssist .wa-in button{padding:8px 10px;border:1px solid var(--line,rgba(0,0,0,.16));border-radius:8px;background:var(--panel,#fff);color:inherit;cursor:pointer;font:inherit;white-space:nowrap}',
      '#wbAssist .wa-in button.rec{color:#fff;background:var(--acc,#2f5d62);border-color:transparent}',
      '#wbAssist .wa-chips{display:flex;flex-wrap:wrap;gap:6px;padding:0 12px 10px}',
      '#wbAssist .wa-chips button{padding:4px 9px;border-radius:999px;border:1px solid var(--line,rgba(0,0,0,.14));background:transparent;color:var(--tx2,#555);cursor:pointer;font-size:12px}',
      '#wbAssist .wa-out{overflow:auto;padding:2px 12px 12px;line-height:1.6}',
      '#wbAssist .wa-row{padding:7px 8px;border-radius:8px;cursor:pointer;border:1px solid transparent}',
      '#wbAssist .wa-row:hover{border-color:var(--line,rgba(0,0,0,.14));background:var(--panel,#fafafa)}',
      '#wbAssist .wa-row i{font-style:normal;font-size:11px;color:var(--tx3,#888);margin-right:6px}',
      '#wbAssist .wa-row small{display:block;color:var(--tx3,#888);font-size:11.5px;margin-top:1px}',
      '#wbAssist .wa-t{font-size:11.5px;color:var(--tx3,#888);margin:8px 0 4px}',
      '#wbAssist .wa-ok{color:#1f7a4d}#wbAssist .wa-bad{color:#b3261e}',
      '#wbAssist .wa-ask{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}',
      '#wbAssist .wa-ask button{padding:5px 10px;border-radius:8px;border:1px solid var(--line,rgba(0,0,0,.16));background:var(--panel,#fff);color:inherit;cursor:pointer;font:inherit}'
    ].join('\n');
    document.head.appendChild(el);
  }

  function shell() {
    var btn = document.createElement('button');
    btn.id = 'wbAssistBtn';
    btn.type = 'button';
    btn.title = '打开页内助手（电脑 Alt+Q；手机点右下角圆点）';
    btn.setAttribute('aria-label', '打开页内助手');
    btn.textContent = '◉';
    var box = document.createElement('div');
    box.id = 'wbAssist';
    box.innerHTML =
      '<div class="wa-head"><b>页内助手</b><span>找 · 去 · 推荐 · 检查</span><button type="button" data-wa-close aria-label="关闭">×</button></div>' +
      '<div class="wa-in"><input id="wbAssistIn" placeholder="说一句：哪有离子反应 / 打开化学第三章 / 检查一下" autocomplete="off">' +
      '<button type="button" data-wa-mic title="按住说话">听</button><button type="button" data-wa-go class="rec">办</button></div>' +
      '<div class="wa-chips"><button type="button" data-wa-chip="今天该干什么">今天该干什么</button><button type="button" data-wa-chip="检查一下">检查一下</button><button type="button" data-wa-chip="哪里能练离子反应">哪有离子反应</button><button type="button" data-wa-chip="记一下">记一下</button></div>' +
      '<div class="wa-out" id="wbAssistOut"></div>';
    document.body.appendChild(btn);
    document.body.appendChild(box);

    btn.addEventListener('click', toggle);
    box.querySelector('[data-wa-close]').addEventListener('click', toggle);
    box.querySelector('[data-wa-go]').addEventListener('click', submit);
    box.querySelector('[data-wa-mic]').addEventListener('click', listen);
    box.querySelectorAll('[data-wa-chip]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-wa-chip');
        if (t === '记一下') return reportUi('');
        document.getElementById('wbAssistIn').value = t;
        submit();
      });
    });
    document.getElementById('wbAssistIn').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
      if (e.key === 'Escape') toggle();
      e.stopPropagation();
    });
    document.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'q' || e.key === 'Q')) { e.preventDefault(); toggle(); }
      if (e.key === 'Escape' && open) toggle();
    });
  }

  function toggle() {
    open = !open;
    document.getElementById('wbAssist').classList.toggle('on', open);
    if (open) setTimeout(function () { document.getElementById('wbAssistIn').focus(); }, 30);
  }

  function out(html) { document.getElementById('wbAssistOut').innerHTML = html; }

  function submit() {
    var input = document.getElementById('wbAssistIn');
    var text = String(input.value || '').trim();
    if (!text) return;
    input.value = '';
    handle(text);
  }

  function handle(text) {
    lastSay = text;
    lastMiss = null;
    var t = text.replace(/[\s，。！？、,.!?]/g, '');

    if (/^(你是谁|怎么用|帮助|help|能干什么)/i.test(t)) return sayHelp();
    if (/^(记一下|记录|报一下|反馈|上报|反馈一下)/.test(t)) return reportUi(text.replace(/^(记一下|记录|报一下|反馈|上报)$/, ''));
    if (/(检查|自检|有没有问题|坏了|报错|打不开|白屏|没反应|不动了|出问题)/.test(t)) return runCheck(text);
    if (/(推荐|该干什么|干什么|今天|接下来|不知道|帮我选|合适|先做)/.test(t)) return recommend();
    if (/^(配图库|图库|配图|总览|首页|解行相应|练习|方法|巧传成范|工具箱|法依程式|建设区|状态|周期表|元素表|逻辑地图|地图)$/.test(t)) return go(text);
    if (/^(打开|去|进入|看看|看)/.test(t)) return go(t.replace(/^(打开|去|进入|看看|看)/, ''));
    if (/(哪有|哪里|在哪|哪里能|找一找|找找|找|搜|查|有没有)/.test(t)) {
      return search(t.replace(/^(帮我|给我|我想)?/, '').replace(/^(哪有|哪里能|在哪里|在哪|哪里|找一找|找找|找|搜一下|搜|查一下|查|有没有)/, ''));
    }
    return search(t);
  }

  function sayHelp() {
    out('<div class="wa-t">直接说，不必记口令</div>' +
      '<div class="wa-row" data-wa-hint>「哪有离子反应」<small>在工作台里找内容，点一条直达</small></div>' +
      '<div class="wa-row" data-wa-hint>「打开化学第三章」<small>按学科、章、节、段跳页</small></div>' +
      '<div class="wa-row" data-wa-hint>「今天该干什么」<small>按今天的任务、到期卡、错题给三条</small></div>' +
      '<div class="wa-row" data-wa-hint>「检查一下」<small>九项自检；红了会说清是网站、助手还是环境</small></div>' +
      '<div class="wa-row" data-wa-hint>「记一下」<small>按四行格式生成问题件，可下载</small></div>' +
      '<div class="wa-t">电脑可按 Alt+Q 或点右下角 ◉；手机浏览器和部分输入法不响应 Alt+Q，直接点右下角 ◉ 即可。</div>' +
      '<div class="wa-t">语音不可用时（没授权、连不上语音服务）会自动退回打字，并说明原因，不算网站故障。</div>');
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
      out('<div class="wa-t">没找到「' + esc(kw) + '」</div>' +
        '<div class="wa-row" data-wa-hint>换一个更短的名词试，比如把「离子反应方程式怎么写」换成「离子反应」。</div>' +
        '<div class="wa-t">这不是网站坏了，是词没命中索引。</div>' +
        '<div class="wa-ask"><button type="button" class="wa-btn" data-wa-report>记一下这个词没命中</button></div>');
      return bindReport();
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
    if (x.type === '题目') return nav('#practice');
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
    if (!t) return out('<div class="wa-t">要打开哪里？说「打开练习」「打开化学第三章」。</div>');
    var code = '';
    SUBJ.forEach(function (s) { if (!code && t.indexOf(s[0]) >= 0) code = s[1]; });
    if (/设置|外观|主题|夜间|白天/.test(t)) {
      try { window.WBSettings.open(); return out('<div class="wa-t">已打开设置：昼/夜、基底、密度、字号都在这儿。</div>'); } catch (e) {}
    }
    var cm = t.match(/第([一二三四五六七八九十\d]+)\s*章/);
    var sm = t.match(/第([一二三四五六七八九十\d]+)\s*节/);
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
    return out('<div class="wa-t">不知道要去哪一页。</div><div class="wa-row" data-wa-hint>可以说：总览 / 解行相应 / 配图库 / 练习 / 方法 / 巧传成范 / 法依程式 / 状态 / 化学第三章第二节。</div>');
  }

  function resolveOk(hash) {
    try { return window.WB.router.resolve(hash).view !== 'missing'; } catch (e) { return true; }
  }

  function nav(hash, brief, after) {
    location.hash = hash;
    var label = hash;
    if (brief) {
      out('<div class="wa-t">已到 ' + esc(label) + '</div><div class="wa-row" data-wa-hint>' + esc(hintFor(hash)) + '</div>');
    }
    if (after) setTimeout(function () {
      var b = document.querySelector('[data-action="practice-tab"][data-tab="' + after + '"]');
      if (b) b.click();
    }, 260);
    setTimeout(function () { if (open) toggle(); }, 900);
  }

  function hintFor(hash) {
    if (hash.indexOf('#map') === 0) return '图里点节点看上下游；右上「这一节的图」可回到同一节。';
    if (hash.indexOf('#card/') === 0) return '卡上有一图、三行话、一条判据、外部讲解。';
    if (hash.indexOf('#subject/') === 0) return '页内分九段：逻辑地图、方法、本科视图、实验卡、必背、作文、阅读、答题、目录。';
    if (hash === '#practice') return '开始一组是 5 题混合；错题重练只出错题本里的题。';
    return '左侧栏随时可换页，顶栏 ← 回上一层。';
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
    var wrong = 0;
    try { wrong = Object.keys((s.quiz || {}).wrong || {}).length; } catch (e) {}

    var rows = [];
    rows.push({ h: '#today', t: undone ? '先把今天的 ' + undone + ' 件任务收掉' : '今天任务已收口，看「今日推进」换一章', m: '总览 → 开始下一件' });
    if (due) rows.push({ h: '#today', t: '复习到期 ' + due + ' 张卡', m: '总览 → 今日复习（1/2/4/7/15 天推）' });
    if (wrong) rows.push({ h: '#practice', t: '错题本 ' + wrong + ' 道，先重练再刷新题', m: '练习 → 错题重练' });
    if (!rows.length || rows.length < 3) rows.push({ h: '#map', t: '这一章先看图，再回四段卡', m: '解行相应 → 点节 → 这一节的图' });
    rows.push({ h: '#practice', t: '做一组 5 题（' + count('quiz') + ' 题在库）', m: '练习 → 开始一组' });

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

  function railNum(nav) {
    var navEl = null;
    Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function (el) { if (el.getAttribute('data-nav') === nav) navEl = el; });
    var b = navEl ? navEl.querySelector('.count') : null;
    return b ? String(b.textContent || '').trim() : '';
  }

  function runCheck(why) {
    var items = [];
    var ver = window.APP_VERSION || '';
    var brand = (document.getElementById('brandVersion') || {}).textContent || '';
    items.push({ k: '版本号', ok: !!ver && brand.replace(/^v/, '') === ver.split('-')[0], d: '页面 ' + (ver || '空') + ' / 顶栏 ' + (brand || '空'), owner: '网站' });

    var cards = count('cards'), quiz = count('quiz'), boards = count('boards');
    items.push({ k: '数据体量', ok: cards > 1000 && quiz > 800 && boards > 30, d: '板块 ' + boards + ' / 卡 ' + cards + ' / 题 ' + quiz, owner: '网站' });

    var railQuiz = railNum('practice');
    var qOK = !railQuiz || railQuiz === String(quiz);
    items.push({ k: '侧栏数字与题库一致', ok: qOK, d: qOK ? '一致（' + quiz + '）' : '侧栏写 ' + railQuiz + '，题库实际 ' + quiz + '（写死在 index.html）', owner: '网站' });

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

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    items.push({ k: '语音接口', ok: !!SR, d: SR ? '浏览器有 SpeechRecognition（要在联网与麦克风授权下才可用）' : '浏览器没有语音接口，只能打字', owner: '环境' });

    lastCheck = { items: items, at: new Date().toLocaleString('zh-CN'), why: why || '' };
    var siteBad = items.filter(function (i) { return !i.ok && i.owner === '网站'; });
    var envBad = items.filter(function (i) { return !i.ok && i.owner === '环境'; });
    var verdict = siteBad.length ? '网站本身' : (envBad.length ? '环境（浏览器/网络/麦克风）' : '都正常');

    var html = '<div class="wa-t">' + (verdict === '都正常' ? '九项自检全过' : '结论：问题在「' + verdict + '」') + '</div>';
    items.forEach(function (i) {
      html += '<div class="wa-row" data-wa-item><i class="' + (i.ok ? 'wa-ok' : 'wa-bad') + '">' + (i.ok ? '✓' : '✗') + '</i>' + esc(i.k) +
        '<small>' + esc(i.d) + '</small></div>';
    });
    if (siteBad.length || envBad.length) {
      html += '<div class="wa-t">这不影响你做题；要报就给主线一件问题件。</div><div class="wa-ask"><button type="button" class="wa-btn" data-wa-report>生成问题件</button></div>';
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
      auto = c.items.filter(function (i) { return !i.ok; }).map(function (i) { return i.k + '（' + i.owner + '）：' + i.d; }).join('；') || '九项全过';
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

  function buildReport() {
    var note = (document.getElementById('wbAssistNote') || {}).value || lastSay || '';
    var c = lastCheck;
    var fails = c ? c.items.filter(function (i) { return !i.ok; }) : [];
    var lines = [];
    lines.push('# ' + hashDate() + ' ' + note.split('\n')[0].slice(0, 40));
    lines.push('');
    lines.push('- 现象：' + note.replace(/\n/g, ' '));
    lines.push('- 复现：在「' + (document.getElementById('crumbTitle') || {}).textContent + '」页（' + location.hash + '）说「' + lastSay + '」→ 期望助手给出结果 / 实际如上');
    lines.push('- 我试了什么：助手自检 ' + (c ? c.items.length : 0) + ' 项，红 ' + fails.length + ' 项' + (fails.length ? '（' + fails.map(function (i) { return i.k + '：' + i.d; }).join('；') + '）' : ''));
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

  function listen() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      out('<div class="wa-t">这台浏览器没有语音接口，打字一样用。</div><div class="wa-row" data-wa-hint>这属环境限制，不是网站故障；要语音就用豆包那边说，再粘过来。</div>');
      return;
    }
    var r = new SR();
    r.lang = 'zh-CN';
    r.interimResults = false;
    r.maxAlternatives = 1;
    var btn = document.querySelector('#wbAssist [data-wa-mic]');
    if (btn) btn.classList.add('rec');
    out('<div class="wa-t">在听……说完自动办</div>');
    r.onresult = function (e) {
      var txt = e.results[0][0].transcript || '';
      document.getElementById('wbAssistIn').value = txt;
      submit();
    };
    r.onerror = function (e) {
      var map = {
        'not-allowed': '麦克风没授权，去地址栏给权限',
        'service-not-allowed': '浏览器禁用了语音服务',
        network: '连不上语音服务（国内网络常见），打字更快',
        'no-speech': '没听到声音',
        aborted: '已取消'
      };
      var why = map[e.error] || e.error;
      out('<div class="wa-t">语音没成：' + esc(why) + '</div><div class="wa-row" data-wa-hint>改用打字；这属环境问题，不算网站故障。</div>');
    };
    r.onend = function () { if (btn) btn.classList.remove('rec'); };
    try { r.start(); } catch (e) {
      out('<div class="wa-t">语音启动失败：' + esc(e.message || e) + '，打字一样用。</div>');
    }
  }

  style();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', shell);
  else shell();
  window.WBAssist = { open: toggle, ask: handle, check: runCheck, report: reportUi };
})();