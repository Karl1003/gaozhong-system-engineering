import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(DIR, 'data/物理15题判断卡-v1.json');
const REPORT = JSON.parse(fs.readFileSync(path.join(DIR, 'build-report.json'), 'utf8'));
const data = JSON.parse(fs.readFileSync(OUT, 'utf8'));
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let pass = 0, fail = 0;
const results = [];
function check(name, cond, detail = '') {
  if (cond) { pass++; results.push('PASS ' + name + (detail ? ' :: ' + detail : '')); }
  else { fail++; results.push('FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

check('题目卡 15 张', data.questionCards.length === 15, String(data.questionCards.length));
check('题号 1—15 连续', data.questionCards.map((x) => x.n).join(',') === Array.from({ length: 15 }, (_, i) => i + 1).join(','));
check('题型卡 4 张', data.typeCards.length === 4);
check('复合卡 7 张', data.compositeCards.length === 7, String(data.compositeCards.length));
check('输出 SHA 与构建报告一致', sha(fs.readFileSync(OUT)) === REPORT.outputSha256, REPORT.outputSha256.slice(0, 12));

const types = Object.fromEntries(data.typeCards.map((x) => [x.id, x]));
const composites = Object.fromEntries(data.compositeCards.map((x) => [x.id, x]));

let structureOk = true, phraseOk = true, choiceOk = true, linksOk = true;
const bad = [];
for (const q of data.questionCards) {
  const sp = q.sentenceParts || {};
  const lg = q.logic || {};
  if (!sp.recognize || !sp.judge || !sp.exclude) { structureOk = false; bad.push(q.id + ':sentenceParts'); }
  if (!sp.recognize.includes('看到') || !sp.judge.includes('发现') || !sp.exclude.includes('若')) phraseOk = false;
  if (!lg.signal || !lg.candidate || !lg.criterion || !lg.check) { structureOk = false; bad.push(q.id + ':logic'); }
  const choices = q.toolChoices || [];
  if (choices.length !== 4 || choices.filter((c) => c.correct).length !== 1) { choiceOk = false; bad.push(q.id + ':choices'); }
  if ((q.toolExclusions || []).length !== 3) { choiceOk = false; bad.push(q.id + ':exclusions'); }
  if (!q.answerForm || !q.steps || q.steps.length < 2 || !q.answerCheck || !q.pitfalls || q.pitfalls.length < 2) { structureOk = false; bad.push(q.id + ':fields'); }
  if (!types[q.typeCardId]) { linksOk = false; bad.push(q.id + ':typeCard'); }
  else if (!types[q.typeCardId].questionIds.includes(q.id)) { linksOk = false; bad.push(q.id + ':typeBacklink'); }
  for (const cid of q.compositeIds || []) {
    if (!composites[cid]) { linksOk = false; bad.push(q.id + ':compositeMissing'); }
    else if (!composites[cid].questionIds.includes(q.id)) { linksOk = false; bad.push(q.id + ':compositeBacklink'); }
  }
}
check('每题三句/判定链/步骤/易错完整', structureOk, bad.filter((x) => x.includes(':sentenceParts') || x.includes(':logic') || x.includes(':fields')).slice(0, 3).join(' '));
check('三句含“看到/发现/若”句式', phraseOk);
check('每题四工具 1 正 3 错', choiceOk, bad.filter((x) => x.includes(':choices') || x.includes(':exclusions')).slice(0, 3).join(' '));
check('题型/复合双向回指', linksOk, bad.filter((x) => x.includes('ir') || x.includes('Missing') || x.includes('Backlink') || x.includes('typeCard')).slice(0, 3).join(' '));

let typeOk = true, compOk = true;
for (const t of data.typeCards) {
  const lg = t.logic || {};
  const sp = t.sentenceParts || {};
  if (!t.boundary || !sp.recognize || !sp.judge || !sp.exclude || !lg.signal || !lg.candidate || !lg.criterion || !lg.boundary || !lg.check) typeOk = false;
}
for (const c of data.compositeCards) {
  const lg = c.logic || {};
  const sp = c.sentenceParts || {};
  if (!Array.isArray(c.components) || c.components.length < 2 || !c.interface || !sp.recognize || !sp.judge || !sp.exclude) compOk = false;
  if (!lg.signal || !lg.candidate || !Array.isArray(lg.components) || lg.components.length < 2 || !lg.interface || !lg.check) compOk = false;
  if (c.questionIds.some((id) => !data.questionCards.find((q) => q.id === id && q.compositeIds.includes(c.id)))) compOk = false;
}
check('题型卡边界/三句/判定链完整', typeOk);
check('复合卡组件≥2/接口/三句/判定链完整', compOk);
check('复合挂接 7 题、单点 8 题', data.stats.compositeLinkedQuestions === 7 && data.stats.singlePointQuestions === 8);

const byN = Object.fromEntries(data.questionCards.map((x) => [x.n, x]));
check('Q1 答案 D 与官方核反应式', byN[1].answerForm.includes('D') && byN[1].sentenceParts.recognize.includes('核反应'));
check('Q7 已补且答案 B', byN[7].answerForm.includes('B') && byN[7].verifiedAnswer.includes('B'));
check('Q8 答案 AC', byN[8].answerForm.includes('AC'));
check('Q9 答案 BD', byN[9].answerForm.includes('BD'));
check('Q10 答案 AD', byN[10].answerForm.includes('AD'));
check('Q11（3）6.4×10⁻⁶', byN[11].answerForm.includes('6.4×10⁻⁶'));
check('Q14 三问官方形式', byN[14].answerForm.includes('25qEr/(6m)') && byN[14].answerForm.includes('8mE/(3qr)') && byN[14].answerForm.includes('(0,−r)'));
for (const poly of ['k³+3k²+35k−31>0', '3k³+k²+25k−37<0', 'k³−21k²+19k−23>0']) {
  check('Q15 含 ' + poly, byN[15].answerForm.includes(poly));
}
check('Q15 不保留旧答案', !byN[15].answerForm.includes('k≤1 且'));

const md = fs.readFileSync(path.join(DIR, '判断卡总表.md'), 'utf8');
check('总表含 15 题行', Array.from({ length: 15 }, (_, i) => '| ' + (i + 1) + ' |').every((s) => md.includes(s)));
check('总表记录输出 SHA', md.includes(REPORT.outputSha256));

fs.writeFileSync(path.join(DIR, 'verify-report.json'), JSON.stringify({ date: REPORT.date, pass, fail, outputSha256: REPORT.outputSha256, results }, null, 2) + '\n', 'utf8');
console.log(results.join('\n'));
console.log((fail === 0 ? 'PHYSICS_CARDS_VERIFY_PASS ' : 'PHYSICS_CARDS_VERIFY_FAIL ') + pass + '/' + (pass + fail));
process.exit(fail === 0 ? 0 : 1);
