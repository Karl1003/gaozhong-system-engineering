import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNS_DIR = path.dirname(HERE);
const P209_DIR = path.dirname(RUNS_DIR);
const ROOT = path.resolve(HERE, '../../../../../../..');
const EXAM_DIR = path.join(ROOT, '学业工作台/content/knowledge/exam-structured');
const BOARDS_DIR = path.join(ROOT, '学业工作台/content/knowledge/boards');
const QUIZ_BANK_WL = path.join(ROOT, '学业工作台/content/quiz/banks/gk2026-hb-WL.json');
const DATA_DIR = path.join(HERE, 'data');
const SUPP_DIR = path.join(DATA_DIR, '补编');
const OUT_JSON = path.join(DATA_DIR, '应试判断逻辑库.json');
const OUT_HTML = path.join(HERE, 'index.html');

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const uniq = (arr) => [...new Set(arr.filter(Boolean))];

const SUBJECT_ORDER = ['数学', '化学', '生物', '英语', '语文', '物理', '未分科'];
const SUBJECT_CODE = { 数学: 'SX', 化学: 'HX', 生物: 'SW', 英语: 'YY', 语文: 'YW', 物理: 'WL', 未分科: 'unassigned' };
const SUBJECT_STYLE = {
  数学: { color: '#1d4ed8', soft: '#dbeafe' },
  化学: { color: '#b45309', soft: '#fef3c7' },
  生物: { color: '#15803d', soft: '#dcfce7' },
  英语: { color: '#7c3aed', soft: '#ede9fe' },
  语文: { color: '#be123c', soft: '#ffe4e6' },
  物理: { color: '#0f766e', soft: '#ccfbf1' },
  未分科: { color: '#475569', soft: '#e2e8f0' }
};
const SUBJECT_FILES = [
  ['SX', '数学', 'SX.json'],
  ['HX', '化学', 'HX.json'],
  ['SW', '生物', 'SW.json'],
  ['YW', '语文', 'YW.json'],
  ['YY', '英语', 'YY.json'],
  ['WL', '物理', 'WL.json'],
  ['unassigned', '未分科', 'unassigned.json']
];

if (!fs.existsSync(EXAM_DIR)) throw new Error('找不到考法数据目录：' + EXAM_DIR);

// 1. 板块中文名
const boardNames = {};
for (const name of fs.readdirSync(BOARDS_DIR)) {
  if (!/^(SX|HX|SW|YW|YY|WL)-B\d+\.json$/.test(name)) continue;
  const b = readJson(path.join(BOARDS_DIR, name));
  if (b?.board?.id) boardNames[b.board.id] = b.board.title || b.board.id;
}

const supplement = readJson(path.join(SUPP_DIR, '步骤补全-13.json'));
const typeSource = readJson(path.join(SUPP_DIR, '题型判断卡.json'));
const compositeSource = readJson(path.join(SUPP_DIR, '复合考法卡.json'));

// 2. 825 条知识点考法卡
const knowledgeCards = [];
const knowledgeMissing = { angles: 0, steps: 0, pitfalls: 0, gate: 0, keyStep: 0, boundary: 0 };
for (const [code, subject, file] of SUBJECT_FILES) {
  const src = readJson(path.join(EXAM_DIR, file));
  for (const r of src.records || []) {
    const angles = (r.fields?.angles || []).map((x) => clean(x.text)).filter(Boolean);
    const pitfalls = (r.fields?.pitfalls || []).map((x) => clean(x.text)).filter(Boolean);
    const mothers = (r.fields?.motherQuestions || []).map((x) => clean(x.text)).filter(Boolean);
    let steps = (r.fields?.steps || []).map((x) => clean(x.text)).filter(Boolean);
    let stepsSource = 'original-fields';
    if (!steps.length && supplement.items?.[r.id]) {
      steps = supplement.items[r.id].map(clean).filter(Boolean);
      stepsSource = 'supplement-from-gaokao';
    }
    const gaokao = clean(r.original?.gaokao);
    const value = clean(r.original?.value);
    const note = clean(r.source?.note || r.original?.note);
    let keyStep = '';
    const ki = gaokao.indexOf('关键一步');
    if (ki >= 0) {
      keyStep = gaokao.slice(ki).replace(/^关键一步[是：:=]*/, '').split(/[；。]/)[0].trim();
    }
    let boundary = value.match(/边界[=：]([^；。]+)/)?.[1]?.trim() || gaokao.match(/边界[=：]([^；。]+)/)?.[1]?.trim() || '';
    if (!boundary) {
      boundary = value.match(/与「[^」]+」[^=：]*的差异[=：]([^；。]+)/)?.[1]?.trim() || '';
    }
    const basis = uniq([note, keyStep ? `关键一步：${keyStep}` : '', boundary ? `边界：${boundary}` : '']).join('；') || note || angles[0] || r.name;
    if (!angles.length) knowledgeMissing.angles++;
    if (!steps.length) knowledgeMissing.steps++;
    if (!pitfalls.length) knowledgeMissing.pitfalls++;
    if (!basis) knowledgeMissing.gate++;
    if (!keyStep) knowledgeMissing.keyStep++;
    if (!boundary) knowledgeMissing.boundary++;
    const cueFromAngle = angles[0]?.match(/^以「([^」]+)」/)?.[1] || '';
    const rawCue = cueFromAngle || mothers[0] || angles[0] || r.name;
    const cue = rawCue.length > 56 ? rawCue.slice(0, 54).trim() + '…' : rawCue;
    const isIndirect = /不直接考查/.test(angles[0] || '') || /不直接考查/.test(mothers[0] || '');
    const sentence = isIndirect
      ? `看到「${r.name}」在情境或选项中被提及（高考多不直接考名词本身），先想它的定义边界；发现「${boundary || keyStep || note || r.name}」，就用边界辨析，不靠背名词。`
      : `看到「${cue}」，先想「${r.name}」；发现「${boundary || keyStep || note || r.name}」，就判为「${r.name}」考法。`;
    const see = isIndirect
      ? [`在情境或选项中被提及、需与相邻概念辨析（原卡注明：高考不直接考查该术语）`, ...(mothers[0] ? [`题干例：${mothers[0]}`] : [])]
      : [angles.join('；') || '题干信息见原卡', ...(mothers[0] ? [`题干例：${mothers[0]}`] : [])];
    knowledgeCards.push({
      id: r.id,
      subject,
      subjectCode: code,
      boardId: r.boardId,
      boardName: boardNames[r.boardId] || r.boardId || '未分板块',
      cardId: r.cardId,
      name: r.name,
      howTested: angles.join('；'),
      angles,
      steps,
      stepsSource,
      pitfalls,
      motherQuestions: mothers,
      see,
      think: `先想「${r.name}」：${steps.join(' → ')}`,
      basis,
      basisParts: { note, keyStep, boundary },
      boundary,
      sentence,
      reviewStatus: r.reviewStatus || '待核',
      derivation: stepsSource === 'original-fields' ? '原卡字段抽取，待教师审定' : '原卡字段 + 缺步补全（原文提炼），待教师审定',
      sourceRefs: [{ file: `content/knowledge/exam-structured/${file}`, id: r.id, cardId: r.cardId }]
    });
  }
}

