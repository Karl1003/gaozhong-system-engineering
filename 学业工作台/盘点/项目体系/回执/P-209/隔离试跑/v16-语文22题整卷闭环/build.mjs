import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../../../../..');
const WB = path.join(ROOT, '学业工作台');
const BANK_PATH = path.join(WB, 'content/quiz/banks/gk2026-hb-YW.json');
const MANIFEST_PATH = path.join(WB, 'content/quiz/manifest.json');
const SOURCE_HTML = path.join(WB, '料/题库/2026湖北新高考I卷-A级打印版/2026高考湖北新高考I卷-语文-打印版.html');
const CARDS_PATH = path.join(HERE, 'data/method-cards-yw.json');
const TEMPLATE_PATH = path.join(HERE, 'template.html');
const QUESTIONS_PATH = path.join(HERE, 'questions.json');
const INDEX_PATH = path.join(HERE, 'index.html');

const BASE_DATE = '2026-12-30';
const EXAM_DATE = '2027-01-25';
const REVIEW_DUE = '2026-12-31';
const REVIEW_NEXT_DUE = '2027-01-02';
const TIME_LIMIT_SECONDS = 150 * 60;

const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const manifest = readJson(MANIFEST_PATH);
const sourceMeta = manifest.sources.find((s) => s.id === 'gk2026-hb');
if (!sourceMeta) throw new Error('manifest 缺少 gk2026-hb');
const ywAudit = sourceMeta.sourceAudit.bySubject.find((s) => s.subject === 'YW');
if (!ywAudit) throw new Error('manifest 缺少语文 sourceAudit');
const expectedSourceSha = String(ywAudit.sha256).replace(/^sha256:/, '');
const actualSourceSha = sha256File(SOURCE_HTML);
if (actualSourceSha !== expectedSourceSha) throw new Error(`原卷 HTML sha 不一致：${actualSourceSha} !== ${expectedSourceSha}`);

const bank = readJson(BANK_PATH);
const cardPack = readJson(CARDS_PATH);
const cards = cardPack.cards || [];
if (cards.length !== 22) throw new Error('语文方法卡应为 22 张');
const cardByQid = new Map(cards.map((c) => [c.questionId, c]));

function parseScore(text) {
  const m = String(text || '').match(/\d+(?:\.\d+)?/);
  if (!m) throw new Error('无法解析分值：' + text);
  return Number(m[0]);
}

