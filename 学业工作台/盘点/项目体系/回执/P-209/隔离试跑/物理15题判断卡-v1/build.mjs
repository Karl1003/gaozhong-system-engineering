import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { META, TYPE_CARDS, COMPOSITE_CARDS, QUESTION_CARDS } from './cards.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../..');
const BANK = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑/物理答案复核-v1/data/gk2026-hb-WL.verified.json');
const bank = JSON.parse(fs.readFileSync(BANK, 'utf8'));
const bankByN = Object.fromEntries(bank.items.map((x) => [x.n, x]));

const questionCards = QUESTION_CARDS.map((card) => {
  const src = bankByN[card.n];
  const exclusions = (card.toolChoices || []).filter((x) => !x.correct);
  return {
    ...card,
    verifiedAnswer: src ? src.answer : '',
    toolExclusions: card.toolExclusions && card.toolExclusions.length ? card.toolExclusions : exclusions
  };
});

const out = {
  ...META,
  generatedAt: '2026-12-31',
  stats: {
    questionCards: questionCards.length,
    typeCards: TYPE_CARDS.length,
    compositeCards: COMPOSITE_CARDS.length,
    compositeLinkedQuestions: questionCards.filter((x) => x.compositeIds.length).length,
    singlePointQuestions: questionCards.filter((x) => !x.compositeIds.length).length
  },
  typeCards: TYPE_CARDS,
  compositeCards: COMPOSITE_CARDS,
  questionCards
};

const dataDir = path.join(DIR, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const outPath = path.join(dataDir, '物理15题判断卡-v1.json');
const json = JSON.stringify(out, null, 2) + '\n';
fs.writeFileSync(outPath, json, 'utf8');
const outSha = crypto.createHash('sha256').update(Buffer.from(json, 'utf8')).digest('hex');

const rows = questionCards.map((q) => {
  const comp = q.compositeIds.length ? q.compositeIds.join('、') : '按单点题处理';
  return `| ${q.n} | ${q.type} | ${q.short} | ${q.toolName} | ${q.typeCardId} | ${comp} |`;
}).join('\n');

const md = `# 2026 湖北物理 15 题三层判断卡总表（v1.0.1 · 规则草案）

> 全部为规则草案·未教师审定；答案依据 \`物理答案复核-v1\`（已与官方答案页交叉核对）；只作做题判断训练。

- 数据：\`data/物理15题判断卡-v1.json\`（SHA-256 \`${outSha}\`）
- 规模：真题判断卡 ${questionCards.length} / 题型卡 ${TYPE_CARDS.length} / 复合考法卡 ${COMPOSITE_CARDS.length}；复合挂接 ${out.stats.compositeLinkedQuestions} 题，单点 ${out.stats.singlePointQuestions} 题
- 结构：每题四工具（1 正 3 错）＋ 三句判断（看到…先想…／发现…就判…／若…就排除）＋ 判定链 signal→candidate→tool→criterion→check ＋ 步骤/答案/检查/易错

| 题号 | 题型 | 考法 | 判断工具 | 题型卡 | 复合卡 |
| ---: | --- | --- | --- | --- | --- |
${rows}

## 复合考法卡清单

${COMPOSITE_CARDS.map((c) => `- **${c.id} ${c.name}**：挂 ${c.questionIds.join('、')}；接口：${c.interface}`).join('\n')}

## 口径

- 每张真题卡都按“看到什么→先判什么模型→用什么工具→发现什么就判什么→若第一反应是什么就排除”写；\`sentenceParts\` 三句必须同时存在。
- 复合卡判据：同一题内至少两个组件，且靠明确接口串起来；不是同一大题共用一张卡。
- 物理答案已按官方答案页核验：Q1 题干核反应式校正；Q7 补入；Q8 AC；Q9 BD；Q11（3）6.4×10⁻⁶；Q15（3）官方三段不等式；其余一致。
`;

fs.writeFileSync(path.join(DIR, 'README.md'), md, 'utf8');
fs.writeFileSync(path.join(DIR, '判断卡总表.md'), md, 'utf8');

const report = {
  schema: 'p209-physics-judgment-build/v1',
  version: META.version,
  date: META.date,
  outputSha256: outSha,
  stats: out.stats,
  bankSha256: crypto.createHash('sha256').update(fs.readFileSync(BANK)).digest('hex'),
  ids: questionCards.map((x) => x.id)
};
fs.writeFileSync(path.join(DIR, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log('PHYSICS_CARDS_BUILD_PASS questions=' + out.stats.questionCards + ' types=' + out.stats.typeCards + ' composites=' + out.stats.compositeCards + ' linked=' + out.stats.compositeLinkedQuestions + ' sha=' + outSha.slice(0, 12));
