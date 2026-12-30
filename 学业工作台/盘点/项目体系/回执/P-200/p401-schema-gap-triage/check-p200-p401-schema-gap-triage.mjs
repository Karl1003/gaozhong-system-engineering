import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const P200 = path.resolve(here, '..');
const PT = path.resolve(P200, '..', '..');
const WB = path.resolve(PT, '..', '..');
const J = path.join(here, '20261231-P200-P401题关系缺口分诊.json');
const MD = path.join(here, '20261231-P200-P401题关系缺口分诊.md');
const CSV = path.join(here, '20261231-P200-P401题关系缺口分诊.csv');
const BUILDER = path.join(here, 'build-p200-p401-schema-gap-triage.mjs');
const WORKLIST = path.join(P200, 'p209-p401-relation-coverage', '20261230-P401补关系工作表-160题.csv');
const TYPES = path.join(WB, 'content', 'learning', 'types.json');
const QM = path.join(WB, 'content', 'learning', 'question-map.json');
const BASELINE_WORKLIST_SHA = '7037f4e49f2a65493caa4ad17e62a77c468c5e89b462b5348bb62e640399224a';
const data = JSON.parse(fs.readFileSync(J, 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const metaOk = (m, full) => fs.existsSync(full) && fs.statSync(full).size === m.bytes && sha(full) === m.sha256;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let pass = 0;
let total = 0;
const check = (name, cond, detail = '') => { total += 1; if (cond) { pass += 1; console.log(`PASS ${name}`); } else { console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); } };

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
  return rows;
}

const types = JSON.parse(fs.readFileSync(TYPES, 'utf8'));
const liveSec = new Map(Object.entries(types.sections || {}));
const liveType = new Map();
for (const [secId, sec] of liveSec) for (const t of sec.types || []) liveType.set(t.id, { secId, subject: sec.subject, name: t.name });
const wsRaw = parseCsv(fs.readFileSync(WORKLIST, 'utf8').replace(/^\uFEFF/, '')).filter((r) => r.some((v) => v !== ''));
const wsHead = wsRaw[0];
const wsRows = wsRaw.slice(1).map((r) => Object.fromEntries(wsHead.map((h, i) => [h, r[i] ?? ''])));
const wsById = new Map(wsRows.map((r) => [r.questionId, r]));

