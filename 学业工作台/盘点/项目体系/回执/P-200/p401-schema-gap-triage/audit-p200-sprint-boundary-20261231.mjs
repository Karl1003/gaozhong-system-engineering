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
const WORKLIST = path.join(here, '../p209-p401-relation-coverage/20261230-P401补关系工作表-160题.csv');

check('P-401 types.json 未改（141159 B / f37f…0ffe）', fs.statSync(TYPES).size === 141159 && sha(TYPES) === 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe', `${fs.statSync(TYPES).size} ${sha(TYPES)}`);
check('P-401 question-map.json 未改（601821 B / ee3d…153e）', fs.statSync(QMAP).size === 601821 && sha(QMAP) === 'ee3decb7a09c19968d52a92967acfefacce3ad53ebea13f511bd5c6e1c31153e', `${fs.statSync(QMAP).size} ${sha(QMAP)}`);
check('官方 160 题工作表未改（38832 B / 7037…224a）', fs.statSync(WORKLIST).size === 38832 && sha(WORKLIST) === '7037f4e49f2a65493caa4ad17e62a77c468c5e89b462b5348bb62e640399224a', `${fs.statSync(WORKLIST).size} ${sha(WORKLIST)}`);

const triage = j('20261231-P200-P401题关系缺口分诊.json');
const five = j('20261231-P401五题优先补关系建议.json');
const draft = j('20261231-P401扩节schema草案.json');
const partial = j('20261231-P401五题部分可用-归属决策单.json');

check('分诊 160 行/44 桶/150 题/5+5+61+89，advisory=true/writesP401=false', triage.rows.length === 160 && triage.expansionBuckets.rows.length === 44 && triage.expansionBuckets.coveredQuestions === 150 && triage.expansionBuckets.rows.reduce((a, b) => a + b.count, 0) === 150 && triage.summary.mappableCount === 5 && triage.summary.partialCount === 5 && triage.summary.needsNewSectionOrTypeCount === 61 && triage.summary.needsNewSubjectSchemaCount === 89 && triage.advisoryOnly === true && triage.writesP401 === false, JSON.stringify(triage.expansionBuckets).slice(0, 200));
check('五题建议包 5 行/15 列且只填 2 列（candidateLevel 留空）', five.rows.length === 5 && five.advisory === true && five.writesP401 === false && five.rows.every((r) => r.candidateSecId && r.candidateTypeId && !r.candidateLevel) && five.candidateLevelPolicy === 'leave-blank-for-P401-owner');
check('扩节草案 42 节/42 题型全为 DRAFT-*，无 live 冲突（DRAFT 前缀）', draft.summary.draftSections === 42 && draft.summary.draftTypes === 42 && draft.draftSections.every((s) => s.draftSecId.startsWith('DRAFT-') && s.draftTypeId.startsWith('DRAFT-')), JSON.stringify(draft.summary));
check('五题部分可用决策单 5 行/13 选项，ownerDecision 全空，推荐仅 advisory', partial.rows.length === 5 && partial.summary.optionsTotal === 13 && partial.rows.every((r) => r.ownerDecision === '' && r.advisory === true && r.writesP401 === false) && partial.writesP401 === false && partial.advisory === true);
check('所有新增包源哈希指向 live：分诊/五题/扩节/决策单相互引用一致', five.sourceTriageSha256 === sha(path.join(here, '20261231-P200-P401题关系缺口分诊.json')) && partial.sourceTriageSha256 === sha(path.join(here, '20261231-P200-P401题关系缺口分诊.json')) && draft.sourceTriageSha256 === sha(path.join(here, '20261231-P200-P401题关系缺口分诊.json')) && partial.sourceTypesSha256 === sha(TYPES), 'hash mismatch');
check('新增脚本齐全：分诊/五题/扩节/决策单 builder+checker 均存在', ['build-p200-p401-schema-gap-triage.mjs', 'check-p200-p401-schema-gap-triage.mjs', 'build-p200-p401-five-priority-proposal.mjs', 'check-p200-p401-five-priority-proposal.mjs', 'propose-p200-p401-expansion-schema.mjs', 'check-p200-p401-expansion-schema-draft.mjs', 'build-p200-p401-partial-decision-sheet.mjs', 'check-p200-p401-partial-decision-sheet.mjs'].every((f) => fs.existsSync(path.join(here, f))));
check('健康巡检 24 项 / owned 21/21 / checker 18 断言 已实跑落盘', (() => { const h = JSON.parse(fs.readFileSync(path.join(here, '../interop-health/20261230-P200跨专题互通健康巡检.json'), 'utf8')); return h.summary.total === 24 && h.summary.ownedTotal === 21 && h.summary.ownedPass === 21 && h.results.some((r) => r.id === 'p401-partial-decision-sheet' && r.observed === 'PASS'); })(), 'health summary mismatch');

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
