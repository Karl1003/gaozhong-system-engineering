import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../..');
const WORKORDER = path.resolve(__dirname, '../proposals/20261230-P210-needs-repair30-修复工单.json');
const JSON_PATH = path.join(__dirname, '20261230-P210-needs-repair30-原文定位包.json');
const MD_PATH = path.join(__dirname, '20261230-P210-needs-repair30-原文定位包.md');

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
let total = 0;
let pass = 0;
const failures = [];
function check(ok, name) {
  total += 1;
  if (ok) pass += 1;
  else failures.push(name);
}

const pkg = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const wo = JSON.parse(fs.readFileSync(WORKORDER, 'utf8'));

check(pkg.schema === 'shouzhong/p200-p210-needs-repair-source-locator/v1', 'schema');
check(pkg.status === 'readonly-assist', 'status readonly-assist');
check(pkg.inputs.workorderSha256 === sha256(WORKORDER), 'workorder sha unchanged');
check(Array.isArray(pkg.entries) && pkg.entries.length === 30, 'entries=30');
check(wo.entries.length === 30, 'workorder entries=30');
check(pkg.entries.every((e, i) => e.id === wo.entries[i].id), 'ids match workorder order');
check(pkg.summary.total === 30, 'summary.total=30');
check(pkg.summary.matched === 30 && pkg.summary.unmatched === 0, 'summary matched 30/30');
check(pkg.summary.previouslyLocated === 28, 'previouslyLocated=28');
check(pkg.summary.newlyLocatedByNormalizedSearch === 2, 'newlyLocated=2');
check(pkg.summary.entriesWithMissingLocator === 23, 'missingLocator=23');
check(pkg.summary.derivedFieldCounts.volume === 23, 'derived.volume=23');
check(pkg.summary.derivedFieldCounts.page === 23, 'derived.page=23');
check(pkg.summary.derivedFieldCounts.block === 23, 'derived.block=23');
check(pkg.summary.derivedFieldCounts.qNo === 23, 'derived.qNo=23');
check(pkg.summary.derivedFieldCounts.sourceRef === 23, 'derived.sourceRef=23');
check(pkg.summary.derivedFieldCounts.edition === 2, 'derived.edition=2 (only where path states edition)');

const cache = new Map();
for (const e of pkg.entries) {
  const abs = path.join(ROOT, e.sourcePath);
  check(fs.existsSync(abs), `${e.id} source exists`);
  if (!cache.has(abs)) cache.set(abs, fs.readFileSync(abs, 'utf8').split(/\r?\n/));
  const lines = cache.get(abs);
  check(e.sourcePathExists === true, `${e.id} sourcePathExists`);
  check(e.matched && ['sourceMatchText', 'stem_normalized'].includes(e.matched.method), `${e.id} matched`);
  check(Number.isInteger(e.matched.startLine) && e.matched.startLine >= 1 && e.matched.startLine <= lines.length, `${e.id} startLine range`);
  if (e.official.sourceLineHint) {
    check(Math.abs(e.matched.startLine - e.official.sourceLineHint) <= 45, `${e.id} anchor near hint`);
  }
  check(Array.isArray(e.excerpt) && e.excerpt.length >= 1, `${e.id} excerpt nonempty`);
  check(e.excerptStartLine >= 1 && e.excerptEndLine >= e.excerptStartLine && e.excerptEndLine <= lines.length, `${e.id} excerpt range`);
  for (const line of e.excerpt || []) {
    const actual = lines[line.line - 1].replace(/\s+$/g, '');
    const expected = actual.length > 260 ? `${actual.slice(0, 260)}…` : actual;
    check(line.text === expected, `${e.id} excerpt line ${line.line} matches source`);
  }
  const miss = e.locatorMissing || [];
  const d = e.derivedLocator || {};
  if (miss.includes('page')) check(typeof d.page === 'string' && /^PDF p\d+$/.test(d.page), `${e.id} derived page`);
  if (miss.includes('block')) check(typeof d.block === 'string' && d.block.length > 0, `${e.id} derived block`);
  if (miss.includes('qNo')) check(Number.isInteger(d.qNo) && d.qNo > 0, `${e.id} derived qNo`);
  if (miss.includes('volume')) check(typeof d.volume === 'string' && d.volume.length > 0, `${e.id} derived volume`);
  if (miss.includes('sourceRef')) check(typeof d.sourceRef === 'string' && d.sourceRef.includes(`第${d.qNo}题`), `${e.id} derived sourceRef`);
  if (miss.includes('edition')) {
    const expectEdition = e.sourcePath.includes('（人教A版）') ? '人教A版' : undefined;
    check(d.edition === expectEdition, `${e.id} derived edition only if path states it`);
  }
  check(e.stillToFillByOwner.includes('answer') && e.stillToFillByOwner.includes('solution'), `${e.id} owner still fills answer+solution`);
}

check(fs.existsSync(MD_PATH) && fs.statSync(MD_PATH).size > 2000, 'md exists');
const md = fs.readFileSync(MD_PATH, 'utf8');
check(pkg.entries.every((e) => md.includes(`#### ${e.id}`)), 'md lists all 30 ids');
check(md.includes('只读辅助'), 'md boundary');

console.log(`check-p210-repair-assist: ${failures.length ? 'FAIL' : 'PASS'} ${pass}/${total}`);
if (failures.length) {
  console.log(failures.slice(0, 20).join('\n'));
  process.exit(1);
}
