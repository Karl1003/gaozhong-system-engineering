// 写窗工单生成器（build-write-order.mjs）——只读两份队列与候选补丁，写本目录 work-order-20261230.json。
// 用法：node build-write-order.mjs ；exit 0/1
// 规则：低风险先；已出补丁的附 patchRef；迁移队列里已由 Q 覆盖的 M6/M7 去重；待受理项入附录不入批次。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const PS = '学业工作台/盘点/项目体系';
const D = `${PS}/回执/P-400/deliverables`;
const rd = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const q = JSON.parse(rd(`${D}/patch队列-20261230/patch-queue-20261230.json`));
const m = JSON.parse(rd(`${D}/P-403/迁移回滚-patch队列-20261230/migration-patch-queue-20261230.json`));
const qi = Object.fromEntries(q.items.map((i) => [i.id, i]));
const mi = Object.fromEntries(m.items.map((i) => [i.id, i]));

const COVER = { M6: 'Q0', M7: 'Q0b+Q1' };
const DEP = { M6: 'Q0', M7: 'Q1' }; // 迁移队列 dependsOn 映射到 Q 编号
const DEDUP = Object.keys(COVER);
const Q_ORDER = ['Q0b', 'Q0', 'Q1', 'Q2', 'Q7'];           // 低风险·契约与校验（Q7＝E04 看板入口）
const M_LOW = ['M9', 'M10', 'M11', 'M13', 'M14', 'M8'];
const M_MID = ['M2', 'M3', 'M0', 'M4', 'M5', 'M12', 'M1']; // M3 依赖 M2（总表口径先裁），排 M2 之后
const Q_MID = ['Q3', 'Q4'];
const Q_WAIT = ['Q5', 'Q6'];

const mk = (src, it, extra = {}) => ({
  source: src,
  sourceTitle: it.title,
  riskLevel: it.riskLevel || it.risk,
  targets: (it.targets || []).map((t) => (typeof t === 'string' ? t : t.file)),
  patchRef: it.patchFile || extra.patchRef || null,
  patchKind: it.patchKind || (it.patchFile || extra.patchRef ? 'candidate-patch' : 'manual'),
  acceptanceCommands: it.acceptanceCommands || (it.acceptance || []).map((a) => (typeof a === 'string' ? a : a.cmd)).concat(it.acceptanceCommand ? [it.acceptanceCommand] : []),
  acceptanceNote: it.acceptance && it.acceptance.length ? it.acceptance.map((a) => (a.expect ? `${a.cmd} → ${a.expect}` : a.cmd)) : null,
  rollback: it.rollback || it.rollbackPoint,
  owner: it.owner || it['受理方'] || 'main线',
  note: it.note || null,
  dependsOn: (it.dependsOn || []).map((d) => (DEP[d] ? DEP[d] : d)),
});

const items = [];
const push = (batch, label, src, it, extra) => items.push({ batch, batchLabel: label, ...mk(src, it, extra), id: null });
Q_ORDER.forEach((id) => push(1, '低风险·契约与校验（纯插入/复制，不动界面行为）', id, qi[id]));
M_LOW.forEach((id) => push(2, '低风险·治理脚本与总表口径', id, mi[id]));
M_MID.forEach((id) => push(3, '中风险·数据/迁移/生成器（需回归）', id, mi[id]));
Q_MID.forEach((id) => push(4, '中风险·界面入口与减键（需浏览器复验）', id, qi[id], { patchRef: id === 'Q3' ? `${D}/人的系统-落位与接入-20261229/candidate-patch-human-entry.json` : id === 'Q4' ? `${D}/治理信息与按键审计-20261229/candidate-patch-build-reduce-keys.json` : null }));
items.forEach((it, i) => { it.order = i + 1; it.id = 'W' + String(i + 1).padStart(2, '0'); });
const waiting = Q_WAIT.map((id) => ({ source: id, ...mk(id, qi[id]), note: '待受理（提案 5）——未入批次，等总装受理' }));

const out = {
  schema: 'shouzhong/write-window-order/v0.1',
  id: 'P-400-WO-20261230',
  from: '法依程式-大项目 第五十七次接力（P-400）',
  date: '2026-12-30',
  basis: '总装验收后调度令（2026-12-30 12:23）第 1 条余项「写窗工单按低风险顺序排」+ 第 5 条「每项附改动文件、diff/patch、验收命令与结果、回滚点」',
  boundary: '只写 回执/P-400/deliverables/写窗工单-20261230/；不改 应用/、content/、项目总表.json（单写者：main 线按本工单合入）',
  sources: [
    `${D}/patch队列-20261230/patch-queue-20261230.json`,
    `${D}/P-403/迁移回滚-patch队列-20261230/migration-patch-queue-20261230.json`,
    `${D}/低冲突队列-20261230/candidate-patch-product-manifest-counts.json`,
    `${D}/低冲突队列-20261230/candidate-patch-contracts-version-owner.json`,
    `${D}/低冲突队列-20261230/candidate-patch-q1-check-connect.json`,
    `${D}/人的系统-落位与接入-20261229/candidate-patch-human-entry.json`,
    `${D}/治理信息与按键审计-20261229/candidate-patch-build-reduce-keys.json`,
  ],
  deduped: DEDUP.map((id) => ({ migration: id, coveredBy: COVER[id] })),
  items,
  waiting,
  unqueued: [
    { title: '内容健康度看板入口（E04 v0.2 HTML）', ref: `${D}/P-400-E04/内容健康度看板-v0.2.html`, note: '未入 patch 队列、未出候选补丁；入口落位待总装受理，本轮只登记不排批次' },
    { title: 'P-406 方法卡 6 张 + 「迷茫时」卡（Q5）与周报信号位（Q6）', ref: `${D}/P-406-迷茫入口-20261230/05-方法卡数据.json`, note: 'Q5/Q6 已列附录待受理' },
  ],
};
fs.writeFileSync(path.join(here, 'work-order-20261230.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, items: items.length, batches: [...new Set(items.map((i) => i.batch))], waiting: waiting.length, deduped: DEDUP }));
