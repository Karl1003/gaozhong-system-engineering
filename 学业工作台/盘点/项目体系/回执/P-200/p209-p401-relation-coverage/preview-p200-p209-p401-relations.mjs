import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCHEMA = 'shouzhong/p200/p209-p401-relation-preview/v0.2';
const here = path.dirname(fileURLToPath(import.meta.url));
const PT = path.resolve(here, '..', '..', '..');
const COVERAGE = path.join(here, '20261230-P200-P209-P401题关系覆盖单.json');
const MATRIX = path.join(here, '..', 'p209-method-cards-bridge', '20261230-P200-P209方法卡回顾投影总桥.json');
const PROJECTOR = path.join(here, '..', 'p209-v7-review-bridge', 'project-p209-v7-review.mjs');
const TYPES = path.join(PT, '..', '..', 'content', 'learning', 'types.json');
const pad = (n) => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nowIso = (d = new Date()) => `${localDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}+08:00`;

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const val = (flag) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
const help = `P-200 × P-209 → P-401 题关系预检器（只读预览，不写 P-401）
用法：
  node preview-p200-p209-p401-relations.mjs --relations <关系JSON> [--scope method-cards|all] [--strict-p401-types] [--today YYYY-MM-DD] [--json] [--out <输出JSON>]
  node preview-p200-p209-p401-relations.mjs --self-test
  node preview-p200-p209-p401-relations.mjs --help
关系JSON 支持：
  1) { "GK2026-SX-06": { subject, secId, typeId, unitId?, level, status? }, ... }
  2) [{ questionId, subject, secId, typeId, unitId?, level, status? }, ...]
  3) { "relations": { ... } } 或 { "relations": [ ... ] }
范围：
  method-cards（默认）以 149 张方法卡逐卡预演；
  all 追加物理剩余 14 题（无方法卡，不投影；仅校验候选关系字段是否齐备）。
严格校验：
  --strict-p401-types 额外核对 secId/typeId 是否存在于 P-401 types.json 且 subject 匹配（E_P401_TYPE_NOT_FOUND / E_P401_TYPE_SUBJECT_MISMATCH）。
说明：不补默认 secId/typeId/unitId，不写任何正式文件。`;

if (has('--help') || args.length === 0) {
  console.log(help);
  process.exit(0);
}

const coverage = JSON.parse(fs.readFileSync(COVERAGE, 'utf8'));
const matrix = JSON.parse(fs.readFileSync(MATRIX, 'utf8'));
const projector = await import(pathToFileURL(PROJECTOR).href);
const rows = coverage.rows;
const remainingRows = coverage.remainingSubject?.rows || [];
const selectedToday = val('--today') || coverage.liveProjection?.today || localDate();
const selectedScope = val('--scope') || 'method-cards';
const strictP401Types = has('--strict-p401-types');
const p401Types = JSON.parse(fs.readFileSync(TYPES, 'utf8'));
if (!['method-cards', 'all'].includes(selectedScope)) {
  console.error(`--scope 只支持 method-cards 或 all，收到：${selectedScope}`);
  process.exit(2);
}

const cardCache = new Map();
function versionData(version) {
  if (cardCache.has(version)) return cardCache.get(version);
  const v = matrix.versions.find((x) => x.version === version);
  if (!v) throw new Error(`E_VERSION_UNKNOWN ${version}`);
  const cards = JSON.parse(fs.readFileSync(path.join(PT, v.runtimes.cards.path), 'utf8')).cards || [];
  const data = { cards, byId: new Map(cards.map((c) => [c.id, c])) };
  cardCache.set(version, data);
  return data;
}

function sampleRecord(today) {
  return { status: 'relearn', errorType: '题关系预检', thought: '', rule: '缺关系阻断、有真实关系可投影', nextAction: '回炉重做', at: today };
}

function missingRelationFields(relation) {
  if (!relation || typeof relation !== 'object' || Array.isArray(relation)) return ['relation'];
  return ['subject', 'secId', 'typeId'].filter((k) => typeof relation[k] !== 'string' || !relation[k].trim());
}

