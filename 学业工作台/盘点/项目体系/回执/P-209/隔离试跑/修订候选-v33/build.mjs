// P-209 修订候选 v33：遗留疑问叶小补丁 + 复合卡结构裁定（候选层，源数据零改）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const SRC = {
  judgment: path.join(ISO, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json'),
  physics: path.join(ISO, '物理15题判断卡-v1/data/物理15题判断卡-v1.json'),
  models: path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json'),
};
const LEDGER = path.join(ISO, '审定-v1/审定台账.json');
const SCOPE = path.join(HERE, '任务范围.json');
const EDITS_DIR = path.join(HERE, 'edits');
const DATA_DIR = path.join(HERE, 'data');
const REPORT = path.join(HERE, '修订报告.md');
const OUT = {
  judgment: path.join(DATA_DIR, 'judgment-candidate.json'),
  physics: path.join(DATA_DIR, 'physics-candidate.json'),
  models: path.join(DATA_DIR, 'models-candidate.json'),
};
const DATE = '2027-01-01';
const KINDS = ['硬伤修复', '表述修复'];
const LAYERS = ['K', 'T', 'C', 'Q', 'M'];
const ARR = { judgment: ['knowledgeCards', 'typeCards', 'compositeCards', 'questionCards'], physics: ['typeCards', 'compositeCards', 'questionCards'], models: ['modelCards'] };
const EXPECTED_SOURCES = {
  judgment: ['v19-应试判断逻辑库-v2.1', '79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737'],
  physics: ['物理15题判断卡-v1', '88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537'],
  models: ['v26-统一题目模型层', 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7'],
};

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function parsePath(p) {
  const parts = [];
  for (const seg of String(p).split('.')) {
    const m = seg.match(/^([A-Za-z0-9_]+)((\[\d+\])*)$/);
    if (!m) throw new Error(`bad path ${p}`);
    parts.push(m[1]);
    for (const ix of m[2].match(/\[\d+\]/g) || []) parts.push(Number(ix.slice(1, -1)));
  }
  return parts;
}
function getPath(o, parts) { let v = o; for (const k of parts) { if (v === null || v === undefined || !(k in v)) return undefined; v = v[k]; } return v; }
function setPath(o, parts, val) { let v = o; for (let i = 0; i < parts.length - 1; i++) v = v[parts[i]]; v[parts[parts.length - 1]] = val; }

function indexSources(src) {
  const idx = new Map();
  for (const arrKey of ARR.physics) src.physics[arrKey].forEach((card, i) => idx.set(card.id, { file: 'physics', arrKey, i }));
  for (const arrKey of ARR.judgment) src.judgment[arrKey].forEach((card, i) => { if (!idx.has(card.id)) idx.set(card.id, { file: 'judgment', arrKey, i }); });
  for (const arrKey of ARR.models) src.models[arrKey].forEach((card, i) => { if (!idx.has(card.id)) idx.set(card.id, { file: 'models', arrKey, i }); });
  return idx;
}

function loadEdits() {
  const out = { edits: [], pending: [], files: [], problems: [] };
  if (!fs.existsSync(EDITS_DIR)) return out;
  for (const f of fs.readdirSync(EDITS_DIR).filter((x) => x.endsWith('.json')).sort()) {
    const v = readJson(path.join(EDITS_DIR, f));
    out.files.push({ file: f, owner: v.owner, edits: (v.edits || []).length, pending: (v.pending || []).length });
    if (v.schema !== 'p209/audit-edit/v1') out.problems.push(`${f}: schema=${v.schema}`);
    if (`${v.owner}.json` !== f) out.problems.push(`${f}: owner=${v.owner} 与文件名不一致`);
    for (const e of v.edits || []) out.edits.push({ ...e, editFile: f, owner: v.owner });
    for (const p of v.pending || []) out.pending.push({ ...p, editFile: f, owner: v.owner });
  }
  return out;
}

function diffCards(a, b) {
  const out = [];
  const walk = (x, y, p) => {
    if (eq(x, y)) return;
    const ax = Array.isArray(x); const ay = Array.isArray(y);
    if (ax && ay) {
      if (x.length !== y.length) { out.push(p); return; }
      for (let i = 0; i < x.length; i++) walk(x[i], y[i], `${p}[${i}]`);
      return;
    }
    const ox = x && typeof x === 'object' && !ax; const oy = y && typeof y === 'object' && !ay;
    if (ox && oy) {
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p ? `${p}.${k}` : k);
      return;
    }
    out.push(p);
  };
  walk(a, b, '');
  return out;
}

