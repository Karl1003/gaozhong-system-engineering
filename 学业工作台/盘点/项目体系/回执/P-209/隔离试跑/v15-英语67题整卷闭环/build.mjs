import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../../../../..');
const WB = path.join(ROOT, '学业工作台');
const BANK_PATH = path.join(WB, 'content/quiz/banks/gk2026-hb-YY.json');
const MANIFEST_PATH = path.join(WB, 'content/quiz/manifest.json');
const SOURCE_HTML = path.join(WB, '料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-英语-打印版.html');
const CARDS_PATH = path.join(HERE, 'data/method-cards-yy.json');
const TEMPLATE_PATH = path.join(HERE, 'template.html');
const QUESTIONS_PATH = path.join(HERE, 'questions.json');
const INDEX_PATH = path.join(HERE, 'index.html');

const BASE_DATE = '2026-12-30';
const EXAM_DATE = '2027-01-25';
const REVIEW_DUE = '2026-12-31';
const REVIEW_NEXT_DUE = '2027-01-02';
const TIME_LIMIT_SECONDS = 120 * 60;

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const manifest = readJson(MANIFEST_PATH);
const sourceMeta = manifest.sources.find((s) => s.id === 'gk2026-hb');
if (!sourceMeta) throw new Error('manifest 缺少 gk2026-hb');
const yyAudit = sourceMeta.sourceAudit.bySubject.find((s) => s.subject === 'YY');
if (!yyAudit) throw new Error('manifest 缺少英语 sourceAudit');
const expectedSourceSha = String(yyAudit.sha256).replace(/^sha256:/, '');
const actualSourceSha = sha256File(SOURCE_HTML);
if (actualSourceSha !== expectedSourceSha) throw new Error(`原卷 HTML sha 不一致：${actualSourceSha} !== ${expectedSourceSha}`);

const bank = readJson(BANK_PATH);
const cardPack = readJson(CARDS_PATH);
const cards = cardPack.cards || [];
if (cards.length !== 67) throw new Error('英语方法卡应为 67 张');
const cardByQid = new Map(cards.map((c) => [c.questionId, c]));

function parseScore(text) {
  const m = String(text || '').match(/\d+(?:\.\d+)?/);
  if (!m) throw new Error('无法解析分值：' + text);
  return Number(m[0]);
}

function extractListeningTranscript(raw) {
  const m = String(raw.solution || '').match(/【录音原文】\s*(?:原文：)?\s*([\s\S]+)$/);
  if (!m || m[1].trim().length < 30) throw new Error(raw.id + ' 缺少听力录音原文');
  return m[1].trim();
}

function extractSevenFive(raw) {
  const lines = String(raw.passage || '').split('\n');
  const start = lines.findIndex((line) => /^[A-G]\.\s+/.test(line.trim()));
  if (start < 0) throw new Error(raw.id + ' 材料末尾找不到 A—G 选项');
  const optionLines = [];
  for (let i = start; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) continue;
    if (/^[A-G]\.\s+/.test(t)) optionLines.push(t);
    else if (optionLines.length) optionLines[optionLines.length - 1] += ' ' + t;
  }
  if (optionLines.length !== 7) throw new Error(`${raw.id} A—G 选项不是 7 条：${optionLines.length}`);
  const options = optionLines.map((line) => {
    const m = line.match(/^([A-G])\.\s+(.+)$/);
    if (!m) throw new Error(raw.id + ' 选项格式异常：' + line);
    return { key: m[1], text: m[2].trim() };
  });
  const keys = options.map((o) => o.key).join('');
  if (keys !== 'ABCDEFG') throw new Error(raw.id + ' 选项顺序不是 A—G：' + keys);
  return {
    body: lines.slice(0, start).join('\n').replace(/\s+$/, ''),
    options,
  };
}

