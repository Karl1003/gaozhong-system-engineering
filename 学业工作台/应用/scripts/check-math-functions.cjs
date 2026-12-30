#!/usr/bin/env node
/* check-math-functions.cjs · 函数家族与层级（MathFunctionFamily）离线验收 */
const path = require('node:path');
const F = require(path.resolve(__dirname, '..', 'zones', 'lab', 'math-function-family.js'));
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('PASS ' + msg); }
  else { fail++; console.error('FAIL ' + msg); }
}
function near(a, b, eps = 1e-9) { return Math.abs(a - b) <= eps; }

ok(F.version === '1.0.0', '版本 1.0.0');
ok(JSON.stringify(F.ORDER) === JSON.stringify(['linear', 'quadratic', 'inverse', 'power', 'exponential', 'logarithmic', 'trigonometric']), '教学顺序：一次→二次→反比例→幂→指数→对数→三角');
ok(F.STAGES.length === 2 && F.STAGES[0].ids.length === 3 && F.STAGES[1].ids.length === 4, '两阶段：初中 3 族 + 高中必修一 4 族');
const staged = F.STAGES.flatMap(s => s.ids);
ok(JSON.stringify(staged) === JSON.stringify(F.ORDER), '每个函数族在层级路线中恰好出现一次');
ok(F.ORDER.every(id => F.stageOf(id)), 'stageOf 覆盖全部函数族');

const required = ['name', 'en', 'form', 'stage', 'grade', 'special', 'domain', 'range', 'monotonic', 'parity', 'periodic', 'keyPoint', 'asym', 'shape', 'caution', 'curves', 'caption', 'pill'];
ok(F.ORDER.every(id => required.every(k => F.FAMILIES[id][k] && String(F.FAMILIES[id][k]).length > 0)), '每个函数族字段齐全（性质/图像/易错）');
ok(F.ORDER.every(id => F.FAMILIES[id].curves.length >= 2), '每个函数族至少 2 条典型曲线');
ok(F.ORDER.every(id => F.FAMILIES[id].curves.every(c => c.label && c.expr && c.fn && c.color)), '曲线含图例、解析式、求值函数与颜色');
ok(F.FAMILIES.exponential.pairWith === 'logarithmic' && F.FAMILIES.logarithmic.pairWith === 'exponential', '指数 / 对数互为反函数对照');
ok(!F.FAMILIES.linear.pairWith && !F.FAMILIES.power.pairWith, '其它函数族不启用反函数同屏');

ok(near(F.evalFamily('linear', 0, 1), 3), '一次函数 y=2x+1 在 x=1 得 3');
ok(near(F.evalFamily('quadratic', 0, 2), 4), '二次函数 y=x² 在 x=2 得 4');
ok(near(F.evalFamily('inverse', 0, 2), 1), '反比例函数 y=2/x 在 x=2 得 1');
ok(Number.isNaN(F.evalFamily('inverse', 0, 0)), '反比例函数 x=0 无定义');
ok(near(F.evalFamily('power', 2, 4), 2), '幂函数 y=√x 在 x=4 得 2');
ok(Number.isNaN(F.evalFamily('power', 2, -1)), '幂函数 y=√x 在 x<0 无定义');
ok(near(F.evalFamily('exponential', 0, 3), 8), '指数函数 y=2^x 在 x=3 得 8');
ok(near(F.evalFamily('exponential', 1, 3), 0.125), '指数函数 y=(1/2)^x 在 x=3 得 0.125');
ok(near(F.evalFamily('logarithmic', 0, 8), 3), '对数函数 y=log₂x 在 x=8 得 3');
ok(Number.isNaN(F.evalFamily('logarithmic', 0, 0)), '对数函数 x=0 无定义');
ok(near(F.evalFamily('trigonometric', 0, 0), 0) && near(F.evalFamily('trigonometric', 1, 0), 1), 'sin 0=0, cos 0=1');
ok(Number.isNaN(F.evalFamily('trigonometric', 2, Math.PI / 2)), 'tan π/2 无定义');

ok(F.relationOf('power').length >= 3, '幂函数与一次/二次/反比例/指数多向关联');
ok(F.relationText('exponential', 'logarithmic').id === 'r5', '指数↔对数关系可查');
ok(F.relationText('linear', 'quadratic').id === 'r1', '一次↔二次退化关系可查');
ok(F.relationText('power', 'trigonometric') === null, '无关系时不硬造关系');
ok(F.TABLE_ROWS.length === 7 && F.TABLE_ROWS.every(r => r.length === F.TABLE_COLUMNS.length), '对照表 7 行 × 8 列');
ok(F.TABLE_ROWS[0][0] === '一次函数' && F.TABLE_ROWS[6][0] === '三角函数', '对照表按教学顺序排列');
ok(F.orderedFamilies().every((f, i) => f.id === F.ORDER[i] && f.order === i + 1), 'orderedFamilies 顺序与 order 一致');

console.log('check-math-functions：pass ' + pass + ' / fail ' + fail);
process.exit(fail ? 1 : 0);
