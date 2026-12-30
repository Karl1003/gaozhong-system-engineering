// P-403 迁移回滚 patch 队列校验（check-migration-queue.mjs）——只读：读队列 JSON + 实时复测 应用/项目总表/状态 事实。
// 用法：node check-migration-queue.mjs ；写 result.json；末行 JSON {ok,passed,total}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const PS = path.join(root, '学业工作台/盘点/项目体系');
const APP = path.join(root, '学业工作台/应用');
const checks = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const rd = (p) => fs.readFileSync(p, 'utf8');

const q = JSON.parse(rd(path.join(here, 'migration-patch-queue-20261230.json')));
const items = q.items || [];
const byId = Object.fromEntries(items.map((i) => [i.id, i]));

// —— 结构 ——
ck('schema/id/from/date/basis 齐', q.schema === 'shouzhong/migration-patch-queue/v0.1' && q.id && q.from && q.date && q.basis);
ck('items 15 项、order 1..15 严格递增', items.length === 15 && items.every((it, i) => it.order === i + 1));
ck('id 唯一且为 M0—M14', new Set(items.map((i) => i.id)).size === 15 && items.every((it, i) => it.id === 'M' + i));
ck('每项都有 risk/rollbackPoint/action/acceptanceCommand/owner/targets', items.every((it) => [it.risk, it.rollbackPoint, it.action, it.acceptanceCommand, it.owner].every((s) => typeof s === 'string' && s.trim().length > 0) && Array.isArray(it.targets) && it.targets.length > 0));
const pr = { P0: items.filter((i) => i.priority === 'P0').length, P1: items.filter((i) => i.priority === 'P1').length, P2: items.filter((i) => i.priority === 'P2').length };
ck('优先级取值合法且分布 P0=5 / P1=9 / P2=1 与 summary 一致', items.every((i) => ['P0', 'P1', 'P2'].includes(i.priority)) && pr.P0 === 5 && pr.P1 === 9 && pr.P2 === 1 && q.summary.P0 === pr.P0 && q.summary.P1 === pr.P1 && q.summary.P2 === pr.P2);
ck('每项都写了回滚点（含 revert / 临时目录 / 删除 之一）', items.every((it) => /revert|临时目录|删除|还原/.test(it.rollbackPoint)));
ck('机检缺口 #0—#11 全部被覆盖', Array.from({ length: 12 }, (_, i) => '#' + i).every((g) => items.some((it) => it.gap === g || it.gap.startsWith(g + '（'))));
ck('dependsOn 只引用本队列 id 且不自环', items.every((it) => (it.dependsOn || []).every((d) => d !== it.id && byId[d])));
const st = new Set(['待办', '已出补丁-待合入', '口径已定-断言待写', '已完成', '口径提案已出', '调查与分批已出']);
ck('status 取值合法；已出补丁 14 项（M0/M1/M2/M4/M5/M6/M7/M8/M9/M10/M11/M12/M13/M14）', items.every((i) => st.has(i.status)) && ['M0','M1','M2','M4','M5','M6','M7','M8','M9','M10','M11','M12','M13','M14'].every((id) => byId[id].status === '已出补丁-待合入') && items.filter((i) => i.status === '已出补丁-待合入').length === 14, items.filter((i) => i.status === '已出补丁-待合入').map((i) => i.id).join(','));

// —— 实时事实复测 ——
const table = JSON.parse(rd(path.join(PS, '项目总表.json')));
const projects = table.projects;
const elements = projects.reduce((n, p) => n + (p.elements || []).length, 0);
const stateOf = {};
for (const f of fs.readdirSync(path.join(PS, '状态')).filter((f) => f.endsWith('.json'))) {
  try { const s = JSON.parse(rd(path.join(PS, '状态', f))); if (s.projectId) stateOf[s.projectId] = s; } catch (e) { /* 非状态文件 */ }
}
const mismatch = projects.filter((p) => stateOf[p.id] && stateOf[p.id].status !== p.status).length;
const depEmpty = projects.filter((p) => !Array.isArray(p.dependsOn) || p.dependsOn.length === 0).length;
const ifEmpty = projects.filter((p) => !Array.isArray(p.interfaces) || p.interfaces.length === 0).length;
ck('F1 项目总表 50 项目 / 249 元素', projects.length === 50 && elements === 249, `${projects.length}/${elements}`);
ck('F2 总表 status 与状态文件不一致数 = 39（实时）', mismatch === q.summary.measuredFacts.statusMismatch, String(mismatch));
ck('F3 dependsOn 空 = 50、interfaces 空 = 4（实时）', depEmpty === 50 && ifEmpty === 4, `${depEmpty}/${ifEmpty}`);