const RUBRICS = {
  4: [
    '能从技术装备、科研成果、作业效率、国际合作（牵头“全球深渊探索计划”）中答出至少三个维度。',
    '每个维度都有材料依据（如“奋斗者”号近 11000 米、9000 多米化能动物群/《自然》、75 小时 5 潜次、联合国批准计划）。',
    '分点概括、语言简洁，不把“跟跑”阶段的旧况当成“领跑”的表现。',
  ],
  5: [
    '提出两个问题，都围绕“全球深渊探索计划”，且不重复题干已给的“计划的缘起与宗旨”。',
    '两个问题能与材料信息衔接（如中国承担的工作、假说验证、计划进展、新发现、国际合作）。',
    '每个问题都有对应、合理的提问理由，理由扣住材料内容与科技杂志采访目的。',
  ],
  8: [
    '指出“沉浸式描写/多感官细节”（只听见、只看见、凉爽感觉等），并说明它让读者同步进入列文的劳动体验。',
    '指出写出劳动过程不同阶段的不同感受（失去时间观念、忘我时轻松、刻意想做好反觉吃力等），层次分明。',
    '结合文本具体语句分析，不只贴“细节描写/感官描写”的术语标签。',
  ],
  9: [
    '写出列文的举动（如与老头子聊天、环顾四周、看农民笑、跟着笑、继续吃面包渣汤等）。',
    '写出列文的心理（亲近感、融入、愉快、尊重农民等），且符合其思想进步、亲近农民的形象。',
    '衔接上下文“面包渣汤甘美、放弃回家吃饭、不再拘束”的语境，补写自然不突兀。',
    '字数在 60—100 字之间，表达通顺，与原文叙述风格协调。',
  ],
  13: [
    '第（1）句落实“渔（捕鱼）”“得（收获/捕到）”“舍（放走/舍弃）”，句意通顺。',
    '第（1）句准确译出“何也”的疑问语气。',
    '第（2）句落实“常（同‘尝’，曾经）”“北（名词作状语，向北）”“侵（侵占）”“复（收复）”。',
    '第（2）句译出“燕国曾经侵占魏国八座城池，我请求率军北上攻打燕国，来收复被侵占的土地”，语句通顺。',
  ],
  14: [
    '观点明确：能印证或不能印证，二选一。',
    '理由扣住材料四具体内容（蓄积于民/升城击鼓、百姓响应、击燕复地等）。',
    '理由能解释“民不敢欺”能否成立，逻辑自洽，不空贴观点。',
  ],
  16: [
    '答出“不直接写风，借风中具体物象侧写风”这一写法相通。',
    '结合歌词与诗歌的具体物象/声音（红旗、翠幕、远刹、疏钟、青松、柳条、竹筏、铃儿等）说明视听感官结合。',
    '答出“用心感受/由景入情”：诗中“清机发”“别意浓”“并欲在青松”等景心相融。',
  ],
  17: [
    '（1）“烟柳画桥，风帘翠幕”字形正确。',
    '（2）“楼船夜雪瓜洲渡，铁马秋风大散关”字形正确。',
    '（3）写出古代散文中写风的两句名句，出处与字形正确（如“舟遥遥以轻飏，风飘飘而吹衣”等）。',
    '三小题均无明显错别字，书写规范。',
  ],
  18: [
    '找出“竞然”改为“竟然”。',
    '找出“幕色”改为“暮色”。',
    '找出“形色匆匆”改为“行色匆匆”。',
    '找出“火曝”改为“火爆”（或“火暴”）。',
  ],
  20: [
    '指出语句③并改对（删“也时有发生”或改为“甚至因盲目追求打卡而引发的安全事故也时有发生”）。',
    '指出语句⑤并改对（删“因此”并补主语，如“‘出片’也就失去了记录生活的意义”）。',
    '两处修改不改变原意，语言准确流畅、逻辑严密。',
    '序号与改法一一对应，审清“两处”不看漏。',
  ],
  21: [
    '两个义项能区分且准确（如“拍出好照片”“拍出的照片好/照片有表现力”）。',
    '每个义项配一个贴切例句，符合日常使用习惯。',
    '释义简洁准确，有词典释义的概括性。',
    '义项与例句一一对应，书写清楚。',
  ],
  22: [
    '扣题：写出“我”对某一个词语的理解从旧到新的变化，不是解释词义或历史演变。',
    '有成长印记：写出触发变化的具体经历、事件或细节，体现“我”的成长。',
    '有时代窗口：所选词语能连接个人与时代/社会变化，立意有辩证和深度。',
    '文体明确、结构完整、标题自拟、不少于 800 字，语言流畅，不套作不抄袭。',
  ],
};

const SECTION_BY_N = (n) => {
  if (n >= 1 && n <= 5) return 'info-reading';
  if (n >= 6 && n <= 9) return 'literary-reading';
  if (n >= 10 && n <= 14) return 'classical-reading';
  if (n >= 15 && n <= 17) return 'poetry';
  if (n >= 18 && n <= 21) return 'language';
  if (n === 22) return 'writing';
  throw new Error('未知题号：' + n);
};
const sectionMeta = {
  'info-reading': { name: '信息类文本阅读', auto: false },
  'literary-reading': { name: '文学类文本阅读', auto: false },
  'classical-reading': { name: '文言文阅读', auto: false },
  poetry: { name: '古代诗歌阅读', auto: false },
  language: { name: '语言文字运用', auto: false },
  writing: { name: '写作', auto: false },
};
const DUANJU_POSITIONS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

