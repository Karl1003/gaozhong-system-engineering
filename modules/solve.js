/* 巧传成范 · 解题台模块
 * 本地规则拆解：题型识别 → 条件/目标抽取 → 方法链 → 公式候选 → 考场书写骨架。
 * 不调用云端模型，不上传题面；图片只做本地预览，文字请以题面框为准。
 */
(function () {
  'use strict';

  var DATA = window.MOJU_SOLVER_DATA;
  if (!DATA || !Array.isArray(DATA.types)) return;

  var TYPES = DATA.types;
  var REACTIONS = DATA.reactions || [];
  var SUBJECTS = {
    math: { label: '数学', cat: 'math' },
    physics: { label: '物理', cat: 'physics' },
    chem: { label: '化学', cat: 'chem' },
    biology: { label: '生物', cat: 'bio' },
    chinese: { label: '语文', cat: 'chinese' },
    english: { label: '英语', cat: 'english' }
  };
  var state = { analysis: null, fileName: '', objectUrl: '', previewKind: '', paper: [], paperIndex: 0 };
  var els = {};
  var ready = false;
  var draftTimer = null;
  var TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|log|tex|html|htm|xml)$/i;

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
  function normal(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  }
  function clip(text, max) {
    var value = normal(text);
    return value.length > max ? value.slice(0, max - 1) + '…' : value;
  }
  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }
  function toast(message) {
    if (window.MOJ_APP && typeof window.MOJ_APP.toast === 'function') window.MOJ_APP.toast(message);
  }
  function storeGet(key, fallback) {
    if (!window.MOJ_APP || !window.MOJ_APP.store) return fallback;
    return window.MOJ_APP.store.get(key, fallback);
  }
  function storeSet(key, value) {
    if (window.MOJ_APP && window.MOJ_APP.store) window.MOJ_APP.store.set(key, value);
  }
  function formulaCatalog() {
    if (window.MOJ_APP && typeof window.MOJ_APP.formulas === 'function') return window.MOJ_APP.formulas();
    if (window.MOJ_FORMULA_CATALOG && typeof window.MOJ_FORMULA_CATALOG.list === 'function') return window.MOJ_FORMULA_CATALOG.list();
    return [];
  }

  /* ---------- 判断层 ---------- */
  function detectSubject(text) {
    var scores = { math: 0, physics: 0, chem: 0, biology: 0, chinese: 0, english: 0 };
    Object.keys(DATA.subjectWords || {}).forEach(function (key) {
      (DATA.subjectWords[key] || []).forEach(function (word) {
        if (text.indexOf(word) !== -1) scores[key] += Math.min(5, word.length);
      });
    });
    if (/函数\s*\(|f\(x\)|x²|x\^2|方程|数列|向量/.test(text)) scores.math += 2;
    if (/钠|钾|锂|Cl₂|H₂O|MnO₄|离子方程式|化学方程式|pH/.test(text)) scores.chem += 2;
    if (/受\s*力|加速|速度|位移|电路|电场|磁场/.test(text)) scores.physics += 2;
    if (/细胞|光合|呼吸作用|酶|基因|遗传|性状|染色体|主动运输|免疫|生态|种群|群落|神经|激素/.test(text)) scores.biology += 3;
    if (/语文作文|议论文|记叙文|材料作文|命题作文|话题作文|立意|审题|自拟标题|不少于800字|不得套作/.test(text)) scores.chinese += 5;
    if (/读后续写|所给段落开头语|续写两段|假定你是李华|词数\s*\d|应用文|建议信|邀请信|感谢信|道歉信|申请信|祝贺信|英文信|英语作文|paragraph\s*\d/i.test(text)) scores.english += 5;
    var best = '综合';
    var max = 0;
    Object.keys(scores).forEach(function (key) {
      if (scores[key] > max) { max = scores[key]; best = key; }
    });
    return max >= 2 ? best : '综合';
  }

  function typeScore(type, text, subject) {
    if (type.subject !== '综合' && subject !== '综合' && type.subject !== subject) return -1;
    var hits = 0;
    (type.triggers || []).forEach(function (term) {
      if (text.indexOf(term) !== -1) hits += 1;
    });
    if (!hits) return -1;
    var score = type.subject === subject ? 2 : 0;
    (type.triggers || []).forEach(function (term) {
      if (text.indexOf(term) !== -1) score += Math.min(6, Math.max(2, term.length));
    });
    return score;
  }

  function detectType(text, subject) {
    var picked = null;
    var best = -1;
    TYPES.forEach(function (type) {
      var score = typeScore(type, text, subject);
      if (score > best) { best = score; picked = type; }
    });
    if (!picked || best <= 0) {
      for (var i = 0; i < TYPES.length; i += 1) {
        if (TYPES[i].id === 'generic') return TYPES[i];
      }
    }
    return picked || TYPES[0];
  }

  function detectReaction(text) {
    var picked = null;
    var best = 0;
    REACTIONS.forEach(function (item) {
      var score = 0;
      if (text.indexOf(item.name) !== -1) score += 5;
      (item.triggers || []).forEach(function (term) {
        if (text.indexOf(term) !== -1) score += Math.min(6, Math.max(2, term.length));
      });
      if (score > best) { best = score; picked = item; }
    });
    return best >= 3 ? picked : null;
  }

  function detectDifficulty(text) {
    var compact = normal(text);
    var hard = /证明|恒成立|讨论|分类|压轴|任意|存在|综合/.test(compact);
    if (compact.length > 180 || (hard && compact.length > 80)) return '综合';
    if (compact.length > 70 || hard) return '中档';
    return '基础';
  }

  function splitClauses(text) {
    return String(text || '')
      .replace(/\r/g, '')
      .split(/[。；;\n]+/)
      .map(function (item) { return normal(item); })
      .filter(function (item) { return item.length > 0; });
  }

  function extractParts(text) {
    var goalMatch = text.match(/(?:求|证明|判断|计算|写出|指出|说明|比较|画出|确定|解出|分析)([\s\S]*)/);
    var goal = '';
    var before = text;
    if (goalMatch && goalMatch.index >= 0) {
      goal = normal(goalMatch[0]);
      before = text.slice(0, goalMatch.index);
    }
    var givens = splitClauses(before).filter(function (item) {
      return item.length >= 4 && !/^解$/.test(item);
    });
    if (!givens.length) {
      givens = splitClauses(text).filter(function (item) { return item.length >= 8; });
    }
    givens = givens.slice(0, 4).map(function (item) { return clip(item, 110); });
    return {
      givens: givens,
      goal: goal ? clip(goal, 140) : '',
      missingGoal: !goal
    };
  }

  /* ---------- 写作题：审题、立意与提纲 ---------- */
  var CN_THEMES = [
    {
      keys: ['成长', '长大', '改变', '蜕变', '磨炼', '锻炼', '坚持', '极致', '无人看见', '沉淀', '积累'],
      label: '成长与坚持', noun: '成长',
      claim: '真正的成长，不是在聚光灯下被看见，而是在无人看见处仍把一件事做到极致。',
      question: '当努力暂时无人看见，人为什么还要坚持？',
      title: ['《在无人看见处，把一件事做到极致》', '《成长，是一场安静的坚持》', '《被看见之前》'],
      p1: '界定：成长不是名次与掌声的累积，而是无人监督时仍能自我要求。',
      p2: '追问：为什么“被看见”会诱惑人转向表演？因为外部评价来得快，而内在标准建立得慢。',
      p3: '落点：把标准放回事情本身；每天多做一步、多查一遍，成长才有可累积的证据。'
    },
    {
      keys: ['选择', '担当', '责任', '取舍', '勇气', '承担', '青年', '时代'],
      label: '选择与担当', noun: '选择',
      claim: '真正的选择，不是挑一条更轻松的路，而是愿意为选择之后的结果负责。',
      question: '当个人利益与公共责任冲突时，青年应当如何取舍？',
      title: ['《选择之后，才是担当》', '《把责任写进选择里》', '《难走的那条路》'],
      p1: '界定：选择不是一时偏好，而是对后果的预先承担。',
      p2: '追问：为什么难的是“之后”？因为选择的那一刻只看得到自由，之后才看见代价。',
      p3: '落点：把担当拆成可执行的动作——说清楚、做到底、不推诿。'
    },
    {
      keys: ['科技', '人工智能', 'AI', '算法', '技术', '数字', '机器', '创新'],
      label: '科技与人文', noun: '技术',
      claim: '技术让生活更快，但技术不能替人回答“为什么值得”。',
      question: '当技术能替代越来越多工作时，人的不可替代性在哪里？',
      title: ['《让技术回到人身边》', '《快时代里的慢判断》', '《工具之上》'],
      p1: '界定：技术是工具，不是目的；效率之外还有判断、伦理与温度。',
      p2: '追问：为什么“更快”不等于“更好”？因为速度会压缩反思，便利会悄悄替代选择。',
      p3: '落点：在具体场景里保留人的复核——谁受影响、谁有权说不、失败了谁负责。'
    },
    {
      keys: ['传统', '文化', '传承', '创新', '古老', '现代', '守正', '非遗'],
      label: '传统与创新', noun: '传统',
      claim: '传统不是用来供奉的旧物，而是要在当代生活里继续被使用、被解释。',
      question: '传统如何在不失去自身的前提下进入现代生活？',
      title: ['《让传统活在今天》', '《守正，才有真正的创新》', '《旧物新用》'],
      p1: '界定：传承不是原样封存，而是把核心精神翻译成当代语言。',
      p2: '追问：为什么“原样不动”反而会死亡？因为脱离使用场景的传统只剩展柜。',
      p3: '落点：找到一个今天仍有人需要的使用场景，让传统先有用，再谈美。'
    },
    {
      keys: ['平凡', '普通', '伟大', '微光', '小人物', '岗位', '劳动', '工匠'],
      label: '平凡与伟大', noun: '平凡',
      claim: '伟大并不远离平凡，它只是把平凡的事重复到别人不愿重复的程度。',
      question: '普通人的日常劳动，凭什么值得被认真对待？',
      title: ['《平凡处的重量》', '《把普通做到不普通》', '《微光成炬》'],
      p1: '界定：平凡不是没有价值，而是价值不被聚光灯照亮。',
      p2: '追问：为什么我们容易只看见结果？因为结果可见，过程漫长且不被记录。',
      p3: '落点：尊重具体劳动——把一件事做准、做久、做出可检验的标准。'
    },
    {
      keys: ['自我', '他人', '共情', '理解', '尊重', '边界', '善良', '互助', '合作'],
      label: '自我与他人', noun: '共情',
      claim: '真正的共情不是替别人做决定，而是先承认对方有自己的处境与边界。',
      question: '在帮助他人时，如何避免把善意变成越界？',
      title: ['《善意也要有边界》', '《先理解，再帮助》', '《站在对方的位置上》'],
      p1: '界定：共情是理解处境，不是接管选择。',
      p2: '追问：为什么善意会越界？因为帮助者常把自己的经验当成唯一答案。',
      p3: '落点：先问“你需要什么”，再给“我能做什么”；把决定权还给对方。'
    },
    {
      keys: ['挫折', '失败', '困境', '重建', '恢复', '跌倒', '低谷', '韧性'],
      label: '挫折与重建', noun: '挫折',
      claim: '挫折本身不产生意义，人对挫折的回应才产生意义。',
      question: '失败之后，人靠什么重新建立行动的秩序？',
      title: ['《跌倒之后，先做什么》', '《把失败拆小》', '《重建的起点》'],
      p1: '界定：重建不是假装没发生，而是承认损失后重新安排下一步。',
      p2: '追问：为什么“振作起来”常常无效？因为它只给情绪口号，没给行动顺序。',
      p3: '落点：把大失败拆成可完成的小动作——先恢复作息，再复盘一处，再试一次。'
    },
    {
      keys: ['语言', '表达', '沟通', '倾听', '说话', '文字', '阅读', '写作', '母语'],
      label: '语言与表达', noun: '表达',
      claim: '表达的价值不在说得多，而在让对方准确接住你的意思。',
      question: '在信息过载的时代，怎样让一句话真正抵达对方？',
      title: ['《让一句话抵达》', '《表达的分寸》', '《先听懂，再说清》'],
      p1: '界定：表达不是宣泄，而是把想法组织成对方能重建的结构。',
      p2: '追问：为什么越说越多反而越不清楚？因为信息没有层级，听者无法判断重点。',
      p3: '落点：先说结论，再给理由，最后说请求；删掉不能推动理解的句子。'
    }
  ];

  function matchTheme(text) {
    var best = null;
    var bestScore = 0;
    CN_THEMES.forEach(function (theme) {
      var score = 0;
      theme.keys.forEach(function (key) {
        if (text.indexOf(key) !== -1) score += Math.min(4, key.length);
      });
      if (score > bestScore) { bestScore = score; best = theme; }
    });
    return bestScore >= 2 ? best : null;
  }

  function writingSentences(text) {
    return String(text || '')
      .replace(/\r/g, '')
      .split(/[。；;!?！？\n]+/)
      .map(function (item) { return normal(item); })
      .filter(function (item) { return item.length >= 6; });
  }

  function writingFacts(text, limit) {
    var sentences = writingSentences(text);
    var picked = sentences.filter(function (item) {
      return /材料|有人说|请|写|不少于|自拟|不得|结合|假定|来信|词数|续写|段首|paragraph|要求/i.test(item);
    });
    if (!picked.length) picked = sentences;
    return picked.slice(0, limit || 3).map(function (item) { return clip(item, 96); });
  }

  function buildCnPlan(text, type) {
    var genre = /记叙文/.test(text) ? '记叙文' : '议论文';
    var theme = matchTheme(text);
    var facts = writingFacts(text, 3);
    var goal = theme
      ? '写一篇' + genre + '，中心落在「' + theme.label + '」'
      : '写一篇' + genre + '；材料未命中主题词，先补一句带判断的中心句';
    var directions = theme ? [
      '先排除误读：' + theme.noun + '不是……，而是……；用一组对照把概念边界划清。',
      '再追问原因：' + theme.question + '把材料中的矛盾放到现实语境里回答。',
      '最后落到动作：个人 / 学校 / 社会分别能做什么；至少给一个可执行、可检验的做法。'
    ] : [
      '先圈出材料中反复出现的词，把它替换成具体对象，再写一句“谁应该怎样”的判断。',
      '找出材料中的对立面：一方看重什么，另一方担心什么；立意要能同时回应两边。',
      '把中心句拆成三个分论点：是什么、为什么、怎么办；每个分论点只承担一个功能。'
    ];
    var outline = genre === '记叙文' ? [
      { title: '起因', body: '承接材料场景，写人物处境与一个具体愿望；不要先讲道理。' },
      { title: '发展', body: '写人物第一次行动与阻碍；用动作和细节，不用“他很努力”。' },
      { title: '转折', body: '让选择发生：人物在代价面前做出取舍；转折必须由前文伏笔自然引出。' },
      { title: '结局', body: '写选择之后的结果与变化；回扣标题意象，不喊口号。' }
    ] : [
      { title: '标题', body: theme ? theme.title[0] + ' / ' + theme.title[1] : '用中心判断或核心意象拟题；标题要能单独成立。' },
      { title: '开头', body: theme ? '由材料中的场景切入，第二句亮出：' + theme.claim : '由材料矛盾切入，第二句写一句“对象 + 判断 + 限定”的中心句。' },
      { title: '分论点一', body: theme ? theme.p1 : '是什么：先界定核心概念，排除常见误读。' },
      { title: '分论点二', body: theme ? theme.p2 : '为什么：追问原因与后果，把材料矛盾放进现实语境。' },
      { title: '分论点三', body: theme ? theme.p3 : '怎么办：给出两到三个可执行的动作，落到个人 / 学校 / 社会。' },
      { title: '结尾', body: theme ? '回到标题与开头，把「' + theme.noun + '」推进一层；用一句可记住的判断收束。' : '回到标题与开头，把中心判断推进一层；不重复开头原句。' }
    ];
    var openings = theme ? [
      '材料中“' + (theme.keys[0] || theme.noun) + '”的场景，让我想到一个更值得追问的问题：' + theme.question,
      '人们常把' + theme.noun + '理解为……；但材料提醒我们，真正的' + theme.noun + '是……。'
    ] : [
      '材料中的矛盾并不抽象：它发生在每一个需要做选择的日常时刻。',
      '我不想急着赞美材料中的做法，而想先问：它成立的前提是什么？'
    ];
    var closings = theme ? [
      '愿我们都能在无人看见处守住标准，让' + theme.noun + '有可累积的证据。',
      '当' + theme.noun + '不再依赖掌声，我们才真正拥有了它。'
    ] : [
      '回到开头那个问题：如果我们不这样做，代价由谁承担？',
      '把判断写进行动，再把行动交给时间检验。'
    ];
    return {
      kind: 'cnEssay',
      genreLabel: genre,
      taskShort: genre + ' · ' + (theme ? theme.label : '待定立意'),
      goal: goal,
      facts: facts.length ? facts : ['材料未拆出独立条件；先圈出文体、字数、标题与核心矛盾。'],
      directions: directions,
      outline: outline,
      openings: openings,
      closings: closings,
      checks: ['标题是否含判断', '中心句能否一句话复述', '三个分论点是否互相独立', '每个论据是否回扣分论点', '字数 / 文体 / 卷面'],
      source: '依据站内「写作逻辑」六工序：选择、位体、布局、脉注、举要、验效。'
    };
  }

  function buildContinuationPlan(text) {
    var p1 = '';
    var p2 = '';
    var m1 = text.match(/Paragraph\s*1\s*[:：]\s*([\s\S]*?)(?=Paragraph\s*2|Para\s*2|$)/i);
    var m2 = text.match(/Paragraph\s*2\s*[:：]\s*([\s\S]*)$/i);
    if (m1) p1 = clip(m1[1], 180);
    if (m2) p2 = clip(m2[1], 180);
    var before = text.split(/Paragraph\s*1/i)[0];
    var setting = '';
    if (/run|race|marathon|charity/i.test(text)) setting = '跑步 / 比赛场景';
    else if (/rescue|storm|flood|fire|accident/i.test(text)) setting = '救援 / 意外场景';
    else if (/contest|competition|stage|speech/i.test(text)) setting = '比赛 / 舞台场景';
    else if (/lost|missing|find|search/i.test(text)) setting = '寻找 / 失散场景';
    var facts = [];
    if (before) facts.push(clip(before, 130));
    if (p1) facts.push('Para 1 段首句：' + p1);
    if (p2) facts.push('Para 2 段首句：' + p2);
    if (!facts.length) facts = writingFacts(text, 3);
    return {
      kind: 'continuation',
      genreLabel: '读后续写',
      taskShort: '两段续写' + (setting ? ' · ' + setting : ''),
      goal: '续写两段（约 150–160 词），承接两个段首句，闭合人物弧光',
      facts: facts,
      directions: [
        'Para 1 第一句必须接住段首句里的声音 / 动作 / 目光；先写主角的第一反应，不急着解决。',
        '中段用“动作 → 反应 → 细节 → 情绪”推进；至少三个连续动作，安排一个感官细节。',
        'Para 2 解决冲突并回扣伏笔；主题落在“不放弃 / 互助 / 成长”，用画面收束，不喊口号。'
      ],
      outline: [
        { title: 'Para 1 · 接', body: '抄写段首句，紧接一个人物动作或感官细节；让读者立刻知道谁在场、发生了什么。' },
        { title: 'Para 1 · 推', body: '写阻碍与第一次反应；用三个连续动作推进，插入一句短对话或心理闪回。' },
        { title: 'Para 1 · 留', body: '留下一个小转折或悬念，自然推向 Para 2 段首句；不提前解决。' },
        { title: 'Para 2 · 应', body: '抄写段首句，回应冲突；写选择、行动与结果，保持人物性格前后一致。' },
        { title: 'Para 2 · 收', body: '用画面或回扣伏笔收束；点出主题但不喊口号，不新增突兀人物。' },
        { title: '通读', body: '检查时态、人称、两段长度与段首句衔接；每段约 70–90 词。' }
      ],
      openings: p1 ? ['段首句原文：' + p1] : ['先抄写题目给出的段首句；不要改写，也不要另起场景。'],
      closings: p2 ? ['段首句原文：' + p2] : ['用动作、环境或对话收束，回扣原文伏笔。'],
      phrases: [
        '动作链：bit her lip → wiped her eyes → forced one leg forward',
        'Show, don’t tell：不写 she was tired，写 her legs felt like lead / her breath came in short bursts',
        '独立主格：his T-shirt soaked with sweat, he...',
        '回扣伏笔：the words on her bib / the promise to the children'
      ],
      checks: ['段首句是否原样承接', '是否新增未铺垫人物', '两段是否均衡', '时态与人称是否一致', '结尾是否回扣伏笔'],
      source: '依据站内「写作逻辑」叙事四格：起因 → 发展 → 转折 → 结局；并参考读后续写评分四要素。'
    };
  }

  function detectAppGenre(text) {
    var genres = DATA.appGenres || {};
    var picked = genres.general || null;
    var best = 0;
    Object.keys(genres).forEach(function (key) {
      var genre = genres[key];
      if (!genre || key === 'general') return;
      var score = 0;
      if (text.indexOf(genre.name) !== -1) score += 8;
      (genre.aliases || []).forEach(function (alias) {
        if (text.toLowerCase().indexOf(String(alias).toLowerCase()) !== -1) score += 3;
      });
      if (score > best) { best = score; picked = genre; }
    });
    return picked;
  }

  function buildApplicationPlan(text) {
    var genre = detectAppGenre(text);
    var senderMatch = text.match(/假定你是\s*([^，。,\.]+)/);
    var recipientMatch = text.match(/(?:你的?|一位|英国|美国|澳大利亚)?(?:英国|美国|澳大利亚|加拿大)?朋友\s*([A-Za-z][A-Za-z. ]{1,24})/)
      || text.match(/(?:给|写给|回复|邀请)\s*(?:外教|英语老师|老师|朋友|同学|教授|先生|女士)?\s*([A-Za-z][A-Za-z. ]{1,24})/);
    var wordMatch = text.match(/词数\s*[约]?\s*(\d{2,3})/);
    var facts = writingFacts(text, 3);
    if (senderMatch) facts.unshift('写信人：' + clip(senderMatch[1], 24));
    if (recipientMatch) facts.push('对象：' + clip(recipientMatch[1], 24));
    if (wordMatch && !facts.some(function (item) { return /词数/.test(item); })) {
      facts.push('词数：约 ' + wordMatch[1] + ' 词');
    }
    facts = facts.filter(function (item, index, arr) {
      return arr.findIndex(function (other) { return other.replace(/\s+/g, '') === item.replace(/\s+/g, ''); }) === index;
    });
    return {
      kind: 'application',
      genreLabel: genre.name,
      taskShort: genre.name + (wordMatch ? ' · 约 ' + wordMatch[1] + ' 词' : ''),
      goal: '写一封' + genre.name + (wordMatch ? '（约 ' + wordMatch[1] + ' 词）' : ''),
      facts: facts,
      directions: [
        '先定文体与对象：' + genre.format + '。',
        '把题目要求拆成 3–5 条要点，逐条落段；每条至少一句，不合并漏项。',
        '全文只安排一处高级结构（非限定从句 / 形式宾语 / 虚拟 / 强调句），其余求准。'
      ],
      outline: genre.moves.map(function (move, index) {
        return { title: '要点 ' + (index + 1), body: move };
      }),
      openings: [genre.open],
      closings: [genre.close],
      format: genre.format,
      sign: genre.sign,
      tips: genre.tips,
      checks: ['文体格式是否正确', '称呼与落款是否匹配', '要点是否齐全', '语气是否贴合对象', '词数是否达标'],
      source: '依据站内「写作逻辑」应用文骨架：对象 / 目的 → 格式 → 事项 → 请求 → 落款；并参考应用文八大文体范文精析。'
    };
  }

  function buildWritingPlan(text, type) {
    if (!type || !type.writing) return null;
    if (type.writing.kind === 'cnEssay') return buildCnPlan(text, type);
    if (type.writing.kind === 'continuation') return buildContinuationPlan(text);
    if (type.writing.kind === 'application') return buildApplicationPlan(text);
    return null;
  }


  var FEATURE_METHODS = [
    { re: /区间|端点|最值|最大值|最小值/, name: '区间意识', action: '把端点、顶点和对称轴放在同一条数轴上比较，先确认端点能否取到。' },
    { re: /参数|恒成立|任意|存在/, name: '参数处理', action: '能分离就先分离参数；不能分离时按参数临界值分类，逐段写结论。' },
    { re: /图像|图象|交点|零点|切线/, name: '数形结合', action: '先画草图，把代数条件翻译成交点、距离、斜率或面积。' },
    { re: /证明|求证|判断/, name: '证明链', action: '从结论倒推需要的中间量，每一步写出依据，避免只写结果。' },
    { re: /分类|讨论|不同情况/, name: '分类讨论', action: '先定分类标准，再逐类讨论，最后合并并检查边界。' }
  ];

  function refineMethods(type, text) {
    var list = (type.methods || []).slice(0, 4);
    FEATURE_METHODS.forEach(function (method) {
      if (!method.re.test(text)) return;
      var exists = list.some(function (item) { return item.name === method.name; });
      if (!exists) list.push({ name: method.name, action: method.action });
    });
    return list.slice(0, 6);
  }

  /* ---------- 公式匹配 ---------- */
  function formulaScore(item, type, subject) {
    if (subject !== '综合' && SUBJECTS[subject] && item.cat !== SUBJECTS[subject].cat) return -1;
    var score = item.cat === (SUBJECTS[subject] && SUBJECTS[subject].cat) ? 3 : 0;
    if (type.formulaTopics && type.formulaTopics.indexOf(item.topic) !== -1) score += 7;
    (type.formulaTerms || []).forEach(function (term) {
      if ((item.name || '').indexOf(term) !== -1) score += 6;
      if ((item.topic || '').indexOf(term) !== -1) score += 3;
      if ((item.desc || '').indexOf(term) !== -1) score += 2;
      if ((item.formula || '').indexOf(term) !== -1) score += 1;
    });
    return score;
  }

  function matchFormulas(type, subject, text) {
    if (type.formulaSkip) return [];
    var list = formulaCatalog();
    if (!list.length) return [];
    var scored = [];
    list.forEach(function (item) {
      var score = formulaScore(item, type, subject);
      if (score > 3) scored.push({ item: item, score: score });
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.item.name).localeCompare(String(b.item.name));
    });
    var picked = scored.slice(0, 6).map(function (entry) { return entry.item; });
    if (!picked.length && subject !== '综合' && SUBJECTS[subject]) {
      picked = list.filter(function (item) { return item.cat === SUBJECTS[subject].cat; }).slice(0, 4);
    }
    return picked;
  }

  function extractExpression(text) {
    var match = text.match(/(?:f\s*\(x\)|y)\s*=\s*([^，。；\n]+)/i);
    if (!match) return '';
    var expr = match[1]
      .replace(/[−–]/g, '-')
      .replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/√/g, 'sqrt').replace(/π/g, 'pi')
      .replace(/·/g, '*')
      .replace(/\s+/g, '')
      .replace(/[，,].*$/, '');
    var letters = expr.replace(/(?:sin|cos|tan|asin|acos|atan|sqrt|cbrt|exp|ln|log|abs)\b/g, '');
    if (/[A-Za-z]/.test(letters.replace(/x|pi/g, ''))) return '';
    if (!/^[0-9A-Za-z+\-*/^()., ]+$/.test(expr)) return '';
    return expr.length > 1 && expr.length < 80 ? expr : '';
  }

  function extractTrialExpression(text) {
    var match = text.match(/(?:f\s*\(x\)|y)\s*=\s*([^，。；\n]+)/i);
    if (!match) return null;
    var expr = match[1]
      .replace(/[−–]/g, '-')
      .replace(/²/g, '^2').replace(/³/g, '^3')
      .replace(/√/g, 'sqrt').replace(/π/g, 'pi')
      .replace(/·/g, '*')
      .replace(/\s+/g, '')
      .replace(/[，,].*$/, '');
    if (expr.length < 2 || expr.length > 80) return null;
    if (extractExpression(text)) return null;
    var stripped = expr.replace(/(?:sin|cos|tan|asin|acos|atan|sqrt|cbrt|exp|ln|log|abs|pi)/gi, '');
    var param = stripped.match(/[a-wy]/i);
    if (!param) return null;
    var name = param[0];
    if (name.toLowerCase() === 'e') return null;
    var trial = expr
      .replace(new RegExp('(\\d)' + name, 'g'), '$1*1')
      .replace(new RegExp(name + '(?=[A-Za-z])', 'g'), '1*')
      .replace(new RegExp(name, 'g'), '1')
      .replace(/(\d)([a-z])/g, '$1*$2');
    var leftovers = trial.replace(/(?:sin|cos|tan|asin|acos|atan|sqrt|cbrt|exp|ln|log|abs|pi)/gi, '').replace(/x|e/g, '');
    if (/[A-Za-z]/.test(leftovers)) return null;
    if (!/^[0-9A-Za-z+\-*/^()., ]+$/.test(trial)) return null;
    return { expr: trial, param: name };
  }

  function analyzeText(text) {
    var clean = normal(text);
    var subjectKey = detectSubject(clean);
    var subject = subjectKey === '综合' ? '综合' : SUBJECTS[subjectKey].label;
    var type = detectType(clean, subjectKey);
    var writing = buildWritingPlan(clean, type);
    var reaction = detectReaction(clean);
    var parts = extractParts(clean);
    if (writing) {
      parts = { givens: writing.facts, goal: writing.goal, missingGoal: false };
    }
    var formulas = writing ? [] : matchFormulas(type, subjectKey, clean);
    var expr = writing ? '' : extractExpression(clean);
    var trial = writing ? null : extractTrialExpression(clean);
    var sample = null;
    (DATA.samples || []).forEach(function (item) {
      if (!sample && normal(item.text) === clean) sample = item;
    });
    var hitTerms = [];
    (type.triggers || []).forEach(function (term) {
      if (clean.indexOf(term) !== -1) hitTerms.push(term);
    });
    var hits = hitTerms.filter(function (term) {
      return !hitTerms.some(function (other) {
        return other !== term && other.length > term.length && other.indexOf(term) !== -1;
      });
    }).length;
    return {
      text: clean,
      subject: subject,
      subjectKey: subjectKey,
      type: type,
      writing: writing,
      methods: refineMethods(type, clean),
      reaction: reaction,
      givens: parts.givens,
      goal: parts.goal,
      missingGoal: parts.missingGoal,
      formulas: formulas,
      expression: expr,
      trialExpression: trial ? trial.expr : '',
      trialParam: trial ? trial.param : '',
      sample: sample,
      hits: hits,
      difficulty: detectDifficulty(clean),
      charCount: clean.length,
      copyText: buildCopyText({
        text: clean, subject: subject, type: type, goal: parts.goal, missingGoal: parts.missingGoal, writing: writing
      })
    };
  }

  function buildCopyText(base) {
    var exam = base.type.exam || {};
    var lines = ['【题目】', base.text, '', '【学科】' + base.subject, '【题型】' + base.type.label, '【建议用时】' + (exam.time || '按题量分配'), '', '【应试书写】', exam.opening || '解：'];
    (exam.steps || []).forEach(function (step, index) {
      lines.push('（' + (index + 1) + '）' + step);
    });
    if (exam.scoring && exam.scoring.length) lines.push('', '【评分点】' + exam.scoring.join('；'));
    if (exam.pitfalls && exam.pitfalls.length) lines.push('【易错点】' + exam.pitfalls.join('；'));
    if (base.writing) {
      lines.push('', '【写作建议】', base.writing.goal || '');
      (base.writing.directions || []).forEach(function (item, index) {
        lines.push('方向' + (index + 1) + '：' + item);
      });
      lines.push('', '【写作提纲】');
      (base.writing.outline || []).forEach(function (item, index) {
        lines.push('（' + (index + 1) + '）' + item.title + '：' + item.body);
      });
      if (base.writing.checks && base.writing.checks.length) lines.push('', '【交卷前检查】' + base.writing.checks.join('；'));
      lines.push('', '【说明】提纲依据站内「写作逻辑」六工序生成；具体材料、论据与语言仍需按原题填写。');
    } else {
      lines.push('', '【说明】这是按题型整理的考场书写骨架，具体数值与取等条件需按原题代入核验。');
    }
    return lines.join('\n');
  }

  /* ---------- 渲染层 ---------- */
  function snapshotItem(label, value, tone) {
    return '<div class="solve-snapshot-item' + (tone ? ' is-' + tone : '') + '"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }

  function splitPaper(text) {
    var source = String(text || '').replace(/\r\n?/g, '\n');
    var lines = source.split('\n');
    var marks = [];
    var questionRe = /^\s*(?:第\s*)?([一二三四五六七八九十百]+|\d{1,3})\s*(?:题|[、.．)）])\s*(.*)$/;
    lines.forEach(function (line, index) {
      var match = line.match(questionRe);
      if (match) marks.push({ index: index, mark: match[1], body: match[2] || '' });
    });
    if (marks.length < 2) return null;
    var shared = lines.slice(0, marks[0].index).join('\n').trim();
    var questions = [];
    marks.forEach(function (mark, index) {
      var end = index + 1 < marks.length ? marks[index + 1].index : lines.length;
      var block = lines.slice(mark.index, end).join('\n').trim();
      var body = block.replace(/^\s*(?:第\s*)?(?:[一二三四五六七八九十百]+|\d{1,3})\s*(?:题|[、.．)）])\s*/, '').trim();
      if (body.length < 4) return;
      questions.push({
        label: '第' + (questions.length + 1) + '题',
        mark: mark.mark,
        text: body
      });
    });
    if (questions.length < 2) return null;
    return { shared: shared, questions: questions };
  }

  function renderPaper() {
    if (!els.paper || !els.paperList) return;
    var list = state.paper || [];
    if (list.length < 2) {
      els.paper.hidden = true;
      els.paperList.innerHTML = '';
      return;
    }
    els.paper.hidden = false;
    if (els.paperMeta) els.paperMeta.textContent = list.length + ' 题 · 逐题识别';
    els.paperList.innerHTML = list.map(function (item, index) {
      var analysis = item.analysis || {};
      var typeLabel = (analysis.type && analysis.type.label) || '待识别';
      var subject = analysis.subject || '综合';
      var active = index === state.paperIndex;
      return '<button class="solve-paper-item' + (active ? ' is-active' : '') + '" type="button" data-paper-index="' + index + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        '<span class="solve-paper-no">' + esc(item.label) + '</span>' +
        '<b>' + esc(typeLabel) + '</b>' +
        '<small>' + esc(subject) + ' · ' + esc(clip(item.text, 48)) + '</small>' +
      '</button>';
    }).join('');
  }

  function selectPaper(index) {
    var item = state.paper[index];
    if (!item) return;
    state.paperIndex = index;
    state.analysis = item.analysis;
    render();
  }

  function renderSnapshot(analysis) {
    if (!els.snapshot) return;
    var writing = analysis.writing;
    els.snapshot.innerHTML =
      snapshotItem('学科', analysis.subject) +
      snapshotItem('题型', analysis.type.label) +
      snapshotItem(writing ? '文体' : '难度', writing ? writing.genreLabel : analysis.difficulty, writing ? '' : analysis.difficulty) +
      snapshotItem(writing ? '提纲' : (analysis.type.formulaSkip ? '解题资源' : '公式命中'),
        writing ? writing.outline.length + ' 步' : (analysis.type.formulaSkip ? '以方程式为主' : analysis.formulas.length + ' 条公式')) +
      '<p class="solve-snapshot-note">' + (writing
        ? '命中 ' + analysis.hits + ' 个写作特征 · ' + analysis.charCount + ' 字 · 本地规则拆解，立意与提纲需按原题核验。'
        : '命中 ' + analysis.hits + ' 个题型特征 · ' + analysis.charCount + ' 字 · 本地规则拆解，结论需回代核验。') + '</p>';
    if (els.typeBadge) els.typeBadge.textContent = analysis.type.label;
    if (els.examTime) els.examTime.textContent = (analysis.type.exam && analysis.type.exam.time) || '—';
    if (els.formulaNote) els.formulaNote.textContent = writing ? '写作题不使用公式库' : (analysis.type.formulaSkip ? '以方程式为主 · 可备查计量' : (analysis.formulas.length ? '候选 · 点击核对适用条件' : '未直接命中'));
    if (els.pathNote) els.pathNote.textContent = analysis.type.logic.length + ' 步';
  }

  function renderWorked(analysis) {
    if (!els.worked) return;
    var sample = analysis.sample;
    if (!sample || !sample.solution) {
      els.worked.hidden = true;
      els.worked.innerHTML = '';
      return;
    }
    var math = window.MOJ_APP && typeof window.MOJ_APP.math === 'function' ? window.MOJ_APP.math : esc;
    var renderText = sample.solution.math ? math : esc;
    var steps = (sample.solution.steps || []).map(function (step, index) {
      return '<li><span>' + pad2(index + 1) + '</span><p>' + renderText(step) + '</p></li>';
    }).join('');
    els.worked.hidden = false;
    els.worked.innerHTML =
      '<div class="solve-worked-head"><div><span class="solve-worked-kicker">示例参考解</span><h3>' +
        esc(sample.label) + '</h3></div><span class="pill solve-local-pill">本地示例</span></div>' +
      '<p class="solve-worked-answer"><span>答案</span><span class="solve-worked-answer-text">' + renderText(sample.solution.answer) + '</span></p>' +
      '<ol class="solve-worked-steps">' + steps + '</ol>' +
      '<p class="solve-worked-note">这是示例题的实际解法，用来对照“拆解”和“考场书写”；换成你自己的题面时，路径与公式仍按规则匹配。</p>';
  }

  function renderFacts(analysis) {
    if (!els.givens) return;
    var facts = analysis.givens.map(function (fact, index) {
      return '<div class="solve-fact"><span class="solve-fact-key">已知 ' + pad2(index + 1) + '</span><p>' + esc(fact) + '</p></div>';
    }).join('');
    if (!facts) facts = '<div class="solve-fact is-muted"><span class="solve-fact-key">题面</span><p>没有拆出独立条件；可以在题干里补全“已知……”。</p></div>';
    facts += '<div class="solve-fact solve-fact-goal"><span class="solve-fact-key">目标</span><p>' +
      (analysis.goal ? esc(analysis.goal) : '题面没有明确的“求 / 证明”目标；先补一句目标，路径会更准确。') + '</p></div>';
    els.givens.innerHTML = facts;
  }

  function renderWriting(analysis) {
    if (!els.writingBlock) return;
    var plan = analysis.writing;
    if (!plan) {
      els.writingBlock.hidden = true;
      els.writing.innerHTML = '';
      return;
    }
    els.writingBlock.hidden = false;
    var dirs = (plan.directions || []).map(function (item, index) {
      return '<div class="writing-dir"><span>' + pad2(index + 1) + '</span><p>' + esc(item) + '</p></div>';
    }).join('');
    var outline = (plan.outline || []).map(function (item, index) {
      return '<div class="writing-step"><span>' + pad2(index + 1) + '</span><div><b>' + esc(item.title) + '</b><p>' + esc(item.body) + '</p></div></div>';
    }).join('');
    var openings = (plan.openings || []).map(function (item) {
      return '<div class="writing-sentence"><span>开头</span><p>' + esc(item) + '</p></div>';
    }).join('');
    var closings = (plan.closings || []).map(function (item) {
      return '<div class="writing-sentence"><span>结尾</span><p>' + esc(item) + '</p></div>';
    }).join('');
    var checks = (plan.checks || []).map(function (item) { return '<span class="writing-check">' + esc(item) + '</span>'; }).join('');
    var tips = (plan.tips || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
    var phrases = (plan.phrases || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
    var format = plan.format ? '<div class="writing-format"><span>格式</span><p>' + esc(plan.format) + '</p></div>' : '';
    var sign = plan.sign ? '<div class="writing-sign">落款：' + esc(plan.sign) + ' Li Hua</div>' : '';
    els.writingTitle.textContent = '写作建议 · ' + plan.genreLabel;
    els.writing.innerHTML =
      '<p class="writing-goal">' + esc(plan.goal) + '</p>' +
      (plan.facts && plan.facts.length ? '<div class="writing-facts">' + plan.facts.map(function (fact, index) {
        return '<div><span>题意 ' + pad2(index + 1) + '</span><p>' + esc(fact) + '</p></div>';
      }).join('') + '</div>' : '') +
      format +
      (dirs ? '<div class="writing-section"><h4>立意 / 方向</h4><div class="writing-dirs">' + dirs + '</div></div>' : '') +
      (outline ? '<div class="writing-section"><h4>写作提纲</h4><div class="writing-outline">' + outline + '</div></div>' : '') +
      (openings || closings ? '<div class="writing-section"><h4>可用的开头与结尾</h4><div class="writing-sentences">' + openings + closings + '</div>' + sign + '</div>' : '') +
      (phrases ? '<div class="writing-section"><h4>语言抓手</h4><ul class="writing-tips">' + phrases + '</ul></div>' : '') +
      (tips ? '<div class="writing-section"><h4>本题提醒</h4><ul class="writing-tips">' + tips + '</ul></div>' : '') +
      (checks ? '<div class="writing-check-row"><b>交卷前</b>' + checks + '</div>' : '') +
      '<p class="writing-source">' + esc(plan.source || '依据站内「写作逻辑」六工序整理。') + '</p>';
  }

  function renderPath(analysis) {
    if (!els.path) return;
    els.path.innerHTML = analysis.type.logic.map(function (step, index) {
      return '<div class="solve-path-item"><span class="solve-path-no">' + pad2(index + 1) + '</span>' +
        '<div><b>' + esc(step.title) + '</b><p>' + esc(step.body) + '</p></div></div>';
    }).join('');
  }

  function renderMethods(analysis) {
    if (!els.methods) return;
    els.methods.innerHTML = analysis.methods.map(function (method, index) {
      return '<div class="solve-method"><span class="solve-method-no">' + pad2(index + 1) + '</span>' +
        '<div><b>' + esc(method.name) + '</b><p>' + esc(method.action) + '</p></div></div>';
    }).join('');
  }

  function renderExam(analysis) {
    if (!els.exam) return;
    var exam = analysis.type.exam || {};
    var steps = (exam.steps || []).map(function (step, index) {
      return '<li><span>' + pad2(index + 1) + '</span><p>' + esc(step) + '</p></li>';
    }).join('');
    var scoring = (exam.scoring || []).map(function (item) { return '<span class="exam-score">' + esc(item) + '</span>'; }).join('');
    var pitfalls = (exam.pitfalls || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('');
    els.exam.innerHTML =
      '<div class="exam-paper-head"><div><span class="exam-kicker">卷面示范</span><b>按评分点落笔</b></div></div>' +
      '<p class="exam-opening">' + esc(exam.opening || '解：') + '</p>' +
      '<ol class="exam-steps">' + steps + '</ol>' +
      (scoring ? '<div class="exam-score-row"><span>评分点</span><div>' + scoring + '</div></div>' : '') +
      (pitfalls ? '<div class="exam-pitfall"><span>易错</span><ul>' + pitfalls + '</ul></div>' : '') +
      '<p class="exam-skeleton-note">这是按题型整理的书写骨架。原题中的数据、取等条件和分类讨论仍需逐项代入。</p>';
  }

  function renderFormulas(analysis) {
    if (!els.formulas) return;
    if (analysis.type.formulaSkip) {
      els.formulas.innerHTML = '<div class="solve-empty-inline">' + esc(analysis.type.formulaEmptyText || '本题以化学方程式和离子方程式为主，公式库可备查化学计量与反应原理。') + '</div>';
      return;
    }
    if (!analysis.formulas.length) {
      els.formulas.innerHTML = '<div class="solve-empty-inline">没有直接命中公式条目；可以按“' + esc(analysis.type.label) + '”去公式库检索。</div>';
      return;
    }
    els.formulas.innerHTML = analysis.formulas.map(function (item) {
      var formula = item.formula || '';
      var formulaHtml = window.MOJ_APP && typeof window.MOJ_APP.math === 'function'
        ? window.MOJ_APP.math(formula) : esc(formula);
      return '<button class="solve-formula-card" type="button" data-formula-name="' + esc(item.name) + '">' +
        '<span class="solve-formula-top"><b>' + esc(item.name) + '</b><em>' + esc(item.topic || '') + '</em></span>' +
        '<span class="solve-formula-code">' + formulaHtml + '</span>' +
        '<span class="solve-formula-desc">' + esc(clip(item.desc || '打开公式库核对定义与适用条件。', 68)) + '</span>' +
        '</button>';
    }).join('');
  }

  function renderTools(analysis) {
    if (!els.tools) return;
    if (analysis.writing) {
      els.tools.innerHTML =
        '<button class="btn ghost sm" type="button" data-solve-go="logic">写作逻辑</button>' +
        (analysis.writing.kind !== 'cnEssay'
          ? '<button class="btn ghost sm" type="button" data-solve-go="words">词句镜</button>'
          : '') +
        '<button class="btn ghost sm" type="button" data-solve-go="guide">使用说明</button>';
      if (els.toolCaption) {
        els.toolCaption.textContent = '回到写作逻辑检查六工序；英文词句可到「词句镜」查构词、语境与长难句。';
      }
      return;
    }
    var buttons = [
      '<button class="btn ghost sm" type="button" data-solve-go="formula" data-query="' + esc(analysis.formulas.length ? analysis.formulas[0].name : analysis.type.label) + '">公式库</button>',
      '<button class="btn ghost sm" type="button" data-solve-go="calc">计算器</button>',
      '<button class="btn ghost sm" type="button" data-solve-go="logic">逻辑与思维</button>'
    ];
    if (analysis.expression) {
      buttons.splice(1, 0, '<button class="btn ghost sm" type="button" data-solve-go="graph" data-expr="' + esc(analysis.expression) + '">画图像</button>');
    } else if (analysis.trialExpression) {
      buttons.splice(1, 0, '<button class="btn ghost sm" type="button" data-solve-go="graph" data-expr="' + esc(analysis.trialExpression) + '">画 ' + esc(analysis.trialParam) + '=1 草图</button>');
    }
    if (analysis.reaction) {
      buttons.push('<button class="btn ghost sm" type="button" data-solve-go="chem" data-reaction="' + esc(analysis.reaction.id) + '">反应类型</button>');
    }
    els.tools.innerHTML = buttons.join('');
    if (els.toolCaption) {
      var steps = [];
      steps.push(analysis.type.formulaSkip ? '方程式与公式库互查' : '公式核对条件');
      if (analysis.expression) steps.push('图像看走势');
      else if (analysis.trialExpression) steps.push('参数取 1 看草图');
      steps.push('计算器验证数值');
      if (analysis.reaction) steps.push('反应类型查同类');
      steps.push('逻辑整理证明');
      els.toolCaption.textContent = steps.join('，') + '。';
    }
  }

  function renderChemistry(analysis) {
    if (!els.chemFold) return;
    var show = analysis.subjectKey === 'chem';
    if (!show) {
      els.chemFold.hidden = true;
      return;
    }
    els.chemFold.hidden = false;
    if (!analysis.reaction) {
      if (els.chemBody) {
        els.chemBody.innerHTML = '<p class="solve-chem-empty">题面没有命中具体反应类型，可能是化学计量、平衡或有机推断。可以到反应类型图谱按反应物继续筛选。</p>' +
          '<button class="btn ghost sm" type="button" data-open-chem="1">打开反应类型图谱</button>';
      }
      return;
    }
    var reaction = analysis.reaction;
    var examples = (reaction.examples || []).slice(0, 2).map(function (example) {
      return '<div class="solve-chem-example"><code>' + esc(example.eq) + '</code><span>' + esc(example.note) + '</span></div>';
    }).join('');
    if (els.chemBody) {
      els.chemBody.innerHTML =
        '<div class="solve-chem-head"><div><span class="pill">' + esc(reaction.family) + '</span><b>' + esc(reaction.name) + '</b></div><span class="muted small">' + esc(reaction.short) + '</span></div>' +
        '<p class="solve-chem-essence">' + esc(reaction.essence) + '</p>' +
        '<div class="solve-chem-ion"><span>离子本质</span><code>' + esc(reaction.ion) + '</code></div>' +
        '<div class="solve-chem-examples">' + examples + '</div>' +
        '<div class="solve-chem-actions"><button class="btn ghost sm" type="button" data-open-chem="' + esc(reaction.id) + '">打开反应类型图谱</button></div>';
    }
  }

  function render() {
    var analysis = state.analysis;
    if (!analysis) return;
    renderSnapshot(analysis);
    renderWorked(analysis);
    renderFacts(analysis);
    renderWriting(analysis);
    renderPath(analysis);
    renderMethods(analysis);
    renderExam(analysis);
    renderFormulas(analysis);
    if (els.formulaBlock) els.formulaBlock.hidden = !!analysis.writing;
    renderTools(analysis);
    renderChemistry(analysis);
    els.empty.hidden = true;
    els.result.hidden = false;
    renderPaper();
  }

  /* ---------- 交互层 ---------- */
  function updateCount() {
    if (els.charCount) els.charCount.textContent = (els.input.value || '').length + ' 字';
  }

  function saveDraftSoon() {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(function () {
      storeSet('ut.solveDraft', (els.input.value || '').trim());
    }, 500);
  }

  function setInput(text, focus) {
    if (!els.input) return;
    els.input.value = text;
    updateCount();
    saveDraftSoon();
    if (focus) els.input.focus();
  }

  function analyze() {
    if (!els.input) return;
    var text = (els.input.value || '').trim();
    if (!text) {
      toast('先贴试卷或题目，或上传文件');
      els.input.focus();
      return;
    }
    var paper = splitPaper(text);
    if (paper) {
      var shared = paper.shared && paper.shared.length < 1200 ? paper.shared + '\n' : '';
      state.paper = paper.questions.map(function (item) {
        item.analysis = analyzeText(shared + item.text);
        return item;
      });
      state.paperIndex = 0;
      state.analysis = state.paper[0].analysis;
      storeSet('ut.solveDraft', text);
      render();
      toast('已识别 ' + state.paper.length + ' 题；点题号可逐题查看');
      return;
    }
    state.paper = [];
    state.paperIndex = 0;
    state.analysis = analyzeText(text);
    storeSet('ut.solveDraft', text);
    render();
    toast('已拆解：' + state.analysis.type.label);
  }

  function resetResult() {
    state.analysis = null;
    state.paper = [];
    state.paperIndex = 0;
    if (els.paper) { els.paper.hidden = true; if (els.paperList) els.paperList.innerHTML = ''; }
    if (els.result) els.result.hidden = true;
    if (els.empty) els.empty.hidden = false;
    if (els.chemFold) els.chemFold.hidden = true;
    if (els.writingBlock) { els.writingBlock.hidden = true; els.writing.innerHTML = ''; }
    if (els.formulaBlock) els.formulaBlock.hidden = false;
    if (els.givens) els.givens.innerHTML = '';
    if (els.path) els.path.innerHTML = '';
    if (els.methods) els.methods.innerHTML = '';
    if (els.exam) els.exam.innerHTML = '';
    if (els.formulas) els.formulas.innerHTML = '';
    if (els.tools) els.tools.innerHTML = '';
    if (els.snapshot) els.snapshot.innerHTML = '';
    if (els.worked) { els.worked.hidden = true; els.worked.innerHTML = ''; }
    if (els.typeBadge) els.typeBadge.textContent = '待识别';
    if (els.examTime) els.examTime.textContent = '—';
  }

  function clearAll() {
    setInput('', true);
    resetResult();
    removeFile();
    storeSet('ut.solveDraft', '');
  }

  function copyExam() {
    if (!state.analysis) return;
    var text = state.analysis.copyText;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('应试稿已复制'); }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'readonly');
    area.style.position = 'fixed';
    area.style.top = '-9999px';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      toast('应试稿已复制');
    } catch (error) {
      toast('复制失败，请手动选择文本');
    }
    document.body.removeChild(area);
  }

  function navigate(tool, options) {
    options = options || {};
    var ok = false;
    if (window.MOJ_APP && window.MOJ_APP.navigate) {
      ok = window.MOJ_APP.navigate(tool);
    } else {
      var tab = document.querySelector('.tab[data-tool="' + tool + '"]');
      if (tab && tab.getAttribute('data-module-hidden') !== '1') { tab.click(); ok = true; }
    }
    if (!ok) return;
    if (tool === 'formula') {
      setTimeout(function () {
        var input = $('#formulaSearch');
        if (input) {
          input.value = options.query || '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.focus();
        }
      }, 80);
    }
    if (tool === 'graph' && options.expr) {
      setTimeout(function () {
        var mathView = document.querySelector('[data-graph-view="math"]');
        if (mathView) mathView.click();
        var input = $('#graphExpr');
        if (input) {
          input.value = options.expr;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          var draw = $('#graphDraw');
          if (draw) draw.click();
        }
      }, 100);
    }
    if (tool === 'chem' && options.reaction && window.MOJ_CHEM) {
      setTimeout(function () {
        if (window.MOJ_CHEM.select) window.MOJ_CHEM.select(options.reaction);
      }, 80);
    }
  }

  /* ---------- 文件层 ---------- */
  function revokePreview() {
    if (state.objectUrl) {
      try { URL.revokeObjectURL(state.objectUrl); } catch (error) { /* ignore */ }
      state.objectUrl = '';
    }
    state.previewKind = '';
  }

  function setFileNote(text) {
    if (els.fileNote) els.fileNote.textContent = text;
  }

  function showFileCard(name, kind, url) {
    revokePreview();
    state.fileName = name;
    state.previewKind = kind;
    if (url) state.objectUrl = url;
    if (!els.preview) return;
    els.preview.hidden = false;
    if (kind === 'image') {
      els.preview.innerHTML = '<img src="' + esc(url) + '" alt="题目图片预览" />';
    } else if (kind === 'pdf') {
      els.preview.innerHTML = '<iframe src="' + esc(url) + '" title="PDF 预览"></iframe>';
    } else {
      els.preview.innerHTML = '<div class="solve-file-chip"><b>' + esc(name) + '</b><span>' + esc(kind === 'text' ? '文本题面' : '已归档') + '</span></div>';
    }
    if (els.removeFile) els.removeFile.hidden = false;
  }

  var fileAnalyzeTimer = null;

  function scheduleFileAnalyze() {
    if (fileAnalyzeTimer) clearTimeout(fileAnalyzeTimer);
    fileAnalyzeTimer = setTimeout(function () {
      if (els.input && (els.input.value || '').trim()) analyze();
    }, 700);
  }

  function appendText(text, name, kind) {
    var content = String(text || '').replace(/\r\n?/g, '\n').trim();
    if (!content) return false;
    var existing = (els.input.value || '').trim();
    setInput(existing ? existing + '\n\n' + content : content, false);
    showFileCard(name, kind || 'text', '');
    setFileNote('已从 ' + name + ' 读入文字；整卷会按题号自动分题。');
    scheduleFileAnalyze();
    return true;
  }

  function readU16(bytes, offset) {
    return bytes[offset] | (bytes[offset + 1] << 8);
  }

  function readU32(bytes, offset) {
    return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
  }

  function findZipEntry(bytes, entryName) {
    var eocd = -1;
    for (var i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i -= 1) {
      if (readU32(bytes, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return null;
    var count = readU16(bytes, eocd + 10);
    var offset = readU32(bytes, eocd + 16);
    var decoder = new TextDecoder('utf-8');
    for (var n = 0; n < count; n += 1) {
      if (readU32(bytes, offset) !== 0x02014b50) return null;
      var method = readU16(bytes, offset + 10);
      var compressedSize = readU32(bytes, offset + 20);
      var nameLength = readU16(bytes, offset + 28);
      var extraLength = readU16(bytes, offset + 30);
      var commentLength = readU16(bytes, offset + 32);
      var localOffset = readU32(bytes, offset + 42);
      var name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
      if (name === entryName) {
        var localNameLength = readU16(bytes, localOffset + 26);
        var localExtraLength = readU16(bytes, localOffset + 28);
        var dataStart = localOffset + 30 + localNameLength + localExtraLength;
        return { method: method, data: bytes.subarray(dataStart, dataStart + compressedSize) };
      }
      offset += 46 + nameLength + extraLength + commentLength;
    }
    return null;
  }

  function inflateZipEntry(entry) {
    if (!entry) return Promise.reject(new Error('缺少文件内容'));
    if (entry.method === 0) return Promise.resolve(entry.data);
    if (entry.method !== 8 || typeof DecompressionStream !== 'function') {
      return Promise.reject(new Error('当前浏览器不支持解压 docx'));
    }
    return new Response(new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
  }

  function extractDocxText(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var bytes = new Uint8Array(reader.result);
          var entry = findZipEntry(bytes, 'word/document.xml');
          inflateZipEntry(entry).then(function (buffer) {
            var xml = new TextDecoder('utf-8').decode(buffer);
            var doc = new DOMParser().parseFromString(xml, 'application/xml');
            var paragraphs = Array.prototype.slice.call(doc.getElementsByTagName('w:p'));
            var text = paragraphs.length
              ? paragraphs.map(function (p) {
                return Array.prototype.slice.call(p.getElementsByTagName('w:t')).map(function (t) { return t.textContent || ''; }).join('');
              }).filter(Boolean).join('\n')
              : Array.prototype.slice.call(doc.getElementsByTagName('w:t')).map(function (t) { return t.textContent || ''; }).join('\n');
            var clean = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
            if (!clean) reject(new Error('docx 没有可读文字'));
            else resolve(clean);
          }).catch(reject);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsArrayBuffer(file);
    });
  }

  function handleTextFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var content = String(reader.result || '');
      if (/\.(html|htm)$/i.test(file.name)) content = content.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
      content = content.replace(/\r\n/g, '\n').trim();
      if (!content) {
        setFileNote('这个文本文件没有可读文字。');
        return;
      }
      if (appendText(content, file.name, 'text')) toast('已读入 ' + file.name);
    };
    reader.onerror = function () { setFileNote('文件读取失败，请换文本粘贴。'); };
    reader.readAsText(file, 'utf-8');
  }

  function tryImageOCR(file) {
    if (!('TextDetector' in window) || !window.createImageBitmap) {
      setFileNote('图片已载入本地预览；当前浏览器不支持本地文字识别，请把题干转写到上方文本框中。');
      return;
    }
    var detector;
    try { detector = new window.TextDetector(); } catch (error) {
      setFileNote('图片已载入本地预览；文字识别不可用，请转写题干。');
      return;
    }
    window.createImageBitmap(file).then(function (bitmap) {
      return detector.detect(bitmap).then(function (blocks) {
        var text = blocks.map(function (block) { return block.rawValue || ''; }).join(' ').trim();
        if (!text) {
          setFileNote('图片已载入；没有识别出文字，请手动转写。');
          return;
        }
        var existing = (els.input.value || '').trim();
        setInput(existing ? existing + '\n' + text : text, true);
        setFileNote('浏览器已识读图片文字，已填入题面框，请校对后再拆解。');
        toast('已识读图片文字');
        scheduleFileAnalyze();
      }).catch(function () {
        setFileNote('图片已载入；文字识别失败，请手动转写。');
      });
    }).catch(function () {
      setFileNote('图片已载入；文字识别失败，请手动转写。');
    });
  }

  function handleFile(file) {
    if (!file) return;
    var url = URL.createObjectURL(file);
    if (/^image\//i.test(file.type)) {
      showFileCard(file.name, 'image', url);
      setFileNote('图片已载入本地预览；不会上传。');
      tryImageOCR(file);
      return;
    }
    if (/\.pdf$/i.test(file.name)) {
      showFileCard(file.name, 'pdf', url);
      setFileNote('PDF 已载入本地预览；浏览器没有内置 PDF 文字抽取，若需拆解请上传同内容的 docx / txt，或复制文字。');
      return;
    }
    if (/\.docx$/i.test(file.name)) {
      showFileCard(file.name, 'office', '');
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      extractDocxText(file).then(function (text) {
        if (appendText(text, file.name, 'text')) toast('已抽取 docx 文字');
      }).catch(function () {
        setFileNote('docx 文字抽取失败；请另存为 txt 或直接粘贴题面。');
      });
      return;
    }
    if (/\.(doc|ppt|pptx|xls|xlsx)$/i.test(file.name)) {
      showFileCard(file.name, 'office', '');
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      setFileNote('这个 Office 格式暂不能自动抽取；请上传 docx / txt，或截图后转写。');
      return;
    }
    if (TEXT_EXT.test(file.name) || /^text\//i.test(file.type)) {
      try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      handleTextFile(file);
      return;
    }
    showFileCard(file.name, 'archive', '');
    try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
    setFileNote('这个文件已完成本地归档；可读的文字请贴到左侧题面框。');
  }

  function removeFile() {
    revokePreview();
    state.fileName = '';
    if (els.fileInput) els.fileInput.value = '';
    if (els.preview) { els.preview.hidden = true; els.preview.innerHTML = ''; }
    if (els.removeFile) els.removeFile.hidden = true;
    setFileNote('文本与 docx 直接抽文字；图片本地预览并尝试识别；PDF 保留预览。所有文件不上传。');
  }

  function bind() {
    if (els.input) {
      els.input.addEventListener('input', function () { updateCount(); saveDraftSoon(); });
      els.input.addEventListener('paste', function () { setTimeout(updateCount, 0); });
    }
    if (els.analyze) els.analyze.addEventListener('click', analyze);
    if (els.clear) els.clear.addEventListener('click', clearAll);
    if (els.copyExam) els.copyExam.addEventListener('click', copyExam);
    if (els.removeFile) els.removeFile.addEventListener('click', removeFile);

    if (els.fileInput) {
      els.fileInput.addEventListener('change', function () {
        var files = els.fileInput.files ? Array.prototype.slice.call(els.fileInput.files) : [];
        files.forEach(handleFile);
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
        if (files && files.length) Array.prototype.slice.call(files).forEach(handleFile);
      });
    }
    if (els.paperList) {
      els.paperList.addEventListener('click', function (event) {
        var button = event.target.closest('[data-paper-index]');
        if (!button) return;
        selectPaper(Number(button.getAttribute('data-paper-index')));
      });
    }
    if (els.samples) {
      els.samples.addEventListener('click', function (event) {
        var button = event.target.closest('[data-sample]');
        if (!button) return;
        var id = button.getAttribute('data-sample');
        var sample = (DATA.samples || []).filter(function (item) { return item.id === id; })[0];
        if (!sample) return;
        setInput(sample.text, true);
        resetResult();
        toast('示例已载入，点“拆解这道题”开始');
      });
    }
    if (els.formulas) {
      els.formulas.addEventListener('click', function (event) {
        var button = event.target.closest('[data-formula-name]');
        if (!button) return;
        navigate('formula', { query: button.getAttribute('data-formula-name') });
      });
    }
    if (els.tools) {
      els.tools.addEventListener('click', function (event) {
        var button = event.target.closest('[data-solve-go]');
        if (!button) return;
        var tool = button.getAttribute('data-solve-go');
        navigate(tool, {
          query: button.getAttribute('data-query') || '',
          expr: button.getAttribute('data-expr') || '',
          reaction: button.getAttribute('data-reaction') || ''
        });
      });
    }
    if (els.chemBody) {
      els.chemBody.addEventListener('click', function (event) {
        var button = event.target.closest('[data-open-chem]');
        if (!button) return;
        var id = button.getAttribute('data-open-chem');
        navigate('chem', { reaction: id === '1' ? '' : id });
      });
    }
  }

  function init() {
    if (ready) return;
    var panel = $('#panel-solve');
    if (!panel) return;
    els.input = $('#solveInput', panel);
    els.analyze = $('#solveAnalyze', panel);
    els.clear = $('#solveClear', panel);
    els.charCount = $('#solveCharCount', panel);
    els.empty = $('#solveEmpty', panel);
    els.result = $('#solveResult', panel);
    els.snapshot = $('#solveSnapshot', panel);
    els.worked = $('#solveWorked', panel);
    els.writingBlock = $('#solveWritingBlock', panel);
    els.writing = $('#solveWriting', panel);
    els.writingTitle = $('#solveWritingTitle', panel);
    els.typeBadge = $('#solveTypeBadge', panel);
    els.givens = $('#solveGivens', panel);
    els.path = $('#solvePath', panel);
    els.pathNote = $('#solvePathNote', panel);
    els.methods = $('#solveMethods', panel);
    els.exam = $('#solveExam', panel);
    els.examTime = $('#solveExamTime', panel);
    els.formulas = $('#solveFormulas', panel);
    els.formulaNote = $('#solveFormulaNote', panel);
    els.formulaBlock = $('#solveFormulaBlock', panel);
    els.tools = $('#solveTools', panel);
    els.toolCaption = $('#solveToolCaption', panel);
    els.chemFold = $('#solveChemFold', panel);
    els.chemBody = $('#solveChemBody', panel);
    els.copyExam = $('#solveCopyExam', panel);
    els.fileInput = $('#solveFile', panel);
    els.drop = $('#solveDrop', panel);
    els.preview = $('#solvePreview', panel);
    els.fileNote = $('#solveFileNote', panel);
    els.removeFile = $('#solveRemoveFile', panel);
    els.paper = $('#solvePaper', panel);
    els.paperList = $('#solvePaperList', panel);
    els.paperMeta = $('#solvePaperMeta', panel);
    els.samples = $('#solveSamples', panel);

    if (els.samples && DATA.samples) {
      els.samples.innerHTML = DATA.samples.map(function (sample) {
        return '<button class="chip solve-sample" type="button" data-sample="' + esc(sample.id) + '">' + esc(sample.label) + '</button>';
      }).join('');
    }
    var draft = storeGet('ut.solveDraft', '');
    if (draft) setInput(draft, false);
    updateCount();
    bind();
    ready = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MOJ_SOLVE = {
    analyze: analyze,
    focusInput: function () { if (els.input) els.input.focus(); },
    seedReaction: function (name) {
      var text = '以“' + String(name || '该反应类型') + '”为例，写出一个化学方程式和离子方程式，并说明这类反应的共同本质。';
      setInput(text, true);
      resetResult();
      analyze();
    },
    current: function () { return state.analysis; }
  };
}());
