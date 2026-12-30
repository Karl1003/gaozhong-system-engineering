import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const p = JSON.parse(fs.readFileSync(path.join(here, '20261231-P301-map-exam域12节增补提案.json'), 'utf8'));
const design = JSON.parse(fs.readFileSync(path.join(here, '20261231-P401语文英语整科建节设计草案.json'), 'utf8'));
const map = JSON.parse(fs.readFileSync(path.join(root, 'content/knowledge/map.json'), 'utf8'));
let pass = 0; let total = 0;
const check = (name, cond, detail = '') => { total += 1; if (cond) { pass += 1; console.log(`PASS ${name}`); } else console.log(`FAIL ${name} :: ${detail}`); };

check('提案头：advisory=true / writesMap=false / writesP401=false / needsOwnerReview=true', p.advisory === true && p.writesMap === false && p.writesP401 === false && p.needsOwnerReview === true && p.schema === 'shouzhong/p200/p301-map-exam-sections-proposal/v0.1');
check('源哈希：上游设计草案与本次运行一致', p.source.ywyyDesignSha256 === sha(path.join(here, '20261231-P401语文英语整科建节设计草案.json')));
check('live map 未改（57a7…4bd）且与提案记录一致', sha(path.join(root, 'content/knowledge/map.json')) === '57a77d89c903b7fb72234e604f60530956ef7d7bfced03ec29c75ef44b9f24bd' && p.source.liveMapSha256 === sha(path.join(root, 'content/knowledge/map.json')));
check('2 章：YW-EXAM / YY-EXAM，均挂在对应学科', p.target.chapters.length === 2 && p.target.chapters[0].subjectCode === 'YW' && p.target.chapters[0].insertChapter.id === 'YW-EXAM' && p.target.chapters[1].subjectCode === 'YY' && p.target.chapters[1].insertChapter.id === 'YY-EXAM' && p.target.chapters.every((c) => c.liveSubjectExists === true));
check('12 节 / 33 题型 / 89 题 / 45 nodes，与设计草案一致', p.summary.chapters === 2 && p.summary.sections === 12 && p.summary.types === 33 && p.summary.questions === 89 && p.summary.nodes === 45 && p.summary.types === design.summary.totalTypes && p.summary.questions === design.summary.totalQuestions && p.summary.sections === design.summary.totalSections);
check('12 节 ID 全部形如 <学科>-EX-* 且与草案 12 节一一对应', (() => { const a = p.target.chapters.flatMap((c) => c.insertChapter.sections.map((s) => s.id)); const b = design.subjects.flatMap((s) => s.sections.map((x) => x.draftSecId.replace(/^DRAFT-/, '').replace(/^(YW|YY)-/, '$1-EX-'))); return a.length === 12 && b.length === 12 && a.every((x, i) => x === b[i]); })());
check('命名映射：直接去 DRAFT- 冲突 12/12、建议 ID 冲突 0', p.naming.strippedDraftCollisionCount === 12 && p.naming.suggestedIdCollisionCount === 0 && p.naming.mapping.length === 12 && p.naming.mapping.every((m) => m.strippedDraftCollidesWithLiveMap === true && m.suggestedMapSecIdCollidesWithLiveMap === false && m.suggestedMapSecId.startsWith(m.draftSecId.slice(6, 9)) ));
check('33 个建议题型 ID 为 <节 ID>-T<型>，与草案题型数量一致', (() => { const m = p.naming.mapping; return m.reduce((a, x) => a + x.draftTypeIds.length, 0) === 33 && m.every((x) => x.suggestedTypeIds.length === x.typeCount && x.suggestedTypeIds.every((id, i) => id === x.draftTypeIds[i].replace(/^DRAFT-/, '').replace(/^(YW|YY)-/, '$1-EX-'))); })());
check('每节 nodes 为题型 nodeIds 保序去重并集，字段结构齐备', (() => { const ds = design.subjects.flatMap((s) => s.sections); const ms = p.target.chapters.flatMap((c) => c.insertChapter.sections); return ms.length === ds.length && ms.every((sec, i) => { const d = ds[i]; const exp = []; const seen = new Set(); for (const t of d.types) for (const n of t.nodeIds || []) if (!seen.has(n)) { seen.add(n); exp.push(n); } const got = sec.nodes.map((n) => n.k); return Array.isArray(sec.up) && Array.isArray(sec.down) && Array.isArray(sec.errors) && sec.file === '' && got.length === exp.length && got.every((x, k) => x === exp[k]) && exp.every((x, k) => sec.nodes[k].v === '') && d.questionCount === Number(sec.p200Note.match(/\/ (\d+) 题$/)[1]); }); })(), 'nodes mismatch');
check('节点引用：66/66 解析、未解析 0', p.summary.nodeRefsTotal === 66 && p.summary.nodeRefsResolved === 66 && p.summary.nodeRefsUnresolved === 0);
check('内存克隆：2 章 170 节（教材 158 + exam 12）、0 重复、12 节全在、原教材节全保留', p.formalIdCloneChecks.duplicateChapterIds === 0 && p.formalIdCloneChecks.duplicateSectionIds === 0 && p.formalIdCloneChecks.allProposedChapterIdsPresent === true && p.formalIdCloneChecks.allProposedSectionIdsPresent === true && p.formalIdCloneChecks.existingSectionIdsPreserved === true && p.formalIdCloneChecks.cloneSectionCount === 170 && p.formalIdCloneChecks.cloneChapterCount === map.subjects.reduce((a, s) => a + s.chapters.length, 0) + 2);
check('live map 未被写入提案内容：现有 158 节仍在且无 *-EX-* 节', (() => { const ids = map.subjects.flatMap((s) => s.chapters.flatMap((c) => c.sections.map((x) => x.id))); return ids.length === 158 && ids.every((id) => !/-EX-/.test(id)); })());
check('MD 已生成且含关键口径（12 节 / 45 nodes / 12/12 冲突 / 66/66）', (() => { const md = fs.readFileSync(path.join(here, '20261231-P301-map-exam域12节增补提案.md'), 'utf8'); return /12 节 \/ 45 个 nodes \/ 33 题型 \/ 89 题/.test(md) && /12\/12 全部冲突/.test(md) && /66\/66/.test(md) && /YW-EX-1-1/.test(md) && /P-301/.test(md) && /P-401/.test(md); })(), 'md content missing');
check('owner 分工声明：proposer P-200 / mapOwner P-301 / schemaOwner P-401 / coordinate P-206', p.owners.proposer === 'P-200' && p.owners.mapOwner === 'P-301' && p.owners.schemaOwner === 'P-401' && p.owners.coordinate.includes('P-206'));

console.log(`RESULT ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
process.exit(pass === total ? 0 : 1);
