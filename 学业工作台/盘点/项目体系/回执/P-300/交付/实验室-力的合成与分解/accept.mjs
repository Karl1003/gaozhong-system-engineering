#!/usr/bin/env node
// 验收脚本：力的合成与分解模块（lab.forces.parallelogram）
// 用法：node accept.mjs
// 检查：① 核心数值（合成 / 分解 / 正交分解 / 恒等式）② 页面静态结构（离线、深链、记录事件）
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const C = require('./parallelogram-core.js');

let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  ← ' + extra : '')); }
}
function near(a, b, eps) { return Math.abs(a - b) <= (eps == null ? 1e-6 : eps); }

console.log('== 1 合成（平行四边形定则）==');
let r = C.resolve(3, 4, 90);
ok(near(r.R, 5), 'F1=3,F2=4,θ=90° → R=5', r.R);
ok(near(r.angle, 53.13010235415598, 1e-6), 'R 与 F1 夹角 = atan(4/3)=53.130°', r.angle);
r = C.resolve(3, 4, 0);
ok(near(r.R, 7) && near(r.angle, 0), 'θ=0° 同向 → R=7', r.R);
r = C.resolve(3, 4, 180);
ok(near(r.R, 1) && near(Math.abs(r.angle), 180), 'θ=180° 反向 → R=1（方向与 F1 相反）', r.R + '/' + r.angle);
r = C.resolve(5, 5, 120);
ok(near(r.R, 5), 'F1=F2=5,θ=120° → R=5（菱形定则）', r.R);
for (const [a, b, t] of [[2, 7, 35], [6.5, 3.2, 140], [1, 1, 179], [9.9, 0.5, 60]]) {
  const q = C.resolve(a, b, t);
  ok(near(q.R * q.R, q.identity, 1e-9), `恒等式 R²=F1²+F2²+2F1F2cosθ（${a},${b},${t}°）`, q.R * q.R + ' vs ' + q.identity);
}

console.log('== 2 分解（已知 R 与两方向）==');
let d = C.decompose(10, 30, 45);
ok(near(d.F1, 10 * Math.sin(45 * Math.PI / 180) / Math.sin(75 * Math.PI / 180), 1e-9), 'R=10,α=30°,β=45° → F1=7.3205', d.F1);
ok(near(d.F2, 10 * Math.sin(30 * Math.PI / 180) / Math.sin(75 * Math.PI / 180), 1e-9), 'F2=5.1764', d.F2);
ok(near(d.rebuiltR, 10, 1e-9) && near(d.rebuiltDir, 0, 1e-9), '重建：F1+F2 合成回 R=10、方向 0°', d.rebuiltR + '/' + d.rebuiltDir);
d = C.decompose(6, 40, 40);
ok(near(d.F1, d.F2, 1e-9), 'α=β 对称分解 → F1=F2', d.F1 + ' vs ' + d.F2);
ok(C.decompose(10, 90, 90) === null, 'α+β=180° 无解 → null');

console.log('== 3 正交分解 / 三角形定则 ==');
const cp = C.components(10, 37);
ok(near(cp.x, 10 * Math.cos(37 * Math.PI / 180), 1e-9) && near(cp.y, 10 * Math.sin(37 * Math.PI / 180), 1e-9), 'F=10 沿 37° → x=7.986, y=6.018', cp.x.toFixed(3) + ',' + cp.y.toFixed(3));
const tr = C.triangle(3, 4, 90);
ok(near(tr.B[0], 3) && near(tr.B[1], 4) && near(Math.hypot(tr.B[0], tr.B[1]), 5), '三角形定则 F1+F2 末端 = (3,4)，模 5', JSON.stringify(tr.B));
const byDir = C.resolveByDirs(3, 4, 0, 90);
ok(near(byDir.R, 5) && near(byDir.dirR, r === null ? 0 : Math.atan2(4, 3) * 180 / Math.PI, 1e-9), '按方向角合成 R=5、方向 53.130°', byDir.R);
ok(near(byDir.angle, Math.atan2(4, 3) * 180 / Math.PI, 1e-9), 'resolveByDirs 返回与 F1 的夹角 angle=53.130°', byDir.angle);

console.log('== 4 页面静态结构 ==');
const html = fs.readFileSync(path.join(here, '力的合成与分解.html'), 'utf8');
const view = fs.readFileSync(path.join(here, 'parallelogram-view.js'), 'utf8');
ok(/<canvas id="cv"/.test(html), '页面含 canvas#cv');
ok(html.includes('./parallelogram-core.js') && html.includes('./parallelogram-view.js'), '页面引入 core + view');
ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')), '页面离线（无 http(s) 外链）');
ok(/location\.hash/.test(html) && html.includes('#parallelogram'), '页面读 location.hash 并默认 #parallelogram');
ok(/shouzhong\/tool-usage-event\/v1\.1/.test(html) && /reasonCode/.test(html) && /"at"|at:/.test(html), '记录事件符合 P-304 schema v1.1（at / reasonCode）');
ok(/'WL-3-4'/.test(html) && html.includes('物理演示.html#parallelogram'), '事件 targetId = 物理演示.html#parallelogram，sectionId = WL-3-4');
ok(/LabNotebook|localStorage/.test(html), '记录落 localStorage（独立页无 LabNotebook 时）');
ok(/function draw\(/.test(view) && /hitHandle/.test(view) && /geometry/.test(view), 'view 暴露 draw / geometry / hitHandle');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
