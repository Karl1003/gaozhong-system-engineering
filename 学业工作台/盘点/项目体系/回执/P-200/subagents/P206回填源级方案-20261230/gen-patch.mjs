import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WS = 'E:/高中系统工程/学业工作台';
const plan = JSON.parse(fs.readFileSync(path.join(HERE, 'plan.json'), 'utf8'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const byFile = new Map();
for (const e of plan.sourceEdits) {
  if (!byFile.has(e.boardFile)) byFile.set(e.boardFile, []);
  byFile.get(e.boardFile).push(e);
}

const files = [];
const summary = [];
for (const [rel, edits] of [...byFile.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const abs = `${WS}/${rel === 'content/knowledge/unassigned.json' ? 'content/knowledge/unassigned.json' : rel.replace(/^content\//, 'content/')}`;
  const buf = fs.readFileSync(abs);
  const doc = JSON.parse(buf.toString('utf8'));
  const preCanonicalBuf = Buffer.from(JSON.stringify(doc, null, 2) + '\n', 'utf8');
  const formattingMatches = sha256(preCanonicalBuf) === sha256(buf);
  const cards = doc.cards || [];
  const outEdits = [];
  for (const e of edits) {
    const idx = cards.findIndex((c) => c.id === e.cardId);
    if (idx < 0) throw new Error('card not found: ' + e.cardId + ' in ' + rel);
    const pointer = e.field === 'disp_name' ? `/cards/${idx}/disp_name` : `/cards/${idx}/gsrc/gaokao`;
    const obj = cards[idx];
    const cur = e.field === 'disp_name' ? obj.disp_name : obj.gsrc.gaokao;
    const first = cur.indexOf(e.old);
    if (first < 0 || cur.indexOf(e.old, first + 1) !== -1) throw new Error('old not single: ' + e.id);
    outEdits.push({ id: e.id, cardId: e.cardId, pointer, field: e.field, editKind: e.editKind, old: e.old, new: e.new, occurrencesExpected: 1 });
    const next = cur.slice(0, first) + e.new + cur.slice(first + e.old.length);
    if (e.field === 'disp_name') obj.disp_name = next;
    else obj.gsrc.gaokao = next;
  }
  const canonical = JSON.stringify(doc, null, 2) + '\n';
  const canonicalBuf = Buffer.from(canonical, 'utf8');
  files.push({
    file: rel,
    preBytes: buf.length,
    preSha256: sha256(buf),
    cardCount: cards.length,
    editCount: outEdits.length,
    formattingMatchesCanonical: formattingMatches,
    postSha256IfCanonical: formattingMatches ? sha256(canonicalBuf) : null,
    edits: outEdits
  });
  summary.push(`${rel}  edits=${outEdits.length}  pre=${sha256(buf).slice(0, 12)}  canonicalMatch=${formattingMatches}`);
}

const patch = {
  schema: 'shouzhong/p200/p206-source-edits-patch/v0.1',
  date: '2026-12-30',
  status: 'draft-unapplied (freeze)',
  workspaceRoot: WS,
  note: '只读生成的待应用补丁；解冻后按 apply-runbook-v03.md 应用。preSha256 用于 apply 前校验；若 formattingMatchesCanonical=false，应用时保留原文件格式仅对目标字符串做替换（不要整文件重序列化）。',
  fileCount: files.length,
  editCount: plan.sourceEdits.length,
  editsByKind: plan.sourceEdits.reduce((acc, e) => { acc[e.editKind] = (acc[e.editKind] || 0) + 1; return acc; }, {}),
  files
};
fs.writeFileSync(path.join(HERE, 'source-edits.patch.json'), JSON.stringify(patch, null, 2) + '\n', 'utf8');
console.log('source-edits.patch.json written: files=' + files.length + ' edits=' + patch.editCount + ' kinds=' + JSON.stringify(patch.editsByKind));
for (const s of summary) console.log('  ' + s);