const questions = bank.items.map((raw) => {
  if (raw.source !== 'gk2026-hb' || raw.subject !== 'YW') throw new Error(raw.id + ' 来源或学科不符');
  if (!raw.hasAnswer || !raw.hasSolution || !raw.answer || !raw.solution) throw new Error(raw.id + ' 答案或解析不齐');
  if (/待核|待补|自解/.test(raw.solution)) throw new Error(raw.id + ' 解析带待核/自补标注');
  if (raw.quality !== '真题原卷解析版') throw new Error(raw.id + ' quality 不是真题原卷解析版');
  if (raw.sourceFile !== '2026高考湖北新高考I卷-语文-打印版.html') throw new Error(raw.id + ' sourceFile 不符');
  const n = Number(raw.n);
  const card = cardByQid.get(raw.id);
  if (!card) throw new Error('缺少方法卡：' + raw.id);
  const section = SECTION_BY_N(n);
  const maxScore = parseScore(raw.score);

  let kind;
  if (raw.kind === 'choice') kind = 'choice';
  else if (n === 10) kind = 'duanju';
  else if (n === 22) kind = 'essay';
  else kind = 'short';

  let options = Array.isArray(raw.options) ? raw.options : [];
  let answerDisplay = raw.answer;
  let acceptedLetters = null;
  let rubric = null;
  let scoringMode = 'self-eval';

  if (kind === 'choice') {
    scoringMode = 'auto';
    if (maxScore !== 3 || options.length !== 4) throw new Error(`${raw.id} 选择题分值或选项数异常`);
    if (!options.some((o) => o.key === raw.answer)) throw new Error(`${raw.id} 答案 ${raw.answer} 不在选项中`);
  } else if (kind === 'duanju') {
    scoringMode = 'auto';
    if (maxScore !== 3) throw new Error('第 10 题断句分值应为 3');
    acceptedLetters = String(raw.answer || '').toUpperCase().replace(/[^A-H]/g, '').split('').sort();
    if (acceptedLetters.length !== 3 || new Set(acceptedLetters).size !== 3) throw new Error('第 10 题断句答案应为三处：' + raw.answer);
    answerDisplay = `${acceptedLetters.join('、')}（三处）`;
  } else {
    rubric = RUBRICS[n];
    if (!Array.isArray(rubric) || rubric.length < 3 || rubric.length > 4) throw new Error(`${raw.id} 缺少自评维度`);
    if (kind === 'essay' && maxScore !== 60) throw new Error('第 22 题作文分值应为 60');
  }

  return {
    id: raw.id,
    n,
    kind,
    type: raw.type,
    section,
    sectionName: sectionMeta[section].name,
    scoringMode,
    maxScore,
    scoreText: raw.score,
    answer: raw.answer,
    answerDisplay,
    acceptedLetters,
    options,
    stem: raw.stem,
    displayStem: raw.stem,
    passage: String(raw.passage || ''),
    solution: raw.solution,
    rubric,
    rubricSource: rubric ? '自评维度由题库官方答案/解析转写，只用于逐条自查与自评，不是官方评分细则；最终以教师评阅为准。' : null,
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
      methodLibrary: card.methodLibrary || 'self-authored-yw-v0.1',
      review: card.review || {
        status: 'draft',
        reviewer: null,
        reviewedAt: null,
        notes: '语文方法卡 draft，待教师逐卡审定。',
      },
    },
  };
});

const byN = new Map(questions.map((q) => [q.n, q]));

function buildGroups() {
  const defs = [
    { id: 'info-reading-1', label: '信息类文本阅读（第 1—5 题）', from: 1, to: 5, kind: 'material', label2: '信息类文本材料' },
    { id: 'literary-reading-1', label: '文学类文本阅读（第 6—9 题）', from: 6, to: 9, kind: 'material', label2: '文学类文本材料' },
    { id: 'classical-reading-1', label: '文言文阅读（第 10—14 题）', from: 10, to: 14, kind: 'material', label2: '文言文材料' },
    { id: 'poetry-1', label: '古代诗歌阅读（第 15—17 题）', from: 15, to: 17, kind: 'material', label2: '古代诗歌材料' },
    { id: 'language-1', label: '语言文字运用（第 18—21 题）', from: 18, to: 21, kind: 'material', label2: '语言文字运用材料' },
    { id: 'writing-22', label: '写作（第 22 题）', from: 22, to: 22, kind: 'prompt', label2: '' },
  ];
  return defs.map((d) => {
    const ids = [];
    for (let n = d.from; n <= d.to; n++) ids.push(byN.get(n).id);
    const first = byN.get(d.from);
    return {
      id: d.id,
      section: first.section,
      label: d.label,
      passage: d.kind === 'material' ? first.passage : '',
      passageKind: d.kind,
      passageLabel: d.label2,
      questionIds: ids,
    };
  });
}