function checkP401Type(relation) {
  const sec = (p401Types.sections || {})[relation.secId];
  if (!sec) return { ok: false, code: 'E_P401_TYPE_NOT_FOUND', detail: { secId: relation.secId, secIdExists: false, typeIdExists: false } };
  const typeIds = new Set((sec.types || []).map((t) => t.id));
  if (sec.subject && relation.subject && sec.subject !== relation.subject) return { ok: false, code: 'E_P401_TYPE_SUBJECT_MISMATCH', detail: { secId: relation.secId, secIdExists: true, typeIdExists: typeIds.has(relation.typeId), expectedSubject: sec.subject, gotSubject: relation.subject } };
  if (!typeIds.has(relation.typeId)) return { ok: false, code: 'E_P401_TYPE_NOT_FOUND', detail: { secId: relation.secId, secIdExists: true, typeIdExists: false, typeId: relation.typeId } };
  return { ok: true, code: null, detail: { secId: relation.secId, secIdExists: true, typeIdExists: true } };
}

function probeCard(card, relation, version, today, strict = false) {
  const missingFields = missingRelationFields(relation);
  if (missingFields.length) return { status: 'BLOCKED', code: 'E_RELATION_FIELD', missingFields, taskIds: [] };
  if (strict) {
    const t = checkP401Type(relation);
    if (!t.ok) return { status: 'BLOCKED', code: t.code, typeDetail: t.detail, taskIds: [] };
  }
  try {
    const out = projector.projectV7Review({ reviewRecords: { [card.id]: sampleRecord(today) }, cards: versionData(version).cards, questionRelations: { [card.questionId]: relation }, today });
    return { status: 'PROJECTED', code: null, taskIds: (out.tasks || []).map((t) => t.p204Task.taskId) };
  } catch (e) {
    return { status: 'BLOCKED', code: e.code || 'E_UNKNOWN', message: String(e.message || '').slice(0, 200), missingQuestionIds: e.detail?.missingQuestionIds || [] };
  }
}

function normalizeRelations(input) {
  let src = input && typeof input === 'object' && input.relations !== undefined ? input.relations : input;
  const out = {};
  const errors = [];
  if (Array.isArray(src)) {
    for (const [i, e] of src.entries()) {
      if (!e || typeof e !== 'object') { errors.push(`array[${i}] 非对象`); continue; }
      const qid = e.questionId || e.id;
      if (!qid) { errors.push(`array[${i}] 缺 questionId`); continue; }
      if (out[qid]) { errors.push(`重复题号 ${qid}`); continue; }
      const { questionId, id, ...rel } = e;
      out[qid] = rel;
    }
  } else if (src && typeof src === 'object') {
    for (const [qid, rel] of Object.entries(src)) {
      if (!qid) { errors.push('空题号'); continue; }
      out[qid] = rel;
    }
  } else {
    errors.push('关系 JSON 必须是对象或数组');
  }
  return { relations: out, errors };
}

