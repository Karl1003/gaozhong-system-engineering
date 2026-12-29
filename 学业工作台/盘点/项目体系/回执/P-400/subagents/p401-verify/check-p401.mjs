#!/usr/bin/env node
// P-401 第二轮独立只读复核脚本（子智能体 p401-verify）
// 只读：不写任何文件、不改 content/产品/法/状态。
// 用法：node check-p401.mjs   （在任意目录运行均可，脚本自行定位 学业工作台/）
// 末行固定输出：`N PASS / M FAIL`；M>0 时退出码 1。

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findBase() {
  let cur = __dirname;
  for (let i = 0; i < 12; i++) {
    const probe = path.join(cur, 'content', 'learning', 'admission-status.json');
    if (fs.existsSync(probe)) return cur;
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  // 兜底：从 cwd 起找
  cur = process.cwd();
  for (let i = 0; i < 12; i++) {
    const probe = path.join(cur, 'content', 'learning', 'admission-status.json');
    if (fs.existsSync(probe)) return cur;
    const probe2 = path.join(cur, '学业工作台', 'content', 'learning', 'admission-status.json');
    if (fs.existsSync(probe2)) return path.join(cur, '学业工作台');
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  throw new Error('找不到 学业工作台/ 根（content/learning/admission-status.json）');
}

const BASE = findBase();
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(BASE, rel), 'utf8'));
const readText = (rel) => fs.readFileSync(path.join(BASE, rel), 'utf8');

let pass = 0;
let fail = 0;
const failures = [];
function ok(cond, label, detail = '') {
  if (cond) { pass++; }
  else { fail++; failures.push(label + (detail ? ` | ${detail}` : '')); }
}
function countBy(arr, fn) {
  const m = {};
  for (const x of arr) { const k = fn(x); m[k] = (m[k] || 0) + 1; }
  return m;
}
function eqObj(a, b) {
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
  if (ka.length !== kb.length) return false;
  return ka.every((k, i) => k === kb[i] && a[k] === b[k]);
}

const adm = readJson('content/learning/admission-status.json');
const qm = readJson('content/learning/question-map.json');
const types = readJson('content/learning/types.json');
const kmap = readJson('content/knowledge/map.json');
const batch = readJson('content/content-factory/batch-20261227-A.json');
const ev = readJson('应用/contracts/learning-evidence.json');
const labs = readJson('content/learning/section-labs.json');
const readme = readText('content/README.md');

// ---------- 索引 ----------
const statuses = adm.statuses;
const statusIds = Object.keys(statuses);
const entries = {};
for (const e of qm.entries) entries[e.id] = e;
const entryIds = Object.keys(entries);
const unmapped = {};
for (const u of qm.unmapped) unmapped[u.id] = u;

const ksecs = new Set();
for (const s of kmap.subjects) for (const ch of (s.chapters || [])) for (const sec of (ch.sections || [])) ksecs.add(sec.id);
const tsecs = types.sections;
const typeIdsBySec = {};
for (const [sid, sec] of Object.entries(tsecs)) typeIdsBySec[sid] = new Set((sec.types || []).map((t) => t.id));

const activeIds = statusIds.filter((id) => statuses[id].status === 'active').sort();
const quarantinedIds = statusIds.filter((id) => statuses[id].status === 'quarantined').sort();

// ---------- 1) 学习准入账 ----------
ok(adm.counts.total === 815, 'adm.counts.total === 815', String(adm.counts.total));
ok(adm.counts.byStatus.active === 32, 'adm.counts.byStatus.active === 32', String(adm.counts.byStatus.active));
ok(adm.counts.byStatus['needs-repair'] === 771, 'adm.counts.byStatus[needs-repair] === 771', String(adm.counts.byStatus['needs-repair']));
ok(adm.counts.byStatus.quarantined === 12, 'adm.counts.byStatus.quarantined === 12', String(adm.counts.byStatus.quarantined));
ok(statusIds.length === 815, 'adm.statuses 条数 === 815', String(statusIds.length));
const stTally = countBy(statusIds.map((i) => statuses[i].status), (x) => x);
ok(stTally.active === 32 && stTally['needs-repair'] === 771 && stTally.quarantined === 12,
  'adm.statuses 逐条计数 32/771/12', JSON.stringify(stTally));
