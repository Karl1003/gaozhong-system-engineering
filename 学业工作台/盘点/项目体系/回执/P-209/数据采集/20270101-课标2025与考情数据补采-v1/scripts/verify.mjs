import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const checks = [];
function check(name, cond, detail = '') {
  checks.push({ name, ok: Boolean(cond), detail });
  if (!cond) console.error('FAIL', name, detail);
}

const standards = readJson('data/课程标准2025修订-六科索引.json');
const analyses = readJson('data/2026命题评析-六科摘要.json');
const signals = readJson('data/命题信号卡-2026评析候选-v1.json');
const ledger = readJson('data/真题资产台账-v1.json');
const calendar = readJson('data/考历-2027届1月湖北大考.json');
const manifest = readJson('data/manifest.json');

check('standards: six subjects', standards.subjects.length === 6, `got ${standards.subjects.length}`);
check('standards: all PDF > 1MB', standards.subjects.every((s) => s.pdfBytes > 1_000_000));
check('standards: all text > 40k chars', standards.subjects.every((s) => s.textChars > 40_000), standards.subjects.map((s) => `${s.subject}:${s.textChars}`).join(','));
check('standards: all have >=4 assessment requirements', standards.subjects.every((s) => s.keyAssessmentRequirements.length >= 4));
check('standards: all have assessment section', standards.subjects.every((s) => s.assessmentSection.includes('学业水平考试')));
for (const s of standards.subjects) {
  const pdf = fs.readFileSync(path.join(ROOT, '原始件/课程标准2025修订', s.pdfFile));
  check(`standards: pdf valid ${s.subject}`, pdf.subarray(0, 5).toString('ascii') === '%PDF-');
  check(`standards: hash match ${s.subject}`, sha256(pdf) === s.pdfSha256);
  const txt = fs.readFileSync(path.join(ROOT, '原始件/课程标准2025修订/文本', s.textFile), 'utf8');
  const pages = [...txt.matchAll(/===== 第(\d+)页 =====/g)].length;
  check(`standards: text page count match ${s.subject}`, pages === s.pdfPages, `${pages}/${s.pdfPages}`);
  check(`standards: source url ${s.subject}`, s.sourceUrl.startsWith('https://ft.jyyzjk.cn/cms-ft/download?fid='));
}
check('standards: official notice number', standards.notice.documentNumber === '教材〔2025〕1号');
check('standards: all diffStatus honest', standards.subjects.every((s) => s.diffStatus.includes('未逐句比对2020修订版原文')));

