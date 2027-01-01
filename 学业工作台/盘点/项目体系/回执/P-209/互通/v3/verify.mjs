import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildAll } from './build.mjs';
import { resolveUnit } from './adapters/unit-resolver.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../../..');
const V3 = __dirname;
const AT = '2027-01-01T10:30:00+08:00';
const CH_IDS = ['p205-deeplink', 'p208-stage', 'p210-six-subject', 'p300-tools-labs'];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const abs = (rel) => path.join(ROOT, ...rel.split('/'));
const readJson = (rel) => JSON.parse(fs.readFileSync(abs(rel), 'utf8'));

let total = 0;
let passed = 0;
const checks = [];
const failures = [];
function ck(id, cond, detail) {
  total++;
  const ok = !!cond;
  if (ok) passed++;
  else failures.push(id + (detail !== undefined ? ' :: ' + String(detail).slice(0, 240) : ''));
  checks.push({ id, ok, detail: detail === undefined ? null : String(detail).slice(0, 300) });
}

function fileMeta(rel) {
  const buf = fs.readFileSync(abs(rel));
  return { bytes: buf.length, sha256: sha256(buf) };
}

function runCli(script, args) {
  const r = spawnSync(process.execPath, [path.join(V3, script), ...args], { cwd: V3, encoding: 'utf8', timeout: 60000 });
  return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || '' };
}

