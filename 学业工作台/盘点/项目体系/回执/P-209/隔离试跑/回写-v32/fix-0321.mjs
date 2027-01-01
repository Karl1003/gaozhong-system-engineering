import fs from 'node:fs';
const p = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/audit-patch.json';
const raw = fs.readFileSync(p, 'utf8');
const ap = JSON.parse(raw);
const OLD_A = '最值点处 ωx+φ=π/2+2kπ';
const NEW_A = '最值点处 ωx+φ=π/2+kπ（k∈Z：最高点取 π/2+2kπ，最低点取 3π/2+2kπ）';
const OLD_B = '即 φ=π/2+kπ（k∈Z，勿只取 2kπ 一支）';
const NEW_B = '即 φ=π/2+kπ（k∈Z，含最高点、最低点两支）';
let n = 0;
for (const e of ap.edits) {
  if (typeof e.after !== 'string') continue;
  if (e.after.includes(OLD_A) || e.after.includes(OLD_B)) {
    if (e.cardId !== 'P206-EXAM-0321') throw new Error('unexpected card ' + e.cardId);
    e.after = e.after.split(OLD_A).join(NEW_A).split(OLD_B).join(NEW_B);
    if (e.after.includes(OLD_A) || e.after.includes(OLD_B)) throw new Error('residual in ' + e.path);
    n++;
  }
}
if (n !== 8) throw new Error('expected 8 edits, got ' + n);
ap.note = (ap.note || '') + ' | 2027-01-01 抽检组A no16 回修：P206-EXAM-0321 相位方程补最低点支（8 叶 after 同步改）';
fs.writeFileSync(p, JSON.stringify(ap, null, 2) + '\n', 'utf8');
console.log('FIXED_EDITS=' + n);