const sourceIds = new Set(analyses.sources.map((s) => s.id));
check('analyses: 8 sources unique', analyses.sources.length === 8 && sourceIds.size === 8, `n=${analyses.sources.length} unique=${sourceIds.size}`);
check('analyses: six subjects covered', analyses.bySubject.length === 6);
for (const b of analyses.bySubject) {
  check(`analyses: ${b.subject} sourceIds valid`, b.sourceIds.length >= 1 && b.sourceIds.every((id) => sourceIds.has(id)));
  check(`analyses: ${b.subject} points >= 3`, b.keyPoints.length >= 3);
  check(`analyses: ${b.subject} implications >= 2`, b.implicationsForP209.length >= 2);
}
for (const s of analyses.sources) {
  check(`analyses: ${s.id} url`, /^https?:\/\//.test(s.url), s.url);
  check(`analyses: ${s.id} publisher`, s.publisher.length > 0);
  check(`analyses: ${s.id} points >= 3`, s.keyPoints.length >= 3);
}
check('analyses: biology non-Hubei national marked', analyses.sources.find((s) => s.id === 'E-SW-2026-C').paperScope.includes('非湖北卷'));

check('signals: 24 cards', signals.count === 24 && signals.cards.length === 24, `count=${signals.cards.length}`);
check('signals: status draft-candidate', signals.status === 'draft-candidate' && signals.cards.every((c) => c.status === 'draft-candidate'));
const bySub = {};
for (const c of signals.cards) bySub[c.subjectCode] = (bySub[c.subjectCode] || 0) + 1;
check('signals: 4 per subject', Object.keys(bySub).length === 6 && Object.values(bySub).every((n) => n === 4), JSON.stringify(bySub));
for (const c of signals.cards) {
  check(`signals: fields ${c.id}`, ['signal', 'firstThought', 'criterion', 'trap', 'action'].every((k) => typeof c[k] === 'string' && c[k].length >= 8));
  check(`signals: refs ${c.id}`, c.sourceRefs.length >= 1 && c.sourceRefs.every((id) => sourceIds.has(id)));
}
const ids = new Set(signals.cards.map((c) => c.id));
check('signals: unique ids', ids.size === 24);
check('signals: lexical coverage summary', signals.lexicalCoverageSummary && signals.lexicalCoverageSummary.total === 24 && signals.cards.every((c) => c.v19LexicalCoverage && typeof c.v19LexicalCoverage.count === 'number'));

check('ledger: 55 docs', ledger.summary.totalDocs === 55 && ledger.rows.length === 55, `${ledger.rows.length}`);
check('ledger: six formal S docs', ledger.summary.byGrade.S === 6 && ledger.rows.filter((r) => r.grade === 'S').length === 6);
const gradeSum = Object.values(ledger.summary.byGrade).reduce((a, b) => a + b, 0);
check('ledger: grade counts sum', gradeSum === 55, `sum=${gradeSum}`);
check('ledger: no A-grade non-2026 zero-figure math/physics/chem/bio', ledger.rows.every((r) => !(r.grade === 'A' && ['数学', '物理', '化学', '生物'].includes(r.subject) && r.year !== '2026' && r.imageRefs === 0)));
check('ledger: A grade zero', (ledger.summary.byGrade.A || 0) === 0, `A=${ledger.summary.byGrade.A || 0}`);
const pids = new Set(ledger.rows.map((r) => r.pid));
check('ledger: unique pids', pids.size === 55);
check('ledger: every row has readiness', ledger.rows.every((r) => r.readiness && r.expectedQ >= 7));
check('ledger: topCandidates sorted with B first', ledger.summary.topCandidates.length >= 8 && ledger.summary.topCandidates[0].grade === 'B');

check('calendar: 5 entries', calendar.entries.length === 5, `${calendar.entries.length}`);
check('calendar: warning present', calendar.warning.includes('以学校、区教育局或考试院正式通知为准'));
check('calendar: all credibility marked third-party', calendar.entries.every((e) => e.credibility.startsWith('C-')));
check('calendar: 2027-01-25 date present', calendar.entries.some((e) => e.dates.includes('2027-01-25')));

const rawEntries = manifest.rawFiles;
check('manifest: raw files 12', rawEntries.length === 12, `${rawEntries.length}`);
for (const f of rawEntries) {
  const p = path.join(ROOT, '原始件', f.file);
  check(`manifest: raw exists ${f.file}`, fs.existsSync(p));
  if (fs.existsSync(p)) {
    const buf = fs.readFileSync(p);
    check(`manifest: raw hash ${f.file}`, buf.length === f.bytes && sha256(buf) === f.sha256);
  }
}
check('manifest: data files 5 (excluding manifest)', manifest.dataFiles.length === 5, `${manifest.dataFiles.length}`);
for (const f of manifest.dataFiles) {
  const p = path.join(ROOT, 'data', f.file);
  check(`manifest: data exists ${f.file}`, fs.existsSync(p));
  if (fs.existsSync(p)) {
    const buf = fs.readFileSync(p);
    check(`manifest: data hash ${f.file}`, buf.length === f.bytes && sha256(buf) === f.sha256);
  }
}

const passed = checks.filter((c) => c.ok).length;
const failed = checks.length - passed;
const report = {
  schema: 'p209/data-collection-verify/v1',
  generatedAt: '2027-01-01T08:00:00+08:00',
  package: '20270101-课标2025与考情数据补采-v1',
  total: checks.length,
  passed,
  failed,
  status: failed === 0 ? 'PASS' : 'FAIL',
  checks
};
fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'reports/verify-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(`P209_DATA_COLLECT_VERIFY_${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${checks.length} failed=${failed}`);
if (failed > 0) process.exit(1);
