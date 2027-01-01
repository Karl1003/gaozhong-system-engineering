// P209 互通 v4 草案只读验收：p207-types-section-registry
// 只读取目标文件与本目录 draft.json；绝不写盘、不联网、不执行 build-relations.mjs。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DRAFT_ID = 'p207-types-section-registry';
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

const TYPES = '学业工作台/content/learning/types.json';
const MAP = '学业工作台/content/knowledge/map.json';
const REL = '学业工作台/应用/scripts/build-relations.mjs';
const RES = '学业工作台/料/外部资源/资源地图.json';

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

const typesR = readJson(TYPES);
const mapR = readJson(MAP);
const relText = readText(REL);
const resR = readJson(RES);

const driftReasons = [];
if (!ROOT) driftReasons.push('无法定位仓库根（应含 学业工作台/content/learning/types.json）');
if (typesR.missing) driftReasons.push(`目标文件缺失：${TYPES}`);
else if (typesR.parseError) driftReasons.push(`types.json 不可解析：${clip(typesR.parseError)}`);
else if (!typesR.value.sections || typeof typesR.value.sections !== 'object' || Array.isArray(typesR.value.sections)) driftReasons.push('types.json#sections 不是对象（形状变化，需重出草案）');
if (mapR.missing) driftReasons.push(`权威 map 缺失：${MAP}`);
else if (mapR.parseError) driftReasons.push(`map.json 不可解析：${clip(mapR.parseError)}`);
else if (!Array.isArray(mapR.value.subjects)) driftReasons.push('map.json#subjects 不是数组');
if (relText === null) driftReasons.push(`生成器缺失：${REL}`);
if (resR.missing || resR.parseError) driftReasons.push(`资源地图不可读：${resR.missing ? 'missing' : clip(resR.parseError)}`);

// map 节索引
const mapSec = new Map();
const mapBySub = {};
if (mapR.value?.subjects) {
  for (const sub of mapR.value.subjects) {
    for (const ch of sub.chapters || []) {
      for (const sec of ch.sections || []) {
        mapSec.set(sec.id, { title: sec.title, subject: sub.code, nodes: (sec.nodes || []).map((n) => n && n.k).filter(Boolean) });
        mapBySub[sub.code] = (mapBySub[sub.code] || 0) + 1;
      }
    }
  }
}

const sections = typesR.value?.sections || {};
const registeredIds = Object.keys(sections).sort();
const mapIds = [...mapSec.keys()].sort();
const missingNow = mapIds.filter((id) => !sections[id]);
const draftAddIds = (draft?.ops || [])
  .filter((o) => o.op === 'add' && o.path.startsWith(TYPES + '#/sections/'))
  .map((o) => decodeURIComponent(o.path.split('/sections/')[1]));
const draftMissingSet = new Set(draftAddIds);
const original58 = registeredIds.filter((id) => !draftMissingSet.has(id));

function validateType(id, t, m) {
  // 对齐 types.json 现盘真实 schema：id/name/nodeIds/methodRefs/questionRule/keywords。
  // evidenceRef 非现盘字段，仅作建议来源指针，不做硬失败（避免把旧 173 个题型误判为非法）。
  const errs = [];
  if (!t || typeof t !== 'object') return ['type 非对象'];
  if (typeof t.id !== 'string' || !t.id.startsWith(id + '-T')) errs.push(`type id 前缀错误：${t.id}`);
  if (!t.name || !String(t.name).trim()) errs.push(`${t.id || '?'} 缺 name`);
  if (!t.questionRule || !String(t.questionRule).trim()) errs.push(`${t.id || '?'} 缺 questionRule（疑似伪造题型）`);
  if (!Array.isArray(t.keywords) || t.keywords.filter((k) => String(k).trim()).length === 0) errs.push(`${t.id || '?'} 缺非空 keywords（疑似伪造题型）`);
  const nodeSet = new Set(m.nodes);
  for (const n of (t.nodeIds || [])) if (!nodeSet.has(n)) errs.push(`${t.id} nodeId 不在 map 节：${n}`);
  return errs;
}

// ---------- C 基线 ----------
{
  const ok = draft && dCounts.fields >= 2 && dCounts.ops >= 2 && dCounts.acceptance >= 3
    && Array.isArray(draft.fromProposals) && draft.fromProposals.includes('p209-v4-c5-p6')
    && draft.schema === 'p209/interop-v4/adoption-draft-v1';
  add('C0', ok ? 'PASS' : 'DRIFT', ok
    ? `draft.json：fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} fromProposals=[${draft.fromProposals.join(',')}]`
    : 'draft.json 字段或提案 id 不满足契约');
}

