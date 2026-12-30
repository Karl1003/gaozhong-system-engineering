import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const DESIGN = path.join(here, '20261231-P401语文英语整科建节设计草案.json');
const TYPES = path.join(root, 'content/learning/types.json');
const MAP = path.join(root, 'content/knowledge/map.json');
const OUT = path.join(here, '20261231-P401语文英语-map选项A结构模拟.json');
const dbuf = fs.readFileSync(DESIGN), tbuf = fs.readFileSync(TYPES), mbuf = fs.readFileSync(MAP);
const design = JSON.parse(dbuf.toString('utf8'));
const liveTypes = JSON.parse(tbuf.toString('utf8'));
const liveMap = JSON.parse(mbuf.toString('utf8'));

const toArray = (v) => (Array.isArray(v) ? v : []);
function validate(typesObj, mapObj) {
  const sectionIndex = {};
  const subjectOfSection = {};
  for (const sub of toArray(mapObj.subjects)) for (const ch of toArray(sub.chapters)) for (const sec of toArray(ch.sections)) {
    if (!sec || !sec.id) continue;
    sectionIndex[sec.id] = { sec, sub, ch };
    subjectOfSection[sec.id] = sub.code;
  }
  const errors = [];
  const sections = typesObj.sections || {};
  const typeById = {};
  let okSections = 0, okTypes = 0, draftSectionsOk = 0, draftTypesOk = 0;
  for (const secId of Object.keys(sections).sort()) {
    const def = sections[secId];
    const rec = sectionIndex[secId];
    if (!rec) { errors.push(`types.json 节不存在：${secId}`); continue; }
    if (!def.subject || def.subject !== rec.sub.code) errors.push(`节 ${secId} 学科不符：${def.subject || '缺'} / ${rec.sub.code}`);
    const nodes = new Set(toArray(rec.sec.nodes).map((n) => n && n.k).filter(Boolean));
    const list = toArray(def.types);
    if (!list.length) errors.push(`节 ${secId} 没有题型定义`);
    let secOk = true;
    const seen = new Set();
    for (const t of list) {
      if (!t.id || !t.name) { errors.push(`节 ${secId} 题型缺 id/name`); secOk = false; continue; }
      if (seen.has(t.id) || typeById[t.id]) { errors.push(`题型 id 重复：${t.id}`); secOk = false; }
      seen.add(t.id);
      let typeOk = true;
      for (const nid of toArray(t.nodeIds)) if (!nodes.has(nid)) { errors.push(`题型 ${t.id} 引用不存在节点：${secId} / ${nid}`); typeOk = false; secOk = false; }
      typeById[t.id] = { type: t, secId, subject: def.subject };
      if (typeOk) { okTypes++; if (t.id.startsWith('DRAFT-')) draftTypesOk++; }
    }
    if (def.subject && def.subject !== rec.sub.code) secOk = false;
    if (secOk) { okSections++; if (secId.startsWith('DRAFT-')) draftSectionsOk++; }
  }
  return { ok: errors.length === 0, errors, sectionCount: Object.keys(sections).length, typeCount: Object.keys(typeById).length, okSections, okTypes, draftSectionsOk, draftTypesOk };
}

const draftSections = {};
for (const sub of design.subjects) for (const sec of sub.sections) {
  draftSections[sec.draftSecId] = {
    subject: sec.subjectCode,
    title: sec.title,
    matchOrder: sec.types.map((t) => t.draftTypeId),
    types: sec.types.map((t) => ({ id: t.draftTypeId, name: t.name, nodeIds: t.nodeIds, methodRefs: [], questionRule: t.suggestedQuestionRule, keywords: t.suggestedKeywords }))
  };
}
const mergedTypesWithDraft = { ...liveTypes, sections: { ...liveTypes.sections, ...draftSections } };
const baseline = validate(mergedTypesWithDraft, liveMap);

const mapWithExam = JSON.parse(JSON.stringify(liveMap));
for (const code of ['YW', 'YY']) {
  const sub = mapWithExam.subjects.find((s) => s.code === code);
  const secs = design.subjects.find((s) => s.subjectCode === code).sections.map((s) => {
    const nodes = [...new Set(s.types.flatMap((t) => t.nodeIds))];
    return { id: s.draftSecId, no: s.draftSecId, title: s.title, file: '', nodes: nodes.map((k) => ({ k, v: '' })), up: [], down: [], errors: [] };
  });
  sub.chapters.push({ id: `EXAM-${code}`, title: '高考题型域（P-200 模拟新增）', sections: secs });
}
const optionA = validate(mergedTypesWithDraft, mapWithExam);

let hitTypes = 0, hitQuestions = 0, totalTypes = 0, totalQuestions = 0;
const misses = [];
for (const sub of design.subjects) for (const sec of sub.sections) for (const t of sec.types) {
  totalTypes++;
  const kws = t.suggestedKeywords || [];
  let typeHit = false;
  t.questionIds.forEach((qid, idx) => {
    totalQuestions++;
    const text = `${t.knowledges[idx] || ''} ${t.name}`;
    const hit = kws.find((kw) => { try { return new RegExp(kw).test(text); } catch { return text.includes(kw); } });
    if (hit) { hitQuestions++; typeHit = true; } else misses.push({ questionId: qid, typeId: t.draftTypeId, text });
  });
  if (typeHit) hitTypes++;
}

const payload = {
  schema: 'shouzhong/p200/p401-ywyy-map-option-a-simulation/v0.1',
  generatedAt: new Date().toISOString(),
  advisory: true,
  writesP401: false,
  boundary: 'P-200 只读结构模拟：只在内存副本中校验 P-401 build-relations 的节/题型/节点约束，不写 P-401、map、types、question-map 或 content。',
  sourceDesignSha256: sha256(dbuf),
  sourceTypesSha256: sha256(tbuf),
  sourceMapSha256: sha256(mbuf),
  baselineWithoutMapChange: baseline,
  optionAWithExamMapSections: optionA,
  keywordSelfCoverage: { typesTotal: totalTypes, typesWithAtLeastOneKeywordHit: hitTypes, questionsTotal: totalQuestions, questionsWithIntendedTypeKeywordHit: hitQuestions, misses },
  conclusion: baseline.ok ? 'BASELINE_UNEXPECTED_OK' : optionA.ok ? 'OPTION_A_STRUCTURALLY_VALID_BASELINE_BLOCKED_BY_MAP' : 'OPTION_A_STILL_HAS_ERRORS'
};
fs.writeFileSync(OUT, JSON.stringify(payload, null, 2) + '\n', 'utf8');
console.log(`OPTION_A_SIM baseline.ok=${baseline.ok} baseline.errors=${baseline.errors.length} baseline.draftSectionsOk=${baseline.draftSectionsOk}/12 baseline.draftTypesOk=${baseline.draftTypesOk}/33`);
console.log(`OPTION_A_SIM optionA.ok=${optionA.ok} optionA.errors=${optionA.errors.length} optionA.sections=${optionA.okSections}/${optionA.sectionCount} optionA.types=${optionA.okTypes}/${optionA.typeCount} draftSec=${optionA.draftSectionsOk}/12 draftTypes=${optionA.draftTypesOk}/33`);
console.log(`OPTION_A_SIM keywordSelfCoverage types=${hitTypes}/${totalTypes} questions=${hitQuestions}/${totalQuestions} misses=${misses.length}`);
console.log(`CONCLUSION ${payload.conclusion}`);
