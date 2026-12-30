#!/usr/bin/env node
/* check-relations.mjs — 学习关系索引闸门（P3）
 * 校验 refs 可定位、无跨科、无空 id、无重复挂载、无静默丢弃；输出覆盖率报告，未命中不阻断但悬空引用阻断。 */
import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const CONTENT = path.join(WB, 'content');
const LEARNING = path.join(CONTENT, 'learning');
const read = (p) => fs.readFileSync(p, 'utf8');
const readJson = (p) => JSON.parse(read(p));
const toArray = (v) => (Array.isArray(v) ? v : []);

const results = [];
const ok = (name, cond, detail = '') => results.push({ name, pass: !!cond, detail });
const failDetails = [];
const check = (name, cond, detail = '') => { ok(name, cond, detail); if (!cond) failDetails.push(name + (detail ? '：' + detail : '')); };

const types = readJson(path.join(LEARNING, 'types.json'));
const labs = readJson(path.join(LEARNING, 'section-labs.json'));
const qmap = readJson(path.join(LEARNING, 'question-map.json'));
const ncard = readJson(path.join(LEARNING, 'node-card.json'));
const map = readJson(path.join(CONTENT, 'knowledge', 'map.json'));
const cardIndex = readJson(path.join(CONTENT, 'knowledge', 'card-index.json'));
const manifest = readJson(path.join(CONTENT, 'quiz', 'manifest.json'));

const sections = {};
for (const sub of toArray(map.subjects)) for (const ch of toArray(sub.chapters)) for (const sec of toArray(ch.sections)) {
  if (sec && sec.id) sections[sec.id] = { sec, sub, ch };
}
const cardsById = new Map(toArray(cardIndex.cards).map((c) => [c.id, c]));
const typeById = {};
for (const sid of Object.keys(types.sections || {})) for (const t of toArray(types.sections[sid].types)) typeById[t.id] = { t, sid, subject: types.sections[sid].subject };

const bankCache = new Map();
function bank(source, subject) {
  const key = source + '|' + subject;
  if (bankCache.has(key)) return bankCache.get(key);
  const file = path.join(CONTENT, 'quiz', 'banks', `${source}-${subject}.json`);
  let mapItems = null;
  if (fs.existsSync(file)) {
    const raw = readJson(file);
    mapItems = new Map(toArray(raw.items || raw).map((x) => [x.id, x]));
  }
  bankCache.set(key, mapItems);
  return mapItems;
}

const entries = toArray(qmap.entries);
const entryById = new Map();
const dupIds = [];
for (const e of entries) {
  if (entryById.has(e.id)) dupIds.push(e.id);
  entryById.set(e.id, e);
}
check('无空 id 与重复挂载', dupIds.length === 0 && entries.every((e) => e.id && e.secId && e.typeId && e.level), dupIds.length ? '重复：' + dupIds.join('、') : `${entries.length} 条`);

