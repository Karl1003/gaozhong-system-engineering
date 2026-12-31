import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../..');
const SRC = path.join(ROOT, '隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const SUBJECTS = ['语文', '数学', '英语', '物理', '化学', '生物'];
const EXPECTED_SHA = '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783';

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

const assertions = [];
function assert(name, ok, detail) {
  assertions.push({ name, ok: Boolean(ok), detail: ok ? undefined : detail });
}

const data = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const report = JSON.parse(fs.readFileSync(path.join(DIR, 'build-report.json'), 'utf8'));
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const csv = fs.readFileSync(path.join(DIR, '抽样清单.csv'), 'utf8');

assert('源数据 SHA 锁定 v19/v2.1', report.sourceSha256 === EXPECTED_SHA && sha256(SRC) === EXPECTED_SHA, report.sourceSha256);
assert('抽样总数 60', report.total === 60 && Object.values(report.bySubject).reduce((n, list) => n + list.length, 0) === 60);
assert('六科各 10 张', SUBJECTS.every((s) => report.bySubject[s] && report.bySubject[s].length === 10), report.bySubject);
assert('物理因 0 张真题卡，改为 6 考点 + 2 题型 + 2 复合', report.bySubject['物理'].filter((x) => x.startsWith('knowledge:')).length === 6 && report.bySubject['物理'].filter((x) => x.startsWith('question:')).length === 0);
assert('HTML 为离线单文件（无 http/fetch/XHR/@import）', !/https?:\/\//.test(html) && !html.includes('fetch(') && !html.includes('XMLHttpRequest') && !html.includes('@import'));
assert('HTML 含 60 张卡与 60 组审阅控件', (html.match(/<article class="card"/g) || []).length === 60 && (html.match(/class="review"/g) || []).length === 60, { cards: (html.match(/<article class="card"/g) || []).length });
assert('每张卡都有识别/判定/排除三句', (html.match(/class="line recognize"/g) || []).length === 60 && (html.match(/class="line judge"/g) || []).length === 60 && (html.match(/class="line exclude"/g) || []).length === 60);
assert('HTML 中 60 个卡 ID 与抽样清单一致', SUBJECTS.every((s) => report.bySubject[s].every((item) => html.includes('data-card-id="' + item.split(':')[1] + '"'))));
assert('CSV 含表头 + 60 行', csv.trim().split(/\r?\n/).length === 61, csv.trim().split(/\r?\n/).length);
assert('CSV 含审阅结论列', csv.split(/\r?\n/)[0].includes('审阅结论'));

const firstHash = sha256(path.join(DIR, 'index.html'));
delete process.env.TEACHER_PACK_BUILD;
const { execFileSync } = await import('node:child_process');
execFileSync(process.execPath, ['build.mjs'], { cwd: DIR, stdio: 'ignore' });
const secondHash = sha256(path.join(DIR, 'index.html'));
assert('连续两次构建同哈希（确定性）', firstHash === secondHash && report.htmlSha256 === firstHash, { firstHash, secondHash, reportHash: report.htmlSha256 });

const failed = assertions.filter((a) => !a.ok);
for (const a of failed) console.error('FAIL ' + a.name + ' :: ' + JSON.stringify(a.detail));
if (failed.length) process.exit(1);
console.log('TEACHER_PACK_VERIFY_PASS ' + assertions.length + '/' + assertions.length);
console.log('index.html ' + report.htmlBytes + ' B sha256=' + report.htmlSha256);