{
  const bySub = {};
  for (const id of registeredIds) bySub[sections[id].subject || id.split('-')[0]] = (bySub[sections[id].subject || id.split('-')[0]] || 0) + 1;
  const ok = registeredIds.length >= 58 && original58.length === 58
    && ['SX', 'WL', 'HX', 'SW'].every((s) => (bySub[s] || 0) >= { SX: 25, WL: 19, HX: 11, SW: 3 }[s]);
  add('C1', ok ? 'PASS' : 'DRIFT', `types.sections=${registeredIds.length}（基线 58：SX25/WL19/HX11/SW3）；当前学科分布=${JSON.stringify(bySub)}；原 58 键保留=${original58.length === 58}`);
}

{
  const mapOk = mapIds.length === 158 && JSON.stringify(mapBySub) === JSON.stringify({ SX: 25, WL: 19, HX: 11, SW: 19, YW: 43, YY: 41 });
  const addOpsOk = draftAddIds.length === 100 && new Set(draftAddIds).size === 100
    && draftAddIds.every((id) => mapSec.has(id));
  const missingSubset = missingNow.every((id) => draftMissingSet.has(id));
  add('C2', mapOk && addOpsOk && missingSubset ? 'PASS' : 'DRIFT',
    `map.json 节=${mapIds.length}（${JSON.stringify(mapBySub)}）；draft add ops=${draftAddIds.length} 且全部命中 map；当前未登记=${missingNow.length}（基线 100，采纳后递减；集合外新增缺失=${missingNow.filter((id) => !draftMissingSet.has(id)).length}）`);
}

{
  const errs = [];
  const seenType = new Set();
  let skeleton = 0;
  for (const id of registeredIds) {
    const def = sections[id];
    const m = mapSec.get(id);
    if (!m) { errs.push(`${id} 不在 map`); continue; }
    if (def.subject !== m.subject) errs.push(`${id} 学科 ${def.subject}≠${m.subject}`);
    const list = Array.isArray(def.types) ? def.types : [];
    const isSkel = def.registrationStatus === 'skeleton';
    if (isSkel) { skeleton++; if (list.length) errs.push(`骨架节 ${id} types 必须为空`); continue; }
    if (!list.length) { errs.push(`${id} 无题型且非 skeleton`); continue; }
    for (const t of list) {
      if (seenType.has(t.id)) errs.push(`题型 id 重复：${t.id}`);
      seenType.add(t.id);
      for (const e of validateType(id, t, m)) errs.push(e);
    }
  }
  add('C3', errs.length === 0 ? 'PASS' : 'FAIL', errs.length
    ? `已登记节校验问题 ${errs.length}：${errs.slice(0, 5).join('；')}`
    : `全部已登记节合法：${registeredIds.length - skeleton} 个题型节、${skeleton} 个 skeleton；type id 唯一、nodeIds⊆map 节点、学科一致`);
}

{
  const errs = [];
  const aliases = typesR.value.sectionAliases || {};
  for (const [src, map1] of Object.entries(aliases)) {
    for (const [key, rule] of Object.entries(map1 || {})) {
      const targets = [rule.secId, rule.defaultSecId, ...(rule.routes || []).map((r) => r.secId)].filter(Boolean);
      for (const t of targets) if (!sections[t]) errs.push(`sectionAliases ${src}「${key}」→未登记 ${t}`);
    }
  }
  for (const [itemId, ov] of Object.entries(typesR.value.itemOverrides || {})) {
    if (ov?.secId && !sections[ov.secId]) errs.push(`itemOverrides ${itemId}→未登记 ${ov.secId}`);
  }
  add('C4', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? errs.slice(0, 5).join('；') : 'sectionAliases/itemOverrides 目标全部指向已登记节（基线无悬空）');
}

{
  const hasHardFail = relText && relText.includes("没有题型定义");
  const hasGuard = relText && relText.includes("registrationStatus === 'skeleton'");
  add('C5', relText && hasHardFail ? 'PASS' : 'DRIFT',
    hasGuard ? 'build-relations.mjs 已含 skeleton 守卫（草案 G1 已被采纳，D3 复核）' : 'build-relations.mjs L61 仍为「每节必须有题型」硬失败、尚无 skeleton 守卫（修前基线，采纳骨架前必须先合入生成器改动）');
}

