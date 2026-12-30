// patch 队列校验（check-patch-queue.mjs）——只读：校验 patch-queue-20261230.json 的结构、源件存在、依赖顺序、验收命令可跑、回滚点齐全。
// 用法：node check-patch-queue.mjs [queue.json] ；末行 JSON {ok,passed,total,checks}；写本目录 result.json；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../../'); // E:\高中系统工程
const qfile = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, '../../deliverables/patch队列-20261230/patch-queue-20261230.json');
const q = JSON.parse(fs.readFileSync(qfile, 'utf8'));
const checks = [];
const ck = (name, cond) => checks.push((cond ? 'PASS ' : 'FAIL ') + name);
const exists = (rel) => fs.existsSync(path.join(root, rel));
const items = Array.isArray(q.items) ? q.items : [];
const planned = new Set();
items.forEach((it) => (it.targets || []).forEach((t) => { if (t.file && t.file.endsWith('.json') || t.file && t.file.endsWith('.mjs')) planned.add(t.file); }));

ck('schema/id/from/basis 齐', q.schema === 'shouzhong/patch-queue/v0.1' && !!q.id && !!q.from && !!q.basis);
ck('边界声明：不改 应用/ 与 content/（未收到工单前不落产品）', /不改\s*`?应用\/`?\s*与\s*`?content\/`?/.test(q.boundary || ''));
ck('队列 ≥6 项且 id 唯一', items.length >= 6 && new Set(items.map((i) => i.id)).size === items.length);
ck('order 严格递增 1..n', items.every((it, i) => it.order === i + 1));
ck('status 取值合法（已受理/待受理/已落产品）', items.every((it) => /^(已受理|待受理|已落产品)/.test(it.status || '')));
ck('每项有 受理方 与 风险', items.every((it) => !!it['受理方'] && !!it.risk));
ck('每项 sources 非空且文件都存在', items.every((it) => Array.isArray(it.sources) && it.sources.length > 0 && it.sources.every(exists)));
ck('每项 targets 非空且只写 学业工作台/ 下', items.every((it) => Array.isArray(it.targets) && it.targets.length > 0 && it.targets.every((t) => typeof t.file === 'string' && t.file.startsWith('学业工作台/'))));
ck('copy/create 的 from 都存在', items.every((it) => (it.targets || []).filter((t) => t.from).every((t) => exists(String(t.from).split('#')[0]))));
ck('每项 acceptance ≥1 且 node 命令里引用的脚本存在（计划产物除外）', items.every((it) => Array.isArray(it.acceptance) && it.acceptance.length >= 1 && it.acceptance.every((a) => {
  const m = String(a.cmd || '').match(/node\s+(\S+\.(mjs|ps1))/);
  if (!m) return true;
  const p = m[1];
  return exists(p) || planned.has(p);
})));
ck('每项 rollback 非空', items.every((it) => typeof it.rollback === 'string' && it.rollback.length >= 6));
ck('dependsOn 指向的 id 存在且 order 更小', items.every((it) => (it.dependsOn || []).every((d) => { const t = items.find((x) => x.id === d); return t && t.order < it.order; })));
ck('Q1 两份契约源 JSON 含 version 与 owner（总装清账裁决）', (() => {
  const q1 = items.find((x) => x.id === 'Q1');
  if (!q1) return false;
  const files = (q1.sources || []).filter((f) => f.endsWith('.json'));
  return files.length >= 2 && files.every((f) => { try { const j = JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); return typeof j.version === 'string' && j.version.length > 0 && typeof j.owner === 'string' && j.owner.length > 0; } catch { return false; } });
})());
ck('done 项证据脚本存在', (q.done || []).every((d) => d.evidence && d.evidence.includes('check-se-declaration.mjs') && exists('学业工作台/应用/scripts/check-se-declaration.mjs')));
ck('风险只取 低/中/高', items.every((it) => ['低', '中', '高'].includes(it.risk)));

const passed = checks.filter((c) => c.startsWith('PASS')).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), queue: q.id, ok, rows: items.map((it) => ({ id: it.id, order: it.order, status: it.status })), passed, total: checks.length, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length, checks }));
process.exit(ok ? 0 : 1);