function preview(relations, today, scope = 'method-cards', strict = false) {
  const covered = new Set(rows.map((r) => r.questionId));
  const remainingCovered = new Set(remainingRows.map((r) => r.questionId));
  const inScope = (qid) => covered.has(qid) || (scope === 'all' && remainingCovered.has(qid));
  const extraRelationIds = Object.keys(relations).filter((qid) => !inScope(qid)).sort();
  const results = [];
  for (const row of rows) {
    if (!Object.prototype.hasOwnProperty.call(relations, row.questionId)) {
      results.push({ cardId: row.cardId, questionId: row.questionId, version: row.version, subjectCode: row.subjectCode, status: 'MISSING_RELATION', code: 'E_QUESTION_RELATION', taskIds: [] });
      continue;
    }
    const p = probeCard({ id: row.cardId, questionId: row.questionId }, relations[row.questionId], row.version, today, strict);
    results.push({ cardId: row.cardId, questionId: row.questionId, version: row.version, subjectCode: row.subjectCode, ...p });
  }
  const remainingResults = [];
  if (scope === 'all') {
    for (const row of remainingRows) {
      const provided = Object.prototype.hasOwnProperty.call(relations, row.questionId);
      if (!provided) {
        remainingResults.push({ cardId: null, questionId: row.questionId, version: 'wl-remaining', subjectCode: 'WL', status: 'NO_METHOD_CARD', code: 'NO_METHOD_CARD', relationStatus: 'MISSING_RELATION', taskIds: [] });
        continue;
      }
      const missingFields = missingRelationFields(relations[row.questionId]);
      if (missingFields.length) { remainingResults.push({ cardId: null, questionId: row.questionId, version: 'wl-remaining', subjectCode: 'WL', status: 'NO_METHOD_CARD', code: 'NO_METHOD_CARD', relationStatus: 'INVALID_RELATION', missingFields, taskIds: [] }); continue; }
      if (strict) {
        const t = checkP401Type(relations[row.questionId]);
        if (!t.ok) { remainingResults.push({ cardId: null, questionId: row.questionId, version: 'wl-remaining', subjectCode: 'WL', status: 'NO_METHOD_CARD', code: 'NO_METHOD_CARD', relationStatus: 'INVALID_RELATION', typeCode: t.code, typeDetail: t.detail, taskIds: [] }); continue; }
      }
      remainingResults.push({ cardId: null, questionId: row.questionId, version: 'wl-remaining', subjectCode: 'WL', status: 'NO_METHOD_CARD', code: 'NO_METHOD_CARD', relationStatus: 'RELATION_READY', taskIds: [] });
    }
    results.push(...remainingResults);
  }
  const byVersion = {};
  for (const row of results) {
    const bv = (byVersion[row.version] ||= { total: 0, projected: 0, missingRelation: 0, blocked: 0, noMethodCard: 0 });
    bv.total += 1;
    if (row.status === 'PROJECTED') bv.projected += 1;
    else if (row.status === 'MISSING_RELATION') bv.missingRelation += 1;
    else if (row.status === 'NO_METHOD_CARD') bv.noMethodCard += 1;
    else bv.blocked += 1;
  }
  const byBlockCode = {};
  for (const r of results.filter((x) => x.status === 'BLOCKED')) byBlockCode[r.code] = (byBlockCode[r.code] || 0) + 1;
  const methodResults = results.filter((r) => r.version !== 'wl-remaining');
  const remainingScope = scope === 'all' ? {
    total: remainingResults.length,
    noMethodCard: remainingResults.length,
    relationProvided: remainingResults.filter((r) => r.relationStatus !== 'MISSING_RELATION').length,
    relationReady: remainingResults.filter((r) => r.relationStatus === 'RELATION_READY').length,
    relationInvalid: remainingResults.filter((r) => r.relationStatus === 'INVALID_RELATION').length,
    relationMissing: remainingResults.filter((r) => r.relationStatus === 'MISSING_RELATION').length,
  } : { total: 0, noMethodCard: 0, relationProvided: 0, relationReady: 0, relationInvalid: 0, relationMissing: 0 };
  return {
    schema: SCHEMA,
    generatedAt: nowIso(),
    today,
    scope: { mode: scope, methodCards: rows.length, questions: covered.size, remainingNoMethodCard: scope === 'all' ? remainingRows.length : 0, totalQuestions: scope === 'all' ? covered.size + remainingRows.length : covered.size, strictP401Types: strict },
    inputEntries: Object.keys(relations).length,
    summary: {
      total: results.length,
      projected: results.filter((r) => r.status === 'PROJECTED').length,
      missingRelation: methodResults.filter((r) => r.status === 'MISSING_RELATION').length,
      blocked: methodResults.filter((r) => r.status === 'BLOCKED').length,
      noMethodCard: remainingScope.total,
      extraRelations: extraRelationIds.length,
      byBlockCode,
      byVersion,
      remaining: remainingScope,
    },
    missingRelationIds: methodResults.filter((r) => r.status === 'MISSING_RELATION').map((r) => r.questionId),
    remainingNoMethodCardIds: remainingResults.map((r) => r.questionId),
    remainingRelationStatus: remainingResults.map((r) => ({ questionId: r.questionId, relationStatus: r.relationStatus, missingFields: r.missingFields || [], ...(r.typeCode ? { typeCode: r.typeCode, typeDetail: r.typeDetail } : {}) })),
    extraRelationIds,
    blocked: methodResults.filter((r) => r.status === 'BLOCKED').map((r) => ({ cardId: r.cardId, questionId: r.questionId, code: r.code, missingFields: r.missingFields || [], message: r.message || '', ...(r.typeDetail ? { typeDetail: r.typeDetail } : {}) })),
    results,
  };
}