function writingRubric(n) {
  if (n === 66) {
    return [
      '内容完整：Study、Socialize、Sleep 三件事排序明确，理由与排序一一对应。',
      '语言准确：词形、时态、主谓一致、拼写错误少，句式能表情达意。',
      '篇章连贯：段落与句间衔接自然，围绕“为什么这样排序”展开。',
      '格式规范：标题 Ranking My College Life Essentials 写在指定位置，词数约 80，英文报投稿语域得体。',
    ];
  }
  return [
    '第一段衔接：承接“建议改乘火车”，写清接受建议、夫妇送站/购票、顺利到达 Toronto。',
    '第二段衔接：承接“三天后回来取车”，写清雪后取车、拖车/警察协助、登门致谢。',
    '情节与线索一致：人物（Emily、Daniel、Rachel、男友）、雪暴、沟、咖啡馆、车等线索不矛盾。',
    '语言与篇幅：以一般过去时为主，动作/心理/对话描写丰富，词数约 150，两段篇幅均衡。',
  ];
}

const sectionMeta = {
  listening: { name: '听力理解', auto: true },
  reading: { name: '阅读理解', auto: true },
  'seven-five': { name: '七选五', auto: true },
  cloze: { name: '完形填空', auto: true },
  grammar: { name: '语法填空', auto: true },
  writing: { name: '写作', auto: false },
};

const rawQuestions = bank.items.map((raw) => JSON.parse(JSON.stringify(raw)));

const questions = rawQuestions.map((raw) => {
  if (raw.source !== 'gk2026-hb' || raw.subject !== 'YY') throw new Error(raw.id + ' 来源或学科不符');
  if (!raw.hasAnswer || !raw.hasSolution || !raw.answer || !raw.solution) throw new Error(raw.id + ' 答案或解析不齐');
  if (/待核|待补|自解/.test(raw.solution)) throw new Error(raw.id + ' 解析带待核/自补标注');
  if (raw.quality !== '真题原卷解析版') throw new Error(raw.id + ' quality 不是真题原卷解析版');
  if (raw.sourceFile !== '2026高考湖北新高考I卷-英语-打印版.html') throw new Error(raw.id + ' sourceFile 不符');
  const n = Number(raw.n);
  const card = cardByQid.get(raw.id);
  if (!card) throw new Error('缺少方法卡：' + raw.id);

  let kind;
  let section;
  const maxScore = parseScore(raw.score);
  let options = Array.isArray(raw.options) ? raw.options : [];
  let passage = String(raw.passage || '');
  let displayStem = '';
  let acceptedAnswers = null;
  let answerDisplay = raw.answer;
  let rubric = null;
  let passageLabel = '';
  let audioDependent = false;

  if (n >= 1 && n <= 20) {
    kind = 'choice';
    section = 'listening';
    if (maxScore !== 1.5 || options.length !== 3) throw new Error(`${raw.id} 听力分值或选项数异常`);
    audioDependent = true;
    passage = extractListeningTranscript(raw);
    passageLabel = '录音原文（题库解析所附）';
    displayStem = String(raw.stem || '').replace(/^听录音，回答以下小题。\s*/, '').trim();
    if (!displayStem) throw new Error(raw.id + ' 听力题干为空');
  } else if (n >= 21 && n <= 35) {
    kind = 'choice';
    section = 'reading';
    if (maxScore !== 2.5 || options.length !== 4) throw new Error(`${raw.id} 阅读分值或选项数异常`);
    passageLabel = '阅读材料';
    displayStem = String(raw.stem || '').trim();
    if (!passage.trim()) throw new Error(raw.id + ' 缺少阅读材料');
  } else if (n >= 36 && n <= 40) {
    kind = 'choice';
    section = 'seven-five';
    if (maxScore !== 2.5) throw new Error(`${raw.id} 七选五分值异常`);
    const parsed = extractSevenFive(raw);
    passage = parsed.body;
    options = parsed.options;
    passageLabel = '阅读材料（含 36—40 空）';
    displayStem = `${n}. 从短文后 A—G 选项中选出最佳选项，填入第 ${n} 空。`;
  } else if (n >= 41 && n <= 55) {
    kind = 'choice';
    section = 'cloze';
    if (maxScore !== 1 || options.length !== 4) throw new Error(`${raw.id} 完形分值或选项数异常`);
    passageLabel = '完形填空短文';
    displayStem = `${n}. 根据短文，选择最佳选项填入第 ${n} 空。`;
  } else if (n >= 56 && n <= 65) {
    kind = 'fill';
    section = 'grammar';
    if (maxScore !== 1.5) throw new Error(`${raw.id} 语法填空分值异常`);
    acceptedAnswers = String(raw.answer || '').split('##').map((s) => s.trim()).filter(Boolean);
    if (!acceptedAnswers.length) throw new Error(raw.id + ' 语法填空无答案');
    answerDisplay = acceptedAnswers.join(' / ');
    passageLabel = '语法填空短文';
    displayStem = `${n}. 在空白处填入 1 个适当的单词或括号内单词的正确形式。`;
  } else if (n === 66 || n === 67) {
    kind = 'essay';
    section = 'writing';
    if (maxScore !== (n === 66 ? 15 : 25)) throw new Error(`${raw.id} 作文分值异常`);
    rubric = writingRubric(n);
    answerDisplay = '见官方参考范文与评分维度（不自动判分，自评/教师评）';
    displayStem = '';
  } else {
    throw new Error('未知题号：' + n);
  }

  if (kind === 'choice') {
    if (!options.some((o) => o.key === raw.answer)) throw new Error(`${raw.id} 答案 ${raw.answer} 不在选项中`);
    answerDisplay = raw.answer;
  }
  if (kind !== 'essay' && !String(displayStem || '').trim()) throw new Error(raw.id + ' displayStem 为空');

  return {
    id: raw.id,
    n,
    kind,
    type: raw.type,
    section,
    sectionName: sectionMeta[section].name,
    scoringMode: kind === 'choice' ? 'exact-choice' : kind === 'fill' ? 'exact-fill' : 'self-eval',
    maxScore,
    scoreText: raw.score,
    answer: raw.answer,
    answerDisplay,
    acceptedAnswers,
    options,
    stem: raw.stem,
    displayStem,
    passage,
    passageLabel,
    audioDependent,
    solution: raw.solution,
    rubric,
    rubricSource: kind === 'essay' ? '由原卷解析【评分维度】【续写思路】逐条转成自评勾选；不是自动评分标准，最终以教师评阅为准。' : null,
    knowledge: raw.knowledge,
    page: raw.page,
    source: raw.source,
    sourceTitle: raw.sourceTitle,
    sourceFile: raw.sourceFile,
    quality: raw.quality,
    method: {
      id: card.id,
      short: card.short,
      firstLook: card.firstLook,
      toolName: card.tool && card.tool.name,
      toolChoices: card.toolChoices,
      thinking: card.thinking,
      answerForm: card.answer && card.answer.form,
      answerCheck: card.answer && card.answer.check,
      pitfalls: card.pitfalls,
      methodLibrary: card.methodLibrary || 'self-authored-en-v0.1',
      review: card.review || {
        status: 'draft',
        reviewer: null,
        reviewedAt: null,
        notes: '英语方法卡 draft，待教师逐卡审定。',
      },
    },
  };
});