function main() {
  const pins = readJson('学业工作台/盘点/项目体系/回执/P-209/互通/v3/channels/_基线-pins-v3.json');
  const pinFiles = pins.files || [];
  const pinMap = new Map(pinFiles.map((f) => [f.path, f]));

  const pinBad = [];
  for (const f of pinFiles) {
    try {
      const m = fileMeta(f.path);
      if (m.bytes !== f.bytes || m.sha256 !== f.sha256) pinBad.push(f.path);
    } catch (e) { pinBad.push(f.path + ':missing'); }
  }
  ck('0.1 基线 pins 可解析且条目≥15', Array.isArray(pinFiles) && pinFiles.length >= 15, pinFiles.length);
  ck('0.2 基线 pins 全部源 bytes+sha256 现算一致', pinBad.length === 0, pinBad.join(' | '));
  const cnt = (re) => pinFiles.filter((f) => re.test(f.path)).length;
  ck('0.3 pins 含 v1 两主数据', cnt(/互通\/v1\/data\/(数据互通索引|学习吸收层)\.json$/) === 2, cnt(/互通\/v1\/data\//));
  ck('0.4 pins 含 v2 索引+考法桥+契约', cnt(/互通\/v2\/data\/(互通扩展索引-v2|考法接口桥-v2|接口契约-v2)\.json$/) === 3, cnt(/互通\/v2\/data\//));
  ck('0.5 pins 含 P-401 types+question-map', pinMap.has('学业工作台/content/learning/types.json') && pinMap.has('学业工作台/content/learning/question-map.json'), '');
  ck('0.6 pins 含 P-205 map+links v1.1', cnt(/回执\/P-205\/(unitId-targetId-map\.v1\.1|给-合并版-links)\.json$/) === 2, cnt(/回执\/P-205\//));
  ck('0.7 pins 含 P-208 schema+example v0.1', cnt(/回执\/P-208\/stage-pack\.(schema|example)\.v0\.1\.json$/) === 2, cnt(/回执\/P-208\//));
  ck('0.8 pins 含 P-210 六科卡 6 张', cnt(/six-subject-dispatch-20261230\/cards\/.*学习节运行卡\.md$/) === 6, cnt(/cards\//));
  ck('0.9 pins 含 P-300 侧证据 ≥1 个', cnt(/回执\/P-300\//) >= 1, cnt(/回执\/P-300\//));

  const chData = {};
  for (const id of CH_IDS) {
    const rel = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/channels/' + id + '/channel.json';
    let ch = null;
    try { ch = readJson(rel); } catch (e) { ch = null; }
    chData[id] = ch;
    ck('1.' + id + '.1 channel.json 存在且 schema/channel/generatedAt 对', !!ch && ch.schema === 'p209/interop-v3/channel-v1' && ch.channel === id && ch.generatedAt === AT && ch.status === 'ready-for-consumption', ch ? [ch.schema, ch.channel, ch.generatedAt, ch.status].join('|') : 'missing');
    if (!ch) continue;
    const v1b = ch.v1Baseline || {};
    const v2b = ch.v2Baseline || {};
    const b1 = fileMeta('学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json');
    const b2 = fileMeta('学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json');
    const b3 = fileMeta('学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json');
    const b4 = fileMeta('学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json');
    ck('1.' + id + '.2 v1/v2 基线哈希对', !!v1b.数据互通索引 && v1b.数据互通索引.sha256 === b1.sha256 && v1b.数据互通索引.bytes === b1.bytes && !!v1b.学习吸收层 && v1b.学习吸收层.sha256 === b2.sha256 && !!v2b.互通扩展索引 && v2b.互通扩展索引.sha256 === b3.sha256 && !!v2b.考法接口桥 && v2b.考法接口桥.sha256 === b4.sha256, JSON.stringify({ v1: Object.keys(v1b), v2: Object.keys(v2b) }));
    const bad = [];
    const notInPins = [];
    for (const s of (ch.sources || [])) {
      const p = (s.path || '').replace(/\\/g, '/');
      try {
        const m = fileMeta(p);
        if (m.bytes !== s.bytes || m.sha256 !== s.sha256) bad.push(p);
      } catch (e) { bad.push(p + ':missing'); }
      const pf = pinMap.get(p);
      if (!pf) notInPins.push(p);
      else if (pf.sha256 !== s.sha256 || pf.bytes !== s.bytes) bad.push(p + ':pin-mismatch');
    }
    ck('1.' + id + '.3 sources 全量现算一致且全在 pins', (ch.sources || []).length > 0 && bad.length === 0 && notInPins.length === 0, JSON.stringify({ n: (ch.sources || []).length, bad, notInPins }));
    ck('1.' + id + '.4 entries 非空数组且无 fixtureOnly', Array.isArray(ch.entries) && ch.entries.length > 0 && !JSON.stringify(ch.entries).includes('fixtureOnly'), ch.entries ? ch.entries.length : -1);
    ck('1.' + id + '.5 gaps≥6 proposals≥4 且字段齐', (ch.gaps || []).length >= 6 && (ch.proposals || []).length >= 4 && (ch.proposals || []).every((p) => p.id && p.to && p.title && p.ask && p.why && p.priority) && (ch.gaps || []).every((g) => g.id && g.title && g.detail && g.severity), JSON.stringify({ gaps: (ch.gaps || []).length, proposals: (ch.proposals || []).length }));
    ck('1.' + id + '.6 howToConsume/boundary/summary 齐', !!ch.howToConsume && Array.isArray(ch.howToConsume.lookupKeys) && ch.howToConsume.lookupKeys.length > 0 && !!ch.boundary && Array.isArray(ch.boundary.reads) && Array.isArray(ch.boundary.doesNotDo) && ch.boundary.doesNotNot === undefined && !!ch.summary && typeof ch.summary === 'object' && Object.keys(ch.summary).length > 0, '');
  }

  const C1 = chData['p205-deeplink'];
  if (C1) {
    const c1Units = (C1.entries || []).map((e) => e.unitId).sort();
    const exp7 = ['HX-1-2', 'SW-1-2', 'SX-4-4', 'WL-3-1', 'WL-3-4', 'YW-1-1', 'YY-0-2'];
    ck('2.1 C1 entries=7 节且 unitId 集合对', c1Units.length === 7 && JSON.stringify(c1Units) === JSON.stringify(exp7), c1Units.join(','));
    const linkSum = (C1.entries || []).reduce((a, e) => a + (e.linkCount || 0), 0);
    const st = { 可用: 0, 待修: 0, 无配套: 0, 待接: 0 };
    for (const e of (C1.entries || [])) for (const [k, v] of Object.entries(e.byStatus || {})) st[k] = (st[k] || 0) + v;
    ck('2.2 C1 linkCount 合计 64', linkSum === 64 && C1.summary.linkCount === 64, linkSum);
    ck('2.3 C1 byStatus 合计=64 且 可用24/待修25/无配套14/待接1', st.可用 === 24 && st.待修 === 25 && st.无配套 === 14 && st.待接 === 1, JSON.stringify(st));
    ck('2.4 C1 gapsCount=29 且 summary 交集为空', C1.summary.gapsCount === 29 && JSON.stringify(C1.summary.p209LiveActiveUnitsInP205) === '[]', JSON.stringify(C1.summary.p209LiveActiveUnitsInP205));
    const tt = { lab: 0, 'lab-anchor': 0, tool: 0, resource: 0, model: 0 };
    for (const e of (C1.entries || [])) for (const [k, v] of Object.entries(e.byTargetType || {})) tt[k] = (tt[k] || 0) + v;
    ck('2.5 C1 byTargetType 合计=64', Object.values(tt).reduce((a, b) => a + b, 0) === 64 && tt.lab === 7 && tt['lab-anchor'] === 15 && tt.tool === 25 && tt.resource === 12 && tt.model === 5, JSON.stringify(tt));
  } else ck('2.1 C1 缺失', false);

  const C2 = chData['p208-stage'];
  if (C2) {
    const kinds = new Set((C2.entries || []).map((e) => e.kind));
    ck('2.6 C2 entries 含 scopeUnit/schemaField/passLineRule 三类', kinds.has('scopeUnit') && kinds.has('schemaField') && kinds.has('passLineRule'), [...kinds].join(','));
    const scope = (C2.entries || []).filter((e) => e.kind === 'scopeUnit').map((e) => e.unitId).sort();
    ck('2.7 C2 scope unit = SX-4-4/SX-4-5/WL-3-4', JSON.stringify(scope) === JSON.stringify(['SX-4-4', 'SX-4-5', 'WL-3-4']), scope.join(','));
    ck('2.8 C2 requiredCount=13（含 schema 常量）且业务必填 12、propertyCount=16', C2.summary.requiredCount === 13 && C2.summary.requiredBusinessFieldCount === 12 && C2.summary.propertyCount === 16, C2.summary.requiredCount + '/' + C2.summary.requiredBusinessFieldCount + '/' + C2.summary.propertyCount);
    ck('2.9 C2 objectiveOnlyAllTrue 且交集空', C2.summary.objectiveOnlyAllTrue === true && JSON.stringify(C2.summary.p209LiveActiveUnitsInStageScope) === '[]', JSON.stringify(C2.summary.p209LiveActiveUnitsInStageScope));
    const sf = (C2.entries || []).filter((e) => e.kind === 'schemaField');
    ck('2.10 C2 schemaField 行=77（顶层+子字段展开）且每条有 name/type/required', sf.length === 77 && sf.every((f) => f.name && f.type && typeof f.required === 'boolean'), sf.length);
  } else ck('2.6 C2 缺失', false);

  const C3 = chData['p210-six-subject'];
  if (C3) {
    const u3 = (C3.entries || []).map((e) => e.unitId).sort();
    ck('2.11 C3 entries=6 卡且 unitId 集合对', u3.length === 6 && JSON.stringify(u3) === JSON.stringify(['HX-1-2', 'SW-1-2', 'SX-4-4', 'WL-3-4', 'YW-1-1', 'YY-0-2']), u3.join(','));
    const badSha = [];
    for (const e of (C3.entries || [])) {
      try { const m = fileMeta(e.cardPath); if (m.bytes !== e.bytes || m.sha256 !== e.sha256) badSha.push(e.unitId); } catch (err) { badSha.push(e.unitId + ':missing'); }
    }
    ck('2.12 C3 每张卡 bytes/sha256 与现盘一致', badSha.length === 0, badSha.join(','));
    ck('2.13 C3 summary.cardCount=6 且 p209LiveActiveUnitsOnCards=[]', C3.summary.cardCount === 6 && JSON.stringify(C3.summary.p209LiveActiveUnitsOnCards) === '[]', JSON.stringify(C3.summary.p209LiveActiveUnitsOnCards));
    const tb = (C3.entries || []).reduce((a, e) => a + (e.bytes || 0), 0);
    ck('2.14 C3 totalBytes=entries 字节和', C3.summary.totalBytes === tb, C3.summary.totalBytes + '!=' + tb);
  } else ck('2.11 C3 缺失', false);

  const C4 = chData['p300-tools-labs'];
  if (C4) {
    const tr = (C4.entries || []).filter((e) => e.kind === 'targetResolution');
    ck('2.15 C4 targetResolution 去重对=summary.uniqueTargetPairs', tr.length === C4.summary.uniqueTargetPairs && tr.length > 0, tr.length + '/' + C4.summary.uniqueTargetPairs);
    ck('2.16 C4 resolved+unresolved=unique 且实算一致', C4.summary.resolvedTotal + C4.summary.unresolvedTotal === C4.summary.uniqueTargetPairs && C4.summary.resolvedTotal === tr.filter((t) => t.resolved === true).length, JSON.stringify({ r: C4.summary.resolvedTotal, u: C4.summary.unresolvedTotal }));
    ck('2.17 C4 byTargetType 合计=unique 且=64 条 links 覆盖', Object.values(C4.summary.byTargetType).reduce((a, b) => a + b, 0) === tr.length, JSON.stringify(C4.summary.byTargetType));
    ck('2.18 C4 p205RefCount 合计=64', tr.reduce((a, t) => a + (t.p205RefCount || 0), 0) === 64, tr.reduce((a, t) => a + (t.p205RefCount || 0), 0));
    ck('2.19 C4 每条有 targetType/targetId/resolved/evidence 字段', tr.every((t) => t.targetType && t.targetId !== undefined && typeof t.resolved === 'boolean' && 'evidence' in t), '');
  } else ck('2.15 C4 缺失', false);

  let r1 = null, r2 = null;
  try { r1 = buildAll({ write: false }); r2 = buildAll({ write: false }); } catch (e) { failures.push('buildAll throw: ' + e.message); }
  ck('3.1 buildAll 可跑且 problems=0', !!r1 && r1.problems.length === 0, r1 ? r1.problems.join('; ') : 'null');
  ck('3.2 两次构建逐字节一致（确定性）', !!r1 && !!r2 && JSON.stringify(r1.files) === JSON.stringify(r2.files), '');
  if (r1) {
    const dataOuts = Object.keys(r1.files).filter((k) => k.startsWith('data/'));
    ck('3.3 数据输出 7 个', dataOuts.length === 7, dataOuts.length);
    const mismatch = [];
    for (const [rel, text] of Object.entries(r1.files)) {
      try {
        const buf = fs.readFileSync(abs('学业工作台/盘点/项目体系/回执/P-209/互通/v3/' + rel));
        if (sha256(buf) !== sha256(Buffer.from(text))) mismatch.push(rel);
      } catch (e) { mismatch.push(rel + ':missing'); }
    }
    ck('3.4 盘上 data/* 与重算逐字节一致（含 build-report）', mismatch.length === 0, mismatch.join(','));
    const ats = dataOuts.map((k) => JSON.parse(r1.files[k]).generatedAt);
    ck('3.5 7 个数据输出 generatedAt 固定且一致', ats.every((a) => a === AT), ats.join(','));
    ck('3.6 build-report outputs=8（7 data + report）且 problems=0', r1.report.outputs.length === 8 && r1.report.problems.length === 0, r1.report.outputs.length);
  }

  const idx = r1 ? r1.index : null;
  if (idx) {
    const qids = Object.keys(idx.byQuestionId);
    ck('4.1 索引 schema/version 对', idx.schema === 'p209/interop-ext-index/v3' && idx.version === '3.0.0' && idx.generatedAt === AT, idx.schema);
    ck('4.2 byQuestionId=164 题', qids.length === 164, qids.length);
    const withUnit = qids.filter((q) => idx.byQuestionId[q].unitId);
    ck('4.3 有 unitId 的题=3 且为 SX-06/13/19 且 unit 对', JSON.stringify(withUnit.sort()) === JSON.stringify(['GK2026-SX-06', 'GK2026-SX-13', 'GK2026-SX-19']) && idx.byQuestionId['GK2026-SX-06'].unitId === 'SX-4-2' && idx.byQuestionId['GK2026-SX-13'].unitId === 'SX-5-4' && idx.byQuestionId['GK2026-SX-19'].unitId === 'SX-3-2', withUnit.join(','));
    const noUnit = qids.filter((q) => !idx.byQuestionId[q].unitId);
    ck('4.4 其余 161 题 unitId=null 且 unitSource=null（不伪造）', noUnit.length === 161 && noUnit.every((q) => idx.byQuestionId[q].unitId === null && idx.byQuestionId[q].unitSource === null), noUnit.length);
    const units = Object.keys(idx.byUnitId);
    ck('4.5 byUnitId 为单位并集（11 节）', units.length === 11, units.sort().join(','));
    const expUnion = ['HX-1-2', 'SW-1-2', 'SX-3-2', 'SX-4-2', 'SX-4-4', 'SX-4-5', 'SX-5-4', 'WL-3-1', 'WL-3-4', 'YW-1-1', 'YY-0-2'];
    ck('4.6 byUnitId 集合=并集实算', JSON.stringify(units.sort()) === JSON.stringify(expUnion), units.sort().join(','));
    ck('4.7 notConnectable 含 P-202/P-207 且无回执目录', idx.notConnectable.length === 2 && idx.notConnectable.map((n) => n.projectId).sort().join(',') === 'P-202,P-207' && idx.notConnectable.every((n) => n.hasReceiptDir === false), JSON.stringify(idx.notConnectable.map((n) => n.projectId)));
    ck('4.8 summary：p205=7 / p210=6 / p208=3 / p209Active=3', idx.summary.units.p205Covered === 7 && idx.summary.units.p210Cards === 6 && idx.summary.units.p208Scope === 3 && idx.summary.units.p209ActiveUnits === 3, JSON.stringify(idx.summary.units));
    const it = idx.summary.units.intersection;
    ck('4.9 交集：p209 active ∩ P-205/P-210/P-208 均为空', it.p209Active_and_p205.length === 0 && it.p209Active_and_p210.length === 0 && it.p209Active_and_p208.length === 0, JSON.stringify(it));
    ck('4.10 summary.questionsWithUnit=3 且其中 inP205/onCards/inScope 均 0', idx.summary.questionsWithUnit === 3 && idx.summary.questionsWithUnitInP205Covered === 0 && idx.summary.questionsWithUnitOnP210Cards === 0 && idx.summary.questionsWithUnitInP208Scope === 0, JSON.stringify({ w: idx.summary.questionsWithUnit, a: idx.summary.questionsWithUnitInP205Covered }));
    ck('4.11 byTargetId 数=C4 去重对', Object.keys(idx.byTargetId).length === (C4 ? C4.summary.uniqueTargetPairs : -1), Object.keys(idx.byTargetId).length);
    const u42 = idx.byUnitId['SX-4-2'];
    ck('4.12 SX-4-2 在 P-401 有节、P-205 未覆盖、p209.liveQuestions 含 SX-06', !!u42 && u42.section.existsInP401Sections === true && u42.p205.covered === false && u42.p209.liveQuestions.includes('GK2026-SX-06') && u42.availability.hasP209LiveQuestions === true, JSON.stringify(u42 && { s: u42.section.existsInP401Sections, c: u42.p205.covered }));
    const badBridge = [];
    for (const u of units) {
      const a = idx.byUnitId[u];
      if (a.p205.covered && C1) {
        const e = (C1.entries || []).find((x) => x.unitId === u);
        if (!e || e.linkCount !== a.p205.linkCount) badBridge.push(u);
      }
    }
    ck('4.13 P-205 覆盖节的 linkCount 与通道 C1 一致', badBridge.length === 0, badBridge.join(','));
    const p205cov = units.filter((u) => idx.byUnitId[u].p205.covered);
    ck('4.14 p205 覆盖 7 节=通道 C1 的 7 节', JSON.stringify(p205cov.sort()) === JSON.stringify(expUnion.filter((u) => (C1 ? (C1.entries || []).some((e) => e.unitId === u) : false)).sort()), p205cov.length);
  }

  const dl = r1 ? r1.deeplinkBridge : null;
  const st = r1 ? r1.stageBridge : null;
  const sx = r1 ? r1.sixBridge : null;
  const tb = r1 ? r1.toolsBridge : null;
  const pj = r1 ? r1.proposalsDoc : null;
  if (dl) {
    ck('5.1 深链桥 7 节 64 条 clickable=24', Object.keys(dl.byUnitId).length === 7 && dl.summary.linkCount === 64 && dl.summary.clickableCount === 24, JSON.stringify(dl.summary.byStatus));
    ck('5.2 深链桥状态合计=64 且 gaps=29', Object.values(dl.summary.byStatus).reduce((a, b) => a + b, 0) === 64 && dl.summary.gapCount === 29 && dl.summary.gapsAttachedToUnits === 29, JSON.stringify(dl.summary.byStatus));
    ck('5.3 深链桥 degradeCopy 三键齐 + consumeRules 非空', !!(dl.degradeCopy.noPairing && dl.degradeCopy.pending && dl.degradeCopy.detail) && Array.isArray(dl.consumeRules) && dl.consumeRules.length >= 4, dl.consumeRules.length);
    ck('5.4 深链桥 pairingState 计数=7 且 YY-0-2 为 no_pairing', dl.summary.pairingStateByUnit.no_pairing === 1 && dl.byUnitId['YY-0-2'].pairingState === 'no_pairing' && dl.byUnitId['SX-4-4'].pairingState === 'has_clickable', JSON.stringify(dl.summary.pairingStateByUnit));
    ck('5.5 深链桥 links 均带 p300Resolved 布尔', Object.values(dl.byUnitId).every((u) => u.links.every((l) => typeof l.p300Resolved === 'boolean')), '');
  }
  if (st) {
    ck('5.6 阶段包桥 required=13（业务 12）fields=16', st.schemaInfo.required.length === 13 && st.schemaInfo.fields.length === 16 && st.schemaInfo.propertyCount === 16, st.schemaInfo.fields.length);
    ck('5.7 阶段包桥 scopeUnits=3 且 inP401Sections 全真', st.example.scopeUnits.length === 3 && st.example.scopeUnits.every((x) => x.inP401Sections === true), JSON.stringify(st.example.scopeUnits.map((x) => x.unitId + ':' + x.tier)));
    ck('5.8 阶段包桥 passLine 4 条且 objectiveOnly 全真', st.example.passLine.length === 4 && st.example.passLine.every((r) => r.objectiveOnly === true) && st.summary.objectiveOnlyAllTrue === true, st.example.passLine.map((r) => r.key).join(','));
    ck('5.9 阶段包桥 slice/units/nextUnit 三件齐（v0.1 增量）', !!st.example.slice && Array.isArray(st.example.units) && st.example.units.length === 2 && !!st.example.nextUnit, '');
  }
  if (sx) {
    ck('5.10 六科桥 6 卡且总字节=通道 C3', Object.keys(sx.byUnitId).length === 6 && sx.summary.totalBytes === (C3 ? C3.summary.totalBytes : -1), sx.summary.totalBytes);
    const bad = [];
    for (const [u, c] of Object.entries(sx.byUnitId)) {
      const m = fileMeta(c.cardPath);
      if (m.bytes !== c.bytes || m.sha256 !== c.sha256) bad.push(u);
    }
    ck('5.11 六科桥卡哈希现算一致', bad.length === 0, bad.join(','));
    const expM = Object.values(sx.byUnitId).filter((c) => /P-209|真题|模型卡|方法卡|考点|应试专项/.test(fs.readFileSync(abs(c.cardPath), 'utf8'))).length;
    ck('5.12 六科桥 mentionsP209Count 现算一致', sx.summary.mentionsP209Count === expM, sx.summary.mentionsP209Count + '!=' + expM);
    const sum6 = Object.values(sx.byUnitId).reduce((a, c) => a + (c.p205LinkCount || 0), 0);
    const cov7 = C1 ? (C1.entries || []).reduce((a, e) => a + (e.linkCount || 0), 0) : -1;
    const wl31 = C1 ? ((C1.entries || []).find((e) => e.unitId === 'WL-3-1') || {}).linkCount : -1;
    ck('5.13 六科桥 p205LinkCount 合计=52（6 卡）+ WL-3-1 12 条 = P-205 64 条', sum6 === 52 && wl31 === 12 && sum6 + wl31 === cov7 && cov7 === 64, sum6 + '+' + wl31 + ' vs ' + cov7);
  }
  if (tb) {
    ck('5.14 工具实验桥 targets=unique 且 resolved/unresolved 合计对', tb.targets.length === tb.summary.uniqueTargetPairs && tb.summary.resolvedTotal + tb.summary.unresolvedTotal === tb.targets.length, tb.targets.length);
    ck('5.15 工具实验桥 resolved=true 均有 evidence', tb.targets.filter((t) => t.resolved === true).every((t) => t.evidence && String(t.evidence).length > 0), tb.summary.resolvedTotal);
    ck('5.16 工具实验桥 targets 与索引 byTargetId 一一对应', tb.targets.every((t) => idx && idx.byTargetId[t.targetType + ':' + t.targetId] && idx.byTargetId[t.targetType + ':' + t.targetId].resolved === t.resolved), '');
  }
  if (pj) {
    const sumCh = CH_IDS.reduce((a, id) => a + ((chData[id] && chData[id].proposals) ? chData[id].proposals.length : 0), 0);
    ck('5.17 提案合并：总数=通道合计 且 id 唯一', pj.proposals.length === sumCh && new Set(pj.proposals.map((p) => p.id)).size === pj.proposals.length && pj.proposals.length > 0, pj.proposals.length + '/' + sumCh);
    ck('5.18 提案 byTo 合计=总数 且每条有 from/to/title/ask', Object.values(pj.summary.byTo).reduce((a, b) => a + b, 0) === pj.proposals.length && pj.proposals.every((p) => p.from && p.to && p.title && p.ask), JSON.stringify(pj.summary.byTo));
  }

  const a1 = resolveUnit('SX-4-4');
  ck('6.1 resolveUnit(SX-4-4) ok 且有深链', a1.ok === true && a1.unit.availability.hasDeepLinks === true && a1.unit.p205.linkCount === 5, JSON.stringify(a1.ok ? a1.unit.availability : a1));
  const a2 = resolveUnit('SX-4-2');
  ck('6.2 resolveUnit(SX-4-2) ok 且 p205 未覆盖、liveQuestions 含 SX-06', a2.ok === true && a2.unit.p205.covered === false && a2.unit.p209.liveQuestions.includes('GK2026-SX-06'), JSON.stringify(a2.ok ? a2.unit.p205 : a2));
  ck('6.3 resolveUnit(SX-1-1) → E_UNKNOWN_UNIT（节存在但无桥）', resolveUnit('SX-1-1').ok === false && resolveUnit('SX-1-1').code === 'E_UNKNOWN_UNIT', JSON.stringify(resolveUnit('SX-1-1')));
  ck('6.4 resolveUnit("bad") → E_SHAPE', resolveUnit('bad').code === 'E_SHAPE', '');
  ck('6.5 resolveUnit(123) → E_SHAPE', resolveUnit(123).code === 'E_SHAPE', '');
  ck('6.6 resolveUnit(undefined) → E_SHAPE', resolveUnit(undefined).code === 'E_SHAPE', '');
  ck('6.7 resolveUnit("sx-4-4") 小写 → E_SHAPE', resolveUnit('sx-4-4').code === 'E_SHAPE', '');

  const cli = (args) => runCli('lookup-v3.mjs', args);
  const c1 = cli(['stats']);
  ck('8.1 lookup stats exit0 且含 summary', c1.status === 0 && c1.stdout.includes('"summary"'), c1.stderr);
  const c2 = cli(['unit', 'SX-4-4']);
  ck('8.2 lookup unit SX-4-4 exit0 且 p210.hasCard=true', c2.status === 0 && JSON.parse(c2.stdout).p210.hasCard === true, c2.stderr);
  const c3 = cli(['question', 'GK2026-SX-06']);
  ck('8.3 lookup question GK2026-SX-06 exit0 且 unitId=SX-4-2', c3.status === 0 && JSON.parse(c3.stdout).unitId === 'SX-4-2', c3.stderr);
  const c4 = cli(['question', 'GK2026-SX-01']);
  ck('8.4 lookup question GK2026-SX-01 exit0 且 unitId=null', c4.status === 0 && JSON.parse(c4.stdout).unitId === null, c4.stderr);
  const c5 = cli(['deeplink', 'WL-3-4']);
  ck('8.5 lookup deeplink WL-3-4 exit0 且 links=10', c5.status === 0 && JSON.parse(c5.stdout).links.length === 10, c5.stderr);
  const c6 = cli(['deeplink', 'SX-4-2']);
  ck('8.6 lookup deeplink SX-4-2 exit2（未覆盖）', c6.status === 2, c6.status);
  const c7 = cli(['stage']);
  ck('8.7 lookup stage exit0 且含 scopeUnits', c7.status === 0 && c7.stdout.includes('"scopeUnits"'), c7.stderr);
  const c8 = cli(['card', 'SX-4-4']);
  ck('8.8 lookup card SX-4-4 exit0', c8.status === 0 && JSON.parse(c8.stdout).unitId === 'SX-4-4', c8.stderr);
  const t0 = tb && tb.targets[0];
  const c9 = t0 ? cli(['target', t0.targetType + ':' + t0.targetId]) : { status: -1, stderr: 'no target' };
  ck('8.9 lookup target <首个 pair> exit0', c9.status === 0, c9.stderr);
  const c10 = cli(['target', 'nope:ZZ-99']);
  ck('8.10 lookup target 未知 → exit2', c10.status === 2, c10.status);
  const c11 = cli(['proposals', '--to', 'P-205']);
  ck('8.11 lookup proposals --to P-205 exit0', c11.status === 0 && JSON.parse(c11.stdout).count >= 1, c11.stderr);
  const c12 = cli(['contract']);
  ck('8.12 lookup contract exit0 且 interfaces=4', c12.status === 0 && JSON.parse(c12.stdout).interfaces.length === 4, c12.stderr);
  const c13 = cli(['channels']);
  ck('8.13 lookup channels exit0 且 4 通道', c13.status === 0 && JSON.parse(c13.stdout).channels.length === 4, c13.stderr);
  const c14 = cli(['notconnectable']);
  ck('8.14 lookup notconnectable exit0 且 2 条', c14.status === 0 && JSON.parse(c14.stdout).length === 2, c14.stderr);
  const c15 = cli(['unit', 'BOGUS']);
  ck('8.15 lookup unit 无效 → exit2', c15.status === 2, c15.status);
  const c16 = cli(['nonsense']);
  ck('8.16 lookup 未知命令 → exit64', c16.status === 64, c16.status);
  const r1c = runCli('adapters/unit-resolver.mjs', ['SX-4-4']);
  ck('8.17 unit-resolver CLI SX-4-4 exit0', r1c.status === 0 && r1c.stdout.includes('"ok": true'), r1c.stderr);
  const r2c = runCli('adapters/unit-resolver.mjs', ['SX-1-1']);
  ck('8.18 unit-resolver CLI SX-1-1 exit2', r2c.status === 2, r2c.status + ' ' + r2c.stderr);
  const r3c = runCli('adapters/unit-resolver.mjs', ['xyz']);
  ck('8.19 unit-resolver CLI xyz exit3', r3c.status === 3, r3c.status + ' ' + r3c.stderr);

  const report = {
    schema: 'p209/interop-verify-report/v3',
    packageId: 'p209-interop-v3',
    at: AT,
    total,
    passed,
    failed: total - passed,
    checks
  };
  fs.mkdirSync(path.join(V3, 'reports'), { recursive: true });
  fs.writeFileSync(path.join(V3, 'reports', 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log((total === passed ? 'P209_INTEROP_V3_VERIFY PASS ' : 'P209_INTEROP_V3_VERIFY FAIL ') + passed + '/' + total);
  if (failures.length) console.log(failures.join('\n'));
  process.exit(total === passed ? 0 : 1);
}

main();
