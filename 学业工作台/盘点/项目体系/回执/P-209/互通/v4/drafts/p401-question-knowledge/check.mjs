// P209 互通 v4 草案只读验收：p401-question-knowledge
// 只读取目标文件与 v1/v2 证据文件；绝不写盘、不联网、不执行目标项目脚本。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRAFT_ID = 'p401-question-knowledge';
const HERE = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 12; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', '盘点', '项目体系', '回执'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  return null;
}
const ROOT = findRepoRoot(HERE);
const P = (rel) => path.join(ROOT, ...rel.split('/'));
const exists = (rel) => { try { return fs.existsSync(P(rel)); } catch { return false; } };
function readText(rel) { try { return fs.readFileSync(P(rel), 'utf8'); } catch { return null; } }
function readJson(rel) {
  const t = readText(rel);
  if (t === null) return { missing: true };
  try { return { value: JSON.parse(t) }; } catch (e) { return { parseError: e.message }; }
}
function lineOf(text, needle) {
  if (text == null) return null;
  const i = text.split(/\r?\n/).findIndex((l) => l.includes(needle));
  return i < 0 ? null : i + 1;
}
const clip = (s, n = 220) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};

const QM = '学业工作台/content/learning/question-map.json';
const GEN = '学业工作台/应用/scripts/build-relations.mjs';
const MAP = '学业工作台/content/learning/question-knowledge-map.v1.json';
const V1IDX = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json';
const V1LAYER = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json';
const CAND = '学业工作台/盘点/项目体系/回执/P-200/p401-candidate-merge-pack-isolated/candidate-question-relations-163.json';
const V2IDX = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json';

let draft = null;
try { draft = JSON.parse(fs.readFileSync(path.join(HERE, 'draft.json'), 'utf8')); } catch { draft = null; }
const counts = draft ? {
  fields: (draft.fields || []).length,
  ops: (draft.ops || []).length,
  acceptance: (draft.acceptance || []).length
} : { fields: '?', ops: '?', acceptance: '?' };

const lines = [];
const out = (s) => lines.push(s);

// ---------- 基线证据（只读，不计入采纳率） ----------
const qmR = readJson(QM);
const genText = readText(GEN);
const v1IdxR = readJson(V1IDX);
const layerR = readJson(V1LAYER);
const candR = readJson(CAND);
const v2R = readJson(V2IDX);

const baseline = [];
if (qmR.value) {
  const qm = qmR.value;
  const gk = (qm.entries || []).filter((e) => String(e.id).startsWith('GK2026-'));
  const gkActive = gk.filter((e) => e.status === 'active').length;
  const gkUnmapped = (qm.unmapped || []).filter((u) => String(u.id).startsWith('GK2026-')).length;
  baseline.push(`question-map.json schema=${qm.schema} entries=${(qm.entries || []).length} unmapped=${(qm.unmapped || []).length} GK-active=${gkActive} GK-unmapped=${gkUnmapped}（现盘基线 815/76/3/72）`);
} else {
  baseline.push(`question-map.json 不可读：${qmR.missing ? 'missing' : qmR.parseError}`);
}
if (v1IdxR.value?.summary) {
  baseline.push(`v1数据互通索引 summary.directQuestionKnowledgeLinks=${v1IdxR.value.summary.directQuestionKnowledgeLinks} pendingP401=${v1IdxR.value.summary.pendingP401}（基线 0/true）`);
}
if (layerR.value?.judgmentRecallUnits) {
  const units = layerR.value.judgmentRecallUnits;
  const know = units.filter((u) => u.layer === 'knowledge');
  const withQ = know.filter((u) => u.questionId || u.questionIds || (Array.isArray(u.questionIds) && u.questionIds.length)).length;
  baseline.push(`v1学习吸收层 knowledge单元=${know.length} 带题号外键=${withQ}（基线 825/0；id=P206-EXAM-*，字段 knowledgeCardId/p206RecordId）`);
}
if (candR.value) {
  const n = Object.keys(candR.value).length;
  const sample = candR.value[Object.keys(candR.value)[0]] || {};
  const hasKnow = Object.keys(sample).some((k) => /know|exam|record/i.test(k));
  baseline.push(`P-200候选包=${n}键 样例字段=[${Object.keys(sample).join(',')}] 含knowledge/exam字段=${hasKnow}（一律 candidate-not-official，标记由 v2 索引赋予）`);
}
if (v2R.value?.summary?.relation) {
  const r = v2R.value.summary.relation;
  baseline.push(`v2索引 summary.relation active=${r.active} unmapped=${r.unmapped} absent=${r.absent} candidateNotOfficial=${r.candidateNotOfficial} candidateOnly=${r.candidateOnly} blockedOnP401=${r.blockedOnP401}`);
}
const genLine = lineOf(genText, 'const questionMapOut = {');
baseline.push(`生成器 build-relations.mjs questionMapOut 起始行=L${genLine == null ? '?' : genLine}；含 questionKnowledgeRef=${genText ? genText.includes('questionKnowledgeRef') : '文件不可读'}`);

