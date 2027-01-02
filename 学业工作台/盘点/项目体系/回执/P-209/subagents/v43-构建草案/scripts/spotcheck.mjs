// v43 构建草案 · 独立抽查（非官方 verify.mjs；只读本草案目录产物）
// 用法：node scripts/spotcheck.mjs [PKG_DIR]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PKG = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(HERE, '..');
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const results = [];
function check(cond, msg) { results.push({ ok: !!cond, msg }); if (!cond) console.error('FAIL:', msg); }
const count = (s, sub) => s.split(sub).length - 1;

const htmlPath = path.join(PKG, 'index.html');
const modelPath = path.join(PKG, 'data', 'exam-model-v1.json');
const reportPath = path.join(PKG, 'reports', 'build-report.json');
check(fs.existsSync(htmlPath), 'index.html 存在');
check(fs.existsSync(modelPath), 'exam-model-v1.json 存在');
check(fs.existsSync(reportPath), 'build-report.json 存在');
if (!fs.existsSync(htmlPath)) process.exit(1);

const html = fs.readFileSync(htmlPath, 'utf8');
const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));

// ---- DOM 计数 ----
const expectCounts = {
  '作答卡 exam-card': ['class="card exam-card', 15],
  '结果卡 result-card': ['class="card result-card', 15],
  '导航 qnav-btn': ['class="qnav-btn"', 15],
  '单选 radio': ['type="radio" class="choice-input"', 28],
  '多选 checkbox': ['type="checkbox" class="choice-input multi-input"', 12],
  'textarea': ['class="ans-text"', 5],
  'self-score': ['class="self-score"', 5],
  'reason-select': ['class="reason-select"', 10],
  'figure.fig': ['<figure class="fig">', 12],
  'img.fig-img': ['class="fig-img"', 12],
  'p.fignote': ['<p class="fignote">', 9],
};
for (const [name, [needle, want]] of Object.entries(expectCounts)) {
  const got = count(html, needle);
  check(got === want, `${name} = ${got}（期望 ${want}）`);
}
check(count(html, 'class="katex"') >= 30, `katex 片段 ≥30（实际 ${count(html, 'class="katex"')}）`);

// ---- 每题图归属（Q4 一张 doc-0004；Q11 两张 doc-0061/doc-0073） ----
function cardHtml(n) {
  const m = html.match(new RegExp('<article class="card exam-card" id="exam-q' + n + '"[\\s\\S]*?</article>'));
  return m ? m[0] : '';
}
const q4 = cardHtml(4);
check(q4.includes('doc-0004.png') && count(q4, '<figure class="fig">') === 1, 'Q4 题干块含 1 张 doc-0004.png');
const q11 = cardHtml(11);
check(q11.includes('doc-0061.png') && q11.includes('doc-0073.png') && count(q11, '<figure class="fig">') === 2, 'Q11 题干块含 doc-0061 + doc-0073 共 2 图');
{
  const fns = [...q11.matchAll(/<p class="fignote">/g)].map((m) => m.index);
  const i61 = q11.indexOf('doc-0061.png');
  const i73 = q11.indexOf('doc-0073.png');
  check(fns.length === 3 && i61 > fns[0] && i61 < fns[1], 'Q11 doc-0061 落在第 1 条图注(a)之后、第 2 条图注(b)之前');
  check(i73 > fns[2], 'Q11 doc-0073 落在最后一条图注(c)之后');
}
for (const n of [1, 2, 3, 6]) check(count(cardHtml(n), '<figure class="fig">') === 0, `Q${n} 无图`);

// ---- 可见文本：去 script/style/标签 ----
const visible = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
check(!visible.includes('$'), '可见文本不含裸 $（实际 ' + count(visible, '$') + ' 处）');
check(!visible.includes('\\dfrac'), '可见文本不含 \\dfrac');
check(!visible.includes('\\sqrt'), '可见文本不含 \\sqrt');
check(!visible.includes('\\mathrm'), '可见文本不含 \\mathrm');

