import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const j = (name) => JSON.parse(fs.readFileSync(path.join(here, name), 'utf8'));
let pass = 0; let total = 0;
const check = (name, cond, detail = '') => { total += 1; if (cond) { pass += 1; console.log(`PASS ${name}`); } else console.log(`FAIL ${name} :: ${detail}`); };

const TYPES = path.join(root, 'content/learning/types.json');
const QMAP = path.join(root, 'content/learning/question-map.json');
const MAP = path.join(root, 'content/knowledge/map.json');
const WORKLIST = path.join(here, '../p209-p401-relation-coverage/20261230-P401补关系工作表-160题.csv');

check('P-401 types.json 未改（141159 B / f37f…0ffe）', fs.statSync(TYPES).size === 141159 && sha(TYPES) === 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe', `${fs.statSync(TYPES).size} ${sha(TYPES)}`);
check('P-401 question-map.json 未改（601821 B / ee3d…153e）', fs.statSync(QMAP).size === 601821 && sha(QMAP) === 'ee3decb7a09c19968d52a92967acfefacce3ad53ebea13f511bd5c6e1c31153e', `${fs.statSync(QMAP).size} ${sha(QMAP)}`);
check('P-301 knowledge/map.json 未改（57a7…4bd）', sha(MAP) === '57a77d89c903b7fb72234e604f60530956ef7d7bfced03ec29c75ef44b9f24bd', sha(MAP));
check('官方 160 题工作表未改（38832 B / 7037…224a）', fs.statSync(WORKLIST).size === 38832 && sha(WORKLIST) === '7037f4e49f2a65493caa4ad17e62a77c468c5e89b462b5348bb62e640399224a', `${fs.statSync(WORKLIST).size} ${sha(WORKLIST)}`);

const triage = j('20261231-P200-P401题关系缺口分诊.json');
const five = j('20261231-P401五题优先补关系建议.json');
const draft = j('20261231-P401扩节schema草案.json');
const partial = j('20261231-P401五题部分可用-归属决策单.json');
const ywyy = j('20261231-P401语文英语整科建节设计草案.json');
const sim = j('20261231-P401语文英语-map选项A结构模拟.json');
const board = j('20261231-P401题关系补齐-owner总决策板.json');
const mapProposal = j('20261231-P301-map-exam域12节增补提案.json');

check('分诊 160 行/5+5+61+89，advisory=true/writesP401=false', triage.rows.length === 160 && triage.summary.mappableCount === 5 && triage.summary.partialCount === 5 && triage.summary.needsNewSectionOrTypeCount === 61 && triage.summary.needsNewSubjectSchemaCount === 89 && triage.advisoryOnly === true && triage.writesP401 === false);
check('旧四包仍只读且 ownerDecision 留空', five.rows.length === 5 && five.rows.every((r) => !r.candidateLevel) && draft.draftSections.length === 42 && draft.draftSections.every((s) => s.draftSecId.startsWith('DRAFT-')) && partial.rows.length === 5 && partial.rows.every((r) => r.ownerDecision === '') && partial.writesP401 === false);
check('YW/YY 设计草案 12 节/33 题型/89 题、ownerDecision 全空、advisory/writesP401=false', ywyy.summary.totalSections === 12 && ywyy.summary.totalTypes === 33 && ywyy.summary.totalQuestions === 89 && ywyy.summary.coverage === '89/89' && ywyy.subjects.every((s) => s.sections.every((sec) => sec.ownerDecision === '')) && ywyy.advisory === true && ywyy.writesP401 === false && ywyy.mapPrerequisite.ownerDecision === '');
check('选项 A 模拟：baseline 12 错 → optionA 70/70 节 206/206 题型 0 错、关键词 33/33 题型 89/89 题', sim.baselineWithoutMapChange.ok === false && sim.baselineWithoutMapChange.errors.length === 12 && sim.optionAWithExamMapSections.ok === true && sim.optionAWithExamMapSections.okSections === 70 && sim.optionAWithExamMapSections.okTypes === 206 && sim.keywordSelfCoverage.typesWithAtLeastOneKeywordHit === 33 && sim.keywordSelfCoverage.questionsWithIntendedTypeKeywordHit === 89 && sim.conclusion === 'OPTION_A_STRUCTURALLY_VALID_BASELINE_BLOCKED_BY_MAP' && sim.advisory === true && sim.writesP401 === false);
check('owner 总决策板：4 包 160/160 无缺无重、投影 158/163、ownerDecision 全空', board.workPackages.length === 4 && board.crossChecks.assignedTotal === 160 && board.crossChecks.uniqueAssigned === 160 && board.crossChecks.duplicateIds.length === 0 && board.crossChecks.missingIds.length === 0 && board.crossChecks.extraIds.length === 0 && board.projection.directPotentialActiveAfterAll === 158 && board.projection.directPotentialRatio === '158/163 (96.93%)' && board.projection.afterAllSections === 112 && board.projection.afterAllTypes === 248 && board.ownerDecision === '' && board.workPackages.every((p) => p.ownerDecision === '') && board.advisory === true && board.writesP401 === false);
check('P-301 map 12 节提案：2 章/12 节/45 nodes/33 题型/89 题、去 DRAFT- 冲突 12/12→*-EX-* 0、writesMap=false', mapProposal.summary.chapters === 2 && mapProposal.summary.sections === 12 && mapProposal.summary.nodes === 45 && mapProposal.summary.types === 33 && mapProposal.summary.questions === 89 && mapProposal.summary.nodeRefsResolved === 66 && mapProposal.summary.nodeRefsTotal === 66 && mapProposal.naming.strippedDraftCollisionCount === 12 && mapProposal.naming.suggestedIdCollisionCount === 0 && mapProposal.advisory === true && mapProposal.writesMap === false && mapProposal.writesP401 === false && mapProposal.owners.mapOwner === 'P-301' && mapProposal.owners.schemaOwner === 'P-401' && mapProposal.formalIdCloneChecks.duplicateSectionIds === 0 && mapProposal.formalIdCloneChecks.cloneSectionCount === 170);
check('新增 8 个脚本与 README/Skill/下一站条存在', ['design-p200-p401-ywyy-schema.mjs', 'check-p200-p401-ywyy-schema-design.mjs', 'simulate-p200-p401-ywyy-map-option-a.mjs', 'check-p200-p401-ywyy-option-a-simulation.mjs', 'build-p200-p401-owner-decision-board.mjs', 'check-p200-p401-owner-decision-board.mjs', 'propose-p200-p301-map-exam-sections.mjs', 'check-p200-p301-map-exam-sections-proposal.mjs', 'README-P401题关系缺口分诊.md'].every((f) => fs.existsSync(path.join(here, f))) && fs.existsSync(path.join(here, '../skills/p200-topic-interop-lookup/SKILL.md')));
check('live types/map 无 DRAFT-* 泄漏', (() => { const t = JSON.parse(fs.readFileSync(TYPES, 'utf8')); const m = JSON.parse(fs.readFileSync(MAP, 'utf8')); const secIds = Object.keys(t.sections || {}); const mapIds = m.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id))); return secIds.every((id) => !id.startsWith('DRAFT-')) && mapIds.every((id) => !id.startsWith('DRAFT-')); })());
check('健康巡检 28 项 / owned 25/25 / checker 22 断言，新增 4 项 PASS', (() => { const h = JSON.parse(fs.readFileSync(path.join(here, '../interop-health/20261230-P200跨专题互通健康巡检.json'), 'utf8')); return h.summary.total === 28 && h.summary.ownedTotal === 25 && h.summary.ownedPass === 25 && h.summary.expectedPending === 1 && h.summary.externalBlocked === 2 && ['p401-ywyy-schema-design', 'p401-ywyy-option-a-sim', 'p401-owner-decision-board', 'p301-map-exam-sections-proposal'].every((id) => h.results.some((r) => r.id === id && r.observed === 'PASS')); })(), 'health summary mismatch');
check('console 51/51 字段已落盘（ywyy/board/optionA/mapProposal + source hashes）', (() => { const c = JSON.parse(fs.readFileSync(path.join(here, '../topic-interop-console/20261230-P200专题互通能力查询台.json'), 'utf8')); const f = c.p209?.p401FollowUps; return f?.ywyySchemaDesign?.sections === 12 && f?.ownerDecisionBoard?.projectionActive === 158 && f?.optionASimulation?.optionASectionsOk === 70 && f?.mapExamSectionsProposal?.sections === 12 && f?.mapExamSectionsProposal?.nodes === 45 && f.ywyySchemaDesign.sourceMeta.sha256 === sha(path.join(here, '20261231-P401语文英语整科建节设计草案.json')) && f.ownerDecisionBoard.sourceMeta.sha256 === sha(path.join(here, '20261231-P401题关系补齐-owner总决策板.json')) && f.optionASimulation.sourceMeta.sha256 === sha(path.join(here, '20261231-P401语文英语-map选项A结构模拟.json')) && f.mapExamSectionsProposal.sourceMeta.sha256 === sha(path.join(here, '20261231-P301-map-exam域12节增补提案.json')); })(), 'console followups mismatch');
check('Skill v0.14 与下一站条已同步新产物、map 前置、v15 live 快照', (() => { const s = fs.readFileSync(path.join(here, '../skills/p200-topic-interop-lookup/SKILL.md'), 'utf8'); const n = fs.readFileSync(path.join(here, '../p209-interface-adapter/下一站-P209对接条.md'), 'utf8'); return /v0\.14/.test(s) && /12 节\s*\/\s*33 题型/.test(s) && /owner总决策板/.test(s) && /map 12 节增补提案/.test(s) && /v15/.test(s) && /2026-12-31 07:43 增补/.test(n) && /12 节 \/ 33 题型/.test(n) && /0\/12/.test(n) && /158\/163/.test(n) && /P-209 v15/.test(n); })(), 'docs sync missing');

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