// ---------- DRIFT 前置：既有目标文件缺失/主形状变化 ----------
const driftReasons = [];
if (!ROOT) driftReasons.push('无法从 check.mjs 位置定位仓库根（应含 学业工作台/盘点/项目体系/回执）');
if (qmR.missing) driftReasons.push(`既有目标文件缺失：${QM}`);
else if (qmR.parseError) driftReasons.push(`question-map.json JSON 不可解析：${clip(qmR.parseError)}`);
else if (qmR.value.schema !== 'learning/question-map/v1') driftReasons.push(`question-map.json schema 已变为 ${qmR.value.schema}（前置假设 learning/question-map/v1），需重出草案`);
if (genText === null) driftReasons.push(`生成器缺失：${GEN}`);

// ---------- 验收项 ----------
const mapR = readJson(MAP);
const checks = [];
const add = (id, state, evidence) => checks.push({ id, state, evidence });

const CARD_RE = /^[A-Z]{2}-GN-\d{3}$/;
const RECORD_RE = /^P206-EXAM-\d{4}$/;
const SOURCES = new Set(['P-401', 'P-206', 'v1']);
const CONF = new Set(['high', 'medium', 'low']);

function mapData() {
  if (mapR.missing) return { kind: 'missing' };
  if (mapR.parseError) return { kind: 'badjson', error: mapR.parseError };
  return { kind: 'ok', m: mapR.value };
}

// A1 文件/schema/占位纪律
{
  const d = mapData();
  if (d.kind === 'missing') {
    add('A1', 'PENDING', `新增映射文件尚未创建：${MAP}（op add 未应用）`);
  } else if (d.kind === 'badjson') {
    add('A1', 'FAIL', `映射文件存在但 JSON 不可解析：${clip(d.error)}`);
  } else {
    const m = d.m;
    const p = [];
    if (m.schema !== 'learning/question-knowledge-map/v1') p.push(`schema=${m.schema}`);
    for (const k of ['byQuestionId', 'byKnowledgeCardId', 'summary']) {
      if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) p.push(`缺对象字段 ${k}`);
    }
    if (!['pending-official', 'partial-official', 'official'].includes(m.status)) p.push(`status 非法：${m.status}`);
    if (m.status === 'pending-official' && m.byQuestionId && Object.keys(m.byQuestionId).length) p.push('pending-official 状态 byQuestionId 必须为空对象');
    if (m.status === 'pending-official' && m.byKnowledgeCardId && Object.keys(m.byKnowledgeCardId).length) p.push('pending-official 状态 byKnowledgeCardId 必须为空对象');
    if (m.status === 'pending-official') {
      const ph = m.placeholderExample || {};
      if (ph.pending !== true) p.push('placeholderExample.pending 必须为 true');
      if (ph.questionId !== null) p.push('placeholderExample.questionId 必须为 null');
      for (const k of ['knowledgeCardIds', 'knowledgeRecordIds']) {
        if (!Array.isArray(ph[k]) || ph[k].length !== 0) p.push(`placeholderExample.${k} 必须为空数组`);
      }
    }
    add('A1', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : `schema/顶层结构合法，status=${m.status}，占位纪律通过`);
  }
}

