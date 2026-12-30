import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const JSONF = path.join(here, '20261231-P401扩节schema草案.json');
const MD = path.join(here, '20261231-P401扩节schema草案.md');
const TRIAGE = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const TYPES = path.join(root, 'content/learning/types.json');
const QM = path.join(root, 'content/learning/question-map.json');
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
const qmBuf = fs.readFileSync(QM);
const triage = JSON.parse(triageBuf.toString('utf8'));
const types = JSON.parse(typesBuf.toString('utf8'));

const liveSecIds = Object.keys(types.sections || {});
const liveTypeIds = new Set();
for (const s of Object.values(types.sections || {})) for (const t of s.types || []) liveTypeIds.add(t.id);
const liveBaseSec = liveSecIds.length;
const liveBaseTypes = liveTypeIds.size;

const draft = j.draftSections || [];
const whole = j.wholeSubjectPrograms || [];
const s = j.summary || {};

check('schema v0.1 + advisory=true + writesP401=false + needsOwnerReview=true + boundary', j.schema === 'shouzhong/p200/p401-expansion-schema-draft/v0.1' && j.advisory === true && j.writesP401 === false && j.needsOwnerReview === true && /DRAFT-/.test(j.boundary || '') && /不写入 P-401/.test(j.boundary || ''), j.schema);
check('generatedAt 为 ISO 时间', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(j.generatedAt || ''), j.generatedAt);
check('草案 42 节 + 整科设计包 2 个', draft.length === 42 && whole.length === 2, `${draft.length}/${whole.length}`);
check('底数与 live types.json 一致（现有节/题型）+ 合并后 = 底数+42', s.baseSections === liveBaseSec && s.baseTypes === liveBaseTypes && s.afterDraftSections === liveBaseSec + 42 && s.afterDraftTypes === liveBaseTypes + 42, JSON.stringify({ baseSec: s.baseSections, liveBaseSec, baseTypes: s.baseTypes, liveBaseTypes, afterSec: s.afterDraftSections, afterTypes: s.afterDraftTypes }));
check('42 个草案节/题型 ID 唯一、均 DRAFT- 前缀且不与 live types.json 冲突', new Set(draft.map((d) => d.draftSecId)).size === 42 && new Set(draft.map((d) => d.draftTypeId)).size === 42 && draft.every((d) => /^DRAFT-[A-Z]{2}-B\d{2}$/.test(d.draftSecId) && d.draftTypeId === `${d.draftSecId}-T1`) && draft.every((d) => !liveSecIds.includes(d.draftSecId) && !liveTypeIds.has(d.draftTypeId)), 'id check');
check('每条草案含建议节名/题型名/题号/知识域/状态 draft-proposal/advisory/writesP401=false', draft.every((d) => d.suggestedSection && d.typeName === '主题型草案（待 P-401 owner 定义）' && Array.isArray(d.questionIds) && d.questionIds.length === d.questionCount && d.knowledges.length === d.questionCount && d.status === 'draft-proposal' && d.advisory === true && d.writesP401 === false), 'record fields');

const bySubj = {};
for (const d of draft) {
  bySubj[d.subjectCode] = bySubj[d.subjectCode] || { sections: 0, questions: 0 };
  bySubj[d.subjectCode].sections += 1;
  bySubj[d.subjectCode].questions += d.questionCount;
}
check('按科草案节/题数：SX 9/15、HX 12/15、SW 10/19、WL 11/12；YW/YY 0', JSON.stringify(bySubj) === JSON.stringify({ SX: { sections: 9, questions: 15 }, HX: { sections: 12, questions: 15 }, SW: { sections: 10, questions: 19 }, WL: { sections: 11, questions: 12 } }), JSON.stringify(bySubj));

const draftQ = draft.flatMap((d) => d.questionIds);
const wholeQ = whole.flatMap((p) => p.questionIds);
const needNew = triage.rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE').map((r) => r.questionId);
const needWhole = triage.rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA').map((r) => r.questionId);
const direct = triage.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').map((r) => r.questionId);
const partial = triage.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => r.questionId);
const sameSet = (a, b) => a.length === b.length && new Set(a).size === a.length && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
check('草案覆盖题号 = 分诊 NEEDS_NEW_SECTION_OR_TYPE（61，无重无漏）', sameSet(draftQ, needNew) && draftQ.length === 61 && s.draftCovered === 61, `${draftQ.length}/${needNew.length}`);
check('整科设计包覆盖题号 = NEEDS_NEW_SUBJECT_SCHEMA（89：YW 22 / YY 67）', sameSet(wholeQ, needWhole) && wholeQ.length === 89 && whole.find((p) => p.subjectCode === 'YW')?.questionCount === 22 && whole.find((p) => p.subjectCode === 'YY')?.questionCount === 67, `${wholeQ.length}/${needWhole.length}`);
check('四类题号互斥并恰好覆盖 160 题（5 直接 + 5 部分 + 61 草案 + 89 整科）', direct.length === 5 && partial.length === 5 && new Set([...direct, ...partial, ...draftQ, ...wholeQ]).size === 160 && [...direct, ...partial, ...draftQ, ...wholeQ].length === 160, `${direct.length}+${partial.length}+${draftQ.length}+${wholeQ.length}`);
check('提升模拟：66/160 (41.25%) 潜在直接；89/160 (55.63%) 整科；5 部分待定', s.potentialDirectAfterDraft === 66 && s.potentialDirectCoverage === '66/160 (41.25%)' && s.wholeSubjectQuestions === 89 && s.wholeSubjectCoverage === '89/160 (55.63%)' && s.partialPending === 5 && sameSet(s.partialQuestionIds || [], partial) && s.existingDirect === 5, JSON.stringify({ p: s.potentialDirectAfterDraft, pc: s.potentialDirectCoverage, w: s.wholeSubjectCoverage }));
const expPotential = { SX: 15, HX: 17, SW: 21, WL: 13, YW: 0, YY: 0 };
check('按科潜在直接数：SX 15 / HX 17 / SW 21 / WL 13 / YW 0 / YY 0（合计 66）', (s.bySubject || []).every((x) => x.potentialDirectAfterDraft === expPotential[x.subjectCode]) && (s.bySubject || []).reduce((a, x) => a + x.potentialDirectAfterDraft, 0) === 66, JSON.stringify((s.bySubject || []).map((x) => [x.subjectCode, x.potentialDirectAfterDraft])));
check('源哈希与 live 一致：分诊 JSON / types.json / question-map.json', j.sourceTriageSha256 === sha256(triageBuf) && j.sourceTypesSha256 === sha256(typesBuf) && j.sourceQuestionMapSha256 === sha256(qmBuf), JSON.stringify({ t: j.sourceTriageSha256, y: j.sourceTypesSha256, q: j.sourceQuestionMapSha256 }));
check('MD 含关键口径与 42 行草案表 + 2 个整科包标识', md.includes('66/160 (41.25%)') && md.includes('89/160 (55.63%)') && md.includes('DRAFT-SX-B01') && md.includes('PROGRAM-YW-FULL') && md.includes('PROGRAM-YY-FULL') && (md.match(/^\| DRAFT-[A-Z]{2}-B\d{2} \|/gm) || []).length === 42, String((md.match(/^\| DRAFT-[A-Z]{2}-B\d{2} \|/gm) || []).length));
check('草案未写入 live types.json：当前 live 节/题型仍等于底数 58/173', liveBaseSec === 58 && liveBaseTypes === 173 && s.baseSections === 58 && s.baseTypes === 173, `${liveBaseSec}/${liveBaseTypes}`);

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
