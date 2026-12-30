import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-partial-decision-sheet/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const TRIAGE_JSON = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES_JSON = path.join(root, 'content/learning/types.json');
const OUT_JSON = path.join(here, '20261231-P401五题部分可用-归属决策单.json');
const OUT_MD = path.join(here, '20261231-P401五题部分可用-归属决策单.md');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const CURATED = {
  'GK2026-HX-03': {
    recommended: 'A',
    options: [
      { id: 'A', label: '在 HX-4-3（化学键）下扩 1 个“化学用语综合（含加聚方程式）”题型，整题主归属新题型', anchorSecId: 'HX-4-3', anchorTypeId: null, requiresNewType: true, coversMissingDomain: true, tradeoff: '能一次承载核素/电子式/离子方程式/加聚方程式综合；需 P-401 owner 定义新题型 ID、关键词与 nodeIds，且加聚方程式仍属有机化学，长期可能要迁到有机节。' },
      { id: 'B', label: '主挂 HX-4-1-T1（原子结构与核素、同位素），加聚方程式另拆', anchorSecId: 'HX-4-1', anchorTypeId: 'HX-4-1-T1', requiresNewType: false, coversMissingDomain: false, tradeoff: '不用先扩 schema，但加聚方程式仍无处落，整题只能算部分覆盖。' },
      { id: 'C', label: '主挂 HX-1-2-T2（离子方程式书写与正误），其余化学用语另拆', anchorSecId: 'HX-1-2', anchorTypeId: 'HX-1-2-T2', requiresNewType: false, coversMissingDomain: false, tradeoff: '适合主问法为离子方程式的年份；今年含加聚方程式与电子式，覆盖不全。' }
    ]
  },
  'GK2026-HX-07': {
    recommended: 'A',
    options: [
      { id: 'A', label: '在 HX-4-3（化学键）下扩 1 个“超分子与分子间作用力”题型，整题主归属新题型', anchorSecId: 'HX-4-3', anchorTypeId: null, requiresNewType: true, coversMissingDomain: true, tradeoff: '同时覆盖分子间作用力与超分子；需 owner 补选择性必修超分子知识点与关键词。' },
      { id: 'B', label: '主挂 HX-4-3-T3（化学反应本质与分子间作用力），超分子留待扩题型', anchorSecId: 'HX-4-3', anchorTypeId: 'HX-4-3-T3', requiresNewType: false, coversMissingDomain: false, tradeoff: '现有题型可直接用，但超分子部分无归属，关系只能算部分可用。' }
    ]
  },
  'GK2026-SW-10': {
    recommended: 'A',
    options: [
      { id: 'A', label: '主挂 SW-5-4-T2（影响光合作用的因素与曲线），群落演替另在生态节扩题型', anchorSecId: 'SW-5-4', anchorTypeId: 'SW-5-4-T2', requiresNewType: false, coversMissingDomain: false, tradeoff: '若主问法是光饱和点/净光合速率，这是最近现有题型；群落演替仍缺节/题型，需补生态学 schema。' },
      { id: 'B', label: '先补生态学群落演替节/题型，整题主归属新题型（含光合曲线交叉）', anchorSecId: null, anchorTypeId: null, requiresNewType: true, coversMissingDomain: true, tradeoff: '能一次覆盖群落演替，但需先建整节/题型；若主问法实际是光合曲线，主归属会偏远。' }
    ]
  },
  'GK2026-SX-03': {
    recommended: 'A',
    options: [
      { id: 'A', label: '主挂 SX-1-3-T1（交集与并集运算），三角求值作为相关链接', anchorSecId: 'SX-1-3', anchorTypeId: 'SX-1-3-T1', requiresNewType: false, coversMissingDomain: true, tradeoff: '若主问法是集合运算，可直接落现有题型；三角函数求值部分靠跨节相关链接或错因记录，不单独占关系。' },
      { id: 'B', label: '主挂 SX-5-2-T1（任意角三角函数定义与求值），集合运算作为相关链接', anchorSecId: 'SX-5-2', anchorTypeId: 'SX-5-2-T1', requiresNewType: false, coversMissingDomain: true, tradeoff: '若主问法是三角求值，可直接落现有题型；集合运算部分作为相关链接。' },
      { id: 'C', label: '跨节综合拆为两条关系/两个学习任务（由 owner 决定是否支持一题多节）', anchorSecId: null, anchorTypeId: null, requiresNewType: false, coversMissingDomain: true, tradeoff: '最忠实反映跨节综合，但需 P-401/P-209 支持一题多关系或多步任务，改动面最大。' }
    ]
  },
  'GK2026-WL-12': {
    recommended: 'B',
    options: [
      { id: 'A', label: '主挂 WL-4-2-T1（实验原理与控制变量）', anchorSecId: 'WL-4-2', anchorTypeId: 'WL-4-2-T1', requiresNewType: false, coversMissingDomain: true, tradeoff: '适合主问法考实验原理/控制变量；今年光电门与图像分析占比更高时不选。' },
      { id: 'B', label: '主挂 WL-4-2-T2（纸带数据处理与图像）', anchorSecId: 'WL-4-2', anchorTypeId: 'WL-4-2-T2', requiresNewType: false, coversMissingDomain: true, tradeoff: '适合主问法考光电门测加速度、图像分析；平衡摩擦细节可挂相关链接。' },
      { id: 'C', label: '主挂 WL-4-2-T3（实验误差与平衡摩擦力）', anchorSecId: 'WL-4-2', anchorTypeId: 'WL-4-2-T3', requiresNewType: false, coversMissingDomain: true, tradeoff: '适合主问法考误差分析/为何平衡摩擦力；与今年图像分析主问法可能不完全一致。' }
    ]
  }
};