const groups = buildGroups();
const objective = questions.filter((q) => q.scoringMode === 'auto');
const shortQuestions = questions.filter((q) => q.kind === 'short');
const essayQuestions = questions.filter((q) => q.kind === 'essay');
const subjective = questions.filter((q) => q.scoringMode === 'self-eval');
const choiceQuestions = questions.filter((q) => q.kind === 'choice');
const sectionStats = [
  { id: 'info-reading', name: '信息类文本阅读', count: 5, score: 19, auto: 9, selfEval: 10 },
  { id: 'literary-reading', name: '文学类文本阅读', count: 4, score: 20, auto: 6, selfEval: 14 },
  { id: 'classical-reading', name: '文言文阅读', count: 5, score: 20, auto: 9, selfEval: 11 },
  { id: 'poetry', name: '古代诗歌阅读', count: 3, score: 15, auto: 3, selfEval: 12 },
  { id: 'language', name: '语言文字运用', count: 4, score: 16, auto: 3, selfEval: 13 },
  { id: 'writing', name: '写作', count: 1, score: 60, auto: 0, selfEval: 60 },
];
const objectiveScore = objective.reduce((s, q) => s + q.maxScore, 0);
const subjectiveScore = subjective.reduce((s, q) => s + q.maxScore, 0);