// 3. 五科 149 题题级判断卡
const QUESTION_FILES = [
  { subject: '数学', code: 'SX', file: 'v8-数学19题整卷/questions.json', methodFile: 'v7-做题方法论/data/method-cards-math.json', methodKey: 'cards', math: true },
  { subject: '化学', code: 'HX', file: 'v12-化学19题整卷闭环/questions.json', methodKey: 'method' },
  { subject: '生物', code: 'SW', file: 'v11-生物22题整卷闭环/questions.json', methodKey: 'method' },
  { subject: '英语', code: 'YY', file: 'v15-英语67题整卷闭环/questions.json', methodKey: 'method' },
  { subject: '语文', code: 'YW', file: 'v16-语文22题整卷闭环/questions.json', methodKey: 'method' }
];
const typeIdMap = new Map((typeSource.cards || []).map((c) => [c.id, c]));
const questionCards = [];
for (const cfg of QUESTION_FILES) {
  const src = readJson(path.join(RUNS_DIR, cfg.file));
  let mathMethods = {};
  if (cfg.math) {
    const mm = readJson(path.join(RUNS_DIR, cfg.methodFile));
    mathMethods = Object.fromEntries((mm[cfg.methodKey] || []).map((c) => [c.questionId, c]));
  }
  for (const q of src.questions || []) {
    const card = cfg.math ? mathMethods[q.id] : q[cfg.methodKey];
    if (!card) throw new Error(`缺少方法卡：${cfg.subject} ${q.id}`);
    const toolName = clean(card.tool?.name || card.toolName);
    const correct = (card.toolChoices || []).find((x) => x.correct);
    const answerForm = clean(card.answer?.form || card.answerForm);
    const answerCheck = clean(card.answer?.check || card.answerCheck);
    const basis = uniq([
      correct?.feedback ? clean(correct.feedback).replace(/^对[：:]\s*/, '').replace(/[。；;]+$/, '') : '',
      answerCheck ? `检查：${answerCheck.replace(/[。；;]+$/, '')}` : '',
      toolName ? `工具：${toolName}` : ''
    ]).join('；');
    const see = (card.firstLook || []).map(clean).filter(Boolean);
    const steps = (card.thinking || []).map(clean).filter(Boolean);
    const pitfalls = (card.pitfalls || []).map(clean).filter(Boolean);
    if (!see.length || !steps.length || !pitfalls.length || !basis) {
      throw new Error(`方法卡字段不完整：${q.id} see=${see.length} steps=${steps.length} pitfalls=${pitfalls.length} basis=${basis.length}`);
    }
    const typeCardId = mapTypeCard(cfg.code, q);
    if (!typeIdMap.has(typeCardId)) throw new Error(`题型卡不存在：${q.id} -> ${typeCardId}`);
    questionCards.push({
      id: q.id,
      subject: cfg.subject,
      subjectCode: cfg.code,
      n: q.n,
      type: q.type,
      section: q.section || '',
      sectionName: q.sectionName || '',
      maxScore: q.maxScore ?? null,
      knowledge: clean(q.knowledge),
      short: clean(card.short),
      toolName,
      see,
      think: `先判题型与考法「${clean(card.short)}」${toolName ? `，再选工具「${toolName}」` : ''}`,
      basis,
      steps,
      answerForm,
      pitfalls,
      typeCardId,
      compositeIds: [],
      reviewStatus: card.reviewStatus || card.review?.status || 'draft',
      sourceFile: `隔离试跑/${cfg.file}`
    });
  }
}

function mapTypeCard(code, q) {
  if (code === 'SX') {
    return { 单选题: 'QT-SX-CHOICE', 多选题: 'QT-SX-MULTI', 填空题: 'QT-SX-FILL', 解答题: 'QT-SX-SOLVE' }[q.type] || '';
  }
  if (code === 'HX') {
    if (q.n <= 15) return 'QT-HX-CHOICE';
    return { 16: 'QT-HX-INDUSTRY', 17: 'QT-HX-ORGANIC', 18: 'QT-HX-EXPLAB', 19: 'QT-HX-PRINCIPLE' }[q.n] || '';
  }
  if (code === 'SW') {
    return { 单选题: 'QT-SW-CHOICE', 实验题: 'QT-SW-EXPLAB', 填空题: 'QT-SW-FILL' }[q.type] || '';
  }
  if (code === 'YY') {
    if (q.n <= 20) return 'QT-YY-LISTENING';
    if (q.n <= 35) return 'QT-YY-READING';
    if (q.n <= 40) return 'QT-YY-SEVENFIVE';
    if (q.n <= 55) return 'QT-YY-CLOZE';
    if (q.n <= 65) return 'QT-YY-GRAMMAR';
    if (q.n === 66) return 'QT-YY-APPWRITE';
    if (q.n === 67) return 'QT-YY-CONTINUATION';
    return '';
  }
  if (code === 'YW') {
    if (q.n === 17) return 'QT-YW-DICTATION';
    return {
      信息类文本阅读: 'QT-YW-INFO',
      文学类文本阅读: 'QT-YW-LIT',
      文言文阅读: 'QT-YW-CLASSICAL',
      古代诗歌阅读: 'QT-YW-POETRY',
      名篇名句默写: 'QT-YW-DICTATION',
      语言文字运用: 'QT-YW-LANGUAGE',
      写作: 'QT-YW-ESSAY'
    }[q.sectionName] || '';
  }
  return '';
}

// 4. 物理 14 题结构索引（答案待核，不建题级方法卡、不自动判分）
const wlBank = readJson(QUIZ_BANK_WL);
const wlItems = wlBank.items || [];
const physicsIndex = wlItems.map((q) => {
  const typeCardId = { 单选题: 'QT-WL-CHOICE', 多选题: 'QT-WL-MULTI', 实验题: 'QT-WL-EXPLAB', 计算题: 'QT-WL-CALC' }[q.type] || '';
  return {
    id: q.id,
    n: q.n,
    subject: '物理',
    subjectCode: 'WL',
    type: q.type,
    knowledge: clean(q.knowledge),
    stemExcerpt: clean(q.stem).slice(0, 80),
    typeCardId,
    status: '答案待核：仅结构索引，不入 149 题级方法卡、不自动判分'
  };
});
const physicsMap = new Map(physicsIndex.map((x) => [x.id, x]));
if (physicsIndex.some((x) => !x.typeCardId)) throw new Error('物理题存在未映射题型');

// 5. 题型卡挂题
const typeCards = (typeSource.cards || []).map((c) => ({ ...c, questionIds: [], physicsRefs: [] }));
const typeMap = new Map(typeCards.map((c) => [c.id, c]));
for (const q of questionCards) typeMap.get(q.typeCardId).questionIds.push(q.id);
for (const p of physicsIndex) typeMap.get(p.typeCardId).physicsRefs.push(p.id);

