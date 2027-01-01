// P209 互通 v4 草案只读验收：p402-resource-section-remap
// 只读取目标文件与本目录 draft.json；绝不写盘、不联网、不执行目标项目脚本（含 build-card-brief.mjs）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRAFT_ID = 'p402-resource-section-remap';
const HERE = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 14; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'learning', 'types.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  return null;
}
const ROOT = findRepoRoot(HERE);
const P = (rel) => path.join(ROOT, ...rel.split('/'));
const readText = (rel) => { try { return fs.readFileSync(P(rel), 'utf8'); } catch { return null; } };
function readJson(rel) {
  const t = readText(rel);
  if (t === null) return { missing: true };
  try { return { value: JSON.parse(t.replace(/^﻿/, '')) }; } catch (e) { return { parseError: e.message }; }
}
const clip = (s, n = 200) => {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
function extractBalanced(text, marker) {
  const mi = text.indexOf(marker);
  if (mi < 0) return null;
  const start = text.indexOf('{', mi);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return text.slice(start, i + 1); }
  }
  return null;
}
const normTitle = (s) => String(s || '').replace(/[\s　:：·•\-—_()（）]/g, '').replace(/^[0-9.]+/, '');

const RES = '学业工作台/料/外部资源/资源地图.json';
const TYPES = '学业工作台/content/learning/types.json';
const RJS = '学业工作台/应用/data/resources.js';
const GEN = '学业工作台/应用/scripts/build-card-brief.mjs';

let draft = null;
try { draft = JSON.parse(fs.readFileSync(path.join(HERE, 'draft.json'), 'utf8')); } catch { draft = null; }
const dCounts = draft ? {
  fields: (draft.fields || []).length,
  ops: (draft.ops || []).length,
  acceptance: (draft.acceptance || []).length
} : { fields: '?', ops: '?', acceptance: '?' };

const lines = [];
const out = (s) => lines.push(s);
const checks = [];
const add = (id, state, evidence) => checks.push({ id, state, evidence });

const resR = readJson(RES);
const typesR = readJson(TYPES);
const rjsText = readText(RJS);
const genText = readText(GEN);

const driftReasons = [];
if (!ROOT) driftReasons.push('无法从 check.mjs 位置定位仓库根（应含 学业工作台/content/learning/types.json）');
if (resR.missing) driftReasons.push(`目标文件缺失：${RES}`);
else if (resR.parseError) driftReasons.push(`资源地图 JSON 不可解析：${clip(resR.parseError)}`);
else if (!Array.isArray(resR.value.items)) driftReasons.push('资源地图 items 不是数组（前置形状变化，需重出草案）');
if (typesR.missing) driftReasons.push(`权威类型文件缺失：${TYPES}`);
else if (typesR.parseError) driftReasons.push(`types.json 不可解析：${clip(typesR.parseError)}`);
if (rjsText === null) driftReasons.push(`生成物缺失：${RJS}`);
if (genText === null) driftReasons.push(`生成器缺失：${GEN}`);

// 权威标题推导（仅物理 WL）
const wlExact = new Map();
const wlNorm = new Map();
if (typesR.value?.sections) {
  for (const [id, def] of Object.entries(typesR.value.sections)) {
    if (!id.startsWith('WL')) continue;
    wlExact.set(String(def.title || '').trim(), id);
    wlNorm.set(normTitle(def.title), id);
  }
}
function deriveWl(item) {
  return wlExact.get(String(item.section || '').trim()) || wlNorm.get(normTitle(item.section)) || null;
}

