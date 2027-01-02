import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { applyPriorityPatch, PACKAGE_VERSION } from './priority-patch.mjs';
import { applyAuditPatch } from './audit-patch.mjs';
import { applyV34Candidate, V34_META } from './v34-candidate-patch.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RUNS_DIR = path.dirname(HERE);
const P209_DIR = path.dirname(RUNS_DIR);
const ROOT = path.resolve(HERE, '../../../../../../..');
const EXAM_DIR = path.join(ROOT, '学业工作台/content/knowledge/exam-structured');
const BOARDS_DIR = path.join(ROOT, '学业工作台/content/knowledge/boards');
const QUIZ_BANK_WL = path.join(ROOT, '学业工作台/content/quiz/banks/gk2026-hb-WL.json');
const PHYSICS_JUDGMENT_FILE = path.join(RUNS_DIR, '物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const DATA_DIR = path.join(HERE, 'data');
const SUPP_DIR = path.join(DATA_DIR, '补编');
const OUT_JSON = path.join(DATA_DIR, '应试判断逻辑库.json');
const OUT_HTML = path.join(HERE, 'index.html');
const SIGNAL_DRAFT_FILE = path.join(DATA_DIR, 'signal-cards-draft.json');
const SIGNAL_LAYER_VERSION = 'v0.1.0-draft';

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const uniq = (arr) => [...new Set(arr.filter(Boolean))];
const BASE_DATE = process.env.P209_BUILD_DATE || '2026-12-31T21:06:16+08:00';
const clip = (s, n) => { const t = clean(s); return t.length > n ? t.slice(0, Math.max(1, n - 1)).trim() + '…' : t; };
const plain = (s) => clean(s).replace(/[，。；、！？：:「」“”"'（）()\s]/g, '');
const overlaps = (a, b) => {
  const x = plain(a), y = plain(b);
  if (!x || !y) return false;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x];
  return (s.length >= 8 && l.includes(s)) || (s.length >= 4 && l.length >= 12 && l.includes(s));
};
const stripFeedback = (s) => clean(s).replace(/^不对[：:]\s*/, '').replace(/^对[：:]\s*/, '').replace(/[。；;]+$/, '');

function parseContrasts(value) {
  const out = [];
  const seen = new Set();
  const re = /与[「“]([^」”]+)[」”](?:[^。；=：]*?)(?:边界|差异)[=：]([^。；]+)/g;
  let m;
  while ((m = re.exec(value))) {
    const name = clean(m[1]), text = clean(m[2]);
    if (name && text && !seen.has(name)) { seen.add(name); out.push({ name, text }); }
  }
  if (!out.length) {
    const re2 = /与([^，。；、=：“”「」]{2,20}?)(?:的)?(?:边界|差异)[=：]([^。；]+)/g;
    let mm;
    while ((mm = re2.exec(value))) {
      const name = clean(mm[1]), text = clean(mm[2]);
      if (name && text && !seen.has(name)) { seen.add(name); out.push({ name, text }); }
    }
  }
  return out;
}

function pickCue(r, angles, mothers) {
  const joined = [angles[0], mothers[0]].filter(Boolean).join('；');
  const quoted = [...joined.matchAll(/[「“]([^」”]{3,70})[」”]/g)].map((m) => clean(m[1])).filter((x) => x.length >= 3);
  if (quoted.length) return quoted[0];
  return clean(mothers[0] || angles[0] || r.name);
}

function buildKnowledgeSee(angles, mothers, isIndirect) {
  const raw = [];
  if (isIndirect) raw.push({ kind: 'note', text: '在情境或选项中被提及，需与相邻概念辨析（原卡注明：高考不直接考查该术语）' });
  if (angles[0] && !(isIndirect && /不直接考查/.test(angles[0]))) raw.push({ kind: 'signal', text: angles[0] });
  if (angles[1]) raw.push({ kind: 'scope', text: angles[1] });
  if (mothers[0] && plain(mothers[0]).length >= 10 && !raw.some((x) => overlaps(x.text, mothers[0]))) raw.push({ kind: 'example', text: mothers[0] });
  const labels = { note: '说明：', signal: '题干信号：', scope: '题型/设问：', example: '题干例：' };
  return raw.slice(0, 3).map((x) => labels[x.kind] + x.text);
}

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

// 2. 825 条知识点考法卡（v2：对比例解析 + 三句判据 + 判定链）
const knowledgeCards = [];
const knowledgeMissing = { angles: 0, steps: 0, pitfalls: 0, gate: 0, keyStep: 0, boundary: 0, contrast: 0 };
let contrastPairCount = 0;
let contrastMultiCount = 0;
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
    const sourceName = clean(r.source?.src_name || '');
    let keyStep = '';
    const ki = gaokao.indexOf('关键一步');
    if (ki >= 0) {
      keyStep = gaokao.slice(ki).replace(/^关键一步[是：:=]*/, '').split(/[；。]/)[0].trim();
    }
    const contrasts = parseContrasts(value);
    const primary = contrasts[0] || null;
    let boundary = primary?.text || value.match(/边界[=：]([^；。]+)/)?.[1]?.trim() || gaokao.match(/边界[=：]([^；。]+)/)?.[1]?.trim() || '';
    if (!boundary) boundary = value.match(/与「[^」]+」[^=：]*的差异[=：]([^；。]+)/)?.[1]?.trim() || '';
    const contrastName = primary?.name || '';
    const contrastText = primary?.text || '';
    const criterion = keyStep || steps[0] || '';
    const isIndirect = /不直接考查/.test(angles[0] || '') || /不直接考查/.test(mothers[0] || '');
    const cue = pickCue(r, angles, mothers);
    const see = buildKnowledgeSee(angles, mothers, isIndirect);
    const recognize = isIndirect
      ? `看到「${r.name}」在情境或选项中被提及（高考多不直接考名词本身），先想它的定义边界（${boundary}），不靠背名词。`
      : `看到「${cue}」，先想「${r.name}」这一考法。`;
    const judge = contrastName
      ? `发现关键落点「${criterion}」，并且符合边界「${boundary}」，就判为「${r.name}」（不是「${contrastName}」）。`
      : `发现关键落点「${criterion}」，符合边界「${boundary}」，就判为「${r.name}」。`;
    const exclude = contrastName
      ? `若题干更像「${contrastName}」（${contrastText}），就不是「${r.name}」，改走「${contrastName}」。`
      : `若触发易错「${pitfalls[0] || ''}」，说明判据没对上，回查「${r.name}」边界，不要硬套。`;
    const sentenceParts = { recognize, judge, exclude };
    const sentence = `${recognize}${judge}${exclude}`;
    const think = `先想「${r.name}」：抓「${clip(criterion, 62)}」作为入口${contrastName ? `；题面若更像「${contrastName}」先改道` : ''}。`;
    const basis = uniq([note, keyStep ? `关键一步：${keyStep}` : '', boundary ? `边界：${boundary}` : '']).join('；') || note || angles[0] || r.name;
    const logic = {
      signal: cue,
      candidate: r.name,
      criterion,
      boundary,
      contrast: contrastName,
      check: pitfalls[0] || steps[steps.length - 1] || ''
    };
    if (!angles.length) knowledgeMissing.angles++;
    if (!steps.length) knowledgeMissing.steps++;
    if (!pitfalls.length) knowledgeMissing.pitfalls++;
    if (!basis) knowledgeMissing.gate++;
    if (!keyStep) knowledgeMissing.keyStep++;
    if (!boundary) knowledgeMissing.boundary++;
    if (!contrasts.length) knowledgeMissing.contrast++;
    contrastPairCount += contrasts.length;
    if (contrasts.length > 1) contrastMultiCount++;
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
      think,
      basis,
      basisParts: { note, keyStep, criterion, contrastName, contrasts, boundary, sourceName },
      boundary,
      sentence,
      sentenceParts,
      logic,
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
    const toolChoices = (card.toolChoices || []).map((x) => ({
      name: clean(x.name),
      correct: !!x.correct,
      feedback: stripFeedback(x.feedback)
    })).filter((x) => x.name);
    const correct = toolChoices.find((x) => x.correct);
    const wrongChoices = toolChoices.filter((x) => !x.correct);
    if (!correct || !wrongChoices.length) throw new Error(`方法卡工具选项不完整：${q.id}`);
    const correctFeedback = correct.feedback;
    const answerForm = clean(card.answer?.form || card.answerForm);
    const answerCheck = clean(card.answer?.check || card.answerCheck);
    const basis = uniq([
      correctFeedback,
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
    const shortName = clean(card.short) || clean(q.knowledge);
    const typeLabel = `${q.type}${q.sectionName ? '·' + q.sectionName : ''}`;
    const recognize = `看到「${see[0] || clean(q.knowledge) || q.id}」，先判题型「${typeLabel}」，锁定考法「${shortName}」。`;
    const judge = `发现「${correctFeedback}」，就选工具「${toolName}」。`;
    const exclude = wrongChoices[0]
      ? `若第一反应是「${wrongChoices[0].name}」，就不是本题工具：${wrongChoices[0].feedback}`
      : `若第一反应不是「${toolName}」，按错项反馈换工具。`;
    const sentenceParts = { recognize, judge, exclude };
    const sentence = `${recognize}${judge}${exclude}`;
    const logic = {
      signal: see[0] || '',
      candidate: shortName,
      tool: toolName,
      criterion: correctFeedback,
      check: answerCheck || pitfalls[0] || ''
    };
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
      short: shortName,
      toolName,
      toolChoices,
      toolExclusions: wrongChoices,
      see,
      think: `先判题型与考法「${shortName}」${toolName ? `，再选工具「${toolName}」` : ''}`,
      basis,
      basisParts: { correctFeedback, answerCheck, toolName },
      sentence,
      sentenceParts,
      logic,
      steps,
      answerForm,
      answerCheck,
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
    status: '结构索引：题级判断与答案见正式物理15题判断卡-v1.0.1'
  };
});
const physicsMap = new Map(physicsIndex.map((x) => [x.id, x]));
if (physicsIndex.some((x) => !x.typeCardId)) throw new Error('物理题存在未映射题型');

// 5. 题型卡：三句判据 + 题型边界 + 判定链
const TYPE_BOUNDARY = {
  'QT-SX-CHOICE': '若设问允许两个及以上正确项、或评分含“部分选对得分”，就不是单选题，改走多选题；若要求写过程、按步给分，改走解答题。',
  'QT-SX-MULTI': '若明确四选一且只有 1 个正确项，不是多选题，改走单选题；若只要求写最终结果，改走填空题。',
  'QT-SX-FILL': '若给出 A/B/C/D 选项或要求写证明、解答过程，不是填空题，改走单选题或解答题。',
  'QT-SX-SOLVE': '若只需提交最终结果、没有过程分，不是解答题，改走填空或选择题。',
  'QT-HX-CHOICE': '若设问要求书写方程式、计算过程或多问踩点，不是单选题，改走对应第 16—19 题解答题。',
  'QT-HX-INDUSTRY': '若主线是有机物官能团转化或装置制备与产率，不是化工流程题，改走有机合成或实验制备题。',
  'QT-HX-ORGANIC': '若主线是无机矿石/废料流程或实验装置与产率，不是有机推断题，改走化工流程或实验制备题。',
  'QT-HX-EXPLAB': '若主线是有机合成路线或无机流程分离，不是制备实验题，改走有机合成或化工流程题。',
  'QT-HX-PRINCIPLE': '若主线是元素/流程/有机/装置，不是反应原理题，改走对应第 16—18 题。',
  'QT-SW-CHOICE': '若设问要求写实验思路、原因或按空给分，不是单选题，改走实验题或填空题。',
  'QT-SW-EXPLAB': '若只是概念/关系填空且不要求实验设计或结果分析，不是实验题，改走单选题或填空题。',
  'QT-SW-FILL': '若要求设计实验步骤或分析实验原则，不是填空题，改走实验题。',
  'QT-YY-LISTENING': '若材料是文字阅读而非听力原文，不是听力题，改走阅读理解/七选五/完形/语法填空；缺真实音频时只做听后复盘。',
  'QT-YY-READING': '若任务是把句子填回文中空格（A—G 七选五）或在一篇短文中选词填空，不是阅读理解，改走七选五或完形填空。',
  'QT-YY-SEVENFIVE': '若选项是 A—D 四选一且针对单句/单空，不是七选五，改走阅读理解或完形填空。',
  'QT-YY-CLOZE': '若空格在语法填空中改词形/填虚词且无选项，不是完形填空，改走语法填空。',
  'QT-YY-GRAMMAR': '若给出 A—D 选项考语篇词义，不是语法填空，改走完形填空；若选项是句子归位，改走七选五。',
  'QT-YY-APPWRITE': '若要求续写故事、给两段首句，不是应用文，改走读后续写。',
  'QT-YY-CONTINUATION': '若要求写书信/投稿/通知且给要点，不是读后续写，改走应用文。',
  'QT-YW-INFO': '若材料是小说/散文或文言文/诗歌，不是信息类文本，改走文学类、文言文或诗歌阅读。',
  'QT-YW-LIT': '若材料是新闻/说明文/非连续文本，不是文学类文本，改走信息类文本。',
  'QT-YW-CLASSICAL': '若材料是古代诗歌或现代文，不是文言文阅读，改走诗歌鉴赏或现代文阅读。',
  'QT-YW-POETRY': '若材料是散文/小说或文言文，不是古诗，改走文学类或文言文阅读。',
  'QT-YW-DICTATION': '若要求翻译/赏析/断句，不是默写，改走文言文阅读或诗歌鉴赏；开放题先看文体限定。',
  'QT-YW-LANGUAGE': '若任务在阅读文本内考内容理解/鉴赏，不是语言文字运用，改走对应阅读题。',
  'QT-YW-ESSAY': '若题目要求写应用文/填空/简答而非不少于 800 字材料作文，不是写作题，改走对应题型。',
  'QT-WL-CHOICE': '若设问允许多个正确项，不是单选题，改走多选题；答案待核前只作结构登记。',
  'QT-WL-MULTI': '若四选一且只有一个正确项，不是多选题，改走单选题；答案待核前只作结构登记。',
  'QT-WL-EXPLAB': '若设问是计算题而非实验原理/数据处理，不是实验题，改走计算题；答案待核。',
  'QT-WL-CALC': '若设问是实验操作/读数/误差分析，不是计算题，改走实验题；答案待核。'
};
const physicsJudgmentSource = readJson(PHYSICS_JUDGMENT_FILE);
const physicsTypeMap = new Map((physicsJudgmentSource.typeCards || []).map((c) => [c.id, c]));
const typeCards = (typeSource.cards || []).map((c) => {
  if (c.subject === '物理') {
    const formal = physicsTypeMap.get(c.id);
    if (!formal) throw new Error('正式物理判断卡缺少题型卡：' + c.id);
    return { ...formal, boundary: formal.boundary, sentenceParts: formal.sentenceParts, logic: formal.logic, questionIds: [], physicsRefs: [] };
  }
  const boundary = TYPE_BOUNDARY[c.id] || `若作答方式与「${c.scope}」不符，就不是「${c.name}」，改走对应题型卡。`;
  const sentenceParts = {
    recognize: `拿到题面，${c.see[0] || '先看设问与作答要求'}；先想「${c.name}」：${c.think}`,
    judge: `发现题面符合「${c.scope}」，且设问出口是「${c.answerForm}」，就判为「${c.name}」；依据是「${c.basis[0]}」。`,
    exclude: boundary
  };
  const logic = {
    signal: c.see[0] || '',
    candidate: c.name,
    criterion: `${c.scope}${c.answerForm}`,
    boundary,
    check: c.traps[0] || ''
  };
  return { ...c, boundary, sentenceParts, logic, questionIds: [], physicsRefs: [] };
});
const typeMap = new Map(typeCards.map((c) => [c.id, c]));
for (const q of questionCards) typeMap.get(q.typeCardId).questionIds.push(q.id);
for (const p of physicsIndex) typeMap.get(p.typeCardId).physicsRefs.push(p.id);

// 6. 复合考法卡：三句判据 + 接口边界 + 判定链 + 题号映射
const qMap = new Map(questionCards.map((q) => [q.id, q]));
const fiveSubjectCompositeCards = (compositeSource.cards || []).filter((c) => c.subject !== '物理').map((c) => {
  const components = c.components || [];
  const isMultiClue = c.kind === '多线索复合';
  const boundary = isMultiClue
    ? `若只看一条线索就能定答案、不需要同时满足「${components.join('、')}」，就不是多线索复合，改走对应题型卡。`
    : `若题干只考「${components[0]}」而无需通过「${c.interface}」进入后续步骤，就不是本复合，改走单点考法卡。`;
  const rawSignal = (c.see && c.see[0]) || c.name;
  const signal = clean(rawSignal).replace(/^看到[，,：:]?\s*/, '');
  const sentenceParts = {
    recognize: `看到「${signal}」，先想「${c.name}」这一类${c.kind}。`,
    judge: `发现题干同时出现「${components.join('、')}」，并且靠「${c.interface}」接上，就判为「${c.name}」。`,
    exclude: boundary
  };
  const logic = {
    signal: (c.see && c.see[0]) || '',
    candidate: c.name,
    components,
    criterion: c.howCombine || '',
    interface: c.interface || '',
    boundary,
    check: (c.traps && c.traps[0]) || (c.order && c.order[c.order.length - 1]) || ''
  };
  return { ...c, boundary, sentenceParts, logic, questionIds: c.questionIds || [], physicsRefs: [] };
});
const physicsCompositeCards = (physicsJudgmentSource.compositeCards || []).map((c) => ({
  ...c,
  kind: '多知识点复合',
  questionIds: [],
  physicsRefs: (c.questionIds || []).slice()
}));
const compositeCards = [...fiveSubjectCompositeCards, ...physicsCompositeCards];
const compMap = new Map(compositeCards.map((c) => [c.id, c]));

// 6.5 优先队列修订（v2.1.1：确认边界、keyStep 回填、绝对化措辞改写）
const priorityPatchStats = applyPriorityPatch(knowledgeCards, knowledgeMissing);

// 6.6 AI 审定修订回写（v2.1.2：v32 逐条审定 924 条；v2.1.3：v33 抽检遗留叶 72 条追加为 seq 925–996；按卡按路径顺序应用，before 必须与生成值逐字一致）
const auditPatchStats = applyAuditPatch({ typeCards, knowledgeCards, compositeCards, questionCards });

// 6.65 v34 正式补丁（D2 结构卡分层路由 / D3 联动卡 / D5 0276 别名重定向）：在 audit 之后、6.7 反向索引之前做结构迁移；
// 降级卡移入 plateChecklists 且清空 questionIds，6.7 只对保留的 compositeCards 派生，保证双向闭合。v2.1.4 正式回写链，逐卡逐叶变更见 data/changes.json。
const v34 = applyV34Candidate({ knowledgeCards, compositeCards, questionCards });
const { plateChecklists, relations: candidateRelations, gaps: candidateGaps, changes: candidateChanges, dispositions: candidateDispositions } = v34;

// 6.7 反向索引（复合卡 → 真题）：在 priority/audit/v34 补丁之后派生，保证与补丁后的复合卡 questionIds 双向闭合（v2.1.3 起；修「先派生后补丁」导致真题 compositeIds 残留旧复合引用）
for (const q of questionCards) q.compositeIds = [];
for (const c of compositeCards) {
  const ids = [...c.questionIds, ...c.physicsRefs];
  if (!ids.length) throw new Error(`复合卡未挂题：${c.id}`);
  for (const id of c.questionIds) {
    if (!qMap.has(id)) throw new Error(`复合卡 ${c.id} 引用了不存在的真题 ${id}`);
    qMap.get(id).compositeIds.push(c.id);
  }
  for (const id of c.physicsRefs) {
    if (!physicsMap.has(id)) throw new Error(`复合卡 ${c.id} 引用了不存在的物理题 ${id}`);
  }
}
for (const q of questionCards) q.compositeIds = uniq(q.compositeIds);

// 7. 总纲 / 判据模板
const PRINCIPLES = {
  schema: 'p209/exam-judgment-principles/v3',
  oneLine: '模型负责提出，逻辑负责验收；看到信号只负责“想到候选”，判据和边界负责“确认或排除”。',
  layers: [
    { id: 'type', name: '题型层', question: '这道题长什么样、怎么设问、怎么作答？', output: '题型判断卡（30 张）', covers: '2026 湖北新高考 I 卷五科 149 题 + 物理 15 题结构索引' },
    { id: 'knowledge', name: '知识点考法层', question: '这个知识点在高考里怎么考？看到什么信号想到它？判据和边界是什么？', output: '考点考法卡（825 张）', covers: '数学 76 / 化学 15 / 生物 251 / 语文 46 / 英语 68 / 物理 363 / 未分科 6' },
    { id: 'composite', name: '复合考法层', question: '两个以上知识点通过什么接口耦合？先做什么后做什么？', output: `复合考法卡（${compositeCards.length} 张；v2.1.4 D2 另列 ${plateChecklists.length} 张降级板块考点清单）`, covers: `v2.1.3 基线 51 张（五科 44 + 物理 7）；v2.1.4 D2 撤销 11 张跨题复合（CP-SW-01/02/04/06/11/12/14、CP-YW-01/02/03/05）并把 CP-SW-09 收窄为 SW-19(2)→(3) 真链，余 ${compositeCards.length} 张（五科 ${compositeCards.filter((c) => c.subject !== '物理').length} + 物理 ${compositeCards.filter((c) => c.subject === '物理').length}）；降级卡整体移入 plateChecklists，不占复合层计数` },
    { id: 'question', name: '真题实例层', question: '这一道真题具体怎么判、怎么走、怎么验？', output: '题级判断卡（149 张）', covers: '数学 19 / 化学 19 / 生物 22 / 英语 67 / 语文 22；物理 15 题题级判断卡与方法卡见正式源' }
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
  failureModes: [
    { code: 'F1', name: '信号漏看', examRule: '题干条件、设问、限定词没转成候选题型；回查“看到什么（识别句）”，逐字圈条件。' },
    { code: 'F2', name: '考点误判', examRule: '候选方向对了但边界没过；回查“排除句”和「与相邻概念的分界」，确认不是另一侧。' },
    { code: 'F3', name: '依据错用', examRule: '定义、定理、规则用错或漏条件；回查“判断依据 / 关键一步”，写清所用定理的适用条件。' },
    { code: 'F4', name: '步骤漏项', examRule: '思路对但步骤、取等、定义域、单位、格式漏了；回查“怎么走”与“检查点”，按出口形态验收。' }
  ],
  usage: [
    { title: '学一个新考法', steps: ['先读“怎么考”：知道命题人用什么载体与设问', '再背“看到什么→先想什么”：建立检索线索', '最后看“判断依据 + 边界 + 易错”：把口诀升级成可判定规则', '用一道真题卡验证：能说出主考法、接口、检查点，才算有数'] },
    { title: '做整卷时', steps: ['先扫全卷题型与分值，定作战顺序', '每题 10—30 秒走压缩四句：看到什么→先想什么→依据什么→怎么验', '2—3 分钟无入口就标记跳过，先拿稳分'] },
    { title: '错题回炉时', steps: ['先定位错在哪一层：题型误判 / 信号没看到 / 依据错 / 边界漏 / 计算或表达错', '回到对应题型卡与考法卡，指出失守的那条判据', '遮住答案重做，通过后再排下一次复习'] },
    { title: '建新卡时', steps: ['一卡一主考法，命名用“知识点 + 设问/动作”', '四句必须齐全：看到什么、先想什么、依据什么、边界/易错', '复合卡必须写接口与顺序，不能只把两个知识点并排', '标明来源、状态（草稿/试跑/待教师审定），不把草案冒充定稿'] }
  ],
  gaps: [
    'v2.1.3 在 v2.1.2 基础上完成 v33 抽检遗留叶小补丁回写（修订候选 v33：判断库 72 条 / 模型层 6 条，D1=A）：判断库 72 条追加进构建链 audit-patch（seq 925–996，硬伤修复 62 / 表述修复 10，覆盖 17 张卡：考点 15 / 复合 1 / 真题 1；其中 26 条与 v32 同卡同叶形成先后链），把「单叶改对、同卡其他叶残留旧表述/旧互斥路由/叠句」逐叶补齐；CP-YW-04 复合卡按真题收窄为 GK2026-YW-16 单题内部真链（questionIds 只留 GK2026-YW-16，去掉独立选非题 GK2026-YW-15）；本库 1,055 张卡（30 题型 + 825 考点 + 51 复合 + 149 真题）不变。',
    'v2.1.2 在 v2.1.1 优先队列修订基础上完成 AI 逐条审定修订回写（审定 1,234 张：通过 850 / 需修改 384）：把修订候选 v32 的 924 条判断库字段级修订（硬伤修复 654 / 表述修复 270，覆盖 196 张卡：考点 889 / 复合 6 / 真题 29）原生并入构建链 audit-patch；物理 15 题判断卡同源升 v1.0.2（13 条修订，其中复合卡 2 / 题级卡 11）；本库 1,055 张卡（30 题型 + 825 考点 + 51 复合 + 149 真题）不变。',
    '四层句式由规则抽取与改写而来，语义仍需六科教师逐条审定，不能当定稿。',
    '825 条考法卡已从原卡 value 解析出对比例（825/825 有对比边界；其中 110 条有两组对比），并去掉生成时的截断省略号；原卡自身的「……」填空保留原样。',
    'v19 判断库物理索引 15 题（含第 7 题，以正式「物理15题判断卡-v1」v1.0.2 为源）；物理 15 题题级判断卡与方法卡见该正式源与 v32 正式方法卡源，不混入五科 149 张真题卡。',
    '英语听力 20 题缺真实音频，当前仅用题库所附录音原文做听后复盘，不冒充真实听力训练。',
    '五科 149 张方法卡均为 draft（数学 19 来自 v7，化学 19、生物 22、英语 67、语文 22 来自 v9/v10/v13/v14），物理 15 张方法卡为独立正式源 v32（draft）；v2.1 已补齐每题四个工具选项与三错项排除，仍需教师审定后才宜写“已过关”。',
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
const knowledgeWithContrasts = knowledgeCards.filter((c) => c.basisParts.contrasts.length > 0).length;
const questionToolChoiceTotal = questionCards.reduce((n, q) => n + q.toolChoices.length, 0);
const questionWithToolExclusions = questionCards.filter((q) => q.toolExclusions.length > 0).length;
const typeWithSentenceParts = typeCards.filter((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)).length;
const typeWithLogic = typeCards.filter((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.boundary && c.logic.check)).length;
const knowledgeWithSentenceParts = knowledgeCards.filter((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)).length;
const knowledgeWithLogic = knowledgeCards.filter((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.boundary && c.logic.check)).length;
const compositeWithSentenceParts = compositeCards.filter((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)).length;
const compositeWithLogic = compositeCards.filter((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.interface && c.logic.check)).length;
const questionWithSentenceParts = questionCards.filter((q) => !!(q.sentenceParts.recognize && q.sentenceParts.judge && q.sentenceParts.exclude)).length;
const questionWithLogic = questionCards.filter((q) => !!(q.logic.signal && q.logic.candidate && q.logic.tool && q.logic.criterion && q.logic.check)).length;
const judgmentCoverage = {
  totalCards: typeCards.length + knowledgeCards.length + compositeCards.length + questionCards.length,
  withSentenceParts: typeWithSentenceParts + knowledgeWithSentenceParts + compositeWithSentenceParts + questionWithSentenceParts,
  withLogic: typeWithLogic + knowledgeWithLogic + compositeWithLogic + questionWithLogic,
  layers: {
    type: { total: typeCards.length, sentenceParts: typeWithSentenceParts, logic: typeWithLogic },
    knowledge: { total: knowledgeCards.length, sentenceParts: knowledgeWithSentenceParts, logic: knowledgeWithLogic },
    composite: { total: compositeCards.length, sentenceParts: compositeWithSentenceParts, logic: compositeWithLogic },
    question: { total: questionCards.length, sentenceParts: questionWithSentenceParts, logic: questionWithLogic }
  }
};
const stats = {
  knowledgeCards: knowledgeCards.length,
  typeCards: typeCards.length,
  compositeCards: compositeCards.length,
  questionCards: questionCards.length,
  physicsIndexed: physicsIndex.length,
  compositeLinkedQuestions: compositeLinkedIds.size,
  compositeCoveragePct: Math.round((compositeLinkedIds.size / questionCards.length) * 1000) / 10,
  typeQuestionCoveragePct: 100,
  knowledgeWithContrasts,
  knowledgeContrastPairs: contrastPairCount,
  knowledgeContrastMulti: contrastMultiCount,
  questionToolChoiceTotal,
  questionWithToolExclusions,
  typeWithSentenceParts,
  compositeWithSentenceParts,
  judgmentCoverage,
  knowledgeMissing,
  knowledgeBySubject,
  bySubject,
  // v34 候选新增口径（D2 降级清单不计入四层 judgmentCoverage，单独计数）
  plateChecklistCards: plateChecklists.length,
  candidateRelations: candidateRelations.length,
  candidateGaps: candidateGaps.length,
  candidateDispositions: candidateDispositions.length
};

// 8.5 第 5 层：命题信号卡 signalCards（独立顶层；卡片状态草案·未审定；不计入四层计数；3 别名仅索引）
const signalDraft = readJson(SIGNAL_DRAFT_FILE);
const SIGNAL_CARD_IDS = ['SIG-2026-YW-01', 'SIG-2026-SX-01', 'SIG-2026-SX-03', 'SIG-2026-HX-01', 'SIG-2026-SW-02'];
const SIGNAL_ALIAS_IDS = ['SIG-2026-SX-02', 'SIG-2026-HX-03', 'SIG-2026-SW-03'];
const fourLayerIdSet = new Set([
  ...typeCards.map((c) => c.id),
  ...knowledgeCards.map((c) => c.id),
  ...compositeCards.map((c) => c.id),
  ...questionCards.map((q) => q.id)
]);
const relatedIdSet = new Set([...fourLayerIdSet, ...plateChecklists.map((p) => p.id)]);
const signalErrors = [];
const sameIdSet = (arr, expected) => arr.length === expected.length && expected.every((id) => arr.includes(id));
if (signalDraft.schema !== 'p209/signal-cards-draft/v1') signalErrors.push('草稿 schema 不符：' + signalDraft.schema);
if (signalDraft.version !== SIGNAL_LAYER_VERSION) signalErrors.push('草稿版本不符：' + signalDraft.version);
if (signalDraft.status !== '草案·未审定' || signalDraft.statusCode !== 'draft-unreviewed' || signalDraft.draft !== true) signalErrors.push('草案身份标记缺失（须为 草案·未审定 / draft-unreviewed）');
if (!Array.isArray(signalDraft.cards) || !sameIdSet(signalDraft.cards.map((c) => c.id), SIGNAL_CARD_IDS)) signalErrors.push('5 张新卡 id 集合不符：' + JSON.stringify((signalDraft.cards || []).map((c) => c.id)));
if (!Array.isArray(signalDraft.aliases) || !sameIdSet(signalDraft.aliases.map((a) => a.aliasId), SIGNAL_ALIAS_IDS)) signalErrors.push('3 个别名 id 集合不符');
const signalRequiredText = ['name', 'subject', 'subjectCode', 'signal', 'see', 'think', 'criterion', 'trap', 'action', 'sentence', 'boundary'];
for (const card of signalDraft.cards || []) {
  if (card.kind !== 'signalCard' || card.layer !== 'signalCards') signalErrors.push(card.id + ' kind/layer 标记错误');
  if (card.status !== '草案·未审定' || card.statusCode !== 'draft-unreviewed') signalErrors.push(card.id + ' 缺草案状态');
  for (const field of signalRequiredText) if (!String(card[field] || '').trim()) signalErrors.push(card.id + ' 缺字段 ' + field);
  if (!Array.isArray(card.evidenceQuestionIds) || !card.evidenceQuestionIds.length) signalErrors.push(card.id + ' 缺 evidenceQuestionIds');
  if (!Array.isArray(card.relatedCardIds) || !card.relatedCardIds.length) signalErrors.push(card.id + ' 缺 relatedCardIds');
  for (const qid of card.evidenceQuestionIds || []) if (!questionCards.some((q) => q.id === qid)) signalErrors.push(card.id + ' 证据真题不存在：' + qid);
  for (const rid of card.relatedCardIds || []) if (!relatedIdSet.has(rid)) signalErrors.push(card.id + ' 关联卡不在四层或板块清单：' + rid);
  if (fourLayerIdSet.has(card.id)) signalErrors.push(card.id + ' 与四层卡撞号');
}
for (const alias of signalDraft.aliases || []) {
  if (alias.kind !== 'signalCardAlias' || alias.layer !== 'signalCards') signalErrors.push(alias.aliasId + ' 别名 kind/layer 错误');
  if (alias.disposition !== 'index-only-alias-to-existing') signalErrors.push(alias.aliasId + ' 必须为 index-only-alias-to-existing');
  if (!Array.isArray(alias.aliasKeywords) || !alias.aliasKeywords.length) signalErrors.push(alias.aliasId + ' 缺 aliasKeywords');
  if (!Array.isArray(alias.targetCardIds) || !alias.targetCardIds.length) signalErrors.push(alias.aliasId + ' 缺 targetCardIds');
  for (const tid of alias.targetCardIds || []) if (!fourLayerIdSet.has(tid)) signalErrors.push(alias.aliasId + ' 别名目标不存在：' + tid);
  if (SIGNAL_CARD_IDS.includes(alias.aliasId)) signalErrors.push(alias.aliasId + ' 不能同时是新卡与别名');
}
if (signalDraft.counts && signalDraft.counts.fourLayerCounts) {
  const expect = { knowledgeCards: knowledgeCards.length, typeCards: typeCards.length, compositeCards: compositeCards.length, questionCards: questionCards.length };
  if (JSON.stringify(signalDraft.counts.fourLayerCounts) !== JSON.stringify(expect)) signalErrors.push('草稿登记的四层计数与构建结果不符：' + JSON.stringify(expect));
}
if (signalErrors.length) throw new Error('信号卡第 5 层校验失败：' + signalErrors.join('；'));
const signalCards = signalDraft.cards;
const signalCardAliases = signalDraft.aliases;
const signalLayer = {
  schema: 'p209/signal-cards-layer/v1',
  version: SIGNAL_LAYER_VERSION,
  status: '草案·未审定',
  statusCode: 'draft-unreviewed',
  independentLayer: true,
  counts: { cards: signalCards.length, aliases: signalCardAliases.length },
  fourLayerCountsUnchanged: { knowledgeCards: knowledgeCards.length, typeCards: typeCards.length, compositeCards: compositeCards.length, questionCards: questionCards.length },
  source: signalDraft.source,
  ruling: signalDraft.ruling,
  note: '独立第 5 层（命题信号卡）：卡片自身状态为「草案·未审定」，不写入 stats、不计入四层判断链覆盖 1044；5 张新卡待教师审定，3 个别名仅做检索索引映射，不改四层任何卡字段。'
};

const library = {
  schema: 'p209/exam-judgment-library/v2.1',
  version: PACKAGE_VERSION,
  title: '应试判断逻辑库',
  generatedAt: BASE_DATE,
  purpose: '把每一种题型、每一个知识点考法、每一类多知识点复合考法的“怎么考、看到什么、先想什么、判断依据、怎么走、易错/边界”写到可检索、可复用、可审定。',
  principles: PRINCIPLES,
  stats,
  typeCards,
  knowledgeCards,
  compositeCards,
  questionCards,
  physicsIndex,
  // v34 候选一等结构：D2 板块考点清单（降级卡全量保留）/ D3+D5 结构化联动与缺口 / 处置台账
  plateChecklists,
  candidateRelations,
  candidateGaps,
  candidateDispositions,
  candidateMeta: V34_META,
  signalLayer,
  signalCards,
  signalCardAliases
};

// 8.5 v34 逐卡逐叶变更台账（data/changes.json；正式回写对照，不参与门禁）
const BASELINE_STATS_V213 = {
  compositeCards: 51, compositeLinkedQuestions: 91, judgmentCoverageTotalCards: 1055,
  bySubject: {
    生物: { compositeCards: 14, compositeLinkedQuestions: 14 },
    语文: { compositeCards: 6, compositeLinkedQuestions: 20 }
  }
};
const changesDoc = {
  schema: 'p209/v34-changes/v1',
  candidate: '正式回写-v34',
  ...V34_META,
  generatedAt: new Date().toISOString(),
  baseline: { version: 'v2.1.3', stats: BASELINE_STATS_V213, auditPatch: { edits: 996, applied: 993, alreadyApplied: 3 } },
  afterStats: {
    knowledgeCards: stats.knowledgeCards, typeCards: stats.typeCards, compositeCards: stats.compositeCards,
    questionCards: stats.questionCards, compositeLinkedQuestions: stats.compositeLinkedQuestions,
    judgmentCoverage: stats.judgmentCoverage, bySubject: stats.bySubject,
    plateChecklistCards: stats.plateChecklistCards, candidateRelations: stats.candidateRelations, candidateGaps: stats.candidateGaps
  },
  summary: v34.counts,
  cardDispositions: candidateDispositions,
  gaps: candidateGaps,
  relations: candidateRelations,
  pendingMainline: [
    '正式状态：v19 已升 v2.1.4，v34-candidate-patch.mjs 作为一等补丁链挂在 audit-patch 之后、6.7 反向索引之前；v2-split 已同步升 v1.17 并通过 67/245 门禁；互通 v1–v4 随源重建。',
    '上游 content/knowledge/exam-structured/SX.json（只读源，尚未改）：SX-GN-049 / P206-EXAM-0276 板块归属 SX-B01→SX-B02，名称按 D5 改为「函数概念·对应关系判定」并与 SX-GN-006 / P206-EXAM-0286 合并、与 SX-GN-029 / P206-EXAM-0307 建立主从；需 P-402/P-206 owner 确认上游卡身份、sourceRef 与溯源（SX-B01.json 源文件同改）。',
    '缺口登记待内容 owner：D3 五个名称路由缺口（平衡力/合力合成/受迫振动/溶液/摩尔体积）；D2 十一张降级清单的选项/小问级单点卡与小问级 questionId（SW-19 仅有整题 id，(2)→(3) 精确挂接受限）；CP-YW-05 已按路线①降级为板块考点清单，语文 q18—q21 单点化仍登记 gap。',
    '0276 正式形态已确认：保留全字段别名/重定向卡（不物理删除、不双主卡）+ redirectTo/termMaster + archivedCardBeforeV34 快照；知识卡总数仍 825，别名可搜索。',
    'D3 中 0344→0395/0442 为语境分流（非同名卡），0343→0379 为平衡列式路由；已随 v2.1.4 正式回写，语境适配由物理/化学 owner 后续审定确认。'
  ],
  changes: candidateChanges
};
fs.writeFileSync(path.join(DATA_DIR, 'changes.json'), JSON.stringify(changesDoc, null, 2), 'utf8');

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
  physics15Indexed: physicsIndex.length === 15,
  physicsAllMapped: physicsIndex.every((p) => typeMap.has(p.typeCardId)),
  typeCountsMatchCards: typeCards.every((c) => {
    const expected = questionCards.filter((q) => q.typeCardId === c.id).length;
    return c.questionIds.length === expected;
  }),
  knowledgeAllHaveContrasts: knowledgeCards.every((c) => c.basisParts.contrasts.length > 0),
  knowledgeAllHaveSentenceParts: knowledgeCards.every((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)),
  knowledgeSeeAtMost3: knowledgeCards.every((c) => c.see.length >= 1 && c.see.length <= 3),
  knowledgeAllHaveLogic: knowledgeCards.every((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.contrast && c.logic.check && c.basisParts.keyStep)),
  questionAllHaveToolChoices: questionCards.every((q) => q.toolChoices.length === 4 && q.toolChoices.filter((x) => x.correct).length === 1 && q.toolChoices.every((x) => x.feedback)),
  questionAllHaveExclusions: questionCards.every((q) => q.toolExclusions.length === 3),
  questionAllHaveSentenceParts: questionCards.every((q) => !!(q.sentenceParts.recognize && q.sentenceParts.judge && q.sentenceParts.exclude)),
  questionAllHaveLogic: questionCards.every((q) => !!(q.logic.signal && q.logic.candidate && q.logic.tool && q.logic.criterion && q.logic.check)),
  typeAllHaveSentenceParts: typeCards.every((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)),
  typeAllHaveLogic: typeCards.every((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.boundary && c.logic.check)),
  compositeAllHaveSentenceParts: compositeCards.every((c) => !!(c.sentenceParts.recognize && c.sentenceParts.judge && c.sentenceParts.exclude)),
  compositeAllHaveLogic: compositeCards.every((c) => !!(c.logic.signal && c.logic.candidate && c.logic.criterion && c.logic.interface && c.logic.boundary && c.logic.check)),
  judgmentCoverageComplete: judgmentCoverage.withSentenceParts === judgmentCoverage.totalCards && judgmentCoverage.withLogic === judgmentCoverage.totalCards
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
  schema: 'p209/exam-judgment-library/build-report/v2.1',
  generatedAt: BASE_DATE,
  ok: true,
  stats,
  checks,
  priorityPatch: priorityPatchStats,
  auditPatch: auditPatchStats,
  signalLayer: {
    version: SIGNAL_LAYER_VERSION,
    status: signalLayer.status,
    cards: signalCards.length,
    aliases: signalCardAliases.length,
    validation: 'pass',
    fourLayerCountsUnchanged: signalLayer.fourLayerCountsUnchanged,
    sourceDraft: path.relative(HERE, SIGNAL_DRAFT_FILE).replace(/\\/g, '/'),
    sourceReview: signalDraft.source.reviewFile
  },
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
console.log(`P209_V19_LOGIC_LIBRARY_BUILD_PASS knowledge=${stats.knowledgeCards} types=${stats.typeCards} composite=${stats.compositeCards} questions=${stats.questionCards} linked=${stats.compositeLinkedQuestions}/${stats.questionCards} physicsIndexed=${stats.physicsIndexed} contrast=${knowledgeWithContrasts}/825 toolExclusions=${questionWithToolExclusions}/149 judgment=${judgmentCoverage.withSentenceParts}/${judgmentCoverage.totalCards}`);
console.log(JSON.stringify({ htmlBytes: report.artifacts.html.bytes, jsonBytes: report.artifacts.json.bytes, checks: Object.keys(checks).length }, null, 0));
console.log(`P209_V19_SIGNAL_LAYER_BUILD_DRAFT_PASS version=${SIGNAL_LAYER_VERSION} status=草案·未审定 cards=${signalCards.length} aliases=${signalCardAliases.length} fourLayerUnchanged=${knowledgeCards.length}/${typeCards.length}/${compositeCards.length}/${questionCards.length}`);

function buildHtml(dataJson) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>应试判断逻辑库 v2.1.4 · P-209</title>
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
.sentence::before{content:"判定句 ";font-size:11px;letter-spacing:.05em;color:#0f766e;font-weight:800}
.failure-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media(max-width:760px){.failure-grid{grid-template-columns:1fr}}
.failure{background:#fff6f6;border:1px solid #f3c6c6;border-radius:10px;padding:9px 11px;font-size:13px}
.failure b{color:#9f1239;margin-right:6px}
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
.kv{display:grid;grid-template-columns:72px 1fr;gap:4px 8px;font-size:13px}
.kv b{color:var(--muted);font-size:11.5px;letter-spacing:.04em;padding-top:2px}
mark{background:#fde68a;padding:0 2px;border-radius:2px}
.signal-entry{border:1px dashed #b45309;background:#fff7ed;color:#9a3412;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:800;cursor:pointer;margin-top:2px}
.signal-entry:hover{background:#ffedd5;border-color:#c2410c}
.signal-draft-banner{border:1px dashed #d97706;background:#fffbeb;border-radius:12px;padding:12px 15px;color:#78350f;font-size:13.5px;margin-bottom:14px}
.signal-draft-banner b{color:#92400e}
.signal-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
@media(max-width:900px){.signal-grid{grid-template-columns:1fr}}
.signal-card{background:var(--card);border:1.5px dashed #d97706;border-radius:var(--radius);box-shadow:var(--shadow);padding:16px 17px;display:flex;flex-direction:column;gap:10px;min-width:0}
.signal-card .signal-head{display:flex;gap:10px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}
.signal-card h3{margin:0;font-family:"Songti SC","STSong","SimSun",serif;font-size:19px}
.signal-badge{display:inline-flex;align-items:center;gap:4px;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:800;white-space:nowrap;border:1px solid #d97706;background:#fef3c7;color:#92400e}
.signal-alias{background:#faf7f0;border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin-top:18px}
.signal-alias h3{margin:0 0 10px;font-size:16px;color:#7c3a0b}
.signal-alias table{width:100%;border-collapse:collapse;font-size:13px}
.signal-alias th,.signal-alias td{border:1px solid var(--line);padding:7px 9px;text-align:left;vertical-align:top}
.signal-alias th{background:#f2ede3}
.signal-alias code{background:#f0ece3;padding:1px 5px;border-radius:4px;font-size:11.5px}
.signal-related{display:flex;flex-wrap:wrap;gap:5px}
.signal-related .comp-chip{background:#f2ede3;color:#4b5563}
.signal-guide-cta{margin-top:12px}
.signal-card .sentence::before{content:"信号句 "}
.v34-banner{background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1px solid #f0d488;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:13.5px;color:#5b4310}
.v34-banner h3{margin:0 0 8px;font-size:16px;color:#92400e}
.v34-banner table{border-collapse:collapse;width:100%;font-size:12.5px;margin-top:8px;background:#fffdf5}
.v34-banner th,.v34-banner td{border:1px solid #ecd9a8;padding:5px 8px;text-align:left;vertical-align:top}
.v34-banner th{background:#f7ecc9}
.plate-section{margin-top:24px}
.plate-section>h2{font-family:"Songti SC","STSong","SimSun",serif;font-size:21px;margin:0 0 4px}
.plate-section .plate-note{font-size:12.5px;color:#7c6a3f;margin:0 0 12px}
.plate-checklist{background:#fbf7ee;border:1px dashed #c9b489;border-radius:14px;padding:14px 16px;margin-bottom:14px;display:flex;flex-direction:column;gap:8px}
.plate-checklist h3{margin:0;font-size:17px;font-family:"Songti SC","STSong","SimSun",serif}
.plate-badge{display:inline-block;background:#fef3c7;color:#92400e;border:1px solid #f0d488;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:800;margin-right:6px}
.plate-checklist .pc-q{font-size:12.5px;color:#596579}
.plate-checklist ul{margin:2px 0;padding-left:19px;font-size:13px}
.route-box{margin-top:8px;border:1px solid #cfe3dd;background:#f2faf7;border-radius:9px;padding:8px 10px;font-size:12.5px}
.route-box .rt-title{font-weight:800;color:#0f5d56;font-size:11.5px;letter-spacing:.05em;display:block;margin-bottom:4px}
.route-box .rt{display:inline-block;margin:2px 6px 2px 0;padding:2px 9px;border-radius:999px;background:#e0f2ec;color:#0f5d56;border:1px solid #bfe0d6;font-size:11.5px}
.route-box .rt.gap{background:#fdecec;color:#9f1239;border-color:#f3c6c6}
.route-box .rt.pending{background:#fff7ed;color:#9a3412;border-color:#f0b47a}
.redirect-banner{background:#fff7ed;border:1px solid #f0b47a;color:#7c3a0b;border-radius:10px;padding:9px 12px;font-size:13px;font-weight:700;margin-bottom:4px}
.merge-banner{background:#eef8f5;border:1px solid #bfe3d8;color:#12433d;border-radius:10px;padding:8px 11px;font-size:12.5px;margin-bottom:4px}
</style>
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <div class="eyebrow">守中致通 · P-209 应试专项 · 隔离试跑 v19 · 判断逻辑库 v2.1.4（D2 分层路由 / D3 联动 / D5 0276 别名重定向 · 正式回写）</div>
    <h1>应试判断逻辑库</h1>
    <p>把每一种题型、每一个知识点考法、每一类多知识点复合考法写清：<b>怎么考 → 看到什么 → 先想什么 → 判定句 / 排除句 → 判断依据 → 怎么走</b>。看到信号只负责想到候选，判据和边界负责确认或排除；逻辑验收，系统工程拆清。</p>
    <div class="stats" id="heroStats"></div>
  </div>
</header>
<div class="topbar">
  <div class="topbar-inner">
    <nav class="tabs" id="tabs" aria-label="视图切换"></nav>
    <button type="button" id="signalEntry" class="signal-entry" data-view="signals">第 5 层 · 命题信号卡（5 张草案·未审定 + 3 个别名索引，独立版本 v0.1.0-draft，不计入四层）</button>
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

function routesHtml(c) {
  const routes = c.linkedRoutes || [];
  if (!routes.length && !c.redirectTo && !(c.mergedFrom || []).length && !(c.termAliases || []).length) return '';
  const nameOf = (id) => { const k = (DATA.knowledgeCards || []).find((x) => x.id === id); return k ? k.name : ''; };
  let html = '';
  if (c.redirectTo) {
    html += '<div class="redirect-banner">↪ D5 重定向别名卡：正文已并入 <b>' + esc(c.redirectTo) + '</b>《' + esc(nameOf(c.redirectTo)) + '》' + (c.termMaster ? '；旧术语「取整函数」规范主卡 <b>' + esc(c.termMaster) + '</b>《' + esc(nameOf(c.termMaster)) + '》' : '') + '</div>';
  }
  if (c.boardMigration) {
    const bm = c.boardMigration;
    html += '<div class="route-box"><span class="rt-title">D5 跨板迁移（判断库 v2.1.4 已改；上游 content 待 P-402/P-206 回写）</span><span class="rt pending">' + esc(bm.fromBoardId) + '《' + esc(bm.fromBoardName || '') + '》 → ' + esc(bm.toBoardId) + '《' + esc(bm.toBoardName || '') + '》</span><span class="rt pending">上游 sourceRef ' + esc(bm.upstreamCardId) + ' · ' + esc(bm.status) + '</span></div>';
  }
  if ((c.mergedFrom || []).length) {
    html += '<div class="merge-banner">D5 合并来源：' + c.mergedFrom.map((m) => esc(m.cardId) + '（' + esc(m.ruling) + '）').join('、') + '；完整逐叶对照见 data/changes.json</div>';
  }
  if ((c.termAliases || []).length) {
    html += '<div class="route-box"><span class="rt-title">术语别名（外部术语号/曾用名，检索可命中）</span>' + c.termAliases.map((a) => '<span class="rt">' + esc(a) + '</span>').join('') + '</div>';
  }
  if (routes.length) {
    html += '<div class="route-box"><span class="rt-title">结构化联动路由（D3/D5；gap=无现成卡只登记缺口，pending=待主线回写）</span>' + routes.map((r) => {
      const cls = r.status === 'gap' ? 'rt gap' : (String(r.status).indexOf('pending') >= 0 ? 'rt pending' : 'rt');
      const label = (r.targetId ? esc(r.targetId) + ' ' : '') + esc(r.targetName || nameOf(r.targetId) || '');
      return '<span class="' + cls + '">' + label + ' · ' + esc(r.relation) + ' · ' + esc(r.status) + (r.gapId ? ' · ' + esc(r.gapId) : '') + '</span>';
    }).join('') + '</div>';
  }
  return html;
}
function plateSectionHtml(items) {
  if (!items.length) return '';
  return '<div class="plate-section"><h2>板块考点清单（D2 降级 · 非复合卡，不计复合层计数）</h2>' +
    '<p class="plate-note">下列卡片原挂跨题复合，D2 裁定撤销复合身份、整体降级为板块考点清单 / 题级单点入口；原题号保留在 sourceQuestionIds，复合 questionIds 已清空，不构成复合指针；无现成单点卡处只登记缺口，不补造。</p>' +
    items.map((c) => {
      const pc = c.plateChecklist || {};
      const pts = (pc.parallelPoints || []).map((p) => '<li><code>' + esc(p.questionId) + '</code>' + (p.short ? '《' + esc(p.short) + '》' : '') + '：' + esc(p.role) + '</li>').join('');
      const entries = (pc.entries || []).map((x) => '<li>' + esc(x) + '</li>').join('');
      const hints = (pc.knowledgeHints || []).map((h) => '<span class="rt' + (h.exists ? '' : ' gap') + '">' + esc(h.knowledgeId) + (h.exists ? ' 既有·建议待核' : ' 缺失') + '</span>').join('');
      const gaps = (pc.gaps || []).map((g) => '<span class="rt gap">' + esc(g.gapId) + '</span>').join('');
      return '<article class="plate-checklist" data-id="' + esc(c.id) + '"><div><span class="plate-badge">D2 板块清单</span><b style="font-size:16px">' + esc(c.name) + '</b> <code>' + esc(c.id) + '</code> <span class="meta">' + esc(c.subject) + ' · ' + esc(pc.plateName || '') + '</span></div>' +
        '<div class="pc-q">来源真题（原题号，非复合挂接）：' + (c.sourceQuestionIds || []).map(esc).join('、') + '</div>' +
        (entries ? '<div><b>清单条目（原 components）：</b><ul>' + entries + '</ul></div>' : '') +
        (pts ? '<div><b>题级单点入口：</b><ul>' + pts + '</ul></div>' : '') +
        (hints ? '<div class="route-box"><span class="rt-title">v33 建议知识卡（未做选项级挂载，不写指针）</span>' + hints + '</div>' : '') +
        '<div class="route-box"><span class="rt-title">缺口登记</span>' + gaps + '</div>' +
        '<details><summary>原复合卡完整字段（howCombine / interface / boundary / 三句判据等已整体保留）</summary><div class="detail-body">' +
        block('怎么复合（降级前原文）', '', '<p>' + esc(c.howCombine || '') + '</p>') +
        block('接口（降级前原文）', 'basis', '<p>' + esc(c.interface || '') + '</p>') +
        block('边界（降级前原文）', 'warn', '<p>' + esc(c.boundary || '') + '</p>') +
        block('识别句', 'see', '<p>' + esc(c.sentenceParts && c.sentenceParts.recognize || '') + '</p>') +
        block('判定句', 'think', '<p>' + esc(c.sentenceParts && c.sentenceParts.judge || '') + '</p>') +
        block('排除句', 'warn', '<p>' + esc(c.sentenceParts && c.sentenceParts.exclude || '') + '</p>') +
        '</div></details></article>';
    }).join('') + '</div>';
}
function v34PanelHtml() {
  const d = DATA.candidateDispositions || [];
  const rows = d.map((x) => '<tr><td><code>' + esc(x.cardId) + '</code></td><td>' + esc(x.action) + '</td><td>' + esc(x.newName || x.plate || x.name || '') + '</td><td>' + esc((x.sourceQuestionIds || x.questionIds || []).join('、')) + '</td></tr>').join('');
  const gaps = (DATA.candidateGaps || []).map((g) => '<li><code>' + esc(g.gapId) + '</code> [' + esc(g.ruling || '') + '] ' + esc(g.cardId || '') + ' · ' + esc(g.term || g.kind || '') + '：' + esc(g.note || '') + '</li>').join('');
  return '<section class="panel"><h2>v2.1.4 正式修订：D2 分层路由 + D3 联动 + D5 0276 别名重定向</h2>' +
    '<div class="v34-banner">本页由 v19 原生 build <b>正式回写 v34</b> 生成（版本 ' + esc(DATA.version) + '）。D2：11 张跨题复合撤销并降级为板块考点清单（复合卡 51→' + DATA.stats.compositeCards + '，挂题 91→' + DATA.stats.compositeLinkedQuestions + '），CP-SW-09 收窄为 SW-19(2)→(3) 真链；D3：0343/0344/0465/0001/0007 悬空名路由改为「有卡挂卡、无卡缺口」，0825 WL-C-0032→0367，GK2026-YW-15 反向索引派生复核为空；D5：0276 改名「函数概念·对应关系判定」，表格信号与 steps[0] 并入 0286，0276 保留别名重定向，0307 为取整术语主卡，SX-B01→SX-B02 登记上游待回写。</div>' +
    '<table><thead><tr><th>卡号</th><th>处置</th><th>新名 / 板块</th><th>题号</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<h3>缺口与上游待回写（' + (DATA.candidateGaps || []).length + ' 项）</h3><ul style="font-size:12.5px;color:#7f1d1d;padding-left:20px">' + gaps + '</ul>' +
    '<p style="font-size:12.5px;color:#7c6a3f">逐卡逐叶 before/after 见 <code>data/changes.json</code>；构建与验收口径见 <code>README.md</code>。本页为 v2.1.4 正式回写，不改动上游 content 源。</p></section>';
}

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
    [DATA.stats.compositeCards + '（清单' + (DATA.stats.plateChecklistCards || 0) + '）', '复合卡 / D2降级清单'],
    [DATA.stats.questionCards, '真题判断卡'],
    [DATA.stats.compositeLinkedQuestions + '/' + DATA.stats.questionCards, '多知识点/多线索挂接'],
    ['6+1', '科目（含未分科）']
  ].map(([n, l]) => '<div class="stat"><b>' + esc(n) + '</b><span>' + esc(l) + '</span></div>').join('');
  $('#filters').style.display = state.view === 'guide' ? 'none' : 'flex';
  $('#subjectChips').innerHTML = ['全部', ...SUBJECTS].map((s) => '<button class="chip ' + (state.subject === s ? 'active' : '') + '" data-subject="' + esc(s) + '">' + esc(s) + '</button>').join('');
  $('#foot').textContent = '离线单文件 · v2.1.4 判断链全覆盖：四层 ' + DATA.stats.judgmentCoverage.totalCards.toLocaleString('en-US') + ' 张卡（' + DATA.stats.typeCards + ' 题型 + ' + DATA.stats.knowledgeCards + ' 考法 + ' + DATA.stats.compositeCards + ' 复合 + ' + DATA.stats.questionCards + ' 真题）均含三句判据与判定链 · 物理 15 题题级卡与方法卡见正式源 · 第 5 层 signalCards v0.1.0-draft（草案·未审定，独立版本，不计入四层计数）· 生成于 ' + DATA.generatedAt.replace('T', ' ').slice(0, 16);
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
  const failures = (p.failureModes || []).map((x) => '<div class="failure"><b>' + esc(x.code + ' · ' + x.name) + '</b>' + esc(x.examRule) + '</div>').join('');
  const gaps = p.gaps.map((g) => '<li>' + esc(g) + '</li>').join('');
  const rows = SUBJECTS.map((s) => { const b = DATA.stats.bySubject[s] || {}; return '<tr><td>' + esc(s) + '</td><td>' + (b.knowledgeCards||0) + '</td><td>' + (b.typeCards||0) + '</td><td>' + (b.compositeCards||0) + '</td><td>' + (b.questionCards||0) + '</td><td>' + (b.compositeLinkedQuestions||0) + '</td><td>' + (b.physicsIndexed||0) + '</td></tr>'; }).join('');
  $('#resultMeta').innerHTML = '<span>先看总纲与四句判据模板，再按“题型→考点→复合→真题”查卡。</span><span>所有卡片均标注状态：draft / 待教师审定。</span>';
  $('#app').innerHTML = '<div class="guide">' +
    v34PanelHtml() +
    '<section class="panel"><h2>一句话总纲</h2><div class="one-line">' + esc(p.oneLine) + '</div>' +
    '<p style="margin-top:12px">“看到什么就想什么”不是背口诀，而是<b>可证伪的做题判断链</b>：信号触发候选，判据确认或排除，边界与反例防止用错，复合卡写清接口与先后顺序。</p>' +
    '<p><b>v2.1.3 抽检遗留叶小补丁：</b>按修订候选 v33（D1=A）把 72 条判断库字段级修订追加进 audit-patch（seq 925–996，硬伤修复 62 / 表述修复 10，覆盖 17 张卡：考点 15 / 复合 1 / 真题 1），补齐 v32 抽检中「单叶改对、同卡其他叶残留旧表述/旧互斥路由/叠句」的遗留；其中 CP-YW-04 按真题收窄为 GK2026-YW-16 单题内部真链（questionIds 只留 GK2026-YW-16）。模型层 6 条修订同步落在 v26 统一题目模型层；物理 15 题判断卡 v1.0.2 不动。</p>' +
    '<p><b>v2.1.2 审定修订回写：</b>AI 逐条审定判断卡/模型卡 1,234 张（通过 850 / 需修改 384），本库按修订候选 v32 原生并入 924 条字段级修订（硬伤修复 654 / 表述修复 270，覆盖 196 张卡：考点 889 / 复合 6 / 真题 29）；物理 4 张题型卡与 7 张复合卡同源于正式「物理15题判断卡-v1」v1.0.2。</p>' +
    '<p><b>v2.1.1 深化：</b>三句判据（识别句 → 判定句 → 排除句）与判定链已覆盖四层 <b>' + DATA.stats.judgmentCoverage.totalCards + '</b> 张卡：30 张题型卡 + 825 张考点卡 + ' + DATA.stats.compositeCards + ' 张复合卡 + 149 张真题卡；题型卡与复合卡补齐“题型/接口边界”，并去掉生成时的截断省略号；v2.1.1 完成优先队列修订：13 张考点卡回填关键一步、18 张卡改写 153 处绝对化措辞。</p>' +
    '<p><b>v2.0 基础：</b>825 张考点卡解析出 ' + DATA.stats.knowledgeWithContrasts + ' 张卡的 ' + DATA.stats.knowledgeContrastPairs + ' 组对比边界；149 张真题卡补齐每题 4 个工具选项与 3 条错项排除。</p>' +
    '<h3>四层结构：每层只回答一个问题</h3><div class="layer-grid">' + layers + '</div></section>' +
    '<section class="panel signal-guide-panel"><h2>第 5 层：命题信号卡 signalCards（正式独立层 · 卡片草案·未审定）</h2>' +
    '<div class="signal-draft-banner"><b>层级身份：</b>signalCards ' + esc(DATA.signalLayer.version) + ' 已作为独立第 5 层正式接入 v2.1.4，<b>卡片状态「草案·未审定」</b>；收录 5 张新建卡与 3 个别名索引，<b>不改变 825 / 30 / 40 / 149 四层计数与 1,044 张判断链覆盖</b>；3 个别名只补检索索引、不改既有卡任何字段。5 张新卡待教师逐条审定。</div>' +
    '<p>命题信号卡横跨题型与考点（如题序变化、图像三读、阶梯设问），只负责“看到什么 → 先想什么”的触发；候选确认与排除仍走题型/考点/复合/真题四层判据卡。</p>' +
    '<button type="button" class="signal-entry signal-guide-cta" data-view="signals">打开第 5 层信号卡（5 张草案 + 3 个别名）</button></section>' +
    '<section class="panel"><h2>四句判据模板</h2><p>所有题型卡、考点卡、复合卡、真题卡都按这四句展开；缺“依据”或“边界”的句子不算判据。</p><div class="tpl-grid">' + tpls + '</div></section>' +
    '<section class="panel"><h2>逻辑与思维：产出前过速查八环节</h2><div class="checklist">' + checklist + '</div></section>' +
    '<section class="panel"><h2>系统工程：五步三刀落在做题上</h2><div class="se">' + se + '</div></section>' +
    '<section class="panel"><h2>怎么用</h2><div class="usage">' + usage + '</div></section>' +
    '<section class="panel"><h2>判据失守 · 错因回查</h2><p>做错不要只写“粗心”。先定位失守的是哪一道闸门，再回到对应卡片的那一句。</p><div class="failure-grid">' + failures + '</div></section>' +
    '<section class="panel"><h2>覆盖盘点（诚实口径）</h2><table class="coverage-table"><thead><tr><th>科目</th><th>考法卡</th><th>题型卡</th><th>复合卡</th><th>真题卡</th><th>挂复合/多线索</th><th>物理结构索引</th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p style="font-size:12.5px;color:#596579;margin-top:8px">说明：真题卡 149 = 数学 19 + 化学 19 + 生物 22 + 英语 67 + 语文 22；物理 15 题结构索引、4 张题型卡与 7 张复合判断卡已并入本库，题级判断卡与方法卡见正式「物理15题判断卡-v1」v1.0.1，不混入五科 149。考点考法卡 825 来自 <code>content/knowledge/exam-structured</code> 原卡，本库只做判据化改写与补全，不改写原卡。</p>' +
    '<h3>口径与缺口</h3><ul class="gaps">' + gaps + '</ul></section></div>';
}
function renderTypes() {
  let items = DATA.typeCards.filter((x) => matchSubject(x) && matchText(x));
  $('#resultMeta').innerHTML = '<span>题型判断卡：筛选后 <b>' + items.length + '</b> / ' + DATA.typeCards.length + ' 张</span><span>每张：识别句 → 判定句 → 排除句 · 题型边界；物理 4 张题型卡同源于正式「物理15题判断卡-v1」v1.0.1。</span>';
  if (!items.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有题型卡。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + items.map((c) => '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<code>' + esc(c.id) + '</code><span>' + esc(c.status || '') + '</span></div></div></div>' +
    '<div class="meta">' + esc(c.scope) + '</div>' +
    block('怎么考', '', '<p>' + highlight(c.howTested, state.q) + '</p>') +
    block('识别句 · 看到什么', 'see', '<p>' + highlight(c.sentenceParts.recognize, state.q) + '</p>') +
    '<div class="sentence">' + highlight(c.sentenceParts.judge, state.q) + '</div>' +
    block('排除句 · 不是它 → 改走谁', 'warn', '<p>' + highlight(c.sentenceParts.exclude, state.q) + '</p>') +
    block('判断依据', 'basis', list(c.basis)) +
    '<details open><summary>动作链 · 出口 · 易错（' + c.steps.length + ' 步）</summary><div class="detail-body">' + block('看到信号（原卡清单）', 'see', list(c.see)) + block('先想什么', 'think', '<p>' + esc(c.think) + '</p>') + block('怎么走', 'think', list(c.steps, true)) + block('出口形态', '', '<p>' + esc(c.answerForm) + '</p>') + block('常见坑', 'warn', list(c.traps)) + '</div></details>' +
    '<div class="meta">覆盖真题 <b>' + c.questionIds.length + '</b> 题' + (c.physicsRefs.length ? ' · 物理结构索引 ' + c.physicsRefs.length + ' 题' : '') + '</div>' + cardLinks(c.questionIds) + (c.physicsRefs.length ? '<div class="meta">物理题：' + c.physicsRefs.map(esc).join('、') + '</div>' : '') + '</article>').join('') + '</div>';
}
function renderKnowledge() {
  const all = DATA.knowledgeCards.filter((x) => matchSubject(x) && matchText(x));
  const shown = all.slice(0, state.limitK);
  $('#resultMeta').innerHTML = '<span>考点考法卡：筛选后 <b>' + all.length + '</b> / ' + DATA.knowledgeCards.length + ' 张，当前显示 ' + shown.length + ' 张</span><span>每张：怎么考 · 识别句 · 先想什么 · 判定句 · 排除句 · 判断依据 · 步骤/易错</span>';
  if (!all.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有考点考法卡。可清空搜索或切换科目。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + shown.map((c) => {
    const contrasts = c.basisParts.contrasts.map((x) => '<li><b>与「' + esc(x.name) + '」分界：</b>' + highlight(x.text, state.q) + '</li>').join('');
    const excludes = c.basisParts.contrasts.map((x) => '与「' + x.name + '」的分界：' + x.text);
    const basisKv = '<div class="kv">' +
      '<b>考法依据</b><span>' + highlight(c.basisParts.note || '原卡未单列口径，按关键一步与边界核对', state.q) + '</span>' +
      '<b>关键一步</b><span>' + highlight(c.basisParts.keyStep || c.steps[0], state.q) + '</span>' +
      (c.basisParts.sourceName ? '<b>来源</b><span>' + highlight(c.basisParts.sourceName, state.q) + '</span>' : '') + '</div>';
    const sentenceAll = '<div class="detail-body">' + block('识别句', 'see', '<p>' + highlight(c.sentenceParts.recognize, state.q) + '</p>') + block('判定句', 'think', '<p>' + highlight(c.sentenceParts.judge, state.q) + '</p>') + block('排除句（全部）', 'warn', list(excludes)) + '</div>';
    return '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<span>' + esc(c.boardName) + '</span><code>' + esc(c.id) + '</code><span>' + esc(c.reviewStatus) + '</span></div></div></div>' +
    routesHtml(c) +
    block('怎么考', '', '<p>' + highlight(c.angles.join('；'), state.q) + '</p>') +
    block('看到什么（识别句）', 'see', '<ul>' + c.see.map((x) => '<li>' + highlight(x, state.q) + '</li>').join('') + '</ul>') +
    block('先想什么', 'think', '<p>' + highlight(c.think, state.q) + '</p>') +
    '<div class="sentence">' + highlight(c.sentenceParts.judge, state.q) + '</div>' +
    block('排除句 · 不是它 → 改走谁', 'warn', '<ul>' + contrasts + '</ul>') +
    block('判断依据', 'basis', basisKv) +
    '<details><summary>三句连读 · 怎么走 · 易错（' + c.steps.length + ' 步，' + c.pitfalls.length + ' 坑）</summary>' + sentenceAll + '<div class="detail-body">' + block('怎么走', 'think', list(c.steps, true)) + block('易错', 'warn', list(c.pitfalls)) + '<div class="meta">来源：' + esc(c.sourceRefs[0].file) + ' · ' + esc(c.cardId || '') + ' · ' + esc(c.derivation) + '</div></div></details>' +
    '</article>';
  }).join('') + '</div>' + (shown.length < all.length ? '<button class="load-more" data-more="knowledge">再显示 60 张（剩余 ' + (all.length - shown.length) + '）</button>' : '');
}
function renderComposites() {
  let items = DATA.compositeCards.filter((x) => matchSubject(x) && matchText(x));
  let plates = (DATA.plateChecklists || []).filter((x) => matchSubject(x) && matchText(x));
  $('#resultMeta').innerHTML = '<span>复合考法卡：筛选后 <b>' + items.length + '</b> / ' + DATA.compositeCards.length + ' 张；D2 板块考点清单 <b>' + plates.length + '</b> / ' + (DATA.plateChecklists || []).length + ' 张（不计复合层）</span><span>每张：识别句 → 判定句 → 排除句 · 接口边界；英语“多线索复合”看同时满足的线索；物理 7 张复合卡同源于正式「物理15题判断卡-v1」v1.0.1。</span>';
  if (!items.length && !plates.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有复合考法卡或板块清单。</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + items.map((c) => '<article class="card" data-id="' + esc(c.id) + '"><div class="card-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta">' + subjTag(c.subject) + '<span class="tag" style="background:#fff7ed;color:#9a3412">' + esc(c.kind) + '</span><code>' + esc(c.id) + '</code></div></div></div>' +
    routesHtml(c) +
    (c.scopeNote ? '<div class="merge-banner">D2 收窄范围：仅 ' + esc((c.scopeNote.compositeSubQuestions || []).join('、')) + ' 构成复合；其余小问为并列单点/缺口（见卡内路由与缺口登记）。</div>' : '') +
    '<div class="comp-chips">' + c.components.map((x) => '<span class="comp-chip">' + highlight(x, state.q) + '</span>').join('') + '</div>' +
    block('怎么复合', '', '<p>' + highlight(c.howCombine, state.q) + '</p>') +
    block('识别句 · 看到什么', 'see', '<p>' + highlight(c.sentenceParts.recognize, state.q) + '</p>') +
    '<div class="sentence">' + highlight(c.sentenceParts.judge, state.q) + '</div>' +
    block('排除句 · 不是它 → 改走谁', 'warn', '<p>' + highlight(c.sentenceParts.exclude, state.q) + '</p>') +
    block('判断依据', 'basis', list(c.basis)) +
    '<div class="interface"><b>接口：</b>' + highlight(c.interface, state.q) + '</div>' +
    '<details open><summary>先后顺序 · 常见坑 · 关联题</summary><div class="detail-body">' + block('看到信号（原卡清单）', 'see', list(c.see)) + block('先想什么', 'think', '<p>' + highlight(c.think, state.q) + '</p>') + block('先后顺序', 'think', list(c.order, true)) + block('常见坑', 'warn', list(c.traps)) +
    '<div class="meta">关联真题 ' + c.questionIds.length + ' 题' + (c.physicsRefs.length ? ' · 物理结构 ' + c.physicsRefs.map(esc).join('、') : '') + ' · ' + esc(c.status || '') + '</div>' + cardLinks(c.questionIds) + '</div></details></article>').join('') + '</div>' + plateSectionHtml(plates);
}
function renderQuestions() {
  const all = DATA.questionCards.filter((x) => matchSubject(x) && matchText(x));
  const shown = all.slice(0, state.limitQ);
  $('#resultMeta').innerHTML = '<span>真题判断卡：筛选后 <b>' + all.length + '</b> / ' + DATA.questionCards.length + ' 张，当前显示 ' + shown.length + ' 张</span><span>五科 149 题（物理 15 题题级判断卡见正式「物理15题判断卡-v1」v1.0.1）</span>';
  if (!all.length) { $('#app').innerHTML = '<div class="empty">当前筛选下没有真题判断卡。' + (state.subject === '物理' ? '物理 15 题题级判断卡见正式「物理15题判断卡-v1」v1.0.1，本库保留题型/复合结构与索引。' : '') + '</div>'; return; }
  $('#app').innerHTML = '<div class="grid">' + shown.map((q) => {
    const exclusions = q.toolExclusions.map((x) => '<li><b>' + esc(x.name) + '：</b>' + highlight(x.feedback, state.q) + '</li>').join('');
    const choices = q.toolChoices.map((x) => '<li>' + (x.correct ? '✓ ' : '✗ ') + '<b>' + esc(x.name) + '</b>：' + highlight(x.feedback, state.q) + '</li>').join('');
    return '<article class="card" data-id="' + esc(q.id) + '"><div class="card-head"><div><h3>' + esc(q.subject) + ' 第 ' + q.n + ' 题 · ' + highlight(q.short, state.q) + '</h3><div class="meta">' + subjTag(q.subject) + '<span>' + esc(q.type) + (q.sectionName ? ' · ' + esc(q.sectionName) : '') + '</span><code>' + esc(q.id) + '</code><span>' + esc(q.reviewStatus) + '</span></div></div></div>' +
    '<div class="meta"><b>知识点标注：</b>' + highlight(q.knowledge, state.q) + '</div>' +
    block('看到什么', 'see', list(q.see)) +
    block('先想什么', 'think', '<p>' + highlight(q.think, state.q) + '</p>') +
    '<div class="sentence">' + highlight(q.sentenceParts.judge, state.q) + '</div>' +
    block('排除句 · 不是这些工具', 'warn', '<ul>' + exclusions + '</ul>') +
    block('判断依据', 'basis', '<p>' + highlight(q.basis, state.q) + '</p>') +
    '<details><summary>思考链 · 四个工具 · 作答形态 · 易错（' + q.steps.length + ' 步）</summary><div class="detail-body">' + block('怎么走', 'think', list(q.steps, true)) + block('四个工具选项', '', '<ul>' + choices + '</ul>') + block('作答形态', '', '<p>' + highlight(q.answerForm, state.q) + '</p>') + (q.answerCheck ? block('检查点', '', '<p>' + highlight(q.answerCheck, state.q) + '</p>') : '') + block('易错', 'warn', list(q.pitfalls)) + '<div class="meta">关联题型：' + esc(q.typeCardId) + ' · 复合卡：' + (q.compositeIds.length ? q.compositeIds.map(esc).join('、') : '无（按单点题处理）') + '</div>' +
    (q.compositeIds.length ? '<div class="links">' + q.compositeIds.map((id) => '<button class="link-btn" data-comp="' + esc(id) + '">' + esc(id) + '</button>').join('') + '</div>' : '') + '</div></details></article>';
  }).join('') + '</div>' + (shown.length < all.length ? '<button class="load-more" data-more="questions">再显示 40 题（剩余 ' + (all.length - shown.length) + '）</button>' : '');
}
function renderSignalAliasTable(aliases) {
  if (!aliases.length) return '<div class="signal-alias"><h3>别名索引（仅映射，不新建卡）</h3><p class="meta">当前筛选下无别名。</p></div>';
  const rows = aliases.map((a) => '<tr><td><code>' + esc(a.aliasId) + '</code><br><span class="signal-badge" style="margin-top:4px">别名·草案</span></td><td>' + (a.aliasKeywords || []).map((k) => '<span class="comp-chip">' + highlight(k, state.q) + '</span>').join(' ') + '</td><td>' + (a.targetCardIds || []).map((id) => '<code>' + esc(id) + '</code>').join(' ') + '</td><td>' + esc(a.rationale) + '</td></tr>').join('');
  return '<div class="signal-alias"><h3>别名索引：只补检索映射，不新建卡、不改四层（当前显示 ' + aliases.length + ' 条）</h3><table><thead><tr><th>别名 ID</th><th>检索词</th><th>映射到既有卡</th><th>审阅理由</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
}
function renderSignals() {
  const meta = DATA.signalLayer;
  const all = DATA.signalCards.filter((x) => matchSubject(x) && matchText(x));
  const aliases = DATA.signalCardAliases.filter((a) => matchSubject(a) && matchText(a));
  $('#resultMeta').innerHTML = '<span>命题信号卡第 5 层（独立层 ' + esc(meta.version) + ' · 草案·未审定）：筛选后 <b>' + all.length + '</b> / ' + DATA.signalCards.length + ' 张；别名索引 ' + aliases.length + ' / ' + DATA.signalCardAliases.length + ' 条（只索引，不新建卡、不计入四层）</span><span>信号触发 → 先想候选；确认与排除仍走四层判据卡</span>';
  const banner = '<div class="signal-draft-banner"><b>卡片状态：</b>草案·未审定（' + esc(meta.version) + '，独立版本，不随 v2.1.4 四层计数）。来源：v33 命题信号卡审阅（2027-01-01，5 张新卡 confidence=B）；3 个别名经审阅不新建。本层不计入 825 / 30 / 40 / 149 四层计数与 1,044 张判断链覆盖；5 张新卡待教师审定。</div>';
  if (!all.length) {
    $('#app').innerHTML = banner + '<div class="empty">当前筛选下没有信号卡。可清空搜索或切换科目；别名索引见下方。</div>' + renderSignalAliasTable(aliases);
    return;
  }
  const cards = all.map((c) => {
    const evidence = (c.evidenceQuestionIds || []).map((id) => '<button class="link-btn" data-qid="' + esc(id) + '">' + esc(id) + '</button>').join('');
    const related = (c.relatedCardIds || []).map((id) => '<span class="comp-chip">' + esc(id) + '</span>').join('');
    return '<article class="signal-card" data-id="' + esc(c.id) + '"><div class="signal-head"><div><h3>' + highlight(c.name, state.q) + '</h3><div class="meta" style="margin-top:4px">' + subjTag(c.subject) + '<code>' + esc(c.id) + '</code><span class="signal-badge">草案·未审定</span></div></div></div>' +
      block('信号触发', 'see', '<p>' + highlight(c.signal, state.q) + '</p>') +
      block('看到什么', 'see', '<p>' + highlight(c.see, state.q) + '</p>') +
      block('先想什么', 'think', '<p>' + highlight(c.think, state.q) + '</p>') +
      '<div class="sentence">' + highlight(c.sentence, state.q) + '</div>' +
      block('判据（发现就判）', 'basis', '<p>' + highlight(c.criterion, state.q) + '</p>') +
      block('常见坑', 'warn', '<p>' + highlight(c.trap, state.q) + '</p>') +
      block('动作链', 'think', '<p>' + highlight(c.action, state.q) + '</p>') +
      block('边界', '', '<p>' + highlight(c.boundary, state.q) + '</p>') +
      '<div class="meta">证据真题（点击跳转真题卡）：</div><div class="links">' + evidence + '</div>' +
      '<div class="meta">关联四层卡（仅索引）：</div><div class="signal-related">' + related + '</div>' +
      '<div class="meta">来源：' + (c.sourceRefs || []).map(esc).join('、') + ' · 审阅记录：' + esc(c.sourceReviewId) + '</div></article>';
  }).join('');
  $('#app').innerHTML = banner + '<div class="signal-grid">' + cards + '</div>' + renderSignalAliasTable(aliases);
}
function render() {
  renderChrome();
  if (state.view === 'guide') renderGuide();
  else if (state.view === 'types') renderTypes();
  else if (state.view === 'knowledge') renderKnowledge();
  else if (state.view === 'composites') renderComposites();
  else if (state.view === 'signals') renderSignals();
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