ok(qm.counts.mapped === 815 && qm.entries.length === 815, 'question-map mapped/entries === 815',
  `${qm.counts.mapped}/${qm.entries.length}`);
ok(qm.counts.byStatus.active === 32 && qm.counts.byStatus['needs-repair'] === 771 && qm.counts.byStatus.quarantined === 12,
  'question-map counts.byStatus 32/771/12', JSON.stringify(qm.counts.byStatus));
ok(entryIds.every((id) => statuses[id] && statuses[id].status === entries[id].status) &&
   statusIds.every((id) => entries[id] && entries[id].status === statuses[id].status),
  'admission-status 与 question-map.entries 键集与状态一一对应');
ok(activeIds.length === 32, 'statuses 中 status==active 恰 32 条', String(activeIds.length));

// ---------- 2) active 32 的 secId/typeId ----------
let missSec = 0, badSec = 0, badType = 0;
for (const id of activeIds) {
  const e = entries[id];
  const sid = e && e.secId;
  const tid = e && e.typeId;
  if (!sid) missSec++;
  if (!sid || !ksecs.has(sid) || !tsecs[sid]) badSec++;
  if (!sid || !tsecs[sid] || !typeIdsBySec[sid].has(tid)) badType++;
}
ok(missSec === 0, '学习 active 无 secId === 0', String(missSec));
ok(badSec === 0, '学习 active 坏 secId === 0（∈ map.json 158 节 且 ∈ types.sections 58 节）', String(badSec));
ok(badType === 0, '学习 active 坏 typeId === 0（∈ 该节 types[].id）', String(badType));
ok(ksecs.size === 158 && Object.keys(tsecs).length === 58, 'map.json 节数 158 / types.sections 节数 58',
  `${ksecs.size}/${Object.keys(tsecs).length}`);
const secDist = countBy(activeIds.map((id) => entries[id].secId), (x) => x);
ok(eqObj(secDist, { 'SX-4-4': 29, 'SX-3-2': 1, 'SX-4-2': 1, 'SX-5-4': 1 }), '学习 active 分节 SX-4-4=29 / 其余 3 节各 1',
  JSON.stringify(secDist));
const srcDist = countBy(activeIds.map((id) => entries[id].source), (x) => x);
ok(eqObj(srcDist, { 'textbook-b': 24, textbook: 5, 'gk2026-hb': 3 }), '学习 active 来源 textbook-b 24 / textbook 5 / gk2026-hb 3',
  JSON.stringify(srcDist));

// ---------- 3) active 32 的字段完整性与缺口 ----------
const dateRe = /^\d{4}-\d{2}-\d{2}$/;
const evKeys = ['readable', 'hasAnswer', 'hasSolution', 'attached'];
let reasonEmpty = 0, dateBad = 0, evBad = 0, defectOnActive = 0, h1Text = 0;
let admSourceRef = 0, admSha = 0, admIndep = 0, admEvMode = 0;
let qmSourceRef = 0, qmSha = 0, qmIndep = 0, qmEvMode = 0;
for (const id of activeIds) {
  const a = statuses[id], e = entries[id];
  if (!String(a.statusReason || '').trim()) reasonEmpty++;
  if (!dateRe.test(String(a.statusUpdatedAt || ''))) dateBad++;
  const se = a.statusEvidence || {};
  if (!evKeys.every((k) => se[k] === true)) evBad++;
  if ((Array.isArray(a.statusDefects) && a.statusDefects.length) || a.statusQuarantineRef) defectOnActive++;
  if (String(a.statusReason || '').includes('异源复核')) h1Text++;
  if ('sourceRef' in a) admSourceRef++;
  if ('sourceSha256' in a) admSha++;
  if ('independentCheck' in a) admIndep++;
  if ('evidenceMode' in a) admEvMode++;
  if ('sourceRef' in e) qmSourceRef++;
  if ('sourceSha256' in e) qmSha++;
  if ('independentCheck' in e) qmIndep++;
  if ('evidenceMode' in e) qmEvMode++;
}
ok(reasonEmpty === 0, '学习 active statusReason 非空 32/32', String(reasonEmpty));
ok(dateBad === 0, '学习 active statusUpdatedAt 全为 YYYY-MM-DD 32/32', String(dateBad));
ok(evBad === 0, '学习 active statusEvidence 四键全 true 32/32', String(evBad));
ok(defectOnActive === 0, '学习 active 无 statusDefects/statusQuarantineRef', String(defectOnActive));
const dateDist = countBy(activeIds.map((id) => statuses[id].statusUpdatedAt), (x) => x);
ok(eqObj(dateDist, { '2026-12-25': 3, '2026-12-27': 29 }), '学习 active 日期分布 3×2026-12-25 + 29×2026-12-27',
  JSON.stringify(dateDist));
