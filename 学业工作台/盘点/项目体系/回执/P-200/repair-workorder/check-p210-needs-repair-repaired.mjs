import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_SYSTEM = path.resolve(HERE, '..', '..', '..');
const REPO = path.resolve(PROJECT_SYSTEM, '..', '..', '..');
const WS = path.join(REPO, '学业工作台');
const CONTENT = path.join(WS, 'content');
const QMAP = path.join(CONTENT, 'learning', 'question-map.json');
const BANKS = path.join(CONTENT, 'quiz', 'banks');
const WORKORDER = path.join(PROJECT_SYSTEM, '回执', 'P-200', 'proposals', '20261230-P210-needs-repair30-修复工单.json');
const OUT_ARG = process.argv.find(a => a.startsWith('--out='));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const norm = (p) => p.replace(/\\/g, '/');

const workorder = JSON.parse(fs.readFileSync(WORKORDER, 'utf8'));
const qmap = JSON.parse(fs.readFileSync(QMAP, 'utf8'));
const entriesById = new Map((qmap.entries || []).map(e => [e.id, e]));
const bankItems = new Map();
for (const f of fs.readdirSync(BANKS).filter(f => f.endsWith('.json')).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(BANKS, f), 'utf8'));
  const items = Array.isArray(j.items) ? j.items : (Array.isArray(j) ? j : []);
  for (const it of items) {
    if (!it || !it.id) continue;
    if (!bankItems.has(it.id)) bankItems.set(it.id, []);
    bankItems.get(it.id).push({ file: norm(path.relative(WS, path.join(BANKS, f)).split(path.sep).join('/')), item: it });
  }
}
const rows = [];
for (const w of workorder.entries) {
  const q = entriesById.get(w.id) || null;
  const hits = bankItems.get(w.id) || [];
  const b = hits[0]?.item || null;
  const answerOk = !!(b && b.hasAnswer === true && typeof b.answer === 'string' && b.answer.trim() && typeof b.answerSource === 'string' && b.answerSource.trim());
  const solutionOk = !!(b && b.hasSolution === true && typeof b.solution === 'string' && b.solution.trim());
  const activeOk = !!(q && q.status === 'active');
  const locatorComplete = !!(b && typeof b.sourceRef === 'string' && b.sourceRef.trim() && b.page && b.qNo !== undefined && b.block && b.edition && b.volume);
  const fixed = answerOk && solutionOk && activeOk;
  rows.push({ id: w.id, sectionId: w.sectionId, projectId: w.projectId, questionMapStatus: q?.status || 'MISSING', bankFile: hits[0]?.file || null, answerOk, solutionOk, activeOk, locatorComplete, fixed, errors: fixed ? [] : [
    ...(answerOk ? [] : ['answer 未补齐或 answerSource 缺失']),
    ...(solutionOk ? [] : ['solution 未补齐']),
    ...(activeOk ? [] : [`question-map status=${q?.status || 'MISSING'} 未转 active`])
  ] });
}
const fixedCount = rows.filter(r => r.fixed).length;
const locatorCompleteCount = rows.filter(r => r.locatorComplete).length;
const result = {
  schema: 'p200/p210-needs-repair-repaired-check/v1',
  generatedAt: new Date().toISOString(),
  verdict: fixedCount === rows.length ? 'ALL_FIXED' : 'PENDING',
  summary: { total: rows.length, fixed: fixedCount, pending: rows.length - fixedCount, locatorComplete: locatorCompleteCount },
  sourceHashes: { questionMap: sha(fs.readFileSync(QMAP)), workorder: sha(fs.readFileSync(WORKORDER)) },
  rows
};
if (OUT_ARG) {
  const outPath = path.resolve(OUT_ARG.slice('--out='.length));
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
}
console.log(`check-p210-needs-repair-repaired: ${result.verdict} ${fixedCount}/${rows.length} fixed · locatorComplete=${locatorCompleteCount}`);
for (const r of rows.filter(x => !x.fixed)) console.log(` - PENDING ${r.id} [${r.sectionId}] ${r.questionMapStatus} :: ${r.errors.join('；')}`);
process.exit(fixedCount === rows.length ? 0 : 2);
