#!/usr/bin/env node
/* check-content-factory.mjs — T-071 WP-4 内容工厂首单验收（独立于生成器） */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.resolve(APP, '..');
const BATCH = path.join(WORK, 'content', 'content-factory', 'batch-20261227-A.json');
const DATA = path.join(APP, 'data', 'content-factory.js');
const ENGINE = path.join(APP, 'src', 'content-factory.js');
const BUILD = path.join(APP, 'src', 'modules', 'build.js');
const INDEX = path.join(APP, 'index.html');
const CSS = path.join(APP, 'styles', 'module-build.css');
const BANKS = path.join(WORK, 'content', 'quiz', 'banks');
const ADMISSION = path.join(WORK, 'content', 'learning', 'admission-status.json');

let pass = 0;
const fails = [];
function ok(cond, label) {
  if (cond) { pass += 1; console.log('  ✓ ' + label); }
  else { fails.push(label); console.log('  ✗ ' + label); }
}
function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function stable(value) {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function loadEngine() {
  const ctx = { window: {}, WB_CONTENT_FACTORY: loadData() };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(ENGINE, 'utf8'), ctx, { filename: ENGINE });
  return ctx.window.WB.ContentFactory;
}
function loadData() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(DATA, 'utf8'), ctx, { filename: DATA });
  return ctx.window.WB_CONTENT_FACTORY;
}

console.log('内容工厂首单检查（T-071 / WP-4）');
const files = [BATCH, DATA, ENGINE, BUILD, INDEX, CSS];
ok(files.every((p) => fs.existsSync(p)), '文件齐全（批次源/数据/引擎/build/index/css）');
const batch = readJson(BATCH);
const admission = readJson(ADMISSION);
const legacy = admission.counts.byStatus;

ok(batch.schema === 'content-factory/batch/v1', '批次 schema = content-factory/batch/v1');
ok(batch.batchId === '2026-12-27-A' && batch.ruleId === 'CF-ADMIT-01', '批次编号与准入规则 CF-ADMIT-01');
ok(batch.states.join(',') === 'raw,drafted,needs-repair,active,quarantined,retired', '六态状态机顺序正确');
ok(Array.isArray(batch.items) && batch.items.length === 50, '批次恰好 50 题');
ok(new Set(batch.items.map((x) => x.id)).size === 50, '50 题 id 无重复');
ok(batch.items.every((x) => x.state === 'active'), '50 题全部 active');
ok(batch.items.every((x) => !['GK2026-SX-06', 'GK2026-SX-13', 'GK2026-SX-19'].includes(x.id)), '不与存量 3 道 active 重复占位');
const subjectCounts = {};
for (const x of batch.items) subjectCounts[x.subject] = (subjectCounts[x.subject] || 0) + 1;
ok(subjectCounts.SX === 16 && subjectCounts.HX === 19 && subjectCounts.WL === 14 && subjectCounts.SW === 1, '科目分布 SX 16 / HX 19 / WL 14 / SW 1');

let sourceOk = true;
let hashOk = true;
for (const x of batch.items) {
  const c = x.admissionCard || {};
  const fn = String(c.sourceRef || '').split('#')[0].split('/').pop();
  const bank = readJson(path.join(BANKS, fn));
  const raw = fs.readFileSync(path.join(BANKS, fn));
  const it = (bank.items || []).find((q) => q.id === x.id);
  if (!it) { hashOk = false; sourceOk = false; continue; }
  if (!(c.sourceRef && c.sourceRef.startsWith('content/quiz/banks/') && c.sourceRef.endsWith('#' + x.id))) sourceOk = false;
  if (!(c.ruleId === 'CF-ADMIT-01' && c.version === '1.0.0' && c.verifiedBy === 'check-content-factory.mjs')) sourceOk = false;
  if (!(c.readable === true && c.hasAnswer === true && c.hasSolution === true && c.attached === true)) sourceOk = false;
  if (!(it.stem && it.answer && it.solution && it.hasAnswer && it.hasSolution && String(it.answer).length > 0 && String(it.solution).length >= 20)) sourceOk = false;
  if (sha256(raw) !== c.sourceSha256) hashOk = false;
  if (sha256(Buffer.from(stable(it), 'utf8')) !== c.itemSha256) hashOk = false;
  if (sha256(Buffer.from(String(it.answer), 'utf8')) !== c.answerCheck.answerSha256) hashOk = false;
  if (sha256(Buffer.from(String(it.solution), 'utf8')) !== c.solutionCheck.solutionSha256) hashOk = false;
}
ok(sourceOk, '每題准入卡四要素（可读/有答案/有解析/归属）+ 规则版本 + 写验分离');
ok(hashOk, '50 题 sourceSha256 / itemSha256 / 答案哈希 / 解析哈希与题库一致');
ok(batch.audit && batch.audit.sampleSize === 10 && batch.audit.sampleIds.length === 10 && batch.audit.passed === 10 && batch.audit.failed === 0, '抽检 10 题全部 PASS（failed 0）');
ok(batch.audit.sampleIds.every((id, i) => batch.items[i * 5] && batch.items[i * 5].id === id), '抽检按每 5 题抽 1 题可复核');
ok(Array.isArray(batch.skippedExistingActive) && batch.skippedExistingActive.length === 3, '记录跳过存量 active 3 题');
ok(legacy.active === admission.counts.byStatus.active && legacy['needs-repair'] === admission.counts.byStatus['needs-repair'] && legacy.quarantined === 12 && legacy.active + legacy['needs-repair'] + legacy.quarantined === 815 && legacy.active >= 3, '存量挂节题分布与 admission-status 同源一致（active ' + legacy.active + ' / needs-repair ' + legacy['needs-repair'] + ' / quarantined ' + legacy.quarantined + '，未批量造假激活）');
ok(batch.legacy.needsRepair === legacy['needs-repair'] && batch.legacy.active === legacy.active && batch.legacy.total === 815 && batch.legacy.quarantined === legacy.quarantined, '批次 legacy 字段与 admission-status 同源一致');

