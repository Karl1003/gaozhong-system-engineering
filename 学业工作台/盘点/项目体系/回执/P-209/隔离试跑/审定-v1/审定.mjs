import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const V19_PATH = path.join(ISO, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const WL_PATH = path.join(ISO, '物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const V26_PATH = path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json');
const BATCH_DIR = path.join(HERE, '批次');
const VERDICT_DIR = path.join(HERE, '结论');
const LEDGER_PATH = path.join(HERE, '审定台账.json');
const REPORT_PATH = path.join(HERE, '审定报告.md');
const INDEX_PATH = path.join(BATCH_DIR, '索引.json');
const DATE = '2026-12-31';
const SCHEMA_VERDICT = 'p209/audit-verdict/v1';

const LAYER_NAME = { K: '考点考法卡', T: '题型卡', C: '复合考法卡', Q: '真题判断卡', M: '题目模型卡' };
const VERDICTS = ['通过', '需修改', '退回'];
const ISSUE_CODES = {
  F1: '事实错误（答案/解析/公式/学科事实与官方或教材不符）',
  F2: '判据不成立（识别/判定/排除三句抓错考法或逻辑不成立）',
  F3: '边界或对比错（boundary 或近邻对比对象不成立、易混点引错）',
  F4: '工具选项错（四选一正确项不对，或错项反馈本身有错/无区分度）',
  F5: '模板化空洞（套话、无题面信息、机械拼接、占位、截断）',
  F6: '表述不清（学生读不懂、术语错、语句残缺、答非所问）',
  F7: '引用断链（题型/复合/考点/题号引用不存在或对不上）',
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const uniq = (a) => [...new Set(a)];
const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const chars = (o) => JSON.stringify(o).length;

function loadSources() {
  const v19 = readJson(V19_PATH);
  const wl = readJson(WL_PATH);
  const v26 = readJson(V26_PATH);
  const sources = {
    v19: { path: '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json', bytes: fs.statSync(V19_PATH).size, sha256: sha256(fs.readFileSync(V19_PATH)), schema: v19.schema, version: v19.version },
    wl: { path: '隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json', bytes: fs.statSync(WL_PATH).size, sha256: sha256(fs.readFileSync(WL_PATH)), schema: wl.schema, version: wl.version },
    v26: { path: '隔离试跑/v26-统一题目模型层/data/unified-model-cards.json', bytes: fs.statSync(V26_PATH).size, sha256: sha256(fs.readFileSync(V26_PATH)), schema: v26.schema, version: v26.version },
  };
  return { v19, wl, v26, sources };
}

function buildRows({ v19, wl, v26 }) {
  const rows = [];
  const superseded = [];
  const SC = { '数学': 'SX', '物理': 'WL', '化学': 'HX', '生物': 'SW', '英语': 'YY', '语文': 'YW', '未分科': 'UN' };
  const push = (layer, card) => rows.push({ cardId: card.id, layer, layerName: LAYER_NAME[layer], subject: card.subject, subjectCode: (card.subjectCode && card.subjectCode !== 'unassigned') ? card.subjectCode : (SC[card.subject] || 'XX'), card });
  for (const c of v19.knowledgeCards) push('K', c);
  for (const c of v19.typeCards) { if (c.subject === '物理') { superseded.push({ cardId: c.id, layer: 'T', by: '物理15题判断卡-v1', reason: 'v19 物理题型卡为结构登记版，正式 v2-split 读物理15题判断卡-v1 同名卡' }); continue; } push('T', c); }
  for (const c of v19.compositeCards) { if (c.subject === '物理') { superseded.push({ cardId: c.id, layer: 'C', by: '物理15题判断卡-v1', reason: 'v19 物理复合卡 questionIds 为空，正式 v2-split 读物理15题判断卡-v1 同名卡' }); continue; } push('C', c); }
  for (const c of v19.questionCards) push('Q', c);
  for (const c of wl.typeCards) push('T', c);
  for (const c of wl.compositeCards) push('C', c);
  for (const c of wl.questionCards) push('Q', c);
  for (const c of v26.modelCards) push('M', c);
  return { rows, superseded };
}

function logicKeys(layer) {
  if (layer === 'K') return ['signal', 'candidate', 'criterion', 'boundary', 'contrast', 'check'];
  if (layer === 'T') return ['signal', 'candidate', 'criterion', 'boundary', 'check'];
  if (layer === 'C') return ['signal', 'candidate', 'components', 'criterion', 'interface', 'boundary', 'check'];
  if (layer === 'Q') return ['signal', 'candidate', 'tool', 'criterion', 'check'];
  return ['signal', 'model', 'tool', 'criterion', 'boundary', 'check'];
}

function textFields(card, layer) {
  const t = [];
  const add = (k, v) => { if (isStr(v)) t.push([k, v]); };
  add('name', card.name); add('howTested', card.howTested); add('think', card.think); add('boundary', card.boundary); add('answerForm', card.answerForm); add('answerCheck', card.answerCheck);
  for (const k of ['see', 'basis', 'steps', 'traps', 'pitfalls', 'order', 'components', 'angles', 'motherQuestions']) if (Array.isArray(card[k])) card[k].forEach((v, i) => isStr(v) && t.push([`${k}[${i}]`, v]));
  if (card.sentenceParts) for (const [k, v] of Object.entries(card.sentenceParts)) add(`sentenceParts.${k}`, v);
  if (card.logic) for (const [k, v] of Object.entries(card.logic)) { if (isStr(v)) add(`logic.${k}`, v); else if (Array.isArray(v)) v.forEach((x, i) => isStr(x) && t.push([`logic.${k}[${i}]`, x])); }
  if (Array.isArray(card.toolChoices)) card.toolChoices.forEach((o, i) => { add(`toolChoices[${i}].name`, o.name); add(`toolChoices[${i}].feedback`, o.feedback); });
  return t;
}

const PLACEHOLDER = /TODO|待补|待填|undefined|\bnull\b|NaN|占位/i;

function machineCheck(row, ctx) {
  const { card, layer, cardId } = row;
  const errors = [];
  const warnings = [];
  const E = (code, msg) => errors.push({ code, msg });
  const W = (code, msg) => warnings.push({ code, msg });

  if (layer === 'K') {
    for (const k of ['id', 'name', 'howTested', 'see', 'think', 'basis', 'boundary', 'sentence', 'sentenceParts', 'logic', 'sourceRefs']) if (!card[k]) E('E_FIELD', `缺字段 ${k}`);
    if (!Array.isArray(card.steps) || card.steps.length === 0 || !isStr(card.steps[0])) E('E_FIELD', 'steps 为空');
    if (!card.basisParts || !isStr(card.basisParts.criterion)) E('E_KEYSTEP', 'basisParts.criterion 为空');
    if (card.stepsSource && card.stepsSource !== 'original-fields') W('W_STEPS_SRC', `stepsSource=${card.stepsSource}`);
    if (card.subjectCode === 'unassigned') W('W_UNASSIGNED', '未分科考点卡，归属待定');
    const contrast = card.logic && card.logic.contrast;
    if (!isStr(contrast)) E('E_FIELD', 'logic.contrast 为空');
    else if (!ctx.kNames.has(contrast) && !ctx.kNamesBySubject.get(card.subject)?.has(contrast)) W('W_CONTRAST', `对比对象「${contrast}」在考点卡名称中找不到同名`);
  } else if (layer === 'T') {
    for (const k of ['id', 'name', 'scope', 'howTested', 'see', 'think', 'basis', 'steps', 'answerForm', 'traps', 'boundary', 'sentenceParts', 'logic']) if (!card[k]) E('E_FIELD', `缺字段 ${k}`);
    if (card.subject === '物理' && !Array.isArray(card.questionIds)) W('W_NO_QIDS', '物理题型卡无 questionIds');
  } else if (layer === 'C') {
    for (const k of ['id', 'name', 'components', 'howCombine', 'see', 'think', 'basis', 'order', 'interface', 'traps', 'boundary', 'sentenceParts', 'logic']) if (!card[k]) E('E_FIELD', `缺字段 ${k}`);
    if (!Array.isArray(card.questionIds) || card.questionIds.length === 0) E('E_NO_QIDS', 'questionIds 为空');
    for (const q of card.questionIds || []) if (!ctx.qIds.has(q)) E('E_REF', `questionIds 引用不存在 ${q}`);
  } else if (layer === 'Q') {
    for (const k of ['id', 'subject', 'type', 'knowledge', 'short', 'toolName', 'see', 'think', 'basis', 'sentence', 'sentenceParts', 'logic', 'steps', 'answerForm', 'answerCheck', 'pitfalls', 'typeCardId']) if (!card[k]) E('E_FIELD', `缺字段 ${k}`);
    if (!Array.isArray(card.toolChoices) || card.toolChoices.length !== 4) E('E_TOOLS', `toolChoices 数量=${card.toolChoices?.length}`);
    else {
      const right = card.toolChoices.filter((o) => o.correct === true);
      if (right.length !== 1) E('E_TOOLS', `toolChoices 正确项=${right.length}`);
      if (!right.some((o) => o.name === card.toolName)) E('E_TOOLS', 'toolName 不在正确项中');
      if (card.toolChoices.some((o) => !isStr(o.name) || !isStr(o.feedback))) E('E_TOOLS', 'toolChoices 有空 name/feedback');
    }
    if (Array.isArray(card.toolExclusions) && card.toolExclusions.length !== 3) W('W_EXCL', `toolExclusions=${card.toolExclusions.length}`);
    if (!Array.isArray(card.steps) || card.steps.length < 2) W('W_STEPS', `steps=${card.steps?.length}`);
    if (card.typeCardId && !ctx.tIds.has(card.typeCardId)) E('E_REF', `typeCardId 不存在 ${card.typeCardId}`);
    for (const cid of card.compositeIds || []) { const cp = ctx.cById.get(cid); if (!cp) E('E_REF', `compositeIds 不存在 ${cid}`); else if (!(cp.questionIds || []).includes(cardId)) E('E_REF', `复合卡 ${cid} 的 questionIds 未回指 ${cardId}`); }
  } else if (layer === 'M') {
    for (const k of ['id', 'subject', 'modelKey', 'name', 'familyId', 'familyName', 'knowledge', 'short', 'toolName', 'aliases', 'see', 'think', 'basis', 'sentenceParts', 'logic', 'steps', 'answerForm', 'answerCheck', 'pitfalls', 'source']) if (!card[k]) E('E_FIELD', `缺字段 ${k}`);
    const fam = ctx.famById.get(card.familyId);
    if (!fam) E('E_REF', `familyId 不存在 ${card.familyId}`);
    else if (!(fam.cardIds || []).includes(cardId)) E('E_REF', `族 ${card.familyId} 未回指 ${cardId}`);
    if (card.familyName !== fam?.name) W('W_FAMILY', 'familyName 与族名不一致');
    if (card.typeCardId && !ctx.tIds.has(card.typeCardId)) E('E_REF', `typeCardId 不存在 ${card.typeCardId}`);
    for (const cid of card.compositeIds || []) { const cp = ctx.cById.get(cid); if (!cp) E('E_REF', `compositeIds 不存在 ${cid}`); else if (!(cp.questionIds || []).some((q) => (card.questionIds || []).includes(q))) E('E_REF', `复合卡 ${cid} 未挂 ${cardId} 的题`); }
    const qc = ctx.qById.get((card.questionIds || [])[0]);
    if (qc && isStr(qc.knowledge) && qc.knowledge !== card.knowledge) W('W_KNOWLEDGE', `knowledge 与题级判断卡不一致：${card.knowledge} ≠ ${qc.knowledge}`);
  }

  const sp = card.sentenceParts || {};
  if (layer !== 'M' || true) {
    if (layer !== 'M') { for (const k of ['recognize', 'judge', 'exclude']) if (!isStr(sp[k])) E('E_SENT', `sentenceParts.${k} 为空`); }
    else { for (const k of ['recognize', 'judge', 'exclude']) if (!isStr(sp[k])) E('E_SENT', `sentenceParts.${k} 为空`); }
  }
  const lg = card.logic || {};
  for (const k of logicKeys(layer)) {
    const v = lg[k];
    if (Array.isArray(v) ? v.length === 0 : !isStr(v)) E('E_LOGIC', `logic.${k} 为空`);
  }

  for (const [field, text] of textFields(card, layer)) {
    if (PLACEHOLDER.test(text)) W('W_PLACEHOLDER', `${field} 含占位词`);
    let depth = 0; let bad = false;
    for (const ch of text) { if (ch === '（' || ch === '(' || ch === '《' || ch === '「') depth++; else if (ch === '）' || ch === ')' || ch === '》' || ch === '」') depth--; if (depth < 0) { bad = true; break; } }
    if (depth !== 0 || bad) W('W_TRUNC', `${field} 括号不闭合或截断`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

function buildContext({ v19, wl, v26, rows }) {  const ctx = {
    kNames: new Set(), kNamesBySubject: new Map(), tIds: new Set(), cById: new Map(), qById: new Map(), qIds: new Set(), famById: new Map(),
  };
  for (const r of rows) {
    const c = r.card;
    if (r.layer === 'K') { ctx.kNames.add(c.name); if (!ctx.kNamesBySubject.has(c.subject)) ctx.kNamesBySubject.set(c.subject, new Set()); ctx.kNamesBySubject.get(c.subject).add(c.name); }
    if (r.layer === 'T') ctx.tIds.add(c.id);
    if (r.layer === 'C') ctx.cById.set(c.id, c);
    if (r.layer === 'Q') { ctx.qById.set(c.id, c); ctx.qIds.add(c.id); }
    if (r.layer === 'M') for (const q of c.questionIds || []) ctx.qIds.add(q);
  }
  for (const f of v26.families || []) ctx.famById.set(f.id, f);
  return ctx;
}

function loadBatches() {
  const index = readJson(INDEX_PATH);
  const batches = index.batches.map((b) => ({ ...b, data: readJson(path.join(BATCH_DIR, b.file)) }));
  return { index, batches };
}

function cmdSlice() {
  fs.mkdirSync(BATCH_DIR, { recursive: true });
  const src = loadSources();
  const { rows, superseded } = buildRows(src);
  const ctx = buildContext({ ...src, rows });
  const budget = 42000;
  const groups = new Map();
  for (const r of rows) { const key = `${r.layer}:${r.subjectCode}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(r); }
  const batches = [];
  for (const [key, list] of groups) {
    const [layer, code] = key.split(':');
    let cur = []; let size = 0; let n = 0;
    const flush = () => {
      if (!cur.length) return;
      n += 1;
      const batchId = `${layer}-${code}-${String(n).padStart(2, '0')}`;
      const file = `${batchId}.json`;
      const payload = {
        schema: 'p209/audit-batch/v1', batchId, layer, layerName: LAYER_NAME[layer], subject: list[0].subject, subjectCode: code, count: cur.length,
        rubric: { verdicts: VERDICTS, issueCodes: ISSUE_CODES, rule: '通过＝判据成立且不误导学生；需修改＝方向对但依据/边界/例证/工具反馈需改；退回＝抓错考法或判据不成立。需修改/退回必须给 issues 与具体改法。' },
        cards: cur.map((r) => ({ cardId: r.cardId, layer, subject: r.subject, card: r.card })),
      };
      fs.writeFileSync(path.join(BATCH_DIR, file), JSON.stringify(payload, null, 1), 'utf8');
      batches.push({ batchId, file, layer, layerName: LAYER_NAME[layer], subject: list[0].subject, subjectCode: code, count: cur.length, chars: size, cardIds: cur.map((x) => x.cardId) });
      cur = []; size = 0;
    };
    for (const r of list) { const c = chars(r.card); if (cur.length && size + c > budget) flush(); cur.push(r); size += c; }
    flush();
  }
  fs.writeFileSync(INDEX_PATH, JSON.stringify({ schema: 'p209/audit-batch-index/v1', generatedAt: DATE, total: batches.length, batches }, null, 1), 'utf8');
  const byLayer = {}; for (const b of batches) byLayer[b.layer] = (byLayer[b.layer] || 0) + b.count;
  console.log(`AUDIT_SLICE_OK batches=${batches.length} rows=${rows.length} superseded=${superseded.length} ${JSON.stringify(byLayer)}`);
}

function cmdAudit() {
  const src = loadSources();
  const { rows, superseded } = buildRows(src);
  const ctx = buildContext({ ...src, rows });
  const prev = fs.existsSync(LEDGER_PATH) ? readJson(LEDGER_PATH) : null;
  const prevById = new Map((prev?.rows || []).map((r) => [`${r.layer}:${r.cardId}`, r]));
  const out = [];
  let errCount = 0; let warnCount = 0;
  for (const r of rows) {
    const m = machineCheck(r, ctx);
    errCount += m.errors.length; warnCount += m.warnings.length;
    const key = `${r.layer}:${r.cardId}`;
    const old = prevById.get(key);
    out.push({ cardId: r.cardId, layer: r.layer, layerName: r.layerName, subject: r.subject, subjectCode: r.subjectCode, name: r.card.name || r.card.short || r.card.knowledge || '', machine: m, ai: old?.ai || null });
  }
  const uniqIds = new Set(rows.map((r) => `${r.layer}:${r.cardId}`));
  const dup = rows.length - uniqIds.size;
  const summary = { rows: rows.length, unique: uniqIds.size, dup, byLayer: {}, bySubject: {}, machineErrors: errCount, machineWarnings: warnCount, aiReviewed: out.filter((r) => r.ai).length };
  for (const k of ['aiVerdicts', 'verdictFiles', 'problems']) if (prev?.summary && prev.summary[k] !== undefined) summary[k] = prev.summary[k];
  for (const r of out) { summary.byLayer[r.layer] = (summary.byLayer[r.layer] || 0) + 1; summary.bySubject[r.subject] = (summary.bySubject[r.subject] || 0) + 1; }
  const ledger = { schema: 'p209/audit-ledger/v1', generatedAt: DATE, sources: src.sources, summary, superseded, rows: out };
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 1) + '\n', 'utf8');
  const errCards = out.filter((r) => !r.machine.ok);
  console.log(`AUDIT_LEDGER_OK rows=${summary.rows} unique=${summary.unique} dup=${dup} aiReviewed=${summary.aiReviewed}`);
  console.log(`MACHINE errors=${errCount} cardsWithError=${errCards.length} warnings=${warnCount}`);
}

function loadVerdicts() {
  if (!fs.existsSync(VERDICT_DIR)) return { files: [], verdicts: new Map(), problems: [] };
  const files = fs.readdirSync(VERDICT_DIR).filter((f) => f.endsWith('.json')).sort();
  const verdicts = new Map(); const problems = [];
  for (const f of files) {
    let v;
    try { v = readJson(path.join(VERDICT_DIR, f)); } catch (e) { problems.push(`${f}: JSON 解析失败 ${e.message}`); continue; }
    if (v.schema !== SCHEMA_VERDICT) { problems.push(`${f}: schema=${v.schema}`); continue; }
    const batchId = f.replace(/\.json$/, '');
    if (v.batchId !== batchId) problems.push(`${f}: batchId=${v.batchId} 与文件名不一致`);
    if (!Array.isArray(v.items)) { problems.push(`${f}: items 不是数组`); continue; }
    for (const it of v.items) { if (!verdicts.has(it.cardId)) verdicts.set(it.cardId, []); verdicts.get(it.cardId).push({ ...it, batchId, reviewer: v.reviewer || '', file: f }); }
  }
  return { files, verdicts, problems };
}

function cmdMerge() {
  const { index, batches } = loadBatches();
  const ledger = readJson(LEDGER_PATH);
  const rowByKey = new Map(ledger.rows.map((r) => [`${r.layer}:${r.cardId}`, r]));
  const { files: blFiles, verdicts: blVerdicts, problems: bp } = loadVerdicts();
  const problems = [...bp];
  const batchOfCard = new Map();
  for (const b of batches) for (const id of b.cardIds) batchOfCard.set(id, b.batchId);
  const verdictByKey = new Map();
  for (const [cardId, list] of blVerdicts) {
    if (list.length > 1) problems.push(`${cardId}: 出现在多个结论文件 (${list.map((x) => x.file).join(',')})`);
    const it = list[0];
    const key = [...rowByKey.keys()].find((k) => k.split(':')[1] === cardId);
    if (!key) { problems.push(`${cardId}: 台账无此卡`); continue; }
    if (batchOfCard.get(cardId) !== it.batchId) problems.push(`${cardId}: 结论来自 ${it.batchId}，但该卡在批次 ${batchOfCard.get(cardId) || '无'}`);
    if (!VERDICTS.includes(it.verdict)) { problems.push(`${cardId}: verdict=${it.verdict}`); continue; }
    if (it.verdict !== '通过') {
      if (!Array.isArray(it.issues) || it.issues.length === 0) problems.push(`${cardId}: ${it.verdict} 但 issues 为空`);
      if (!isStr(it.note)) problems.push(`${cardId}: ${it.verdict} 但 note 为空`);
      if (!isStr(it.fix)) problems.push(`${cardId}: ${it.verdict} 但 fix 为空`);
    }
    if (Array.isArray(it.issues)) for (const c of it.issues) if (!ISSUE_CODES[c]) problems.push(`${cardId}: 未知问题码 ${c}`);
    verdictByKey.set(key, { verdict: it.verdict, issues: it.issues || [], note: it.note || '', fix: it.fix || '', batchId: it.batchId, reviewer: it.reviewer || '' });
  }
  for (const r of ledger.rows) { const k = `${r.layer}:${r.cardId}`; r.ai = verdictByKey.get(k) || null; }
  const aiRows = ledger.rows.filter((r) => r.ai);
  const dist = {}; for (const r of aiRows) dist[r.ai.verdict] = (dist[r.ai.verdict] || 0) + 1;
  ledger.summary.aiReviewed = aiRows.length;
  ledger.summary.aiVerdicts = dist;
  ledger.summary.verdictFiles = blFiles.length;
  ledger.summary.problems = problems;
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 1) + '\n', 'utf8');

  const nm = { '通过': 0, '需修改': 0, '退回': 0 };
  const issueCount = {}; for (const r of aiRows) { if (r.ai.verdict !== '通过') { nm[r.ai.verdict] += 1; for (const c of r.ai.issues) issueCount[c] = (issueCount[c] || 0) + 1; } else nm['通过'] += 1; }
  const lines = [];
  lines.push('# P-209 判断卡/模型卡逐条审定 · 审定报告（v1）');
  lines.push('');
  lines.push(`- 生成日期：${DATE}（审定口径见 \`口径-审定规则-v1.md\`；数据源只读：v19 判断库 \`${ledger.sources.v19.sha256.slice(0, 12)}…\`、物理判断卡 \`${ledger.sources.wl.sha256.slice(0, 12)}…\`、v26 模型层 \`${ledger.sources.v26.sha256.slice(0, 12)}…\`）`);
  lines.push(`- 台账规模：${ledger.summary.rows} 行（唯一 ${ledger.summary.unique}，重复 ${ledger.summary.dup}）；被取代的 v19 物理旧层 ${ledger.superseded.length} 行单列。`);
  lines.push(`- 机器预检：errors ${ledger.summary.machineErrors} / warnings ${ledger.summary.machineWarnings}（逐条明细见 \`审定台账.json\`）。`);
  lines.push(`- AI 逐条审定：已审 ${ledger.summary.aiReviewed} / ${ledger.summary.rows}（结论文件 ${blFiles.length} 个）；结论分布 通过 ${nm['通过']}、需修改 ${nm['需修改']}、退回 ${nm['退回']}。`);
  lines.push(`- 口径声明：本报告是 **AI 初审（规则审定）**，不等于教师审定；卡片源数据与页面「草案 · 未审定」标注未改。`);
  lines.push('');
  lines.push('## 一、逐层覆盖');
  lines.push('');
  lines.push('| 层 | 总数 | 已审 | 通过 | 需修改 | 退回 | 未审 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const layer of ['K', 'T', 'C', 'Q', 'M']) {
    const all = ledger.rows.filter((r) => r.layer === layer); const done = all.filter((r) => r.ai);
    const c = { '通过': 0, '需修改': 0, '退回': 0 }; for (const r of done) c[r.ai.verdict] += 1;
    lines.push(`| ${LAYER_NAME[layer]}（${layer}） | ${all.length} | ${done.length} | ${c['通过']} | ${c['需修改']} | ${c['退回']} | ${all.length - done.length} |`);
  }
  lines.push('');
  lines.push('## 二、按科覆盖');
  lines.push('');
  lines.push('| 科目 | 总数 | 已审 | 通过 | 需修改 | 退回 | 未审 |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  const subjOrder = ['数学', '物理', '化学', '生物', '英语', '语文', '未分科'];
  for (const s of subjOrder) {
    const all = ledger.rows.filter((r) => r.subject === s); if (!all.length) continue; const done = all.filter((r) => r.ai);
    const c = { '通过': 0, '需修改': 0, '退回': 0 }; for (const r of done) c[r.ai.verdict] += 1;
    lines.push(`| ${s} | ${all.length} | ${done.length} | ${c['通过']} | ${c['需修改']} | ${c['退回']} | ${all.length - done.length} |`);
  }
  lines.push('');
  lines.push('## 三、问题类型分布（仅 需修改 / 退回）');
  lines.push('');
  lines.push('| 码 | 含义 | 条数 |');
  lines.push('| --- | --- | ---: |');
  for (const code of Object.keys(ISSUE_CODES)) lines.push(`| ${code} | ${ISSUE_CODES[code]} | ${issueCount[code] || 0} |`);
  lines.push('');
  lines.push('## 四、非通过卡片清单（逐条）');
  lines.push('');
  if (!aiRows.some((r) => r.ai.verdict !== '通过')) lines.push('（本轮无）');
  for (const r of aiRows.filter((x) => x.ai.verdict !== '通过')) {
    lines.push(`- **${r.cardId}** ${r.layerName}·${r.subject} ${r.name} —— ${r.ai.verdict} ${r.ai.issues.join('/')}：${r.ai.note}；改法：${r.ai.fix}`);
  }
  lines.push('');
  lines.push('## 五、机器预检非零卡片（errors）');
  lines.push('');
  const errRows = ledger.rows.filter((r) => !r.machine.ok);
  if (!errRows.length) lines.push('（无 error）');
  for (const r of errRows.slice(0, 80)) lines.push(`- ${r.cardId}（${r.layerName}·${r.subject}）：${r.machine.errors.map((e) => `${e.code} ${e.msg}`).join('；')}`);
  lines.push('');
  lines.push('## 六、批次与覆盖边界');
  lines.push('');
  lines.push(`- 批次索引 \`批次/索引.json\`：共 ${index.total} 批；结论落盘 \`结论/<批次号>.json\`。`);
  lines.push('- 未审卡片保持未审，不推算、不抽样外推；下一轮按批次索引续审。');
  lines.push('');
  fs.writeFileSync(REPORT_PATH, lines.join('\n'), 'utf8');
  console.log(`AUDIT_MERGE_OK files=${blFiles.length} reviewed=${ledger.summary.aiReviewed}/${ledger.summary.rows} verdicts=${JSON.stringify(dist)} problems=${problems.length}`);
  for (const p of problems.slice(0, 20)) console.log('  ! ' + p);
}

const cmd = process.argv[2] || 'all';
if (cmd === 'slice') cmdSlice();
else if (cmd === 'audit') cmdAudit();
else if (cmd === 'merge') cmdMerge();
else { cmdSlice(); cmdAudit(); cmdMerge(); }
