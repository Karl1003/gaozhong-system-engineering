#!/usr/bin/env node
// 验收草案：数学演示「图像」嵌入旧路径 404
// 用法：node check-math-rel.draft.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../../../../../../');
const LAB = path.join(ROOT, '应用/zones/lab');
const APP = path.join(ROOT, '应用');
const html = fs.readFileSync(path.join(LAB, '数学演示.html'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };

const A = '工具链/巧传成范/site/index.html';
const B = '../toolbox/index.html';
console.log('== 1 当前状态 ==');
ok(html.includes(A), '数学演示.html 仍含旧路径 工具链/巧传成范/site/index.html（rel）');
ok(html.includes(B), '数学演示.html 仍含旧路径 ../toolbox/index.html（relDeploy）');
ok(fs.existsSync(path.join(LAB, '../../../工具链/巧传成范/site/index.html')), '旧路径 1 在 学业工作台/工具链/巧传成范/site/index.html 实际存在（以 学业工作台 为根部署时 rel() 可用；上轮 404 是巡检服务器只以 lab 为根所致，结论撤回）');
ok(!fs.existsSync(path.join(LAB, '../toolbox/index.html')), '旧路径 2 应用/zones/toolbox 不存在（仅作 rel 失败后的备用分支）');
ok(fs.existsSync(path.join(APP, 'index.html')), '候选目标 应用/index.html 存在');

console.log('== 2 模拟修复 ==');
const fixed = html.split("abs('../../../工具链/巧传成范/site/index.html?embed=1#graph')").join("abs('../../index.html?embed=1#graph')").split("abs('../toolbox/index.html?embed=1#graph')").join("abs('../../index.html?embed=1#graph')");
ok(!fixed.includes("abs('../../../工具链/巧传成范/site/index.html?embed=1#graph')") && !fixed.includes("abs('../toolbox/index.html?embed=1#graph')"), '替换后两处 abs() 旧路径 0 处（:1315 注释保留说明）');
ok(fixed.includes("abs('../../index.html?embed=1#graph')"), '替换后 rel()/relDeploy() 指向 应用/index.html');
ok(/8090/.test(fixed), '8090 回退仍在（主线可改为提示文案）');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