function build() {
  const src = { judgment: readJson(SRC.judgment), physics: readJson(SRC.physics), models: readJson(SRC.models) };
  const srcSha = Object.fromEntries(Object.keys(SRC).map((k) => [k, sha256(fs.readFileSync(SRC[k]))]));
  const problems = [];
  for (const k of Object.keys(SRC)) if (srcSha[k] !== EXPECTED_SOURCES[k][1]) problems.push(`源哈希漂移 ${k}: ${srcSha[k].slice(0, 12)} ≠ 预期 ${EXPECTED_SOURCES[k][1].slice(0, 12)}`);
  const idx = indexSources(src);
  const cand = { judgment: JSON.parse(JSON.stringify(src.judgment)), physics: JSON.parse(JSON.stringify(src.physics)), models: JSON.parse(JSON.stringify(src.models)) };
  const ledger = readJson(LEDGER);
  const rowOf = new Map(ledger.rows.map((r) => [r.cardId, r]));
  const scope = readJson(SCOPE);
  const scopeOf = new Map(scope.cards.map((c) => [c.cardId, c]));
  const { edits, pending, files, problems: loadProblems } = loadEdits();
  problems.push(...loadProblems);
  const seen = new Map();
  const applied = [];
  for (const e of edits) {
    const where = `${e.cardId} ${e.path}`;
    const loc = idx.get(e.cardId);
    if (!loc) { problems.push(`${where}: 卡不存在`); continue; }
    if (!scopeOf.has(e.cardId)) { problems.push(`${where}: 卡不在 v33 任务范围`); continue; }
    if (!LAYERS.includes(e.layer)) problems.push(`${where}: layer=${e.layer}`);
    if (!KINDS.includes(e.kind)) problems.push(`${where}: kind=${e.kind}`);
    if (!e.reason || !String(e.reason).trim()) problems.push(`${where}: 缺 reason`);
    if (!e.origin) problems.push(`${where}: 缺 origin（抽检遗留/积压C桶/结构裁定）`);
    const row = rowOf.get(e.cardId);
    if (!row || !row.ai) problems.push(`${where}: 台账无审定结论`);
    else {
      if (row.ai.verdict !== '需修改') problems.push(`${where}: 台账 verdict=${row.ai.verdict}，不是「需修改」不许改`);
      if (row.ai.batchId !== e.fromBatch) problems.push(`${where}: fromBatch=${e.fromBatch} ≠ 台账 ${row.ai.batchId}`);
      for (const c of e.issues || []) if (!row.ai.issues.includes(c)) problems.push(`${where}: issue ${c} 不在台账 issues`);
      if (!(e.issues || []).length) problems.push(`${where}: 缺 issues`);
    }
    const key = `${e.cardId}|${e.path}`;
    if (seen.has(key)) { if (!eq(seen.get(key).after, e.after)) problems.push(`${key}: 同卡同字段两条不同 after`); continue; }
    const target = cand[loc.file][loc.arrKey][loc.i];
    const parts = parsePath(e.path);
    const cur = getPath(target, parts);
    if (eq(cur, e.after)) { seen.set(key, e); continue; }
    if (!eq(cur, e.before)) { problems.push(`${where}: before 与源数据不一致 (源=${JSON.stringify(cur).slice(0, 80)})`); continue; }
    setPath(target, parts, e.after);
    seen.set(key, e);
    applied.push({ ...e, where: `${loc.file}.${loc.arrKey}[${loc.i}]`, subject: row?.subject || '', layerName: row?.layerName || '' });
  }
  const diffs = [];
  for (const f of ['judgment', 'physics', 'models']) {
    for (const arrKey of ARR[f]) {
      src[f][arrKey].forEach((card, i) => {
        const paths = diffCards(card, cand[f][arrKey][i]);
        for (const p of paths) diffs.push({ file: f, arrKey, i, cardId: card.id, path: p });
      });
      if (cand[f][arrKey].length !== src[f][arrKey].length) problems.push(`${f}.${arrKey} 长度变化`);
    }
  }
  const declared = new Set(applied.map((a) => `${a.cardId}|${a.path}`));
  const actual = new Set(diffs.map((d) => `${d.cardId}|${d.path}`));
  for (const k of actual) if (!declared.has(k)) problems.push(`差异未申报: ${k}`);
  for (const k of declared) if (!actual.has(k)) problems.push(`申报未生效: ${k}`);

  fs.mkdirSync(DATA_DIR, { recursive: true });
  for (const f of ['judgment', 'physics', 'models']) fs.writeFileSync(OUT[f], JSON.stringify(cand[f], null, 1), 'utf8');

  const changes = applied.map((a, i) => ({
    seq: i + 1, cardId: a.cardId, layer: a.layer, layerName: a.layerName, subject: a.subject, source: a.where.split('.')[0],
    path: a.path, before: a.before, after: a.after, kind: a.kind, issues: a.issues, reason: a.reason, fromBatch: a.fromBatch,
    owner: a.owner, origin: a.origin, linkedNo: a.linkedNo || '', editFile: a.editFile,
  }));
  const pendingOut = pending.map((p) => {
    const row = rowOf.get(p.cardId);
    if (!row || !row.ai) problems.push(`pending ${p.cardId}: 台账无结论`);
    else if (row.ai.verdict !== '需修改') problems.push(`pending ${p.cardId}: 台账 verdict=${row.ai.verdict}`);
    if (!scopeOf.has(p.cardId)) problems.push(`pending ${p.cardId}: 不在 v33 任务范围`);
    if (!p.reason || !String(p.reason).trim()) problems.push(`pending ${p.cardId}: 缺 reason`);
    if (!p.handoffTo || !String(p.handoffTo).trim()) problems.push(`pending ${p.cardId}: 缺 handoffTo`);
    return { cardId: p.cardId, layer: p.layer || scopeOf.get(p.cardId)?.layer || '', layerName: row?.layerName || '', subject: row?.subject || '', issues: p.issues || [], reason: p.reason, fromBatch: p.fromBatch, owner: p.owner, origin: p.origin || '结构裁定转单', handoffTo: p.handoffTo || '', fixRoute: p.fixRoute || '' };
  });

  const touched = new Set(applied.map((a) => a.cardId));
  const pendIds = new Set(pending.map((p) => p.cardId));
  const scopeIds = new Set(scope.cards.map((c) => c.cardId));
  for (const id of touched) if (!scopeIds.has(id)) problems.push(`编辑卡 ${id} 不在任务范围`);
  const uncovered = [...scopeIds].filter((id) => !touched.has(id) && !pendIds.has(id));
  if (uncovered.length) problems.push(`任务范围内有卡未处理: ${uncovered.join('、')}`);

  const byKind = {}; const byIssue = {}; const bySource = {}; const byOwner = {}; const byOrigin = {};
  for (const c of changes) {
    byKind[c.kind] = (byKind[c.kind] || 0) + 1;
    bySource[c.source] = (bySource[c.source] || 0) + 1;
    byOwner[c.owner] = (byOwner[c.owner] || 0) + 1;
    byOrigin[c.origin] = (byOrigin[c.origin] || 0) + 1;
    for (const i of c.issues || []) byIssue[i] = (byIssue[i] || 0) + 1;
  }
  const candSha = Object.fromEntries(Object.keys(OUT).map((k) => [k, sha256(fs.readFileSync(OUT[k]))]));
  const summary = {
    scopeCards: scopeIds.size, edits: changes.length, cardsTouched: touched.size,
    pending: pendingOut.length, pendingCards: pendIds.size,
    coveredCards: new Set([...touched, ...pendIds]).size, uncovered: uncovered.length,
    byKind, byIssue, bySource, byOwner, byOrigin,
  };
  const doc = {
    schema: 'p209/revision-candidate/v1', candidateId: 'v33-spotcheck-followup-and-composite', generatedAt: DATE,
    baseSources: Object.fromEntries(Object.keys(SRC).map((k) => [k, { path: path.relative(path.resolve(ISO, '..'), SRC[k]).replaceAll('\\', '/'), bytes: fs.statSync(SRC[k]).size, sha256: srcSha[k] }])),
    candidateSources: Object.fromEntries(Object.keys(OUT).map((k) => [k, { path: path.relative(HERE, OUT[k]).replaceAll('\\', '/'), bytes: fs.statSync(OUT[k]).size, sha256: candSha[k] }])),
    summary, problems, files, changes, pending: pendingOut, uncoveredCards: uncovered,
  };
  fs.writeFileSync(path.join(DATA_DIR, 'changes.json'), JSON.stringify(doc, null, 1), 'utf8');
  fs.writeFileSync(path.join(DATA_DIR, 'changes.sha256'), sha256(fs.readFileSync(path.join(DATA_DIR, 'changes.json'))) + '\n', 'utf8');
  writeReport(doc, changes, pendingOut, uncovered, scope);
  console.log(`REVISION_V33_BUILD_OK edits=${changes.length} cards=${touched.size} pending=${pendingOut.length} covered=${summary.coveredCards}/${summary.scopeCards} uncovered=${uncovered.length} problems=${problems.length}`);
  for (const p of problems.slice(0, 30)) console.log('  ! ' + p);
  if (problems.length) process.exitCode = 2;
  return doc;
}