// ---- 离线 ----
check(!/(?:src|href)\s*=\s*["']https?:/i.test(html), '无 http(s) 的 src/href');
check(!/fetch\s*\(/.test(html) && !/XMLHttpRequest/.test(html), '无 fetch(/XMLHttpRequest');
check(!/https?:\/\//.test(html), '全文无 http(s) 字面量（含 SVG xmlns）');

// ---- 旧口径残留（全文，比可见文本更严） ----
for (const bad of ['2026 湖北生物', 'v41-', 'HB-006', 'HB-002', 'v42-', '150 分钟', 'C,D,A,D,C,A,D,D,B', '文语文']) {
  check(!html.includes(bad), `无旧口径残留：${bad}`);
}
// 勘误：不得残留“9 单选”
check(!visible.includes('9 单选'), '勘误后无“9 单选”');
for (const phrase of ['7 单选 + 3 多选 + 5 非选择', '10 道选择题（7 单选 28 分 + 3 多选 12 分）自动判分 + 5 道非选择题 60 分整题自评', '选对不全 2 分', '不写 P-204', '非选择题不进复测', '第77棒', '隔离样板']) {
  check(visible.includes(phrase), `可见文本含：${phrase}`);
}

// ---- 内嵌 #exam-data 可解析且与 model 深等 ----
const emb = html.match(/<script id="exam-data" type="application\/json">([\s\S]*?)<\/script>/);
check(!!emb, '存在 #exam-data 内嵌 JSON');
if (emb) {
  const embedded = JSON.parse(emb[1]);
  check(JSON.stringify(embedded) === JSON.stringify(model), '#exam-data 与 data/exam-model-v1.json 深等');
}

// ---- 浏览器 JS 语法可编译（不执行） ----
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.trim());
const plainJs = scripts.find((s) => !s.startsWith('{') && !s.includes('"schema"'));
check(!!plainJs, '找到浏览器主脚本');
if (plainJs) {
  try { new vm.Script(plainJs); check(true, '浏览器主脚本语法编译通过'); }
  catch (e) { check(false, '浏览器主脚本语法错误：' + e.message); }
}

// ---- model 守恒 ----
check(model.schema === 'p209/exam-model/v1' && model.version === 'v43-wuli2026-exam-v1', 'model schema/version');
check(model.exam.id === 'HB-005-2026-wuli' && model.exam.durationMs === 4500000 && model.exam.durationMinutes === 75, 'exam id/时长');
check(model.exam.totalScore === 100 && model.exam.objectiveScore === 40 && model.exam.subjectiveScore === 60, '分值 100/40/60');
check(model.exam.answerKey === 'D,C,B,C,C,B,B | AC,BD,AD', 'answerKey 字符串');
check(model.questions.length === 15, 'model 15 题');
const ak = { single: model.questions.filter((q) => q.answerKind === 'single-choice').map((q) => q.answer).join(','), multi: model.questions.filter((q) => q.answerKind === 'multi-choice').map((q) => q.answer).join(',') };
check(ak.single === 'D,C,B,C,C,B,B' && ak.multi === 'AC,BD,AD', 'model 答案序列');
check(model.questions.filter((q) => q.answerKind === 'single-choice').length === 7, 'model 7 单选');
check(model.questions.filter((q) => q.answerKind === 'multi-choice').length === 3, 'model 3 多选');
check(model.questions.filter((q) => q.answerKind === 'reference-answer').length === 5, 'model 5 非选择');
check(model.questions.reduce((a, q) => a + q.figures.length, 0) === 12, 'model figures 引用合计 12');
check(model.questions.every((q) => q.passageId === undefined && !q.passage), 'model 无 passage 字段');
check(model.exam.scoringNote.includes('选对但不全的得2分') && model.exam.durationNote.includes('75分钟'), 'scoringNote/durationNote 引 MD 原句');
check(model.exam.multiPartialScore === 2 && model.exam.multiFullScore === 4, '多选 4/2 常量');

// ---- assets 与 report ----
const assetsDir = path.join(PKG, 'assets');
const pngs = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.png'));
check(pngs.length === 12, `assets 12 个 png（实际 ${pngs.length}）`);
let bytesTotal = 0;
for (const f of pngs) {
  const b = fs.readFileSync(path.join(assetsDir, f));
  bytesTotal += b.length;
  const rec = report.outputs.assets.files.find((r) => r.file === f);
  check(!!rec && rec.bytes === b.length && rec.sha256 === sha256(b), `资产 sha 与 report 一致：${f}`);
}
check(bytesTotal === 1580275, `assets 总字节 1,580,275（实际 ${bytesTotal}）`);
check(report.outputs.assets.count === 12 && report.counts.figureFiles === 12 && report.counts.figures === 12 && report.counts.figureQuestions === 11, 'report 图计数 12/12/11');
for (const key of ['ok', 'tool', 'version', 'builtAt', 'inputs', 'outputs', 'counts', 'answerKey', 'assertions', 'assumptions']) {
  check(key in report, `report 顶层字段：${key}`);
}
check(report.outputs.model.sha256 === sha256(fs.readFileSync(modelPath)), 'report.model.sha256 匹配');
check(report.outputs.html.sha256 === sha256(fs.readFileSync(htmlPath)), 'report.html.sha256 匹配');
check(report.builtAt === '2027-01-02' && report.version === 'v43-wuli2026-exam-v1', 'report builtAt/version');

const failed = results.filter((r) => !r.ok);
console.log(`SPOTCHECK ${results.length - failed.length}/${results.length} passed`);
if (failed.length) { console.error('FAILED:', failed.map((f) => f.msg).join(' | ')); process.exit(1); }
console.log('P209_V43_WULI_SPOTCHECK OK');