// ---------- D 采纳态 ----------
const adoptedNew = draftAddIds.filter((id) => sections[id]);
const adopted = adoptedNew.length > 0;
const skeletonNow = adoptedNew.filter((id) => sections[id]?.registrationStatus === 'skeleton' && !(sections[id].types || []).length);
const filledNow = adoptedNew.filter((id) => {
  const d = sections[id];
  return d && d.registrationStatus === 'registered' && Array.isArray(d.types) && d.types.length > 0;
});

{
  if (!adopted) add('D1', 'PENDING', '100 个骨架 add op 均未应用：types.sections 仍为 58 键（SW16/YW43/YY41 缺失）');
  else if (adoptedNew.length === 100) add('D1', 'PASS', `100 个缺失节全部登记：skeleton=${skeletonNow.length}、registered=${filledNow.length}（其余为形状异常，见 D2）`);
  else add('D1', 'FAIL', `仅登记 ${adoptedNew.length}/100 节：${adoptedNew.slice(0, 8).join(',')}${adoptedNew.length > 8 ? '…' : ''}；部分登记须同时满足 D2/D3，不得停在半截`);
}

{
  if (!adopted) add('D2', 'PENDING', '未采纳，「不得伪造题型」检查待执行（骨架必须 types=[] 且来源指针可定位；填题型须对齐现盘 schema：id 前缀/name/questionRule/非空 keywords/nodeIds⊆map）');
  else {
    const errs = [];
    for (const id of adoptedNew) {
      const def = sections[id];
      const m = mapSec.get(id);
      if (!m) { errs.push(`${id} 不在 map`); continue; }
      if (def.subject !== m.subject || def.title !== m.title) errs.push(`${id} 学科/标题与 map 不一致（不得自造标题）`);
      const list = Array.isArray(def.types) ? def.types : null;
      if (!list) { errs.push(`${id} types 必须为数组`); continue; }
      if (def.registrationStatus === 'skeleton') {
        if (list.length) errs.push(`骨架节 ${id} 不得预填题型（伪造风险）`);
        if (!def.skeletonSource?.pointer || !String(def.skeletonSource.pointer).includes('/sections/')) errs.push(`${id} 缺 skeletonSource.pointer`);
      } else if (def.registrationStatus === 'registered' || list.length) {
        if (def.registrationStatus !== 'registered') errs.push(`${id} 有题型但 registrationStatus 不是 registered`);
        if (!list.length) errs.push(`${id} registered 但 types 为空`);
        const seen = new Set();
        for (const t of list) {
          for (const e of validateType(id, t, m)) errs.push(e);
          if (t.id) seen.add(t.id);
        }
      } else {
        errs.push(`${id} 既非 skeleton 也无题型（状态不明）`);
      }
    }
    add('D2', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? `新增节题型/来源问题 ${errs.length}：${errs.slice(0, 6).join('；')}` : `100 个新键形状合法：${skeletonNow.length} 个空骨架（带 map 指针）、${filledNow.length} 个已填真实题型`);
  }
}

{
  if (!adopted) add('D3', 'PENDING', '生成器 skeleton 守卫（L60-71 豁免、L182 纯骨架学科过滤、L412 日志）待 P-207 合入；未合入前重跑 build-relations 会在 L61 exit 1 或使 YW/YY 89 题涌入 unmapped');
  else {
    const g1 = relText.includes("registrationStatus === 'skeleton'");
    const g2 = relText.includes('activeSubjectCodes');
    const g3 = relText.includes('skeletonSecIds');
    if (g1 && g2 && g3) add('D3', 'PASS', 'build-relations.mjs 三处守卫标记齐备：骨架零题型豁免、纯骨架学科题目管线过滤、骨架缺口日志');
    else add('D3', 'FAIL', `生成器配套不完整：L61 豁免=${g1}、题目管线过滤=${g2}、骨架日志=${g3}；缺项会导致 exit 1 或 unmapped 计数变化`);
  }
}

