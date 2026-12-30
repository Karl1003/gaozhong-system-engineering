// P-200 只读校验：六节候选考法卡质量审计与 exam-structured/meta 一致
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const content = path.resolve(root, '../../content');
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const errors = [];
const audit = read(path.join(here, 'proposals/20261230-P210候选考法卡质量审计.json'));
const map = read(path.join(here, 'proposals/20261230-P210题卡映射建议-草案.json'));
const meta = read(path.join(content, 'knowledge/exam-structured/meta.json'));

if (audit.schema !== 'shouzhong/p200/p210-candidate-card-quality-audit/v0.1') errors.push('schema mismatch');
if ((audit.sections || []).length !== 6) errors.push('sections != 6');
if (audit.population?.total !== 825) errors.push('population != 825');
if (audit.population?.review?.['待核'] !== 825) errors.push('population 待核 != 825');
if (audit.population?.examplesMissing !== 192) errors.push('population examplesMissing != 192');
if (meta.stats?.total !== 825 || meta.stats?.examplesMissing !== 192) errors.push('meta stats mismatch');

const all = new Map();
for (const code of ['YW', 'YY', 'SX', 'WL', 'HX', 'SW', 'unassigned']) {
  const raw = read(path.join(content, 'knowledge/exam-structured', code + '.json'));
  for (const r of (Array.isArray(raw) ? raw : raw.records)) all.set(r.id, r);
}
let candCount = 0;
for (const sec of audit.sections || []) {
  const m = (map.sections || []).find((x) => x.sectionId === sec.sectionId);
  if (!m) { errors.push('map section missing ' + sec.sectionId); continue; }
  if (sec.candidates.length !== m.candidates.length) errors.push(`${sec.sectionId} candidate count mismatch`);
  for (const c of sec.candidates) {
    candCount += 1;
    const r = all.get(c.examId);
    if (!r) { errors.push(`missing exam ${c.examId}`); continue; }
    if (c.cardId !== r.cardId || c.name !== r.name) errors.push(`${c.examId} identity mismatch`);
    if (c.reviewStatus !== r.reviewStatus) errors.push(`${c.examId} reviewStatus mismatch`);
    if (c.examples !== (r.fields?.examples || []).length) errors.push(`${c.examId} examples mismatch`);
    if (c.examplesMissing !== !(r.fields?.examples || []).length) errors.push(`${c.examId} examplesMissing mismatch`);
  }
}
if (candCount !== 12) errors.push(`candidate count ${candCount} != 12`);
const allC = (audit.sections || []).flatMap((s) => s.candidates);
if (audit.summary?.reviewPending !== allC.filter((c) => c.reviewStatus === '待核').length) errors.push('summary reviewPending mismatch');
if (audit.summary?.examplesMissing !== allC.filter((c) => c.examplesMissing).length) errors.push('summary examplesMissing mismatch');
if (audit.summary?.primaryExamplesMissing !== 3) errors.push('primaryExamplesMissing != 3');
if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log(`check-p210-candidate-card-quality-audit: PASS 候选 ${candCount}（待核 ${audit.summary.reviewPending} / 缺 examples ${audit.summary.examplesMissing} / 主卡缺 examples ${audit.summary.primaryExamplesMissing}）· 全库 825 待核·192 缺 examples`);