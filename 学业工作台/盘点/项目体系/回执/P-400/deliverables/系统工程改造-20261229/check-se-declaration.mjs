// 系统工程闸门原型（check-se-declaration）——只读扫描：每张新功能卡/提案是否含五步三刀 5 行。
// 用法：node check-se-declaration.mjs [目录或文件...]
// 默认扫：盘点/项目体系/提案/*.md 与 盘点/项目体系/回执/P-400/*.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const ps = path.join(root, '盘点/项目体系');
const KEYS = ['定边界', '拆结构', '找接口', '看反馈', '算权衡'];

const targets = process.argv.slice(2).length
  ? process.argv.slice(2).map((p) => path.resolve(p))
  : [...fs.readdirSync(path.join(ps, '提案')).filter((f) => f.endsWith('.md')).map((f) => path.join(ps, '提案', f)),
     ...fs.readdirSync(path.join(ps, '回执/P-400')).filter((f) => f.endsWith('.md')).map((f) => path.join(ps, '回执/P-400', f))];

const rows = targets.map((f) => {
  const txt = fs.readFileSync(f, 'utf8');
  const hit = KEYS.filter((k) => txt.includes(k));
  return { file: path.relative(ps, f), ok: hit.length === KEYS.length, hit: hit.length, missing: KEYS.filter((k) => !txt.includes(k)) };
});
const pass = rows.filter((r) => r.ok).length;
const out = { date: '2026-12-29', rule: '五步三刀 5 行齐全（定边界/拆结构/找接口/看反馈/算权衡）', total: rows.length, pass, fail: rows.length - pass, rows };
console.log(JSON.stringify({ total: out.total, pass: out.pass, fail: out.fail }, null, 0));
for (const r of rows) if (!r.ok) console.log('FAIL', r.file, '缺:', r.missing.join('、'));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