// 6. 复核复合考法卡与题号映射
const qMap = new Map(questionCards.map((q) => [q.id, q]));
const compositeCards = (compositeSource.cards || []).map((c) => ({
  ...c,
  questionIds: c.questionIds || [],
  physicsRefs: c.physicsRefs || []
}));
const compMap = new Map(compositeCards.map((c) => [c.id, c]));
for (const c of compositeCards) {
  const ids = [...c.questionIds, ...c.physicsRefs];
  if (!ids.length) throw new Error(`复合卡未挂题：${c.id}`);
  for (const id of c.questionIds) {
    if (!qMap.has(id)) throw new Error(`复合卡 ${c.id} 引用了不存在的真题 ${id}`);
    const q = qMap.get(id);
    q.compositeIds.push(c.id);
  }
  for (const id of c.physicsRefs) {
    if (!physicsMap.has(id)) throw new Error(`复合卡 ${c.id} 引用了不存在的物理题 ${id}`);
  }
}
for (const q of questionCards) q.compositeIds = uniq(q.compositeIds);

// 7. 总纲 / 判据模板
const PRINCIPLES = {
  schema: 'p209/exam-judgment-principles/v1',
  oneLine: '模型负责提出，逻辑负责验收；看到信号只负责“想到候选”，判据和边界负责“确认或排除”。',
  layers: [
    { id: 'type', name: '题型层', question: '这道题长什么样、怎么设问、怎么作答？', output: '题型判断卡（30 张）', covers: '2026 湖北新高考 I 卷五科 149 题 + 物理 14 题结构' },
    { id: 'knowledge', name: '知识点考法层', question: '这个知识点在高考里怎么考？看到什么信号想到它？判据和边界是什么？', output: '考点考法卡（825 张）', covers: '数学 76 / 化学 15 / 生物 251 / 语文 46 / 英语 68 / 物理 363 / 未分科 6' },
    { id: 'composite', name: '复合考法层', question: '两个以上知识点通过什么接口耦合？先做什么后做什么？', output: '复合考法卡（48 张）', covers: '五科 149 题中成组耦合的题型 + 物理 4 组结构待核' },
    { id: 'question', name: '真题实例层', question: '这一道真题具体怎么判、怎么走、怎么验？', output: '题级判断卡（149 张）', covers: '数学 19 / 化学 19 / 生物 22 / 英语 67 / 语文 22；物理 14 题仅索引待核' }
  ],
  sentenceTemplates: [
    { id: 'recognize', label: '识别句 · 看到什么就想什么', formula: '看到【题干信号/设问/图形/限定词】，先想【考法或模型】【名称】。', example: '看到题面把集合元素设成特殊角的三角函数值，且问 A∩B，先想「集合运算 × 三角函数求值」复合考法。', note: '这一步是启发式检索：只负责提出候选，不等于已判定。' },
    { id: 'judge', label: '判定句 · 发现什么就是什么', formula: '发现【可观察特征/关系】＋【满足判据】，就是【结论/考法】；依据是【定义/定理/规则/原文】。', example: '发现两个间隔相同的三项块和成等差数列，且起点模 3 的某一类含两个完整块，就按「三项分块 × 等比」列式；依据是连续等长片段的等比关系。', note: '判定句必须带判据；没有判据的“就是”只是猜。' },
    { id: 'exclude', label: '排除句 · 发现边界就改道', formula: '若出现【反信号/边界/反例】，就不是【X】，改走【Y】。', example: '若 k=3m+1 时推出的两个 q³ 等式矛盾，不判整题无解，而是改走 k=3m+2 与 k=3m 两类。', note: '边界与反例让规则可证伪；写不出失效条件的口诀不收。' },
    { id: 'composite', label: '复合句 · 多个知识点怎么接', formula: '题干同时出现【信号 A】和【信号 B】，并且通过【接口/同一对象/条件传递】耦合，就是【A × B 复合考法】；先【A】后【B】，用【检查点】验收。', example: '集合 A 的元素由三角函数值给出，交集只是外壳；先求三角函数值化出 A，再与 B 取公共元素。', note: '两个名词同时出现不等于复合；要看有没有接口和先后依赖。' }
  ],
  logicChecklist: [
    { step: '概念', question: '这个考法的内涵、外延、边界是什么？和相邻考法怎么区分？', examRule: '一卡一考法；先写边界（不是它），再写判据。' },
    { step: '判断', question: '这是性质判断、关系判断还是复合判断？条件充分还是必要？', examRule: '“看到 X 就想到 Y”只是启发式；结论必须写充分/必要/充要条件。' },
    { step: '推理', question: '是演绎（套定义/定理）、归纳（从样例概括）还是溯因（由现象反推原因）？', examRule: '演绎题写定理条件；溯因题写排除其他原因；归纳题留反例检查。' },
    { step: '三律', question: '有没有偷换概念、自相矛盾、两不可？', examRule: '同一律：一个考法只用一个名字；矛盾律：正反选项不能同时成立。' },
    { step: '论证', question: '论点、论据、论证方式是什么？证据来源可靠且相干吗？', examRule: '真题答案以原卷与核验后的解析为据；材料题以原文为据。' },
    { step: '谬误', question: '有没有偷换主语、以偏概全、因果倒置、绝对化？', examRule: '选择题干扰项的常见错法就是谬误清单：范围、程度、主体、因果。' },
    { step: '想全', question: '对立面、其他可能、反例、失效条件看了吗？', examRule: '每张卡必须有“易错/边界”；复合题必须检查分类是否穷尽（如 mod 3 三类）。' },
    { step: '拆清', question: '边界、结构、接口、反馈、权衡是什么？', examRule: '接系统工程五步三刀，见下。' }
  ],
  systemsEngineering: [
    { step: '定边界', examRule: '先分“题干给了什么/要求什么/不在这道题里管什么”，把考点范围缩到一句话目标。' },
    { step: '拆结构', examRule: '按“题型层→板块层→知识点考法层→复合考法层→真题实例层”拆；一层只回答一个问题。' },
    { step: '找接口', examRule: '复合考法必须写清接口：条件传递、同一对象、同一目标或同一图形；无接口只是并列，不算复合。' },
    { step: '看反馈', examRule: '反馈就是检查点与易错：取等、定义域、守恒、量纲、原文依据、对照组；做错回炉先看哪条判据失守。' },
    { step: '算权衡', examRule: '整卷时间有限：先拿稳分，压轴题先判入口；四把尺（适定、可执行、可检验、成本低）选路，不在非瓶颈上耗时间。' }
  ],
  usage: [
    { title: '学一个新考法', steps: ['先读“怎么考”：知道命题人用什么载体与设问', '再背“看到什么→先想什么”：建立检索线索', '最后看“判断依据 + 边界 + 易错”：把口诀升级成可判定规则', '用一道真题卡验证：能说出主考法、接口、检查点，才算有数'] },
    { title: '做整卷时', steps: ['先扫全卷题型与分值，定作战顺序', '每题 10—30 秒走压缩四句：看到什么→先想什么→依据什么→怎么验', '2—3 分钟无入口就标记跳过，先拿稳分'] },
    { title: '错题回炉时', steps: ['先定位错在哪一层：题型误判 / 信号没看到 / 依据错 / 边界漏 / 计算或表达错', '回到对应题型卡与考法卡，指出失守的那条判据', '遮住答案重做，通过后再排下一次复习'] },
    { title: '建新卡时', steps: ['一卡一主考法，命名用“知识点 + 设问/动作”', '四句必须齐全：看到什么、先想什么、依据什么、边界/易错', '复合卡必须写接口与顺序，不能只把两个知识点并排', '标明来源、状态（草稿/试跑/待教师审定），不把草案冒充定稿'] }
  ],
  gaps: [
    '825 条考法卡原始 reviewStatus 全部为“待核”；本库字段由原卡抽取拼装，属判断逻辑草案，待六科教师逐条审定。',
    '物理 14 题（缺第 7 题）答案均待核，只登记题型结构与 4 组复合结构，不做题级方法卡、不自动判分。',
    '英语听力 20 题缺真实音频，当前仅用题库所附录音原文做听后复盘，不冒充真实听力训练。',
    '五科 149 张方法卡均为 draft（数学 19 来自 v7，化学 19、生物 22、英语 67、语文 22 来自 v9/v10/v13/v14）；需教师审定后才宜写“已过关”。',
    '825 条按科目分布为数学 76、化学 15、生物 251、语文 46、英语 68、物理 363、未分科 6，不代表六科高考覆盖均衡；化学等条目少是现有资产现状，不等于只考这些。'
  ]
};

