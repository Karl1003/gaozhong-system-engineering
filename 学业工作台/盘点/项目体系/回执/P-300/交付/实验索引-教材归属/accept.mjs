#!/usr/bin/env node
// 验收：实验索引 · 教材归属（册 / 章 / 节）
// 用法：node accept.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(here, '../../../../../../应用/zones/lab');
const html = fs.readFileSync(path.join(here, '实验索引.html'), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e ? '  ← ' + e : '')); } };

const m = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
const D = m ? JSON.parse(m[1]) : { rows: [], books: [] };
const rows = D.rows;

console.log('== 1 行数与教材归属 ==');
ok(rows.length === 103, '103 行（与 LAB_CATALOG.labs 一致）', rows.length);
ok(rows.every((r) => r.book && r.ch && r.sec), '每行都有 册 / 章 / 节', rows.filter((r) => !r.book || !r.ch || !r.sec).map((r) => r.id).join(','));
ok(D.books.length === 14 && D.need.length === 5 && D.sel.length === 9, '14 册：必修 5 + 选择性必修 9', JSON.stringify([D.books.length, D.need.length, D.sel.length]));
const secNums = Array.from(new Set(rows.map((r) => (r.sec.match(/第[一二三四五六七八九十\d]+节/) || [''])[0]).filter(Boolean)));
ok(secNums.length >= 5, '节号覆盖多个小节（' + secNums.length + ' 种）', secNums.slice(0, 5).join(','));
ok(rows.every((r) => /^第.+章/.test(r.ch)), '章名均以「第…章」开头');
ok(rows.filter((r) => r.book.indexOf('选择性必修') === 0).length === rows.filter((r) => r.book.indexOf('必修') !== 0).length, '选择性必修行数与册表一致');

ok(rows.every((r) => r.dim && r.dim !== '—'), '每行都有维度（0D/1D/2D/3D）', rows.filter((r) => !r.dim || r.dim === '—').map((r) => r.id).join(','));
console.log('== 2 入口可达 ==');
const badHref = rows.filter((r) => r.href && !fs.existsSync(path.join(LAB, r.href.split('#')[0])));
ok(badHref.length === 0, '103 行「去演示」目标文件都存在', badHref.slice(0, 3).map((r) => r.id + '→' + r.href).join(','));
ok(rows.every((r) => r.href), '每行都有演示入口', rows.filter((r) => !r.href).length);
ok(rows.every((r) => r.card === '实验目录.html#exp-' + r.id), '每行「看卡片」= 实验目录.html#exp-<id>');
ok(fs.existsSync(path.join(LAB, '实验目录.html')), '实验目录.html 存在');

console.log('== 3 页面 ==');
ok(html.includes('window.__idx'), '暴露 window.__idx（只读验收句柄）');
ok(/data-s="WL"/.test(html) && /data-s="HX"/.test(html) && /data-s="SW"/.test(html), '三学科筛选 chip');
ok(/id="book"/.test(html) && /id="ch"/.test(html) && /id="q"/.test(html), '册 / 章 / 搜索 三件筛选');
ok(/optgroup label="必修"/.test(html) && /optgroup label="选择性必修"/.test(html), '册下拉按 必修 / 选择性必修 分组');
ok(!/https?:\/\//.test(html), '无 http(s) 外链（离线）');
ok(/--tap:44px/.test(html) && /@media \(max-width:760px\)/.test(html) && /:focus-visible/.test(html), '44px 触控 / 窄屏 / 焦点可见');

console.log('\n结果：' + pass + ' 通过，' + fail + ' 失败');
process.exit(fail ? 1 : 0);
