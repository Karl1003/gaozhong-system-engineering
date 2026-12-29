#!/usr/bin/env node
// 验收草案：全真实验室 / 插件入口 dist/ 前缀缺口
// 用法：node check-fulllab-entry.draft.mjs
// 判据：plugin.json 里所有 html 入口（entry + pages）在去 dist/ 前缀后都能在 应用/zones/lab/ 找到文件；
//       当前状态如实报出断链条数（合入前应 >0），模拟修复后应为 0。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(here, '../../../../../../应用/zones/lab');
const plugin = JSON.parse(fs.readFileSync(path.join(LAB, 'plugin.json'), 'utf8'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };
const exists = (p) => fs.existsSync(path.join(LAB, p));

console.log('== 1 当前状态 ==');
ok(!exists('dist'), 'dist/ 目录不存在（如存在请改本脚本前提）');
const entries = [['entry', plugin.entry], ...Object.entries(plugin.pages || {})];
const broken = entries.filter(([, v]) => !exists(v));
ok(broken.length === 10, '当前断链 html 入口 10 条（entry + 9 pages）', broken.length);
ok(entries.every(([, v]) => v.startsWith('dist/')), '全部 10 条都带 dist/ 前缀');
ok(Object.keys(plugin.pages || {}).length === 9, 'pages 9 条（portal/demo/catalog/physics/chemistry/biology/math/models/fulllab）');

console.log('== 2 模拟修复（去掉 dist/ 前缀） ==');
const fixed = entries.map(([k, v]) => [k, v.replace(/^dist\//, '')]);
const stillBroken = fixed.filter(([, v]) => !exists(v));
ok(stillBroken.length === 0, '去前缀后 10 条入口全部可解析到文件', stillBroken.map((x) => x[0] + '→' + x[1]).join(','));
const names = fixed.map(([, v]) => v);
ok(names.every((n) => /\.html$/.test(n)) && new Set(names).size === 9, '10 条入口都是 .html，去重后 9 个文件（entry 与 pages.portal 同为 演示总台.html）');

console.log('== 3 与 hashRoutes 口径一致 ==');
const keys = Object.keys(plugin.hashRoutes || {});
const hit = keys.filter((k) => names.includes(k) || exists(k));
ok(keys.length >= 5 && hit.length === keys.length, 'hashRoutes 的键都能落到实际文件（不带 dist 前缀）', keys.filter((k) => !hit.includes(k)).join(','));
ok(keys.includes('全真实验室.html'), 'hashRoutes 含 全真实验室.html（与去前缀后的 fulllab 入口同名）');

console.log('== 4 其他 dist/ 引用（不改，仅报数） ==');
const txt = fs.readFileSync(path.join(LAB, 'plugin.json'), 'utf8');
const refs = Array.from(new Set((txt.match(/dist\/[A-Za-z0-9_\u4e00-\u9fa5\-.]+\.(?:js|css|html)/g) || [])));
const other = refs.filter((r) => !/\.html$/.test(r));
const otherMissing = other.filter((r) => !exists(r.replace(/^dist\//, '')));
console.log('  · plugin.json 里 dist/ 引用共 ' + refs.length + ' 条（html ' + (refs.length - other.length) + '，js/css ' + other.length + '）');
console.log('  · js/css 去前缀后仍缺 ' + otherMissing.length + ' 条' + (otherMissing.length ? '：' + otherMissing.slice(0, 8).join(', ') : ''));
ok(otherMissing.length === 0, 'js/css 模块引用去前缀后也都能找到（供主线决定是否一并改）', otherMissing.slice(0, 5).join(','));

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