ok(h1Text === 29, '学习 active statusReason 含「异源复核」文字恰 29 条', String(h1Text));
ok(admSourceRef === 0 && qmSourceRef === 0, '学习 active sourceRef 覆盖 0/32（两账均无字段）', `${admSourceRef}/${qmSourceRef}`);
ok(admSha === 0 && qmSha === 0, '学习 active sourceSha256 覆盖 0/32', `${admSha}/${qmSha}`);
ok(admIndep === 0 && qmIndep === 0, '学习 active 结构化 independentCheck 覆盖 0/32', `${admIndep}/${qmIndep}`);
ok(admEvMode === 0 && qmEvMode === 0, '学习 active evidenceMode 覆盖 0/32', `${admEvMode}/${qmEvMode}`);

// ---------- 4) quarantined 12 ----------
ok(quarantinedIds.length === 12, 'statuses 中 quarantined 恰 12 条', String(quarantinedIds.length));
ok(quarantinedIds.every((id) => statuses[id].statusQuarantineRef === 'content/README.md'),
  'quarantined 12/12 statusQuarantineRef === content/README.md');
ok(quarantinedIds.every((id) => statuses[id].statusUpdatedAt === '2026-12-25'),
  'quarantined 12/12 statusUpdatedAt === 2026-12-25');
ok(quarantinedIds.every((id) => String(statuses[id].statusReason || '').trim().length > 0),
  'quarantined 12/12 statusReason 非空');
ok(quarantinedIds.every((id) => /^GUIDE-SX-M(01|05|09)-E0[1-5]$/.test(id)),
  'quarantined 12 全为 GUIDE-SX-M01/M05/M09 系列', quarantinedIds.join(','));
ok(quarantinedIds.every((id) => entries[id]), 'quarantined 12 仍保留在 question-map.entries（仅溯源挂载）');

// ---------- 2) 内容工厂账 ----------
const items = batch.items;
const itemIds = items.map((i) => i.id);
ok(batch.counts.batch === 50 && batch.counts.active === 50, 'batch counts.batch=50 / counts.active=50',
  JSON.stringify(batch.counts));
ok(items.length === 50 && new Set(itemIds).size === 50, 'batch items 50 条且 id 互不重复',
  `${items.length}/${new Set(itemIds).size}`);
ok(items.every((i) => i.state === 'active'), 'batch items state==active 50/50');
const subjDist = countBy(items.map((i) => i.subject), (x) => x);
ok(eqObj(subjDist, { SX: 16, HX: 19, WL: 14, SW: 1 }), 'batch 科目分布 SX16/HX19/WL14/SW1', JSON.stringify(subjDist));
const bsrc = countBy(items.map((i) => i.source), (x) => x);
ok(eqObj(bsrc, { 'gk2026-hb': 50 }), 'batch 来源全为 gk2026-hb 50/50', JSON.stringify(bsrc));
const hasSecField = items.filter((i) => 'secId' in i || 'sectionId' in i || 'typeId' in i).length;
ok(hasSecField === 0, 'batch items 无 secId/sectionId/typeId 字段（无 secId = 50/50）', String(hasSecField));
const inStatuses = itemIds.filter((id) => statuses[id]).length;
const inEntries = itemIds.filter((id) => entries[id]).length;
const inUnmapped = itemIds.filter((id) => unmapped[id]).length;
ok(inStatuses === 0, 'batch 50 在 admission-status 中 0 条', String(inStatuses));
ok(inEntries === 0, 'batch 50 在 question-map.entries 中 0 条', String(inEntries));
ok(inUnmapped === 50, 'batch 50 在 question-map.unmapped 中 50/50', String(inUnmapped));
ok(qm.unmapped.length === 75 && qm.counts.unmapped === 75, 'question-map.unmapped 总数 75',
  `${qm.unmapped.length}/${qm.counts.unmapped}`);
