(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var MEM_KEY = 'sz-prefs-assist-memory-v1';
  var SUBJ_HINTS = [['语文', 'YW'], ['数学', 'SX'], ['英语', 'YY'], ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW']];
  var QN_SUB = [['逻辑与思维', 'ALL'], ['语文', 'YW'], ['数学', 'SX'], ['英语', 'YY'], ['物理', 'WL'], ['化学', 'HX'], ['生物', 'SW']];
  var QN_KIND = [['错题', 'wrong'], ['疑问', 'question'], ['待办', 'todo'], ['复盘', 'review'], ['总结', 'review'], ['知识点', 'point'], ['要点', 'point']];
  var QN_SUB_NAME = { SX: '数学', YW: '语文', YY: '英语', WL: '物理', HX: '化学', SW: '生物', ALL: '通用' };
  var QN_KIND_NAME = { point: '要点', wrong: '错题', question: '疑问', todo: '待办', review: '复盘' };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function cnNum(s) {
    var m = { '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10 };
    if (/^\d+$/.test(s)) return Number(s);
    if (s.length === 1) return m[s] || 0;
    if (s.charAt(0) === '十') return 10 + (m[s.charAt(1)] || 0);
    if (s.charAt(1) === '十') return (m[s.charAt(0)] || 0) * 10 + (m[s.charAt(2)] || 0);
    return 0;
  }
  function cleanSpeech(text) {
    return String(text || '').replace(/\s+/g, ' ')
      .replace(/^(?:嗯|啊|哎|呃|那个|就是|然后|然后呢|我觉得|我想说)[，,、\s]*/g, '')
      .replace(/^(?:帮我|请|麻烦|你帮我|给我)[，,、\s]*/, '')
      .replace(/[。.!！?？；;]+$/g, '').trim();
  }
  function detectSubject(text) {
    var s = String(text || ''); var hit = '';
    SUBJ_HINTS.forEach(function (p) { if (!hit && s.indexOf(p[0]) >= 0) hit = p[1]; });
    return hit;
  }
  function detectMinutes(text) {
    var s = String(text || '');
    if (/半(?:个)?小时/.test(s)) return 30;
    if (/(?:一|1)(?:个)?小时/.test(s)) return 60;
    var m = s.match(/(\d+|[一二两三四五六七八九十]+)\s*分钟/);
    if (m) { var n = cnNum(m[1]) || parseInt(m[1], 10) || 0; if (n >= 5 && n <= 240) return n; }
    return 15;
  }
  function detectWhen(text) {
    var m = String(text || '').match(/(今天|今日|今晚|明天|明早|明天早上|明天晚上|这周|本周|周末|放学后)/);
    if (!m) return '今天';
    if (m[1] === '今日' || m[1] === '今晚') return '今天';
    if (m[1] === '明早' || m[1] === '明天早上' || m[1] === '明天晚上') return '明天';
    if (m[1] === '本周') return '这周';
    return m[1];
  }
  function inferIntent(text) {
    var t = String(text || '');
    if (!t || t.length < 4) return 'search';
    if (/(记住|记牢|以后|从今以后|每次|我习惯|我喜欢|我不喜欢|别再|别忘|提醒我|约定)/.test(t)) return 'memory';
    if (/(没懂|没听懂|不会做|不会|卡住|搞混|混淆|做错|错了|错题|不明白|看不懂|疑问)/.test(t)) return 'note';
    if (/(明天|明早|今晚|这周|本周|周末|放学后|计划|规划|安排|准备|打算|要做|得做|需要做|复习|预习|背诵|刷题)/.test(t)) return 'plan';
    if (/[，,。；;]/.test(t) && t.length >= 10) return 'note';
    return 'search';
  }
  function makeDraft(text, kind, variant) {
    var raw = String(text || '').trim();
    var v = Math.max(1, Math.min(3, Number(variant) || 1));
    var subject = detectSubject(raw);
    var kindNow = kind === 'memory' ? 'memory' : (kind === 'note' ? 'note' : 'plan');
    var d = { raw: raw, kind: kindNow, variant: v, subject: subject || 'ALL' };
    if (kindNow === 'plan') {
      var when = detectWhen(raw);
      var core = cleanSpeech(raw)
        .replace(/^(?:今天|今日|今晚|明天|明早|明天早上|明天晚上|这周|本周|周末|放学后)(?:晚上|下午|早上|上午|中午)?[，,\s]*/, '')
        .replace(/^(?:我要|我想|我打算|我准备|我需要|需要|得|要|准备|打算|计划|安排|规划)+[，,\s]*/, '')
        .replace(/^(?:语文|数学|英语|物理|化学|生物)[，,\s]*/, '');
      if (!core) core = cleanSpeech(raw);
      if (v === 2 && subject) core = QN_SUB_NAME[subject] + ' · ' + core;
      if (v === 3) core = (subject ? QN_SUB_NAME[subject] + ' · ' : '') + core + '（先做最小一步）';
      d.when = when;
      d.title = core.slice(0, 42);
      d.note = v === 1 ? raw : (v === 2
        ? '原话：' + raw + '；先花 5 分钟确认要做哪一题/哪一页，再开始。'
        : '按 15–25 分钟一段推进，结束后记 1 条复盘。原话：' + raw);
      d.minutes = detectMinutes(raw);
      d.target = /(计划|规划|安排|明天|明早|这周|本周|周末)/.test(raw) ? 'plan' : 'task';
      d.content = '';
    } else if (kindNow === 'memory') {
      var body = cleanSpeech(raw)
        .replace(/^(?:你要|请|以后|从今以后|每次都要|每次|提醒我|记住|记牢|别忘了|别忘)+[，,、\s]*/, '');
      if (!body) body = cleanSpeech(raw);
      if (v === 2) body = '学习约定：' + body;
      if (v === 3) body = body.replace(/^学习约定：/, '') + '（长期有效，按这个约定提醒我）';
      d.content = body;
      d.title = body.slice(0, 32);
      d.note = '';
      d.minutes = 0;
      d.target = 'memory';
    } else {
      var nk = 'point';
      if (/(错题|做错|错了)/.test(raw)) nk = 'wrong';
      else if (/(没懂|没听懂|不会|不明白|看不懂|卡住|搞混|疑问)/.test(raw)) nk = 'question';
      else if (/(复盘|总结)/.test(raw)) nk = 'review';
      else if (/(要做|待办|明天|后天)/.test(raw)) nk = 'todo';
      var content = cleanSpeech(raw);
      if (v === 2) content = content + '；关键条件与卡点待补一句。';
      if (v === 3) content = '【' + (subject ? QN_SUB_NAME[subject] + ' · ' : '') + (QN_KIND_NAME[nk] || '要点') + '】' + content;
      d.content = content;
      d.title = content.slice(0, 32);
      d.noteKind = nk;
      d.note = '';
      d.minutes = 0;
      d.target = 'note';
    }
    return d;
  }
  function subjOptions(sel) {
    return QN_SUB.map(function (p) { return '<option value="' + p[1] + '"' + (p[1] === sel ? ' selected' : '') + '>' + p[0] + '</option>'; }).join('');
  }
  function kindOptions(sel) {
    return QN_KIND.filter(function (p, i, a) { return a.findIndex(function (x) { return x[1] === p[1]; }) === i; }).map(function (p) {
      return '<option value="' + p[1] + '"' + (p[1] === sel ? ' selected' : '') + '>' + p[0] + '</option>';
    }).join('');
  }
  function draftHtml(d) {
    var kindLabel = d.kind === 'plan' ? '计划 / 规划' : (d.kind === 'memory' ? '记忆约定' : '学习速记');
    var body = '';
    if (d.kind === 'plan') {
      body += '<label class="wa-draft-row"><span>存到哪</span><select id="wbDraftTarget"><option value="task"' + (d.target === 'task' ? ' selected' : '') + '>加入今日任务</option><option value="plan"' + (d.target === 'plan' ? ' selected' : '') + '>记成规划（学习速记·待办）</option></select></label>';
      body += '<label class="wa-draft-row"><span>学科</span><select id="wbDraftSubj">' + subjOptions(d.subject) + '</select></label>';
      body += '<label class="wa-draft-row wa-draft-wide"><span>改写后的行动</span><input id="wbDraftTitle" type="text" value="' + esc(d.title) + '" maxlength="60"></label>';
      body += '<label class="wa-draft-row wa-draft-wide"><span>补充说明</span><input id="wbDraftNote" type="text" value="' + esc(d.note) + '" maxlength="160"></label>';
      body += '<label class="wa-draft-row"><span>预计分钟</span><input id="wbDraftMin" type="number" min="5" max="240" step="5" value="' + (d.minutes || 15) + '"></label>';
      body += '<div class="wa-draft-row"><span>时间</span><b>' + esc(d.when || '今天') + '</b></div>';
    } else if (d.kind === 'memory') {
      body += '<label class="wa-draft-row"><span>学科</span><select id="wbDraftSubj">' + subjOptions(d.subject) + '</select></label>';
      body += '<label class="wa-draft-row wa-draft-wide"><span>记忆内容</span><textarea id="wbDraftContent" rows="2" maxlength="200">' + esc(d.content) + '</textarea></label>';
    } else {
      body += '<label class="wa-draft-row"><span>学科</span><select id="wbDraftSubj">' + subjOptions(d.subject) + '</select></label>';
      body += '<label class="wa-draft-row"><span>类型</span><select id="wbDraftNoteKind">' + kindOptions(d.noteKind) + '</select></label>';
      body += '<label class="wa-draft-row wa-draft-wide"><span>速记内容</span><textarea id="wbDraftContent" rows="2" maxlength="260">' + esc(d.content) + '</textarea></label>';
    }
    return '<div class="wa-t">' + kindLabel + ' · 改写稿<small> · 先改后存，不会直接落盘</small></div>' +
      '<div class="wa-row" data-wa-hint>原话：' + esc(d.raw) + '<small>第 ' + d.variant + ' 版改写，所有字段可改</small></div>' +
      '<div class="wa-draft" data-wa-draft>' + body + '</div>' +
      '<div class="wa-ask"><button type="button" class="wa-btn wa-btn-main" data-wa-draft-save>采用改写稿并保存</button><button type="button" class="wa-btn" data-wa-draft-redo>再改一版</button><button type="button" class="wa-btn" data-wa-draft-search>当搜索找内容</button></div>';
  }
  function readMemories() {
    try {
      var arr = JSON.parse(localStorage.getItem(MEM_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeMemories(arr) {
    try { localStorage.setItem(MEM_KEY, JSON.stringify(arr || [])); } catch (e) {}
    try { root.dispatchEvent(new CustomEvent('wb:assist-memory')); } catch (e) {}
  }
  function addMemory(text, subject) {
    var s = String(text || '').trim();
    if (!s) return null;
    var arr = readMemories();
    var item = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: s, subject: subject || 'ALL', at: Date.now() };
    arr.unshift(item);
    if (arr.length > 80) arr = arr.slice(0, 80);
    writeMemories(arr);
    return item;
  }
  function removeMemory(id) {
    writeMemories(readMemories().filter(function (x) { return x.id !== id; }));
  }
  WB.assistantDraft = { cleanSpeech: cleanSpeech, detectSubject: detectSubject, detectMinutes: detectMinutes, detectWhen: detectWhen, inferIntent: inferIntent, makeDraft: makeDraft, draftHtml: draftHtml, readMemories: readMemories, addMemory: addMemory, removeMemory: removeMemory };
})(typeof window !== 'undefined' ? window : globalThis);