if (has('--self-test')) {
  let pass = 0; let total = 0;
  const ok = (name, cond, detail = '') => { total += 1; if (cond) { pass += 1; console.log(`PASS ${name}`); } else { console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); } };
  const live3 = coverage.liveProjection.questionRelations;
  const r06 = rows.find((r) => r.questionId === 'GK2026-SX-06');
  const r01 = rows.find((r) => r.questionId === 'GK2026-SX-01');
  const card06 = versionData('v7').byId.get(r06.cardId);
  const card01 = versionData('v7').byId.get(r01.cardId);
  const good = probeCard(card06, live3['GK2026-SX-06'], 'v7', selectedToday);
  ok('现有 SX-06 真实关系可投影', good.status === 'PROJECTED' && good.taskIds.includes('SX-4-2-relearn'), JSON.stringify(good));
  const badSec = probeCard(card06, { ...live3['GK2026-SX-06'], secId: '' }, 'v7', selectedToday);
  ok('空 secId 被预检阻断 E_RELATION_FIELD（说明：审核投影器本身报 E_UNIT_ID）', badSec.status === 'BLOCKED' && badSec.code === 'E_RELATION_FIELD' && badSec.missingFields.includes('secId'), JSON.stringify(badSec));
  const badType = probeCard(card06, { ...live3['GK2026-SX-06'], typeId: '' }, 'v7', selectedToday);
  ok('空 typeId 被预检阻断 E_RELATION_FIELD（审核投影器不消费 typeId，但正式 P-401 关系必须给）', badType.status === 'BLOCKED' && badType.code === 'E_RELATION_FIELD' && badType.missingFields.includes('typeId'), JSON.stringify(badType));
  const badSubject = probeCard(card06, { ...live3['GK2026-SX-06'], subject: '' }, 'v7', selectedToday);
  ok('空 subject 被预检阻断 E_RELATION_FIELD', badSubject.status === 'BLOCKED' && badSubject.code === 'E_RELATION_FIELD' && badSubject.missingFields.includes('subject'), JSON.stringify(badSubject));
  const badShape = probeCard(card06, null, 'v7', selectedToday);
  ok('非对象关系被预检阻断 E_RELATION_FIELD', badShape.status === 'BLOCKED' && badShape.code === 'E_RELATION_FIELD' && badShape.missingFields.includes('relation'), JSON.stringify(badShape));
  const preview3 = preview(live3, selectedToday);
  ok('live 3 条：3 projected / 146 missing / 0 blocked / 0 extra', preview3.summary.projected === 3 && preview3.summary.missingRelation === 146 && preview3.summary.blocked === 0 && preview3.summary.extraRelations === 0, JSON.stringify(preview3.summary));
  ok('live 3 条：v7 3 projected/16 missing，v9 19 missing，v10 22 missing，v13 22 missing，v14 67 missing', preview3.summary.byVersion.v7.projected === 3 && preview3.summary.byVersion.v7.missingRelation === 16 && preview3.summary.byVersion.v9.missingRelation === 19 && preview3.summary.byVersion.v10.missingRelation === 22 && preview3.summary.byVersion.v13.missingRelation === 22 && preview3.summary.byVersion.v14.missingRelation === 67, JSON.stringify(preview3.summary.byVersion));
  ok('SX-01 无关系被标 MISSING_RELATION', preview3.results.find((r) => r.questionId === 'GK2026-SX-01').status === 'MISSING_RELATION');
  ok('非法关系进入 blocked 不改 missing 计数', (() => { const p = preview({ ...live3, 'GK2026-SX-01': { subject: 'SX', secId: '', typeId: '', level: 'C' } }, selectedToday); return p.summary.projected === 3 && p.summary.blocked === 1 && p.summary.missingRelation === 145 && p.blocked[0].questionId === 'GK2026-SX-01'; })(), JSON.stringify(preview({ ...live3, 'GK2026-SX-01': { subject: 'SX', secId: '', typeId: '', level: 'C' } }, selectedToday).summary));
  const extra = preview({ ...live3, 'GK2026-XX-999': { subject: 'SX', secId: 'SX-4-2', typeId: 'SX-4-2-T2' } }, selectedToday);
  ok('范围外题号进入 extraRelationIds 且不参与 149', extra.summary.extraRelations === 1 && extra.extraRelationIds.includes('GK2026-XX-999') && extra.results.length === 149);
  const arr = normalizeRelations([{ questionId: 'GK2026-SX-06', ...live3['GK2026-SX-06'] }, { id: 'GK2026-SX-13', ...live3['GK2026-SX-13'] }]);
  ok('数组输入支持 questionId/id', arr.errors.length === 0 && Object.keys(arr.relations).length === 2 && arr.relations['GK2026-SX-06'].subject === 'SX' && arr.relations['GK2026-SX-13'].secId === 'SX-5-4', JSON.stringify(arr.errors));
  const wrapped = normalizeRelations({ relations: live3 });
  ok('wrapper relations 对象支持', wrapped.errors.length === 0 && Object.keys(wrapped.relations).length === 3);
  const all163 = preview(live3, selectedToday, 'all');
  ok('--scope all：149 方法卡 + 14 物理 = 163，PROJECTED 3 / MISSING 146 / NO_METHOD_CARD 14，WL 关系缺 14', all163.results.length === 163 && all163.scope.totalQuestions === 163 && all163.summary.projected === 3 && all163.summary.missingRelation === 146 && all163.summary.blocked === 0 && all163.summary.noMethodCard === 14 && all163.summary.remaining.relationMissing === 14 && all163.summary.extraRelations === 0 && all163.summary.byVersion['wl-remaining'].noMethodCard === 14, JSON.stringify(all163.summary));
  const allWl = preview({ ...live3, 'GK2026-WL-01': { subject: 'WL', secId: 'WL-1-1', typeId: 'WL-1-1-T1', level: 'C' }, 'GK2026-WL-02': { subject: 'WL', secId: '', typeId: 'WL-1-1-T1' } }, selectedToday, 'all');
  ok('--scope all：WL 候选关系分 RELATION_READY / INVALID_RELATION，不参与投影、不算范围外', allWl.summary.remaining.total === 14 && allWl.summary.remaining.relationProvided === 2 && allWl.summary.remaining.relationReady === 1 && allWl.summary.remaining.relationInvalid === 1 && allWl.summary.remaining.relationMissing === 12 && allWl.summary.projected === 3 && allWl.summary.extraRelations === 0 && allWl.remainingRelationStatus.find((x) => x.questionId === 'GK2026-WL-01').relationStatus === 'RELATION_READY' && allWl.remainingRelationStatus.find((x) => x.questionId === 'GK2026-WL-02').missingFields.includes('secId') && allWl.results.length === 163, JSON.stringify(allWl.summary.remaining));
  const strictLive = preview(live3, selectedToday, 'method-cards', true);
  ok('--strict-p401-types：3 条真实 active 关系 secId/typeId 均在 P-401 types.json 且 subject 匹配 → PROJECTED 3', strictLive.summary.projected === 3 && strictLive.summary.blocked === 0 && strictLive.scope.strictP401Types === true, JSON.stringify(strictLive.summary));
  const strictBad = preview({ ...live3, 'GK2026-SX-01': { subject: 'SX', secId: 'SX-9-9', typeId: 'SX-9-9-T1', level: 'C' } }, selectedToday, 'method-cards', true);
  ok('--strict-p401-types：不存在的 secId/typeId 阻断 E_P401_TYPE_NOT_FOUND，不进入投影器', strictBad.summary.projected === 3 && strictBad.summary.blocked === 1 && strictBad.summary.missingRelation === 145 && strictBad.blocked[0].questionId === 'GK2026-SX-01' && strictBad.blocked[0].code === 'E_P401_TYPE_NOT_FOUND' && strictBad.blocked[0].typeDetail.secIdExists === false, JSON.stringify(strictBad.blocked));
  const strictWl = preview({ ...live3, 'GK2026-WL-01': { subject: 'WL', secId: 'WL-1-1', typeId: 'WL-1-1-T1', level: 'C' }, 'GK2026-WL-02': { subject: 'WL', secId: 'WL-99-9', typeId: 'WL-99-9-T1', level: 'C' } }, selectedToday, 'all', true);
  ok('--strict-p401-types --scope all：WL-1-1/WL-1-1-T1 合法 READY，WL-99-9 不存在 INVALID_RELATION（E_P401_TYPE_NOT_FOUND）', strictWl.summary.remaining.relationProvided === 2 && strictWl.summary.remaining.relationReady === 1 && strictWl.summary.remaining.relationInvalid === 1 && strictWl.remainingRelationStatus.find((x) => x.questionId === 'GK2026-WL-01').relationStatus === 'RELATION_READY' && strictWl.remainingRelationStatus.find((x) => x.questionId === 'GK2026-WL-02').typeCode === 'E_P401_TYPE_NOT_FOUND' && strictWl.summary.projected === 3 && strictWl.summary.extraRelations === 0, JSON.stringify(strictWl.remainingRelationStatus.slice(0, 2)));
  console.log(`PREVIEW SELFTEST ${pass === total ? 'PASS' : 'FAIL'} ${pass}/${total}`);
  process.exit(pass === total ? 0 : 1);
}

