import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACK = path.dirname(__dirname);
const REPO = path.resolve(__dirname, '../../../../../../../..');
const DATA = path.join(PACK, 'data', '考试建议变化-v1.json');
const BUILD = path.join(__dirname, 'build.mjs');
const REPORT_DIR = path.join(PACK, 'reports');

let passed = 0;
const failures = [];
function check(cond, name, detail = '') {
  if (cond) {
    passed += 1;
  } else {
    failures.push({ name, detail });
  }
}
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}
function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}
function normalizeRaw(raw) {
  return raw.replace(/\r\n?/g, '\n');
}
function extractExpected(raw) {
  const text = normalizeRaw(raw);
  const heads = [...text.matchAll(/学业水平考试(?:[与和](?:高考)?)?(?:命题)?建议/g)].filter((m) => m.index > 2200);
  const head = heads[heads.length - 1];
  const rest = text.slice(head.index);
  const next = rest.slice(20).match(/\n\s*(?:（[一二三四五六七八九十]+）)?(?:教材编写建议|教学与评价建议|实施建议)/);
  const rawSec = rest.slice(0, 20 + next.index);
  return rawSec
    .split('\n')
    .filter((line) => {
      const s = line.trim();
      if (/^===== 第\d+页 =====$/.test(s)) return false;
      if (/^\d+[\s\u2002\u2003]*$/.test(s)) return false;
      if (/^普通高中.*课程标准(（2017年版20(?:20|25)年修订）)?$/.test(s)) return false;
      if (/^（2017年版20(?:20|25)年修订）$/.test(s)) return false;
      return true;
    })
    .join('')
    .replace(/[│|]?[六七八]、实施建议[│|]?[０-９0-9]*/g, '')
    .replace(/\s+/g, '');
}

const data = readJson(DATA);
const report = readJson(path.join(REPORT_DIR, 'build-report.json'));

check(data.schema === 'p209/curriculum-exam-advice-diff/v1', 'schema');
check(data.version === 'v1.0', 'version');
check(data.subjects.length === 6, 'six subjects');
check(data.subjects.map((s) => s.subject).join(',') === '语文,数学,英语,物理,化学,生物', 'subject order');
check(report.summary.length === 6, 'report summary six');

const expectedRaw = new Set();
for (const s of data.subjects) {
  const subj = s.subject;
  check(!!s.sources.file2020 && !!s.sources.file2025, `${subj} source paths`);
  check(s.headings.y2025.includes('学业水平考试'), `${subj} 2025 heading is exam advice`);
  check(s.headings.y2020.includes('学业水平考试'), `${subj} 2020 heading is exam advice`);

  for (const year of ['2020', '2025']) {
    const rel = `原始摘录/${year}-${subj}.txt`;
    expectedRaw.add(rel);
    const abs = path.join(PACK, rel);
    check(fs.existsSync(abs), `${subj} ${year} raw exists`);
    if (!fs.existsSync(abs)) continue;
    const txt = fs.readFileSync(abs, 'utf8');
    check(!/\s/.test(txt), `${subj} ${year} raw has no whitespace`);
    check(!txt.includes('===== 第'), `${subj} ${year} raw has no page marker`);
    check(!txt.includes('普通高中') || !txt.includes('课程标准（2017年版'), `${subj} ${year} raw has no running header`);

    const sourceKey = year === '2020' ? 'file2020' : 'file2025';
    const srcAbs = path.join(REPO, s.sources[sourceKey]);
    check(fs.existsSync(srcAbs), `${subj} ${year} source exists`);
    if (fs.existsSync(srcAbs)) {
      const expected = extractExpected(fs.readFileSync(srcAbs, 'utf8'));
      check(txt === expected, `${subj} ${year} raw equals re-extraction from source`);
    }
    const c = [...txt].length;
    const countKey = year === '2020' ? 'chars2020' : 'chars2025';
    check(s.counts[countKey] === c, `${subj} ${year} char count matches`);
  }
  check(s.counts.deltaChars === s.counts.chars2025 - s.counts.chars2020, `${subj} delta chars`);
  check(Math.abs(s.counts.ratio2025To2020 - s.counts.chars2025 / s.counts.chars2020) < 0.001, `${subj} ratio`);
  check(s.highlights.length >= 4, `${subj} at least four highlights`);
  for (const [i, h] of s.highlights.entries()) {
    check(typeof h.claim === 'string' && [...h.claim].length >= 12, `${subj} highlight ${i + 1} claim`);
    check(h.evidenceIn2025 === true, `${subj} highlight ${i + 1} evidenceIn2025 flag`);
    check(typeof h.evidence2025 === 'string' && h.evidence2025.length >= 4, `${subj} highlight ${i + 1} evidence2025 nonempty`);
    check(h.evidenceIn2020 === (h.evidence2020 ? true : null), `${subj} highlight ${i + 1} evidenceIn2020 flag`);
  }
  const d = s.sentenceDiff;
  check(d.threshold === 0.72, `${subj} diff threshold`);
  check(d.newOrRewritten.length === d.newOrRewrittenCount, `${subj} new array length`);
  check(d.removedOrRewritten.length === d.removedOrRewrittenCount, `${subj} removed array length`);
  check(d.retainedOrCloseCount === d.sentences2025 - d.newOrRewrittenCount, `${subj} retained count`);
  check(d.sentences2020 === s.counts.sentences2020 && d.sentences2025 === s.counts.sentences2025, `${subj} sentence counts match`);
  check(d.newOrRewritten.every((x) => x.bestSimilarity < d.threshold), `${subj} new all below threshold`);
  check(d.removedOrRewritten.every((x) => x.bestSimilarity < d.threshold), `${subj} removed all below threshold`);
}

for (const f of report.files) {
  const abs = path.join(PACK, f.file);
  check(fs.existsSync(abs), `report file exists: ${f.file}`);
  if (fs.existsSync(abs)) {
    const buf = fs.readFileSync(abs);
    check(buf.length === f.bytes, `report bytes: ${f.file}`);
    check(sha256(buf) === f.sha256, `report sha256: ${f.file}`);
  }
}
check(expectedRaw.size === 12, 'twelve raw excerpts');
check(report.files.length === 13, 'report covers data + 12 raw');

const before = Object.fromEntries(
  report.files.map((f) => [f.file, sha256(fs.readFileSync(path.join(PACK, f.file)))]),
);
execFileSync(process.execPath, [BUILD], { cwd: REPO, encoding: 'utf8' });
let deterministic = true;
for (const f of report.files) {
  const after = sha256(fs.readFileSync(path.join(PACK, f.file)));
  if (after !== before[f.file]) deterministic = false;
  check(after === before[f.file], `deterministic rebuild: ${f.file}`);
}
check(deterministic, 'all deliverables deterministic after rebuild');

const result = {
  ok: failures.length === 0,
  passed,
  total: passed + failures.length,
  failures,
  generatedAt: '2027-01-01',
  schema: data.schema,
};
fs.mkdirSync(REPORT_DIR, { recursive: true });
fs.writeFileSync(path.join(REPORT_DIR, 'verify-report.json'), JSON.stringify(result, null, 2) + '\n', 'utf8');
if (failures.length) {
  console.error('P209_EXAM_ADVICE_DIFF_VERIFY FAIL', JSON.stringify(failures, null, 2));
  process.exit(1);
}
console.log(`P209_EXAM_ADVICE_DIFF_VERIFY PASS ${passed}/${passed}`);