// A2 证据可回溯 + 无候选冒充
{
  const d = mapData();
  if (d.kind === 'missing') {
    add('A2', 'PENDING', '映射文件不存在，无边可核（待 P-401 填值）');
  } else if (d.kind === 'badjson') {
    add('A2', 'FAIL', '映射文件 JSON 不可解析，无法核证据');
  } else {
    const m = d.m;
    const p = [];
    let edgeCount = 0;
    for (const [qid, e] of Object.entries(m.byQuestionId || {})) {
      if (!e || typeof e !== 'object' || Array.isArray(e)) { p.push(`${qid} 条目非对象`); continue; }
      const cards = Array.isArray(e.knowledgeCardIds) ? e.knowledgeCardIds : [];
      const records = Array.isArray(e.knowledgeRecordIds) ? e.knowledgeRecordIds : [];
      if (!Array.isArray(e.knowledgeCardIds) || !Array.isArray(e.knowledgeRecordIds)) p.push(`${qid} 的 knowledgeCardIds/knowledgeRecordIds 必须为数组`);
      edgeCount += cards.length + records.length;
      for (const c of cards) if (!CARD_RE.test(c)) p.push(`${qid} knowledgeCardId 格式非法：${c}`);
      for (const r of records) if (!RECORD_RE.test(r)) p.push(`${qid} knowledgeRecordId 格式非法：${r}`);
      if (cards.length || records.length) {
        if (typeof e.evidenceRef !== 'string' || !e.evidenceRef.trim()) p.push(`${qid} 非空边缺 evidenceRef`);
        else {
          const filePart = e.evidenceRef.split('#')[0];
          if (filePart && !exists(filePart)) p.push(`${qid} evidenceRef 指向文件不存在：${filePart}`);
          const stripped = e.evidenceRef.replace(/candidate-question-relations-163\.json/g, '');
          const onlyCandidate = e.evidenceRef.includes('candidate-question-relations-163')
            && !/(question-map\.json|admission-status\.json|p401-decision|裁定单|decision)/i.test(stripped);
          if (onlyCandidate) p.push(`${qid} evidenceRef 仅指向候选包，候选不得冒充正式关系`);
        }
        if (!SOURCES.has(e.source)) p.push(`${qid} source 非法：${e.source}（允许 P-401/P-206/v1）`);
        if (!CONF.has(e.confidence)) p.push(`${qid} confidence 非法：${e.confidence}`);
        if (e.promotionStatus !== 'official') p.push(`${qid} 非空边必须 promotionStatus=official（候选/待裁定不得入正式表）`);
      }
    }
    add('A2', p.length ? 'FAIL' : 'PASS', p.length ? p.slice(0, 6).join('；') + (p.length > 6 ? `；等 ${p.length} 项` : '') : `全部 ${edgeCount} 条边证据/格式/准入状态通过（空表时 vacuous pass）`);
  }
}

// A3 双向一致 + summary
{
  const d = mapData();
  if (d.kind === 'missing') {
    add('A3', 'PENDING', '映射文件不存在，双向索引与计数待核');
  } else if (d.kind === 'badjson') {
    add('A3', 'FAIL', '映射文件 JSON 不可解析，无法核双向一致');
  } else {
    const m = d.m;
    const fwd = m.byQuestionId || {};
    const rev = m.byKnowledgeCardId || {};
    const p = [];
    for (const [qid, e] of Object.entries(fwd)) {
      for (const c of ((e && e.knowledgeCardIds) || [])) {
        const r = rev[c];
        if (!r || !Array.isArray(r.questionIds) || !r.questionIds.includes(qid)) p.push(`反向缺边 byKnowledgeCardId[${c}].questionIds 不含 ${qid}`);
      }
    }
    for (const [c, r] of Object.entries(rev)) {
      for (const qid of (r.questionIds || [])) {
        const e = fwd[qid];
        if (!e || !Array.isArray(e.knowledgeCardIds) || !e.knowledgeCardIds.includes(c)) p.push(`正向缺边 byQuestionId[${qid}].knowledgeCardIds 不含 ${c}`);
      }
    }
    const cardEdges = Object.values(fwd).reduce((n, e) => n + ((e && e.knowledgeCardIds || []).length), 0);
    const recEdges = Object.values(fwd).reduce((n, e) => n + ((e && e.knowledgeRecordIds || []).length), 0);
    const officialEdges = Object.values(fwd).reduce((n, e) => n + (e && e.promotionStatus === 'official' ? (e.knowledgeCardIds || []).length + (e.knowledgeRecordIds || []).length : 0), 0);
    const expect = {
      questionCount: Object.keys(fwd).length,
      knowledgeCardCount: Object.keys(rev).length,
      edgeCount: cardEdges + recEdges,
      officialEdgeCount: officialEdges
    };
    if (!m.summary || typeof m.summary !== 'object') p.push('summary 缺失');
    else for (const [k, v] of Object.entries(expect)) {
      if (m.summary[k] !== v) p.push(`summary.${k}=${m.summary[k]} 与表体 ${v} 不一致`);
    }
    add('A3', p.length ? 'FAIL' : 'PASS', p.length ? p.slice(0, 6).join('；') : `双向一致；计数 ${JSON.stringify(expect)}`);
  }
}