const byN = new Map(questions.map((q) => [q.n, q]));

function buildGroups() {
  const groups = [];
  for (let n = 1; n <= 20; n++) {
    const q = byN.get(n);
    groups.push({
      id: `listening-${String(n).padStart(2, '0')}`,
      section: 'listening',
      label: `听力 第 ${n} 题`,
      passage: q.passage,
      passageKind: 'transcript',
      passageLabel: q.passageLabel,
      questionIds: [q.id],
    });
  }
  let current = null;
  let readIdx = 0;
  for (let n = 21; n <= 35; n++) {
    const q = byN.get(n);
    if (!current || current.passage !== q.passage) {
      current = {
        id: `reading-${String.fromCharCode(65 + readIdx)}`,
        section: 'reading',
        label: '',
        passage: q.passage,
        passageKind: 'reading',
        passageLabel: q.passageLabel,
        questionIds: [],
      };
      readIdx += 1;
      groups.push(current);
    }
    current.questionIds.push(q.id);
    const firstN = Number(current.questionIds[0].split('-').pop());
    current.label = `阅读理解 ${String.fromCharCode(64 + readIdx)} 篇（第 ${firstN}—${n} 题）`;
  }
  groups.push({
    id: 'seven-five',
    section: 'seven-five',
    label: '七选五（第 36—40 题）',
    passage: byN.get(36).passage,
    passageKind: 'reading',
    passageLabel: byN.get(36).passageLabel,
    sharedOptions: byN.get(36).options,
    questionIds: Array.from({ length: 5 }, (_, i) => byN.get(36 + i).id),
  });
  groups.push({
    id: 'cloze',
    section: 'cloze',
    label: '完形填空（第 41—55 题）',
    passage: byN.get(41).passage,
    passageKind: 'reading',
    passageLabel: byN.get(41).passageLabel,
    questionIds: Array.from({ length: 15 }, (_, i) => byN.get(41 + i).id),
  });
  groups.push({
    id: 'grammar',
    section: 'grammar',
    label: '语法填空（第 56—65 题）',
    passage: byN.get(56).passage,
    passageKind: 'reading',
    passageLabel: byN.get(56).passageLabel,
    questionIds: Array.from({ length: 10 }, (_, i) => byN.get(56 + i).id),
  });
  groups.push({ id: 'writing-66', section: 'writing', label: '写作 第一节 · 应用文（第 66 题）', passage: '', passageKind: 'prompt', passageLabel: '', questionIds: [byN.get(66).id] });
  groups.push({ id: 'writing-67', section: 'writing', label: '写作 第二节 · 读后续写（第 67 题）', passage: '', passageKind: 'prompt', passageLabel: '', questionIds: [byN.get(67).id] });
  return groups;
}