ok(qm.unmapped.every((u) => u.reason === 'knowledge 未命中别名表'), 'unmapped 75/75 reason === knowledge 未命中别名表');
ok(batch.skippedExistingActive.length === 3 &&
   batch.skippedExistingActive.every((id) => statuses[id] && statuses[id].status === 'active') &&
   batch.skippedExistingActive.every((id) => !itemIds.includes(id)),
   'skippedExistingActive 3 条均为存量学习 active 且不在 batch 50 内', batch.skippedExistingActive.join(','));

// batch admissionCard 字段
const card = (i) => i.admissionCard || {};
ok(items.every((i) => card(i).sourceRef && /^content\/quiz\/banks\/.+\.json#/.test(card(i).sourceRef) && card(i).sourceRef.endsWith('#' + i.id)),
  'batch admissionCard.sourceRef 50/50 非空且形如 content/quiz/banks/*.json#<id>');
ok(items.every((i) => card(i).sourceSha256 && card(i).sourceSha256.length === 64), 'batch sourceSha256 50/50 非空');
ok(items.every((i) => card(i).itemSha256 && card(i).itemSha256.length === 64), 'batch itemSha256 50/50 非空');
ok(items.every((i) => card(i).attached === true), 'batch attached 50/50 === true');
ok(items.every((i) => card(i).attachedNote === '题源、原卷题号与知识点归属可溯（未挂学习节索引）'),
  'batch attachedNote 50/50 === 未挂学习节索引');
ok(items.every((i) => !('statusEvidence' in card(i))), 'batch admissionCard 无 statusEvidence 0/50');
ok(items.every((i) => !('evidenceMode' in card(i))), 'batch admissionCard 无 evidenceMode 0/50');
ok(items.every((i) => card(i).verifiedBy === 'check-content-factory.mjs' &&
   card(i).independentCheck && card(i).independentCheck.by === 'check-content-factory.mjs' &&
   card(i).independentCheck.result === 'pass'),
   'batch verifiedBy 与 independentCheck.by 同为 check-content-factory.mjs 50/50（脚本分离，非独立人）');
ok(items.every((i) => card(i).answerCheck && card(i).answerCheck.result === 'pass' &&
   card(i).solutionCheck && card(i).solutionCheck.result === 'pass'),
   'batch answerCheck/solutionCheck result=pass 50/50');
ok(items.every((i) => card(i).reviewedAt === '2026-12-27' && card(i).ruleId === 'CF-ADMIT-01' && card(i).version === '1.0.0'),
   'batch reviewedAt/ruleId/version 50/50 === 2026-12-27/CF-ADMIT-01/1.0.0');
ok(batch.audit && batch.audit.sampleSize === 10 && batch.audit.sampleIds.length === 10 &&
   batch.audit.passed === 10 && batch.audit.failed === 0 && batch.audit.by === 'check-content-factory.mjs',
   'batch audit 抽检 10/10 PASS、failed=0、by=check-content-factory.mjs');
ok(batch.audit.sampleIds.every((id, i) => items[i * 5] && items[i * 5].id === id),
   'batch audit sampleIds 按每 5 题抽 1 与 items 顺序一致');

// batch 来源哈希复算（只读）
let shaOk = 0;
const shaCache = {};
for (const i of items) {
  const rel = String(card(i).sourceRef || '').split('#')[0];
  const fp = path.join(BASE, rel);
  if (!fs.existsSync(fp)) continue;
  if (!shaCache[rel]) shaCache[rel] = crypto.createHash('sha256').update(fs.readFileSync(fp)).digest('hex');
  if (shaCache[rel] === card(i).sourceSha256) shaOk++;
}
ok(shaOk === 50, 'batch sourceSha256 与题库源文件哈希复算一致 50/50', String(shaOk));

// ---------- 3) unmapped 75 与坏题 2 ----------
ok(unmapped['GK2026-SX-03'] && unmapped['GK2026-SX-15'], 'unmapped 含 GK2026-SX-03 与 GK2026-SX-15');
ok(!entries['GK2026-SX-03'] && !entries['GK2026-SX-15'] && !statuses['GK2026-SX-03'] && !statuses['GK2026-SX-15'],
   'GK2026-SX-03/15 不在 entries、不在 admission-status');
ok(unmapped['GK2026-SX-03'].knowledge === '集合运算与三角函数求值' &&
   unmapped['GK2026-SX-15'].knowledge === '立体几何（线面平行证明与点到平面距离）',
   'GK2026-SX-03/15 knowledge 原文与清单一致');
ok(readme.includes('GK2026-SX-03') && readme.includes('GK2026-SX-15') && readme.includes('A-05'),
   'content/README.md A-05 登记坏题 2');

// ---------- 4) 50 题分类 3/3/42/2 与来源/学科分布 ----------
const planMd = readText('盘点/项目体系/回执/P-400/deliverables/P-401/50题准入方案.md');
const planRows = [];
for (const ln of planMd.split(/\r?\n/)) {
  const m = ln.match(/^\|\s*(\d+)\s*\|\s*(GK2026-[A-Z]{2}-\d+)\s*\|\s*([A-Z]{2})\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|/);
  if (m) planRows.push({ n: +m[1], id: m[2], subject: m[3].trim(), kind: m[4].trim(), knowledge: m[5].trim(), cls: m[6].trim() });
}
ok(planRows.length === 50 && new Set(planRows.map((r) => r.id)).size === 50, '50题准入方案逐题表 50 行且 id 唯一',
  String(planRows.length));
ok(planRows.every((r, i) => r.n === i + 1), '50题准入方案逐题表编号 1..50 连续');
ok(new Set(planRows.map((r) => r.id)).size === new Set(itemIds).size &&
   planRows.every((r) => itemIds.includes(r.id)), '50题准入方案覆盖 batch 全部 50 题（无缺无多）');
const clsDist = countBy(planRows.map((r) => r.cls), (x) => x);
ok(clsDist['可挂节候选'] === 3 && clsDist['需异源校验'] === 3 &&
   clsDist['待补 sectionId'] === 42 && clsDist['暂不转学习 active'] === 2,
   '50 题分类 3/3/42/2', JSON.stringify(clsDist));
ok(planRows.filter((r) => r.cls === '可挂节候选').map((r) => r.id).sort().join(',') ===
   ['GK2026-HX-02', 'GK2026-HX-05', 'GK2026-WL-05'].sort().join(','),
   '可挂节候选 3 = GK2026-HX-02/HX-05/WL-05');
ok(planRows.filter((r) => r.cls === '需异源校验').map((r) => r.id).sort().join(',') ===
   ['GK2026-HX-03', 'GK2026-HX-16', 'GK2026-WL-12'].sort().join(','),
   '需异源校验 3 = GK2026-HX-03/HX-16/WL-12');
ok(planRows.filter((r) => r.cls === '暂不转学习 active').map((r) => r.id).sort().join(',') ===
   ['GK2026-SX-03', 'GK2026-SX-15'].sort().join(','),
   '暂不转学习 active 2 = GK2026-SX-03/SX-15');
ok(planRows.every((r) => entries[r.id] === undefined && statuses[r.id] === undefined),
   '50 题均不在学习准入账/entries');
ok(planRows.every((r) => { const it = items.find((x) => x.id === r.id); return it && it.subject === r.subject; }),
   '50题准入方案 subject 列与 batch 50/50 一致');
ok(planRows.every((r) => { const it = items.find((x) => x.id === r.id); return it && it.knowledge === r.knowledge; }),
   '50题准入方案 knowledge 列与 batch 50/50 一致');
ok(planRows.every((r) => { const it = items.find((x) => x.id === r.id); return it && r.kind.startsWith(it.kind + '/'); }),
   '50题准入方案 题型列 kind/type 与 batch 50/50 一致');
const candSecs = ['HX-1-1', 'HX-4-2', 'WL-3-5', 'HX-3-1', 'HX-1-2', 'HX-4-1', 'HX-4-3', 'WL-4-2'];
ok(candSecs.every((s) => ksecs.has(s) && tsecs[s]), '候选节 id 全部存在于 map.json 与 types.json（未编造）', candSecs.join(','));
ok(candSecs.every((s) => planMd.includes(s)), '候选节 id 全部在 50题准入方案正文中出现');

// ---------- 5) 32 条学习 active 逐条缺口（核对清单与数据一致） ----------
const ledgerMd = readText('盘点/项目体系/回执/P-400/deliverables/P-401/一本账清单.md');
const ledgerRows = [];
for (const ln of ledgerMd.split(/\r?\n/)) {
  const m = ln.match(/^\|\s*(\d+)\s*\|\s*([A-Z0-9][A-Z0-9-]+)\s*\|\s*([a-z0-9-]+)\s*\|\s*([A-Z]{2}-[0-9]+-[0-9]+)\s*\|\s*([A-Z]{2}-[0-9]+-[0-9]+-T[0-9]+)\s*\|/);
  if (m) ledgerRows.push({ id: m[2], source: m[3], secId: m[4], typeId: m[5] });
}
ok(ledgerRows.length === 32 && new Set(ledgerRows.map((r) => r.id)).size === 32, '一本账表①-A 32 行且 id 唯一', String(ledgerRows.length));
ok(ledgerRows.every((r) => entries[r.id] && entries[r.id].secId === r.secId && entries[r.id].typeId === r.typeId && entries[r.id].source === r.source),
   '一本账表①-A 32 行 source/secId/typeId 与 question-map 逐条一致');
ok(new Set(ledgerRows.map((r) => r.id)).size === new Set(activeIds).size && ledgerRows.every((r) => activeIds.includes(r.id)),
   '一本账表①-A 32 行 id 集合 === 学习 active 32');

// ---------- 6) 契约 questionAdmission 是否有 evidenceMode ----------
const qa = ev.questionAdmission || {};
const contractText = JSON.stringify(ev);
ok(!('evidenceMode' in qa) && !contractText.includes('evidenceMode'),
   'learning-evidence.json#questionAdmission 及全契约无 evidenceMode 字段');
ok(!contractText.includes('sourceRef') && !contractText.includes('sourceSha256'),
   'learning-evidence.json 全契约无 sourceRef/sourceSha256 字段');
const activeReq = (qa.requiredFieldTable || []).find((r) => r.status === 'active');
const reqKeys = activeReq ? Object.keys(activeReq.required || {}).sort().join(',') : '';
ok(reqKeys === 'status,statusEvidence,statusReason,statusUpdatedAt',
   '契约 active 必填字段 = status/statusReason/statusUpdatedAt/statusEvidence',
   reqKeys);
ok(Array.isArray(qa.gateConsumption) === false && typeof qa.gateConsumption === 'string' &&
   qa.gateConsumption.includes('D-03') && qa.gateConsumption.includes('D-04'),
   '契约 gateConsumption 指向 D-03 check-relations / D-04 validate-content');

// ---------- 7) 门槛与回滚自洽（只读可机检部分） ----------
const gateMd = readText('盘点/项目体系/回执/P-400/deliverables/P-401/准入门槛与回滚.md');
ok(['G1', 'G2', 'G3', 'G4', 'G5', 'G6'].every((g) => new RegExp('\\|\\s*' + g + '\\s*\\|').test(gateMd)),
   '准入门槛与回滚含 G1—G6 六条门槛');
ok(gateMd.includes('可挂节候选 3 / 需异源校验 3 / 待补 sectionId 42 / 暂不转 2'),
   '准入门槛与回滚 的 50 题分类与 50题准入方案 一致（3/3/42/2）');
ok(gateMd.includes('evidenceMode') && gateMd.includes('未合入') && gateMd.includes('建议'),
   'evidenceMode 在门槛文件标注为建议、未入契约');
ok(gateMd.includes('只降级、不删除') && gateMd.includes('needs-repair') && gateMd.includes('quarantined'),
   '回滚口径含「只降级不删除」与 needs-repair/quarantined 判据');
const ps1 = readText('应用/scripts/check-all.ps1');
const stepLines = (ps1.match(/@\{\s*name\s*=/g) || []).length;
ok(stepLines === 28, 'check-all.ps1 $steps 共 28 项', String(stepLines));
ok(!ps1.includes('check-content-factory'), 'check-all.ps1 不含 check-content-factory');
ok(ps1.includes('check-relations.mjs') && ps1.includes('validate-content.mjs'),
   'check-all.ps1 含 check-relations 与 validate-content（契约 gateConsumption 所指）');
const ccf = readText('应用/scripts/check-content-factory.mjs');
const ccfLine77 = ccf.split(/\r?\n/)[76] || '';
ok(ccfLine77.includes('verifiedBy') && ccfLine77.includes('check-content-factory.mjs'),
   'check-content-factory.mjs 第 77 行只断言 verifiedBy（不校验独立人/statusEvidence）');
const cfJs = readText('应用/src/content-factory.js');
ok(cfJs.includes('canTransition') && cfJs.includes("quarantined") && cfJs.includes("isRealSource"),
   'content-factory.js 含 canTransition 与 quarantined→drafted 仅真实来源题');
const selJs = readText('应用/src/learning-selectors.js');
ok(selJs.includes('function questionActive') && selJs.includes("q.status !== 'active'") &&
   selJs.includes('statusDefects') && selJs.includes('statusQuarantineRef'),
   'learning-selectors.js questionActive 要求 status===active 且无 defects/quarantineRef');
for (const s of ['应用/scripts/build-relations.mjs', '应用/scripts/check-relations.mjs', 'content/scripts/validate-content.mjs']) {
  ok(fs.existsSync(path.join(BASE, s)), '回滚命令引用的脚本存在：' + s);
}
const br = readText('应用/scripts/build-relations.mjs');
ok(br.includes('learning-index') && br.includes('question-map') && br.includes('admission-status'),
   'build-relations.mjs 读 admission-status 并生成 question-map / learning-index');

// ---------- SW-4-1 节级缺口 ----------
const swKmap = [];
for (const s of kmap.subjects) if (s.code === 'SW') for (const ch of s.chapters) for (const sec of ch.sections) swKmap.push(sec);
const sw41 = swKmap.find((x) => x.id === 'SW-4-1');
ok(!!sw41 && sw41.nodes.length === 2 && sw41.title.includes('被动运输'),
   'SW-4-1 存在于 map.json（第4章 第1节 被动运输，2 节点）');
ok(!tsecs['SW-4-1'], 'SW-4-1 不在 types.json.sections（节未接入学习题型索引）');
ok(!('SW-4-1' in (qm.counts.bySection || {})), 'question-map counts.bySection 无 SW-4-1（挂题 0）');
const swTypes = Object.keys(tsecs).filter((k) => k.startsWith('SW-')).sort();
ok(swTypes.join(',') === 'SW-1-2,SW-5-1,SW-5-4', 'types.json 生物节仅 SW-1-2/SW-5-1/SW-5-4', swTypes.join(','));
const labText = JSON.stringify(labs);
ok(labText.includes('SW-4-1') && labText.includes('SW-08'), 'section-labs.json 含 SW-4-1 与实验 SW-08');

// ---------- 附带观察（不计入 PASS/FAIL）：README 第 88 行与 practice-bank 过期说法 ----------
const notes = [];
const readmeLine88 = readme.split(/\r?\n/)[87] || '';
if (readmeLine88.includes('当前 `active` 仅 `GK2026-SX-06/13/19`')) {
  notes.push('WARN: content/README.md 第 88 行仍写「active 仅 GK2026-SX-06/13/19」，与事实 active 32 不一致（P-401 已自行登记，属事实）。');
}
const pb = readText('应用/src/practice-bank.js').split(/\r?\n/);
const pb309 = pb[308] || '';
const pbHasFallback = pb.some((l) => l.includes("shard.sections[secId] ? secId : (ids[0]"));
if (!pbHasFallback) {
  notes.push('WARN: 一本账②-C/准入门槛§3.4 称 practice-bank.js 第 309 行静默回退 ids[0]；当前工作树第 309 行为「' + pb309.trim().slice(0, 60) + '」，已含 secId 不在 shard.sections 时显式缺节分支（该说法相对当前工作树已过期；改动未提交）。');
} else {
  notes.push('INFO: practice-bank.js 仍含静默回退 ids[0] 写法（第 309 行附近），与 P-401 说法一致。');
}

// ---------- 输出 ----------
for (const n of notes) console.log(n);
if (fail) {
  console.log('--- FAIL 明细 ---');
  for (const f of failures) console.log('FAIL: ' + f);
}
console.log(`${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
