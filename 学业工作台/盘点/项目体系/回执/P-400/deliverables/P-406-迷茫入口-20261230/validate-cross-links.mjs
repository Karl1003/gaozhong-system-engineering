// 交叉引用校验（validate-cross-links.mjs）——只读：02 自查表 ↔ 05 方法卡 ↔ 04 心理卡。
// 用法：node validate-cross-links.mjs [02.md] [05.json] [04.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CLASSES = ['目标缺失', '意义感弱', '受挫', '疲惫', '比较', '信息过载'];
const md = fs.readFileSync(process.argv[2] || path.join(here, '02-迷茫自查6类.md'), 'utf8');
const methods = JSON.parse(fs.readFileSync(process.argv[3] || path.join(here, '05-方法卡数据.json'), 'utf8')).cards || [];
const psychs = JSON.parse(fs.readFileSync(process.argv[4] || path.join(here, '../治理信息与按键审计-20261229/04-计划卡与心理卡数据.json'), 'utf8')).psychCards.cards || [];
const mById = Object.fromEntries(methods.map((c) => [c.id, c]));
const pIds = new Set(psychs.map((c) => c.id));

const issues = [], checks = [];
const ok = (cond, name, msg) => { checks.push(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) issues.push(`${name}: ${msg || ''}`); };

const rows = [];
for (const line of md.split(/\r?\n/)) {
  if (!line.startsWith('|')) continue;
  const m = line.match(/M-\d{2}/), p = line.match(/PSY-\d{2}/);
  const cls = CLASSES.find((c) => line.includes(c));
  if (cls && m && p) rows.push({ cls, m: m[0], p: p[0] });
}
ok(rows.length === 6 && new Set(rows.map((r) => r.cls)).size === 6, '02 表覆盖 6 类且每类 1 行', `行 ${rows.length}`);
const missingM = rows.filter((r) => !mById[r.m]).map((r) => r.m);
ok(missingM.length === 0, '引用的方法卡都存在', missingM.join(','));
const missingP = rows.filter((r) => !pIds.has(r.p)).map((r) => r.p);
ok(missingP.length === 0, '引用的心理卡都存在', missingP.join(','));
const mismatch = rows.filter((r) => mById[r.m] && mById[r.m].forClass !== r.cls).map((r) => `${r.m}:${mById[r.m].forClass}≠${r.cls}`);
ok(mismatch.length === 0, '方法卡 forClass 与 02 表一致', mismatch.join(','));
const used = new Set(rows.map((r) => r.m));
ok(methods.every((c) => used.has(c.id)), '05 每张卡都被 02 表引用', methods.filter((c) => !used.has(c.id)).map((c) => c.id).join(','));

const out = { ok: issues.length === 0, rows: rows.length, methods: methods.length, psychs: psychs.length, checks, issues };
console.log(JSON.stringify(out));
process.exit(out.ok ? 0 : 1);