const groups = buildGroups();
const objective = questions.filter((q) => q.scoringMode !== 'self-eval');
const subjective = questions.filter((q) => q.scoringMode === 'self-eval');
const sectionStats = [
  { id: 'listening', name: '听力理解', count: 20, score: 30, auto: true, note: '20×1.5；无音频，附题库解析录音原文，仅作听后复盘' },
  { id: 'reading', name: '阅读理解', count: 15, score: 37.5, auto: true, note: '15×2.5；4 篇阅读，每篇材料只展示一次' },
  { id: 'seven-five', name: '七选五', count: 5, score: 12.5, auto: true, note: '5×2.5；A—G 选项取自原卷材料末尾，材料只展示一次' },
  { id: 'cloze', name: '完形填空', count: 15, score: 15, auto: true, note: '15×1；短文与空位取自原卷题库' },
  { id: 'grammar', name: '语法填空', count: 10, score: 15, auto: true, note: '10×1.5；忽略大小写与多余空格，支持 ## 多解' },
  { id: 'writing', name: '写作', count: 2, score: 40, auto: false, note: '应用文 15＋读后续写 25；只自评/教师评，不自动判分' },
];
const objectiveScore = objective.reduce((s, q) => s + q.maxScore, 0);
const subjectiveScore = subjective.reduce((s, q) => s + q.maxScore, 0);

const data = {
  schema: 'p209-v15-en-exam/v1',
  generatedAt: BASE_DATE + 'T00:00:00+08:00',
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  reviewDueDate: REVIEW_DUE,
  reviewNextDueAfterPass: REVIEW_NEXT_DUE,
  subject: 'YY',
  subjectName: '英语',
  source: 'gk2026-hb',
  sourceTitle: '2026 年湖北高考（新高考 I 卷）英语',
  sourceNote: 'A 级原卷打印版（原卷 + 参考答案与解析）；题干、答案、解析取自 content/quiz/banks/gk2026-hb-YY.json；不编题、不编解析、不新增题目内容。',
  sourceAudit: {
    sourceHtmlFile: '2026高考湖北新高考I卷-英语-打印版.html',
    sourceHtmlSha256: actualSourceSha,
    manifestSha256: expectedSourceSha,
    match: true,
  },
  timeLimitSeconds: TIME_LIMIT_SECONDS,
  timeLimitNote: '120:00 已核：2026 全国 I 卷英语卷面满分 150 分、考试时间 120 分钟；湖北 2026 外语 6 月 8 日 15:00—17:00。',
  selectionPolicy: '2026 湖北高考英语 A 级原卷全部 67 题整卷：听力 20×1.5=30、阅读 15×2.5=37.5、七选五 5×2.5=12.5、完形 15×1=15、语法 10×1.5=15，自动判分 110 分；应用文 15、读后续写 25 只自评/教师评，不自动判分。',
  audioNote: '听力 1—20 无音频；题干下显示题库解析所附【录音原文】，本卷按“听后复盘卷”使用，不冒充真实听力训练。',
  writingNote: '作文 66（15 分）与 67（25 分）只提供官方解析、评分维度与参考范文，学生逐条勾选自评；不自动判分、不折算客观总分。',
  questionCount: questions.length,
  objectiveCount: objective.length,
  subjectiveCount: subjective.length,
  choiceQuestionCount: questions.filter((q) => q.kind === 'choice').length,
  fillQuestionCount: questions.filter((q) => q.kind === 'fill').length,
  essayQuestionCount: subjective.length,
  totalScore: objectiveScore + subjectiveScore,
  objectiveScore,
  subjectiveScore,
  sections: sectionStats,
  groupCount: groups.length,
  groups,
  questions,
};