const data = {
  schema: 'p209-v16-yw-exam/v1',
  generatedAt: BASE_DATE + 'T00:00:00+08:00',
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  reviewDueDate: REVIEW_DUE,
  reviewNextDueAfterPass: REVIEW_NEXT_DUE,
  subject: 'YW',
  subjectName: '语文',
  source: 'gk2026-hb',
  sourceTitle: '2026 年湖北高考（新高考 I 卷）语文',
  sourceNote: 'A 级原卷打印版（原卷 + 参考答案与解析）；题干、答案、解析取自 content/quiz/banks/gk2026-hb-YW.json；不编题、不编解析、不新增题目内容。',
  sourceAudit: {
    sourceHtmlFile: '2026高考湖北新高考I卷-语文-打印版.html',
    sourceHtmlSha256: actualSourceSha,
    manifestSha256: expectedSourceSha,
    match: true,
  },
  timeLimitSeconds: TIME_LIMIT_SECONDS,
  timeLimitNote: '150:00 按 2026 全国 I 卷语文卷面 150 分钟口径设置；2026 湖北语文当年考试时长待总装/内容线按官方文件核定，本卷先以 150:00 限时演练。',
  selectionPolicy: '2026 湖北高考语文 A 级原卷全部 22 题整卷：客观 10 题 30 分（9 单选 27＋断句 3）自动判分；简答 11 题 60 分、作文 1 题 60 分共 120 分逐条自评/教师评，不自动判分。',
  scoringNote: '客观题精确判分：单选精确匹配；第 10 题断句选 A—H 三处、集合完全一致得 3 分，多选/少选/错选均 0 分。主观题只给官方答案、解析和自评维度，自评参考分按“勾选条数 ÷ 维度总数 × 该题满分”换算，不是官方评分。',
  questionCount: questions.length,
  objectiveCount: objective.length,
  subjectiveCount: subjective.length,
  choiceQuestionCount: choiceQuestions.length,
  duanjuQuestionCount: 1,
  shortQuestionCount: shortQuestions.length,
  essayQuestionCount: essayQuestions.length,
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

const allGroupIds = groups.flatMap((g) => g.questionIds);
const sectionScores = Object.fromEntries(sectionStats.map((s) => [s.id, questions.filter((q) => q.section === s.id).reduce((sum, q) => sum + q.maxScore, 0)]));
const checks = {
  sourceHtmlShaMatch: actualSourceSha === expectedSourceSha,
  all22FromGk2026HbChinese: questions.length === 22 && questions.every((q) => q.source === 'gk2026-hb' && q.sourceFile === '2026高考湖北新高考I卷-语文-打印版.html'),
  allHaveVerifiedAnswerAndSolution: questions.every((q) => q.answer && q.solution && q.quality === '真题原卷解析版'),
  noPendingCaveats: questions.every((q) => !/待核|待补|自解/.test(q.solution)),
  questionCount22: questions.length === 22 && new Set(questions.map((q) => q.id)).size === 22,
  scoreComposition150: Math.abs(objectiveScore - 30) < 1e-9 && Math.abs(subjectiveScore - 120) < 1e-9 && Math.abs(data.totalScore - 150) < 1e-9,
  sectionScoresMatch: sectionScores['info-reading'] === 19 && sectionScores['literary-reading'] === 20 && sectionScores['classical-reading'] === 20 && sectionScores.poetry === 15 && sectionScores.language === 16 && sectionScores.writing === 60,
  choice9: choiceQuestions.length === 9 && choiceQuestions.every((q) => q.maxScore === 3 && q.options.length === 4 && q.scoringMode === 'auto'),
  duanju1: byN.get(10).kind === 'duanju' && byN.get(10).maxScore === 3 && byN.get(10).acceptedLetters.join('') === 'BEH' && byN.get(10).scoringMode === 'auto',
  short11: shortQuestions.length === 11 && Math.abs(shortQuestions.reduce((s, q) => s + q.maxScore, 0) - 60) < 1e-9,
  essay1: essayQuestions.length === 1 && essayQuestions[0].n === 22 && essayQuestions[0].maxScore === 60,
  objectiveCount10: objective.length === 10 && Math.abs(objectiveScore - 30) < 1e-9,
  subjectiveCount12: subjective.length === 12 && Math.abs(subjectiveScore - 120) < 1e-9,
  everyChoiceAnswerInOptions: choiceQuestions.every((q) => q.options.some((o) => o.key === q.answer)),
  everySubjectiveHasRubric: subjective.every((q) => Array.isArray(q.rubric) && q.rubric.length >= 3 && q.rubric.length <= 4 && q.rubric.every((x) => String(x).trim().length >= 8) && q.rubricSource),
  everyQuestionHasMethodCard: questions.every((q) => q.method && Array.isArray(q.method.firstLook) && q.method.firstLook.length >= 3 && Array.isArray(q.method.thinking) && q.method.thinking.length >= 3 && q.method.answerForm && Array.isArray(q.method.pitfalls) && q.method.pitfalls.length >= 2),
  methodChoicesFourUniqueOneCorrect: questions.every((q) => q.method.toolChoices.length === 4 && new Set(q.method.toolChoices.map((t) => t.name)).size === 4 && q.method.toolChoices.filter((t) => t.correct).length === 1),
  methodDraftReview: questions.every((q) => q.method.review && q.method.review.status === 'draft'),
  methodLibraryFilled: questions.every((q) => q.method.methodLibrary === 'self-authored-yw-v0.1'),
  groupsCoverAll22: groups.length === 6 && allGroupIds.length === 22 && new Set(allGroupIds).size === 22 && allGroupIds.every((id) => questions.some((q) => q.id === id)),
  groupsSharePassage: groups.filter((g) => g.passageKind === 'material').every((g) => {
    const ps = g.questionIds.map((id) => questions.find((q) => q.id === id).passage);
    return ps.every((p) => p === ps[0] && String(p).trim().length > 0);
  }),
  writingGroupNoPassage: groups.find((g) => g.id === 'writing-22').questionIds.length === 1 && groups.find((g) => g.id === 'writing-22').passage === '',
  materialGroups5: groups.filter((g) => g.passageKind === 'material').length === 5,
  timeLimit9000: TIME_LIMIT_SECONDS === 9000 && data.timeLimitSeconds === 9000,
  noExternalRuntime: !/https?:\/\//.test(html) && !html.includes('fetch(') && !html.includes('XMLHttpRequest'),
  sourceHtmlExists: fs.existsSync(SOURCE_HTML),
};

const report = {
  schema: 'p209-v16-yw-exam-build-report/v1',
  ok: Object.values(checks).every(Boolean),
  generatedAt: data.generatedAt,
  baseDate: BASE_DATE,
  examDate: EXAM_DATE,
  questionCount: data.questionCount,
  objectiveCount: data.objectiveCount,
  subjectiveCount: data.subjectiveCount,
  choiceQuestionCount: data.choiceQuestionCount,
  shortQuestionCount: data.shortQuestionCount,
  essayQuestionCount: data.essayQuestionCount,
  objectiveScore,
  subjectiveScore,
  totalScore: data.totalScore,
  sectionScores,
  sectionCounts: {
    'info-reading': questions.filter((q) => q.section === 'info-reading').length,
    'literary-reading': questions.filter((q) => q.section === 'literary-reading').length,
    'classical-reading': questions.filter((q) => q.section === 'classical-reading').length,
    poetry: questions.filter((q) => q.section === 'poetry').length,
    language: questions.filter((q) => q.section === 'language').length,
    writing: questions.filter((q) => q.section === 'writing').length,
  },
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