/* ---------- D-03：按准入状态判定（active 必挂载；坏题允许隔离；未知状态报错） ---------- */
const admission = readJson(path.join(LEARNING, 'admission-status.json'));
const ADM_STATUSES = toArray(admission.enum);
const ADM_ALLOWED = ADM_STATUSES.length ? ADM_STATUSES : ['active', 'needs-repair', 'quarantined'];
const ADM = admission.statuses || {};
function admissionVerdict(list, statuses, allowed, mountedIds) {
  const issues = [], activeMissing = [], isolated = [], badMounted = [];
  const seen = new Set();
  for (const e of toArray(list)) {
    const rec = statuses[e.id];
    const st = rec && rec.status;
    if (!allowed.includes(st)) { issues.push(`${e.id}:${st || '缺状态'}`); continue; }
    seen.add(e.id);
    if (st === 'active') { if (!mountedIds.has(e.id)) activeMissing.push(e.id); }
    else if (mountedIds.has(e.id)) badMounted.push(e.id);
    else isolated.push(e.id);
  }
  for (const [id, rec] of Object.entries(statuses || {})) {
    if (!allowed.includes(rec && rec.status)) issues.push(`${id}:${rec && rec.status}`);
  }
  return { ok: issues.length === 0 && activeMissing.length === 0, issues, activeMissing, isolated, badMounted };
}
const mountedIds = new Set(entries.map((e) => e.id));
const admMain = admissionVerdict(entries, ADM, ADM_ALLOWED, mountedIds);
const admBy = (st) => Object.entries(ADM).filter(([, r]) => r && r.status === st).length;
const isolatedBy = (st) => admMain.isolated.filter((id) => ADM[id] && ADM[id].status === st).length;
const mountedBad = (st) => admMain.badMounted.filter((id) => ADM[id] && ADM[id].status === st).length;
check('准入状态合法且 active 必挂载', admMain.ok, admMain.ok ? `active ${admBy('active')}/${admBy('active')} 已挂载；total ${Object.keys(ADM).length}` : [...admMain.issues, ...admMain.activeMissing.map((id) => `active 缺挂载 ${id}`)].slice(0, 5).join('；'));
check('坏题隔离不逼红并打印清单', admMain.issues.length === 0, admMain.issues.length ? admMain.issues.slice(0, 5).join('；') : `needs-repair ${admBy('needs-repair')}（挂载 ${mountedBad('needs-repair')} / 隔离 ${isolatedBy('needs-repair')}）· quarantined ${admBy('quarantined')}（挂载 ${mountedBad('quarantined')} / 隔离 ${isolatedBy('quarantined')}）· 隔离清单：${admMain.isolated.slice(0, 8).join('、') || '无'}`);
const fitList = [{ id: 'A' }, { id: 'B' }, { id: 'C' }];
const fitAdm = { A: { status: 'active' }, B: { status: 'needs-repair' }, C: { status: 'quarantined' } };
const fitIso = admissionVerdict(fitList, fitAdm, ADM_ALLOWED, new Set(['A', 'B']));
const fitMiss = admissionVerdict(fitList, fitAdm, ADM_ALLOWED, new Set(['B', 'C']));
const fitRepair = admissionVerdict(fitList, { A: { status: 'active' }, B: { status: 'active' }, C: { status: 'quarantined' } }, ADM_ALLOWED, new Set(['A', 'C']));
const fitUnknown = admissionVerdict(fitList, { A: { status: 'active' }, B: { status: 'weird' }, C: { status: 'quarantined' } }, ADM_ALLOWED, new Set(['A', 'C']));
check('准入状态夹具：active 缺挂载 FAIL / 坏题隔离 PASS / 修复后 active 复检 / 未知状态 FAIL', fitIso.ok && fitIso.isolated.join() === 'C' && fitIso.badMounted.join() === 'B' && !fitMiss.ok && fitMiss.activeMissing.join() === 'A' && !fitRepair.ok && fitRepair.activeMissing.join() === 'B' && !fitUnknown.ok, `隔离 PASS、缺挂载 FAIL、修复转 active 缺挂载 FAIL、未知状态 FAIL`);

const dangling = [];
const crossSubject = [];
const badLevel = [];
for (const e of entries) {
  const sec = sections[e.secId];
  if (!sec) { dangling.push(`节 ${e.secId}`); continue; }
  const t = typeById[e.typeId];
  if (!t) dangling.push(`题型 ${e.typeId}`);
  else if (t.sid !== e.secId) crossSubject.push(`${e.id} type ${e.typeId}∉${e.secId}`);
  if (e.subject !== sec.sub.code) crossSubject.push(`${e.id} subject ${e.subject}≠${sec.sub.code}`);
  const b = bank(e.source, e.subject);
  if (!b || !b.has(e.id)) dangling.push(`题 ${e.id} 不在 ${e.source}/${e.subject} 分片`);
  if (!['A', 'B', 'C'].includes(e.level)) badLevel.push(`${e.id}:${e.level}`);
  if (e.level === 'A' && !['textbook', 'textbook-b'].includes(e.source)) badLevel.push(`${e.id} A级来源 ${e.source}`);
  if (e.level === 'B' && e.source !== 'guide') badLevel.push(`${e.id} B级来源 ${e.source}`);
  if (e.level === 'C' && ['textbook', 'textbook-b', 'guide'].includes(e.source)) badLevel.push(`${e.id} C级来源 ${e.source}`);
}
check('挂题引用全部可定位', dangling.length === 0, dangling.length ? dangling.slice(0, 5).join('；') : `${entries.length} 条`);
check('无跨科引用', crossSubject.length === 0, crossSubject.length ? crossSubject.slice(0, 5).join('；') : '节/题型/学科一致');
check('挂接等级与来源一致', badLevel.length === 0, badLevel.length ? badLevel.slice(0, 5).join('；') : 'A=教材 / B=导引 / C=别称');