const ledger = JSON.parse(rd(path.join(APP, 'contracts/engineering-ledger.json')));
const ver = rd(path.join(APP, 'VERSION')).trim();
ck('F4 ledger 版本 ≠ VERSION（实时）', ledger.version !== ver && ledger.version === q.summary.measuredFacts.ledgerVersion && ver === q.summary.measuredFacts.appVersion, `${ledger.version} vs ${ver}`);

const pm = JSON.parse(rd(path.join(APP, 'contracts/product-manifest.json')));
const kn = (pm.products || []).find((p) => p.id === 'knowledge').counts;
const pmPending = kn.cards === 1881 && kn.questions === 1327;
const pmApplied = kn.cardsInBoards === 1670 && kn.cardsTotal === 1947 && kn.questions === 2072;
ck('F5 product-manifest 计数：Q0 未合入（1881/1327）或已合入（1670/1947/2072）', pmPending || pmApplied, JSON.stringify(kn));
ck('F5b 若 Q0 已合入则 M6 不应仍为「待合入」', !(pmApplied && byId.M6.status === '已出补丁-待合入'));

const cdir = path.join(APP, 'contracts');
const cfs = fs.readdirSync(cdir).filter((f) => f.endsWith('.json'));
let noV = 0, noO = 0;
for (const f of cfs) { const o = JSON.parse(rd(path.join(cdir, f))); if (!o.version) noV++; if (!o.owner) noO++; }
const cPending = noV === 11 && noO === 14;
const cApplied = noV === 0 && noO === 0;
ck('F6 契约 14 份：Q0b 未合入（缺 version 11 / 缺 owner 14）或已合入（0/0）', cfs.length === 14 && (cPending || cApplied), `${cfs.length}: noV=${noV} noO=${noO}`);
ck('F6b 若 Q0b 已合入则 M7 不应仍为「待合入」', !(cApplied && byId.M7.status === '已出补丁-待合入'));

const cat = JSON.parse(rd(path.join(APP, 'contracts/gate-catalog.json')));
const gates = cat.gates || [];
const ph = gates.filter((g) => JSON.stringify(g).includes('临时目录')).length;
const noCwd = gates.filter((g) => !('cwd' in g)).length;
ck('F7 gate-catalog 28 门、占位 1、无 cwd 28（实时）', gates.length === 28 && ph === 1 && noCwd === 28, `${gates.length}/${ph}/${noCwd}`);

const mc = JSON.parse(rd(path.join(APP, 'contracts/module-contract.json')));
const toolMods = (mc.modules || []).filter((m) => String(m.id || m.module || '').startsWith('tool.')).length;
ck('F8 module-contract tool.* 模块 22 个（实时）', toolMods === 22, String(toolMods));

ck('F9 scripts/check-bridges.mjs 不存在（实时）', !fs.existsSync(path.join(APP, 'scripts/check-bridges.mjs')));
const mig = rd(path.join(APP, 'scripts/migrate-state.mjs'));
ck('F10 migrate-state.mjs 无 backup/rollback（实时）', !/rollback|backup/i.test(mig));
ck('F11 应用/docs/迁移台账.md 尚不存在（M0 待办）', !fs.existsSync(path.join(APP, 'docs/迁移台账.md')));
const cc = rd(path.join(APP, 'scripts/check-connect.mjs'));
ck('F12 check-connect 两处锚点各唯一 1 次（M7/M14 前提）', cc.split("import { fileURLToPath } from 'node:url';\n").length - 1 === 1 && cc.split('if (fail.length) {\n').length - 1 === 1);

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, passed, total: checks.length, facts: { projects: projects.length, elements, mismatch, depEmpty, ifEmpty, ledger: ledger.version, appVersion: ver, contracts: cfs.length, noV, noO, gates: gates.length, ph, noCwd, toolMods }, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length }));
if (!ok) for (const c of checks) if (!c.ok) console.error('FAIL ' + c.name + ' ' + (c.detail || ''));
process.exit(ok ? 0 : 1);
