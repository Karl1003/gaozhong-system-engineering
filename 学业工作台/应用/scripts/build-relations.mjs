/* build-relations.mjs — 学习关系索引确定性构建（只生成关系，不复制题目正文）
 * 输入（人工）：content/learning/types.json、section-labs.json
 * 输入（只读）：content/knowledge/{map,card-index,boards/*}.json、content/quiz/{manifest,banks/*}.json
 * 输出：content/learning/{question-map,node-card}.json
 *       data/learning-index.js（清单）＋ data/learning-index-<学科>.js（分片）
 * 规则：A=教材题按节自动挂载；B=导引按 methodNo 挂方法再挂节（标 B 待人工确认）；
 *       C=高考/其他按 knowledge 别名命中；未命中进 unmapped，不静默丢弃、不猜。
 */
import fs from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const CONTENT = path.join(WB, 'content');
const LEARNING = path.join(CONTENT, 'learning');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, obj) => fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
const normKey = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const normTitle = (s) => String(s || '').toLowerCase().replace(/[\s·・,，。.、:：;；()（）【】\[\]「」“”"'\-_/]/g, '');
const toArray = (v) => (Array.isArray(v) ? v : []);

const typesFile = readJson(path.join(LEARNING, 'types.json'));
const labsFile = fs.existsSync(path.join(LEARNING, 'section-labs.json')) ? readJson(path.join(LEARNING, 'section-labs.json')) : { links: [] };
const admissionFile = fs.existsSync(path.join(LEARNING, 'admission-status.json')) ? readJson(path.join(LEARNING, 'admission-status.json')) : { statuses: {} };
const admissionStatuses = admissionFile.statuses || {};
const ADMISSION_ENUM = new Set(['active', 'needs-repair', 'quarantined']);
const evAllTrue = (ev) => ev && ['readable', 'hasAnswer', 'hasSolution', 'attached'].every((k) => ev[k] === true);
const map = readJson(path.join(CONTENT, 'knowledge', 'map.json'));
const cardIndex = readJson(path.join(CONTENT, 'knowledge', 'card-index.json'));
const quizManifest = readJson(path.join(CONTENT, 'quiz', 'manifest.json'));
const cards = toArray(cardIndex.cards);

const errors = [];
const fail = (msg) => errors.push(msg);

const sectionIndex = {};
const subjectOfSection = {};
for (const sub of toArray(map.subjects)) {
  for (const ch of toArray(sub.chapters)) {
    for (const sec of toArray(ch.sections)) {
      if (!sec || !sec.id) continue;
      sectionIndex[sec.id] = { sec, sub, ch };
      subjectOfSection[sec.id] = sub.code;
    }
  }
}

const sections = typesFile.sections || {};
const sectionIds = Object.keys(sections).sort();
const subjectCodes = [...new Set(sectionIds.map((id) => sections[id].subject).filter(Boolean))].sort();
const typeById = {};
const sectionByAlias = {};

for (const secId of sectionIds) {
  const def = sections[secId];
  const rec = sectionIndex[secId];
  if (!rec) { fail(`types.json 节不存在：${secId}`); continue; }
  if (!def.subject || def.subject !== rec.sub.code) fail(`节 ${secId} 学科不符：${def.subject || '缺'} / ${rec.sub.code}`);
  const nodes = new Set(toArray(rec.sec.nodes).map((n) => n && n.k).filter(Boolean));
  const list = toArray(def.types);
  if (!list.length) fail(`节 ${secId} 没有题型定义`);
  const seenTypeIds = new Set();
  for (const t of list) {
    if (!t.id || !t.name) { fail(`节 ${secId} 题型缺 id/name`); continue; }
    if (seenTypeIds.has(t.id) || typeById[t.id]) fail(`题型 id 重复：${t.id}`);
    seenTypeIds.add(t.id);
    for (const nid of toArray(t.nodeIds)) if (!nodes.has(nid)) fail(`题型 ${t.id} 引用不存在节点：${secId} / ${nid}`);
    typeById[t.id] = { type: t, secId, subject: def.subject };
  }
  sectionByAlias[secId] = def;
}

for (const [source, secMap] of Object.entries(typesFile.sectionAliases || {})) {
  for (const [key, rule] of Object.entries(secMap || {})) {
    const targets = [];
    if (rule.secId) targets.push(rule.secId);
    if (rule.defaultSecId) targets.push(rule.defaultSecId);
    for (const r of toArray(rule.routes)) targets.push(r.secId);
    for (const target of targets) if (!sections[target]) fail(`sectionAliases ${source}「${key}」指向未定义节：${target}`);
  }
}

const itemOverrides = typesFile.itemOverrides || {};
for (const [itemId, ov] of Object.entries(itemOverrides)) {
  if (!ov || !ov.secId || !sections[ov.secId]) fail(`itemOverrides ${itemId} 指向未定义节：${ov && ov.secId}`);
  else if (ov.typeId && (!typeById[ov.typeId] || typeById[ov.typeId].secId !== ov.secId)) fail(`itemOverrides ${itemId} 的 typeId 不属于 ${ov.secId}：${ov.typeId}`);
}

const aliasRules = {};
for (const subCode of subjectCodes) {
  aliasRules[subCode] = toArray((typesFile.aliases || {})[subCode]).map((a, i) => {
    if (!a.pattern || !a.secId || !a.typeId) fail(`aliases ${subCode}[${i}] 缺 pattern/secId/typeId`);
    if (!typeById[a.typeId]) fail(`aliases ${subCode}[${i}] typeId 未定义：${a.typeId}`);
    else if (typeById[a.typeId].secId !== a.secId) fail(`aliases ${subCode}[${i}] secId 与 typeId 所属节不一致`);
    return { ...a, re: new RegExp(a.pattern) };
  });
}

function chooseType(secId, text) {
  const def = sections[secId];
  if (!def) return null;
  const order = toArray(def.matchOrder).length ? def.matchOrder : toArray(def.types).map((t) => t.id);
  for (const typeId of order) {
    const t = typeById[typeId];
    if (!t || t.secId !== secId) continue;
    const hit = toArray(t.type.keywords).find((kw) => { try { return new RegExp(kw).test(text); } catch (e) { return text.includes(kw); } });
    if (hit) return { typeId, matched: true, keyword: hit };
  }
  const first = toArray(def.types)[0];
  return first ? { typeId: first.id, matched: false, keyword: '' } : null;
}

function routeTextbookB(aliasRule, text) {
  for (const route of toArray(aliasRule.routes)) {
    const hit = toArray(route.keywords).find((kw) => text.includes(kw));
    if (hit) return { secId: route.secId, keyword: hit, note: route.note || '' };
  }
  return { secId: aliasRule.defaultSecId, keyword: '', note: aliasRule.note || '' };
}

const entries = [];
const entryById = {};
const unmapped = [];
let skippedOutOfScope = 0;

function addEntry(entry) {
  if (!sections[entry.secId]) { skippedOutOfScope += 1; return; }
  if (!typeById[entry.typeId] || typeById[entry.typeId].secId !== entry.secId) {
    fail(`题目 ${entry.id} 的 typeId ${entry.typeId} 不属于 ${entry.secId}`);
    return;
  }
  if (entryById[entry.id]) {
    fail(`题目重复挂载：${entry.id}（${entryById[entry.id].secId} / ${entry.secId}）`);
    return;
  }
  const clean = { id: entry.id, source: entry.source, subject: entry.subject, secId: entry.secId, typeId: entry.typeId, level: entry.level, reason: entry.reason };
  if (entry.knowledge) clean.knowledge = entry.knowledge;
  const adm = admissionStatuses[entry.id];
  if (adm && adm.status !== undefined) {
    if (!ADMISSION_ENUM.has(adm.status)) fail(`准入状态非法：${entry.id} status=${JSON.stringify(adm.status)}`);
    else {
      const st = adm.status;
      const reason = typeof adm.statusReason === 'string' ? adm.statusReason.trim() : '';
      const updated = typeof adm.statusUpdatedAt === 'string' ? adm.statusUpdatedAt.trim() : '';
      if (!reason) fail(`准入状态缺 statusReason：${entry.id}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(updated)) fail(`准入状态 statusUpdatedAt 非 YYYY-MM-DD：${entry.id}`);
      if (st === 'active') {
        const ev = adm.statusEvidence || {};
        if (!['readable', 'hasAnswer', 'hasSolution', 'attached'].every((k) => ev[k] === true)) fail(`active 缺 statusEvidence 四键全真：${entry.id}`);
        else if ((toArray(adm.statusDefects).length) || adm.statusQuarantineRef) fail(`active 不得携带 defects/quarantineRef：${entry.id}`);
        else { clean.status = 'active'; clean.statusReason = reason; clean.statusUpdatedAt = updated; clean.statusEvidence = { readable: true, hasAnswer: true, hasSolution: true, attached: true }; }
      } else if (st === 'needs-repair') {
        if (!toArray(adm.statusDefects).length) fail(`needs-repair 缺非空 statusDefects：${entry.id}`);
        else if (evAllTrue(adm.statusEvidence)) fail(`needs-repair 与 statusEvidence 四键全真相矛盾：${entry.id}`);
        else { clean.status = 'needs-repair'; clean.statusReason = reason; clean.statusUpdatedAt = updated; clean.statusDefects = toArray(adm.statusDefects); }
      } else if (st === 'quarantined') {
        const ref = typeof adm.statusQuarantineRef === 'string' ? adm.statusQuarantineRef.trim() : '';
        if (!ref) fail(`quarantined 缺 statusQuarantineRef：${entry.id}`);
        else if (evAllTrue(adm.statusEvidence)) fail(`quarantined 与 statusEvidence 四键全真相矛盾：${entry.id}`);
        else { clean.status = 'quarantined'; clean.statusReason = reason; clean.statusUpdatedAt = updated; clean.statusQuarantineRef = ref; }
      }
    }
  }
  entryById[entry.id] = clean;
  entries.push(clean);
}

const bankCache = new Map();
function bankFor(source, subject) {
  const key = source + '|' + subject;
  if (bankCache.has(key)) return bankCache.get(key);
  const file = path.join(CONTENT, 'quiz', 'banks', `${source}-${subject}.json`);
  let out = null;
  if (fs.existsSync(file)) {
    const raw = readJson(file);
    out = toArray(raw.items || raw);
  }
  bankCache.set(key, out);
  return out;
}

for (const subCode of subjectCodes) {
  const sourceIds = toArray(quizManifest.sources).map((s) => s.id);
  for (const sourceId of sourceIds) {
    const items = bankFor(sourceId, subCode);
    if (!items) continue;
    if (sourceId === 'textbook' || sourceId === 'textbook-b') {
      const aliasMap = (typesFile.sectionAliases || {})[sourceId] || {};
      for (const item of items) {
        if (!item || !item.id) { fail(`${sourceId}/${subCode} 存在缺 id 题目`); continue; }
        const key = normKey(item.section);
        const stemText = String(item.stem || '');
        const text = [stemText, item.type, item.block].join(' ');
        const override = itemOverrides[item.id];
        if (override) {
          const pick = override.typeId ? { typeId: override.typeId, matched: true, keyword: '人工覆盖' } : chooseType(override.secId, text);
          if (pick) addEntry({
            id: item.id, source: sourceId, subject: subCode, secId: override.secId, typeId: pick.typeId, level: 'A',
            knowledge: item.knowledge || '',
            reason: `人工覆盖：${override.note || (key + ' → ' + override.secId)}；题型「${typeById[pick.typeId].type.name}」`
          });
          continue;
        }
        const aliasRule = aliasMap[key];
        if (!aliasRule) continue;
        let secId = '';
        let routeNote = '';
        if (aliasRule.secId) {
          secId = aliasRule.secId;
        } else {
          const routed = routeTextbookB(aliasRule, stemText);
          secId = routed.secId;
          routeNote = routed.keyword ? `${sourceId === 'textbook' ? 'A' : 'B'} 版合节，按关键词「${routed.keyword}」分流` : `${sourceId === 'textbook' ? 'A' : 'B'} 版合节，按默认节归属`;
        }
        if (!sections[secId]) { skippedOutOfScope += 1; continue; }
        const pick = chooseType(secId, text);
        if (!pick) continue;
        addEntry({
          id: item.id, source: sourceId, subject: subCode, secId, typeId: pick.typeId, level: 'A',
          knowledge: item.knowledge || '',
          reason: `${sourceId}「${key}」→ ${secId}（${routeNote || '节标题直接命中'}）；题型「${typeById[pick.typeId].type.name}」（${pick.matched ? '关键词 ' + pick.keyword : '默认归型'}）`
        });
      }
      continue;
    }
    if (sourceId === 'guide') {
      for (const item of items) {
        if (!item || !item.id) { fail(`guide/${subCode} 存在缺 id 题目`); continue; }
        const methodNo = String(item.methodNo || '').trim();
        if (!methodNo) continue;
        const hits = sectionIds.filter((sid) => sections[sid].subject === subCode).flatMap((sid) => toArray(sections[sid].types)
          .filter((t) => toArray(t.methodRefs).includes(methodNo))
          .map((t) => ({ sid, tid: t.id, name: t.name })));
        if (!hits.length) continue;
        if (hits.length > 1) { fail(`导引方法 ${methodNo} 同时映射多个题型：${hits.map((h) => h.tid).join('、')}`); continue; }
        const hit = hits[0];
        addEntry({
          id: item.id, source: sourceId, subject: subCode, secId: hit.sid, typeId: hit.tid, level: 'B',
          knowledge: item.knowledge || '',
          reason: `guide 方法 ${methodNo} ${item.methodName || ''} → ${hit.tid}（方法挂节，待人工确认）`
        });
      }
      continue;
    }
    const rules = aliasRules[subCode] || [];
    for (const item of items) {
      if (!item || !item.id) { fail(`${sourceId}/${subCode} 存在缺 id 题目`); continue; }
      const knowledge = String(item.knowledge || '');
      const hit = rules.find((r) => r.re.test(knowledge));
      if (hit) {
        addEntry({
          id: item.id, source: sourceId, subject: subCode, secId: hit.secId, typeId: hit.typeId, level: 'C',
          knowledge,
          reason: `knowledge「${knowledge}」命中别名「${hit.pattern}」→ ${hit.typeId}（C 级，先试点待确认）`
        });
      } else {
        unmapped.push({ id: item.id, source: sourceId, subject: subCode, knowledge, reason: 'knowledge 未命中别名表' });
      }
    }
  }
}

entries.sort((a, b) => (a.subject + '|' + a.secId + '|' + a.typeId + '|' + a.source + '|' + a.id).localeCompare(b.subject + '|' + b.secId + '|' + b.typeId + '|' + b.source + '|' + b.id));
unmapped.sort((a, b) => (a.subject + '|' + a.source + '|' + a.id).localeCompare(b.subject + '|' + b.source + '|' + b.id));

const nodeCards = {};
const nodeCardStats = { nodes: 0, withCards: 0, empty: 0, cardLinks: 0 };
const cardMap = new Map(cards.map((c) => [c.id, c]));
for (const secId of sectionIds) {
  const def = sections[secId];
  const rec = sectionIndex[secId];
  if (!rec) continue;
  const overrides = ((typesFile.nodeCardOverrides || {})[secId]) || {};
  const subjectCards = cards.filter((c) => c && (c.subject === rec.sub.name || c.subject === rec.sub.code));
  const nodesOut = {};
  for (const node of toArray(rec.sec.nodes)) {
    const nid = node && node.k;
    if (!nid) continue;
    const picked = [];
    const add = (id) => {
      const c = cardMap.get(id);
      if (!c) { fail(`nodeCardOverrides ${secId}/${nid} 卡片不存在：${id}`); return; }
      if (c.subject !== rec.sub.name && c.subject !== rec.sub.code) fail(`nodeCardOverrides ${secId}/${nid} 卡片跨科：${id}`);
      if (!picked.includes(id)) picked.push(id);
    };
    if (Array.isArray(overrides[nid])) {
      overrides[nid].forEach(add);
    } else {
      const nn = normTitle(nid);
      for (const c of subjectCards) {
        const ct = normTitle(c.title);
        if (!ct || ct.length < 2) continue;
        const exact = ct === nn;
        const contained = nn.length >= 3 && ct.includes(nn);
        const reverse = ct.length >= 3 && nn.includes(ct);
        if (exact || contained || reverse) picked.push(c.id);
      }
      picked.sort();
    }
    nodesOut[nid] = picked;
    nodeCardStats.nodes += 1;
    if (picked.length) { nodeCardStats.withCards += 1; nodeCardStats.cardLinks += picked.length; }
    else nodeCardStats.empty += 1;
  }
  nodeCards[secId] = { subject: def.subject, nodes: nodesOut };
}

const labsBySec = {};
for (const link of toArray(labsFile.links)) {
  if (!link || !link.secId || !link.labId) { fail('section-labs.json 链接缺 secId/labId'); continue; }
  const rec = sectionIndex[link.secId];
  if (!rec) { fail(`section-labs.json 节不存在：${link.secId}`); continue; }
  const nodes = new Set(toArray(rec.sec.nodes).map((n) => n && n.k));
  for (const nid of toArray(link.nodeIds)) if (!nodes.has(nid)) fail(`section-labs.json 节点不存在：${link.secId}/${nid}`);
  (labsBySec[link.secId] = labsBySec[link.secId] || []).push({ id: link.labId, nodeIds: toArray(link.nodeIds), note: link.note || '' });
}

if (errors.length) {
  console.error('build-relations 失败：');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}

const questionsBySec = {};
const questionsByType = {};
for (const e of entries) {
  (questionsBySec[e.secId] = questionsBySec[e.secId] || []).push(e.id);
  (questionsByType[e.typeId] = questionsByType[e.typeId] || []).push(e.id);
}

const questionMapOut = {
  schema: 'learning/question-map/v1',
  note: '由 scripts/build-relations.mjs 确定性生成，勿手改；人工覆盖请改 content/learning/types.json。',
  counts: {
    mapped: entries.length,
    byLevel: { A: entries.filter((e) => e.level === 'A').length, B: entries.filter((e) => e.level === 'B').length, C: entries.filter((e) => e.level === 'C').length },
    byStatus: {
      active: entries.filter((e) => e.status === 'active').length,
      'needs-repair': entries.filter((e) => e.status === 'needs-repair').length,
      quarantined: entries.filter((e) => e.status === 'quarantined').length,
      unmarked: entries.filter((e) => !e.status).length
    },
    unmapped: unmapped.length,
    bySection: Object.fromEntries(sectionIds.map((id) => [id, (questionsBySec[id] || []).length]))
  },
  entries,
  unmapped
};

const nodeCardOut = {
  schema: 'learning/node-card/v1',
  note: '由 scripts/build-relations.mjs 生成；节内卡，无卡节点保留空数组，不硬凑。',
  counts: nodeCardStats,
  sections: nodeCards
};

const manifest = {
  schema: 'learning/index-manifest/v1',
  note: '由 scripts/build-relations.mjs 生成；按学科分片，页面按需取分片。',
  subjects: {}
};
for (const subCode of subjectCodes) {
  const subSections = {};
  for (const secId of sectionIds.filter((id) => sections[id].subject === subCode)) {
    const def = sections[secId];
    subSections[secId] = {
      title: def.title || sectionIndex[secId].sec.title || secId,
      matchOrder: toArray(def.matchOrder).length ? def.matchOrder : toArray(def.types).map((t) => t.id),
      types: toArray(def.types).map((t) => ({
        id: t.id, name: t.name, nodeIds: toArray(t.nodeIds), methodRefs: toArray(t.methodRefs),
        questionRule: t.questionRule || '', count: (questionsByType[t.id] || []).length,
        questionIds: (questionsByType[t.id] || []).slice()
      })),
      nodeCards: (nodeCards[secId] && nodeCards[secId].nodes) || {},
      labs: labsBySec[secId] || []
    };
  }
  const subEntries = entries.filter((e) => e.subject === subCode);
  const subUnmapped = unmapped.filter((u) => u.subject === subCode);
  const file = `data/learning-index-${subCode}.js`;
  const shard = {
    schema: 'learning/index/v1',
    subject: subCode,
    generatedBy: 'scripts/build-relations.mjs',
    sections: subSections,
    questions: subEntries,
    unmapped: subUnmapped,
    counts: {
      sections: Object.keys(subSections).length,
      types: Object.values(subSections).reduce((n, s) => n + s.types.length, 0),
      questions: subEntries.length,
      mapped: subEntries.length,
      unmapped: subUnmapped.length
    }
  };
  const shardText = '/* 由 scripts/build-relations.mjs 生成，勿手改 */\nwindow.WB_LEARNING_SHARDS = window.WB_LEARNING_SHARDS || {};\nwindow.WB_LEARNING_SHARDS[' + JSON.stringify(subCode) + '] = ' + JSON.stringify(shard) + ';\n';
  manifest.subjects[subCode] = {
    file, sections: Object.keys(subSections), types: shard.counts.types,
    questions: shard.counts.questions, unmapped: shard.counts.unmapped
  };
  fs.writeFileSync(path.join(APP, file), shardText, 'utf8');
}
const manifestText = '/* 由 scripts/build-relations.mjs 生成，勿手改 */\nwindow.WB_LEARNING_INDEX = ' + JSON.stringify(manifest) + ';\n';
fs.writeFileSync(path.join(APP, 'data', 'learning-index.js'), manifestText, 'utf8');
writeJson(path.join(LEARNING, 'question-map.json'), questionMapOut);
writeJson(path.join(LEARNING, 'node-card.json'), nodeCardOut);

console.log(`relations：${sectionIds.length} 节 / ${Object.keys(typeById).length} 题型 / 挂题 ${entries.length}（A ${questionMapOut.counts.byLevel.A} / B ${questionMapOut.counts.byLevel.B} / C ${questionMapOut.counts.byLevel.C}）/ 准入状态（active ${questionMapOut.counts.byStatus.active} / needs-repair ${questionMapOut.counts.byStatus['needs-repair']} / quarantined ${questionMapOut.counts.byStatus.quarantined} / unmarked ${questionMapOut.counts.byStatus.unmarked}）/ unmapped ${unmapped.length} / 节点有卡 ${nodeCardStats.withCards}/${nodeCardStats.nodes}`);
for (const e of entries.filter((x) => x.status === 'quarantined')) {
  console.log(`隔离 quarantined：${e.id} | ${e.status} | ${e.statusReason}`);
}
const unindexedLabSecIds = [...new Set(toArray(labsFile.links).map((l) => l && l.secId).filter((sid) => sid && sectionIndex[sid] && !sections[sid]))].sort();
console.log(`节级缺口（map.json 存在且有实验挂接但未在 types.json 建题型索引，节挂题 0，禁止回退别节）：${unindexedLabSecIds.join('、') || '无'}`);