// 8. 统计
function countBy(arr, key) {
  const out = {};
  for (const x of arr) out[x[key]] = (out[x[key]] || 0) + 1;
  return out;
}
const knowledgeBySubject = countBy(knowledgeCards, 'subject');
const typeBySubject = countBy(typeCards, 'subject');
const compBySubject = countBy(compositeCards, 'subject');
const qBySubject = countBy(questionCards, 'subject');
const compositeLinkedBySubject = {};
const compositeLinkedIds = new Set();
for (const q of questionCards) if (q.compositeIds.length) { compositeLinkedIds.add(q.id); compositeLinkedBySubject[q.subject] = (compositeLinkedBySubject[q.subject] || 0) + 1; }
const bySubject = {};
for (const s of SUBJECT_ORDER) {
  bySubject[s] = {
    knowledgeCards: knowledgeBySubject[s] || 0,
    typeCards: typeBySubject[s] || 0,
    compositeCards: compBySubject[s] || 0,
    questionCards: qBySubject[s] || 0,
    compositeLinkedQuestions: compositeLinkedBySubject[s] || 0,
    physicsIndexed: s === '物理' ? physicsIndex.length : 0
  };
}
const stats = {
  knowledgeCards: knowledgeCards.length,
  typeCards: typeCards.length,
  compositeCards: compositeCards.length,
  questionCards: questionCards.length,
  physicsIndexed: physicsIndex.length,
  compositeLinkedQuestions: compositeLinkedIds.size,
  compositeCoveragePct: Math.round((compositeLinkedIds.size / questionCards.length) * 1000) / 10,
  typeQuestionCoveragePct: 100,
  knowledgeMissing,
  knowledgeBySubject,
  bySubject
};

const library = {
  schema: 'p209/exam-judgment-library/v1',
  version: 'v1.0',
  title: '应试判断逻辑库',
  generatedAt: new Date().toISOString(),
  purpose: '把每一种题型、每一个知识点考法、每一类多知识点复合考法的“怎么考、看到什么、先想什么、判断依据、怎么走、易错/边界”写到可检索、可复用、可审定。',
  principles: PRINCIPLES,
  stats,
  typeCards,
  knowledgeCards,
  compositeCards,
  questionCards,
  physicsIndex
};

// 9. 构建校验
const checks = {
  knowledge825: knowledgeCards.length === 825,
  knowledgeAllHaveAngles: knowledgeCards.every((c) => c.angles.length > 0),
  knowledgeAllHaveSteps: knowledgeCards.every((c) => c.steps.length > 0),
  knowledgeAllHaveBasis: knowledgeCards.every((c) => !!c.basis),
  knowledgeAllHaveBoundary: knowledgeCards.every((c) => !!c.boundary),
  knowledgeAllHavePitfalls: knowledgeCards.every((c) => c.pitfalls.length > 0),
  stepsSupplementUsed13: knowledgeCards.filter((c) => c.stepsSource === 'supplement-from-gaokao').length === 13,
  typeCards30: typeCards.length === 30,
  typeCardsAllUsed: typeCards.every((c) => c.questionIds.length + c.physicsRefs.length > 0),
  question149: questionCards.length === 149,
  questionAllMapped: questionCards.every((q) => !!typeMap.has(q.typeCardId)),
  questionAllHaveJudgmentFields: questionCards.every((q) => q.see.length > 0 && q.steps.length > 0 && q.basis && q.answerForm && q.pitfalls.length > 0),
  compositeAllLinked: compositeCards.every((c) => c.questionIds.length + c.physicsRefs.length > 0),
  compositeQuestionIdsValid: compositeCards.every((c) => c.questionIds.every((id) => qMap.has(id))),
  compositePhysicsRefsValid: compositeCards.every((c) => c.physicsRefs.every((id) => physicsMap.has(id))),
  physics14Indexed: physicsIndex.length === 14,
  physicsAllMapped: physicsIndex.every((p) => typeMap.has(p.typeCardId)),
  typeCountsMatchCards: typeCards.every((c) => {
    const expected = questionCards.filter((q) => q.typeCardId === c.id).length;
    return c.questionIds.length === expected;
  })
};
const failedChecks = Object.entries(checks).filter(([, ok]) => !ok).map(([k]) => k);
if (failedChecks.length) throw new Error('构建校验失败：' + failedChecks.join(', '));

// 10. 写入 JSON
fs.writeFileSync(OUT_JSON, JSON.stringify(library, null, 2), 'utf8');

// 11. 生成单文件 HTML
const SAFE_DATA = JSON.stringify(library).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const html = buildHtml(SAFE_DATA);
fs.writeFileSync(OUT_HTML, html, 'utf8');

const report = {
  schema: 'p209/exam-judgment-library/build-report/v1',
  generatedAt: new Date().toISOString(),
  ok: true,
  stats,
  checks,
  artifacts: {
    json: { path: path.relative(HERE, OUT_JSON).replace(/\\/g, '/'), bytes: fs.statSync(OUT_JSON).size, sha256: sha256(fs.readFileSync(OUT_JSON)) },
    html: { path: 'index.html', bytes: fs.statSync(OUT_HTML).size, sha256: sha256(fs.readFileSync(OUT_HTML)) }
  },
  sourceSha: {
    examStructuredMeta: sha256(fs.readFileSync(path.join(EXAM_DIR, 'meta.json'))),
    methodMath: sha256(fs.readFileSync(path.join(RUNS_DIR, 'v7-做题方法论/data/method-cards-math.json'))),
    questionsMath: sha256(fs.readFileSync(path.join(RUNS_DIR, 'v8-数学19题整卷/questions.json'))),
    questionsEnglish: sha256(fs.readFileSync(path.join(RUNS_DIR, 'v15-英语67题整卷闭环/questions.json'))),
    questionsChinese: sha256(fs.readFileSync(path.join(RUNS_DIR, 'v16-语文22题整卷闭环/questions.json')))
  }
};
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(`P209_V17_LOGIC_LIBRARY_BUILD_PASS knowledge=${stats.knowledgeCards} types=${stats.typeCards} composite=${stats.compositeCards} questions=${stats.questionCards} linked=${stats.compositeLinkedQuestions}/${stats.questionCards} physicsIndexed=${stats.physicsIndexed}`);
console.log(JSON.stringify({ htmlBytes: report.artifacts.html.bytes, jsonBytes: report.artifacts.json.bytes, checks: Object.keys(checks).length }, null, 0));

