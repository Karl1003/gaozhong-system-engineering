import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const JSONF = path.join(here, '20261231-P401五题部分可用-归属决策单.json');
const MD = path.join(here, '20261231-P401五题部分可用-归属决策单.md');
const TRIAGE = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES = path.join(root, 'content/learning/types.json');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0; let total = 0;
const check = (name, cond, detail = '') => {
  total += 1;
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`);
};

const raw = fs.readFileSync(JSONF, 'utf8');
const j = JSON.parse(raw);
const md = fs.readFileSync(MD, 'utf8');
const triageBuf = fs.readFileSync(TRIAGE);
const typesBuf = fs.readFileSync(TYPES);
const triage = JSON.parse(triageBuf.toString('utf8'));
const types = JSON.parse(typesBuf.toString('utf8'));
const sections = types.sections || {};
const liveTypes = new Map();
for (const [sid, sec] of Object.entries(sections)) for (const t of sec.types || []) liveTypes.set(t.id, { sid, name: t.name, subject: sec.subject });

check('schema v0.1 + advisory=true + writesP401=false + needsOwnerReview=true + boundary', j.schema === 'shouzhong/p200/p401-partial-decision-sheet/v0.1' && j.advisory === true && j.writesP401 === false && j.needsOwnerReview === true && /不写 P-401/.test(j.boundary || ''), j.schema);
check('generatedAt 为 ISO 时间', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(j.generatedAt || ''), j.generatedAt);
const rows = j.rows || [];
const expectedIds = ['GK2026-HX-03', 'GK2026-HX-07', 'GK2026-SW-10', 'GK2026-SX-03', 'GK2026-WL-12'];
check('5 行且题号与分诊 PARTIAL_EXISTING 完全一致', rows.length === 5 && JSON.stringify(rows.map((r) => r.questionId)) === JSON.stringify(expectedIds) && JSON.stringify(triage.partialExisting.map((x) => x.questionId)) === JSON.stringify(expectedIds), JSON.stringify(rows.map((r) => r.questionId)));
check('summary：5 行/13 选项/按科 HX 2、SW 1、SX 1、WL 1', j.summary.total === 5 && j.summary.optionsTotal === 13 && JSON.stringify(j.summary.bySubject) === JSON.stringify({ HX: 2, SW: 1, SX: 1, WL: 1 }), JSON.stringify(j.summary));
check('每行 ownerDecision 留空 + advisory/needsOwnerReview=true + writesP401=false', rows.every((r) => r.ownerDecision === '' && r.advisory === true && r.needsOwnerReview === true && r.writesP401 === false), JSON.stringify(rows.map((r) => r.ownerDecision)));
check('推荐题号：HX-03 A / HX-07 A / SW-10 A / SX-03 A / WL-12 B，且每行推荐选项唯一', JSON.stringify(rows.map((r) => [r.questionId, r.recommendedOptionId])) === JSON.stringify([['GK2026-HX-03', 'A'], ['GK2026-HX-07', 'A'], ['GK2026-SW-10', 'A'], ['GK2026-SX-03', 'A'], ['GK2026-WL-12', 'B']]) && rows.every((r) => r.options.filter((o) => o.recommended).length === 1 && r.options.find((o) => o.recommended).id === r.recommendedOptionId), JSON.stringify(rows.map((r) => [r.recommendedOptionId, r.options.filter((o) => o.recommended).map((o) => o.id)])));
check('选项数按题：HX-03 3 / HX-07 2 / SW-10 2 / SX-03 3 / WL-12 3', JSON.stringify(rows.map((r) => r.options.length)) === JSON.stringify([3, 2, 2, 3, 3]), JSON.stringify(rows.map((r) => r.options.length)));
const anchorBad = [];
for (const r of rows) for (const o of r.options) {
  if (o.anchorSecId && !sections[o.anchorSecId]) anchorBad.push(`${r.questionId}:${o.id}:sec`);
  if (o.anchorTypeId) {
    const t = liveTypes.get(o.anchorTypeId);
    if (!t || t.sid !== o.anchorSecId || (sections[o.anchorSecId].subject && sections[o.anchorSecId].subject !== r.subjectCode)) anchorBad.push(`${r.questionId}:${o.id}:type`);
    if (t && o.anchorTypeName !== t.name) anchorBad.push(`${r.questionId}:${o.id}:name`);
  }
  if (o.anchorSecId && o.anchorSecTitle !== sections[o.anchorSecId].title) anchorBad.push(`${r.questionId}:${o.id}:title`);
  if (o.requiresNewType && o.anchorTypeId) anchorBad.push(`${r.questionId}:${o.id}:newtype-with-id`);
  if (o.label.includes('DRAFT-')) anchorBad.push(`${r.questionId}:${o.id}:draft-id`);
}
check('全部选项锚点 secId/typeId 存在于 live types.json、学科匹配、题型名与节名回填准确、新题型不带正式 ID', anchorBad.length === 0, JSON.stringify(anchorBad));
const relBad = rows.filter((r) => !Array.isArray(r.relatedExistingTypes) || r.relatedExistingTypes.length === 0 || r.relatedExistingTypes.some((id) => !liveTypes.has(id) || (sections[liveTypes.get(id).sid].subject && sections[liveTypes.get(id).sid].subject !== r.subjectCode)) || r.relatedExistingTypeNames.some((x) => !liveTypes.has(x.id) || liveTypes.get(x.id).name !== x.name));
check('relatedExistingTypes/Name 全部存在且学科匹配（HX-03 4 个，其余 1/1/2/3）', relBad.length === 0 && JSON.stringify(rows.map((r) => r.relatedExistingTypes.length)) === JSON.stringify([4, 1, 1, 2, 3]), JSON.stringify(rows.map((r) => r.relatedExistingTypes)));
check('源哈希与 live 一致：分诊 JSON + types.json', j.sourceTriageSha256 === sha256(triageBuf) && j.sourceTypesSha256 === sha256(typesBuf), JSON.stringify({ t: j.sourceTriageSha256, y: j.sourceTypesSha256 }));
check('MD 含 5 题逐题段、5 个「推荐（advisory）」与 5 处 ownerDecision、声明不写 P-401', expectedIds.every((id) => md.includes(`## ${id}`)) && (md.match(/推荐（advisory）/g) || []).length === 5 && (md.match(/ownerDecision：___/g) || []).length === 5 && md.includes('不写 P-401') && md.includes('本单不把推荐当裁决'), String((md.match(/推荐（advisory）/g) || []).length));
check('MD 选项数与 JSON 13 一致（每个选项 A/B/C 至少出现）', (md.match(/^\s+- \*\*[ABC]（?/gm) || []).length === 13 && md.includes('**A（推荐）**') && md.includes('**B（推荐）**'), String((md.match(/^\s+- \*\*[ABC]（?/gm) || []).length));

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
