/* 墨矩器集 · 词句镜
 * 本地英文查词与长难句拆解：
 *  - 词表 / 详解 / 词根 / 前缀 / 后缀来自 site/moju-english-data.js
 *  - 句子解析用规则切分，不上传、不调用云端模型
 *  - 词根族标注保留底表待审状态，释义以教材与词典为准
 */
(function () {
  'use strict';

  var DATA = window.MOJU_ENGLISH_DATA;
  if (!DATA || !DATA.words) return;

  var WORDS = DATA.words;
  var DETAILS = DATA.details || {};
  var DERIVED = DATA.derived || {};
  var RICH = DATA.rich || {};
  var ROOTS = DATA.roots || [];
  var PREFIXES = DATA.prefixes || [];
  var SUFFIXES = DATA.suffixes || [];

  var els = {};
  var ready = false;
  var mode = 'auto';
  var samples = [
    { id: 'word-reject', label: '查词 · reject', text: 'reject' },
    { id: 'word-experience', label: '查词 · experience', text: 'experience' },
    { id: 'sentence-notonly', label: '拆句 · not only', text: 'Not only did the experience change my understanding of failure, but it also taught me how to begin again.' },
    { id: 'sentence-relative', label: '拆句 · 定语从句', text: 'The book that he gave me changed my mind, and I have kept it ever since.' },
    { id: 'sentence-correct', label: '校核 · 病句', text: 'Recently, I have finished reading those books that has been written 200 years ago.' }
  ];

  var VOICE_STORE_KEY = 'ut.wordsVoice';
  var VOICE_RATE_KEY = 'ut.wordsVoiceRate';
  var FEMALE_NAMES = ['aria', 'jenny', 'zira', 'sonia', 'hazel', 'susan', 'catherine', 'linda', 'samantha', 'victoria', 'ava', 'moira', 'tessa', 'fiona', 'serena', 'allison', 'karen', 'michelle', 'amanda', 'anna', 'emma', 'olivia', 'sophie', 'mandy', 'female', 'woman'];
  var MALE_NAMES = ['guy', 'davis', 'ryan', 'david', 'mark', 'george', 'james', 'richard', 'andrew', 'brian', 'jason', 'christopher', 'brandon', 'daniel', 'alex', 'fred', 'lee', 'male'];

  var AUX = {
    am: 1, is: 1, are: 1, was: 1, were: 1, be: 1, been: 1, being: 1,
    do: 1, does: 1, did: 1, have: 1, has: 1, had: 1,
    can: 1, could: 1, will: 1, would: 1, shall: 1, should: 1, may: 1, might: 1, must: 1
  };
  var BASE_VERBS = {};
  ('go come make take get give see know think say tell find feel keep let put run walk read write speak listen watch look help start stop begin finish try need want like love hate live work study learn teach play move turn bring buy sell pay send hold stand sit sleep wake eat drink wear meet leave arrive return follow change grow become seem appear show decide choose explain describe remember forget understand believe hope wish plan prepare continue improve develop create build break fix carry catch throw push pull open close cover fill avoid accept refuse offer allow ask answer call discuss enter escape join manage miss notice order practice produce protect provide receive reduce reach realize recognize repeat report require save serve share solve support travel treat visit wait worry wonder win lose rain snow shine happen occur exist belong consist depend succeed apologize focus rely prefer enjoy mind avoid stay remain continue').split(/\s+/).forEach(function (v) { BASE_VERBS[v] = 1; });
  var IRREGULAR = {
    went: 'go', gone: 'go', made: 'make', took: 'take', taken: 'take', got: 'get', gotten: 'get',
    gave: 'give', given: 'give', saw: 'see', seen: 'see', knew: 'know', known: 'know',
    thought: 'think', said: 'say', told: 'tell', found: 'find', felt: 'feel', kept: 'keep',
    left: 'leave', met: 'meet', ran: 'run', came: 'come', became: 'become', began: 'begin',
    begun: 'begin', wrote: 'write', written: 'write', spoke: 'speak', spoken: 'speak',
    brought: 'bring', bought: 'buy', sold: 'sell', paid: 'pay', sent: 'send', held: 'hold',
    stood: 'stand', sat: 'sit', slept: 'sleep', woke: 'wake', ate: 'eat', eaten: 'eat',
    drank: 'drink', wore: 'wear', worn: 'wear', won: 'win', lost: 'lose', built: 'build',
    broke: 'break', broken: 'break', caught: 'catch', threw: 'throw', thrown: 'throw',
    drew: 'draw', drawn: 'draw', flew: 'fly', flown: 'fly', forgot: 'forget', forgotten: 'forget',
    chose: 'choose', chosen: 'choose', rose: 'rise', risen: 'rise', fell: 'fall', fallen: 'fall',
    meant: 'mean', led: 'lead', lent: 'lend', sent: 'send', spent: 'spend', spread: 'spread',
    taught: 'teach', fought: 'fight', sought: 'seek', understood: 'understand', withdrew: 'withdraw',
    rebuilt: 'rebuild', oversaw: 'oversee', mistook: 'mistake', mistaken: 'mistake'
  };
  var ADVERBS = { not: 1, never: 1, always: 1, just: 1, also: 1, really: 1, still: 1, even: 1, only: 1, already: 1, ever: 1 };
  var CONNECTIVES = {
    'because of': { relation: '原因', role: '介词短语', tip: '后接名词 / 动名词，说明原因；不能直接接从句。' },
    'due to': { relation: '原因', role: '介词短语', tip: '多作表语或状语；比 because 更书面。' },
    'owing to': { relation: '原因', role: '介词短语', tip: '较正式，常置于句首或句末。' },
    'thanks to': { relation: '原因', role: '介词短语', tip: '多用于积极结果，“多亏”。' },
    'in spite of': { relation: '让步', role: '介词短语', tip: '后接名词；让步后主句结论仍成立。' },
    'even though': { relation: '让步', role: '从属连词', tip: '引导让步从句，语气比 although 更强。' },
    'even if': { relation: '让步 / 条件', role: '从属连词', tip: '“即使”，假设条件不成立也不影响主句。' },
    'as long as': { relation: '条件', role: '从属连词', tip: '“只要”，提出必要条件。' },
    'so long as': { relation: '条件', role: '从属连词', tip: '同 as long as，较正式。' },
    'in order to': { relation: '目的', role: '不定式短语', tip: '后接动词原形，目的明确。' },
    'so as to': { relation: '目的', role: '不定式短语', tip: '否定式 so as not to；不置于句首。' },
    'so that': { relation: '目的 / 结果', role: '从属连词', tip: '从句常含 can / could / may / might 时多为目的。' },
    'such that': { relation: '结果', role: '从属连词', tip: 'such + 名词 + that，引出结果。' },
    'as a result': { relation: '结果', role: '副词短语', tip: '承接前因，引出结果；可独立作连接性状语。' },
    'as a result of': { relation: '原因', role: '介词短语', tip: '后接名词，表示“由于”。' },
    'for example': { relation: '举例', role: '插入语', tip: '举例论证；前后用逗号隔开。' },
    'for instance': { relation: '举例', role: '插入语', tip: '同 for example，可互换。' },
    'such as': { relation: '举例', role: '介词短语', tip: '后接名词 / 名词短语，不接完整句子。' },
    'instead of': { relation: '替代 / 转折', role: '介词短语', tip: '后接名词或动名词，表示“而不是”。' },
    'rather than': { relation: '选择 / 对比', role: '连词性短语', tip: '连接并列成分，常表示取舍。' },
    'not only': { relation: '递进', role: '关联词', tip: '常与 but also 呼应；置于句首时主句倒装。' },
    'but also': { relation: '递进', role: '关联词', tip: '承接 not only，补充更进一步的信息。' },
    'in addition to': { relation: '递进 / 补充', role: '介词短语', tip: '后接名词；比 besides 更正式。' },
    'apart from': { relation: '补充 / 例外', role: '介词短语', tip: '既可表示“除……之外还有”，也可表示“除外”。' },
    'on the one hand': { relation: '并列 / 对比', role: '插入语', tip: '常与 on the other hand 成对使用。' },
    'on the other hand': { relation: '并列 / 对比', role: '插入语', tip: '引出另一面，不等同于转折。' },
    'in contrast': { relation: '对比', role: '介词短语', tip: '对比两组事实，常置于句首。' },
    'by contrast': { relation: '对比', role: '介词短语', tip: '同 in contrast，强调差异。' },
    'on the contrary': { relation: '转折', role: '插入语', tip: '否定前述判断，引出相反结论。' },
    'as well as': { relation: '并列 / 补充', role: '连词性短语', tip: '连接并列成分；谓语随前一项变化。' },
    'in case': { relation: '条件', role: '从属连词', tip: '“万一 / 以防”，后接可能发生的情况。' },
    'as if': { relation: '方式 / 比较', role: '从属连词', tip: '常接虚拟语气，表示与事实相反。' },
    'as though': { relation: '方式 / 比较', role: '从属连词', tip: '同 as if。' },
    'according to': { relation: '来源', role: '介词短语', tip: '后接名词，表示“依据……”。' },
    'in terms of': { relation: '角度 / 范围', role: '介词短语', tip: '限定讨论的维度。' },
    because: { relation: '原因', role: '从属连词', tip: '引导原因状语从句，不能与 so 同时使用。' },
    since: { relation: '原因 / 时间', role: '从属连词 / 介词', tip: '作“既然”时表原因，作“自从”时表时间。' },
    as: { relation: '原因 / 时间 / 方式', role: '从属连词 / 介词', tip: '逻辑义随语境变化，先判断它连接的是从句还是名词。' },
    for: { relation: '原因 / 目的 / 对象', role: '并列连词 / 介词', tip: '作并列连词时补充原因，语气正式；作介词时多为目的或对象。' },
    therefore: { relation: '结果', role: '连接副词', tip: '前因后果；可置于句首、句中或句末。' },
    thus: { relation: '结果', role: '连接副词', tip: '较书面，常承前得出结论。' },
    hence: { relation: '结果', role: '连接副词', tip: '正式，强调由前文推出。' },
    consequently: { relation: '结果', role: '连接副词', tip: '强调因果链，常置于句首。' },
    so: { relation: '结果 / 目的', role: '连词 / 副词', tip: '作连词连接结果；so that 才明确引出目的或结果从句。' },
    but: { relation: '转折', role: '并列连词', tip: '前后语义相反或相对。' },
    however: { relation: '转折', role: '连接副词', tip: '转折语气较弱；可置于句首、句中或句末。' },
    yet: { relation: '转折', role: '并列连词 / 副词', tip: '“然而”，常与 and 连用。' },
    nevertheless: { relation: '转折 / 让步', role: '连接副词', tip: '“尽管如此”，承接让步后转回主结论。' },
    nonetheless: { relation: '转折 / 让步', role: '连接副词', tip: '同 nevertheless。' },
    whereas: { relation: '对比', role: '从属连词', tip: '对比两个并列事实，不表让步。' },
    while: { relation: '时间 / 对比', role: '从属连词', tip: '作“当……时”表时间，作“而”表对比；按上下文判断。' },
    although: { relation: '让步', role: '从属连词', tip: '引导让步从句，主句不能用 but。' },
    though: { relation: '让步 / 转折', role: '从属连词 / 副词', tip: '句首多引导让步；句末作副词表“不过”。' },
    if: { relation: '条件', role: '从属连词', tip: '真实条件；虚拟条件需看时态。' },
    unless: { relation: '条件', role: '从属连词', tip: '“除非”，相当于 if not。' },
    whether: { relation: '选择 / 条件', role: '从属连词', tip: '引出两种可能或名词性从句。' },
    provided: { relation: '条件', role: '从属连词', tip: '“如果 / 只要”，较正式。' },
    and: { relation: '并列 / 递进', role: '并列连词', tip: '连接并列成分；也可表顺承。' },
    or: { relation: '选择', role: '并列连词', tip: '选择或否定条件；否定句中常译为“也不”。' },
    also: { relation: '递进', role: '副词', tip: '补充同类信息，位置影响强调对象。' },
    moreover: { relation: '递进', role: '连接副词', tip: '在原有理由上再加一层。' },
    furthermore: { relation: '递进', role: '连接副词', tip: '较正式，追加论据。' },
    besides: { relation: '递进 / 补充', role: '介词 / 副词', tip: '作介词后接名词；作副词引出补充理由。' },
    when: { relation: '时间', role: '从属连词', tip: '引导时间从句；也可表条件。' },
    before: { relation: '时间', role: '连词 / 介词', tip: '先发生的动作；后接从句或名词。' },
    after: { relation: '时间', role: '连词 / 介词', tip: '后发生的动作；后接从句或名词。' },
    until: { relation: '时间', role: '连词 / 介词', tip: '动作持续到某时；否定式 not...until 强调“直到……才”。' },
    once: { relation: '时间 / 条件', role: '从属连词', tip: '“一旦”，兼有条件意味。' },
    where: { relation: '地点', role: '从属连词 / 关系副词', tip: '引导地点从句或定语从句。' },
    by: { relation: '方式 / 手段 / 施事', role: '介词', tip: 'by doing 表方式；被动句中引出动作执行者。' },
    with: { relation: '伴随 / 方式 / 工具', role: '介词', tip: 'with + 名词 + 分词可构成复合结构。' },
    through: { relation: '方式 / 途径', role: '介词', tip: '强调媒介或过程。' },
    via: { relation: '方式 / 途径', role: '介词', tip: '“经由 / 通过”，较正式。' },
    in: { relation: '时间 / 地点 / 范围', role: '介词', tip: 'in + 时间段 / 空间 / 抽象范围。' },
    on: { relation: '时间 / 地点 / 话题', role: '介词', tip: 'on + 具体日期 / 表面 / 论题。' },
    at: { relation: '时间 / 地点 / 状态', role: '介词', tip: 'at + 时间点 / 具体地点 / 状态。' },
    during: { relation: '时间', role: '介词', tip: '后接名词，强调“在……期间”。' },
    under: { relation: '空间 / 条件', role: '介词', tip: 'under + 名词可表“在……条件下”。' },
    over: { relation: '空间 / 数量 / 时间', role: '介词', tip: '“在……上方 / 超过 / 在……期间”。' },
    above: { relation: '空间 / 数量', role: '介词 / 副词', tip: '位置或数量高于参照。' },
    below: { relation: '空间 / 数量', role: '介词 / 副词', tip: '位置或数量低于参照。' },
    behind: { relation: '空间 / 原因', role: '介词 / 副词', tip: '空间“在……后面”；behind the decision 可表原因。' },
    across: { relation: '空间', role: '介词 / 副词', tip: '从一边到另一边；across + 领域可表“遍及”。' },
    along: { relation: '空间', role: '介词', tip: '沿着线状路径。' },
    around: { relation: '空间 / 数量', role: '介词 / 副词', tip: '围绕 / 大约。' },
    of: { relation: '所属 / 对象', role: '介词', tip: '名词之间的所属、来源或内容关系。' },
    about: { relation: '话题 / 数量', role: '介词 / 副词', tip: '关于 / 大约。' },
    from: { relation: '来源 / 起点', role: '介词', tip: '来源、起点或原因。' },
    to: { relation: '方向 / 对象 / 目的', role: '介词 / 不定式标志', tip: '后接名词多为方向或对象；后接动词原形多为不定式。' },
    into: { relation: '方向 / 变化', role: '介词', tip: '进入某空间或转入某状态。' },
    onto: { relation: '方向 / 接触', role: '介词', tip: '移动到某表面。' },
    than: { relation: '比较', role: '连词 / 介词', tip: '比较级后的参照。' },
    like: { relation: '比较 / 举例', role: '介词', tip: '“像”；举例时相当于 such as，但更口语。' },
    unlike: { relation: '对比', role: '介词', tip: '“不像”，直接带出对比对象。' }
  };
  var CONNECTIVE_KEYS = Object.keys(CONNECTIVES).sort(function (a, b) { return b.length - a.length; });

  var SUBORDINATORS = {
    because: 1, although: 1, though: 1, if: 1, unless: 1, since: 1, as: 1, before: 1, after: 1,
    until: 1, when: 1, while: 1, where: 1, whether: 1, so: 1, that: 1, which: 1, who: 1,
    whom: 1, whose: 1, what: 1, how: 1, why: 1, 'even': 1
  };
  var RELATIVES = { which: 1, who: 1, whom: 1, whose: 1, that: 1 };
  var COORDINATORS = { and: 1, but: 1, or: 1, so: 1, yet: 1, for: 1, nor: 1 };
  var PREPOSITIONS = { in: 1, on: 1, at: 1, by: 1, with: 1, from: 1, for: 1, during: 1, under: 1, over: 1, after: 1, before: 1, as: 1, to: 1, of: 1, about: 1, into: 1, through: 1 };
  var COHESION = {
    however: '转折', therefore: '因果', thus: '因果', moreover: '递进', furthermore: '递进',
    'in addition': '递进', besides: '递进', 'for example': '举例', 'for instance': '举例',
    'by contrast': '对照', 'on the other hand': '对照', meanwhile: '并列', finally: '收束',
    'as a result': '因果', instead: '转折', otherwise: '转折', similarly: '类比'
  };

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }
  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clean(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }
  function clip(value, max) {
    var text = clean(value);
    return text.length > max ? text.slice(0, max - 1) + '…' : text;
  }
  function lower(value) {
    return clean(value).toLowerCase();
  }
  function toast(message) {
    if (window.MOJ_APP && typeof window.MOJ_APP.toast === 'function') window.MOJ_APP.toast(message);
  }
  function countWords(text) {
    var matches = String(text || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)?/g);
    return matches ? matches.length : 0;
  }
  function formBase(value) {
    return lower(value).replace(/^[^a-z]+|[^a-z]+$/g, '');
  }

  /* ---------- 数据索引 ---------- */
  var rootsByCode = {};
  var prefixesByCode = {};
  var suffixesByCode = {};
  var rootForms = [];
  var prefixForms = [];
  var suffixForms = [];
  var rootWords = {};

  ROOTS.forEach(function (root) {
    rootsByCode[root.code] = root;
    (root.forms || []).forEach(function (form) {
      var f = formBase(form);
      if (f) rootForms.push({ form: f, root: root });
    });
  });
  PREFIXES.forEach(function (prefix) {
    prefixesByCode[prefix.code] = prefix;
    (prefix.forms || []).forEach(function (form) {
      var f = formBase(form);
      if (f) prefixForms.push({ form: f, item: prefix });
    });
  });
  SUFFIXES.forEach(function (suffix) {
    suffixesByCode[suffix.code] = suffix;
    (suffix.forms || []).forEach(function (form) {
      var f = formBase(form);
      if (f) suffixForms.push({ form: f, item: suffix });
    });
  });
  rootForms.sort(function (a, b) { return b.form.length - a.form.length; });
  prefixForms.sort(function (a, b) { return b.form.length - a.form.length; });
  suffixForms.sort(function (a, b) { return b.form.length - a.form.length; });

  Object.keys(WORDS).forEach(function (word) {
    var entry = WORDS[word];
    if (!entry || !entry[2]) return;
    if (!rootWords[entry[2]]) rootWords[entry[2]] = [];
    rootWords[entry[2]].push(word);
  });

  function wordEntryByKey(key) {
    return WORDS[key] || null;
  }

  function baseForms(key) {
    var forms = [key];
    function add(value) {
      if (value && value.length > 2 && forms.indexOf(value) === -1) forms.push(value);
    }
    if (/ies$/.test(key)) add(key.slice(0, -3) + 'y');
    if (/es$/.test(key)) add(key.slice(0, -2));
    if (/s$/.test(key) && !/ss$/.test(key)) add(key.slice(0, -1));
    if (/ied$/.test(key)) add(key.slice(0, -3) + 'y');
    if (/ed$/.test(key)) {
      add(key.slice(0, -2));
      add(key.slice(0, -1));
      if (/([b-df-hj-np-tv-z])\1ed$/.test(key)) add(key.slice(0, -3));
    }
    if (/ing$/.test(key)) {
      add(key.slice(0, -3));
      add(key.slice(0, -3) + 'e');
      if (/([b-df-hj-np-tv-z])\1ing$/.test(key)) add(key.slice(0, -4));
    }
    if (/ally$/.test(key)) add(key.slice(0, -4) + 'al');
    if (/ly$/.test(key)) add(key.slice(0, -2));
    if (/est$/.test(key)) { add(key.slice(0, -3)); add(key.slice(0, -2)); }
    if (/er$/.test(key)) { add(key.slice(0, -2)); add(key.slice(0, -1)); }
    if (/ion$/.test(key)) { add(key.slice(0, -3)); add(key.slice(0, -3) + 'e'); add(key.slice(0, -4) + 't'); }
    if (/ment$/.test(key)) add(key.slice(0, -4));
    if (/ness$/.test(key)) add(key.slice(0, -4));
    if (/ity$/.test(key)) { add(key.slice(0, -3)); add(key.slice(0, -3) + 'e'); }
    return forms;
  }

  function lookup(raw) {
    var key = formBase(raw);
    if (!key) return null;
    var forms = baseForms(key);
    for (var i = 0; i < forms.length; i += 1) {
      var candidate = forms[i];
      var exact = WORDS[candidate] || null;
      var detail = DETAILS[candidate] || null;
      var rich = RICH[candidate] || null;
      var derived = DERIVED[candidate] || null;
      if (exact || detail || rich || derived) {
        return {
          key: candidate,
          query: key,
          restored: candidate !== key,
          word: exact,
          detail: detail,
          rich: rich,
          derived: derived
        };
      }
    }
    return null;
  }

  function similarWords(key) {
    var base = key.slice(0, Math.min(3, key.length));
    if (base.length < 2) return [];
    return Object.keys(WORDS).filter(function (word) {
      return word !== key && word.indexOf(base) === 0;
    }).sort(function (a, b) { return a.length - b.length || a.localeCompare(b); }).slice(0, 8);
  }

  function rootFromBasic(entry) {
    if (!entry || !entry[2]) return null;
    var root = rootsByCode[entry[2]] || null;
    return {
      code: entry[2],
      form: entry[3] || (root ? (root.forms || [])[0] : ''),
      meaning: entry[4] || (root ? root.meaning : ''),
      root: root
    };
  }

  function rootSuspect(entry, rich) {
    if (rich && /词根族错配/.test(rich.defect || '')) return true;
    return !!(entry && /词根族错配/.test(entry[6] || ''));
  }

  function sourceTokens(raw) {
    var source = String(raw || '').split('→')[0];
    var pieces = source.split(/[+＋]/);
    var tokens = [];
    pieces.forEach(function (piece) {
      var text = clean(piece);
      if (!text) return;
      var codeMatch = text.match(/([PRS][A-Za-z]?\d+)\s+([^「]+?)(?:「([^」]+)」)?$/);
      if (codeMatch) {
        var code = codeMatch[1];
        var form = clean(codeMatch[2]).replace(/^[-]+|[-]+$/g, '');
        var gloss = clean(codeMatch[3]);
        var type = code.charAt(0);
        var item = type === 'P' ? prefixesByCode[code] : (type === 'R' ? rootsByCode[code] : suffixesByCode[code]);
        tokens.push({
          role: type === 'P' ? 'prefix' : (type === 'R' ? 'root' : 'suffix'),
          form: clean(codeMatch[2]),
          code: code,
          meaning: gloss || (item ? item.meaning : ''),
          note: item ? item.explain : ''
        });
        return;
      }
      var bare = text.match(/^([A-Za-z][A-Za-z' -]*?)(?:「([^」]+)」)?$/);
      if (bare) {
        var bf = clean(bare[1]);
        tokens.push({
          role: 'stem',
          form: bf,
          code: '',
          meaning: clean(bare[2]),
          note: ''
        });
      }
    });
    return tokens;
  }

  function matchPrefix(word) {
    for (var i = 0; i < prefixForms.length; i += 1) {
      var f = prefixForms[i];
      if (f.form.length >= 2 && word.indexOf(f.form) === 0 && word.length - f.form.length >= 3) {
        return { form: word.slice(0, f.form.length), item: f.item };
      }
    }
    return null;
  }

  function matchSuffix(word) {
    for (var i = 0; i < suffixForms.length; i += 1) {
      var f = suffixForms[i];
      if (f.form.length >= 2 && word.slice(-f.form.length) === f.form && word.length - f.form.length >= 3) {
        return { form: word.slice(-f.form.length), item: f.item };
      }
    }
    return null;
  }

  function matchRoot(word) {
    var best = null;
    rootForms.forEach(function (f) {
      if (f.form.length < 3) return;
      var at = word.indexOf(f.form);
      if (at < 0) return;
      if (!best || f.form.length > best.form.length) {
        best = { form: f.form, root: f.root, at: at };
      }
    });
    return best;
  }

  function morphology(key, hit) {
    var tokens = [];
    var detail = hit && hit.detail ? hit.detail : null;
    if (detail && detail[2]) {
      tokens = sourceTokens(detail[2]);
    }
    if (tokens.length) {
      return { tokens: tokens, source: detail[2], inferred: false };
    }

    var word = key;
    var prefix = matchPrefix(word);
    var remaining = prefix ? word.slice(prefix.form.length) : word;
    var suffix = matchSuffix(remaining);
    var middle = suffix ? remaining.slice(0, remaining.length - suffix.form.length) : remaining;
    var root = matchRoot(middle);
    if (!root && hit && hit.word && hit.word[2] && !rootSuspect(hit.word, hit.rich)) {
      var basic = rootFromBasic(hit.word);
      if (basic && basic.form) root = { form: basic.form, root: basic.root, at: 0, basic: basic };
    }
    if (prefix) {
      tokens.push({ role: 'prefix', form: prefix.form + '-', code: prefix.item.code, meaning: prefix.item.meaning, note: prefix.item.explain });
    }
    if (root) {
      tokens.push({
        role: 'root',
        form: root.form,
        code: root.root ? root.root.code : (root.basic ? root.basic.code : ''),
        meaning: root.root ? root.root.meaning : (root.basic ? root.basic.meaning : ''),
        note: root.root ? root.root.explain : ''
      });
    }
    if (suffix) {
      tokens.push({ role: 'suffix', form: '-' + suffix.form, code: suffix.item.code, meaning: suffix.item.meaning, note: suffix.item.explain });
    }
    if (!tokens.length) {
      return { tokens: [], source: '', inferred: false };
    }
    return { tokens: tokens, source: '', inferred: true };
  }

  function rootFamily(key, hit) {
    var entry = hit && hit.word;
    var rich = hit && hit.rich;
    var basic = rootFromBasic(entry);
    if (!basic) return null;
    basic.suspect = rootSuspect(entry, rich);
    basic.family = rootWords[basic.code] ? rootWords[basic.code].slice(0, 10) : [];
    return basic;
  }

  function splitCollocations(text) {
    var items = [];
    var pattern = /([★☆◎])\s*([^★☆◎]+)/g;
    var match;
    while ((match = pattern.exec(String(text || ''))) !== null) {
      var label = match[1] === '★' ? '核心' : (match[1] === '☆' ? '进阶' : '教材');
      items.push({ mark: label, core: match[1] === '★', text: clean(match[2]) });
    }
    if (!items.length && clean(text)) {
      clean(text).split(/[；;]/).forEach(function (part) {
        if (part.trim()) items.push({ mark: '', core: false, text: clean(part) });
      });
    }
    return items;
  }

  function senseList(text) {
    var value = clean(text);
    if (!value) return [];
    var parts = value.split(/[①②③④⑤⑥⑦⑧⑨⑩]/).filter(Boolean);
    if (parts.length <= 1) {
      parts = value.split(/[；;]/).filter(Boolean);
    }
    return parts.map(function (part) { return clean(part); }).slice(0, 6);
  }

  /* ---------- 查词渲染 ---------- */
  function cleanGloss(text) {
    return String(text || '').replace(/\b[PSR][A-Za-z]?\d+\s*/g, '').replace(/\s+/g, ' ').trim();
  }

  function displayIpa(text) {
    var ipa = String(text || '').trim();
    if (!ipa) return '';
    if (/^[\[/]/.test(ipa)) return ipa;
    return '[' + ipa + ']';
  }

  function findConnectives(text) {
    var source = String(text || '');
    var found = [];
    CONNECTIVE_KEYS.forEach(function (key) {
      var pattern = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      var re = new RegExp('\\b' + pattern + '\\b', 'gi');
      var match;
      while ((match = re.exec(source)) !== null) {
        if (key === 'like' && /\b(?:i|you|we|they|he|she|it|people|students|teachers)\s+like\b/i.test(source.slice(0, match.index + match[0].length))) continue;
        found.push({
          start: match.index,
          end: match.index + match[0].length,
          token: match[0],
          key: key,
          info: CONNECTIVES[key]
        });
        if (match[0].length === 0) re.lastIndex += 1;
      }
    });
    found.sort(function (a, b) {
      return a.start - b.start || (b.end - b.start) - (a.end - a.start);
    });
    var picked = [];
    found.forEach(function (item) {
      var overlap = picked.some(function (other) {
        return item.start < other.end && item.end > other.start;
      });
      if (!overlap) picked.push(item);
    });
    return picked.slice(0, 8);
  }

  function clauseRelation(clause) {
    var connector = lower(clause.connector);
    if (clause.type === '定语从句') return '修饰先行词';
    if (clause.type === '宾语从句') return '名词性';
    if (clause.type === '名词性从句') return '作主语 / 宾语 / 表语';
    if (connector && CONNECTIVES[connector]) return CONNECTIVES[connector].relation;
    if (RELATIVES[connector]) return '定语 / 名词性';
    if (clause.type === '不定式短语') return '目的 / 结果';
    if (clause.type === '并列分句') return '并列 / 顺承';
    return '顺承 / 补充';
  }

  function splitParagraphs(text) {
    var source = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!source) return [];
    var blocks = source.split(/\n\s*\n/).map(clean).filter(Boolean);
    if (blocks.length <= 1) {
      var lines = source.split('\n').map(clean).filter(Boolean);
      if (lines.length >= 3 && lines.every(function (line) { return countWords(line) >= 4; })) blocks = lines;
    }
    return blocks;
  }

  function paragraphFunction(text) {
    var value = lower(text);
    var first = lower(String(text || '').split(/[.!?。！？]/)[0] || '');
    if (/^(however|nevertheless|nonetheless|but|yet|in contrast|by contrast|on the contrary)\b/.test(first)) return '转折 / 对比';
    if (/(for example|for instance|such as|take .+ as an example)/.test(value)) return '举例 / 支撑';
    if (/(therefore|thus|hence|consequently|in conclusion|to sum up|as a result|in short)/.test(value)) return '结论 / 收束';
    if (/(because|since|due to|owing to|thanks to|as a result of)/.test(value)) return '原因 / 分析';
    if (/(should|must|need to|it is necessary|we should|it is important to)/.test(value)) return '主张 / 建议';
    if (/[?？]/.test(first)) return '设问 / 引入';
    return '提出 / 展开';
  }

  function paragraphChain(paragraph) {
    var sentences = splitSentences(paragraph);
    return sentences.map(function (sentence, index) {
      var link = findConnectives(sentence)[0];
      return (index + 1) + ' ' + (link ? link.info.relation : '陈述');
    }).join(' → ');
  }

  function renderParagraphs(paragraphs, sentences) {
    if (!paragraphs.length) return '';
    if (paragraphs.length === 1 && sentences.length < 3) return '';
    var cards = paragraphs.map(function (paragraph, index) {
      var pSentences = splitSentences(paragraph);
      var links = findConnectives(paragraph);
      var relations = [];
      links.forEach(function (link) {
        if (relations.indexOf(link.info.relation) === -1) relations.push(link.info.relation);
      });
      var topic = pSentences[0] || paragraph;
      var closing = pSentences.length > 1 ? pSentences[pSentences.length - 1] : '';
      return '<article class="words-paragraph">' +
        '<div class="words-paragraph-head"><b>段落 ' + String(index + 1).padStart(2, '0') + '</b><span>' + pSentences.length + ' 句 · ' + esc(paragraphFunction(paragraph)) + '</span></div>' +
        '<p class="words-paragraph-topic"><em>主题</em>' + esc(clip(topic, 120)) + '</p>' +
        (closing && closing !== topic ? '<p class="words-paragraph-topic"><em>收束</em>' + esc(clip(closing, 120)) + '</p>' : '') +
        '<p class="words-paragraph-chain">' + esc(paragraphChain(paragraph)) + '</p>' +
        (relations.length ? '<div class="words-paragraph-tags">' + relations.map(function (relation) {
          return '<span>' + esc(relation) + '</span>';
        }).join('') + '</div>' : '') +
      '</article>';
    }).join('');
    return '<section class="words-section words-paragraph-section">' +
      '<div class="words-section-head"><h4>段落结构</h4><span>' + paragraphs.length + ' 段 · 逻辑链</span></div>' +
      '<div class="words-paragraphs">' + cards + '</div>' +
    '</section>';
  }

  function vocabEntries(key) {
    var data = window.MOJU_VOCAB_CARDS;
    if (!data || !data.entries) return [];
    return data.entries[lower(key)] || [];
  }

  function renderVocabCards(key) {
    var items = vocabEntries(key);
    if (!items.length) return '';
    var meta = window.MOJU_VOCAB_CARDS.meta || {};
    var rows = items.map(function (item) {
      var kv = [];
      if (item.p) kv.push(['义项优先级', item.p]);
      if (item.m) kv.push(['释义', item.m]);
      if (item.b) kv.push(['必背', item.b]);
      if (item.k) kv.push(['必懂', item.k]);
      if (item.x) kv.push(['易扣分', item.x]);
      if (item.c) kv.push(['常见搭配', item.c]);
      if (item.e) kv.push(['失效边界', item.e]);
      if (item.d) kv.push(['册别', item.d]);
      if (item.f) kv.push(['底表标记', item.f]);
      return '<article class="vocab-card">' +
        '<div class="vocab-card-head"><span class="vocab-seq">序号 ' + esc(item.s || '—') + '</span>' +
        '<b>' + esc(item.p || item.m || '义项卡') + '</b>' +
        (!item.i ? '' : '<span class="vocab-ipa">' + esc(displayIpa(item.i)) + '</span>') +
        '</div>' +
        '<dl class="vocab-kv">' + kv.map(function (row) {
          return '<dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd>';
        }).join('') + '</dl>' +
        '<p class="vocab-src">' + esc(item.src || '词汇待审包') + '</p>' +
        '</article>';
    }).join('');
    return '<section class="words-section words-vocab-section">' +
      '<div class="words-section-head"><h4>教材义项卡</h4><span>待审 · ' + (meta.words || 1995) + ' 词覆盖</span></div>' +
      '<div class="vocab-list">' + rows + '</div>' +
      '<p class="vocab-caveat">来自《词汇-待审包》' + (meta.batches || 50) + ' 批 / ' + (meta.rows || 2000) + ' 条；音标与释义取核校列，仍保留 L0 缺陷标记。只显示当前查词，不铺全表；不作词典或教材定稿。</p>' +
      '</section>';
  }

function renderWord(hit) {
    var entry = hit.word;
    var detail = hit.detail || null;
    var rich = hit.rich || null;
    var derived = hit.derived || null;
    var ipa = (detail && detail[0]) || (entry && entry[0]) || (rich && rich.ipa) || '';
    var pos = (entry && entry[1]) || (rich && rich.def) || (detail && detail[3]) || '';
    var meaning = (detail && detail[3]) || (rich && rich.def) || (entry && entry[1]) || (derived && derived[1]) || '';
    var root = rootFamily(hit.key, hit);
    var morph = morphology(hit.key, hit);
    var tags = [];
    if (root && !root.suspect) tags.push({ label: '词根', value: (root.form || '') + ' · ' + (root.meaning || '') });
    if (root && root.suspect) tags.push({ label: '底表词根', value: '标注存疑' });
    if (entry && entry[5]) tags.push({ label: '册别', value: entry[5] });
    if (detail && detail[1]) tags.push({ label: '考频', value: detail[1] });
    if (rich) tags.push({ label: '精讲', value: '高频义项' });
    if (hit.restored) tags.push({ label: '词形还原', value: '→ ' + hit.key });
    if (derived) tags.push({ label: '派生', value: '来自 ' + derived[0] });

    var morphHtml = '';
    if (morph.tokens.length) {
      morphHtml = '<div class="words-morph">' + morph.tokens.map(function (token, index) {
        var role = token.role === 'prefix' ? '前缀' : (token.role === 'root' ? '词根' : (token.role === 'suffix' ? '后缀' : '词干'));
        var note = token.meaning || (token.role === 'stem' ? '基础词' : '');
        return (index ? '<span class="words-morph-op">+</span>' : '') +
          '<div class="words-morph-part ' + (token.role === 'root' ? 'is-root' : '') + '">' +
          '<b>' + esc(token.form) + '</b><small>' + esc(role) + (note ? ' · ' + esc(note) : '') + '</small></div>';
      }).join('') + '</div>';
      if (morph.source) {
        morphHtml += '<div class="words-source-line"><b>词源</b> ' + esc(morph.source.replace(/\b[PRS][A-Za-z]?\d+\s*/g, '').replace(/＋\s+/g, '＋').replace(/\s{2,}/g, ' ').trim()) + '</div>';
      } else if (morph.inferred) {
        morphHtml += '<div class="words-source-line"><b>构词推演</b> 由部件拼接判断，需用词典核实；词根义只作记忆线索。</div>';
      }
    } else {
      morphHtml = '<div class="words-source-line"><b>构词</b> 未命中可拆部件；按整体词记忆，或查看同族词与例句。</div>';
    }

    var meaningHtml = '';
    if (rich && rich.senses) {
      meaningHtml += '<div class="words-meaning">' + senseList(rich.senses).map(function (sense, index) {
        return '<div class="words-sense"><span>' + String(index + 1).padStart(2, '0') + '</span><p>' + esc(sense) + '</p></div>';
      }).join('') + '</div>';
    } else {
      meaningHtml += '<div class="words-sense"><span>义</span><p>' + esc(meaning || '词表未给释义') + '</p></div>';
    }

    var kv = [];
    if (detail && detail[4] && detail[4] !== meaning) kv.push(['用法', cleanGloss(detail[4])]);
    if (rich && rich.know) kv.push(['辨析', cleanGloss(rich.know)]);
    if (rich && rich.boundary) kv.push(['边界', cleanGloss(rich.boundary)]);
    if (rich && rich.must) kv.push(['必背', cleanGloss(rich.must)]);
    if (detail && detail[5]) kv.push(['派生', cleanGloss(detail[5])]);
    var kvHtml = kv.length ? '<dl class="words-kv">' + kv.map(function (row) {
      return '<dt>' + esc(row[0]) + '</dt><dd>' + esc(row[1]) + '</dd>';
    }).join('') + '</dl>' : '';

    var collocations = splitCollocations((detail && detail[6]) || (rich && rich.collocations) || '');
    var collHtml = collocations.length ? '<div class="words-collocations">' + collocations.map(function (item) {
      return '<span class="words-collocation ' + (item.core ? 'is-core' : '') + '">' +
        esc((item.mark ? item.mark + ' ' : '') + item.text) + '</span>';
    }).join('') + '</div>' : '';

    var example = (detail && detail[7]) || '';
    var exampleHtml = example ? '<div class="words-example"><b>例</b><span>' + esc(example) + '</span>' +
      '<button class="words-speak words-example-speak" type="button" data-words-speak="' + esc(example) + '">读例句</button></div>' : '';

    var family = [];
    if (root && root.family && root.family.length) {
      family = root.family.filter(function (word) { return word !== hit.key; }).slice(0, 10);
    }
    if (!family.length && root && root.root && Array.isArray(root.root.examples)) {
      family = root.root.examples.filter(function (word) { return word && lower(word) !== hit.key; }).slice(0, 10);
    }
    if (derived) family = [derived[0]].concat(family).filter(function (word, index, arr) { return arr.indexOf(word) === index; });
    var familyHtml = family.length ? '<div class="words-family">' + family.map(function (word) {
      return '<button type="button" data-words-family="' + esc(word) + '">' + esc(word) + '</button>';
    }).join('') + '</div>' : '<p class="words-note">词表里没有直接同族词；可看详解中的派生词。</p>';

    var caveat = '';
    if (root && root.suspect) caveat = '<div class="words-caveat">底表把该词挂在词根族「' + esc((root.form || '') + ' ' + (root.meaning || '')) + '」，但高频词审校已标“词根族错配”。本页不以该族作为构词结论；请以上方词源 / 部件拆解为准。</div>';
    else if (entry && /占位符|待审/.test(entry[6] || '')) caveat = '<div class="words-caveat">该词的底表词根族带有“占位符 / 待审”标记；词根族只作线索，具体构词以详解与词典为准。</div>';
    var vocabHtml = renderVocabCards(hit.key);

    return '<div class="words-hero">' +
        '<div class="words-hero-main"><h3>' + esc(hit.query) + '</h3>' +
        (ipa ? '<div class="words-ipa">' + esc(displayIpa(ipa)) + '</div>' : '') +
        '<div class="words-pos">' + esc(clip(pos, 80)) + '</div>' +
        '<div class="words-tags">' + tags.map(function (tag) {
          return '<span class="words-tag">' + esc(tag.label) + ' <b>' + esc(tag.value) + '</b></span>';
        }).join('') + '</div></div>' +
        '<div class="words-hero-actions"><button class="words-speak" type="button" data-words-speak="' + esc(hit.key) + '">朗读</button></div>' +
      '</div>' +
      '<section class="words-section"><div class="words-section-head"><h4>构词拆解</h4><span>' + (morph.tokens.length ? '前缀 / 词根 / 后缀' : '整体词') + '</span></div>' + morphHtml + '</section>' +
      '<section class="words-section"><div class="words-section-head"><h4>词义与语境</h4><span>' + (rich ? '高频义项' : '词表义项') + '</span></div>' + meaningHtml + kvHtml + collHtml + exampleHtml + '</section>' +
      vocabHtml +
      '<section class="words-section"><div class="words-section-head"><h4>同族词</h4><span>同根记忆</span></div>' + familyHtml + '</section>' +
      '<section class="words-section"><div class="words-section-head"><h4>学习提示</h4><span>本地资料</span></div>' +
        '<p class="words-note">' + esc((root && root.root && root.root.explain) || (rich && rich.know) || '先看搭配与例句，再把词义放回语境；不要只背一条中文释义。') + '</p>' + caveat +
      '</section>';
  }

  function renderUnknown(key) {
    var morph = morphology(key, null);
    var tokensHtml = '';
    if (morph.tokens.length) {
      tokensHtml = '<div class="words-morph">' + morph.tokens.map(function (token, index) {
        var role = token.role === 'prefix' ? '前缀' : (token.role === 'root' ? '词根' : (token.role === 'suffix' ? '后缀' : '词干'));
        return (index ? '<span class="words-morph-op">+</span>' : '') +
          '<div class="words-morph-part ' + (token.role === 'root' ? 'is-root' : '') + '">' +
          '<b>' + esc(token.form) + '</b><small>' + esc(role) + (token.meaning ? ' · ' + esc(token.meaning) : '') + '</small></div>';
      }).join('') + '</div><div class="words-source-line"><b>构词推演</b> 只按部件义拼接，不能代替词典释义；请核对词源与语境。</div>';
    } else {
      tokensHtml = '<div class="words-source-line"><b>构词</b> 没有命中常见前缀 / 词根 / 后缀；按整体词记忆，或用左侧近似词继续查。</div>';
    }
    var similar = similarWords(key);
    var similarHtml = similar.length ? '<div class="words-similar">' + similar.map(function (word) {
      return '<button type="button" data-words-family="' + esc(word) + '">' + esc(word) + '</button>';
    }).join('') + '</div>' : '';
    return '<div class="words-unknown"><b>词表未收：' + esc(key) + '</b>' +
      '<p>本地词表收录 ' + (DATA.stats.words || Object.keys(WORDS).length) + ' 个词，详解 ' + (DATA.stats.details || Object.keys(DETAILS).length) + ' 个核心词。未收词仍可拆部件，但释义、读音与语境需查词典。</p>' +
      tokensHtml + (similarHtml ? '<p class="words-note" style="margin-top:10px">词表近似词</p>' + similarHtml : '') + '</div>';
  }

  /* ---------- 校核（规则层，不调用云端） ---------- */
  var REVIEW_DETERMINERS = {
    a: 1, an: 1, the: 1, this: 1, that: 1, these: 1, those: 1, my: 1, your: 1, his: 1, her: 1, its: 1,
    our: 1, their: 1, some: 1, any: 1, no: 1, every: 1, each: 1, either: 1, neither: 1, another: 1,
    other: 1, many: 1, much: 1, few: 1, little: 1, several: 1, all: 1, both: 1, one: 1, two: 1, three: 1
  };
  var REVIEW_PLURAL_PRONOUNS = { we: 1, they: 1, you: 1, these: 1, those: 1, many: 1, few: 1, several: 1, both: 1 };
  var REVIEW_SINGULAR_PRONOUNS = { he: 1, she: 1, it: 1, this: 1, that: 1, either: 1, neither: 1, each: 1, everyone: 1, somebody: 1, nobody: 1 };
  var REVIEW_PLURAL_NOUNS = {
    people: 1, children: 1, men: 1, women: 1, feet: 1, teeth: 1, mice: 1, geese: 1,
    data: 1, media: 1, criteria: 1, phenomena: 1, police: 1, cattle: 1
  };
  var REVIEW_SINGULAR_S = {
    news: 1, mathematics: 1, physics: 1, politics: 1, economics: 1, ethics: 1,
    measles: 1, means: 1, series: 1, species: 1, headquarters: 1
  };
  var SPELL_FIXES = {
    teh: 'the', recieve: 'receive', recieved: 'received', seperate: 'separate',
    definately: 'definitely', occured: 'occurred', occuring: 'occurring',
    begining: 'beginning', becuase: 'because', thier: 'their', goverment: 'government',
    enviroment: 'environment', alot: 'a lot', untill: 'until', wich: 'which',
    whcih: 'which', writen: 'written', langauge: 'language', grammer: 'grammar'
  };
  var PAST_SIMPLE = { read: 'read', put: 'put', cut: 'cut', let: 'let', set: 'set', hit: 'hit', cost: 'cost', hurt: 'hurt', shut: 'shut', spread: 'spread' };
  Object.keys(IRREGULAR).forEach(function (past) {
    var base = IRREGULAR[past];
    if (!PAST_SIMPLE[base]) PAST_SIMPLE[base] = past;
  });

  function matchCase(source, target) {
    var text = String(source || '');
    var replacement = String(target || '');
    if (!text || !replacement) return replacement;
    if (text.charAt(0) === text.charAt(0).toUpperCase()) return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    return replacement;
  }

  function reviewFix(state, re, replacer, meta) {
    var match = re.exec(state.text);
    if (!match) return false;
    var before = match[0];
    var after = replacer(match, state.text);
    if (after == null || after === before) return false;
    state.text = state.text.slice(0, match.index) + after + state.text.slice(match.index + before.length);
    state.issues.push({
      kind: meta.kind || '语法',
      title: meta.title || '修正',
      detail: meta.detail || '',
      before: before,
      after: after
    });
    return true;
  }

  function isPluralNoun(word) {
    var value = lower(word);
    if (!value) return false;
    if (REVIEW_PLURAL_NOUNS[value]) return true;
    if (REVIEW_SINGULAR_S[value]) return false;
    if (/(?:ss|us|is|ous|ics|news|series|species|means)$/.test(value)) return false;
    return /s$/.test(value) && value.length > 2;
  }

  function findAntecedent(prefix) {
    var tokens = tokenize(prefix).filter(function (token) { return /^[A-Za-z]/.test(token); });
    for (var i = tokens.length - 1; i >= 0; i -= 1) {
      var word = lower(tokens[i]);
      if (REVIEW_DETERMINERS[word] || PREPOSITIONS[word] || AUX[word] || ADVERBS[word] || COORDINATORS[word]) continue;
      if (/^(very|more|most|such|so|too|quite|rather|just|only|also|then|there)$/.test(word)) continue;
      return word;
    }
    return '';
  }

  function pluralSubjectAt(text, index) {
    var prefix = text.slice(0, index);
    var tokens = tokenize(prefix).filter(function (token) { return /^[A-Za-z]/.test(token); });
    var last = lower(tokens[tokens.length - 1] || '');
    if (RELATIVES[last]) {
      var markerAt = prefix.toLowerCase().lastIndexOf(last);
      var antecedent = findAntecedent(prefix.slice(0, markerAt));
      return antecedent ? isPluralNoun(antecedent) : false;
    }
    if (REVIEW_PLURAL_PRONOUNS[last]) return true;
    if (REVIEW_SINGULAR_PRONOUNS[last]) return false;
    var noun = findAntecedent(prefix);
    return noun ? isPluralNoun(noun) : false;
  }

  function relativeAuxFor(aux, plural) {
    var value = lower(aux);
    if (plural) {
      if (value === 'has') return 'have';
      if (value === 'is') return 'are';
      if (value === 'was') return 'were';
      if (value === 'does') return 'do';
    } else {
      if (value === 'have') return 'has';
      if (value === 'are') return 'is';
      if (value === 'were') return 'was';
      if (value === 'do') return 'does';
    }
    return '';
  }

  function articleFor(word) {
    var value = lower(word);
    if (/^(hour|honest|honor|heir)/.test(value)) return 'an';
    if (/^(university|european|one|uniform|union|unique|user|usual|useful)/.test(value)) return 'a';
    return /^[aeiou]/.test(value) ? 'an' : 'a';
  }

  function pastSimpleFor(word, plural) {
    var value = lower(word);
    if (value === 'be') return plural ? 'were' : 'was';
    if (/ed$/.test(value) || /en$/.test(value) || IRREGULAR[value]) return value;
    if (PAST_SIMPLE[value]) return PAST_SIMPLE[value];
    if (/[^aeiou]y$/.test(value)) return value.slice(0, -1) + 'ied';
    if (/e$/.test(value)) return value + 'd';
    if (/^(stop|plan|drop|prefer|admit|occur|refer|begin|forget|control|permit|commit|regret)$/.test(value)) return value + value.slice(-1) + 'ed';
    return value + 'ed';
  }

  function reviewPunctuation(state) {
    var found = state.text.match(/[，。；：]/);
    if (!found) return;
    var before = found[0];
    var map = { '，': ', ', '。': '. ', '；': '; ', '：': ': ' };
    state.text = clean(state.text.replace(/，/g, ', ').replace(/。/g, '. ').replace(/；/g, '; ').replace(/：/g, ': '));
    state.issues.push({
      kind: '标点',
      title: '中文标点',
      detail: '英文句子应使用英文标点；中文标点会影响断句、朗读和结构分析。',
      before: before,
      after: (map[before] || '').trim()
    });
  }

  function reviewCapitalization(state) {
    var first = /^([a-z])/.exec(state.text);
    if (first) {
      state.text = state.text.charAt(0).toUpperCase() + state.text.slice(1);
      state.issues.push({ kind: '标点', title: '句首大写', detail: '句首字母应大写。', before: first[1], after: first[1].toUpperCase() });
    }
    var pronoun = /\bi\b/.exec(state.text);
    if (pronoun) {
      state.text = state.text.slice(0, pronoun.index) + 'I' + state.text.slice(pronoun.index + 1);
      state.issues.push({ kind: '拼写', title: '代词大写', detail: '第一人称代词 I 在任何位置都要大写。', before: 'i', after: 'I' });
    }
  }

  function reviewSpelling(state) {
    Object.keys(SPELL_FIXES).forEach(function (wrong) {
      var re = new RegExp('\\b' + wrong + '\\b', 'i');
      var match = re.exec(state.text);
      if (!match) return;
      var right = SPELL_FIXES[wrong];
      var replacement = matchCase(match[0], right);
      state.text = state.text.slice(0, match.index) + replacement + state.text.slice(match.index + match[0].length);
      state.issues.push({
        kind: '拼写', title: '拼写错误',
        detail: '“' + match[0] + '”应为“' + right + '”。',
        before: match[0], after: replacement
      });
    });
  }

  function reviewArticles(state) {
    var re = /\b(a|an)\s+([A-Za-z][A-Za-z'-]*)/i;
    var match = re.exec(state.text);
    if (!match) return;
    var need = articleFor(match[2]);
    if (lower(match[1]) === need) return;
    var replacement = matchCase(match[1], need) + ' ' + match[2];
    state.text = state.text.slice(0, match.index) + replacement + state.text.slice(match.index + match[0].length);
    state.issues.push({
      kind: '冠词', title: 'a / an 误用',
      detail: '“' + match[2] + '”的读音决定用 ' + need + '，不用 ' + lower(match[1]) + '。',
      before: match[0], after: replacement
    });
  }

  function reviewRelativeAgreement(state) {
    var re = /\b(that|which|who)\s+(has|have|is|are|was|were|does|do)\b/gi;
    var match = re.exec(state.text);
    if (!match) return;
    var antecedent = findAntecedent(state.text.slice(0, match.index));
    if (!antecedent) return;
    var plural = isPluralNoun(antecedent);
    var expected = relativeAuxFor(match[2], plural);
    if (!expected) return;
    var replacement = match[1] + ' ' + matchCase(match[2], expected);
    state.text = state.text.slice(0, match.index) + replacement + state.text.slice(match.index + match[0].length);
    state.issues.push({
      kind: '语法', title: '主谓一致',
      detail: '先行词“' + antecedent + '”是' + (plural ? '复数' : '单数') + '，关系代词 ' + match[1] + ' 作主语，谓语应用 ' + expected + '，不用 ' + lower(match[2]) + '。',
      before: match[0], after: replacement
    });
  }

  function reviewPresentPerfect(state) {
    var re = /\b(have|has)\s+(been\s+)?([A-Za-z]+(?:ed|en)?)\b([^.!?;]{0,32}?)\b(ago|yesterday|last\s+(?:night|week|month|year)|in\s+\d{4})\b/i;
    var match = re.exec(state.text);
    if (!match) return;
    var middle = match[4] || '';
    if (/[,;]|\b(that|which|who|because|although|if|when|while|since|after|before)\b/i.test(middle)) return;
    var plural = pluralSubjectAt(state.text, match.index);
    var replacement = match[2]
      ? (plural ? 'were ' : 'was ') + match[3] + middle + match[5]
      : pastSimpleFor(match[3], plural) + middle + match[5];
    state.text = state.text.slice(0, match.index) + replacement + state.text.slice(match.index + match[0].length);
    state.issues.push({
      kind: '时态', title: '现在完成时与过去时间冲突',
      detail: '“' + match[5] + '”是明确的过去时间，不能与现在完成时 ' + match[1] + (match[2] ? ' been' : '') + ' 连用；应改用一般过去时。',
      before: match[0], after: replacement
    });
  }

  function reviewThereBe(state) {
    reviewFix(state, /\bthere\s+(is|was)\s+(many|several|a few|two|three|four|five)\b/i, function (m) {
      return 'there ' + (lower(m[1]) === 'is' ? 'are' : 'were') + ' ' + m[2];
    }, { kind: '语法', title: 'There be 主谓一致', detail: 'there be 后的真正主语是复数，be 动词要用 are / were。' });
  }

  function reviewOneOf(state) {
    reviewFix(state, /\bone of (the|these|those|my|his|her|our|their)\s+([A-Za-z]+s)\s+(are|were|have)\b/i, function (m) {
      var aux = lower(m[3]) === 'are' ? 'is' : (lower(m[3]) === 'were' ? 'was' : 'has');
      return 'one of ' + m[1] + ' ' + m[2] + ' ' + aux;
    }, { kind: '语法', title: 'one of 主谓一致', detail: 'one of + 复数名词作主语时，中心词是 one，谓语用单数。' });
  }

  function reviewEachEvery(state) {
    reviewFix(state, /\b(each|every)\s+(?:of\s+the\s+)?([A-Za-z]+s)\s+(are|were|have)\b/i, function (m) {
      var aux = lower(m[3]) === 'are' ? 'is' : (lower(m[3]) === 'were' ? 'was' : 'has');
      return m[1] + (/^each of|^every of/i.test(m[0]) ? ' of the ' : ' ') + m[2] + ' ' + aux;
    }, { kind: '语法', title: 'each / every 主谓一致', detail: 'each / every 作主语时谓语用单数。' });
  }

  function reviewCollectiveNouns(state) {
    reviewFix(state, /\b(people|children|men|women)\s+(has|is|was)\b/i, function (m) {
      return m[1] + ' ' + (lower(m[2]) === 'has' ? 'have' : (lower(m[2]) === 'is' ? 'are' : 'were'));
    }, { kind: '语法', title: '集合名词主谓一致', detail: 'people / children / men / women 是复数概念，谓语用复数形式。' });
    reviewFix(state, /\bnews\s+(are|were)\b/i, function (m) {
      return 'news ' + (lower(m[1]) === 'are' ? 'is' : 'was');
    }, { kind: '语法', title: 'news 主谓一致', detail: 'news 形式上是复数，实际作不可数名词，谓语用单数。' });
  }

  function reviewPronounAgreement(state) {
    reviewFix(state, /\b(I|you|we|they)\s+(has|is|was)\b/i, function (m) {
      return m[1] + ' ' + (lower(m[2]) === 'has' ? 'have' : (lower(m[2]) === 'is' ? 'are' : 'were'));
    }, { kind: '语法', title: '代词与谓语一致', detail: 'I / you / we / they 后的 be 或 have 用复数形式。' });
    reviewFix(state, /\b(he|she|it)\s+(have|are|were)\b/i, function (m) {
      return m[1] + ' ' + (lower(m[2]) === 'have' ? 'has' : (lower(m[2]) === 'are' ? 'is' : 'was'));
    }, { kind: '语法', title: '代词与谓语一致', detail: 'he / she / it 后的 be 或 have 用单数形式。' });
    reviewFix(state, /\bI\s+are\b/i, function () { return 'I am'; }, { kind: '语法', title: 'I 与 be 动词', detail: '第一人称单数 I 搭配 am。' });
    reviewFix(state, /\b(you|we|they)\s+am\b/i, function (m) { return m[1] + ' are'; }, { kind: '语法', title: '代词与 be 动词', detail: 'you / we / they 搭配 are。' });
  }

  var THIRD_PERSON_SAFE = {
    go: 1, do: 1, have: 1, be: 1, study: 1, watch: 1, finish: 1, like: 1, want: 1, need: 1,
    think: 1, know: 1, say: 1, make: 1, take: 1, get: 1, write: 1, live: 1, work: 1, play: 1,
    help: 1, start: 1, stop: 1, begin: 1, try: 1, learn: 1, teach: 1, speak: 1, listen: 1,
    look: 1, feel: 1, keep: 1, run: 1, walk: 1, seem: 1, become: 1, change: 1, choose: 1,
    explain: 1, describe: 1, remember: 1, understand: 1, believe: 1, hope: 1, plan: 1
  };

  function thirdPersonForm(base) {
    var word = lower(base);
    if (word === 'be') return 'is';
    if (word === 'have') return 'has';
    if (word === 'do') return 'does';
    if (word === 'go') return 'goes';
    if (/(s|sh|ch|x|z|o)$/.test(word)) return word + 'es';
    if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + 'ies';
    return word + 's';
  }

  function reviewPresentWithPastTime(state) {
    var re = /\b(I|you|we|they|he|she|it)\s+([A-Za-z]+)\b([^.!?]{0,40}?)\b(yesterday|last\s+(?:night|week|month|year)|ago)\b/i;
    var match = re.exec(state.text);
    if (!match) return;
    var verb = lower(match[2]);
    if (AUX[verb] || IRREGULAR[verb] || !BASE_VERBS[verb]) return;
    if (/[,;]|\b(that|which|who|because|although|if|when|while|since|after|before)\b/i.test(match[3] || '')) return;
    var replacement = pastSimpleFor(verb, pluralSubjectAt(state.text, match.index)) + match[3] + match[4];
    state.text = state.text.slice(0, match.index) + match[1] + ' ' + replacement + state.text.slice(match.index + match[0].length);
    state.issues.push({
      kind: '时态', title: '一般现在时与过去时间冲突',
      detail: '“' + match[4] + '”是过去时间，谓语 ' + verb + ' 应改为一般过去时。',
      before: match[1] + ' ' + match[2] + match[3] + match[4],
      after: match[1] + ' ' + replacement
    });
  }

  function reviewSubjectVerb(state) {
    reviewFix(state, /\b(he|she|it)\s+([A-Za-z]+)\b/i, function (m) {
      var verb = lower(m[2]);
      if (!THIRD_PERSON_SAFE[verb] || AUX[verb]) return m[0];
      return m[1] + ' ' + thirdPersonForm(verb);
    }, { kind: '语法', title: '第三人称单数', detail: 'he / she / it 作主语时，一般现在时谓语要加 -s / -es。' });
    reviewFix(state, /\b(the|this|that|my|his|her|our|their)\s+([A-Za-z]+)\s+(are|were|have)\b/i, function (m) {
      var noun = lower(m[2]);
      if (isPluralNoun(noun)) return m[0];
      var aux = lower(m[3]);
      return m[1] + ' ' + m[2] + ' ' + (aux === 'are' ? 'is' : (aux === 'were' ? 'was' : 'has'));
    }, { kind: '语法', title: '名词与谓语一致', detail: '单数名词作主语时，谓语用 is / was / has；复数才用 are / were / have。' });
  }

  function reviewDoubleComparative(state) {
    reviewFix(state, /\b(more|most)\s+(better|easier|faster|harder|bigger|smaller|worse)\b/i, function (m) {
      return m[2];
    }, { kind: '用词', title: '比较级重复', detail: 'better / easier 等已经是比较级，前面不再加 more / most。' });
  }

  function reviewCollocations(state) {
    var items = [
      { re: /\bdiscuss about\b/i, after: 'discuss', title: 'discuss 搭配', detail: 'discuss 是及物动词，直接接宾语，不用 about。' },
      { re: /\bexplain me\b/i, after: 'explain to me', title: 'explain 搭配', detail: 'explain 后接 to + 人，再接内容。' },
      { re: /\bmarried with\b/i, after: 'married to', title: 'married 搭配', detail: '表示“与某人结婚”用 be / get married to。' },
      { re: /\bdepend of\b/i, after: 'depend on', title: 'depend 搭配', detail: 'depend 与 on / upon 搭配。' },
      { re: /\binterested about\b/i, after: 'interested in', title: 'interested 搭配', detail: '表示“对……感兴趣”用 interested in。' },
      { re: /\bdespite of\b/i, after: 'despite', title: 'despite 搭配', detail: 'despite 后直接接名词，不加 of。' },
      { re: /\bthe reason is because\b/i, after: 'the reason is that', title: 'reason 句式', detail: 'the reason is that … 是规范表达；because 已含原因，不再重复。' },
      { re: /\bam agree\b/i, after: 'agree', title: 'agree 搭配', detail: 'agree 本身是动词，不用 be 动词。' },
      { re: /\bI\s+very\s+like\s+([^.!?]+)\b/i, after: '', title: 'very like 语序', detail: 'very 不能直接放在动词前修饰 like；应把 very much 放到宾语后。' }
    ];
    items.forEach(function (item) {
      reviewFix(state, item.re, function (m) {
        if (item.title === 'very like 语序') return 'I like ' + clean(m[1]) + ' very much';
        return item.after;
      }, { kind: '用词', title: item.title, detail: item.detail });
    });
    reviewFix(state, /\blook forward to\s+([A-Za-z]+)\b/i, function (m) {
      var verb = lower(m[1]);
      if (/ing$/.test(verb) || verb === 'to') return m[0];
      return 'look forward to ' + (verb === 'be' ? 'being' : (verb === 'have' ? 'having' : (verb === 'do' ? 'doing' : verb + 'ing')));
    }, { kind: '语法', title: 'look forward to 后接动名词', detail: 'to 是介词，后接名词或动名词，不接动词原形。' });
  }

  function reviewConnectors(state) {
    reviewFix(state, /(^|[,;]\s*)(although|though)\b([\s\S]{0,80}?)\bbut\b/i, function (m) {
      return m[1] + m[2] + m[3].replace(/\s*,\s*$/, ', ');
    }, { kind: '逻辑', title: '让步连接重复', detail: 'although / though 与 but 不能在同一句成对使用；保留让步连词，去掉 but。' });
    reviewFix(state, /(^|[,;]\s*)(because)\b([\s\S]{0,80}?)\bso\b(?!\s+that)\b/i, function (m) {
      return m[1] + m[2] + m[3].replace(/\s+,/g, ',').replace(/\s*,\s*$/, ', ');
    }, { kind: '逻辑', title: '因果连接重复', detail: 'because 与 so 不能在同一句成对使用；保留 because，去掉 so。' });
  }

  function reviewRepeatedWords(state) {
    reviewFix(state, /\b([A-Za-z]+)\s+\1\b/i, function (m) {
      return m[1];
    }, { kind: '重复', title: '重复词', detail: '同一个词连续出现两次，删掉一个。' });
  }

  function reviewEndPunctuation(state) {
    var value = state.text.trim();
    if (!value || /[.!?]$/.test(value)) return;
    state.text = value + '.';
    state.issues.push({ kind: '标点', title: '句末标点', detail: '完整句子末尾应有句号、问号或感叹号。', before: value.slice(-1), after: value.slice(-1) + '.' });
  }

  function reviewSentence(sentence) {
    var state = { text: clean(sentence), issues: [] };
    reviewPunctuation(state);
    reviewCapitalization(state);
    reviewSpelling(state);
    reviewArticles(state);
    reviewRelativeAgreement(state);
    reviewPresentPerfect(state);
    reviewThereBe(state);
    reviewOneOf(state);
    reviewEachEvery(state);
    reviewCollectiveNouns(state);
    reviewPronounAgreement(state);
    reviewPresentWithPastTime(state);
    reviewSubjectVerb(state);
    reviewDoubleComparative(state);
    reviewCollocations(state);
    reviewConnectors(state);
    reviewRepeatedWords(state);
    reviewEndPunctuation(state);
    state.text = clean(state.text).replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1');
    if (/^[a-z]/.test(state.text)) state.text = state.text.charAt(0).toUpperCase() + state.text.slice(1);
    return { original: clean(sentence), corrected: state.text, issues: state.issues };
  }

  var lastCorrectionText = '';

  /* ---------- 句子解析 ---------- */
  function protectAbbr(text) {
    return text
      .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr)\./g, '$1§')
      .replace(/\b(e\.g|i\.e)\./g, function (m) { return m.replace(/\./g, '§'); });
  }
  function restoreAbbr(text) {
    return text.replace(/§/g, '.');
  }
  function splitSentences(text) {
    var raw = String(text || '').replace(/\r/g, '').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    raw = protectAbbr(raw);
    var lines = raw.split(/\n+/).map(function (line) {
      return line.replace(/^\s*(?:\(?\d{1,2}\)?[.)、]|[-•·])\s*/, '').trim();
    }).filter(Boolean);
    var sentences = [];
    lines.forEach(function (line) {
      var parts = line.match(/[^.!?。！？]+[.!?。！？]+(?=\s|$)|[^.!?。！？]+$/g) || [];
      parts.forEach(function (part) {
        var s = restoreAbbr(part).trim().replace(/^["']+|["']+$/g, '');
        if (s && countWords(s)) sentences.push(s);
      });
    });
    return sentences;
  }

  function tokenize(text) {
    var matches = String(text || '').match(/[A-Za-z]+(?:['’-][A-Za-z]+)?|[0-9]+(?:[.,][0-9]+)?|[,.;:!?—–-]/g);
    return matches || [];
  }

  function verbBase(word) {
    var value = lower(word);
    if (!value) return '';
    if (value.length > 3 && /ies$/.test(value)) return value.slice(0, -3) + 'y';
    if (value.length > 3 && /es$/.test(value)) return value.slice(0, -2);
    if (value.length > 2 && /s$/.test(value) && !/ss$/.test(value)) return value.slice(0, -1);
    if (value.length > 3 && /ed$/.test(value)) {
      var stem = value.slice(0, -2);
      if (BASE_VERBS[stem] || IRREGULAR[stem]) return stem;
      if (BASE_VERBS[stem + 'e']) return stem + 'e';
      if (/[^aeiou]y$/.test(stem) === false && BASE_VERBS[stem.slice(0, -1)]) return stem.slice(0, -1);
    }
    return '';
  }

  function isVerbToken(token) {
    var word = lower(token);
    if (!word || /[,.;:!?—–-]/.test(word)) return false;
    if (AUX[word] || IRREGULAR[word] || BASE_VERBS[word]) return true;
    if (word.length > 3 && /ied$/.test(word)) return !!(BASE_VERBS[word.slice(0, -3) + 'y'] || IRREGULAR[word]);
    if (word.length > 3 && /ed$/.test(word)) {
      var stem = word.slice(0, -2);
      if (BASE_VERBS[stem] || IRREGULAR[stem] || BASE_VERBS[stem + 'e'] || BASE_VERBS[stem.slice(0, -1)] || IRREGULAR[word]) return true;
      if (/([b-df-hj-np-tv-z])\1ed$/.test(word) && BASE_VERBS[stem.slice(0, -1)]) return true;
      return false;
    }
    var base = verbBase(word);
    if (base && (BASE_VERBS[base] || IRREGULAR[base] || AUX[base])) return true;
    return false;
  }

  function verbIndices(tokens) {
    var out = [];
    var i = 0;
    while (i < tokens.length) {
      var word = lower(tokens[i]);
      if (AUX[word]) {
        out.push(i);
        var j = i + 1;
        while (j < tokens.length && (AUX[lower(tokens[j])] || ADVERBS[lower(tokens[j])])) j += 1;
        if (j < tokens.length && isVerbToken(tokens[j])) j += 1;
        i = Math.max(i + 1, j);
        continue;
      }
      if (isVerbToken(tokens[i]) && lower(tokens[i - 1] || '') !== 'to') out.push(i);
      i += 1;
    }
    return out;
  }

  var PHRASAL_VERBS = {
    'look forward to': 1, 'take care of': 1, 'pay attention to': 1, 'be used to': 1, 'get used to': 1,
    'give up': 1, 'put off': 1, 'find out': 1, 'look after': 1, 'look for': 1, 'wait for': 1,
    'depend on': 1, 'listen to': 1, 'belong to': 1, 'consist of': 1, 'deal with': 1, 'focus on': 1,
    'rely on': 1, 'succeed in': 1, 'apologize for': 1, 'come up with': 1, 'run out of': 1,
    'keep in touch with': 1, 'make sure': 1, 'take part in': 1, 'play a role in': 1
  };

  function phrasalLength(tokens, index) {
    for (var n = Math.min(4, tokens.length - index); n >= 2; n -= 1) {
      var phrase = lower(tokens.slice(index, index + n).join(' '));
      if (PHRASAL_VERBS[phrase]) return n;
    }
    return 0;
  }

  function verbSpan(tokens, index) {
    if (index == null || index < 0) return [];
    var phrasal = phrasalLength(tokens, index);
    if (phrasal) return tokens.slice(index, index + phrasal);
    var span = [tokens[index]];
    var j = index + 1;
    while (j < tokens.length && (AUX[lower(tokens[j])] || ADVERBS[lower(tokens[j])] || isVerbToken(tokens[j])) && !/[,.;:!?—–-]/.test(tokens[j])) {
      span.push(tokens[j]);
      j += 1;
      if (span.length >= 4) break;
    }
    return span;
  }

  function trimSubject(tokens) {
    var arr = tokens.slice();
    while (arr.length && /[,.;:!?—–-]/.test(arr[0])) arr.shift();
    while (arr.length && COORDINATORS[lower(arr[0])]) arr.shift();
    while (arr.length && SUBORDINATORS[lower(arr[0])] && !RELATIVES[lower(arr[0])]) arr.shift();
    while (arr.length && (lower(arr[0]) === 'however' || lower(arr[0]) === 'therefore' || lower(arr[0]) === 'then' || lower(arr[0]) === 'finally')) arr.shift();
    while (arr.length && /^(now|today|yesterday|tomorrow|later|soon|first|recently|currently)$/i.test(lower(arr[0]))) arr.shift();
    while (arr.length && ADVERBS[lower(arr[arr.length - 1])]) arr.pop();
    if (arr.length > 10) arr = arr.slice(-10);
    return arr;
  }

  function isLeadingAdverb(token) {
    return /^(recently|now|today|yesterday|tomorrow|later|soon|first|finally|currently|usually|often|sometimes|always|however|therefore|then|still|also|perhaps|maybe)$/i.test(lower(token));
  }

  function splitAfterPhrase(tokens) {
    var arr = tokens.slice();
    var adverbial = [];
    var timeWords = '(?:years?|months?|weeks?|days?|hours?|minutes?|decades?|centuries?)';
    var countWords = '(?:(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|few|several|a|an|the)(?:\\s+(?:hundred|thousand|million))?)';
    var timeSuffix = new RegExp('^(' + countWords + '\\s+' + timeWords + '\\s+(?:ago|later|before|after))$', 'i');
    var fixedTime = /^(?:yesterday|today|tomorrow|now|then|last\s+(?:night|week|month|year)|next\s+(?:week|month|year)|this\s+(?:morning|afternoon|evening|week|month|year))$/i;
    var prepSuffix = /^((?:in|on|at|during|since|until|by|after|before|over|to)\s+(?:the\s+|a\s+|an\s+|my\s+|his\s+|her\s+|our\s+|their\s+)?[A-Za-z0-9]+(?:\s+[A-Za-z0-9]+){0,3})$/i;
    var singleAdv = /^(?:out|home|there|here|abroad|upstairs|downstairs|outside|inside|away|back|forward|up|down|off|again|together|alone|very\s+much)$/i;
    var durationSuffix = /^(?:for\s+(?:(?:a|an|the|many|few|several|\d+|one|two|three|four|five)\s+)?(?:\w+\s+){0,2}(?:years?|months?|weeks?|days?|hours?|minutes?|decades?|centuries?))$/i;
    for (var n = Math.min(6, arr.length); n >= 1; n -= 1) {
      var phrase = arr.slice(-n).join(' ');
      if (timeSuffix.test(phrase) || fixedTime.test(phrase) || prepSuffix.test(phrase) || durationSuffix.test(phrase) || singleAdv.test(phrase)) {
        adverbial = arr.slice(-n);
        arr = arr.slice(0, -n);
        break;
      }
    }
    return { object: arr, adverbial: adverbial };
  }

  function objectKind(tokens) {
    if (!tokens.length) return '';
    var first = lower(tokens[0]);
    if (first === 'to') return '不定式短语';
    if (/ing$/.test(first) && first.length > 3) return '动名词短语';
    return '名词短语';
  }

  function isLinkingVerb(verbs) {
    if (!verbs || !verbs.length || verbs.length > 1) return false;
    return /^(be|am|is|are|was|were|become|becomes|became|seem|seems|seemed|look|looks|looked|feel|feels|felt|sound|sounds|sounded|taste|tastes|tasted|remain|remains|remained|stay|stays|stayed|grow|grows|grew|turn|turns|turned)$/i.test(verbs[0]);
  }

  function parseSkeleton(text) {
    var tokens = tokenize(text);
    var first = lower(tokens[0] || '');
    // 倒装：Not only did + 主语 + 动词 / Never have + 主语 + 过去分词
    if ((first === 'not' || first === 'never' || first === 'hardly' || first === 'rarely' || first === 'seldom')
      && (lower(tokens[1] || '') === 'only' || AUX[lower(tokens[1] || '')])) {
      var auxAt = first === 'not' ? 2 : 1;
      if (AUX[lower(tokens[auxAt] || '')]) {
        var mainAt = auxAt + 1;
        while (mainAt < tokens.length && (ADVERBS[lower(tokens[mainAt])] || !isVerbToken(tokens[mainAt]))) mainAt += 1;
        if (mainAt < tokens.length) {
          var invSubject = trimSubject(tokens.slice(auxAt + 1, mainAt));
          var invVerb = [tokens[auxAt]].concat(tokens.slice(mainAt, mainAt + 1));
          var invAfter = tokens.slice(mainAt + 1);
          while (invAfter.length && /[,.;:!?—–-]/.test(invAfter[0])) invAfter.shift();
          while (invAfter.length && /[,.;:!?—–-]/.test(invAfter[invAfter.length - 1])) invAfter.pop();
          var invSplit = splitAfterPhrase(invAfter.slice(0, 12));
          return {
            subject: invSubject,
            verb: invVerb,
            object: invSplit.object,
            adverbial: invSplit.adverbial,
            complement: [],
            dummySubject: '',
            leading: [],
            objectType: objectKind(invSplit.object),
            text: clean(text),
            note: '倒装语序；恢复自然语序后理解主谓宾。'
          };
        }
      }
    }
    var verbs = verbIndices(tokens);
    if (!verbs.length) {
      return { subject: [], verb: [], object: tokens.slice(0, 10), adverbial: [], complement: [], dummySubject: '', leading: [], objectType: '', text: clean(text), note: '谓语识别不稳定；按从句清单与句子标签看结构。' };
    }
    var vi = verbs[0];
    var rawSubject = tokens.slice(0, vi);
    var leading = [];
    while (rawSubject.length && isLeadingAdverb(rawSubject[0])) {
      leading.push(rawSubject.shift());
      while (rawSubject.length && /[,.;:!?—–-]/.test(rawSubject[0])) rawSubject.shift();
    }
    var subject = trimSubject(rawSubject);
    var verb = verbSpan(tokens, vi);
    var after = tokens.slice(vi + verb.length);
    while (after.length && /[,.;:!?—–-]/.test(after[0])) after.shift();
    while (after.length && /[,.;:!?—–-]/.test(after[after.length - 1])) after.pop();
    var split = splitAfterPhrase(after);
    var object = split.object.slice(0, 12);
    var complement = [];
    var dummySubject = '';
    if (!subject.length && /^(please|do|let|make|take|keep|remember|try|start|stop)$/i.test(tokens[0] || '')) {
      subject = ['(you)'];
    }
    if (first === 'there' && AUX[lower(verb[0])] && object.length) {
      dummySubject = 'There';
      subject = object;
      object = [];
    } else if (isLinkingVerb(verb) && object.length) {
      complement = object;
      object = [];
    }
    return {
      subject: subject,
      verb: verb,
      object: object,
      adverbial: split.adverbial,
      complement: complement,
      dummySubject: dummySubject,
      leading: leading,
      objectType: objectKind(object),
      text: clean(text),
      note: subject.length ? '' : '主语省略或识别不稳定；结合上下文补出。'
    };
  }

  var REPORTING_VERBS = /\b(say|says|said|tell|tells|told|think|thinks|thought|know|knows|knew|believe|believes|believed|find|finds|found|announce|announces|announced|hope|hopes|hoped|worry|worries|worried|agree|agrees|agreed|expect|expects|expected|imagine|imagines|imagined|guess|guesses|guessed|suppose|supposes|supposed|feel|feels|felt|remember|remembers|remembered|forget|forgets|forgot|learn|learns|learned|learnt|hear|hears|heard|see|sees|saw|seen|claim|claims|claimed|suggest|suggests|suggested|explain|explains|explained|admit|admits|admitted|deny|denies|denied|promise|promises|promised|decide|decides|decided|wonder|wonders|wondered|ask|asks|asked|answer|answers|answered|write|writes|wrote|written|report|reports|reported|show|shows|showed|shown)\b/i;

  function classifyClause(text, previous) {
    var first = lower(tokenize(text)[0] || '');
    if (first === 'that') {
      if (REPORTING_VERBS.test(previous || '')) return { type: '宾语从句', connector: first };
      if (!previous) return { type: '名词性从句', connector: first };
      return { type: '定语从句', connector: first };
    }
    if ((first === 'if' || first === 'whether') && REPORTING_VERBS.test(previous || '')) {
      return { type: '宾语从句', connector: first };
    }
    if (RELATIVES[first]) {
      return { type: '定语从句', connector: first };
    }
    if (SUBORDINATORS[first]) return { type: '状语从句', connector: first };
    if (COORDINATORS[first]) return { type: '并列分句', connector: first };
    if (first === 'to' && BASE_VERBS[lower(tokenize(text)[1] || '')]) return { type: '不定式短语', connector: 'to' };
    if (first && /ing$/.test(first) && first.length > 4) return { type: '现在分词短语', connector: '' };
    if (first && /ed$/.test(first) && first.length > 4) return { type: '过去分词短语', connector: '' };
    return { type: '分句', connector: '' };
  }

  function clauseSkeleton(text, info) {
    var tokens = tokenize(text);
    var first = lower(tokens[0] || '');
    var marker = '';
    var markerRole = '';
    var skeleton;
    if (info.type === '定语从句' && RELATIVES[first]) {
      var rest = tokens.slice(1);
      var next = lower(rest[0] || '');
      var nextIsVerb = next && (AUX[next] || ADVERBS[next] || isVerbToken(rest[0]));
      var markerIsSubject = nextIsVerb && !/^(i|you|he|she|it|we|they|the|a|an|this|that|these|those|my|his|her|our|their)$/i.test(next);
      marker = first;
      if (markerIsSubject) {
        markerRole = '主语';
        skeleton = parseSkeleton(text);
      } else {
        markerRole = first === 'whose' ? '定语' : '宾语';
        skeleton = parseSkeleton(rest.join(' '));
      }
    } else if (info.type === '宾语从句' || info.type === '名词性从句') {
      marker = first;
      markerRole = '引导词';
      skeleton = /^(that|whether|if)$/i.test(first) ? parseSkeleton(tokens.slice(1).join(' ')) : parseSkeleton(text);
    } else {
      skeleton = parseSkeleton(text);
    }
    return { skeleton: skeleton, marker: marker, markerRole: markerRole };
  }

  function extractEmbedded(sentence) {
    var pattern = /\b(which|who|whom|whose|that|when|where|while|because|although|though|if|unless|since|as|before|after|until|whether|what|how|why)\b([^,;.!?]*)/ig;
    var found = [];
    var match;
    while ((match = pattern.exec(sentence)) !== null) {
      var marker = lower(match[1]);
      var body = clean(match[0]);
      if (!body || body.length < 5) continue;
      if (marker === 'that' && /\bso\s+$/i.test(sentence.slice(0, match.index))) continue;
      var tokens = tokenize(body);
      var verbs = verbIndices(tokens);
      if (!verbs.length) continue;
      if (verbs.length > 1) {
        var cut = verbs[1];
        body = tokens.slice(0, cut).join(' ');
      }
      // 关系代词 that 作主语时（that is / that were）仍可能是定语从句，不能直接跳过。
      var relative = sentence.slice(match.index);
      var bodyAt = relative.indexOf(body);
      var antecedent = marker === 'that' || marker === 'which' || marker === 'who' || marker === 'whom' || marker === 'whose'
        ? findAntecedent(sentence.slice(0, match.index)) : '';
      found.push({
        text: body,
        marker: marker,
        index: match.index,
        length: bodyAt >= 0 ? bodyAt + body.length : match[0].length,
        antecedent: antecedent
      });
      if (found.length >= 4) break;
    }
    return found;
  }

  function removeEmbedded(sentence, embedded) {
    var text = sentence;
    embedded.slice().sort(function (a, b) { return b.index - a.index; }).forEach(function (item) {
      var start = Math.max(0, item.index);
      text = text.slice(0, start) + ' ' + text.slice(start + item.length);
    });
    return clean(text.replace(/\s+/g, ' '));
  }

  function parseSentence(sentence) {
    var chunks = sentence.split(/[,;；—–]+/).map(clean).filter(function (chunk) { return countWords(chunk) > 0; });
    var embedded = extractEmbedded(sentence);
    var mainText = removeEmbedded(sentence, embedded);
    var mainChunk = chunks.length === 1 ? chunks[0] : '';
    if (chunks.length > 1) {
      for (var i = 0; i < chunks.length; i += 1) {
        var first = lower(tokenize(chunks[i])[0] || '');
        if (!SUBORDINATORS[first] && !RELATIVES[first] && verbIndices(tokenize(chunks[i])).length) {
          mainChunk = chunks[i];
          break;
        }
      }
      if (mainChunk && countWords(mainChunk) >= 4) {
        var leadingChunk = '';
        for (var j = 0; j < chunks.length; j += 1) {
          if (chunks[j] === mainChunk) break;
          var head = lower(tokenize(chunks[j])[0] || '');
          if (!verbIndices(tokenize(chunks[j])).length && isLeadingAdverb(head)) leadingChunk = chunks[j];
        }
        var strippedMain = removeEmbedded(mainChunk, extractEmbedded(mainChunk));
        mainText = (leadingChunk ? leadingChunk + ', ' : '') + strippedMain;
      }
    }
    var main = parseSkeleton(mainText || sentence);
    var clauses = [];
    var previous = '';
    chunks.forEach(function (chunk) {
      if (chunk === mainChunk || clean(chunk) === clean(mainText)) { previous = chunk; return; }
      if (!verbIndices(tokenize(chunk)).length) { previous = chunk; return; }
      var info = classifyClause(chunk, previous);
      var clauseParse = clauseSkeleton(chunk, info);
      var skeleton = clauseParse.skeleton;
      clauses.push({
        type: info.type, connector: info.connector, text: chunk,
        subject: skeleton.subject, verb: skeleton.verb, object: skeleton.object,
        adverbial: skeleton.adverbial, complement: skeleton.complement, dummySubject: skeleton.dummySubject,
        leading: skeleton.leading, objectType: skeleton.objectType,
        marker: clauseParse.marker, markerRole: clauseParse.markerRole,
        antecedent: findAntecedent(previous)
      });
      previous = chunk;
    });
    embedded.forEach(function (item) {
      var info = classifyClause(item.text, mainText);
      var clauseParse = clauseSkeleton(item.text, info);
      var skeleton = clauseParse.skeleton;
      if (!clauses.some(function (clause) { return clean(clause.text) === clean(item.text); })) {
        clauses.push({
          type: info.type, connector: info.connector, text: item.text,
          subject: skeleton.subject, verb: skeleton.verb, object: skeleton.object,
          adverbial: skeleton.adverbial, complement: skeleton.complement, dummySubject: skeleton.dummySubject,
          leading: skeleton.leading, objectType: skeleton.objectType,
          marker: clauseParse.marker, markerRole: clauseParse.markerRole,
          antecedent: item.antecedent || findAntecedent(mainText)
        });
      }
    });
    var passive = /\b(?:is|are|was|were|be|been|being)\s+(?:\w+ed|built|made|given|taken|held|shown|written|spoken|known|seen|found)\b/i.test(sentence);
    var nonFinite = /\b(?:to\s+\w+|(?:^|,)\s*\w+ing\b|(?:^|,)\s*\w+ed\b)/i.test(sentence);
    var inversion = /^(?:not only|never|hardly|rarely|seldom|little|only)\b/i.test(sentence) || /\b(?:not only)\s+(?:did|does|is|was|has|have)\b/i.test(sentence);
    var emphasis = /\bIt\s+(?:is|was)\s+[^.]+\s+that\b/i.test(sentence);
    var thereBe = /\bthere\s+(?:is|are|was|were|has been|have been)\b/i.test(sentence);
    var type = clauses.length ? (clauses.some(function (c) { return c.type === '并列分句'; }) ? '并列 / 复合句' : '复合句') : '简单句';
    var tags = [type];
    if (passive) tags.push('被动语态');
    if (nonFinite) tags.push('非谓语');
    if (inversion) tags.push('倒装');
    if (emphasis) tags.push('强调句');
    if (thereBe) tags.push('There be');
    return { sentence: sentence, main: main, clauses: clauses, tags: tags };
  }

  function patternsFor(sentence) {
    var list = [];
    function add(re, label, tip) { if (re.test(sentence)) list.push({ label: label, tip: tip }); }
    add(/not only[\s\S]{0,120}but also/i, 'not only … but also', '并列两个动作或品质；倒装时把助动词提到主语前。');
    add(/\bIt\s+(?:is|was)\s+[^.]+\s+that\b/i, 'It is / was … that …', '强调句，可强调原因、时间或人物；写作时只安排一处。');
    add(/[,;]\s*(which|who|whose|whom)\b/i, '非限制性定语从句', '用逗号补充信息，不限制先行词；续写中可用来打包细节。');
    add(/\bHaving\s+\w+ed\b/i, 'Having done 分词状语', '先发生的动作放句首，主句写结果；适合续写收束。');
    add(/\bwith\s+\w+\s+(?:\w+ed|doing)\b/i, 'with 复合结构', 'with + 名词 + 分词，补充伴随状态；比并列句更紧凑。');
    add(/\b(?:so|such)\s+[^.]+\s+that\b/i, 'so / such … that', '结果状语从句；写作时把程度与结果分开写。');
    add(/\bthe\s+more\b[\s\S]{0,80}\bthe\s+more\b/i, 'the more …, the more …', '比较级叠用，表达同步变化；适合议论或续写结尾。');
    add(/(?:^|[,;]\s*)(?:because|although|though|if|unless|while|when)\b/i, '状语从句', '先写条件 / 让步 / 原因，再写主句；注意主将从现。');
    add(/\b(?:is|are|was|were|be|been|being)\s+(?:\w+ed|built|made|given|taken|held)\b/i, '被动语态', '不知道动作执行者或强调承受者时用；写作中不要整段被动。');
    return list.slice(0, 5);
  }

  function renderPartChips(parts) {
    var items = [];
    parts.forEach(function (part) {
      if (!part || !part.value) return;
      items.push('<span><b>' + esc(part.label) + '</b>' + esc(part.value) +
        (part.note ? '<em>' + esc(part.note) + '</em>' : '') + '</span>');
    });
    return items.length ? '<div class="words-parts">' + items.join('') + '</div>' : '';
  }

  function mainParts(main) {
    var parts = [];
    if (main.dummySubject) {
      parts.push({ label: '形式主语', value: main.dummySubject });
      if (main.verb && main.verb.length) parts.push({ label: '谓语', value: main.verb.join(' ') });
      if (main.subject && main.subject.length) parts.push({ label: '真正主语', value: main.subject.join(' ') });
    } else {
      if (main.leading && main.leading.length) parts.push({ label: '状语', value: main.leading.join(' ') });
      if (main.subject && main.subject.length) parts.push({ label: '主语', value: main.subject.join(' ') });
      if (main.verb && main.verb.length) parts.push({ label: '谓语', value: main.verb.join(' ') });
    }
    if (main.object && main.object.length) parts.push({ label: '宾语', value: main.object.join(' '), note: main.objectType });
    if (main.complement && main.complement.length) parts.push({ label: '表语', value: main.complement.join(' ') });
    if (main.adverbial && main.adverbial.length) parts.push({ label: '状语', value: main.adverbial.join(' ') });
    return parts;
  }

  function renderClause(clause) {
    var subjectText = clause.subject && clause.subject.length ? clause.subject.join(' ') : '（主语省略）';
    var subjectNote = '';
    if (clause.antecedent && /^(that|which|who|whom)$/i.test(subjectText)) {
      subjectNote = '指代 ' + clause.antecedent;
    }
    var parts = [];
    if (clause.leading && clause.leading.length) parts.push({ label: '状语', value: clause.leading.join(' ') });
    if (clause.marker && clause.markerRole === '宾语') {
      parts.push({ label: '宾语（关系词）', value: clause.marker + (clause.antecedent ? ' 指代 ' + clause.antecedent : '') });
    }
    if (clause.marker && clause.markerRole === '定语') {
      parts.push({ label: '定语（关系词）', value: clause.marker + (clause.antecedent ? ' 指代 ' + clause.antecedent : '') });
    }
    if (clause.subject && clause.subject.length) parts.push({ label: '主语', value: subjectText, note: subjectNote });
    if (clause.verb && clause.verb.length) parts.push({ label: '谓语', value: clause.verb.join(' ') });
    if (clause.object && clause.object.length) parts.push({ label: '宾语', value: clause.object.join(' '), note: clause.objectType || '' });
    if (clause.complement && clause.complement.length) parts.push({ label: '表语', value: clause.complement.join(' ') });
    if (clause.adverbial && clause.adverbial.length) parts.push({ label: '状语', value: clause.adverbial.join(' ') });
    var relation = clauseRelation(clause);
    var role = '';
    if (clause.type === '定语从句') {
      role = clause.markerRole === '宾语' ? '关系词作宾语' : clause.markerRole === '定语' ? '关系词作定语' : clause.markerRole === '主语' ? '关系词作主语' : '修饰先行词';
    } else if (clause.type === '状语从句') role = '状语';
    else if (clause.type === '名词性从句') role = '名词性成分';
    else if (clause.type === '宾语从句') role = '作宾语';
    return '<div class="words-clause"><div class="words-clause-title"><em>' + esc(clause.type) + '</em><span>逻辑 · ' + esc(relation) + (role ? ' · ' + esc(role) : '') + '</span></div><div>' +
      renderPartChips(parts) +
      '<p class="words-clause-text">' + esc(clause.text) + '</p></div></div>';
  }

  function renderReview(reviews) {
    var issueCount = reviews.reduce(function (sum, review) { return sum + review.issues.length; }, 0);
    var changed = reviews.filter(function (review) { return review.issues.length; });
    lastCorrectionText = changed.length ? reviews.map(function (review) { return review.corrected; }).join(' ') : '';
    if (!issueCount) {
      return '<div class="words-review is-clean">' +
        '<div class="words-review-head"><b>校核</b><span>规则范围内未发现明显错误</span></div>' +
        '<p class="words-note">校核覆盖主谓一致、时态、冠词、拼写、常见搭配与连接词重复；语义是否成立仍需结合上下文人工判断，不能把“未提示”等同于“绝对正确”。</p>' +
        '</div>';
    }
    var fixed = reviews.map(function (review) {
      return review.corrected;
    }).join(' ');
    var issueHtml = reviews.map(function (review, sentenceIndex) {
      return review.issues.map(function (issue, issueIndex) {
        return '<div class="words-review-item">' +
          '<span class="words-review-kind">' + esc(issue.kind || '语法') + '</span>' +
          '<div><b>S' + String(sentenceIndex + 1).padStart(2, '0') + ' · ' + esc(issue.title) + '</b>' +
            '<p>' + esc(issue.detail || '') + '</p>' +
            '<div class="words-review-change"><del>' + esc(clip(issue.before, 80)) + '</del><span>→</span><ins>' + esc(clip(issue.after, 80)) + '</ins></div>' +
          '</div></div>';
      }).join('');
    }).join('');
    return '<div class="words-review">' +
      '<div class="words-review-head"><b>校核</b><span class="words-review-status">发现 ' + issueCount + ' 处可规则校验的问题</span></div>' +
      '<p class="words-review-banner">这句话有需要修正的地方，建议先按下面的修正句读一遍，再看拆解。</p>' +
      '<div class="words-review-fixed"><div><b>建议改为</b><p>' + esc(fixed) + '</p></div>' +
        (changed.length ? '<button class="words-speak words-review-fix" type="button" data-words-fix>用修正句替换</button>' : '') + '</div>' +
      '<div class="words-review-list">' + issueHtml + '</div>' +
      '<p class="words-note">校核是规则层，不是完整语法引擎：能查常见主谓一致、时态、冠词、拼写、搭配与连接词重复；复杂语义和修辞判断仍需人工复核。</p>' +
      '</div>';
  }

  function renderSentenceAnalysis(sentences, text) {
    var reviews = sentences.map(reviewSentence);
    var totalWords = sentences.reduce(function (sum, s) { return sum + countWords(s); }, 0);
    var avg = sentences.length ? Math.round(totalWords / sentences.length) : 0;
    var cohesion = [];
    sentences.forEach(function (sentence) {
      var first = lower(sentence).replace(/^[^a-z]+/, '').split(/\s+/).slice(0, 3).join(' ');
      Object.keys(COHESION).forEach(function (key) {
        if (first.indexOf(key) === 0 && cohesion.indexOf(COHESION[key] + '：' + key) === -1) {
          cohesion.push(COHESION[key] + '：' + key);
        }
      });
    });
    var cards = reviews.map(function (review, index) {
      var sentenceForParse = review.corrected || review.original;
      var parsed = parseSentence(sentenceForParse);
      var main = parsed.main;
      var skeleton = main.dummySubject
        ? '<span>' + esc(main.dummySubject) + '</span><span>' + esc(main.verb.length ? main.verb.join(' ') : '（谓语待定）') + '</span>' +
          (main.subject.length ? '<span>' + esc(main.subject.join(' ')) + '</span>' : '')
        : '<span>' + esc(main.subject.length ? main.subject.join(' ') : '（主语待定）') + '</span>' +
          '<span>' + esc(main.verb.length ? main.verb.join(' ') : '（谓语待定）') + '</span>' +
          (main.object.length ? '<span>' + esc(main.object.join(' ')) + '</span>' : '') +
          (main.complement && main.complement.length ? '<span>' + esc(main.complement.join(' ')) + '</span>' : '');
      var clauses = parsed.clauses.map(renderClause).join('');
      var links = findConnectives(sentenceForParse);
      var logic = links.length ? '<div class="words-logic"><b>逻辑连接</b>' + links.map(function (link) {
        return '<span class="words-logic-item"><b>' + esc(link.token) + '</b><em>' + esc(link.info.relation) + '</em><small>' + esc(link.info.role) + ' · ' + esc(link.info.tip) + '</small></span>';
      }).join('') + '</div>' : '';
      var patterns = patternsFor(sentenceForParse).map(function (pattern) {
        return '<div class="words-pattern"><b>' + esc(pattern.label) + '</b>' + esc(pattern.tip) + '</div>';
      }).join('');
      var tags = parsed.tags.map(function (tag) { return '<span>' + esc(tag) + '</span>'; }).join('');
      var fixedBadge = review.issues.length ? '<span class="words-fix-badge">已修正 ' + review.issues.length + ' 处</span>' : '';
      return '<article class="words-sentence-card">' +
        '<div class="words-sentence-head"><b>S' + String(index + 1).padStart(2, '0') + '</b><span>' + countWords(review.original) + ' 词</span>' + fixedBadge +
          '<button class="words-speak words-sentence-speak" type="button" data-words-speak="' + esc(sentenceForParse) + '">朗读本句</button></div>' +
        '<div class="words-sentence-body">' +
          '<p class="words-sentence-text">' + (review.issues.length ? '<span class="words-sentence-label">修正句</span>' : '') + esc(sentenceForParse) + '</p>' +
          '<div class="words-skeleton"><b>主干</b>' + skeleton + '</div>' +
          renderPartChips(mainParts(main)) +
          '<p class="words-note">' + (review.issues.length ? '按修正后句子拆解；原句见上方校核。' : (main.note || '按原句拆解。')) + '</p>' +
          logic +
          (clauses ? '<div class="words-clause-list">' + clauses + '</div>' : '<p class="words-note">没有拆出独立从句；按主干与标签看结构。</p>') +
          '<div class="words-sentence-tags">' + tags + '</div>' +
          patterns +
        '</div></article>';
    }).join('');
    var paragraphs = splitParagraphs(text || sentences.join(' '));
    var paragraphHtml = renderParagraphs(paragraphs, sentences);
    return '<div class="words-sentence-list">' +
      renderReview(reviews) +
      (paragraphHtml || '') +
      (cohesion.length ? '<div class="words-cohesion">' + cohesion.map(function (item) {
        var parts = item.split('：');
        return '<span><b>' + esc(parts[0]) + '</b> · ' + esc(parts[1]) + '</span>';
      }).join('') + '</div>' : '') +
      cards + '</div>';
  }

  function renderSentence(sentences, text) {
    var totalWords = sentences.reduce(function (sum, s) { return sum + countWords(s); }, 0);
    var issueCount = sentences.reduce(function (sum, s) { return sum + reviewSentence(s).issues.length; }, 0);
    var summary = '<span class="pill is-primary">拆句</span>' +
      '<span class="pill">' + sentences.length + ' 句</span>' +
      '<span class="pill">' + totalWords + ' 词</span>' +
      '<span class="pill">平均 ' + (sentences.length ? Math.round(totalWords / sentences.length) : 0) + ' 词 / 句</span>' +
      (issueCount ? '<span class="pill warn">校核 ' + issueCount + ' 处</span>' : '<span class="pill">校核通过</span>') +
      '<span class="pill">自动识别</span>' +
      '<button class="words-speak words-summary-speak" type="button" data-words-speak="' + esc(text) + '">朗读原文</button>';
    return { summary: summary, body: renderSentenceAnalysis(sentences, text) };
  }

  /* ---------- 入口与渲染 ---------- */
  function detectMode(text) {
    if (mode === 'word' || mode === 'sentence') return mode;
    var value = clean(text);
    if (!/[A-Za-z]/.test(value)) return 'sentence';
    var tokens = value.match(/[A-Za-z]+(?:['’-][A-Za-z]+)?/g) || [];
    var hasSentencePunctuation = /[.!?。！？;；]/.test(value) || value.split(/\n/).filter(Boolean).length > 1;
    if (tokens.length <= 4 && !hasSentencePunctuation) return 'word';
    if (tokens.length <= 6 && !hasSentencePunctuation && tokens.join(' ').length <= value.replace(/\s+/g, '').length + 2) return 'word';
    return 'sentence';
  }

  function updateCount() {
    if (!els.count) return;
    els.count.textContent = countWords(els.input.value || '') + ' 词';
  }

  function setMode(next) {
    mode = next;
    if (els.modes) {
      $$('[data-words-mode]', els.modes).forEach(function (button) {
        var active = button.getAttribute('data-words-mode') === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    if (els.modeHint) {
      els.modeHint.textContent = mode === 'auto'
        ? '单词 / 短语 / 长难句 / 段落，自动识别'
        : (mode === 'word' ? '按单词 / 短语查构词、义项与搭配' : '按句子 / 段落拆主干、从句与非谓语');
    }
  }

  var wordsFileTimer = null;

  function scheduleWordsAnalyze() {
    if (wordsFileTimer) clearTimeout(wordsFileTimer);
    wordsFileTimer = setTimeout(function () {
      if (els.input && clean(els.input.value || '')) analyze();
    }, 700);
  }

  function showWordsFile(name, kind, url) {
    if (!els.preview) return;
    els.preview.hidden = false;
    if (kind === 'image') {
      els.preview.innerHTML = '<img src="' + esc(url) + '" alt="英文文件预览" />';
    } else if (kind === 'pdf') {
      els.preview.innerHTML = '<iframe src="' + esc(url) + '" title="PDF 预览"></iframe>';
    } else {
      els.preview.innerHTML = '<div class="solve-file-chip"><b>' + esc(name) + '</b><span>' + esc(kind === 'text' ? '文本' : '已载入') + '</span></div>';
    }
    if (els.removeFile) els.removeFile.hidden = false;
  }

  function appendWordsText(text, name, kind) {
    var content = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!content) return false;
    var existing = clean(els.input.value || '');
    els.input.value = existing ? existing + '\n\n' + content : content;
    updateCount();
    showWordsFile(name, kind || 'text', '');
    if (els.fileNote) els.fileNote.textContent = '已从 ' + name + ' 读入文字；系统会自动判断查词 / 拆句 / 拆段。';
    scheduleWordsAnalyze();
    return true;
  }

  function readWordsU16(bytes, offset) {
    return bytes[offset] | (bytes[offset + 1] << 8);
  }

  function readWordsU32(bytes, offset) {
    return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
  }

  function findWordsZipEntry(bytes, entryName) {
    var eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
      if (readWordsU32(bytes, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return null;
    var count = readWordsU16(bytes, eocd + 10);
    var offset = readWordsU32(bytes, eocd + 16);
    var decoder = new TextDecoder('utf-8');
    for (var n = 0; n < count; n += 1) {
      if (readWordsU32(bytes, offset) !== 0x02014b50) return null;
      var method = readWordsU16(bytes, offset + 10);
      var compressedSize = readWordsU32(bytes, offset + 20);
      var nameLength = readWordsU16(bytes, offset + 28);
      var extraLength = readWordsU16(bytes, offset + 30);
      var commentLength = readWordsU16(bytes, offset + 32);
      var localOffset = readWordsU32(bytes, offset + 42);
      var name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
      if (name === entryName) {
        var dataStart = localOffset + 30 + readWordsU16(bytes, localOffset + 26) + readWordsU16(bytes, localOffset + 28);
        return { method: method, data: bytes.subarray(dataStart, dataStart + compressedSize) };
      }
      offset += 46 + nameLength + extraLength + commentLength;
    }
    return null;
  }

  function inflateWordsEntry(entry) {
    if (!entry) return Promise.reject(new Error('缺少文件内容'));
    if (entry.method === 0) return Promise.resolve(entry.data);
    if (entry.method !== 8 || typeof DecompressionStream !== 'function') return Promise.reject(new Error('不支持解压 docx'));
    return new Response(new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  }

  function readWordsDocx(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var bytes = new Uint8Array(reader.result);
          inflateWordsEntry(findWordsZipEntry(bytes, 'word/document.xml')).then(function (buffer) {
            var doc = new DOMParser().parseFromString(new TextDecoder('utf-8').decode(buffer), 'application/xml');
            var paragraphs = Array.prototype.slice.call(doc.getElementsByTagName('w:p'));
            var text = paragraphs.length
              ? paragraphs.map(function (p) {
                return Array.prototype.slice.call(p.getElementsByTagName('w:t')).map(function (t) { return t.textContent || ''; }).join('');
              }).filter(Boolean).join('\n')
              : Array.prototype.slice.call(doc.getElementsByTagName('w:t')).map(function (t) { return t.textContent || ''; }).join('\n');
            var value = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
            if (!value) reject(new Error('docx 没有可读文字'));
            else resolve(value);
          }).catch(reject);
        } catch (error) { reject(error); }
      };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsArrayBuffer(file);
    });
  }

  function extractWordsText(file) {
    return new Promise(function (resolve, reject) {
      if (!file) { reject(new Error('没有选择文件')); return; }
      if (/\.docx$/i.test(file.name)) {
        readWordsDocx(file).then(resolve).catch(reject);
        return;
      }
      if (!(/\.(txt|md|markdown|csv|tsv|json|log|tex|html|htm|xml)$/i.test(file.name) || /^text\//i.test(file.type))) {
        reject(new Error('这个格式暂不能直接抽取文字'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var content = String(reader.result || '');
        if (/\.(html|htm)$/i.test(file.name)) content = content.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
        content = content.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        if (!content) reject(new Error('文件里没有可读文字'));
        else resolve(content);
      };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsText(file, 'utf-8');
    });
  }

  function handleWordsText(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var content = String(reader.result || '');
      if (/\.(html|htm)$/i.test(file.name)) content = content.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
      if (!appendWordsText(content, file.name, 'text') && els.fileNote) els.fileNote.textContent = '这个文本文件没有可读文字。';
    };
    reader.onerror = function () { if (els.fileNote) els.fileNote.textContent = '文件读取失败，请换文本粘贴。'; };
    reader.readAsText(file, 'utf-8');
  }

  function tryWordsImageOCR(file) {
    if (!('TextDetector' in window) || !window.createImageBitmap) {
      if (els.fileNote) els.fileNote.textContent = '图片已本地预览；当前浏览器不支持本地文字识别，请把英文粘贴到输入框。';
      return;
    }
    var detector;
    try { detector = new window.TextDetector(); } catch (error) { return; }
    window.createImageBitmap(file).then(function (bitmap) {
      return detector.detect(bitmap).then(function (blocks) {
        var text = blocks.map(function (block) { return block.rawValue || ''; }).join(' ').trim();
        if (text) {
          appendWordsText(text, file.name, 'text');
          if (els.fileNote) els.fileNote.textContent = '浏览器已识读图片文字，请校对后查看分析。';
        } else if (els.fileNote) {
          els.fileNote.textContent = '图片已载入；没有识别出文字，请手动输入。';
        }
      });
    }).catch(function () {
      if (els.fileNote) els.fileNote.textContent = '图片已载入；文字识别失败，请手动输入。';
    });
  }

  function handleWordsFile(file) {
    if (!file) return;
    var url = URL.createObjectURL(file);
    if (/^image\//i.test(file.type)) {
      showWordsFile(file.name, 'image', url);
      if (els.fileNote) els.fileNote.textContent = '图片已载入本地预览；不会上传。';
      tryWordsImageOCR(file);
      return;
    }
    if (/\.pdf$/i.test(file.name)) {
      showWordsFile(file.name, 'pdf', url);
      if (els.fileNote) els.fileNote.textContent = 'PDF 已载入本地预览；浏览器没有内置 PDF 文字抽取，请上传同内容 docx / txt。';
      return;
    }
    if (/\.docx$/i.test(file.name)) {
      showWordsFile(file.name, 'office', '');
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      readWordsDocx(file).then(function (text) {
        appendWordsText(text, file.name, 'text');
      }).catch(function () {
        if (els.fileNote) els.fileNote.textContent = 'docx 文字抽取失败；请另存为 txt 或直接粘贴。';
      });
      return;
    }
    if (/\.(doc|ppt|pptx|xls|xlsx)$/i.test(file.name)) {
      showWordsFile(file.name, 'office', '');
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      if (els.fileNote) els.fileNote.textContent = '这个 Office 格式暂不能自动抽取；请上传 docx / txt。';
      return;
    }
    if (/\.(txt|md|markdown|csv|tsv|json|log|tex|html|htm|xml)$/i.test(file.name) || /^text\//i.test(file.type)) {
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      handleWordsText(file);
      return;
    }
    if (els.fileNote) els.fileNote.textContent = '这个文件暂不能读取；请上传 txt / md / docx。';
    try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
  }

  function analyze() {
    var raw = els.input.value || '';
    var text = clean(raw);
    if (!text) {
      toast('先输入一个英文单词或句子');
      els.input.focus();
      return;
    }
    var detected = detectMode(text);
    var summary = '';
    var body = '';
    if (detected === 'word') {
      var key = formBase(text);
      var hit = lookup(text);
      var vocabCount = vocabEntries(key).length;
      if (hit) {
        summary = '<span class="pill is-primary">词库命中</span>' +
          '<span class="pill">' + esc(hit.key) + '</span>' +
          (hit.detail ? '<span class="pill">有详解</span>' : '<span class="pill">词表义项</span>') +
          (hit.rich ? '<span class="pill">高频精讲</span>' : '') +
          (vocabCount ? '<span class="pill">义项卡 ' + vocabCount + '</span>' : '') +
          (hit.restored ? '<span class="pill is-warn">词形还原</span>' : '');
        body = renderWord(hit);
      } else {
        summary = '<span class="pill is-warn">词表未收</span><span class="pill">' + esc(key) + '</span><span class="pill">构词推演</span>' +
          (vocabCount ? '<span class="pill">义项卡 ' + vocabCount + '</span>' : '');
        body = renderUnknown(key);
        if (vocabCount) body += renderVocabCards(key);
      }
      if (els.modeHint) els.modeHint.textContent = '已按「查词」处理';
    } else {
      var sentences = splitSentences(text);
      if (!sentences.length) {
        toast('没有读到英文句子');
        return;
      }
      var result = renderSentence(sentences, raw);
      summary = result.summary;
      body = result.body;
      if (els.modeHint) els.modeHint.textContent = '已按「拆句」处理 · ' + sentences.length + ' 句';
    }
    els.summary.innerHTML = summary;
    els.body.innerHTML = body;
    els.empty.hidden = true;
    els.result.hidden = false;
    if (window.MOJ_APP && window.MOJ_APP.store) {
      window.MOJ_APP.store.set('ut.wordsDraft', raw);
      window.MOJ_APP.store.set('ut.wordsMode', mode);
    }
  }

  function clearAll() {
    stopSpeaking();
    els.input.value = '';
    updateCount();
    els.result.hidden = true;
    els.empty.hidden = false;
    els.summary.innerHTML = '';
    els.body.innerHTML = '';
    if (els.preview) { els.preview.hidden = true; els.preview.innerHTML = ''; }
    if (els.fileInput) els.fileInput.value = '';
    if (window.MOJ_APP && window.MOJ_APP.store) {
      window.MOJ_APP.store.set('ut.wordsDraft', '');
    }
    els.input.focus();
  }

  function wordsStoreGet(key, fallback) {
    return window.MOJ_APP && window.MOJ_APP.store ? window.MOJ_APP.store.get(key, fallback) : fallback;
  }

  function wordsStoreSet(key, value) {
    if (window.MOJ_APP && window.MOJ_APP.store) window.MOJ_APP.store.set(key, value);
  }

  function englishVoices() {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== 'function') return [];
    return window.speechSynthesis.getVoices().filter(function (voice) {
      return /^en([-_]|$)/i.test(voice.lang || '');
    });
  }

  function voiceGender(voice) {
    var name = ' ' + lower(voice && voice.name ? voice.name : '') + ' ';
    if (name.indexOf('female') >= 0 || name.indexOf('woman') >= 0 || name.indexOf('girl') >= 0) return 'female';
    var i;
    for (i = 0; i < FEMALE_NAMES.length; i++) {
      if (name.indexOf(FEMALE_NAMES[i]) >= 0) return 'female';
    }
    if (name.indexOf('male') >= 0 || name.indexOf('man') >= 0 || name.indexOf('boy') >= 0) return 'male';
    for (i = 0; i < MALE_NAMES.length; i++) {
      if (name.indexOf(MALE_NAMES[i]) >= 0) return 'male';
    }
    return '';
  }

  function voiceRegion(voice) {
    var code = String((voice && voice.lang) || '').toLowerCase().replace('_', '-').split('-')[1] || '';
    var map = { us: '美音', gb: '英音', au: '澳音', ca: '加音', nz: '新西兰', ie: '爱尔兰', in: '印度', za: '南非' };
    return map[code] || '英语';
  }

  function voiceLabel(voice) {
    var gender = voiceGender(voice);
    return (voice.name || '未命名') + ' · ' + voiceRegion(voice) + (gender === 'female' ? ' · 女' : (gender === 'male' ? ' · 男' : ''));
  }

  function voiceRank(voice, gender) {
    var score = 0;
    if (voice.localService) score += 3;
    if (/^en[-_]US/i.test(voice.lang)) score += 3;
    if (/^en[-_]GB/i.test(voice.lang)) score += 2;
    var list = gender === 'male' ? MALE_NAMES : FEMALE_NAMES;
    var name = lower(voice.name || '');
    var index = list.length;
    list.forEach(function (item, at) { if (name.indexOf(item) >= 0 && at < index) index = at; });
    if (index < list.length) score += 14 - index;
    return score;
  }

  function pickVoice(gender) {
    var voices = englishVoices();
    var matched = voices.filter(function (voice) { return voiceGender(voice) === gender; });
    if (!matched.length) return null;
    return matched.slice().sort(function (a, b) { return voiceRank(b, gender) - voiceRank(a, gender); })[0];
  }

  function resolveVoice() {
    var value = els.voice ? els.voice.value : wordsStoreGet(VOICE_STORE_KEY, 'auto');
    if (value.indexOf('voice:') === 0) {
      var uri = value.slice(6);
      var exact = englishVoices().filter(function (voice) { return (voice.voiceURI || voice.name) === uri; })[0];
      if (exact) return { voice: exact, pitch: 1, simulated: false };
      value = 'auto';
    }
    if (value === 'group:male' || value === 'group:female') {
      var gender = value === 'group:male' ? 'male' : 'female';
      var match = pickVoice(gender);
      if (match) return { voice: match, pitch: 1, simulated: false };
      var fallback = pickVoice(gender === 'male' ? 'female' : 'male') || englishVoices()[0] || null;
      return { voice: fallback, pitch: gender === 'male' ? 0.74 : 1.18, simulated: true, gender: gender };
    }
    return { voice: pickVoice('female') || pickVoice('male') || englishVoices()[0] || null, pitch: 1, simulated: false };
  }

  function refreshVoiceHint() {
    if (!els.voiceHint) return;
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      els.voiceHint.textContent = '当前浏览器不支持本地朗读';
      return;
    }
    var voices = englishVoices();
    if (!voices.length) {
      els.voiceHint.textContent = '未检测到英语语音，使用系统默认英文发音';
      return;
    }
    var value = els.voice ? els.voice.value : 'auto';
    if (value === 'group:male' && !pickVoice('male')) {
      els.voiceHint.textContent = '系统未装英语男声：暂用低音模拟，可在系统语音设置中安装男声';
      return;
    }
    if (value === 'group:female' && !pickVoice('female')) {
      els.voiceHint.textContent = '系统未装英语女声：暂用音高模拟，可在系统语音设置中安装女声';
      return;
    }
    els.voiceHint.textContent = voices.length + ' 个英语语音 · 优先本机美音 / 英音';
  }

  function refreshVoiceSelect() {
    if (!els.voice) return;
    var current = els.voice.value || wordsStoreGet(VOICE_STORE_KEY, 'auto');
    var oldGroups = els.voice.querySelectorAll('optgroup[data-words-voice-group]');
    Array.prototype.forEach.call(oldGroups, function (group) { group.parentNode.removeChild(group); });
    var voices = englishVoices().sort(function (a, b) {
      var al = /^en[-_](US|GB)/i.test(a.lang) ? 0 : 1;
      var bl = /^en[-_](US|GB)/i.test(b.lang) ? 0 : 1;
      if (al !== bl) return al - bl;
      return (a.name || '').localeCompare(b.name || '');
    });
    if (voices.length) {
      var group = document.createElement('optgroup');
      group.setAttribute('data-words-voice-group', 'system');
      group.label = '本机英语语音';
      voices.forEach(function (voice) {
        var option = document.createElement('option');
        option.value = 'voice:' + (voice.voiceURI || voice.name);
        option.textContent = voiceLabel(voice);
        group.appendChild(option);
      });
      els.voice.appendChild(group);
    }
    var options = Array.prototype.slice.call(els.voice.options || []);
    var has = options.some(function (option) { return option.value === current; });
    els.voice.value = has ? current : 'auto';
    if (els.voice.value !== current) wordsStoreSet(VOICE_STORE_KEY, els.voice.value);
    refreshVoiceHint();
  }

  function stopSpeaking() {
    if (!window.speechSynthesis) return;
    try { window.speechSynthesis.cancel(); } catch (error) { /* 忽略 */ }
  }

  function speak(text) {
    var value = clean(text);
    if (!value) {
      toast('先输入或选中要朗读的英文');
      return;
    }
    if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast('当前浏览器不支持本地朗读');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var choice = resolveVoice();
      var utterance = new window.SpeechSynthesisUtterance(value.slice(0, 6000));
      if (choice.voice) utterance.voice = choice.voice;
      utterance.lang = choice.voice && choice.voice.lang ? choice.voice.lang : 'en-US';
      utterance.rate = els.rate ? Number(els.rate.value) : Number(wordsStoreGet(VOICE_RATE_KEY, 0.95));
      utterance.pitch = choice.pitch || 1;
      utterance.onend = function () { utterance = null; };
      window.speechSynthesis.speak(utterance);
      if (choice.simulated) toast(choice.gender === 'male' ? '系统未装英语男声，暂用低音模拟' : '系统未装英语女声，暂用音高模拟');
    } catch (error) {
      toast('朗读启动失败，请检查浏览器语音设置');
    }
  }

  function speakInput() {
    if (!els.input) return;
    speak(els.input.value);
  }

  function syncRateLabel() {
    if (!els.rate || !els.rateLabel) return;
    els.rateLabel.textContent = Number(els.rate.value).toFixed(2).replace(/0$/, '') + '×';
  }

  function bind() {
    els.analyze.addEventListener('click', analyze);
    els.clear.addEventListener('click', clearAll);
    els.input.addEventListener('input', updateCount);
    if (els.speakInput) els.speakInput.addEventListener('click', speakInput);
    if (els.speakStop) els.speakStop.addEventListener('click', stopSpeaking);
    if (els.micInput && window.MOJ_VOICE) {
      window.MOJ_VOICE.attach({
        button: els.micInput,
        input: els.input,
        lang: 'en-US',
        idleText: '语音输入',
        busyText: '停止听写',
        onText: function () {
          if (els.fileNote) els.fileNote.textContent = '语音已写入输入框；识别结果可能有误，先校对再分析。';
        },
        onStatus: function (state, message) {
          if (state === 'starting') toast('请允许浏览器使用麦克风');
          else if (state === 'error' && message) toast(message);
          else if (state === 'listening') toast('开始听写；再次点击“停止听写”结束');
        }
      });
    }
    if (els.voice) {
      els.voice.addEventListener('change', function () {
        wordsStoreSet(VOICE_STORE_KEY, els.voice.value);
        refreshVoiceHint();
      });
    }
    if (els.rate) {
      els.rate.addEventListener('input', function () {
        syncRateLabel();
        wordsStoreSet(VOICE_RATE_KEY, Number(els.rate.value));
      });
    }
    els.input.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        analyze();
      }
    });
    if (els.modes) {
      els.modes.addEventListener('click', function (event) {
        var button = event.target.closest('[data-words-mode]');
        if (!button) return;
        setMode(button.getAttribute('data-words-mode'));
      });
    }
    if (els.fileInput) {
      els.fileInput.addEventListener('change', function () {
        var files = els.fileInput.files ? Array.prototype.slice.call(els.fileInput.files) : [];
        files.forEach(handleWordsFile);
      });
    }
    if (els.drop) {
      ['dragenter', 'dragover'].forEach(function (eventName) {
        els.drop.addEventListener(eventName, function (event) {
          event.preventDefault();
          event.stopPropagation();
          els.drop.classList.add('is-dragover');
        });
      });
      ['dragleave', 'drop'].forEach(function (eventName) {
        els.drop.addEventListener(eventName, function (event) {
          event.preventDefault();
          event.stopPropagation();
          els.drop.classList.remove('is-dragover');
        });
      });
      els.drop.addEventListener('drop', function (event) {
        var files = event.dataTransfer && event.dataTransfer.files;
        if (files && files.length) Array.prototype.slice.call(files).forEach(handleWordsFile);
      });
    }
    if (els.samples) {
      els.samples.addEventListener('click', function (event) {
        var button = event.target.closest('[data-sample]');
        if (!button) return;
        var sample = samples.filter(function (item) { return item.id === button.getAttribute('data-sample'); })[0];
        if (!sample) return;
        els.input.value = sample.text;
        updateCount();
        analyze();
      });
    }
    els.body.addEventListener('click', function (event) {
      var speakButton = event.target.closest('[data-words-speak]');
      if (speakButton) { speak(speakButton.getAttribute('data-words-speak')); return; }
      var fixButton = event.target.closest('[data-words-fix]');
      if (fixButton) {
        if (lastCorrectionText) {
          els.input.value = lastCorrectionText;
          updateCount();
          analyze();
        }
        return;
      }
      var familyButton = event.target.closest('[data-words-family]');
      if (familyButton) {
        els.input.value = familyButton.getAttribute('data-words-family');
        updateCount();
        analyze();
      }
    });
    if (els.summary) {
      els.summary.addEventListener('click', function (event) {
        var speakButton = event.target.closest('[data-words-speak]');
        if (speakButton) speak(speakButton.getAttribute('data-words-speak'));
      });
    }
  }

  function initGrammarPoints() {
    var root = $('#wordsGrammarFold');
    var data = window.MOJU_GRAMMAR_POINTS;
    if (!root || !data || !Array.isArray(data.rows)) return;
    var yearSel = $('#grammarYear', root);
    var paperSel = $('#grammarPaper', root);
    var list = $('#grammarList', root);
    var count = $('#grammarCount', root);
    if (!yearSel || !paperSel || !list) return;
    var years = [];
    data.rows.forEach(function (r) { if (years.indexOf(r.y) < 0) years.push(r.y); });
    years.sort(function (a, b) { return b - a; });
    yearSel.innerHTML = '<option value="all">全部年份</option>' + years.map(function (y) {
      return '<option value="' + y + '">' + y + '</option>';
    }).join('');
    yearSel.value = '2026';
    paperSel.value = '新课标Ⅰ卷';

    function labelPaper(paper) {
      return paper === '全国卷' ? '全国卷（卷面未标细分）' : paper;
    }

    function render() {
      var year = yearSel.value;
      var paper = paperSel.value;
      var rows = data.rows.filter(function (r) {
        return (year === 'all' || String(r.y) === year) && (paper === 'all' || r.p === paper);
      });
      if (count) count.textContent = rows.length + ' 空';
      if (!rows.length) {
        list.innerHTML = '<div class="grammar-empty">这个筛选下暂无考点记录。换年份或卷别再看。</div>';
        return;
      }
      list.innerHTML = rows.map(function (r) {
        var q = r.p === '新课标Ⅱ卷' ? '序位 ' + r.q : r.q;
        return '<article class="grammar-item">' +
          '<div class="grammar-item-top"><span>' + esc(String(r.y)) + ' · ' + esc(labelPaper(r.p)) + '</span>' +
          '<b>' + esc(q) + '</b><em> ' + esc(r.lv || 'B') + ' 档</em></div>' +
          '<div class="grammar-point">' + esc(r.pt || '待核验') + '</div>' +
          '<div class="grammar-answer"><span>答案</span><b>' + esc(r.a || '未取到') + '</b></div>' +
          (r.note ? '<p class="grammar-note">' + esc(r.note) + '</p>' : '') +
          '</article>';
      }).join('');
    }
    yearSel.addEventListener('change', render);
    paperSel.addEventListener('change', render);
    render();
  }

  function init() {
    if (ready) return;
    var panel = $('#panel-words');
    if (!panel) return;
    els.input = $('#wordsInput', panel);
    els.analyze = $('#wordsAnalyze', panel);
    els.clear = $('#wordsClear', panel);
    els.count = $('#wordsCharCount', panel);
    els.modes = $('#wordsModes', panel);
    els.modeHint = $('#wordsModeHint', panel);
    els.samples = $('#wordsSamples', panel);
    els.fileInput = $('#wordsFile', panel);
    els.drop = $('#wordsDrop', panel);
    els.preview = $('#wordsPreview', panel);
    els.fileNote = $('#wordsFileNote', panel);
    els.empty = $('#wordsEmpty', panel);
    els.result = $('#wordsResult', panel);
    els.summary = $('#wordsSummary', panel);
    els.body = $('#wordsBody', panel);
    els.badge = $('#wordsDataBadge', panel);
    els.voice = $('#wordsVoice', panel);
    els.rate = $('#wordsVoiceRate', panel);
    els.rateLabel = $('#wordsVoiceRateLabel', panel);
    els.voiceHint = $('#wordsVoiceHint', panel);
    els.speakInput = $('#wordsSpeakInput', panel);
    els.micInput = $('#wordsMicInput', panel);
    els.speakStop = $('#wordsSpeakStop', panel);

    var savedRate = Number(wordsStoreGet(VOICE_RATE_KEY, 0.95));
    if (els.rate && isFinite(savedRate) && savedRate >= 0.7 && savedRate <= 1.15) els.rate.value = String(savedRate);
    syncRateLabel();
    refreshVoiceSelect();
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshVoiceSelect;
    }

    if (els.badge) {
      els.badge.textContent = (DATA.stats.words || Object.keys(WORDS).length) + ' 词 · ' +
        (DATA.stats.details || Object.keys(DETAILS).length) + ' 详解 · ' +
        (DATA.stats.roots || ROOTS.length) + ' 词根';
    }
    if (els.samples) {
      els.samples.innerHTML = samples.map(function (sample) {
        return '<button class="chip" type="button" data-sample="' + esc(sample.id) + '">' + esc(sample.label) + '</button>';
      }).join('');
    }
    setMode('auto');
    var draft = window.MOJ_APP && window.MOJ_APP.store ? window.MOJ_APP.store.get('ut.wordsDraft', '') : '';
    if (draft) {
      els.input.value = draft;
      updateCount();
    }
    bind();
    initGrammarPoints();
    ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* 命令面板「直接查词」用的一行预览：只取命中项，不渲染整页 */
  function peek(raw) {
    var hit = lookup(raw);
    if (!hit) return null;
    var entry = hit.word;
    var detail = hit.detail;
    var rich = hit.rich;
    var derived = hit.derived;
    return {
      key: hit.key,
      restored: !!hit.restored,
      ipa: (detail && detail[0]) || (entry && entry[0]) || (rich && rich.ipa) || '',
      def: (detail && detail[3]) || (rich && rich.def) || (entry && entry[1]) || (derived && derived[1]) || '',
      rich: !!rich
    };
  }

  window.MOJ_WORDS = {
    analyze: analyze,
    peek: peek,
    focusInput: function () { if (els.input) els.input.focus(); },
    current: function () { return { mode: mode }; },
    readTextFile: extractWordsText
  };
}());