const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
const embedded = JSON.stringify(data).replace(/</g, '\\u003c');
const html = template.replace('__P209_DATA_JSON__', embedded);
if (html === template) throw new Error('template.html 缺少 __P209_DATA_JSON__ 占位符');
fs.writeFileSync(QUESTIONS_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
fs.writeFileSync(INDEX_PATH, html, 'utf8');

const groupQuestionIds = groups.flatMap((g) => g.questionIds);
const listening = questions.filter((q) => q.section === 'listening');
const reading = questions.filter((q) => q.section === 'reading');
const sevenFive = questions.filter((q) => q.section === 'seven-five');
const cloze = questions.filter((q) => q.section === 'cloze');
const grammar = questions.filter((q) => q.section === 'grammar');
const writing = questions.filter((q) => q.section === 'writing');
const choiceQuestions = questions.filter((q) => q.kind === 'choice');
const sectionScores = Object.fromEntries(sectionStats.map((s) => [s.id, questions.filter((q) => q.section === s.id).reduce((sum, q) => sum + q.maxScore, 0)]));
const checks = {
  sourceHtmlShaMatch: true,
  all67FromGk2026HbEnglish: questions.length === 67 && questions.every((q) => q.source === 'gk2026-hb' && q.sourceFile === '2026高考湖北新高考I卷-英语-打印版.html'),
  allHaveVerifiedAnswerAndSolution: questions.every((q) => q.answer && q.solution && q.quality === '真题原卷解析版'),
  noPendingCaveats: questions.every((q) => !/待核|待补|自解/.test(q.solution)),
  questionCount67: questions.length === 67 && new Set(questions.map((q) => q.id)).size === 67,
  scoreComposition150: Math.abs(objectiveScore - 110) < 1e-9 && Math.abs(subjectiveScore - 40) < 1e-9 && Math.abs(data.totalScore - 150) < 1e-9,
  sectionScoresMatch: sectionScores.listening === 30 && sectionScores.reading === 37.5 && sectionScores['seven-five'] === 12.5 && sectionScores.cloze === 15 && sectionScores.grammar === 15 && sectionScores.writing === 40,
  listening20: listening.length === 20 && listening.every((q) => q.maxScore === 1.5 && q.options.length === 3 && q.audioDependent),
  reading15: reading.length === 15 && reading.every((q) => q.maxScore === 2.5 && q.options.length === 4),
  sevenFive5: sevenFive.length === 5 && sevenFive.every((q) => q.maxScore === 2.5 && q.options.length === 7),
  cloze15: cloze.length === 15 && cloze.every((q) => q.maxScore === 1 && q.options.length === 4),
  grammar10: grammar.length === 10 && grammar.every((q) => q.maxScore === 1.5 && Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.length >= 1),
  writing2: writing.length === 2 && writing[0].maxScore === 15 && writing[1].maxScore === 25,
  choiceCount55: choiceQuestions.length === 55 && choiceQuestions.reduce((n, q) => n + q.options.length, 0) === 215,
  everyChoiceAnswerInOptions: choiceQuestions.every((q) => q.options.some((o) => o.key === q.answer)),
  everyFillHasExtraAccepted: grammar.find((q) => q.n === 63).acceptedAnswers.length === 2,
  writingRubric4Each: writing.every((q) => Array.isArray(q.rubric) && q.rubric.length === 4 && q.rubricSource),
  everyQuestionHasMethodCard: questions.every((q) => q.method && Array.isArray(q.method.firstLook) && q.method.firstLook.length >= 3 && Array.isArray(q.method.thinking) && q.method.thinking.length >= 3 && q.method.answerForm && Array.isArray(q.method.pitfalls) && q.method.pitfalls.length >= 2),
  methodChoicesFourUniqueOneCorrect: questions.every((q) => q.method.toolChoices.length === 4 && new Set(q.method.toolChoices.map((t) => t.name)).size === 4 && q.method.toolChoices.filter((t) => t.correct).length === 1),
  methodDraftReview: questions.every((q) => q.method.review && q.method.review.status === 'draft'),
  methodLibraryFilled: questions.every((q) => q.method.methodLibrary === 'self-authored-en-v0.1'),
  audioTranscript20: questions.filter((q) => q.audioDependent && q.passage.length >= 30).length === 20,
  sevenFiveOptionsParsed: sevenFive.every((q) => q.options.map((o) => o.key).join('') === 'ABCDEFG') && sevenFive.every((q) => !/\n[A-G]\.\s+/.test(q.passage)),
  groupsCoverAll67: groups.length === 29 && groupQuestionIds.length === 67 && new Set(groupQuestionIds).size === 67 && groups.every((g) => g.questionIds.every((id) => questions.some((q) => q.id === id))),
  specialDisplayStem: (byN.get(1).displayStem.includes('Who is the man')) && byN.get(36).displayStem.includes('A—G') && byN.get(41).displayStem.includes('第 41 空') && byN.get(56).displayStem.includes('空白处') && byN.get(67).stem.includes('续写两段'),
  passageCount65: questions.filter((q) => String(q.passage || '').trim().length > 0).length === 65,
  timeLimit7200: TIME_LIMIT_SECONDS === 7200 && data.timeLimitSeconds === 7200,
  noExternalRuntime: !html.includes('tex-svg') && !/https?:\/\//.test(html),
  sourceHtmlExists: fs.existsSync(SOURCE_HTML),
};

const report = {
  schema: 'p209-v15-en-exam-build-report/v1',
  ok: Object.values(checks).every(Boolean),
  generatedAt: data.generatedAt,
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  questionCount: data.questionCount,
  objectiveCount: data.objectiveCount,
  subjectiveCount: data.subjectiveCount,
  choiceQuestionCount: data.choiceQuestionCount,
  fillQuestionCount: data.fillQuestionCount,
  essayQuestionCount: data.essayQuestionCount,
  objectiveScore,
  subjectiveScore,
  totalScore: data.totalScore,
  sectionScores,
  sectionCounts: { listening: listening.length, reading: reading.length, 'seven-five': sevenFive.length, cloze: cloze.length, grammar: grammar.length, writing: writing.length },
  groupCount: groups.length,
  timeLimitSeconds: TIME_LIMIT_SECONDS,
  checks,
  hashes: {
    questionsJson: sha256File(QUESTIONS_PATH),
    indexHtml: sha256File(INDEX_PATH),
    cards: sha256File(CARDS_PATH),
    bank: sha256File(BANK_PATH),
    sourceHtml: actualSourceSha,
  },
  sizes: {
    questionsJson: fs.statSync(QUESTIONS_PATH).size,
    indexHtml: fs.statSync(INDEX_PATH).size,
    cards: fs.statSync(CARDS_PATH).size,
  },
};
if (!report.ok) {
  console.error(JSON.stringify({ ok: false, checks }, null, 2));
  process.exit(1);
}
fs.writeFileSync(path.join(HERE, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  ok: true,
  questionCount: data.questionCount,
  objectiveCount: data.objectiveCount,
  subjectiveCount: data.subjectiveCount,
  objectiveScore,
  subjectiveScore,
  totalScore: data.totalScore,
  sectionScores,
  groupCount: groups.length,
  checksPassed: Object.values(checks).filter(Boolean).length,
  checksTotal: Object.keys(checks).length,
  bytes: report.sizes.indexHtml,
  sha256: report.hashes.indexHtml,
}, null, 2));
