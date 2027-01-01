import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P209 = path.resolve(HERE, '../../..');
const LIB = path.join(P209, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const CAND = path.join(P209, '数据采集/20270101-课标2025与考情数据补采-v1/data/命题信号卡-2026评析候选-v1.json');
const REVIEWED_IDS = [
  'SIG-2026-YW-01', 'SIG-2026-SX-01', 'SIG-2026-SX-02', 'SIG-2026-SX-03',
  'SIG-2026-HX-01', 'SIG-2026-HX-03', 'SIG-2026-SW-02', 'SIG-2026-SW-03',
];

const lib = JSON.parse(fs.readFileSync(LIB, 'utf8'));
const cand = JSON.parse(fs.readFileSync(CAND, 'utf8'));
const byId = new Map(cand.cards.map((c) => [c.id, c]));
const questions = new Set(lib.questionCards.map((q) => q.id));
const cards = new Set([...lib.typeCards, ...lib.knowledgeCards, ...lib.compositeCards].map((c) => c.id));

const newCards = [
  {
    id: 'SIG-2026-YW-01',
    title: '多文本组合：先判材料间关系',
    signal: '阅读题出现两则及以上材料、问答文段或非连续文本',
    see: '题干出现“材料一/材料二”“结合材料”“问答”“比较”等，或版面为非连续多文本。',
    think: '先判材料间关系：补充、对照、问答还是反驳，再定答题框架。',
    criterion: '题干问“印证/比较/延伸”时，答案必须回到对应材料证据；跨材料题按同一维度对照，概括题分材料提要后合并。',
    trap: '把多文本当一篇读；只概括一则材料；材料关系判错导致答非所问。',
    action: '标材料序号与侧重点 → 定关系 → 回文定位 → 按关系分点，每点带材料依据。',
    sentence: '看到多文本组合或新问答文段，先想“材料间是什么关系”；发现题干要印证/比较/延伸，就判为跨材料题（不是单篇概括题）；依据是答案必须回到对应材料证据。',
    boundary: '单篇内部的多段文本仍按单篇阅读处理；文言双材料对照另见 P206-EXAM-0728。',
    evidenceQuestionIds: ['GK2026-YW-01', 'GK2026-YW-02', 'GK2026-YW-04', 'GK2026-YW-14'],
    relatedCardIds: ['CP-YW-01', 'QT-YW-INFO', 'P206-EXAM-0728'],
    sourceRefs: ['E-YW-2026'],
  },
  {
    id: 'SIG-2026-SX-01',
    title: '题序变化：题号不等于难度',
    signal: '起始题不是常规集合复数，立体几何等放到解答题起始位置',
    see: '开卷前几题或解答题首题的知识点与往年题序不一致。',
    think: '先按当前题面定知识与方法，不按题号预设难度，也不按题号决定先做后做。',
    criterion: '每题独立审题；题号顺序不等于难度顺序，先做有把握的题；全卷通览后再定作答顺序。',
    trap: '看到题号先入为主，慌神或直接跳过得分的题；用旧套路套新题序。',
    action: '先通览全卷 → 每题先写定义/已知 → 按把握程度作答，稳住基础分。',
    sentence: '看到起始题或解答题首题不是往年套路，先想“题号不等于难度”；发现题面考的是已学知识，就按当前题面正常作答，不因位置自乱；依据是每题独立审题。',
    boundary: '仅指作答顺序策略，不替代具体题型的判断卡；具体题仍走对应题型/考点/复合卡。',
    evidenceQuestionIds: ['GK2026-SX-01', 'GK2026-SX-03', 'GK2026-SX-15'],
    relatedCardIds: ['QT-SX-CHOICE', 'QT-SX-SOLVE'],
    sourceRefs: ['E-SX-2026'],
  },
  {
    id: 'SIG-2026-SX-03',
    title: '解析几何/向量计算复杂：先找降算关系',
    signal: '解析几何或向量题式子复杂，直接联立/硬算量很大',
    see: '题干出现圆锥曲线与直线、对称点、面积/夹角最值，或向量数量积/坐标表示。',
    think: '先找对称性、几何性质、向量点积或坐标关系，判断能否降算，再决定表示方法。',
    criterion: '能利用几何性质/向量意义化简就不盲目联立；必须联立时用韦达“设而不求”，先写目标量的坐标表达。',
    trap: '一上来联立硬算，时间耗尽；漏掉对称性带来的 2 倍或中点关系；取等条件不检验。',
    action: '画图 → 标几何关系 → 选最优表示（几何/向量/坐标）→ 再计算 → 检验范围与取等。',
    sentence: '看到解析几何或向量题式子复杂，先想“能否用对称/几何性质/向量意义降算”；发现目标量能化成坐标差或点积，就先化简再计算，不盲目联立；依据是“多想少算”。',
    boundary: '若题目主考就是联立韦达与分类讨论，按 CP-SX-09 等复合卡执行；本卡只管先做降算判断。',
    evidenceQuestionIds: ['GK2026-SX-10', 'GK2026-SX-18'],
    relatedCardIds: ['CP-SX-09', 'QT-SX-SOLVE'],
    sourceRefs: ['E-SX-2026'],
  },
  {
    id: 'SIG-2026-HX-01',
    title: '化学图像三读：轴 → 点 → 曲线',
    signal: '出现机理图、分布系数图或坐标图',
    see: '题干给出曲线图、分布系数图、转化率/速率图或催化循环机理图。',
    think: '先读横纵轴、图例、曲线归属和特殊点（起点、交点、拐点），再把图翻译成守恒式或平衡关系。',
    criterion: '读图结论必须落到电荷/物料/质子守恒式、平衡常数表达式或速率关系；曲线归属由图例或条件锁定。',
    trap: '不读轴凭感觉判断；漏看曲线对应物种；把交点直接当平衡点。',
    action: '三读：读轴 → 读点 → 读曲线；写守恒/平衡式后再代数值判断。',
    sentence: '看到化学曲线图或机理图，先想“先读轴、点、曲线再写式子”；发现图中有交点/拐点或曲线归属，就据此列守恒式或平衡式，不凭印象判断；依据是图像结论必须落到化学关系式。',
    boundary: '分布系数图具体计算走 CP-HX-04；反应原理图像同时看 QT-HX-PRINCIPLE；机理图注意催化剂与中间体。',
    evidenceQuestionIds: ['GK2026-HX-11', 'GK2026-HX-15', 'GK2026-HX-19'],
    relatedCardIds: ['CP-HX-04', 'QT-HX-PRINCIPLE'],
    sourceRefs: ['E-HX-2026'],
  },
  {
    id: 'SIG-2026-SW-02',
    title: '阶梯设问：先定位问的层次',
    signal: '同一题多问或多空，设问依次为“描述事实 → 分析原因 → 得出结论 → 迁移应用”',
    see: '题干或小问出现“描述/指出”“分析原因”“据此可得”“若应用于”等不同层次设问动词。',
    think: '先判断当前问停在哪一层：描述、原因、结论还是迁移。',
    criterion: '设问动词决定答案深度：描述用题干事实；原因用题干信息+教材概念补完整因果链；结论回扣证据；迁移把原理映射到新情境。',
    trap: '原因题只描述现象；迁移题照抄结论；层次越级或答非所问。',
    action: '圈设问动词 → 标层次 → 按层作答：描述（题干事实）/原因（因为…所以…）/结论（据证据）/迁移（新情境对应原理）。',
    sentence: '看到阶梯式多问多空，先想“这一问问的是哪一层”；发现设问动词是分析原因，就用题干信息+教材概念写完整因果链，不照抄现象；依据是设问动词决定答案深度。',
    boundary: '具体实验设计仍走实验题卡；本卡只管设问层次定位与答案深度。',
    evidenceQuestionIds: ['GK2026-SW-19', 'GK2026-SW-20', 'GK2026-SW-21', 'GK2026-SW-22'],
    relatedCardIds: ['QT-SW-FILL', 'QT-SW-EXPLAB'],
    sourceRefs: ['E-SW-2026-A', 'E-SW-2026-B'],
  },
].map((c) => ({ ...c, subjectCode: byId.get(c.id).subjectCode, subject: byId.get(c.id).subject, status: 'ai-reviewed-new-card-pending-teacher', targetLayer: 'signal-cards' }));

const noNew = [
  {
    id: 'SIG-2026-SX-02',
    disposition: 'no-new-alias-to-existing',
    reason: 'QT-SX-SOLVE 的 see/think/traps 已覆盖“先拿第（1）问稳分、判断后问是否用前问结论、压轴分问拿分”，CP-SX-10 覆盖 2026 第19题新定义递进；无需重复建卡。',
    existingCardIds: ['QT-SX-SOLVE', 'CP-SX-10'],
    aliasKeywords: ['递进式', '分问拿分', '开放参数', '第19题'],
    sourceRefs: ['E-SX-2026'],
  },
  {
    id: 'SIG-2026-HX-03',
    disposition: 'no-new-alias-to-existing',
    reason: 'QT-HX-EXPLAB 已覆盖装置顺序、装置作用/目的/防倒吸、现象与操作目的混写缺因果；具体物质“三氟甲磺酸盐”是情境不是稳定信号。',
    existingCardIds: ['QT-HX-EXPLAB', 'CP-HX-07'],
    aliasKeywords: ['制备实验', '装置作用', '操作目的', '防倒吸'],
    sourceRefs: ['E-HX-2026'],
  },
  {
    id: 'SIG-2026-SW-03',
    disposition: 'no-new-alias-to-existing',
    reason: 'QT-SW-CHOICE 已明确先排除绝对化、因果倒置、主体错位项，并用反例/边界/因果链排除；P206-EXAM-0744 亦覆盖偷换概念/以偏概全。',
    existingCardIds: ['QT-SW-CHOICE', 'P206-EXAM-0744'],
    aliasKeywords: ['偷换概念', '以偏概全', '因果倒置', '限定词'],
    sourceRefs: ['E-SW-2026-A', 'E-SW-2026-B'],
  },
].map((x) => ({ ...x, subjectCode: byId.get(x.id).subjectCode, subject: byId.get(x.id).subject }));

for (const c of newCards) {
  for (const q of c.evidenceQuestionIds) if (!questions.has(q)) throw new Error('missing question ' + q);
  for (const r of c.relatedCardIds) if (!cards.has(r)) throw new Error('missing related ' + r);
}
for (const x of noNew) for (const r of x.existingCardIds) if (!cards.has(r)) throw new Error('missing existing ' + r);

const reviewedAt = '2027-01-01T09:00:00+08:00';
const review = {
  schema: 'p209/signal-card-review/v1',
  version: 'v1.0',
  reviewedAt,
  reviewedBy: 'AI（P-209 主线初筛）',
  status: 'ai-reviewed-pending-teacher',
  scope: '3 张词面未检出 + 5 张词面薄弱信号卡（不覆盖其余 16 张候选）',
  basis: '对 v19 v2.1.2 的题型/考点/复合三层卡片逐条对照；词面检索仅作线索，不作语义结论。',
  reviewedIds: REVIEWED_IDS,
  counts: { reviewed: 8, newCard: newCards.length, noNew: noNew.length },
  decisions: [
    ...newCards.map((c) => ({
      id: c.id, subjectCode: c.subjectCode, disposition: 'new-signal-card', confidence: 'B',
      rationale: '现有 825 考点/30 题型/51 复合中无同一判断句；作为跨题型命题信号进入新信号层，不重复具体考点卡。',
      overlapsExisting: c.relatedCardIds, evidenceQuestionIds: c.evidenceQuestionIds, sourceRefs: c.sourceRefs,
    })),
    ...noNew.map((x) => ({
      id: x.id, subjectCode: x.subjectCode, disposition: x.disposition, confidence: 'A',
      rationale: x.reason, overlapsExisting: x.existingCardIds, aliasKeywords: x.aliasKeywords, sourceRefs: x.sourceRefs,
    })),
  ],
  architecture: {
    recommendation: '在 v19 增加独立第 5 层 signalCards（命题信号卡），不改 825/30/51/149 四层计数；先并入 5 张审过的新卡，其余 16 张候选待审。',
    why: '命题信号卡横跨题型与考点（如题序、图像三读、阶梯设问），塞进考点卡会破坏考点粒度，塞进题型卡会漏跨题型场景。',
    nextGate: '经用户/教师确认后，在隔离候选包 v33 内先做 signalCards 层 schema 与验证，再决定是否升 v19.3 并同步 v2-split/互通哈希。',
  },
};
const overlay = {
  schema: 'p209/signal-cards-candidate/v1',
  version: 'v1.0',
  generatedAt: reviewedAt,
  status: 'candidate-pending-teacher',
  sourceReview: 'data/命题信号卡审阅-v1.json',
  target: 'v19.signalCards（拟新增第 5 层；尚未写入正式 v19）',
  count: newCards.length,
  bySubject: Object.fromEntries(['YW', 'SX', 'YY', 'WL', 'HX', 'SW'].map((code) => [code, newCards.filter((c) => c.subjectCode === code).length])),
  cards: newCards,
  excludedFromNewCards: noNew.map((x) => ({ id: x.id, disposition: x.disposition, existingCardIds: x.existingCardIds, aliasKeywords: x.aliasKeywords })),
};

const outDir = path.join(HERE, '../data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, '命题信号卡审阅-v1.json'), JSON.stringify(review, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, '命题信号卡并入候选-v1.json'), JSON.stringify(overlay, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, reviewed: 8, newCards: newCards.length, noNew: noNew.length }, null, 2));