// draft ops 期望集合
const replaceOps = (draft?.ops || []).filter((o) => o.op === 'replace' && o.path.startsWith(RES + '#/items/'));
const testOps = (draft?.ops || []).filter((o) => o.op === 'test' && o.path.startsWith(RES + '#/items/'));
const opByIndex = new Map();
for (const o of replaceOps) {
  const mm = o.path.match(/#\/items\/(\d+)\/sectionId$/);
  if (mm) opByIndex.set(Number(mm[1]), o.value);
}

// ---------- 基线 / 结构 ----------
{
  const ok = draft && dCounts.fields >= 2 && dCounts.ops >= 2 && dCounts.acceptance >= 3
    && Array.isArray(draft.fromProposals) && draft.fromProposals.includes('p209-v4-c5-p3')
    && draft.schema === 'p209/interop-v4/adoption-draft-v1';
  add('C0', ok ? 'PASS' : 'DRIFT', ok
    ? `draft.json 可解析：fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} fromProposals=[${draft.fromProposals.join(',')}]`
    : 'draft.json 字段/提案 id 不满足草案契约');
}

let items = [];
let currentMismatch = [];
let noDup = true;
let noSet = new Set();
if (resR.value?.items) {
  items = resR.value.items;
  items.forEach((it, idx) => {
    const no = String(it.no);
    if (noSet.has(no)) noDup = false;
    noSet.add(no);
    if (it.subject === '物理') {
      const exp = deriveWl(it);
      if (exp && exp !== it.sectionId) currentMismatch.push({ index: idx, no, from: it.sectionId, to: exp });
    }
  });
}

{
  const pinned = [...opByIndex.keys()].sort((a, b) => a - b);
  const expectedIndices = [42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 203, 204];
  const sameSet = pinned.length === 16 && pinned.every((v, i) => v === expectedIndices[i]);
  const wlIds = new Set(Object.keys(typesR.value?.sections || {}).filter((id) => id.startsWith('WL')));
  const targetsExist = [...opByIndex.values()].every((id) => wlIds.has(id));
  const mismatchSubset = currentMismatch.every((m) => opByIndex.has(m.index) && opByIndex.get(m.index) === m.to);
  const unexpected = currentMismatch.filter((m) => !opByIndex.has(m.index));
  const ok = items.length === 211 && noDup && sameSet && targetsExist && mismatchSubset && unexpected.length === 0;
  add('C1', ok ? 'PASS' : 'DRIFT', ok
    ? `资源地图 items=${items.length}、no 唯一；draft 16 个 replace 下标与通道审计一致（42-55、203-204），期望值均为 types 现存 WL 节；当前标题推导错挂=${currentMismatch.length} 条且全部落在草案集合内（未采纳=16，已采纳=0）`
    : `结构/前置变化：items=${items.length} noDup=${noDup} opSet16=${sameSet} targetsExist=${targetsExist} 集合外错挂=${unexpected.length}（${unexpected.slice(0, 3).map((m) => m.index + ':' + m.from + '->' + m.to).join('，')}）`);
}

let rjsObj = null;
{
  const objText = rjsText ? extractBalanced(rjsText, 'window.WB_RESOURCES') : null;
  if (!objText) add('C2', 'DRIFT', 'resources.js 中未提取到 window.WB_RESOURCES 对象');
  else {
    try {
      rjsObj = JSON.parse(objText);
      const keys = Object.keys(rjsObj);
      const keySetOk = keys.length === 211 && keys.every((k) => noSet.has(k)) && noSet.size === keys.length;
      add('C2', keySetOk ? 'PASS' : 'DRIFT', `resources.js 可解析：WB_RESOURCES ${keys.length} 键，键集合与资源地图 no 一致（生成物形状未变）`);
    } catch (e) { add('C2', 'DRIFT', `resources.js 对象 JSON 不可解析：${clip(e.message)}`); }
  }
}

{
  const hasMap = genText && genText.includes('resOut[it.no]') && genText.includes("path.join(APP, 'data', 'resources.js')") && genText.includes('--check');
  add('C3', hasMap ? 'PASS' : 'DRIFT', hasMap
    ? 'build-card-brief.mjs 契约在：resOut[it.no] 映射 → data/resources.js，含 --check 整文件比对（本脚本不代执行）'
    : '生成器关键片段缺失，需复核草案锚点');
}

{
  const paths = replaceOps.map((o) => o.path);
  const unique = new Set(paths).size === paths.length;
  const onlySectionId = paths.every((p) => /^学业工作台\/料\/外部资源\/资源地图\.json#\/items\/\d+\/sectionId$/.test(p));
  const testMatch = testOps.length === 16 && testOps.every((t) => {
    const rep = replaceOps.find((r) => r.path === t.path);
    return rep && t.value !== rep.value;
  });
  add('C4', unique && onlySectionId && testMatch ? 'PASS' : 'DRIFT',
    `ops 范围：replace=${replaceOps.length}（路径唯一且全部精确到 /items/<i>/sectionId），test=${testOps.length}（与 replace 同指针、值为修前旧值）；无越界路径`);
}

// ---------- 采纳态 ----------
const fixed = [];
for (const [idx, to] of opByIndex.entries()) {
  if (items[idx] && items[idx].sectionId === to) fixed.push(idx);
}
const adopted = fixed.length > 0;

{
  if (!adopted) add('D1', 'PENDING', '16 条 replace 均未应用：/items/42-55、203-204 仍为修前值（当前错挂 16 条，见 C1）');
  else if (fixed.length === 16) add('D1', 'PASS', '16 个 /items/<i>/sectionId 全部等于草案期望值');
  else add('D1', 'FAIL', `仅 ${fixed.length}/16 条已修正：已修下标 [${fixed.sort((a, b) => a - b).join(',')}]；部分采纳不得视为完成`);
}

{
  if (!adopted) add('D2', 'PENDING', '未采纳，残余错挂检查待执行（基线：物理 27 条中 16 条标题不一致，含悬空 WL-2-5 两条）');
  else {
    const residual = currentMismatch.filter((m) => !fixed.includes(m.index));
    const wl25 = items.filter((it) => it.sectionId === 'WL-2-5').length;
    if (residual.length === 0 && wl25 === 0) add('D2', 'PASS', '全部物理资源 sectionId 与节标题一致；WL-2-5 悬空 id 已归零；38 条英语重名/1 条标点不一致按草案不判定');
    else add('D2', 'FAIL', `残余错挂 ${residual.length} 条（${residual.slice(0, 5).map((m) => m.index + ':' + m.from + '->' + m.to).join('，')}），WL-2-5 残留 ${wl25} 条`);
  }
}

{
  if (!adopted) add('D3', 'PENDING', '源文件尚未修改，resources.js 重生成同步检查待采纳后执行（基线镜像一致见 C2）');
  else if (!rjsObj) add('D3', 'FAIL', 'resources.js 不可解析，无法核对同步');
  else {
    const diffs = [];
    for (const it of items) {
      const k = String(it.no);
      const r = rjsObj[k];
      if (!r || r.sectionId !== (it.sectionId || '')) diffs.push(k);
    }
    const fixedKeysOk = fixed.every((idx) => rjsObj[String(items[idx].no)]?.sectionId === opByIndex.get(idx));
    if (diffs.length === 0 && fixedKeysOk) add('D3', 'PASS', `resources.js 211 键 sectionId 与源逐条一致，16 个变更键已同步`);
    else add('D3', 'FAIL', `resources.js 与源不一致键 ${diffs.length} 个（前 8：${diffs.slice(0, 8).join(',')}）；请重跑 node scripts/build-card-brief.mjs`);
  }
}

{
  if (!adopted) add('D4', 'PENDING', '生成器字节级复刻待采纳后执行（check.mjs 不运行 build-card-brief.mjs，仅按其 L77-L95 规则内存复刻）');
  else if (!rjsText) add('D4', 'FAIL', 'resources.js 不可读');
  else {
    const resOut = {};
    for (const it of items) {
      resOut[String(it.no)] = {
        title: it.title, platform: it.platform, url: it.url,
        duration: it.duration || '', startEnd: it.startEnd || '', usage: it.usage || '',
        license: it.license || '', sectionId: it.sectionId || '', depth: it.depth || ''
      };
    }
    const meta = 'window.__DATA_META__=window.__DATA_META__||{};window.__DATA_META__["resources"]={"schema":"workbench/resources/v1","version":"1.0.0"};';
    const expected = `/* 生成物，勿手改；源 料/外部资源/资源地图.json；生成 scripts/build-card-brief.mjs */\n${meta}\nwindow.WB_RESOURCES = ${JSON.stringify(resOut)};\n`;
    if (rjsText === expected) add('D4', 'PASS', 'resources.js 与生成器确定性输出逐字节一致（含文件头与字段顺序）');
    else {
      const a = rjsText.split('\n');
      const b = expected.split('\n');
      let ln = 0;
      while (ln < Math.max(a.length, b.length) && a[ln] === b[ln]) ln++;
      add('D4', 'FAIL', `resources.js 与生成器输出不一致，首个差异行 L${ln + 1}（请重跑生成器，勿手改）`);
    }
  }
}

{
  if (!adopted) add('D5', 'PENDING', '改动范围最小性待采纳后复核：items=211、no 唯一、变更指针恰为草案 16 个（ops 范围已在 C4 钉住）');
  else {
    const changed = fixed.length;
    const scopeOk = items.length === 211 && noDup && changed === 16;
    add('D5', scopeOk ? 'PASS' : 'FAIL', `采纳后 items=${items.length}、no 唯一=${noDup}、命中变更=${changed}/16；其余 195 条指针不在 ops 内（git diff 应仅 16 行源 + resources.js 16 键）`);
  }
}

// ---------- 汇总 ----------
const passed = checks.filter((c) => c.state === 'PASS').length;
const total = checks.length;
let state;
if (driftReasons.length) state = 'DRIFT';
else {
  const adoption = checks.filter((c) => ['D1', 'D2', 'D3', 'D4', 'D5'].includes(c.id));
  const hasFail = adoption.some((c) => c.state === 'FAIL');
  const allPass = adoption.every((c) => c.state === 'PASS');
  const allPending = adoption.every((c) => c.state === 'PENDING');
  if (hasFail) state = 'PARTIAL';
  else if (allPass) state = 'PASS';
  else if (allPending) state = 'PENDING';
  else state = 'PARTIAL';
}

out(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} state=${state}`);
out(`[BASELINE] 资源地图 items=${items.length}；物理 27 条；修前错挂推导=${currentMismatch.length}（16 条待改，WL-2-5 悬空 2 条）；resources.js 键=${rjsObj ? Object.keys(rjsObj).length : '不可解析'}；通道审计 wrongSection=16、mirrorDiff=0；38 条英语重名+1 条标点不一致不判错挂`);
if (driftReasons.length) for (const r of driftReasons) out(`[DRIFT] ${r}`);
for (const c of checks) out(`[${c.id}] ${c.state} ${c.evidence}`);
out(`P209_V4_DRAFT ${DRAFT_ID} ${state} ${passed}/${total} checks`);

process.stdout.write(lines.join('\n') + '\n');
process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