// A4 question-map 指针 + 生成器同步
{
  const qm = qmR.value;
  const ptr = qm ? qm.questionKnowledgeRef : undefined;
  const ptrPresent = ptr && typeof ptr === 'object' && !Array.isArray(ptr);
  const genHas = genText !== null && genText.includes('questionKnowledgeRef');
  if (!ptrPresent && !genHas) {
    add('A4', 'PENDING', `question-map.json#/questionKnowledgeRef 不存在，生成器也未同步（L${genLine == null ? '?' : genLine} questionMapOut）`);
  } else {
    const p = [];
    if (ptrPresent) {
      if (ptr.mapPath !== MAP) p.push(`指针 mapPath=${clip(ptr.mapPath, 120)}，应为 ${MAP}`);
      if (ptr.schema !== 'learning/question-knowledge-map/v1') p.push(`指针 schema=${ptr.schema}`);
      if (!exists(MAP)) p.push('指针指向的映射文件不存在（悬空指针）');
      else {
        const mr = readJson(MAP);
        if (mr.value && ptr.status && mr.value.status !== ptr.status) p.push(`指针 status=${ptr.status} 与映射文件 status=${mr.value.status} 不一致`);
      }
    } else {
      p.push('生成器已含 questionKnowledgeRef，但 question-map.json 尚未重生成（缺顶层指针）');
    }
    if (!genHas) p.push('生成器 build-relations.mjs 未同步输出指针，重跑会覆盖手写字段');
    add('A4', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : '顶层指针就位且生成器同步，mapPath/schema/status 一致');
  }
}

// A5 既有 question-map 形状不破坏（仅在有采纳信号时复核；无信号 PENDING，避免 PASS 假象）
{
  const qm = qmR.value;
  const adoption = (qm && qm.questionKnowledgeRef) || exists(MAP) || (genText && genText.includes('questionKnowledgeRef'));
  if (!adoption) {
    add('A5', 'PENDING', '尚无采纳信号；现状基线已在 BASELINE 记录（815/76，GK active 3），采纳后复核增量不破坏');
  } else if (!qm) {
    add('A5', 'FAIL', 'question-map.json 不可读，无法复核既有字段');
  } else {
    const p = [];
    for (const k of ['schema', 'note', 'counts', 'entries', 'unmapped']) if (!(k in qm)) p.push(`既有顶层键缺失：${k}`);
    if (!Array.isArray(qm.entries) || !Array.isArray(qm.unmapped)) p.push('entries/unmapped 必须仍为数组');
    else {
      let bad = 0;
      for (const e of qm.entries) {
        if (!e || !e.id || !e.secId || !e.typeId) { bad++; if (bad <= 3) p.push(`entry 核心键缺失：${e && e.id ? e.id : '(无 id)'}`); }
      }
      if (bad > 3) p.push(`另有 ${bad - 3} 条 entry 核心键缺失`);
      if (qm.counts && qm.counts.mapped !== qm.entries.length) p.push(`counts.mapped=${qm.counts.mapped} 与 entries.length=${qm.entries.length} 不一致`);
      if (qm.counts && qm.counts.unmapped !== qm.unmapped.length) p.push(`counts.unmapped=${qm.counts.unmapped} 与 unmapped.length=${qm.unmapped.length} 不一致`);
    }
    add('A5', p.length ? 'FAIL' : 'PASS', p.length ? p.join('；') : '既有五顶层键/数组/entry 核心键与 counts 自洽，改动为纯增量');
  }
}

// ---------- 汇总 ----------
const passed = checks.filter((c) => c.state === 'PASS').length;
const total = checks.length;
let state;
if (driftReasons.length) state = 'DRIFT';
else if (checks.every((c) => c.state === 'PASS')) state = 'PASS';
else if (checks.some((c) => c.state === 'PASS' || c.state === 'FAIL')) state = 'PARTIAL';
else state = 'PENDING';

out(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${counts.fields} ops=${counts.ops} acceptance=${counts.acceptance} state=${state}`);
for (const b of baseline) out(`[BASELINE] ${b}`);
if (driftReasons.length) for (const r of driftReasons) out(`[DRIFT] ${r}`);
for (const c of checks) out(`[${c.id}] ${c.state} ${c.evidence}`);
out(`P209_V4_DRAFT ${DRAFT_ID} ${state} ${passed}/${total} checks`);

process.stdout.write(lines.join('\n') + '\n');
process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