function buildHtml(dataJson) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>应试判断逻辑库 · P-209</title>
<style>
:root{--paper:#f6f3ec;--card:#fffdf8;--ink:#1b2533;--muted:#596579;--line:#ded6c7;--accent:#0f766e;--accent2:#b45309;--shadow:0 8px 24px rgba(27,37,51,.08);--radius:14px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--paper);color:var(--ink);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Microsoft YaHei","PingFang SC",sans-serif;line-height:1.65}
button,input{font:inherit}
.hero{background:linear-gradient(135deg,#102a2b 0%,#123c3a 55%,#1f3a2f 100%);color:#f9f6ee;padding:38px 24px 30px;position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.08) 1px,transparent 1px);background-size:22px 22px;pointer-events:none}
.hero-inner{max-width:1340px;margin:0 auto;position:relative;z-index:1}
.eyebrow{font-size:12px;letter-spacing:.14em;color:#9fe3d8;font-weight:700;margin-bottom:10px}
h1{font-family:"Songti SC","STSong","SimSun",serif;font-size:clamp(30px,4vw,52px);margin:0 0 12px;letter-spacing:.03em}
.hero p{max-width:900px;margin:0 0 18px;color:#d8e8e3;font-size:15px}
.hero p b{color:#fff}
.stats{display:flex;flex-wrap:wrap;gap:10px}
.stat{background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:8px 13px;min-width:104px}
.stat b{display:block;font-size:20px;color:#fff;line-height:1.2}
.stat span{font-size:11px;color:#bfd9d2}
.topbar{position:sticky;top:0;z-index:20;background:rgba(246,243,236,.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);box-shadow:0 3px 12px rgba(27,37,51,.05)}
.topbar-inner{max-width:1340px;margin:0 auto;padding:10px 20px 12px}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.tab{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:999px;padding:7px 14px;cursor:pointer;font-size:13px;font-weight:600;transition:.15s}
.tab:hover{border-color:var(--accent);color:var(--accent)}
.tab.active{background:var(--accent);border-color:var(--accent);color:#fff}
.filters{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#search{flex:1 1 320px;min-width:220px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#fff;color:var(--ink);outline:none}
#search:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(15,118,110,.13)}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:5px 11px;font-size:12px;cursor:pointer;color:var(--muted)}
.chip.active{background:#1b2533;border-color:#1b2533;color:#fff}
main{max-width:1340px;margin:0 auto;padding:22px 20px 60px}
.result-meta{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center;color:var(--muted);font-size:13px;margin-bottom:14px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:900px){.grid{grid-template-columns:1fr}.hero{padding:28px 18px 24px}main{padding:18px 14px 48px}.topbar-inner{padding:9px 14px 10px}}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:16px 17px;display:flex;flex-direction:column;gap:10px;min-width:0}
.card-head{display:flex;gap:10px;justify-content:space-between;align-items:flex-start}
.card h2,.card h3{margin:0;line-height:1.35}
.card h3{font-family:"Songti SC","STSong","SimSun",serif;font-size:20px}
.card h2{font-size:19px}
.tag{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700;white-space:nowrap;border:1px solid transparent}
.subj{color:var(--c);background:var(--s);border-color:color-mix(in srgb,var(--c) 25%,transparent)}
.meta{font-size:12px;color:var(--muted);display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.meta code{background:#f0ece3;padding:1px 5px;border-radius:4px;font-size:11px;color:#4b5563}
.block{border-left:3px solid #d8d0c0;padding:3px 0 3px 10px}
.block.see{border-left-color:#2563eb}
.block.think{border-left-color:#0f766e}
.block.basis{border-left-color:#b45309}
.block.warn{border-left-color:#be123c}
.block .label{font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--muted);text-transform:uppercase;margin-bottom:3px;display:block}
.block p{margin:0;font-size:13.5px}
.block ul,.block ol{margin:4px 0 0;padding-left:19px;font-size:13.5px}
.block li{margin:2px 0}
.sentence{background:#eef8f5;border:1px solid #bfe3d8;border-radius:10px;padding:9px 11px;font-size:13.5px;color:#12433d;font-weight:600}
.sentence::before{content:"判句 ";font-size:11px;letter-spacing:.05em;color:#0f766e;font-weight:800}
.comp-chips{display:flex;flex-wrap:wrap;gap:5px}
.comp-chip{background:#f2ede3;border-radius:7px;padding:2px 8px;font-size:12px;color:#4b5563}
.interface{background:#fff7ed;border:1px dashed #f0b47a;border-radius:9px;padding:8px 10px;font-size:13px;color:#7c3a0b}
details{border-top:1px dashed var(--line);padding-top:8px}
details summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--accent);list-style:none;display:flex;align-items:center;gap:6px}
details summary::-webkit-details-marker{display:none}
details summary::before{content:"▸";transition:.15s}
details[open] summary::before{transform:rotate(90deg)}
.detail-body{padding-top:8px;display:flex;flex-direction:column;gap:8px}
.links{display:flex;flex-wrap:wrap;gap:5px;margin-top:2px}
.link-btn{border:1px solid #bfd8d4;background:#f0faf7;color:#0f5d56;border-radius:7px;padding:2px 7px;font-size:11.5px;cursor:pointer}
.link-btn:hover{background:#dff4ee}
.guide{display:flex;flex-direction:column;gap:18px}
.panel{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:20px 22px}
.panel h2{font-family:"Songti SC","STSong","SimSun",serif;font-size:24px;margin:0 0 10px}
.panel h3{font-size:16px;margin:16px 0 7px}
.panel p{margin:7px 0;font-size:14px}
.one-line{font-size:16px;font-weight:700;color:#0f5e57;background:#eaf7f3;border-left:4px solid var(--accent);padding:12px 14px;border-radius:0 10px 10px 0}
.layer-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
@media(max-width:1000px){.layer-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.layer-grid{grid-template-columns:1fr}}
.layer{background:#faf7f0;border:1px solid var(--line);border-radius:12px;padding:12px 13px}
.layer b{display:block;font-size:15px;margin-bottom:4px;color:#0f5e57}
.layer .q{font-size:12.5px;color:var(--muted);min-height:44px}
.layer .out{font-size:12px;margin-top:7px;color:#7c3a0b;font-weight:700}
.tpl-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media(max-width:820px){.tpl-grid{grid-template-columns:1fr}}
.tpl{border:1px solid var(--line);border-radius:12px;padding:13px 14px;background:#fff}
.tpl h4{margin:0 0 7px;font-size:14px;color:var(--accent)}
.tpl .formula{font-size:13.5px;font-weight:700;background:#f4f1e8;border-radius:8px;padding:8px 10px;margin:6px 0}
.tpl .ex{font-size:13px;color:#334155}
.tpl .note{font-size:12px;color:var(--muted);margin-top:6px}
.two-col{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:820px){.two-col{grid-template-columns:1fr}}
.checklist{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media(max-width:760px){.checklist{grid-template-columns:1fr}}
.check{background:#faf7f0;border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:13px}
.check b{color:#0f5e57;margin-right:6px}
.se{display:flex;flex-direction:column;gap:8px}
.se-row{display:grid;grid-template-columns:72px 1fr;gap:10px;background:#faf7f0;border:1px solid var(--line);border-radius:10px;padding:9px 11px;font-size:13px}
.se-row b{color:#0f5e57}
.usage{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media(max-width:820px){.usage{grid-template-columns:1fr}}
.usage .u{background:#faf7f0;border:1px solid var(--line);border-radius:12px;padding:12px 14px}
.usage .u h4{margin:0 0 6px;font-size:14px}
.usage .u ol{margin:0;padding-left:19px;font-size:13px}
.gaps{background:#fff6f6;border:1px solid #f3c6c6;border-radius:12px;padding:12px 14px;font-size:13px;color:#7f1d1d}
.gaps li{margin:4px 0}
.coverage-table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}
.coverage-table th,.coverage-table td{border:1px solid var(--line);padding:6px 8px;text-align:right}
.coverage-table th:first-child,.coverage-table td:first-child{text-align:left}
.coverage-table th{background:#f2ede3}
.load-more{display:block;margin:22px auto 0;border:1px solid var(--accent);background:#fff;color:var(--accent);border-radius:999px;padding:9px 24px;cursor:pointer;font-weight:700}
.load-more:hover{background:#eaf7f3}
.empty{background:var(--card);border:1px dashed var(--line);border-radius:12px;padding:28px;text-align:center;color:var(--muted)}
footer{color:var(--muted);font-size:12px;text-align:center;padding:22px 16px 36px;border-top:1px solid var(--line)}
.kv{display:grid;grid-template-columns:56px 1fr;gap:4px 8px;font-size:13px}
.kv b{color:var(--muted);font-size:11.5px;letter-spacing:.04em;padding-top:2px}
mark{background:#fde68a;padding:0 2px;border-radius:2px}
</style>
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <div class="eyebrow">守中致通 · P-209 应试专项 · 隔离试跑 v17</div>
    <h1>应试判断逻辑库</h1>
    <p>把每一种题型、每一个知识点考法、每一类多知识点复合考法写清：<b>怎么考 → 看到什么 → 先想什么 → 判断依据 → 怎么走 → 易错与边界</b>。逻辑负责验收，系统工程负责拆清。</p>
    <div class="stats" id="heroStats"></div>
  </div>
</header>
<div class="topbar">
  <div class="topbar-inner">
    <nav class="tabs" id="tabs" aria-label="视图切换"></nav>
    <div class="filters" id="filters">
      <input id="search" type="search" placeholder="搜索：题型、知识点、看到什么、依据、题号、关键词…" aria-label="搜索判断逻辑库">
      <div class="chips" id="subjectChips"></div>
    </div>
  </div>
</div>
<main>
  <div class="result-meta" id="resultMeta"></div>
  <section id="app"></section>
</main>
<footer id="foot"></footer>
<script>
const DATA = ${dataJson};
const SUBJECTS = ${JSON.stringify(SUBJECT_ORDER)};
const STYLE = ${JSON.stringify(SUBJECT_STYLE)};
const state = { view: 'guide', subject: '全部', q: '', limitK: 48, limitQ: 36 };
const $ = (s, el=document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = (s) => String(s ?? '').toLowerCase().replace(/\\s+/g, '');
function highlight(text, q) {
  const raw = String(text ?? '');
  if (!q) return esc(raw);
  const idx = raw.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return esc(raw);
  return esc(raw.slice(0, idx)) + '<mark>' + esc(raw.slice(idx, idx + q.length)) + '</mark>' + esc(raw.slice(idx + q.length));
}
function hay(x) { return norm(JSON.stringify(x)); }
function subjTag(s) { const c = STYLE[s] || STYLE['未分科']; return '<span class="tag subj" style="--c:' + c.color + ';--s:' + c.soft + '">' + esc(s) + '</span>'; }
function list(items, ordered=false) { const tag = ordered ? 'ol' : 'ul'; return '<' + tag + '>' + (items || []).map((x) => '<li>' + esc(x) + '</li>').join('') + '</' + tag + '>'; }
function block(label, cls, html) { return '<div class="block ' + cls + '"><span class="label">' + label + '</span>' + html + '</div>'; }
function cardLinks(ids, label='关联真题') {
  if (!ids || !ids.length) return '';
  return '<div class="links">' + ids.map((id) => '<button class="link-btn" data-qid="' + esc(id) + '">' + esc(id) + '</button>').join('') + '</div>';
}
function qSearch(q) { return norm(q); }

const TABS = [
  ['guide', '总纲 · 判据模板'],
  ['types', '题型判断卡'],
  ['knowledge', '考点考法卡'],
  ['composites', '复合考法卡'],
  ['questions', '真题判断卡']
];
function renderChrome() {
  const counts = { guide: '', types: ' ' + DATA.stats.typeCards, knowledge: ' ' + DATA.stats.knowledgeCards, composites: ' ' + DATA.stats.compositeCards, questions: ' ' + DATA.stats.questionCards };
  $('#tabs').innerHTML = TABS.map(([id, label]) => '<button class="tab ' + (state.view === id ? 'active' : '') + '" data-view="' + id + '">' + label + (counts[id] || '') + '</button>').join('');
  $('#heroStats').innerHTML = [
    [DATA.stats.knowledgeCards, '考点考法卡'],
    [DATA.stats.typeCards, '题型判断卡'],
    [DATA.stats.compositeCards, '复合考法卡'],
    [DATA.stats.questionCards, '真题判断卡'],
    [DATA.stats.compositeLinkedQuestions + '/' + DATA.stats.questionCards, '多知识点/多线索挂接'],
    ['6+1', '科目（含未分科）']
  ].map(([n, l]) => '<div class="stat"><b>' + esc(n) + '</b><span>' + esc(l) + '</span></div>').join('');
  $('#filters').style.display = state.view === 'guide' ? 'none' : 'flex';
  $('#subjectChips').innerHTML = ['全部', ...SUBJECTS].map((s) => '<button class="chip ' + (state.subject === s ? 'active' : '') + '" data-subject="' + esc(s) + '">' + esc(s) + '</button>').join('');
  $('#foot').textContent = '离线单文件 · 数据源：825 条考法原卡（待核）+ 五科 149 题方法卡（draft）+ 2026 湖北新高考 I 卷结构 + 物理 14 题待核索引 · 生成于 ' + DATA.generatedAt.slice(0, 19).replace('T', ' ') + ' UTC';
}
function setView(v) { state.view = v; state.limitK = 48; state.limitQ = 36; renderChrome(); render(); window.scrollTo({top: 0, behavior:'smooth'}); }
function setQuery(q) { state.q = q; state.limitK = 48; state.limitQ = 36; render(); }
function matchSubject(x) { return state.subject === '全部' || x.subject === state.subject; }
function matchText(x) { const k = qSearch(state.q); return !k || hay(x).includes(k); }

function renderGuide() {
  const p = DATA.principles;
  const layers = p.layers.map((l) => '<div class="layer"><b>' + esc(l.name) + '</b><div class="q">' + esc(l.question) + '</div><div class="out">' + esc(l.output) + '</div><div class="meta" style="margin-top:5px">' + esc(l.covers) + '</div></div>').join('');
  const tpls = p.sentenceTemplates.map((t) => '<div class="tpl"><h4>' + esc(t.label) + '</h4><div class="formula">' + esc(t.formula) + '</div><div class="ex"><b>例：</b>' + esc(t.example) + '</div><div class="note">' + esc(t.note) + '</div></div>').join('');
  const checklist = p.logicChecklist.map((x) => '<div class="check"><b>' + esc(x.step) + '</b>' + esc(x.question) + '<div class="note" style="color:#596579;font-size:12px;margin-top:3px">做题落点：' + esc(x.examRule) + '</div></div>').join('');
  const se = p.systemsEngineering.map((x) => '<div class="se-row"><b>' + esc(x.step) + '</b><div>' + esc(x.examRule) + '</div></div>').join('');
  const usage = p.usage.map((u) => '<div class="u"><h4>' + esc(u.title) + '</h4><ol>' + u.steps.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ol></div>').join('');
  const gaps = p.gaps.map((g) => '<li>' + esc(g) + '</li>').join('');
  const rows = SUBJECTS.map((s) => { const b = DATA.stats.bySubject[s] || {}; return '<tr><td>' + esc(s) + '</td><td>' + (b.knowledgeCards||0) + '</td><td>' + (b.typeCards||0) + '</td><td>' + (b.compositeCards||0) + '</td><td>' + (b.questionCards||0) + '</td><td>' + (b.compositeLinkedQuestions||0) + '</td><td>' + (b.physicsIndexed||0) + '</td></tr>'; }).join('');
  $('#resultMeta').innerHTML = '<span>先看总纲与四句判据模板，再按“题型→考点→复合→真题”查卡。</span><span>所有卡片均标注状态：待核 / draft / 待核结构。</span>';
  $('#app').innerHTML = '<div class="guide">' +
    '<section class="panel"><h2>一句话总纲</h2><div class="one-line">' + esc(p.oneLine) + '</div>' +
    '<p style="margin-top:12px">“看到什么就想什么”不是背口诀，而是<b>可证伪的做题判断链</b>：信号触发候选，判据确认或排除，边界与反例防止用错，复合卡写清接口与先后顺序。</p>' +
    '<h3>四层结构：每层只回答一个问题</h3><div class="layer-grid">' + layers + '</div></section>' +
    '<section class="panel"><h2>四句判据模板</h2><p>所有题型卡、考点卡、复合卡、真题卡都按这四句展开；缺“依据”或“边界”的句子不算判据。</p><div class="tpl-grid">' + tpls + '</div></section>' +
    '<section class="panel"><h2>逻辑与思维：产出前过速查八环节</h2><div class="checklist">' + checklist + '</div></section>' +
    '<section class="panel"><h2>系统工程：五步三刀落在做题上</h2><div class="se">' + se + '</div></section>' +
    '<section class="panel"><h2>怎么用</h2><div class="usage">' + usage + '</div></section>' +
    '<section class="panel"><h2>覆盖盘点（诚实口径）</h2><table class="coverage-table"><thead><tr><th>科目</th><th>考法卡</th><th>题型卡</th><th>复合卡</th><th>真题卡</th><th>挂复合/多线索</th><th>物理待核索引</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p style="font-size:12.5px;color:#596579;margin-top:8px">说明：真题卡 149 = 数学 19 + 化学 19 + 生物 22 + 英语 67 + 语文 22；物理 14 题仅登记结构（缺第 7 题、答案待核），不混入 149。考点考法卡 825 来自 <code>content/knowledge/exam-structured</code> 原卡，本库只做判据化改写与补全，不改写原卡。</p>' +
    '<h3>待核与缺口</h3><ul class="gaps">' + gaps + '</ul></section></div>';
}
function renderTypes() {
  let items = DATA.typeCards.filter((x) => matchSubject(x) && matchText(x));
  $('#resultMeta').innerHTML = '<span>题型判断卡：筛选后 <b>' + items.length + '</b> / ' + DATA.typeCards.length + ' 张</span><span>每张卡覆盖该题型下全部真题卡；物理 4 张仅结构登记。</span>';
  if (!items.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有题型卡。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + items.map((c) => '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<code>' + esc(c.id) + '</code><span>' + esc(c.status || '') + '</span></div></div></div>' +
    '<div class="meta">' + esc(c.scope) + '</div>' +
    block('怎么考', '', '<p>' + highlight(c.howTested, state.q) + '</p>') +
    block('看到什么', 'see', list(c.see)) +
    block('先想什么', 'think', '<p>' + esc(c.think) + '</p>') +
    block('判断依据', 'basis', list(c.basis)) +
    '<details open><summary>动作链 · 出口 · 易错（' + c.steps.length + ' 步）</summary><div class="detail-body">' + block('怎么走', 'think', list(c.steps, true)) + block('出口形态', '', '<p>' + esc(c.answerForm) + '</p>') + block('常见坑', 'warn', list(c.traps)) + '</div></details>' +
    '<div class="meta">覆盖真题 <b>' + c.questionIds.length + '</b> 题' + (c.physicsRefs.length ? ' · 物理结构索引 ' + c.physicsRefs.length + ' 题' : '') + '</div>' + cardLinks(c.questionIds) + (c.physicsRefs.length ? '<div class="meta">物理题：' + c.physicsRefs.map(esc).join('、') + '</div>' : '') + '</article>').join('') + '</div>';
}
function renderKnowledge() {
  const all = DATA.knowledgeCards.filter((x) => matchSubject(x) && matchText(x));
  const shown = all.slice(0, state.limitK);
  $('#resultMeta').innerHTML = '<span>考点考法卡：筛选后 <b>' + all.length + '</b> / ' + DATA.knowledgeCards.length + ' 张，当前显示 ' + shown.length + ' 张</span><span>每张：怎么考 · 看到什么 · 先想什么 · 判断依据 · 判句 · 步骤/易错/边界</span>';
  if (!all.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有考点考法卡。可清空搜索或切换科目。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + shown.map((c) => '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<span>' + esc(c.boardName) + '</span><code>' + esc(c.id) + '</code><span>' + esc(c.reviewStatus) + '</span></div></div></div>' +
    block('怎么考', '', '<p>' + highlight(c.angles.join('；'), state.q) + '</p>') +
    block('看到什么', 'see', '<ul>' + c.see.map((x) => '<li>' + highlight(x, state.q) + '</li>').join('') + '</ul>') +
    block('先想什么', 'think', '<p>' + highlight(c.think, state.q) + '</p>') +
    block('判断依据', 'basis', '<p>' + highlight(c.basis, state.q) + '</p>') +
    '<div class="sentence">' + highlight(c.sentence, state.q) + '</div>' +
    '<details><summary>怎么走 · 易错 · 边界（' + c.steps.length + ' 步，' + c.pitfalls.length + ' 坑）</summary><div class="detail-body">' + block('怎么走', 'think', list(c.steps, true)) + block('易错', 'warn', list(c.pitfalls)) + block('边界 / 不是它', 'basis', '<p>' + highlight(c.boundary || '（原卡未给边界）', state.q) + '</p>') + '<div class="meta">来源：' + esc(c.sourceRefs[0].file) + ' · ' + esc(c.cardId || '') + ' · ' + esc(c.derivation) + '</div></div></details>' +
    '</article>').join('') + '</div>' + (shown.length < all.length ? '<button class="load-more" data-more="knowledge">再显示 60 张（剩余 ' + (all.length - shown.length) + '）</button>' : '');
}
function renderComposites() {
  let items = DATA.compositeCards.filter((x) => matchSubject(x) && matchText(x));
  $('#resultMeta').innerHTML = '<span>复合考法卡：筛选后 <b>' + items.length + '</b> / ' + DATA.compositeCards.length + ' 张</span><span>多知识点复合看“接口+顺序”；英语“多线索复合”看同时满足的线索；物理 4 张仅结构待核。</span>';
  if (!items.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有复合考法卡。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + items.map((c) => '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<span class="tag" style="background:#fff7ed;color:#9a3412">' + esc(c.kind) + '</span><code>' + esc(c.id) + '</code></div></div></div>' +
    '<div class="comp-chips">' + c.components.map((x) => '<span class="comp-chip">' + highlight(x, state.q) + '</span>').join('') + '</div>' +
    block('怎么复合', '', '<p>' + highlight(c.howCombine, state.q) + '</p>') +
    block('看到什么', 'see', list(c.see)) +
    block('先想什么', 'think', '<p>' + highlight(c.think, state.q) + '</p>') +
    block('判断依据', 'basis', list(c.basis)) +
    '<div class="interface"><b>接口：</b>' + highlight(c.interface, state.q) + '</div>' +
    '<details open><summary>先后顺序 · 常见坑 · 关联题</summary><div class="detail-body">' + block('先后顺序', 'think', list(c.order, true)) + block('常见坑', 'warn', list(c.traps)) +
    '<div class="meta">关联真题 ' + c.questionIds.length + ' 题' + (c.physicsRefs.length ? ' · 物理结构 ' + c.physicsRefs.map(esc).join('、') : '') + ' · ' + esc(c.status || '') + '</div>' + cardLinks(c.questionIds) + '</div></details></article>').join('') + '</div>';
}
function renderQuestions() {
  const all = DATA.questionCards.filter((x) => matchSubject(x) && matchText(x));
  const shown = all.slice(0, state.limitQ);
  $('#resultMeta').innerHTML = '<span>真题判断卡：筛选后 <b>' + all.length + '</b> / ' + DATA.questionCards.length + ' 张，当前显示 ' + shown.length + ' 张</span><span>五科 149 题（物理 14 题待核，只登记结构）</span>';
  if (!all.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有真题判断卡。' + (state.subject === '物理' ? '物理 14 题答案待核，本库只登记题型/复合结构，见总纲缺口。' : '') + '</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + shown.map((q) => '<article class="card" data-id="' + esc(q.id) + '"><div class="card-head"><div><h3>' + esc(q.subject) + ' 第 ' + q.n + ' 题 · ' + highlight(q.short, state.q) + '</h3><div class="meta">' + subjTag(q.subject) + '<span>' + esc(q.type) + (q.sectionName ? ' · ' + esc(q.sectionName) : '') + '</span><code>' + esc(q.id) + '</code><span>' + esc(q.reviewStatus) + '</span></div></div></div>' +
    '<div class="meta"><b>知识点标注：</b>' + highlight(q.knowledge, state.q) + '</div>' +
    block('看到什么', 'see', list(q.see)) +
    block('先想什么', 'think', '<p>' + highlight(q.think, state.q) + '</p>') +
    block('判断依据', 'basis', '<p>' + highlight(q.basis, state.q) + '</p>') +
    '<details><summary>思考链 · 作答形态 · 易错（' + q.steps.length + ' 步）</summary><div class="detail-body">' + block('怎么走', 'think', list(q.steps, true)) + block('作答形态', '', '<p>' + highlight(q.answerForm, state.q) + '</p>') + block('易错', 'warn', list(q.pitfalls)) + '<div class="meta">关联题型：' + esc(q.typeCardId) + ' · 复合卡：' + (q.compositeIds.length ? q.compositeIds.map(esc).join('、') : '无（按单点题处理）') + '</div>' +
    (q.compositeIds.length ? '<div class="links">' + q.compositeIds.map((id) => '<button class="link-btn" data-comp="' + esc(id) + '">' + esc(id) + '</button>').join('') + '</div>' : '') + '</div></details></article>').join('') + '</div>' + (shown.length < all.length ? '<button class="load-more" data-more="questions">再显示 40 题（剩余 ' + (all.length - shown.length) + '）</button>' : '');
}
function render() {
  renderChrome();
  if (state.view === 'guide') renderGuide();
  else if (state.view === 'types') renderTypes();
  else if (state.view === 'knowledge') renderKnowledge();
  else if (state.view === 'composites') renderComposites();
  else renderQuestions();
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.dataset.view) { setView(t.dataset.view); return; }
  if (t.dataset.subject) { state.subject = t.dataset.subject; state.limitK = 48; state.limitQ = 36; render(); return; }
  if (t.dataset.more === 'knowledge') { state.limitK += 60; renderKnowledge(); return; }
  if (t.dataset.more === 'questions') { state.limitQ += 40; renderQuestions(); return; }
  if (t.dataset.qid) { state.view = 'questions'; state.subject = '全部'; state.q = t.dataset.qid; $('#search').value = state.q; state.limitQ = 40; render(); window.scrollTo({top: 0, behavior:'smooth'}); return; }
  if (t.dataset.comp) { state.view = 'composites'; state.subject = '全部'; state.q = t.dataset.comp; $('#search').value = state.q; render(); window.scrollTo({top: 0, behavior:'smooth'}); return; }
});
$('#search').addEventListener('input', (e) => setQuery(e.target.value.trim()));
window.__examLogic = { data: DATA, state, setView, setQuery };
render();
</script>
</body>
</html>`;
}