function writeReport(doc, changes, pending, uncovered, scope) {
  const L = [];
  L.push('# P-209 判断卡 / 模型卡修订候选 v33（v32 抽检遗留叶小补丁 + 复合卡结构裁定）');
  L.push('');
  L.push(`- 生成日期 ${DATE}；基线=回写 v32 后的正式三源（v19 判断库 \`${doc.baseSources.judgment.sha256.slice(0, 8)}…\`、物理判断卡 \`${doc.baseSources.physics.sha256.slice(0, 8)}…\`、v26 模型层 \`${doc.baseSources.models.sha256.slice(0, 8)}…\`），**源数据零改**，本目录只是候选层。`);
  L.push(`- 范围：任务范围 ${doc.summary.scopeCards} 卡（抽检遗留 16 条 + 派生卡 + 积压 C 桶 0276 + 复合卡 13）。`);
  L.push(`- 候选：修订条目 ${doc.summary.edits} 条 / 触及 ${doc.summary.cardsTouched} 张卡（硬伤修复 ${doc.summary.byKind['硬伤修复'] || 0}、表述修复 ${doc.summary.byKind['表述修复'] || 0}）；转单待裁定 ${doc.summary.pending} 条 / ${doc.summary.pendingCards} 张卡；已覆盖 ${doc.summary.coveredCards}/${doc.summary.scopeCards}，未覆盖 ${uncovered.length}。`);
  L.push(`- 候选数据：judgment \`${doc.candidateSources.judgment.sha256.slice(0, 12)}…\` (${doc.candidateSources.judgment.bytes} B)、physics \`${doc.candidateSources.physics.sha256.slice(0, 12)}…\`、models \`${doc.candidateSources.models.sha256.slice(0, 12)}…\`。`);
  L.push('');
  L.push('## 一、按来源');
  L.push('');
  for (const k of Object.keys(doc.summary.byOrigin)) L.push(`- ${k}：${doc.summary.byOrigin[k]} 条`);
  L.push('');
  L.push('## 二、按审定口');
  L.push('');
  L.push('| 审定口 | 条目 |');
  L.push('| --- | ---: |');
  for (const k of Object.keys(doc.summary.byOwner)) L.push(`| ${k} | ${doc.summary.byOwner[k]} |`);
  L.push('');
  L.push('## 三、修订条目逐条（原值 → 新值）');
  L.push('');
  for (const c of changes) {
    L.push(`- **${c.cardId}** ${c.layerName || c.layer}·${c.subject} \`${c.path}\`（${c.kind} ${c.issues.join('/')}${c.linkedNo ? ' · ' + c.linkedNo : ''}）：原值「${String(c.before).slice(0, 140)}」→ 新值「${String(c.after).slice(0, 200)}」。理由：${c.reason}`);
  }
  L.push('');
  L.push('## 四、转单待裁定（不改数据）');
  L.push('');
  if (!pending.length) L.push('（无）');
  for (const p of pending) L.push(`- **${p.cardId}** ${p.layerName || p.layer}·${p.subject} ${p.issues.join('/')} → ${p.handoffTo || '待裁定'}：${p.reason}${p.fixRoute ? `（可选路线：${p.fixRoute}）` : ''}`);
  L.push('');
  L.push('## 五、未覆盖');
  L.push('');
  L.push(uncovered.length ? uncovered.join('、') : '（无）');
  L.push('');
  L.push('## 六、构建问题');
  L.push('');
  L.push(doc.problems.length ? doc.problems.map((x) => '- ' + x).join('\n') : '（无）');
  L.push('');
  fs.writeFileSync(REPORT, L.join('\n'), 'utf8');
}

build();
export { build };