const cf = loadEngine();
ok(!!cf && cf.SCHEMA === 'workbench/content-factory/v1' && cf.VERSION === '1.0.0', '引擎 WB.ContentFactory schema/version');
ok(cf.states === undefined && cf.STATES.length === 6, '引擎暴露六态');
ok(cf.canTransition('raw', 'drafted') === true && cf.canTransition('drafted', 'active') === true, '合法流转 raw→drafted→active');
ok(cf.canTransition('active', 'raw') === false && cf.canTransition('retired', 'active') === false, '非法流转 active→raw / retired→active 被拒');
ok(cf.canTransition('quarantined', 'drafted', { card: { sourceRef: 'content/quiz/banks/x.json#Q1' } }) === true && cf.canTransition('quarantined', 'drafted', { sourceKind: 'self', sourceRef: 'x' }) === false && cf.canTransition('quarantined', 'drafted') === false, 'D3：quarantined→drafted 限真实来源题可重入，自产隔离题/无来源永不回流');
ok(cf.validateCard(batch.items[0]).ok === true, 'validateCard 对合规准入卡通过');
const bad = { id: 'BAD-1', stem: '题干', card: { ruleId: 'CF-ADMIT-01', version: '1.0.0', sourceRef: 'x', readable: true, hasAnswer: false, hasSolution: false, attached: false } };
const v = cf.validateCard(bad);
ok(v.ok === false && v.defects.includes('missing-answer') && v.defects.includes('missing-solution'), '缺答案/解析的题被 validateCard 判缺陷');
const badAdmitted = cf.admit(bad);
ok(badAdmitted.state === 'needs-repair' && bad.state === undefined, 'admit 不达标回退 needs-repair 且不改原对象');
const goodAdmitted = cf.admit(batch.items[0]);
ok(goodAdmitted.state === 'active', 'admit 达标进入 active');

const data = loadData();
ok(data && data.schema === 'workbench/content-factory/v1' && data.batchId === '2026-12-27-A', '数据文件 schema/batchId（生成物）');
ok(data.items.length === 50 && data.items.every((x) => x.state === 'active' && x.card && x.card.readable && x.card.hasAnswer && x.card.hasSolution), '数据文件 50 题 active 且带准入卡');
const expectDigest = sha256(Buffer.from(JSON.stringify(batch), 'utf8')).slice(0, 16);
ok(data.digest === expectDigest, '数据 digest 与源批次哈希一致（源→数据单一链）');
const sum = cf.summarize(data);
const rep = legacy['needs-repair'];
ok(sum.activeStock === 50 && sum.repairQueue === rep && sum.weeklyActiveDelta === 50, '指标 activeStock 50 / repairQueue ' + rep + ' / weeklyActiveDelta +50');
ok(sum.audit.passed === 10 && sum.audit.sampleSize === 10 && sum.stateCounts.active === 50 && sum.stateCounts['needs-repair'] === rep, '指标含抽检 10/10 与六态计数');
const html = cf.renderPanel();
ok(html.includes('data-cf-panel') && html.includes('data-cf-batch="2026-12-27-A"') && html.includes('data-cf-active="50"') && html.includes('data-cf-repair="' + rep + '"') && html.includes('data-cf-week="50"'), '内容工厂面板渲染 data 属性（active 50/repair ' + rep + '/week 50）');
ok(html.includes('内容工厂 · 第一批 50 题准入') && html.includes('activeStock') && html.includes('repairQueue') && html.includes('weeklyActiveDelta') && html.includes('抽检'), '内容工厂面板含标题/三指标/抽检');
ok(html.includes('data-cf-item="' + batch.items[0].id + '"') && html.includes('raw') && html.includes('retired'), '内容工厂面板含样例题与六态流');

const buildJs = fs.readFileSync(BUILD, 'utf8');
ok(buildJs.includes('contentFactoryPanel') && buildJs.includes('WB.ContentFactory') && buildJs.includes('contentFactoryPanel()'), 'build.js 法依程式接入内容工厂面板');
const idx = fs.readFileSync(INDEX, 'utf8');
const iData = idx.indexOf('data/content-factory.js');
const iEng = idx.indexOf('src/content-factory.js');
const iBuild = idx.indexOf('src/modules/build.js');
ok(iData > 0 && iEng > 0 && iBuild > 0 && iData < iEng && iEng < iBuild, 'index.html 加载顺序 data/content-factory < src/content-factory < modules/build');
const css = fs.readFileSync(CSS, 'utf8');
ok(css.includes('.cf-panel') && css.includes('.cf-metrics') && css.includes('@media (max-width:720px)'), 'module-build.css 含内容工厂样式与窄屏适配');

console.log(`\n结果：${pass} PASS / ${fails.length} FAIL`);
if (fails.length) process.exit(1);