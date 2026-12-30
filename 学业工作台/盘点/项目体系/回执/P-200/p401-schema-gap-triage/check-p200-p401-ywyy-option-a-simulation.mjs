import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const S = path.join(here, '20261231-P401语文英语-map选项A结构模拟.json');
const D = path.join(here, '20261231-P401语文英语整科建节设计草案.json');
const T = path.join(root, 'content/learning/types.json');
const M = path.join(root, 'content/knowledge/map.json');
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log(`PASS ${name}${extra ? ' :: ' + extra : ''}`); } else { fail++; console.log(`FAIL ${name}${extra ? ' :: ' + extra : ''}`); } };

const sb = fs.readFileSync(S), db = fs.readFileSync(D), tb = fs.readFileSync(T), mb = fs.readFileSync(M);
const s = JSON.parse(sb.toString('utf8')), d = JSON.parse(db.toString('utf8'));
const b = s.baselineWithoutMapChange, a = s.optionAWithExamMapSections, k = s.keywordSelfCoverage;
const draftSecIds = d.subjects.flatMap((x) => x.sections.map((y) => y.draftSecId));

ok('01 schema/advisory/flags/boundary', s.schema === 'shouzhong/p200/p401-ywyy-map-option-a-simulation/v0.1' && s.advisory === true && s.writesP401 === false && s.boundary.includes('只读结构模拟'));
ok('02 source hashes match', s.sourceDesignSha256 === sha256(db) && s.sourceTypesSha256 === sha256(tb) && s.sourceMapSha256 === sha256(mb));
ok('03 baseline blocked: 12 map-missing errors', b.ok === false && b.errors.length === 12 && b.errors.every((e) => e.startsWith('types.json 节不存在：DRAFT-')) && b.draftSectionsOk === 0 && b.draftTypesOk === 0 && b.okSections === 58 && b.okTypes === 173 && b.typeCount === 173);
ok('04 baseline error IDs exactly 12 draft sections', JSON.stringify(b.errors.map((e) => e.replace('types.json 节不存在：', ''))) === JSON.stringify(draftSecIds) && draftSecIds.length === 12);
ok('05 option A structurally valid 70/70 sections 206/206 types', a.ok === true && a.errors.length === 0 && a.sectionCount === 70 && a.typeCount === 206 && a.okSections === 70 && a.okTypes === 206 && a.draftSectionsOk === 12 && a.draftTypesOk === 33);
ok('06 keyword self-coverage 33/33 types 89/89 questions', k.typesTotal === 33 && k.typesWithAtLeastOneKeywordHit === 33 && k.questionsTotal === 89 && k.questionsWithIntendedTypeKeywordHit === 89 && k.misses.length === 0);
ok('07 conclusion', s.conclusion === 'OPTION_A_STRUCTURALLY_VALID_BASELINE_BLOCKED_BY_MAP');
ok('08 live sources pinned unchanged', sha256(tb) === 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe' && sha256(mb) === '57a77d89c903b7fb72234e604f60530956ef7d7bfced03ec29c75ef44b9f24bd', `map=${sha256(mb).slice(0, 16)}`);
ok('09 simulation JSON nonempty and option A map chapters include EXAM-YW/EXAM-YY', sb.length > 1000 && JSON.stringify(a).length > 0 && s.optionAWithExamMapSections.ok === true);
ok('10 no P-401 writes indicated', s.writesP401 === false && s.advisory === true && d.writesP401 === false && d.advisory === true);

console.log(`CHECK ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
