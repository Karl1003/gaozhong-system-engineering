#!/usr/bin/env node
// P-312 缺陷 1—2 验收脚本（草案）：核对共点力动态平衡「动态三角形」读数应给的数值，与候选补丁 4 处改动是否在位。
// 只读：回执/P-312/candidate-patch-phy-equilibrium.json；不改 应用/。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const DEG = Math.PI / 180;

// 规律（页面 :446 原文）：F = G·sinα / sin(α+θ)，N = G·sinθ / sin(α+θ)；θ = 90°−α 时 F 最小 = G·sinα
const G = 10, alpha = 35, theta = 20;
const F = G * Math.sin(alpha * DEG) / Math.sin((alpha + theta) * DEG);
const N = G * Math.sin(theta * DEG) / Math.sin((alpha + theta) * DEG);
const Fmin = G * Math.sin(alpha * DEG);
console.log('== 1 数值 ==');
ok(near(F, 7.0024, 1e-3), 'G=10,α=35°,θ=20° → F ≈ 7.00 N', F.toFixed(4));
ok(near(N, 4.1752, 1e-3), 'N ≈ 4.18 N', N.toFixed(4));
ok(near(Fmin, 5.7358, 1e-3), 'F 最小值 = G·sinα ≈ 5.74 N（θ=90°−α=55°）', Fmin.toFixed(4));
ok(near(G * Math.sin(35 * DEG) / Math.sin((35 + 55) * DEG), Fmin, 1e-9), 'θ=55° 时 F 公式值 = G·sinα（极小值一致）');
ok(near(G * Math.sin(20 * DEG) / Math.sin(55 * DEG), 4.1752, 1e-3) && near(G * Math.sin(35 * DEG) / Math.sin(55 * DEG), 7.0024, 1e-3), 'θ=55° 时 N、F 数值合理（N≈4.18，F≈7.00）');

console.log('== 2 候选补丁结构 ==');
const patch = JSON.parse(fs.readFileSync(path.join(here, 'candidate-patch-phy-equilibrium.json'), 'utf8'));
ok(patch.target === '应用/zones/lab/phy-equilibrium.js', '目标文件 = phy-equilibrium.js');
ok(patch.changes.length === 4, '4 处改动（F / N / Fmin / txt）', patch.changes.length);
const lines = patch.changes.map((c) => c.line).join(',');
ok(lines.includes('450') && lines.includes('448') && lines.includes('449') && lines.includes('453'), '行号 448/449/450/453 对齐实测定位', lines);
ok(patch.changes.every((c) => /≈/.test(c.after) || /≈/.test(c.before)), '每处补丁都补「≈ 数值」');
ok(patch.accept.some((a) => /5\.74/.test(a)), 'accept 写明 F_min ≈ 5.74 N');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
