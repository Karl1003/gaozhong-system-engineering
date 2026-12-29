#!/usr/bin/env node
// 验收脚本：分子表示法阶梯（0D → 2D → 3D）
// 用法：node accept.mjs   （静态检查；运行态见 README 的 Playwright 记录）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '分子表示法.html'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };

console.log('== 1 三层七写法齐备 ==');
const names = ['最简式', '分子式', '电子式', '结构式', '结构简式', '球棍模型', '空间填充模型'];
ok(names.every((n) => html.includes(n)), '七种写法名称都在页面里', names.filter((n) => !html.includes(n)).join(','));
ok(/class="badge">0D</.test(html) && /class="badge">2D</.test(html) && /class="badge">3D</.test(html), '0D / 2D / 3D 三层徽标在位');
ok(html.includes('不涉及结构') && html.includes('谁和谁连') && html.includes('真实的空间立体几何'), '三层各有一句「这一层给什么」');
ok(!/\*\*/.test(html), '页面无残留 Markdown 星号');
ok(/@media \(max-width:720px\)/.test(html) && /@media \(max-width:820px\)/.test(html), '窄屏断点 720 / 820');

console.log('== 2 分子数据 ==');
const ids = (html.match(/\{id:'[a-z0-9]+'/g) || []).map((s) => s.slice(5, -1));
ok(ids.length === 7, '7 个分子', ids.join(','));
ok(['h2o', 'co2', 'ch4', 'nh3', 'c2h4', 'c2h2', 'c6h6'].every((i) => ids.includes(i)), '水/二氧化碳/甲烷/氨/乙烯/乙炔/苯 全在');
ok(/simplest:'H₂O'[\s\S]*?molecular:'H₂O'[\s\S]*?condensed:'H—O—H'/.test(html), '水：最简式 H₂O · 分子式 H₂O · 结构简式 H—O—H');
ok(/lone:\[\{a:0,ang:58\},\{a:0,ang:122\}\]/.test(html), '水：O 上 2 对孤对（58° / 122°）');
ok(/bonds:\[\[0,1,1\],\[0,2,1\]\]/.test(html), '水：2 条 O—H 单键');
ok(/simplest:'CH₂'[\s\S]*?molecular:'C₂H₄'/.test(html) && /simplest:'CH'[\s\S]*?molecular:'C₆H₆'/.test(html), '最简式 ≠ 分子式的例子（乙烯 CH₂/C₂H₄、苯 CH/C₆H₆）在位');
ok(/VDW=\{H:1\.20,C:1\.70,N:1\.55,O:1\.52\}/.test(html) && /RAD=\{H:\.30,C:\.42,N:\.40,O:\.38\}/.test(html), '球棍半径与范德华半径分表（3D 两种模型各用各的）');

console.log('== 3 交互与离线 ==');
ok(/<canvas id="c2d"/.test(html) && /<canvas id="c3d"/.test(html), '2D / 3D 两个画布在位');
ok(/data-t2="dot"/.test(html) && /data-t2="line"/.test(html) && /data-t2="cond"/.test(html), '2D 三个切换（电子式/结构式/结构简式）');
ok(/data-t3="ball"/.test(html) && /data-t3="space"/.test(html), '3D 两个切换（球棍/空间填充）');
ok(/data-mol=/.test(html), '分子选择 chip');
ok(/pointerdown/.test(html) && /pointermove/.test(html), '3D 画布可拖动旋转');
ok(html.includes('window.__molRep'), '暴露验收句柄 window.__molRep');
ok(!/https?:\/\//.test(html), '无 http(s) 外链（离线单文件）');
ok(/aria-live="polite"/.test(html) && /:focus-visible/.test(html), 'aria-live 播报 + 焦点可见');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
