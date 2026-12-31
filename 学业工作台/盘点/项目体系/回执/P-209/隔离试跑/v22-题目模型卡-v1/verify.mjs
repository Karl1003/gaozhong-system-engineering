import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '../../../../../../..');
const P209 = path.join(ROOT, '学业工作台/盘点/项目体系/回执/P-209/隔离试跑');
const V19_PATH = path.join(P209, 'v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const WL_PATH = path.join(P209, '物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const OUT = path.join(DIR, 'data/题目模型卡-v1.json');
const REPORT = JSON.parse(fs.readFileSync(path.join(DIR, 'build-report.json'), 'utf8'));
const HTML_REPORT = JSON.parse(fs.readFileSync(path.join(DIR, 'html-report.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const v19 = JSON.parse(fs.readFileSync(V19_PATH, 'utf8'));
const wl = JSON.parse(fs.readFileSync(WL_PATH, 'utf8'));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0, fail = 0;
const results = [];
const check = (name, cond, detail = '') => {
  if (cond) { pass++; results.push('PASS ' + name + (detail ? ' :: ' + detail : '')); }
  else { fail++; results.push('FAIL ' + name + (detail ? ' :: ' + detail : '')); }
};
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const nonEmptyList = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(nonEmpty);

check('构建报告 ok=true 且 10 项检查全绿', REPORT.ok === true && Object.values(REPORT.checks).every(Boolean) && Object.keys(REPORT.checks).length === 10, JSON.stringify(REPORT.checks));
check('模型卡 34 张', data.modelCards.length === 34, String(data.modelCards.length));
check('数学 19 / 物理 15', data.stats.subjects.SX.count === 19 && data.stats.subjects.WL.count === 15);
check('模型族 15 个且计数合计 34', data.families.length === 15 && data.families.reduce((n, f) => n + f.count, 0) === 34);
check('挂复合 17 / 单点 17', data.stats.compositeLinkedQuestions === 17 && data.stats.singlePointModels === 17);
check('输出 SHA 与构建报告一致', sha(fs.readFileSync(OUT)) === REPORT.outputSha256, REPORT.outputSha256.slice(0, 12));
check('数学来源 SHA 锁定 v19/v2.1', sha(fs.readFileSync(V19_PATH)) === '75b7389d3cc8c574083f27912f84abf3d482d5c53be5fb5e8577f7230ab57783', sha(fs.readFileSync(V19_PATH)).slice(0, 12));
check('物理来源 SHA 锁定 物理15题判断卡-v1', sha(fs.readFileSync(WL_PATH)) === '15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2', sha(fs.readFileSync(WL_PATH)).slice(0, 12));

const ids = data.modelCards.map((c) => c.id);
const keys = data.modelCards.map((c) => c.modelKey);
check('模型卡 id 连续 MD-SX-01..19 + MD-WL-01..15', ids.join(',') === [...Array.from({ length: 19 }, (_, i) => 'MD-SX-' + String(i + 1).padStart(2, '0')), ...Array.from({ length: 15 }, (_, i) => 'MD-WL-' + String(i + 1).padStart(2, '0'))].join(','));
check('modelKey 唯一', new Set(keys).size === keys.length);

const mathIds = v19.questionCards.filter((q) => q.subjectCode === 'SX').map((q) => q.id);
const wlIds = wl.questionCards.map((q) => q.id);
const sourceById = {};
for (const q of v19.questionCards.filter((x) => x.subjectCode === 'SX')) sourceById[q.id] = q;
for (const q of wl.questionCards) sourceById[q.id] = q;
const covered = data.modelCards.flatMap((c) => c.questionIds);
const expected = [...mathIds, ...wlIds];
check('覆盖 34 道真题且每题恰好一次', covered.length === 34 && new Set(covered).size === 34 && expected.every((id) => covered.includes(id)) && covered.every((id) => expected.includes(id)), 'math=' + mathIds.length + ' physics=' + wlIds.length);
check('数学 19 题顺序与 v19 一致', data.modelCards.filter((c) => c.subjectCode === 'SX').map((c) => c.questionIds[0]).join(',') === mathIds.join(','));
check('物理 15 题顺序与物理判断卡一致', data.modelCards.filter((c) => c.subjectCode === 'WL').map((c) => c.questionIds[0]).join(',') === wlIds.join(','));

const bad = [];
for (const c of data.modelCards) {
  const sp = c.sentenceParts || {};
  const lg = c.logic || {};
  if (!nonEmpty(c.name) || !nonEmpty(c.modelKey) || !nonEmpty(c.familyId) || !nonEmpty(c.familyName)) bad.push(c.id + ':name');
  if (!nonEmpty(c.knowledge) || !nonEmpty(c.short) || !nonEmpty(c.toolName)) bad.push(c.id + ':knowledge');
  if (!nonEmpty(c.think) || !nonEmpty(c.basis)) bad.push(c.id + ':think');
  if (!nonEmptyList(c.see, 2) || !nonEmptyList(c.steps, 2) || !nonEmptyList(c.pitfalls, 2)) bad.push(c.id + ':lists');
  if (!nonEmpty(c.answerForm) || !nonEmpty(c.answerCheck)) bad.push(c.id + ':answer');
  if (!nonEmpty(sp.recognize) || !nonEmpty(sp.judge) || !nonEmpty(sp.exclude)) bad.push(c.id + ':sentenceParts');
  if (!sp.recognize.includes('看到') || !sp.recognize.includes(c.name) || !sp.judge.includes('发现') || !sp.exclude.includes('若')) bad.push(c.id + ':phrase');
  if (!nonEmpty(lg.signal) || !nonEmpty(lg.model) || !nonEmpty(lg.tool) || !nonEmpty(lg.criterion) || !nonEmpty(lg.boundary) || !nonEmpty(lg.check)) bad.push(c.id + ':logic');
  if (c.reviewStatus !== 'draft') bad.push(c.id + ':draft');
  if (JSON.stringify(c).includes('待核')) bad.push(c.id + ':pending');
  const src = sourceById[c.questionIds[0]];
  if (!src || c.answerForm !== src.answerForm || c.answerCheck !== src.answerCheck) bad.push(c.id + ':answerMismatch');
  if (c.typeCardId !== src.typeCardId) bad.push(c.id + ':typeMismatch');
  if (JSON.stringify(c.compositeIds) !== JSON.stringify(src.compositeIds || [])) bad.push(c.id + ':compositeMismatch');
  if (!data.families.find((f) => f.id === c.familyId && f.cardIds.includes(c.id))) bad.push(c.id + ':familyLink');
}
check('每张卡字段/三句/判定链/答案/链接完整', bad.length === 0, bad.slice(0, 5).join(' '));

const typeIds = new Set(v19.typeCards.map((c) => c.id));
const mathComps = new Set(v19.compositeCards.map((c) => c.id));
const wlComps = new Set(wl.compositeCards.map((c) => c.id));
check('题型卡回指 v19 30 张题型卡', data.modelCards.every((c) => typeIds.has(c.typeCardId)));
check('复合卡回指来源复合卡', data.modelCards.every((c) => c.compositeIds.every((id) => (c.subjectCode === 'SX' ? mathComps : wlComps).has(id))));
check('17 张挂复合 / 17 张单点', data.modelCards.filter((c) => c.compositeIds.length).length === 17);

const physicalExpect = ['D', 'C', 'B', 'C', 'C', 'B', 'B', 'AC', 'BD', 'AD'];
for (const n of [1, 2, 3, 4, 5, 6, 8, 9, 10]) {
  const qid = 'GK2026-WL-' + String(n).padStart(2, '0');
  const card = data.modelCards.find((c) => c.questionIds.includes(qid));
  check('物理 Q' + n + ' 答案含 ' + physicalExpect[n - 1], card && card.answerForm.includes(physicalExpect[n - 1]), card ? card.answerForm : '');
}
const wl7 = data.modelCards.find((c) => c.questionIds.includes('GK2026-WL-07'));
check('物理 Q7 补入且答案 B（x=10L）', wl7 && wl7.answerForm.includes('B') && wl7.answerCheck.includes('10L'), wl7 ? wl7.answerForm + ' / ' + wl7.answerCheck : '');
const wl11 = data.modelCards.find((c) => c.questionIds.includes('GK2026-WL-11'));
check('物理 Q11(3) 6.4×10⁻⁶', wl11 && wl11.answerForm.includes('6.4×10⁻⁶'));
const wl15 = data.modelCards.find((c) => c.questionIds.includes('GK2026-WL-15'));
check('物理 Q15(3) 三段官方不等式', wl15 && ['k³+3k²+35k−31>0', '3k³+k²+25k−37<0', 'k³−21k²+19k−23>0'].every((p) => wl15.answerForm.includes(p)));

const md = fs.readFileSync(path.join(DIR, '模型卡总表.md'), 'utf8');
check('总表含 34 张模型卡 id', data.modelCards.every((c) => md.includes(c.id) && md.includes('| ' + c.id + ' |')));
check('总表记录输出 SHA', md.includes(REPORT.outputSha256));
check('HTML 报告与数据 SHA 一致', HTML_REPORT.dataSha256 === REPORT.outputSha256 && HTML_REPORT.cards === 34, HTML_REPORT.sha256.slice(0, 12));

const report = { date: '2026-12-31', pass, fail, outputSha256: REPORT.outputSha256, results };
fs.writeFileSync(path.join(DIR, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(results.join('\n'));
console.log((fail === 0 ? 'MODEL_CARDS_VERIFY_PASS ' : 'MODEL_CARDS_VERIFY_FAIL ') + pass + '/' + (pass + fail));
process.exit(fail === 0 ? 0 : 1);
