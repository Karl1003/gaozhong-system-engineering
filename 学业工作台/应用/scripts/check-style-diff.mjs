/* check-style-diff.mjs — 六基底风格差异闸门
   读 config/bases.js 六个基底，两两比较 font/radius/borderW/shadow/motif 五项；
   任一对差异项 <3 即 FAIL。输出 6×6 差异矩阵与每对差异项数。 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP = process.cwd();
const src = fs.readFileSync(path.join(APP, 'config/bases.js'), 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox);
const bases = sandbox.window.WB_BASES || [];

const FIELDS = ['font', 'radius', 'borderW', 'shadow', 'motif'];
const fails = [];

if (bases.length !== 6) fails.push(`基底条数 ${bases.length}，应为 6`);
for (const b of bases) {
  for (const f of FIELDS) if (b[f] === undefined || b[f] === '') fails.push(`${b.id} 缺差异字段 ${f}`);
}

const diff = (a, b) => FIELDS.filter((f) => String(a[f]) !== String(b[f])).length;

const ids = bases.map((b) => b.id);
const pairs = [];
const matrix = bases.map((a, i) =>
  bases.map((b, j) => (i === j ? '—' : String(diff(a, b))))
);
for (let i = 0; i < bases.length; i++) {
  for (let j = i + 1; j < bases.length; j++) {
    pairs.push([ids[i], ids[j], diff(bases[i], bases[j])]);
  }
}
for (const [a, b, d] of pairs) if (d < 3) fails.push(`${a} ↔ ${b} 差异 ${d} 项，应 ≥3`);

const colW = Math.max(...ids.map((s) => s.length), 3) + 1;
const pad = (s) => String(s).padEnd(colW);
console.log('六基底风格差异矩阵（单元格 = 差异项数 / 5）');
console.log(pad('') + ids.map(pad).join(''));
matrix.forEach((row, i) => console.log(pad(ids[i]) + row.map(pad).join('')));
console.log('');
for (const [a, b, d] of pairs) console.log(`${a} ↔ ${b}：差异 ${d} 项（共享 ${5 - d} 项）`);

if (fails.length) {
  console.log(`\ncheck-style-diff：FAIL ${fails.length}\n - ${fails.join('\n - ')}`);
  process.exit(1);
}
console.log('\ncheck-style-diff：PASS');