{
  if (!adopted) add('D4', 'PENDING', '原 58 节零回归检查待采纳后复核（基线 C3/C4 已 PASS）');
  else {
    const errs = [];
    for (const id of original58) {
      const def = sections[id];
      const m = mapSec.get(id);
      if (!def) { errs.push(`${id} 被删除`); continue; }
      if (!m) { errs.push(`${id} map 丢失`); continue; }
      if (def.subject !== m.subject) errs.push(`${id} 学科被改`);
      if (!(def.types || []).length) errs.push(`${id} 题型被清空`);
      for (const t of (def.types || [])) for (const e of validateType(id, t, m)) errs.push(e);
    }
    add('D4', errs.length === 0 ? 'PASS' : 'FAIL', errs.length ? errs.slice(0, 5).join('；') : `原 58 节键、学科、题型与节点子集全部保持合法`);
  }
}

{
  if (!resR.value?.items) { add('D5', 'FAIL', '资源地图不可读，无法核对引用收敛'); }
  else if (!adopted) {
    const unreg = resR.value.items.filter((it) => !sections[String(it.sectionId || '')]);
    const byP = {};
    for (const it of unreg) { const p = String(it.sectionId || '?').split('-')[0]; byP[p] = (byP[p] || 0) + 1; }
    add('D5', 'PENDING', `资源引用未登记基线=${unreg.length} 条（${JSON.stringify(byP)}；含 WL-2-5 两条，归 p402）；骨架登记后应降至 2 条 WL-2-5，p402 也采纳后为 0`);
  } else {
    const unreg = resR.value.items.filter((it) => !sections[String(it.sectionId || '')]);
    const bad = unreg.filter((it) => it.sectionId !== 'WL-2-5');
    add('D5', bad.length === 0 ? 'PASS' : 'FAIL',
      bad.length === 0
        ? `资源未登记引用降至 ${unreg.length} 条，剩余均为 WL-2-5（待 p402 修正为 WL-3-5）；本草案范围收敛完成`
        : `仍有 ${bad.length} 条引用落在非 WL-2-5 未登记节：${[...new Set(bad.map((it) => it.sectionId))].slice(0, 8).join(',')}`);
  }
}

{
  if (!adopted) add('D6', 'PENDING', 'Phase B 题型填充完成态待 P-402：100 节全部 registered 且每节 ≥1 合法 type、skeleton=0 后才可 PASS');
  else if (adoptedNew.length < 100) add('D6', 'PENDING', `登记进行中（${adoptedNew.length}/100），题型填充尚未开始计完成`);
  else if (skeletonNow.length > 0) add('D6', 'PENDING', `结构骨架已就位（${skeletonNow.length} 节空 types）；Phase B 待 P-402 补真实题型并转 registered，当前不得报完成`);
  else if (filledNow.length === 100) add('D6', 'PASS', '100 节全部 registered 且各有 ≥1 个结构合法、questionRule/keywords 齐备且 nodeIds 合法的题型；仍以 P-402 内容准入与 build-relations exit 0 为最终准');
  else add('D6', 'FAIL', `状态异常：skeleton=${skeletonNow.length} registered=${filledNow.length}，存在既非空骨架也非完整题型的节（见 D2）`);
}

// ---------- 汇总 ----------
const passed = checks.filter((c) => c.state === 'PASS').length;
const total = checks.length;
let state;
if (driftReasons.length) state = 'DRIFT';
else {
  const adoption = checks.filter((c) => ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'].includes(c.id));
  const hasFail = adoption.some((c) => c.state === 'FAIL');
  const allPass = adoption.every((c) => c.state === 'PASS');
  const allPending = adoption.every((c) => c.state === 'PENDING');
  if (hasFail) state = 'PARTIAL';
  else if (allPass) state = 'PASS';
  else if (allPending) state = 'PENDING';
  else state = 'PARTIAL';
}

out(`P209_V4_DRAFT_OK ${DRAFT_ID} fields=${dCounts.fields} ops=${dCounts.ops} acceptance=${dCounts.acceptance} state=${state}`);
out(`[BASELINE] types=58（SX25/WL19/HX11/SW3）；map=158（SX25/WL19/HX11/SW19/YW43/YY41）；缺 100=SW16/YW43/YY41；资源未登记 120 条/95 个不同节（SW25/YW55/YY38/WL2）；9 个 SW 实验节在 map 不在 types；YW/YY 题库 89 题无 secId`);
if (driftReasons.length) for (const r of driftReasons) out(`[DRIFT] ${r}`);
for (const c of checks) out(`[${c.id}] ${c.state} ${c.evidence}`);
out(`P209_V4_DRAFT ${DRAFT_ID} ${state} ${passed}/${total} checks`);

process.stdout.write(lines.join('\n') + '\n');
process.exit(state === 'PENDING' || state === 'PASS' ? 0 : 2);