if (!has('--relations')) {
  console.error('缺 --relations <关系JSON>；用 --help 查看用法');
  process.exit(2);
}
const relPath = val('--relations');
if (!relPath || !fs.existsSync(relPath)) {
  console.error(`关系文件不存在：${relPath}`);
  process.exit(2);
}
let parsed;
try { parsed = JSON.parse(fs.readFileSync(relPath, 'utf8')); } catch (e) { console.error(`关系JSON 解析失败：${e.message}`); process.exit(2); }
const normalized = normalizeRelations(parsed);
if (normalized.errors.length) {
  console.error(`关系JSON 结构错误：${normalized.errors.join('；')}`);
  process.exit(2);
}
const report = preview(normalized.relations, selectedToday, selectedScope, strictP401Types);
report.inputPath = relPath;
report.inputErrors = normalized.errors;
if (has('--out')) {
  const outPath = val('--out');
  if (!outPath) { console.error('--out 需要路径'); process.exit(2); }
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
}
if (has('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`P-401 题关系预检 · ${report.today} · scope=${report.scope.mode}${report.scope.strictP401Types ? ' · strict-p401-types' : ''}`);
  if (report.scope.mode === 'all') {
    console.log(`输入 ${report.inputEntries} 条 → 全量 ${report.scope.totalQuestions} 题（149 方法卡 + ${report.scope.remainingNoMethodCard} 物理无方法卡）：PROJECTED ${report.summary.projected} / MISSING_RELATION ${report.summary.missingRelation} / BLOCKED ${report.summary.blocked} / NO_METHOD_CARD ${report.summary.noMethodCard} / 范围外 ${report.summary.extraRelations}`);
    console.log(`  物理剩余 ${report.summary.remaining.total} 题：候选关系已给 ${report.summary.remaining.relationProvided}（字段齐备 ${report.summary.remaining.relationReady} / 非法 ${report.summary.remaining.relationInvalid}），缺关系 ${report.summary.remaining.relationMissing}；无方法卡不投影`);
  } else {
    console.log(`输入 ${report.inputEntries} 条 → 149 张方法卡：PROJECTED ${report.summary.projected} / MISSING_RELATION ${report.summary.missingRelation} / BLOCKED ${report.summary.blocked} / 范围外 ${report.summary.extraRelations}`);
  }
  for (const [v, s] of Object.entries(report.summary.byVersion)) console.log(`  ${v}: total=${s.total} projected=${s.projected} missing=${s.missingRelation} blocked=${s.blocked}${s.noMethodCard ? ` noMethodCard=${s.noMethodCard}` : ''}`);
  if (report.blocked.length) console.log(`  blocked: ${report.blocked.map((b) => `${b.questionId}:${b.code}`).join(', ')}`);
  if (report.extraRelationIds.length) console.log(`  范围外: ${report.extraRelationIds.join(', ')}`);
  console.log('只读预览：未写 P-401/P-209/content/应用；缺关系仍 E_QUESTION_RELATION，非法关系按适配器错误码阻断。');
}
