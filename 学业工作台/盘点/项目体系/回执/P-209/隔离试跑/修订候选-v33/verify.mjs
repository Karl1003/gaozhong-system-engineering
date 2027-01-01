// P-209 修订候选 v33 校验：源零改、before 逐字、差异=申报、范围全覆盖、台账归属、重复构建稳定
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ISO = path.resolve(HERE, '..');
const SRC = {
  judgment: path.join(ISO, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json'),
  physics: path.join(ISO, '物理15题判断卡-v1/data/物理15题判断卡-v1.json'),
  models: path.join(ISO, 'v26-统一题目模型层/data/unified-model-cards.json'),
};
const OUT = { judgment: path.join(HERE, 'data/judgment-candidate.json'), physics: path.join(HERE, 'data/physics-candidate.json'), models: path.join(HERE, 'data/models-candidate.json') };
const CHANGES = path.join(HERE, 'data/changes.json');
const REPORT = path.join(HERE, '修订报告.md');
const SCOPE = path.join(HERE, '任务范围.json');
const LEDGER = path.join(ISO, '审定-v1/审定台账.json');
const PIN = {
  judgment: '79f313a8523937016eb5d8a958b782545910e295c83cc3e5f54c9821928f9737',
  physics: '88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537',
  models: 'f4742a02c74720816ad086c4ddc3f1a5016a8b7f6f1c5bdcc2c26a9c28f213d7',
};
const ARR = { judgment: ['knowledgeCards', 'typeCards', 'compositeCards', 'questionCards'], physics: ['typeCards', 'compositeCards', 'questionCards'], models: ['modelCards'] };
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const fails = [];
const ok = (c, m) => { if (!c) fails.push(m); };

for (const k of Object.keys(SRC)) ok(sha(SRC[k]) === PIN[k], `${k} 源哈希漂移（源数据被改？）`);

const before = Object.fromEntries([...Object.keys(OUT), 'changes', 'report'].map((k) => [k, sha(k === 'changes' ? CHANGES : k === 'report' ? REPORT : OUT[k])]));
execFileSync(process.execPath, [path.join(HERE, 'build.mjs')], { cwd: HERE, stdio: 'pipe' });
const after = Object.fromEntries([...Object.keys(OUT), 'changes', 'report'].map((k) => [k, sha(k === 'changes' ? CHANGES : k === 'report' ? REPORT : OUT[k])]));
for (const k of Object.keys(before)) ok(before[k] === after[k], `${k} 重复构建哈希漂移`);
for (const k of Object.keys(SRC)) ok(sha(SRC[k]) === PIN[k], `${k} 构建后源哈希漂移`);

const src = Object.fromEntries(Object.keys(SRC).map((k) => [k, read(SRC[k])]));
const cand = Object.fromEntries(Object.keys(OUT).map((k) => [k, read(OUT[k])]));
const doc = read(CHANGES);
const scope = read(SCOPE);
const scopeIds = new Set(scope.cards.map((c) => c.cardId));
ok(doc.problems.length === 0, `changes.problems=${doc.problems.length}: ${doc.problems.slice(0, 3).join(' / ')}`);
ok(doc.summary.scopeCards === scopeIds.size, 'scopeCards 计数不一致');
ok(doc.summary.edits === doc.changes.length, 'edits 计数不一致');
ok(doc.summary.cardsTouched === new Set(doc.changes.map((c) => c.cardId)).size, 'cardsTouched 计数不一致');
ok(doc.summary.pending === doc.pending.length, 'pending 计数不一致');
ok(doc.summary.uncovered === doc.uncoveredCards.length, 'uncovered 计数不一致');
ok(doc.uncoveredCards.length === 0, `范围有未覆盖卡: ${doc.uncoveredCards.join('、')}`);
ok(doc.summary.coveredCards === new Set([...doc.changes.map((c) => c.cardId), ...doc.pending.map((p) => p.cardId)]).size, 'covered 计数不一致');
for (const id of new Set([...doc.changes.map((c) => c.cardId), ...doc.pending.map((p) => p.cardId)])) ok(scopeIds.has(id), `${id} 不在任务范围`);
ok(doc.candidateSources.judgment.sha256 === after.judgment && doc.candidateSources.physics.sha256 === after.physics && doc.candidateSources.models.sha256 === after.models, '候选哈希与文件不符');
ok(doc.baseSources.judgment.sha256 === PIN.judgment && doc.baseSources.physics.sha256 === PIN.physics && doc.baseSources.models.sha256 === PIN.models, '基线哈希与 PIN 不符');

const ledger = read(LEDGER);
const rowOf = new Map(ledger.rows.map((r) => [r.cardId, r]));
for (const c of doc.changes) {
  const r = rowOf.get(c.cardId);
  ok(!!r && r.ai && r.ai.verdict === '需修改', `${c.cardId} 台账不是需修改`);
  ok(r && r.ai && r.ai.batchId === c.fromBatch, `${c.cardId} fromBatch 与台账不符`);
  ok((c.issues || []).length > 0 && c.issues.every((i) => (r?.ai?.issues || []).includes(i)), `${c.cardId} issues 不在台账`);
  ok(c.before !== c.after, `${c.cardId} ${c.path} before==after`);
  ok(String(c.reason || '').trim().length > 0, `${c.cardId} ${c.path} 缺 reason`);
}
for (const p of doc.pending) {
  const r = rowOf.get(p.cardId);
  ok(!!r && r.ai && r.ai.verdict === '需修改', `pending ${p.cardId} 台账不是需修改`);
  ok(String(p.reason || '').trim().length > 0, `pending ${p.cardId} 缺 reason`);
}

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function diffCards(a, b) {
  const out = [];
  const walk = (x, y, p) => {
    if (eq(x, y)) return;
    const ax = Array.isArray(x); const ay = Array.isArray(y);
    if (ax && ay) { if (x.length !== y.length) { out.push(p); return; } for (let i = 0; i < x.length; i++) walk(x[i], y[i], `${p}[${i}]`); return; }
    const ox = x && typeof x === 'object' && !ax; const oy = y && typeof y === 'object' && !ay;
    if (ox && oy) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p ? `${p}.${k}` : k); return; }
    out.push(p);
  };
  walk(a, b, '');
  return out;
}
const getPath = (o, parts) => { let v = o; for (const k of parts) { if (v === null || v === undefined || !(k in v)) return undefined; v = v[k]; } return v; };
const parsePath = (p) => { const parts = []; for (const seg of String(p).split('.')) { const m = seg.match(/^([A-Za-z0-9_]+)((\[\d+\])*)$/); if (!m) return null; parts.push(m[1]); for (const ix of m[2].match(/\[\d+\]/g) || []) parts.push(Number(ix.slice(1, -1))); } return parts; };
const applied = new Map(doc.changes.map((c) => [`${c.cardId}|${c.path}`, c]));
let diffCount = 0;
for (const f of Object.keys(SRC)) {
  for (const arrKey of ARR[f]) {
    ok(src[f][arrKey].length === cand[f][arrKey].length, `${f}.${arrKey} 长度变化`);
    src[f][arrKey].forEach((card, i) => {
      const cc = cand[f][arrKey][i];
      ok(card.id === cc.id, `${arrKey}[${i}] id 顺序变化`);
      for (const k of diffCards(card, cc)) {
        diffCount += 1;
        const hit = applied.get(`${card.id}|${k}`);
        if (!hit) { fails.push(`${card.id} ${k} 有差异但未申报`); continue; }
        const parts = parsePath(k);
        ok(parts && eq(hit.before, getPath(card, parts)), `${card.id} ${k} before 与源不符`);
        ok(parts && eq(hit.after, getPath(cc, parts)), `${card.id} ${k} after 与候选不符`);
      }
    });
  }
}
ok(diffCount === doc.changes.length, `实际差异 ${diffCount} ≠ 申报 ${doc.changes.length}`);
ok(fs.existsSync(REPORT), '修订报告缺失');
const rep = fs.readFileSync(REPORT, 'utf8');
ok(rep.includes(`修订条目 ${doc.summary.edits} 条`), '报告修订条目数与 changes 不一致');

if (fails.length) { console.log('REVISION_V33_VERIFY_FAIL ' + fails.length); for (const f of fails.slice(0, 30)) console.log('  × ' + f); process.exit(1); }
console.log(`REVISION_V33_VERIFY_PASS edits=${doc.summary.edits} cards=${doc.summary.cardsTouched} pending=${doc.summary.pending} covered=${doc.summary.coveredCards}/${doc.summary.scopeCards} diffs=${diffCount} sourcesUnchanged=3/3`);