const nodeProblems = [];
const secNodeKeys = new Set(Object.keys(types.sections || {}));
let nodeTotal = 0, nodeWithCards = 0, linkCount = 0;
for (const secId of Object.keys(ncard.sections || {})) {
  if (!secNodeKeys.has(secId)) { nodeProblems.push(`node-card 多出节 ${secId}`); continue; }
  const rec = sections[secId];
  const validNodes = new Set(toArray(rec && rec.sec.nodes).map((n) => n && n.k));
  const outNodes = ncard.sections[secId].nodes || {};
  for (const node of validNodes) {
    if (!Array.isArray(outNodes[node])) { nodeProblems.push(`节点无数组：${secId}/${node}`); continue; }
    nodeTotal += 1;
    if (outNodes[node].length) { nodeWithCards += 1; linkCount += outNodes[node].length; }
  }
  for (const [node, ids] of Object.entries(outNodes)) {
    if (!validNodes.has(node)) nodeProblems.push(`节点不存在：${secId}/${node}`);
    for (const id of toArray(ids)) {
      const c = cardsById.get(id);
      if (!c) nodeProblems.push(`卡片不存在：${id}`);
      else if (c.subject !== rec.sub.name && c.subject !== rec.sub.code) nodeProblems.push(`卡片跨科：${secId}/${id}`);
    }
  }
}
for (const secId of secNodeKeys) if (!ncard.sections || !ncard.sections[secId]) nodeProblems.push(`node-card 缺节 ${secId}`);
check('节点→卡片引用有效且同科', nodeProblems.length === 0, nodeProblems.length ? nodeProblems.slice(0, 5).join('；') : `${nodeWithCards}/${nodeTotal} 节点有卡，${linkCount} 条`);

const labProblems = [];
for (const link of toArray(labs.links)) {
  const rec = sections[link.secId];
  if (!rec) { labProblems.push(`节不存在 ${link.secId}`); continue; }
  const nodes = new Set(toArray(rec.sec.nodes).map((n) => n && n.k));
  for (const n of toArray(link.nodeIds)) if (!nodes.has(n)) labProblems.push(`节点不存在 ${link.secId}/${n}`);
}
check('实验→节/节点映射无悬空引用', labProblems.length === 0, labProblems.length ? labProblems.slice(0, 5).join('；') : `${toArray(labs.links).length} 条`);

// 覆盖率与未命中清单
const pilotSubjects = [...new Set(Object.keys(types.sections || {}).map((sid) => types.sections[sid].subject))];
const examStats = { total: 0, mapped: 0, unmapped: 0 };
const silentDrop = [];
for (const subCode of pilotSubjects) {
  const examIds = [];
  for (const src of toArray(manifest.sources)) {
    if (!['exam'].includes(src.kind)) continue;
    const b = bank(src.id, subCode);
    if (b) for (const id of b.keys()) examIds.push(id);
  }
  const mappedIds = new Set(entries.filter((e) => e.subject === subCode && e.level === 'C').map((e) => e.id));
  const unmappedIds = new Set(toArray(qmap.unmapped).filter((u) => u.subject === subCode).map((u) => u.id));
  examStats.total += examIds.length;
  examStats.mapped += [...mappedIds].filter((id) => examIds.includes(id)).length;
  examStats.unmapped += [...unmappedIds].filter((id) => examIds.includes(id)).length;
  for (const id of examIds) if (!mappedIds.has(id) && !unmappedIds.has(id)) silentDrop.push(id);
  for (const id of unmappedIds) if (mappedIds.has(id)) silentDrop.push(`同时挂载与未命中 ${id}`);
}
check('高考题无静默丢弃（命中或进入 unmapped）', silentDrop.length === 0, silentDrop.length ? silentDrop.slice(0, 5).join('；') : `${examStats.total} 题：命中 ${examStats.mapped} / unmapped ${examStats.unmapped}`);

