import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const SCHEMA = 'shouzhong/p200/p401-schema-gap-triage/v0.1';
const here = path.dirname(fileURLToPath(import.meta.url));
const P200 = path.resolve(here, '..');
const PT = path.resolve(P200, '..', '..');
const WB = path.resolve(PT, '..', '..');
const WORKLIST = path.join(P200, 'p209-p401-relation-coverage', '20261230-P401补关系工作表-160题.csv');
const TYPES = path.join(WB, 'content', 'learning', 'types.json');
const OUT_JSON = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const OUT_MD = path.join(here, '20261231-P200-P401题关系缺口分诊.md');
const OUT_CSV = path.join(here, '20261231-P200-P401题关系缺口分诊.csv');
const OUT_BUCKETS_CSV = path.join(here, '20261231-P401扩节-题型建议清单.csv');

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const generatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}+08:00`;

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const fileMeta = (p, base) => ({ path: path.relative(base, p).replaceAll('\\', '/'), bytes: fs.statSync(p).size, sha256: sha256(p) });

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  return rows.filter((r) => r.some((v) => v !== ''));
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

const SUBJECTS = ['SX', 'HX', 'SW', 'YW', 'YY', 'WL'];
const SUBJECT_NAMES = { SX: '数学', HX: '化学', SW: '生物', YW: '语文', YY: '英语', WL: '物理' };
const FIT = {
  MAPPABLE_EXISTING: { label: '可直接用现有题型', action: 'P401_FILL_CANDIDATE', desc: '现有 types.json 的节与题型可承载；P-200 给出候选 secId/typeId，仍需 P-401 owner 复核并定 level' },
  PARTIAL_EXISTING: { label: '部分可用', action: 'P401_DECIDE_PRIMARY_OR_EXTEND', desc: '现有节/题型可承载部分内容或跨多节多题型，单条题关系需 owner 定主归属或先扩题型' },
  NEEDS_NEW_SECTION_OR_TYPE: { label: '需扩学科内节/题型', action: 'P401_ADD_SECTION_OR_TYPE_FIRST', desc: '该学科已有节—题型，但现有词表未覆盖该知识域，需先补节或题型' },
  NEEDS_NEW_SUBJECT_SCHEMA: { label: '需整科建节', action: 'P401_CREATE_SUBJECT_SCHEMA_FIRST', desc: 'types.json 无该学科任何节/题型定义，需先建整科节—题型体系' },
};

const MANUAL = {
  'GK2026-HX-02': { fit: 'MAPPABLE_EXISTING', candidateSecId: 'HX-1-1', candidateTypeId: 'HX-1-1-T1', relatedExistingTypes: ['HX-1-1-T1'], missingDomain: '', note: '“无机物与有机物辨析”属物质分类，现有 HX-1-1-T1「物质分类方法（树状与交叉）」可承载；level 由 P-401 owner 定。' },
  'GK2026-HX-05': { fit: 'MAPPABLE_EXISTING', candidateSecId: 'HX-4-2', candidateTypeId: 'HX-4-2-T2', relatedExistingTypes: ['HX-4-2-T2'], missingDomain: '', note: '短周期主族元素推断对应 HX-4-2-T2「元素位置、结构与性质推断」；同节 T1 周期律递变相关但非主问法。' },
  'GK2026-SW-04': { fit: 'MAPPABLE_EXISTING', candidateSecId: 'SW-5-4', candidateTypeId: 'SW-5-4-T1', relatedExistingTypes: ['SW-5-4-T1'], missingDomain: '', note: '“光反应与暗反应的关系”对应 SW-5-4-T1「光合作用的过程与场所」；若整题含呼吸作用综合，owner 可改挂 T3。' },
  'GK2026-SW-07': { fit: 'MAPPABLE_EXISTING', candidateSecId: 'SW-5-1', candidateTypeId: 'SW-5-1-T2', relatedExistingTypes: ['SW-5-1-T2'], missingDomain: '', note: '底物浓度、温度、酶浓度对酶活性的影响对应 SW-5-1-T2「酶的特性与影响因素」；T3 为探究实验，按主问法由 owner 定。' },
  'GK2026-WL-05': { fit: 'MAPPABLE_EXISTING', candidateSecId: 'WL-3-5', candidateTypeId: 'WL-3-5-T1', relatedExistingTypes: ['WL-3-5-T1'], missingDomain: '', note: '圆环套球的弹簧弹力与几何关系落在 WL-3-5「共点力的平衡」；WL-3-1-T2 弹力是相关工具点，主归属取 T1。' },
  'GK2026-HX-03': { fit: 'PARTIAL_EXISTING', candidateSecId: '', candidateTypeId: '', relatedExistingTypes: ['HX-4-1-T1', 'HX-1-2-T2', 'HX-4-3-T1', 'HX-4-3-T2'], missingDomain: '有机化学用语（加聚方程式）与跨节化学用语综合', note: '核素符号、离子方程式、电子式分别有现有题型承接；加聚方程式属有机化学，现无节/题型，整题需 owner 定主归属或扩题型。' },
  'GK2026-HX-07': { fit: 'PARTIAL_EXISTING', candidateSecId: '', candidateTypeId: '', relatedExistingTypes: ['HX-4-3-T3'], missingDomain: '超分子', note: '分子间作用力可由 HX-4-3-T3 承接；超分子属选择性必修内容，现无对应题型。' },
  'GK2026-SX-03': { fit: 'PARTIAL_EXISTING', candidateSecId: '', candidateTypeId: '', relatedExistingTypes: ['SX-1-3-T1', 'SX-5-2-T1'], missingDomain: '无新知识域；集合运算与三角函数求值跨节综合', note: '集合运算对应 SX-1-3-T1，三角函数求值对应 SX-5-2-T1；单条题关系需 owner 定主归属或拆分。' },
  'GK2026-SW-10': { fit: 'PARTIAL_EXISTING', candidateSecId: '', candidateTypeId: '', relatedExistingTypes: ['SW-5-4-T2'], missingDomain: '群落演替与群落生态', note: '光饱和点、净光合速率可由 SW-5-4-T2 承接；群落演替属生态学，现无节/题型。' },
  'GK2026-WL-12': { fit: 'PARTIAL_EXISTING', candidateSecId: '', candidateTypeId: '', relatedExistingTypes: ['WL-4-2-T1', 'WL-4-2-T2', 'WL-4-2-T3'], missingDomain: '无新知识域；WL-4-2 整节三个题型均涉及', note: '光电门测加速度、平衡摩擦、图像分析覆盖 WL-4-2-T1/T2/T3；需 owner 按主问法选定单题型。' },
};

const EXPANSION_BUCKETS = [
  { id: 'SX-B01', subjectCode: 'SX', suggestedSection: '统计与概率（中位数、离散型随机变量期望、分布列与条件概率）', questionIds: ['GK2026-SX-01', 'GK2026-SX-08', 'GK2026-SX-17'] },
  { id: 'SX-B02', subjectCode: 'SX', suggestedSection: '平面向量（基本定理与坐标运算）', questionIds: ['GK2026-SX-02'] },
  { id: 'SX-B03', subjectCode: 'SX', suggestedSection: '导数及其应用（几何意义、切线方程）', questionIds: ['GK2026-SX-04'] },
  { id: 'SX-B04', subjectCode: 'SX', suggestedSection: '圆锥曲线（抛物线、双曲线、椭圆）', questionIds: ['GK2026-SX-05', 'GK2026-SX-12', 'GK2026-SX-18'] },
  { id: 'SX-B05', subjectCode: 'SX', suggestedSection: '数列（等差数列、等比数列、分组与建模）', questionIds: ['GK2026-SX-07', 'GK2026-SX-14'] },
  { id: 'SX-B06', subjectCode: 'SX', suggestedSection: '复数（共轭、模、运算）', questionIds: ['GK2026-SX-09'] },
  { id: 'SX-B07', subjectCode: 'SX', suggestedSection: '立体几何（空间位置关系、线面平行、距离与二面角）', questionIds: ['GK2026-SX-10', 'GK2026-SX-15'] },
  { id: 'SX-B08', subjectCode: 'SX', suggestedSection: '直线与圆（位置关系、弦长与最值）', questionIds: ['GK2026-SX-11'] },
  { id: 'SX-B09', subjectCode: 'SX', suggestedSection: '解三角形（余弦定理与坐标法）', questionIds: ['GK2026-SX-16'] },
  { id: 'HX-B01', subjectCode: 'HX', suggestedSection: '化学与生活（合理饮食与营养物质）', questionIds: ['GK2026-HX-01'] },
  { id: 'HX-B02', subjectCode: 'HX', suggestedSection: '化学实验基本操作与装置评价', questionIds: ['GK2026-HX-04'] },
  { id: 'HX-B03', subjectCode: 'HX', suggestedSection: '晶体结构与性质（晶胞计算）', questionIds: ['GK2026-HX-06'] },
  { id: 'HX-B04', subjectCode: 'HX', suggestedSection: '分子结构与性质（空间结构、杂化、键角、极性）', questionIds: ['GK2026-HX-08'] },
  { id: 'HX-B05', subjectCode: 'HX', suggestedSection: '有机化合物结构与性质、有机实验、有机合成推断', questionIds: ['GK2026-HX-09', 'GK2026-HX-12', 'GK2026-HX-17'] },
  { id: 'HX-B06', subjectCode: 'HX', suggestedSection: '无机物转化与配合物（铜及其化合物、ds 区元素）', questionIds: ['GK2026-HX-10'] },
  { id: 'HX-B07', subjectCode: 'HX', suggestedSection: '化学反应原理（反应热、化学平衡与反应机理）', questionIds: ['GK2026-HX-11', 'GK2026-HX-19'] },
  { id: 'HX-B08', subjectCode: 'HX', suggestedSection: '物质结构与性质综合（事实与结构因素对应）', questionIds: ['GK2026-HX-13'] },
  { id: 'HX-B09', subjectCode: 'HX', suggestedSection: '电化学（光电化学还原、脉冲偏压）', questionIds: ['GK2026-HX-14'] },
  { id: 'HX-B10', subjectCode: 'HX', suggestedSection: '水溶液中的离子平衡（分布系数、电离常数、物料守恒）', questionIds: ['GK2026-HX-15'] },
  { id: 'HX-B11', subjectCode: 'HX', suggestedSection: '化工流程（赤铁矿制备电池级磷酸铁）', questionIds: ['GK2026-HX-16'] },
  { id: 'HX-B12', subjectCode: 'HX', suggestedSection: '实验制备与产率计算（无水三氟甲磺酸镁）', questionIds: ['GK2026-HX-18'] },
  { id: 'SW-B01', subjectCode: 'SW', suggestedSection: '生态工程与绿色低碳生产', questionIds: ['GK2026-SW-01'] },
  { id: 'SW-B02', subjectCode: 'SW', suggestedSection: '细胞间信息交流与细胞信号传导', questionIds: ['GK2026-SW-02', 'GK2026-SW-05'] },
  { id: 'SW-B03', subjectCode: 'SW', suggestedSection: '干细胞分化、类器官与细胞衰老', questionIds: ['GK2026-SW-03', 'GK2026-SW-11'] },
  { id: 'SW-B04', subjectCode: 'SW', suggestedSection: '免疫调节、免疫治疗与植物系统获得性抗性', questionIds: ['GK2026-SW-06', 'GK2026-SW-12', 'GK2026-SW-15'] },
  { id: 'SW-B05', subjectCode: 'SW', suggestedSection: '基因表达调控（转录因子与激素）', questionIds: ['GK2026-SW-08'] },
  { id: 'SW-B06', subjectCode: 'SW', suggestedSection: '遗传规律、变异、遗传筛查与基因定位', questionIds: ['GK2026-SW-09', 'GK2026-SW-14', 'GK2026-SW-17', 'GK2026-SW-19'] },
  { id: 'SW-B07', subjectCode: 'SW', suggestedSection: '群落、种间关系与生态位', questionIds: ['GK2026-SW-13', 'GK2026-SW-20'] },
  { id: 'SW-B08', subjectCode: 'SW', suggestedSection: '神经调节与脑机接口', questionIds: ['GK2026-SW-16'] },
  { id: 'SW-B09', subjectCode: 'SW', suggestedSection: '基因工程与基因编辑（PCR、限制酶、碱基编辑）', questionIds: ['GK2026-SW-18', 'GK2026-SW-22'] },
  { id: 'SW-B10', subjectCode: 'SW', suggestedSection: '植物逆境响应与磷吸收调控（泛素连接酶 Ubl）', questionIds: ['GK2026-SW-21'] },
  { id: 'WL-B01', subjectCode: 'WL', suggestedSection: '原子核与核反应（核反应方程配平）', questionIds: ['GK2026-WL-01'] },
  { id: 'WL-B02', subjectCode: 'WL', suggestedSection: '光电效应与量子初步', questionIds: ['GK2026-WL-02'] },
  { id: 'WL-B03', subjectCode: 'WL', suggestedSection: '热学（理想气体状态方程与分子动理论）', questionIds: ['GK2026-WL-03'] },
  { id: 'WL-B04', subjectCode: 'WL', suggestedSection: '静电场（场强、电势、电势能、带电粒子加速）', questionIds: ['GK2026-WL-04', 'GK2026-WL-14'] },
  { id: 'WL-B05', subjectCode: 'WL', suggestedSection: '万有引力与天体运动（开普勒第三定律）', questionIds: ['GK2026-WL-06'] },
  { id: 'WL-B06', subjectCode: 'WL', suggestedSection: '交变电流与理想变压器', questionIds: ['GK2026-WL-08'] },
  { id: 'WL-B07', subjectCode: 'WL', suggestedSection: '圆周运动（竖直圆环、向心力与机械能）', questionIds: ['GK2026-WL-09'] },
  { id: 'WL-B08', subjectCode: 'WL', suggestedSection: '平抛与斜抛运动（包络与最小速率）', questionIds: ['GK2026-WL-10'] },
  { id: 'WL-B09', subjectCode: 'WL', suggestedSection: '电学实验（电阻率测量、图像与误差）', questionIds: ['GK2026-WL-11'] },
  { id: 'WL-B10', subjectCode: 'WL', suggestedSection: '机械波（传播方向、波长周期、振动时间）', questionIds: ['GK2026-WL-13'] },
  { id: 'WL-B11', subjectCode: 'WL', suggestedSection: '动量与能量（弹性正碰、斜面往返、多次碰撞）', questionIds: ['GK2026-WL-15'] },
  { id: 'YW-B01', subjectCode: 'YW', allOfSubject: 'NEEDS_NEW_SUBJECT_SCHEMA', suggestedSection: '语文整科节—题型体系（先建学科 schema）' },
  { id: 'YY-B01', subjectCode: 'YY', allOfSubject: 'NEEDS_NEW_SUBJECT_SCHEMA', suggestedSection: '英语整科节—题型体系（先建学科 schema）' },
];

const types = readJson(TYPES);
const wsRows = parseCsv(fs.readFileSync(WORKLIST, 'utf8').replace(/^\uFEFF/, ''));
const header = wsRows[0];
const requiredCols = ['questionId', 'subjectCode', 'knowledge', 'cardId', 'questionType', 'sourceVersion', 'p401Status', 'candidateSecId', 'candidateTypeId', 'candidateLevel'];
for (const c of requiredCols) if (!header.includes(c)) throw new Error(`E_WORKLIST_COLUMN_MISSING ${c}`);
const col = Object.fromEntries(header.map((h, i) => [h, i]));
const worklist = wsRows.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
if (worklist.length !== 160) throw new Error(`E_WORKLIST_TOTAL ${worklist.length} != 160`);
const ids = new Set();
for (const w of worklist) {
  if (ids.has(w.questionId)) throw new Error(`E_WORKLIST_DUP ${w.questionId}`);
  ids.add(w.questionId);
  if (w.candidateSecId || w.candidateTypeId || w.candidateLevel) throw new Error(`E_WORKLIST_CANDIDATE_NOT_BLANK ${w.questionId}`);
}

const sectionsById = new Map();
const typeToSection = new Map();
const bySubjectSchema = {};
for (const code of SUBJECTS) bySubjectSchema[code] = { subjectCode: code, subjectName: SUBJECT_NAMES[code], sectionCount: 0, typeCount: 0, sectionIds: [] };
for (const [secId, s] of Object.entries(types.sections || {})) {
  if (!sectionsById.has(secId)) sectionsById.set(secId, s);
  if (!bySubjectSchema[s.subject]) bySubjectSchema[s.subject] = { subjectCode: s.subject, subjectName: SUBJECT_NAMES[s.subject] || s.subject, sectionCount: 0, typeCount: 0, sectionIds: [] };
  bySubjectSchema[s.subject].sectionCount++;
  bySubjectSchema[s.subject].sectionIds.push(secId);
  for (const t of s.types || []) {
    typeToSection.set(t.id, { secId, subject: s.subject });
    bySubjectSchema[s.subject].typeCount++;
  }
}
for (const s of Object.values(bySubjectSchema)) s.sectionIds.sort();

function validateSecType(secId, typeId, subjectCode, qid) {
  const sec = sectionsById.get(secId);
  if (!sec) throw new Error(`E_TYPE_NOT_FOUND ${qid} secId=${secId}`);
  if (sec.subject !== subjectCode) throw new Error(`E_TYPE_SUBJECT_MISMATCH ${qid} ${subjectCode} != ${sec.subject}`);
  const t = (sec.types || []).find((x) => x.id === typeId);
  if (!t) throw new Error(`E_TYPE_NOT_IN_SECTION ${qid} ${typeId} @ ${secId}`);
  return t;
}

for (const [qid, m] of Object.entries(MANUAL)) {
  if (!ids.has(qid)) throw new Error(`E_MANUAL_UNKNOWN ${qid}`);
  if (!FIT[m.fit]) throw new Error(`E_FIT_UNKNOWN ${qid} ${m.fit}`);
  if (worklist.find((w) => w.questionId === qid).subjectCode === 'YW' || worklist.find((w) => w.questionId === qid).subjectCode === 'YY') throw new Error(`E_MANUAL_SUBJECT_CONFLICT ${qid}`);
}

const rows = worklist.map((w) => {
  const subj = w.subjectCode;
  const m = MANUAL[w.questionId];
  let fit;
  let candidateSecId = '';
  let candidateTypeId = '';
  let relatedExistingTypes = [];
  let missingDomain = '';
  let note = '';
  if (m) {
    fit = m.fit;
    candidateSecId = m.candidateSecId || '';
    candidateTypeId = m.candidateTypeId || '';
    relatedExistingTypes = (m.relatedExistingTypes || []).slice();
    missingDomain = m.missingDomain || '';
    note = m.note || '';
  } else if (subj === 'YW' || subj === 'YY') {
    fit = 'NEEDS_NEW_SUBJECT_SCHEMA';
    missingDomain = `${SUBJECT_NAMES[subj]}整科节—题型定义`;
    note = 'types.json 无该学科任何节/题型定义，需先建学科节—题型体系（P-200 只读初判，需 P-401 owner 复核）。';
  } else {
    fit = 'NEEDS_NEW_SECTION_OR_TYPE';
    missingDomain = w.knowledge;
    note = '现有 types.json 无对应知识域节/题型（P-200 只读初判，需 P-401 owner 复核）。';
  }
  if (fit === 'MAPPABLE_EXISTING') {
    validateSecType(candidateSecId, candidateTypeId, subj, w.questionId);
    if (!relatedExistingTypes.includes(candidateTypeId)) throw new Error(`E_RELATED_MISSING_CANDIDATE ${w.questionId}`);
  } else if (fit === 'PARTIAL_EXISTING') {
    if (candidateSecId || candidateTypeId) throw new Error(`E_PARTIAL_HAS_CANDIDATE ${w.questionId}`);
    if (!relatedExistingTypes.length) throw new Error(`E_PARTIAL_NO_RELATED ${w.questionId}`);
  } else if (relatedExistingTypes.length || candidateSecId || candidateTypeId) {
    throw new Error(`E_NEEDS_NEW_HAS_EXISTING_REF ${w.questionId}`);
  }
  for (const tid of relatedExistingTypes) {
    const loc = typeToSection.get(tid);
    if (!loc) throw new Error(`E_RELATED_TYPE_NOT_FOUND ${w.questionId} ${tid}`);
    if (loc.subject !== subj) throw new Error(`E_RELATED_SUBJECT_MISMATCH ${w.questionId} ${tid}`);
  }
  return {
    questionId: w.questionId,
    subjectCode: subj,
    subjectName: SUBJECT_NAMES[subj],
    knowledge: w.knowledge,
    cardId: w.cardId,
    questionType: w.questionType,
    sourceVersion: w.sourceVersion,
    p401Status: w.p401Status,
    fit,
    fitLabel: FIT[fit].label,
    action: FIT[fit].action,
    candidateSecId,
    candidateTypeId,
    relatedExistingTypes,
    missingDomain,
    note,
    advisory: true,
    needsOwnerReview: true,
    writesP401: false,
    ownerDecision: '',
  };
});

const byFit = Object.fromEntries(Object.keys(FIT).map((k) => [k, 0]));
const bySubject = {};
for (const code of SUBJECTS) bySubject[code] = { subjectCode: code, subjectName: SUBJECT_NAMES[code], total: 0, MAPPABLE_EXISTING: 0, PARTIAL_EXISTING: 0, NEEDS_NEW_SECTION_OR_TYPE: 0, NEEDS_NEW_SUBJECT_SCHEMA: 0 };
for (const r of rows) {
  byFit[r.fit]++;
  const s = bySubject[r.subjectCode];
  if (!s) throw new Error(`E_UNKNOWN_SUBJECT ${r.subjectCode}`);
  s.total++;
  s[r.fit]++;
}
const mappableRows = rows.filter((r) => r.fit === 'MAPPABLE_EXISTING');
const partialRows = rows.filter((r) => r.fit === 'PARTIAL_EXISTING');
const needsNewRows = rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE');
const needsSubjectRows = rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA');
if (rows.length !== 160 || byFit.MAPPABLE_EXISTING !== 5 || byFit.PARTIAL_EXISTING !== 5 || byFit.NEEDS_NEW_SECTION_OR_TYPE !== 61 || byFit.NEEDS_NEW_SUBJECT_SCHEMA !== 89) {
  throw new Error(`E_SUMMARY_UNEXPECTED ${JSON.stringify(byFit)}`);
}
const pct = (n) => `${((n / rows.length) * 100).toFixed(2)}%`;
const summary = {
  total: rows.length,
  byFit,
  bySubject,
  mappableCount: mappableRows.length,
  partialCount: partialRows.length,
  needsNewSectionOrTypeCount: needsNewRows.length,
  needsNewSubjectSchemaCount: needsSubjectRows.length,
  directCoverage: `${mappableRows.length}/${rows.length} (${pct(mappableRows.length)})`,
  notDirectlyMappable: `${rows.length - mappableRows.length}/${rows.length} (${pct(rows.length - mappableRows.length)})`,
  requiresSchemaWork: `${needsNewRows.length + needsSubjectRows.length}/${rows.length} (${pct(needsNewRows.length + needsSubjectRows.length)})`,
  verdict: `P-401 现有 types.json 只可直接承载 ${mappableRows.length}/${rows.length} 题；另有 ${partialRows.length} 题部分可用；${needsNewRows.length + needsSubjectRows.length}/160 题（${pct(needsNewRows.length + needsSubjectRows.length)}）在现有节—题型词表下无法落关系，P-401 补关系的首要前置是扩节—题型 schema，而非继续等待 160 题工作表逐行填写。`,
};

const expansionRows = [];
const bucketSeen = new Set();
for (const b of EXPANSION_BUCKETS) {
  if (!SUBJECTS.includes(b.subjectCode)) throw new Error(`E_BUCKET_SUBJECT ${b.id}`);
  if (expansionRows.some((x) => x.bucketId === b.id)) throw new Error(`E_BUCKET_DUP ${b.id}`);
  const sourceFit = b.allOfSubject || 'NEEDS_NEW_SECTION_OR_TYPE';
  const ids = b.allOfSubject ? rows.filter((r) => r.fit === b.allOfSubject && r.subjectCode === b.subjectCode).map((r) => r.questionId) : (b.questionIds || []).slice();
  if (!ids.length) throw new Error(`E_BUCKET_EMPTY ${b.id}`);
  const qrows = ids.map((id) => {
    const r = rows.find((x) => x.questionId === id);
    if (!r) throw new Error(`E_BUCKET_QUESTION_UNKNOWN ${b.id} ${id}`);
    if (r.subjectCode !== b.subjectCode) throw new Error(`E_BUCKET_SUBJECT_MISMATCH ${b.id} ${id}`);
    if (r.fit !== sourceFit) throw new Error(`E_BUCKET_FIT_MISMATCH ${b.id} ${id} ${r.fit}`);
    if (bucketSeen.has(id)) throw new Error(`E_BUCKET_QUESTION_DUP ${b.id} ${id}`);
    bucketSeen.add(id);
    return r;
  });
  expansionRows.push({ bucketId: b.id, subjectCode: b.subjectCode, subjectName: SUBJECT_NAMES[b.subjectCode], suggestedSection: b.suggestedSection, sourceFit, count: qrows.length, questionIds: qrows.map((r) => r.questionId), knowledges: qrows.map((r) => `${r.questionId}：${r.knowledge}`) });
}
const expectedBucketIds = new Set(rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE' || r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA').map((r) => r.questionId));
if (bucketSeen.size !== expectedBucketIds.size || [...expectedBucketIds].some((id) => !bucketSeen.has(id))) throw new Error(`E_BUCKET_COVERAGE ${bucketSeen.size} != ${expectedBucketIds.size}`);
const bucketBySubject = {};
for (const code of SUBJECTS) {
  const arr = expansionRows.filter((b) => b.subjectCode === code);
  bucketBySubject[code] = { bucketCount: arr.length, questionCount: arr.reduce((n, b) => n + b.count, 0) };
}
if (expansionRows.length !== 44 || bucketSeen.size !== 150) throw new Error(`E_BUCKET_SUMMARY ${expansionRows.length}/${bucketSeen.size}`);
const expansionBuckets = { totalBuckets: expansionRows.length, coveredQuestions: bucketSeen.size, bySubject: bucketBySubject, rows: expansionRows };

const totalSections = Object.keys(types.sections || {}).length;
const totalTypes = Array.from(typeToSection.keys()).length;
const payload = {
  schema: SCHEMA,
  generatedAt,
  advisoryOnly: true,
  writesP401: false,
  boundary: 'P-200 只读分诊建议：不修改 P-401 content/learning/types.json 或 question-map.json，不生成正式题关系；candidateSecId/candidateTypeId 仅为建议，ownerDecision 由 P-401 owner 复核填写。',
  sources: {
    worklist: fileMeta(WORKLIST, PT),
    types: { path: path.relative(WB, TYPES).replaceAll('\\', '/'), bytes: fs.statSync(TYPES).size, sha256: sha256(TYPES), sections: totalSections, types: totalTypes, aliasSubjects: Object.keys(types.aliases || {}).sort() },
  },
  existingSchema: {
    totalSections,
    totalTypes,
    bySubject: bySubjectSchema,
    note: types.note || '',
  },
  summary,
  mappableCandidates: mappableRows.map((r) => ({ questionId: r.questionId, subjectCode: r.subjectCode, knowledge: r.knowledge, candidateSecId: r.candidateSecId, candidateTypeId: r.candidateTypeId, note: r.note })),
  partialExisting: partialRows.map((r) => ({ questionId: r.questionId, subjectCode: r.subjectCode, knowledge: r.knowledge, relatedExistingTypes: r.relatedExistingTypes, missingDomain: r.missingDomain, note: r.note })),
  expansionBuckets,
  rows,
};

function buildMd() {
  const lines = [];
  lines.push('# P-200 → P-401 题关系缺口分诊（160 题）v0.1');
  lines.push('');
  lines.push(`- 生成时间：${generatedAt}`);
  lines.push('- 性质：P-200 只读分诊建议，不改 P-401、不生成正式题关系；所有行 `advisory=true`、`needsOwnerReview=true`、`writesP401=false`。');
  lines.push('');
  lines.push('## 结论先行');
  lines.push('');
  lines.push(`- ${summary.verdict}`);
  lines.push(`- 覆盖口径：现有词表可直接承载 ${summary.directCoverage}；非直接可映射 ${summary.notDirectlyMappable}；需先做节—题型 schema 工作 ${summary.requiresSchemaWork}。`);
  lines.push(`- 分诊对象：160 题待补关系工作表（数学 19 题中除 3 条 active 外的 SX 16，化学 19，生物 22，语文 22，英语 67，物理 14）。`);
  lines.push(`- 现有 P-401 节—题型底数：${totalSections} 节 / ${totalTypes} 题型；语文、英语为 0 节；生物仅 3 节（细胞多样性、酶、光合作用）。`);
  lines.push('');
  lines.push('## 分诊口径');
  lines.push('');
  lines.push('| 分诊类 | 含义 | 题数 | 占比 |');
  lines.push('| --- | --- | ---: | ---: |');
  for (const k of ['MAPPABLE_EXISTING', 'PARTIAL_EXISTING', 'NEEDS_NEW_SECTION_OR_TYPE', 'NEEDS_NEW_SUBJECT_SCHEMA']) {
    lines.push(`| \`${k}\`（${FIT[k].label}） | ${FIT[k].desc} | ${byFit[k]} | ${pct(byFit[k])} |`);
  }
  lines.push('');
  lines.push('## 按科分布');
  lines.push('');
  lines.push('| 科目 | 待补 | 可直接用现有题型 | 部分可用 | 需扩学科内节/题型 | 需整科建节 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: |');
  for (const code of SUBJECTS) {
    const s = bySubject[code];
    lines.push(`| ${code} ${s.subjectName} | ${s.total} | ${s.MAPPABLE_EXISTING} | ${s.PARTIAL_EXISTING} | ${s.NEEDS_NEW_SECTION_OR_TYPE} | ${s.NEEDS_NEW_SUBJECT_SCHEMA} |`);
  }
  lines.push(`| 合计 | ${summary.total} | ${byFit.MAPPABLE_EXISTING} | ${byFit.PARTIAL_EXISTING} | ${byFit.NEEDS_NEW_SECTION_OR_TYPE} | ${byFit.NEEDS_NEW_SUBJECT_SCHEMA} |`);
  lines.push('');
  lines.push('## 可直接用现有题型的 5 题（建议，待 P-401 owner 复核）');
  lines.push('');
  lines.push('| 题号 | 知识 | 候选 secId | 候选 typeId | 说明 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const r of mappableRows) lines.push(`| ${r.questionId} | ${r.knowledge} | ${r.candidateSecId} | ${r.candidateTypeId} | ${r.note} |`);
  lines.push('');
  lines.push('## 部分可用的 5 题（需 owner 定主归属或扩题型）');
  lines.push('');
  lines.push('| 题号 | 知识 | 相关现有题型 | 缺口 | 说明 |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const r of partialRows) lines.push(`| ${r.questionId} | ${r.knowledge} | ${r.relatedExistingTypes.join('<br>')} | ${r.missingDomain} | ${r.note} |`);
  lines.push('');
  lines.push('## 61 题需在现有学科内扩节/题型');
  lines.push('');
  for (const code of ['SX', 'HX', 'SW', 'WL']) {
    const arr = needsNewRows.filter((r) => r.subjectCode === code);
    if (!arr.length) continue;
    lines.push(`### ${code} ${SUBJECT_NAMES[code]}（${arr.length} 题）`);
    lines.push('');
    for (const r of arr) lines.push(`- ${r.questionId}：${r.knowledge}`);
    lines.push('');
  }
  lines.push('## 89 题需整科建节');
  lines.push('');
  lines.push(`- 语文 YW：${bySubject.YW.NEEDS_NEW_SUBJECT_SCHEMA} 题；英语 YY：${bySubject.YY.NEEDS_NEW_SUBJECT_SCHEMA} 题；types.json 均无任何节/题型定义，需 P-401 先建整科节—题型体系。`);
  lines.push('');
  lines.push('## 150 题扩节—题型建议清单（44 桶，按知识域）');
  lines.push('');
  lines.push(`- 61 题「需扩学科内节/题型」+ 89 题「需整科建节」= **${expansionBuckets.coveredQuestions} 题**，分 ${expansionBuckets.totalBuckets} 桶；可直接用 5 题与部分可用 5 题不入桶（共 10 题）。`);
  lines.push('- 桶内建议节/题型名为 P-200 只读归并建议，不是 P-401 正式节名/题型名；分桶只用于减少 P-401 owner 的建表颗粒度，具体节—题型设计由 P-401 owner 决定。');
  lines.push('');
  for (const code of ['SX', 'HX', 'SW', 'WL', 'YW', 'YY']) {
    const arr = expansionRows.filter((b) => b.subjectCode === code);
    lines.push(`### ${code} ${SUBJECT_NAMES[code]}（${arr.length} 桶 / ${bucketBySubject[code].questionCount} 题）`);
    lines.push('');
    lines.push('| 桶 | 建议节/题型域 | 题数 | 题号 |');
    lines.push('| --- | --- | ---: | --- |');
    for (const b of arr) {
      const idText = b.count > 20 ? `${b.questionIds[0]} … ${b.questionIds[b.questionIds.length - 1]}（全部 ${b.count} 题见 CSV）` : b.questionIds.join('、');
      lines.push(`| ${b.bucketId} | ${b.suggestedSection} | ${b.count} | ${idText} |`);
    }
    lines.push('');
  }
  lines.push('## 现有 P-401 节—题型底数');
  lines.push('');
  lines.push('| 科目 | 节数 | 题型数 | aliases 顶层键 |');
  lines.push('| --- | ---: | ---: | --- |');
  for (const code of SUBJECTS) {
    const s = bySubjectSchema[code];
    lines.push(`| ${code} ${s.subjectName} | ${s.sectionCount} | ${s.typeCount} | ${(types.aliases || {})[code] ? '有' : '无'} |`);
  }
  lines.push(`| 合计 | ${totalSections} | ${totalTypes} | ${Object.keys(types.aliases || {}).join('、') || '无'} |`);
  lines.push('');
  lines.push('## 边界与下一步');
  lines.push('');
  lines.push('- 本分诊只回答“现有 P-401 词表能否承载”，不替代 P-401 正式节—题型设计，也不构成 `question-map.json` 的映射依据。');
  lines.push('- 建议 P-401 owner 先处理 5 题可直接填候选（`GK2026-HX-02`、`GK2026-HX-05`、`GK2026-SW-04`、`GK2026-SW-07`、`GK2026-WL-05`），再决定 5 题部分可用题的主归属/扩题型；其余 150 题按“先扩节—题型、再填关系”顺序推进，其中 89 题需先建整科 schema。');
  lines.push('- 工作表 `20261230-P401补关系工作表-160题.csv` 未被修改；本分诊 CSV 另带 `ownerDecision` 空白列供 P-401 owner 回填，不写回正式表。');
  lines.push('');
  lines.push('## 产物与验证');
  lines.push('');
  lines.push('- 数据：`20261231-P200-P401题关系缺口分诊.json`；人读版：`20261231-P200-P401题关系缺口分诊.md`；可回填表：`20261231-P200-P401题关系缺口分诊.csv`；扩节分桶表：`20261231-P401扩节-题型建议清单.csv`（44 桶 / 150 题）。');
  lines.push('- 校验：`node check-p200-p401-schema-gap-triage.mjs`。');
  return lines.join('\n');
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

fs.writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2) + '\n', 'utf8');
fs.writeFileSync(OUT_MD, buildMd() + '\n', 'utf8');
const outHeader = ['questionId', 'subjectCode', 'subjectName', 'knowledge', 'cardId', 'questionType', 'fit', 'fitLabel', 'action', 'candidateSecId', 'candidateTypeId', 'relatedExistingTypes', 'missingDomain', 'note', 'ownerDecision'];
const outLines = [outHeader.join(',')];
for (const r of rows) {
  outLines.push([
    r.questionId, r.subjectCode, r.subjectName, r.knowledge, r.cardId, r.questionType, r.fit, r.fitLabel, r.action,
    r.candidateSecId, r.candidateTypeId, r.relatedExistingTypes.join(';'), r.missingDomain, r.note, r.ownerDecision,
  ].map(csvCell).join(','));
}
fs.writeFileSync(OUT_CSV, '\uFEFF' + outLines.join('\r\n') + '\r\n', 'utf8');
const bucketHeader = ['bucketId', 'subjectCode', 'subjectName', 'suggestedSection', 'sourceFit', 'count', 'questionIds', 'knowledges'];
const bucketLines = [bucketHeader.join(',')];
for (const b of expansionRows) {
  bucketLines.push([b.bucketId, b.subjectCode, b.subjectName, b.suggestedSection, b.sourceFit, b.count, b.questionIds.join(';'), b.knowledges.join('；')].map(csvCell).join(','));
}
fs.writeFileSync(OUT_BUCKETS_CSV, '\uFEFF' + bucketLines.join('\r\n') + '\r\n', 'utf8');

console.log(`TRIAGE total=${summary.total} mappable=${byFit.MAPPABLE_EXISTING} partial=${byFit.PARTIAL_EXISTING} needsNew=${byFit.NEEDS_NEW_SECTION_OR_TYPE} needsSubject=${byFit.NEEDS_NEW_SUBJECT_SCHEMA}`);
console.log(`WROTE ${OUT_JSON} ${fs.statSync(OUT_JSON).size}B sha256=${sha256(OUT_JSON)}`);
console.log(`WROTE ${OUT_MD} ${fs.statSync(OUT_MD).size}B sha256=${sha256(OUT_MD)}`);
console.log(`WROTE ${OUT_CSV} ${fs.statSync(OUT_CSV).size}B sha256=${sha256(OUT_CSV)}`);
console.log(`WROTE ${OUT_BUCKETS_CSV} ${fs.statSync(OUT_BUCKETS_CSV).size}B sha256=${sha256(OUT_BUCKETS_CSV)}`);