check('schema v0.1 + generatedAt ISO + advisoryOnly/writesP401 边界', data.schema === 'shouzhong/p200/p401-schema-gap-triage/v0.1' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(data.generatedAt) && data.advisoryOnly === true && data.writesP401 === false && data.boundary.includes('只读分诊') && data.boundary.includes('不修改 P-401') && data.boundary.includes('ownerDecision'));
check('sources：worklist sha 固定基线、types live 且 58 节/173 题型/aliases 仅 SX', data.sources.worklist.sha256 === BASELINE_WORKLIST_SHA && metaOk(data.sources.worklist, WORKLIST) && metaOk(data.sources.types, TYPES) && data.sources.types.sections === 58 && data.sources.types.types === 173 && eq(data.sources.types.aliasSubjects, ['SX']), JSON.stringify(data.sources));
check('P-401 源未被改写：types sha 与分诊记录一致，question-map 仍 815 mapped / 75 unmapped / GK2026 active 仅 3 题', (() => { const qm = JSON.parse(fs.readFileSync(QM, 'utf8')); const activeGk = (qm.entries || []).filter((e) => e.status === 'active' && String(e.id).startsWith('GK2026-')).map((e) => e.id).sort(); return sha(TYPES) === data.sources.types.sha256 && qm.counts.mapped === 815 && qm.counts.unmapped === 75 && eq(activeGk, ['GK2026-SX-06', 'GK2026-SX-13', 'GK2026-SX-19']); })());
check('existingSchema：总数 58/173，按科 SX25/77、HX11/34、SW3/9、WL19/53、YW/YY 0/0', data.existingSchema.totalSections === 58 && data.existingSchema.totalTypes === 173 && eq(Object.fromEntries(Object.entries(data.existingSchema.bySubject).map(([k, v]) => [k, [v.sectionCount, v.typeCount]])), { SX: [25, 77], HX: [11, 34], SW: [3, 9], YW: [0, 0], YY: [0, 0], WL: [19, 53] }));
check('existingSchema.bySubject.sectionIds 与 live types 节 ID 集合一致且有序', Object.entries(data.existingSchema.bySubject).every(([code, v]) => { const live = [...liveSec.entries()].filter(([, s]) => s.subject === code).map(([id]) => id).sort(); return eq(v.sectionIds, live) && v.sectionCount === live.length; }));
check('summary 分诊计数：160 = 5 直接 + 5 部分 + 61 需扩节/题型 + 89 需整科建节，占比 3.13%/96.88%/93.75%', data.summary.total === 160 && eq(data.summary.byFit, { MAPPABLE_EXISTING: 5, PARTIAL_EXISTING: 5, NEEDS_NEW_SECTION_OR_TYPE: 61, NEEDS_NEW_SUBJECT_SCHEMA: 89 }) && data.summary.mappableCount === 5 && data.summary.partialCount === 5 && data.summary.needsNewSectionOrTypeCount === 61 && data.summary.needsNewSubjectSchemaCount === 89 && data.summary.directCoverage === '5/160 (3.13%)' && data.summary.notDirectlyMappable === '155/160 (96.88%)' && data.summary.requiresSchemaWork === '150/160 (93.75%)' && data.summary.verdict.includes('5/160') && data.summary.verdict.includes('150/160'), JSON.stringify(data.summary));
check('summary.bySubject 六科逐科计数与横加一致', eq(Object.fromEntries(Object.entries(data.summary.bySubject).map(([k, v]) => [k, [v.total, v.MAPPABLE_EXISTING, v.PARTIAL_EXISTING, v.NEEDS_NEW_SECTION_OR_TYPE, v.NEEDS_NEW_SUBJECT_SCHEMA]])), { SX: [16, 0, 1, 15, 0], HX: [19, 2, 2, 15, 0], SW: [22, 2, 1, 19, 0], YW: [22, 0, 0, 0, 22], YY: [67, 0, 0, 0, 67], WL: [14, 1, 1, 12, 0] }) && Object.values(data.summary.bySubject).reduce((n, v) => n + v.total, 0) === 160);
check('rows：160 行、questionId 唯一且与工作表逐题相等、无 mapped-active', data.rows.length === 160 && new Set(data.rows.map((r) => r.questionId)).size === 160 && eq(data.rows.map((r) => r.questionId).slice().sort(), [...wsById.keys()].sort()) && data.rows.every((r) => !String(r.p401Status).includes('mapped-active')));
check('rows：题号前缀与科目一致、knowledge/cardId/questionType/sourceVersion 与工作表逐字一致', data.rows.every((r) => { const w = wsById.get(r.questionId); return r.subjectCode === w.subjectCode && r.knowledge === w.knowledge && r.cardId === w.cardId && r.questionType === w.questionType && r.sourceVersion === w.sourceVersion && r.questionId.startsWith(`GK2026-${r.subjectCode}-`) && r.knowledge.length > 0; }));
check('rows：p401Status 与题型来源一致（HX/SW/SX/WL 71 unmapped，YW/YY 89 absent）', (() => { const unmapped = data.rows.filter((r) => r.p401Status === 'unmapped-alias-miss'); const absent = data.rows.filter((r) => r.p401Status === 'absent-no-subject-schema'); return unmapped.length === 71 && absent.length === 89 && unmapped.every((r) => ['SX', 'HX', 'SW', 'WL'].includes(r.subjectCode)) && absent.every((r) => ['YW', 'YY'].includes(r.subjectCode)); })());
check('rows：所有行 advisory=true、needsOwnerReview=true、writesP401=false、ownerDecision 空', data.rows.every((r) => r.advisory === true && r.needsOwnerReview === true && r.writesP401 === false && r.ownerDecision === ''));
check('MAPPABLE_EXISTING 5 题：精确候选映射且 live types.json 校验有效、科目匹配、题型名一致', eq(data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').map((r) => [r.questionId, r.candidateSecId, r.candidateTypeId]), [['GK2026-HX-02', 'HX-1-1', 'HX-1-1-T1'], ['GK2026-HX-05', 'HX-4-2', 'HX-4-2-T2'], ['GK2026-SW-04', 'SW-5-4', 'SW-5-4-T1'], ['GK2026-SW-07', 'SW-5-1', 'SW-5-1-T2'], ['GK2026-WL-05', 'WL-3-5', 'WL-3-5-T1']]) && data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').every((r) => { const t = liveType.get(r.candidateTypeId); const s = liveSec.get(r.candidateSecId); return t && s && t.secId === r.candidateSecId && t.subject === r.subjectCode && s.subject === r.subjectCode && r.relatedExistingTypes.length === 1 && r.relatedExistingTypes[0] === r.candidateTypeId && r.missingDomain === ''; }), JSON.stringify(data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').map((r) => [r.questionId, r.candidateSecId, r.candidateTypeId])));
check('MAPPABLE_EXISTING：5 个候选题型名与结论一致（物质分类/元素推断/光合过程/酶特性/共点力平衡）', data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').every((r) => ({ 'GK2026-HX-02': '物质分类方法（树状与交叉）', 'GK2026-HX-05': '元素位置、结构与性质推断', 'GK2026-SW-04': '光合作用的过程与场所', 'GK2026-SW-07': '酶的特性与影响因素', 'GK2026-WL-05': '共点力平衡条件与求解' })[r.questionId] === liveType.get(r.candidateTypeId).name));
check('PARTIAL_EXISTING 5 题：题号、候选为空、related 题型 live 有效且科目匹配、缺口非空', eq(data.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => r.questionId).sort(), ['GK2026-HX-03', 'GK2026-HX-07', 'GK2026-SW-10', 'GK2026-SX-03', 'GK2026-WL-12']) && data.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').every((r) => r.candidateSecId === '' && r.candidateTypeId === '' && r.missingDomain.length > 0 && r.relatedExistingTypes.length >= 1 && r.relatedExistingTypes.every((tid) => { const t = liveType.get(tid); return t && t.subject === r.subjectCode; })), JSON.stringify(data.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => [r.questionId, r.relatedExistingTypes])));
check('PARTIAL_EXISTING 逐题 related 映射精确', eq(Object.fromEntries(data.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => [r.questionId, r.relatedExistingTypes])), { 'GK2026-HX-03': ['HX-4-1-T1', 'HX-1-2-T2', 'HX-4-3-T1', 'HX-4-3-T2'], 'GK2026-HX-07': ['HX-4-3-T3'], 'GK2026-SW-10': ['SW-5-4-T2'], 'GK2026-SX-03': ['SX-1-3-T1', 'SX-5-2-T1'], 'GK2026-WL-12': ['WL-4-2-T1', 'WL-4-2-T2', 'WL-4-2-T3'] }));
check('NEEDS_NEW_SECTION_OR_TYPE：61 题（SX15/HX15/SW19/WL12），无候选/无 related，missingDomain=knowledge', data.rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE').length === 61 && eq(Object.fromEntries(['SX', 'HX', 'SW', 'WL'].map((c) => [c, data.rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE' && r.subjectCode === c).length])), { SX: 15, HX: 15, SW: 19, WL: 12 }) && data.rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE').every((r) => r.candidateSecId === '' && r.candidateTypeId === '' && r.relatedExistingTypes.length === 0 && r.missingDomain === r.knowledge && r.note.includes('只读初判')));
check('NEEDS_NEW_SUBJECT_SCHEMA：89 题（YW22/YY67），无候选/无 related，缺口为整科节—题型定义', data.rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA').length === 89 && data.rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA' && r.subjectCode === 'YW').length === 22 && data.rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA' && r.subjectCode === 'YY').length === 67 && data.rows.filter((r) => r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA').every((r) => r.candidateSecId === '' && r.candidateTypeId === '' && r.relatedExistingTypes.length === 0 && r.missingDomain.includes('整科节—题型定义')));
check('重算一致：由 rows 重新分组 = summary.byFit/bySubject，mappableCandidates/partialExisting 与 rows 派生相等', (() => { const byFit = { MAPPABLE_EXISTING: 0, PARTIAL_EXISTING: 0, NEEDS_NEW_SECTION_OR_TYPE: 0, NEEDS_NEW_SUBJECT_SCHEMA: 0 }; const bySubject = {}; for (const r of data.rows) { byFit[r.fit]++; bySubject[r.subjectCode] ||= { total: 0, MAPPABLE_EXISTING: 0, PARTIAL_EXISTING: 0, NEEDS_NEW_SECTION_OR_TYPE: 0, NEEDS_NEW_SUBJECT_SCHEMA: 0 }; bySubject[r.subjectCode].total++; bySubject[r.subjectCode][r.fit]++; } return eq(byFit, data.summary.byFit) && Object.entries(bySubject).every(([c, v]) => [v.total, v.MAPPABLE_EXISTING, v.PARTIAL_EXISTING, v.NEEDS_NEW_SECTION_OR_TYPE, v.NEEDS_NEW_SUBJECT_SCHEMA].join(',') === [data.summary.bySubject[c].total, data.summary.bySubject[c].MAPPABLE_EXISTING, data.summary.bySubject[c].PARTIAL_EXISTING, data.summary.bySubject[c].NEEDS_NEW_SECTION_OR_TYPE, data.summary.bySubject[c].NEEDS_NEW_SUBJECT_SCHEMA].join(',')) && eq(data.mappableCandidates.map((x) => x.questionId), data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING').map((r) => r.questionId)) && eq(data.partialExisting.map((x) => x.questionId), data.rows.filter((r) => r.fit === 'PARTIAL_EXISTING').map((r) => r.questionId)); })());
check('expansionBuckets：44 桶（SX9/HX12/SW10/WL11/YW1/YY1），恰好覆盖 61 需扩 + 89 整科 = 150 题，无重无漏、不含直接/部分 10 题', (() => { const e = data.expansionBuckets; const ids = e.rows.flatMap((b) => b.questionIds); const idSet = new Set(ids); const expected = new Set(data.rows.filter((r) => r.fit === 'NEEDS_NEW_SECTION_OR_TYPE' || r.fit === 'NEEDS_NEW_SUBJECT_SCHEMA').map((r) => r.questionId)); const excluded = data.rows.filter((r) => r.fit === 'MAPPABLE_EXISTING' || r.fit === 'PARTIAL_EXISTING').map((r) => r.questionId); return e.totalBuckets === 44 && e.coveredQuestions === 150 && e.rows.length === 44 && JSON.stringify(Object.fromEntries(Object.entries(e.bySubject).map(([k, v]) => [k, [v.bucketCount, v.questionCount]]))) === JSON.stringify({ SX: [9, 15], HX: [12, 15], SW: [10, 19], YW: [1, 22], YY: [1, 67], WL: [11, 12] }) && ids.length === 150 && idSet.size === 150 && [...expected].every((id) => idSet.has(id)) && excluded.every((id) => !idSet.has(id)) && e.rows.every((b) => b.count === b.questionIds.length && b.knowledges.length === b.count && b.questionIds.every((id) => data.rows.find((r) => r.questionId === id)?.subjectCode === b.subjectCode)); })());
const bucketCsvBuf = fs.readFileSync(path.join(here, '20261231-P401扩节-题型建议清单.csv'));
const bucketCsvRows = parseCsv(bucketCsvBuf.toString('utf8').replace(/^\uFEFF/, '')).filter((r) => r.some((v) => v !== ''));
check('扩节 CSV：UTF-8 BOM、45 行、8 列、44 桶、题数合计 150、每桶题号与 JSON 一致', bucketCsvBuf[0] === 0xEF && bucketCsvBuf[1] === 0xBB && bucketCsvBuf[2] === 0xBF && bucketCsvRows.length === 45 && eq(bucketCsvRows[0], ['bucketId', 'subjectCode', 'subjectName', 'suggestedSection', 'sourceFit', 'count', 'questionIds', 'knowledges']) && bucketCsvRows.slice(1).length === 44 && bucketCsvRows.slice(1).every((r) => r.length === 8) && bucketCsvRows.slice(1).reduce((n, r) => n + Number(r[5]), 0) === 150 && eq(bucketCsvRows.slice(1).map((r) => [r[0], r[1], Number(r[5]), r[6].split(';')]), data.expansionBuckets.rows.map((b) => [b.bucketId, b.subjectCode, b.count, b.questionIds])) && !bucketCsvBuf.toString('utf8').includes('undefined'));
const csvBuf = fs.readFileSync(CSV);
const csvText = csvBuf.toString('utf8');
const csvRows = parseCsv(csvText.replace(/^\uFEFF/, '')).filter((r) => r.some((v) => v !== ''));
const csvHead = ['questionId', 'subjectCode', 'subjectName', 'knowledge', 'cardId', 'questionType', 'fit', 'fitLabel', 'action', 'candidateSecId', 'candidateTypeId', 'relatedExistingTypes', 'missingDomain', 'note', 'ownerDecision'];
check('CSV：UTF-8 BOM、161 行、15 列、表头精确、160 行题号/分诊计数一致、ownerDecision 全空、无 undefined', csvBuf[0] === 0xEF && csvBuf[1] === 0xBB && csvBuf[2] === 0xBF && csvRows.length === 161 && eq(csvRows[0], csvHead) && csvRows.slice(1).length === 160 && csvRows.slice(1).every((r) => r.length === 15) && eq(csvRows.slice(1).map((r) => r[0]), data.rows.map((r) => r.questionId)) && csvRows.slice(1).every((r) => r[14] === '') && csvRows.slice(1).filter((r) => r[6] === 'MAPPABLE_EXISTING').length === 5 && csvRows.slice(1).filter((r) => r[6] === 'PARTIAL_EXISTING').length === 5 && csvRows.slice(1).filter((r) => r[6] === 'NEEDS_NEW_SECTION_OR_TYPE').length === 61 && csvRows.slice(1).filter((r) => r[6] === 'NEEDS_NEW_SUBJECT_SCHEMA').length === 89 && !csvText.includes('undefined'));
const md = fs.readFileSync(MD, 'utf8');
check('MD：结论口径 5/160、155/160、150/160 (93.75%)、61 题需扩节/题型、89 题需整科建节', md.includes('5/160') && md.includes('155/160 (96.88%)') && md.includes('150/160 (93.75%)') && md.includes('61 题需在现有学科内扩节/题型') && md.includes('89 题需整科建节') && md.includes('58 节 / 173 题型') && !md.includes('undefined'));
check('MD：5 个可直接填候选全部出现（题号+secId+typeId），部分可用 5 题全部出现', ['GK2026-HX-02', 'GK2026-HX-05', 'GK2026-SW-04', 'GK2026-SW-07', 'GK2026-WL-05', 'HX-1-1-T1', 'HX-4-2-T2', 'SW-5-4-T1', 'SW-5-1-T2', 'WL-3-5-T1', 'GK2026-HX-03', 'GK2026-HX-07', 'GK2026-SX-03', 'GK2026-SW-10', 'GK2026-WL-12'].every((x) => md.includes(x)) && (md.match(/^- GK2026-/gm) || []).length === 61, String((md.match(/^- GK2026-/gm) || []).length));
check('MD：含 44 桶/150 题扩节清单与抽样桶（SX-B04、HX-B05、SW-B06、WL-B11、YW-B01、YY-B01）', md.includes('150 题扩节—题型建议清单（44 桶，按知识域）') && md.includes('45 桶 / 150 题') === false && ['SX-B04', 'HX-B05', 'SW-B06', 'WL-B11', 'YW-B01', 'YY-B01'].every((x) => md.includes(x)) && md.includes('20261231-P401扩节-题型建议清单.csv') && md.includes('（44 桶 / 150 题）'), '');
check('MD：边界写明只读、不替代 P-401、工作表未改、ownerDecision 回填', md.includes('只读分诊建议') && md.includes('不替代 P-401 正式节—题型设计') && md.includes('未被修改') && md.includes('ownerDecision'));
let cli = null;
const run = spawnSync(process.execPath, [BUILDER, '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
try { cli = JSON.parse(run.stdout || ''); } catch {}
check('CLI --json 重跑：schema/summary/existingSchema/mappableCandidates/partialExisting/expansionBuckets/rows 与落盘一致且不写文件', run.status === 0 && cli && cli.schema === data.schema && eq(cli.summary, data.summary) && eq(cli.existingSchema, data.existingSchema) && eq(cli.mappableCandidates, data.mappableCandidates) && eq(cli.partialExisting, data.partialExisting) && eq(cli.expansionBuckets, data.expansionBuckets) && eq(cli.rows, data.rows) && eq(cli.sources, data.sources), run.stderr || run.stdout?.slice(0, 300));
check('生成后源文件与输出未漂移：worklist 仍基线 sha、types 仍记录 sha', sha(WORKLIST) === BASELINE_WORKLIST_SHA && sha(TYPES) === data.sources.types.sha256 && metaOk(data.sources.worklist, WORKLIST));

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