const bTextbookProblems = [];
let bTextbookCount = 0;
for (const [source, secMap] of Object.entries(types.sectionAliases || {})) {
  if (!['textbook', 'textbook-b'].includes(source)) continue;
  for (const subCode of pilotSubjects) {
    const b = bank(source, subCode);
    if (!b) continue;
    for (const item of b.values()) {
      const key = String(item.section || '').replace(/\s+/g, ' ').trim();
      if (!secMap[key]) continue;
      const pilot = Object.keys(types.sections).some((sid) => types.sections[sid].subject === subCode);
      if (!pilot) continue;
      const mapped = entryById.get(item.id);
      bTextbookCount += 1;
      if (!mapped || mapped.source !== source || mapped.level !== 'A') bTextbookProblems.push(item.id);
    }
  }
}
check('教材题按节全部挂载（A 级）', bTextbookProblems.length === 0, bTextbookProblems.length ? bTextbookProblems.slice(0, 5).join('；') : `试点教材题 ${bTextbookCount} 题全挂`);

// 分片与清单一致性
const indexManifest = fs.existsSync(path.join(APP, 'data', 'learning-index.js')) ? read(path.join(APP, 'data', 'learning-index.js')) : '';
const shardProblems = [];
const sandbox = { window: {} };
let manifestObj = null;
try {
  new Function('window', indexManifest)(sandbox.window);
  manifestObj = sandbox.window.WB_LEARNING_INDEX;
} catch (e) { shardProblems.push('learning-index.js 无法执行：' + e.message); }
if (!manifestObj || !manifestObj.subjects) shardProblems.push('learning-index.js 缺 WB_LEARNING_INDEX.subjects');
else {
  for (const subCode of pilotSubjects) {
    const meta = manifestObj.subjects[subCode];
    if (!meta) { shardProblems.push(`清单缺学科 ${subCode}`); continue; }
    const shardPath = path.join(APP, meta.file);
    if (!fs.existsSync(shardPath)) { shardProblems.push(`分片缺失 ${meta.file}`); continue; }
    const box = { window: {} };
    try { new Function('window', read(shardPath))(box.window); } catch (e) { shardProblems.push(`${meta.file} 无法执行：${e.message}`); continue; }
    const shard = box.window.WB_LEARNING_SHARDS && box.window.WB_LEARNING_SHARDS[subCode];
    if (!shard) { shardProblems.push(`分片缺 WB_LEARNING_SHARDS.${subCode}`); continue; }
    if (!shard.sections || !Object.keys(shard.sections).length) shardProblems.push(`分片 ${subCode} 无 sections`);
    if (toArray(shard.questions).length !== entries.filter((e) => e.subject === subCode).length) shardProblems.push(`分片 ${subCode} questions 数与 question-map 不一致`);
    for (const sid of Object.keys(shard.sections || {})) {
      if (!types.sections[sid]) shardProblems.push(`分片节未定义 ${sid}`);
      for (const t of toArray(shard.sections[sid].types)) {
        const actual = toArray(shard.questions).filter((q) => q.typeId === t.id).length;
        if (actual !== t.count || actual !== toArray(t.questionIds).length) shardProblems.push(`${t.id} count ${t.count}/${actual}`);
      }
    }
  }
}
check('学科分片与清单一致', shardProblems.length === 0, shardProblems.length ? shardProblems.slice(0, 5).join('；') : `${pilotSubjects.join('、')} 分片可执行且计数一致`);

const totals = qmap.counts || {};
const levelCounts = { A: entries.filter((e) => e.level === 'A').length, B: entries.filter((e) => e.level === 'B').length, C: entries.filter((e) => e.level === 'C').length };
check('报告计数自洽', totals.mapped === entries.length && totals.unmapped === toArray(qmap.unmapped).length && totals.byLevel && totals.byLevel.A === levelCounts.A && totals.byLevel.B === levelCounts.B && totals.byLevel.C === levelCounts.C, `A ${levelCounts.A} / B ${levelCounts.B} / C ${levelCounts.C} / unmapped ${toArray(qmap.unmapped).length}`);

const failed = results.filter((r) => !r.pass).length;
for (const r of results) console.log(`${r.pass ? 'PASS' : 'FAIL'} ${r.name}：${r.detail}`);
console.log(`覆盖率：节点有卡 ${nodeWithCards}/${nodeTotal}（${nodeTotal ? Math.round(nodeWithCards / nodeTotal * 100) : 0}%）· 教材题全挂 ${bTextbookCount} · 导引方法挂节 ${levelCounts.B} · 高考别名命中 ${examStats.mapped}/${examStats.total}（未命中 ${examStats.unmapped} 入 unmapped）· 实验挂节 ${toArray(labs.links).length}`);
console.log(failed ? `check-relations：FAIL ${failed}` : `check-relations：PASS ${results.length} 项`);
process.exit(failed ? 1 : 0);