const triageBuf = fs.readFileSync(TRIAGE_JSON);
const triage = JSON.parse(triageBuf.toString('utf8'));
const typesBuf = fs.readFileSync(TYPES_JSON);
const types = JSON.parse(typesBuf.toString('utf8'));
const sections = types.sections || {};

const typeName = (id) => {
  for (const sec of Object.values(sections)) for (const t of sec.types || []) if (t.id === id) return t.name;
  return null;
};
const secTitle = (id) => sections[id]?.title || null;

const partials = triage.partialExisting || [];
if (partials.length !== 5) { console.error(`partialExisting 期望 5 条，实际 ${partials.length}`); process.exit(2); }

const rows = partials.map((p) => {
  const cur = CURATED[p.questionId];
  if (!cur) { console.error(`缺人工选项：${p.questionId}`); process.exit(2); }
  const options = cur.options.map((o) => {
    if (o.anchorSecId && !sections[o.anchorSecId]) { console.error(`选项锚点节不存在：${p.questionId} ${o.anchorSecId}`); process.exit(2); }
    if (o.anchorTypeId) {
      const sec = sections[o.anchorSecId];
      if (!sec || !(sec.types || []).some((t) => t.id === o.anchorTypeId)) { console.error(`选项锚点题型不存在：${p.questionId} ${o.anchorTypeId}`); process.exit(2); }
      if (sec.subject && sec.subject !== p.subjectCode) { console.error(`选项锚点学科不符：${p.questionId} ${o.anchorTypeId}`); process.exit(2); }
    }
    return {
      ...o,
      anchorSecTitle: o.anchorSecId ? secTitle(o.anchorSecId) : null,
      anchorTypeName: o.anchorTypeId ? typeName(o.anchorTypeId) : null,
      recommended: o.id === cur.recommended,
      advisory: true,
      writesP401: false,
    };
  });
  return {
    questionId: p.questionId,
    subjectCode: p.subjectCode,
    knowledge: p.knowledge,
    relatedExistingTypes: p.relatedExistingTypes,
    relatedExistingTypeNames: p.relatedExistingTypes.map((id) => ({ id, name: typeName(id) })),
    missingDomain: p.missingDomain,
    note: p.note,
    recommendedOptionId: cur.recommended,
    options,
    ownerDecision: '',
    advisory: true,
    needsOwnerReview: true,
    writesP401: false,
  };
});

const payload = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  needsOwnerReview: true,
  boundary: 'P-200 只读决策支持：为 5 条 PARTIAL_EXISTING 每题列出现有可挂/需扩题型的选项与取舍，推荐仅 advisory；ownerDecision 留空由 P-401 owner 回填；不写 P-401 types.json/question-map.json/content。',
  sourceTriageSha256: sha256(triageBuf),
  sourceTypesSha256: sha256(typesBuf),
  summary: {
    total: rows.length,
    bySubject: rows.reduce((a, r) => { a[r.subjectCode] = (a[r.subjectCode] || 0) + 1; return a; }, {}),
    optionsTotal: rows.reduce((a, r) => a + r.options.length, 0),
    recommended: rows.map((r) => ({ questionId: r.questionId, optionId: r.recommendedOptionId })),
  },
  rows,
};
fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');

const lines = [];
lines.push('# P-401 五题部分可用（PARTIAL_EXISTING）归属决策单');
lines.push('');
lines.push(`- 生成：${payload.generatedAt}；schema：\`${SCHEMA}\`；**P-200 只读建议，不写 P-401**。`);
lines.push(`- 5 条：${rows.map((r) => `${r.questionId}（${r.subjectCode}）`).join('、')}；所有选项 \`advisory=true\`/\`writesP401=false\`，\`ownerDecision\` 留空由 P-401 owner 回填。`);
lines.push(`- 边界：${payload.boundary}`);
lines.push('');
for (const r of rows) {
  lines.push(`## ${r.questionId}（${r.subjectCode}）${r.knowledge}`);
  lines.push('');
  lines.push(`- 已有相关题型：${r.relatedExistingTypeNames.map((x) => `${x.id}「${x.name}」`).join('；')}`);
  lines.push(`- 缺口：${r.missingDomain}`);
  lines.push(`- 分诊说明：${r.note}`);
  lines.push(`- 推荐（advisory）：${r.recommendedOptionId}；ownerDecision：___`);
  lines.push('');
  for (const o of r.options) {
    lines.push(`  - **${o.id}${o.recommended ? '（推荐）' : ''}**：${o.label}${o.anchorTypeId ? `；锚点 ${o.anchorTypeId}「${o.anchorTypeName}」` : ''}${o.requiresNewType ? '；需扩题型' : ''}；覆盖缺口=${o.coversMissingDomain}；取舍：${o.tradeoff}`);
  }
  lines.push('');
}
lines.push('## 使用方式');
lines.push('');
lines.push('- P-401 owner 在 `ownerDecision` 填选项（A/B/C）后，再按对应锚点填写正式 `questionMap` 关系；需扩题型的选项须先在 `types.json` 定义正式节/题型 ID，再落关系。');
lines.push('- 本单不把推荐当裁决；推荐仅按主问法就近原则与缺口覆盖给出，最终由 owner 定。');
lines.push('');
fs.writeFileSync(OUT_MD, lines.join('\n'), 'utf8');

console.log(`WROTE ${path.basename(OUT_JSON)} (${fs.statSync(OUT_JSON).size} bytes) / ${path.basename(OUT_MD)} (${fs.statSync(OUT_MD).size} bytes)`);
console.log(`SNAPSHOT partial=${rows.length} options=${payload.summary.optionsTotal} subjects=${Object.entries(payload.summary.bySubject).map(([k, v]) => k + ':' + v).join('/')} ownerDecision=blank advisory=true writesP401=false`);
