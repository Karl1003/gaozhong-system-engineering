import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(DIR, '../../../../../../../学业工作台/content/quiz/banks/gk2026-hb-WL.json');
const OUT = path.join(DIR, 'data/gk2026-hb-WL.verified.json');
const REPORT = JSON.parse(fs.readFileSync(path.join(DIR, 'build-report.json'), 'utf8'));
const verified = JSON.parse(fs.readFileSync(OUT, 'utf8'));

let pass = 0;
let fail = 0;
const results = [];
function check(name, cond, detail = '') {
  if (cond) { pass++; results.push('PASS ' + name + (detail ? ' :: ' + detail : '')); }
  else { fail++; results.push('FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}

const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const srcSha = sha(fs.readFileSync(SRC));
check('content 题库已合入且与复核数据逐字节一致', srcSha === REPORT.outputSha256, srcSha.slice(0, 12));
check('题目总数 15', verified.count === 15 && verified.items.length === 15, 'count=' + verified.count);
const ns = verified.items.map((x) => x.n).join(',');
check('题号 1—15 连续且齐全', ns === Array.from({ length: 15 }, (_, i) => i + 1).join(','), ns);
check('每题有 id/答案/解析', verified.items.every((x) => x.id && x.answer && x.solution && x.hasAnswer && x.hasSolution));
const text = verified.items.map((x) => x.solution + '\n' + x.answer + '\n' + x.stem).join('\n');
check('无残留“待核”标记', !text.includes('待核'));
const byN = Object.fromEntries(verified.items.map((x) => [x.n, x]));
check('Q1 答案为 D', byN[1].answer === 'D');
check('Q1 题干为官方核反应式', byN[1].stem.includes('{}^{a}_{39}') && byN[1].stem.includes('{}^{1}_{b}'));
check('Q1 解析 a=89', byN[1].solution.includes('a = 89'));
check('Q7 已补入且答案 B', byN[7].answer === 'B' && byN[7].options.length === 4 && byN[7].stem.includes('3B'));
check('Q7 题干参数已校正', byN[7].stem.includes('2R') && byN[7].stem.includes('4B^2L^3') && !byN[7].stem.includes('2R_0') && !byN[7].stem.includes('2R0') && !byN[7].stem.includes('4B^2L^2'));
check('Q7 解析给出 10L 且注明磁场突变磁通', byN[7].solution.includes('10L') && byN[7].solution.includes('2BL^2') && byN[7].solution.includes('BLq'));
check('Q8 答案 AC', byN[8].answer === 'AC' && byN[8].solution.includes('n_1=50'));
check('Q9 答案 BD', byN[9].answer === 'BD' && byN[9].solution.includes('周期相等'));
check('Q11(3) 答案 6.4×10⁻⁶', byN[11].answer.includes('6.4\\times10^{-6}') && !byN[11].answer.includes('7.0'));
check('Q11 解析斜率 2.3', byN[11].solution.includes('2.3'));
check('Q11 题干完整且无伪选项', Array.isArray(byN[11].options) && byN[11].options.length === 0 && byN[11].stem.includes('电阻箱') && byN[11].stem.includes('（4）') && byN[11].stem.includes('2.3'));
check('Q12 题干完整且无伪选项', Array.isArray(byN[12].options) && byN[12].options.length === 0 && byN[12].stem.includes('（5）') && byN[12].stem.includes('A. 步骤') && byN[12].stem.includes('C. 钩码质量'));
check('Q14(2) 官方写法', byN[14].answer.includes('8Em') && byN[14].answer.includes('3qr'));
for (const poly of ['k^3+3k^2+35k-31>0', '3k^3+k^2+25k-37<0', 'k^3-21k^2+19k-23>0']) {
  check('Q15 含 ' + poly, byN[15].answer.includes(poly));
}
check('Q15 不再保留旧答案', !byN[15].answer.includes('k\\le1 且'));
const allKinds = verified.items.every((x) => ['choice', 'multi'].includes(x.kind) ? Array.isArray(x.options) && x.options.length >= 4 : x.kind === 'subjective' && (!x.options || x.options.length === 0));
check('题型结构完整', allKinds);
check('选择/多选题型与题型一致', verified.items.every((x) => (x.type === '多选题') === (x.kind === 'multi')));
const review = fs.readFileSync(path.join(DIR, '答案复核表.md'), 'utf8');
check('复核表含 15 行题号', Array.from({ length: 15 }, (_, i) => '| ' + (i + 1) + ' |').every((s) => review.includes(s)));
check('复核表记录原库 SHA', review.includes(REPORT.originalSha256));
const outSha = sha(fs.readFileSync(OUT));
check('输出 SHA 与构建报告一致', outSha === REPORT.outputSha256, outSha.slice(0, 12));

fs.writeFileSync(path.join(DIR, 'verify-report.json'), JSON.stringify({ date: REPORT.date, pass, fail, outSha256: outSha, results }, null, 2) + '\n', 'utf8');
console.log(results.join('\n'));
console.log((fail === 0 ? 'PHYSICS_VERIFY_PASS ' : 'PHYSICS_VERIFY_FAIL ') + pass + '/' + (pass + fail));
process.exit(fail === 0 ? 0 : 1);

