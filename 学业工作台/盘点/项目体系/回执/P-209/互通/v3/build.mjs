import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../../..');
const GENERATED_AT = '2027-01-01T10:30:00+08:00';
const PACKAGE = 'p209-interop-v3';
const V3 = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/';

const PATHS = {
  v1Index: '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json',
  v2Index: '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json',
  v2Exam: '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json',
  types: '学业工作台/content/learning/types.json',
  p205Map: '学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json',
  p205Links: '学业工作台/盘点/项目体系/回执/P-205/给-合并版-links.json',
  p208Schema: '学业工作台/盘点/项目体系/回执/P-208/stage-pack.schema.v0.1.json',
  p208Example: '学业工作台/盘点/项目体系/回执/P-208/stage-pack.example.v0.1.json',
  p210Cards: '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards',
  channels: {
    'p205-deeplink': V3 + 'channels/p205-deeplink/channel.json',
    'p208-stage': V3 + 'channels/p208-stage/channel.json',
    'p210-six-subject': V3 + 'channels/p210-six-subject/channel.json',
    'p300-tools-labs': V3 + 'channels/p300-tools-labs/channel.json'
  }
};

const SUBJECTS = { SX: '数学', WL: '物理', HX: '化学', SW: '生物', YW: '语文', YY: '英语' };
const norm = (p) => p.replace(/\\/g, '/');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function abs(rel) {
  return path.join(ROOT, ...rel.split('/'));
}

function readJson(rel) {
  const buf = fs.readFileSync(abs(rel));
  return { json: JSON.parse(buf.toString('utf8')), bytes: buf.length, sha256: sha256(buf), path: rel };
}

function readText(rel) {
  const buf = fs.readFileSync(abs(rel));
  return { text: buf.toString('utf8'), bytes: buf.length, sha256: sha256(buf), path: rel };
}

function w2(obj) {
  return JSON.stringify(obj, null, 2) + '\n';
}

function sortKeys(obj) {
  const out = {};
  for (const k of Object.keys(obj).sort()) out[k] = obj[k];
  return out;
}

function subjectOf(unitId) {
  return SUBJECTS[String(unitId).split('-')[0]] || null;
}

function trim(v, n) {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  if (!s) return '';
  return s.length > n ? s.slice(0, n) : s;
}

function load() {
  const v2Exam = readJson(PATHS.v2Exam);
  const v2Index = readJson(PATHS.v2Index);
  const v1Index = readJson(PATHS.v1Index);
  const types = readJson(PATHS.types);
  const p205Map = readJson(PATHS.p205Map);
  const p205Links = readJson(PATHS.p205Links);
  const p208Schema = readJson(PATHS.p208Schema);
  const p208Example = readJson(PATHS.p208Example);
  const channels = {};
  for (const [id, rel] of Object.entries(PATHS.channels)) channels[id] = readJson(rel);
  return { v2Exam, v2Index, v1Index, types, p205Map, p205Links, p208Schema, p208Example, channels };
}

function loadP210Cards() {
  const dir = abs(PATHS.p210Cards);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('-学习节运行卡.md')).sort();
  const cards = [];
  for (const f of files) {
    const rel = PATHS.p210Cards + '/' + f;
    const t = readText(rel);
    const lines = t.text.split(/\r?\n/);
    const unitId = f.replace(/-学习节运行卡\.md$/, '');
    const titleLine = lines.find((l) => /^#\s+/.test(l)) || '';
    const headings = lines.filter((l) => /^#{2,3}\s+/.test(l)).map((l) => l.replace(/^#{2,3}\s+/, '').trim()).slice(0, 24);
    const hasLinksSection = /links|工具|实验|资源|深链|P-205/.test(headings.join('|'));
    const mentionsP209 = /P-209|真题|模型卡|方法卡|考点|应试专项/.test(t.text);
    cards.push({
      unitId,
      subject: subjectOf(unitId),
      cardPath: rel,
      bytes: t.bytes,
      sha256: t.sha256,
      lineCount: lines.length,
      title: titleLine.replace(/^#\s+/, '').trim(),
      headings,
      hasLinksSection,
      mentionsP209
    });
  }
  return cards;
}

function passLineRows(passLine) {
  const rows = [];
  for (const key of ['section', 'questionType', 'recitation', 'wordlist']) {
    const v = passLine && passLine[key];
    if (!v) continue;
    const row = { key, objectiveOnly: v.objectiveOnly === true };
    for (const k of ['minAttempts', 'minRatio', 'requireRelearnPass', 'relearnWindowHours', 'requireRetell', 'requireTemplateRecite', 'maxWrongChars', 'allCorrect']) {
      if (k in v) row[k] = v[k];
    }
    if (Array.isArray(v.modes)) row.modes = v.modes;
    if (typeof v.text === 'string') row.text = v.text;
    rows.push(row);
  }
  return rows;
}

function schemaFields(schema) {
  const req = new Set(schema.required || []);
  const rows = [];
  for (const [name, prop] of Object.entries(schema.properties || {})) {
    const type = Array.isArray(prop.type) ? prop.type.join('|') : (prop.type || (prop.const ? 'const' : (prop.enum ? 'enum' : (prop.properties ? 'object' : 'any'))));
    let constraint = '';
    if ('const' in prop) constraint = 'const=' + prop.const;
    else if (Array.isArray(prop.enum)) constraint = 'enum=' + prop.enum.join('|');
    else if (prop.pattern) constraint = 'pattern=' + prop.pattern;
    else if (prop.minLength) constraint = 'minLength=' + prop.minLength;
    else if (prop.minItems || prop.maxItems) constraint = 'items ' + (prop.items && prop.items.type ? prop.items.type : '') + ' ' + (prop.minItems || '') + '..' + (prop.maxItems || '');
    else if (prop.required) constraint = 'required=' + prop.required.join(',');
    rows.push({ kind: 'schemaField', name, type, required: req.has(name), constraint: trim(constraint, 120) });
  }
  return rows;
}

function mapVal(v) {
  return v;
}

export function buildAll({ write = true } = {}) {
  const S = load();
  const problems = [];
  const inputs = {};

  const v2Ready = S.v2Exam.json.p401.readiness || [];
  const qActiveUnit = {};
  for (const r of v2Ready) {
    if (r.live && r.live.state === 'active' && r.live.secId) qActiveUnit[r.questionId] = r.live.unitId || r.live.secId;
  }

  const sections = S.types.json.sections || {};
  const sectionIds = Object.keys(sections);

  const map = S.p205Map.json;
  const mapLinks = Array.isArray(map.links) ? map.links : [];
  const mapGaps = Array.isArray(map.gaps) ? map.gaps : [];
  const coveredUnits = (map.scope && map.scope.coveredUnits) ? map.scope.coveredUnits.slice() : [...new Set(mapLinks.map((l) => l.unitId))].sort();
  const p205ByUnit = {};
  for (const u of coveredUnits) p205ByUnit[u] = { unitId: u, links: [], gaps: [] };
  for (const l of mapLinks) {
    if (!p205ByUnit[l.unitId]) p205ByUnit[l.unitId] = { unitId: l.unitId, links: [], gaps: [] };
    p205ByUnit[l.unitId].links.push(l);
  }
  for (const g of mapGaps) {
    if (g.unitId && p205ByUnit[g.unitId]) p205ByUnit[g.unitId].gaps.push(g);
  }
  const p205 = S.p205Links.json;
  const degradeCopy = p205.degradeCopy || {};
  const consumeRules = p205.consumeRules || [];
  const p205CardByUnit = {};
  for (const c of (p205.cards || [])) p205CardByUnit[c.unitId] = c;

  const p210Cards = loadP210Cards();
  const p210ByUnit = {};
  for (const c of p210Cards) p210ByUnit[c.unitId] = c;

  const ex = S.p208Example.json;
  const scopeUnits = [];
  for (const [subj, tiers] of Object.entries((ex.scope && ex.scope.sections) || {})) {
    for (const tier of ['core', 'safe']) {
      for (const u of ((tiers && tiers[tier]) || [])) scopeUnits.push({ unitId: u, subject: subjectOf(u) || SUBJECTS[subj] || null, tier, stageId: ex.id || null });
    }
  }
  const weekOfUnit = {};
  for (const w of (ex.weekPlan || [])) {
    for (const u of (w.units || [])) {
      if (!(u in weekOfUnit)) weekOfUnit[u] = w.week;
    }
  }
  for (const r of scopeUnits) r.weekPlanWeek = weekOfUnit[r.unitId] ?? null;

  const chC1 = S.channels['p205-deeplink'].json;
  const chC2 = S.channels['p208-stage'].json;
  const chC3 = S.channels['p210-six-subject'].json;
  const chC4 = S.channels['p300-tools-labs'].json;

  const c4Entries = Array.isArray(chC4.entries) ? chC4.entries : [];
  const c4Targets = c4Entries.filter((e) => e.kind === 'targetResolution');
  const c4Catalogs = c4Entries.filter((e) => e.kind === 'p300Catalog');
  const byTargetId = {};
  for (const t of c4Targets) {
    byTargetId[t.targetType + ':' + t.targetId] = {
      targetType: t.targetType,
      targetId: t.targetId,
      resolved: t.resolved === true,
      resolvedTo: t.resolvedTo ?? null,
      p205RefCount: typeof t.p205RefCount === 'number' ? t.p205RefCount : null,
      units: Array.isArray(t.units) ? t.units.slice() : [],
      evidence: t.evidence ?? null
    };
  }
  const targetKeyOf = (l) => l.targetType + ':' + l.targetId;

  const activeQuestionsByUnit = {};
  for (const [q, u] of Object.entries(qActiveUnit)) {
    (activeQuestionsByUnit[u] = activeQuestionsByUnit[u] || []).push(q);
  }
  for (const u of Object.keys(activeQuestionsByUnit)) activeQuestionsByUnit[u].sort();

  const unitSet = new Set([...coveredUnits, ...Object.keys(activeQuestionsByUnit), ...scopeUnits.map((x) => x.unitId), ...p210Cards.map((c) => c.unitId)]);
  const allUnits = [...unitSet].filter((u) => sectionIds.includes(u) || p205ByUnit[u] || p210ByUnit[u] || scopeUnits.some((x) => x.unitId === u)).sort();

  function linkLite(l) {
    const k = targetKeyOf(l);
    const t = byTargetId[k];
    return {
      targetType: l.targetType,
      targetId: l.targetId,
      params: l.params ?? {},
      status: l.status,
      clickable: l.clickable === true,
      p300Resolved: t ? t.resolved : null
    };
  }

  function p205SummaryFor(u) {
    const rec = p205ByUnit[u];
    if (!rec) return { covered: false, linkCount: 0, byStatus: {}, byTargetType: {}, clickable: 0, pairingState: 'not-covered', links: [], gaps: [] };
    const byStatus = {};
    const byTargetType = {};
    let clickable = 0;
    for (const l of rec.links) {
      byStatus[l.status] = (byStatus[l.status] || 0) + 1;
      byTargetType[l.targetType] = (byTargetType[l.targetType] || 0) + 1;
      if (l.clickable === true) clickable++;
    }
    const pairingState = ((byStatus['可用'] || 0) === 0 && (byStatus['待修'] || 0) === 0) ? 'no_pairing' : 'has_clickable';
    return { covered: true, linkCount: rec.links.length, byStatus: sortKeys(byStatus), byTargetType: sortKeys(byTargetType), clickable, pairingState, links: rec.links.map(linkLite), gaps: rec.gaps.map((g) => ({ item: g.item, owner: g.owner, impact: g.impact, nextCheck: g.nextCheck })) };
  }

  const deeplinkBridgeByUnit = {};
  for (const u of coveredUnits) deeplinkBridgeByUnit[u] = p205SummaryFor(u);

  const deeplinkBridge = {
    schema: 'p209/interop-deeplink-bridge/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    purpose: 'P-205 学习节 links v1.1 按 unitId 的只读深链桥：每节 links（targetType/targetId/params/status/clickable）+ 降级文案 + 每节 gaps + P-300 targetId 解析标记。只放指针，不复制 P-205 证据长文。',
    sources: [
      { path: PATHS.p205Map, bytes: S.p205Map.bytes, sha256: S.p205Map.sha256 },
      { path: PATHS.p205Links, bytes: S.p205Links.bytes, sha256: S.p205Links.sha256 },
      { path: PATHS.channels['p300-tools-labs'], bytes: S.channels['p300-tools-labs'].bytes, sha256: S.channels['p300-tools-labs'].sha256 }
    ],
    degradeCopy,
    consumeRules,
    byUnitId: deeplinkBridgeByUnit,
    summary: (() => {
      const byStatus = {};
      const byTargetType = {};
      let clickable = 0;
      let gapCount = 0;
      const pairing = {};
      for (const u of coveredUnits) {
        const s = deeplinkBridgeByUnit[u];
        for (const [k, v] of Object.entries(s.byStatus)) byStatus[k] = (byStatus[k] || 0) + v;
        for (const [k, v] of Object.entries(s.byTargetType)) byTargetType[k] = (byTargetType[k] || 0) + v;
        clickable += s.clickable;
        gapCount += s.gaps.length;
        pairing[s.pairingState] = (pairing[s.pairingState] || 0) + 1;
      }
      return {
        unitCount: coveredUnits.length,
        linkCount: mapLinks.length,
        byStatus: sortKeys(byStatus),
        byTargetType: sortKeys(byTargetType),
        clickableCount: clickable,
        gapCount: mapGaps.length,
        gapsAttachedToUnits: gapCount,
        pairingStateByUnit: sortKeys(pairing),
        coveredUnits: coveredUnits.slice().sort()
      };
    })()
  };

  const p208SchemaJson = S.p208Schema.json;
  const p208Fields = schemaFields(p208SchemaJson);
  const stageBridge = {
    schema: 'p209/interop-stage-bridge/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    purpose: 'P-208 阶段包 v0.1 的只读字段契约与 scope 学习节索引：schema 顶层字段表 + 示例 scope（core/safe 学习节）+ passLine 判据（objectiveOnly）对齐 + slice/units/nextUnit。',
    sources: [
      { path: PATHS.p208Schema, bytes: S.p208Schema.bytes, sha256: S.p208Schema.sha256 },
      { path: PATHS.p208Example, bytes: S.p208Example.bytes, sha256: S.p208Example.sha256 },
      { path: PATHS.types, bytes: S.types.bytes, sha256: S.types.sha256 }
    ],
    schemaInfo: {
      id: p208SchemaJson.$id || p208SchemaJson['$id'] || null,
      title: p208SchemaJson.title || null,
      required: (p208SchemaJson.required || []).slice(),
      propertyCount: Object.keys(p208SchemaJson.properties || {}).length,
      fields: p208Fields
    },
    example: {
      stageId: ex.id,
      name: ex.name,
      phase: ex.phase,
      version: ex.version,
      updatedAt: ex.updatedAt,
      window: ex.window,
      examDate: ex.examDate,
      scopeUnits: scopeUnits.map((r) => ({ unitId: r.unitId, subject: r.subject, tier: r.tier, x: null })).map((r, i) => ({ unitId: r.unitId, subject: r.subject, tier: r.tier, inP401Sections: sectionIds.includes(r.unitId), weekPlanWeek: scopeUnits[i].weekPlanWeek })),
      passLine: passLineRows(ex.passLine),
      weekPlan: (ex.weekPlan || []).map((w) => ({ week: w.week, start: w.start, end: w.end, units: w.units, goal: w.goal })),
      tripwireCount: Array.isArray(ex.tripwires) ? ex.tripwires.length : 0,
      slice: ex.slice ?? null,
      units: ex.units ?? null,
      nextUnit: ex.nextUnit ?? null
    },
    summary: {
      schemaId: p208SchemaJson.$id || p208SchemaJson['$id'] || null,
      requiredCount: (p208SchemaJson.required || []).length,
      propertyCount: Object.keys(p208SchemaJson.properties || {}).length,
      fieldRows: p208Fields.length,
      scopeUnitCount: scopeUnits.length,
      scopeCore: scopeUnits.filter((x) => x.tier === 'core').map((x) => x.unitId),
      scopeSafe: scopeUnits.filter((x) => x.tier === 'safe').map((x) => x.unitId),
      scopeUnitsInP401Sections: scopeUnits.filter((x) => sectionIds.includes(x.unitId)).length,
      passLineKeys: passLineRows(ex.passLine).map((r) => r.key),
      objectiveOnlyAllTrue: passLineRows(ex.passLine).every((r) => r.objectiveOnly === true),
      weekPlanWeeks: (ex.weekPlan || []).length
    }
  };

  const sixBridgeByUnit = {};
  for (const c of p210Cards) {
    const p205s = p205SummaryFor(c.unitId);
    sixBridgeByUnit[c.unitId] = {
      unitId: c.unitId,
      subject: c.subject,
      cardPath: c.cardPath,
      bytes: c.bytes,
      sha256: c.sha256,
      lineCount: c.lineCount,
      title: c.title,
      headings: c.headings,
      hasLinksSection: c.hasLinksSection,
      mentionsP209: c.mentionsP209,
      inP401Sections: sectionIds.includes(c.unitId),
      p205LinkCount: p205s.linkCount,
      p209LiveQuestions: activeQuestionsByUnit[c.unitId] || []
    };
  }
  const sixBridge = {
    schema: 'p209/interop-six-subject-bridge/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    purpose: 'P-210 六科学习节运行卡（派工包 6 张）按 unitId 的只读索引：卡文件哈希 + 标题结构 + 与 P-205 links / P-401 sections / P-209 live active 题的对齐。卡正文不复制。',
    sources: p210Cards.map((c) => ({ path: c.cardPath, bytes: c.bytes, sha256: c.sha256 })).concat([
      { path: PATHS.p205Links, bytes: S.p205Links.bytes, sha256: S.p205Links.sha256 },
      { path: PATHS.types, bytes: S.types.bytes, sha256: S.types.sha256 }
    ]),
    byUnitId: sortKeys(sixBridgeByUnit),
    summary: {
      cardCount: p210Cards.length,
      units: p210Cards.map((c) => c.unitId).sort(),
      bySubject: p210Cards.reduce((a, c) => { a[c.subject] = (a[c.subject] || 0) + 1; return a; }, {}),
      totalBytes: p210Cards.reduce((a, c) => a + c.bytes, 0),
      totalLines: p210Cards.reduce((a, c) => a + c.lineCount, 0),
      cardsWithLinksSection: p210Cards.filter((c) => c.hasLinksSection).length,
      mentionsP209Count: p210Cards.filter((c) => c.mentionsP209).length,
      cardsInP205Covered: p210Cards.filter((c) => p205ByUnit[c.unitId]).length,
      cardsInP401Sections: p210Cards.filter((c) => sectionIds.includes(c.unitId)).length,
      p209LiveActiveUnitsOnCards: p210Cards.filter((c) => (activeQuestionsByUnit[c.unitId] || []).length > 0).map((c) => c.unitId).sort()
    }
  };

  const toolsBridge = {
    schema: 'p209/interop-tools-bridge/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    purpose: 'P-205 深链 targetId（lab/lab-anchor/tool/resource/model）向 P-300 工具/实验/公式的只读解析表（来自通道 C4 实核）。resolved=false 即未找到 P-300 侧证据，不臆造。',
    fromChannel: { path: PATHS.channels['p300-tools-labs'], bytes: S.channels['p300-tools-labs'].bytes, sha256: S.channels['p300-tools-labs'].sha256 },
    targets: c4Targets.map((t) => ({
      targetType: t.targetType,
      targetId: t.targetId,
      resolved: t.resolved === true,
      resolvedTo: t.resolvedTo ?? null,
      p205RefCount: typeof t.p205RefCount === 'number' ? t.p205RefCount : null,
      units: Array.isArray(t.units) ? t.units.slice() : [],
      evidence: t.evidence ?? null,
      note: t.note ?? null
    })),
    catalogs: c4Catalogs.map((c) => ({ catalog: c.catalog, id: c.id, name: c.name ?? null, source: c.source ?? null, count: c.count ?? null })),
    summary: {
      linksTotal: mapLinks.length,
      uniqueTargetPairs: c4Targets.length,
      resolvedTotal: c4Targets.filter((t) => t.resolved === true).length,
      unresolvedTotal: c4Targets.filter((t) => t.resolved !== true).length,
      byTargetType: c4Targets.reduce((a, t) => { a[t.targetType] = (a[t.targetType] || 0) + 1; return a; }, {}),
      resolvedByType: c4Targets.reduce((a, t) => { a[t.targetType] = a[t.targetType] || { resolved: 0, total: 0 }; a[t.targetType].total++; if (t.resolved === true) a[t.targetType].resolved++; return a; }, {}),
      catalogRows: c4Catalogs.length
    }
  };

  const byUnitId = {};
  for (const u of allUnits) {
    const sec = sections[u] || null;
    const p205s = p205SummaryFor(u);
    const card = p210ByUnit[u] || null;
    const scopeRows = scopeUnits.filter((x) => x.unitId === u);
    const liveQs = activeQuestionsByUnit[u] || [];
    byUnitId[u] = {
      unitId: u,
      subject: sec ? sec.subject : subjectOf(u),
      section: sec ? { existsInP401Sections: true, title: sec.title || null, typeCount: Array.isArray(sec.types) ? sec.types.length : null } : { existsInP401Sections: false, title: null, typeCount: null },
      p205: { covered: p205s.covered, linkCount: p205s.linkCount, clickable: p205s.clickable, pairingState: p205s.pairingState, byStatus: p205s.byStatus, byTargetType: p205s.byTargetType, gapCount: p205s.gaps.length },
      p210: { hasCard: !!card, cardPath: card ? card.cardPath : null, title: card ? card.title : null, bytes: card ? card.bytes : null },
      p208: { inScope: scopeRows.length > 0, tiers: scopeRows.map((r) => ({ stageId: r.stageId, tier: r.tier })), stageIds: [...new Set(scopeRows.map((r) => r.stageId))] },
      p209: { liveQuestions: liveQs, liveQuestionCount: liveQs.length },
      deepLinkTargets: p205s.links.map((l) => ({ targetType: l.targetType, targetId: l.targetId, params: l.params, status: l.status, clickable: l.clickable, p300Resolved: l.p300Resolved })),
      availability: {
        hasDeepLinks: p205s.covered && p205s.linkCount > 0,
        deepLinkClickable: p205s.clickable,
        hasCard: !!card,
        inStagePack: scopeRows.length > 0,
        hasP209LiveQuestions: liveQs.length > 0
      }
    };
  }

  const byQuestionId = {};
  for (const r of v2Ready) {
    const qid = r.questionId;
    const u = qActiveUnit[qid] || null;
    const b = u ? byUnitId[u] : null;
    byQuestionId[qid] = {
      questionId: qid,
      subjectCode: r.subjectCode ?? null,
      kind: r.kind ?? null,
      scoringMode: r.scoringMode ?? null,
      unitId: u,
      unitSource: u ? 'p401-live-active' : null,
      unitInP401Sections: u ? sectionIds.includes(u) : null,
      unitInP205Covered: u ? !!(b && b.p205.covered) : null,
      unitHasP210Card: u ? !!(b && b.p210.hasCard) : null,
      unitInP208Scope: u ? !!(b && b.p208.inScope) : null,
      deepLinkUsable: u && b ? b.p205.clickable : 0
    };
  }

  const unitsArr = Object.values(byUnitId);
  const summary = {
    questions: Object.keys(byQuestionId).length,
    questionsWithUnit: Object.values(byQuestionId).filter((q) => q.unitId).length,
    questionsWithUnitInP205Covered: Object.values(byQuestionId).filter((q) => q.unitId && q.unitInP205Covered).length,
    questionsWithUnitOnP210Cards: Object.values(byQuestionId).filter((q) => q.unitId && q.unitHasP210Card).length,
    questionsWithUnitInP208Scope: Object.values(byQuestionId).filter((q) => q.unitId && q.unitInP208Scope).length,
    units: {
      total: unitsArr.length,
      inP401Sections: unitsArr.filter((u) => u.section.existsInP401Sections).length,
      p205Covered: coveredUnits.length,
      p210Cards: p210Cards.length,
      p208Scope: scopeUnits.length,
      p209ActiveUnits: Object.keys(activeQuestionsByUnit).length,
      intersection: {
        p205_and_p210: unitsArr.filter((u) => u.p205.covered && u.p210.hasCard).length,
        p205_and_p208: unitsArr.filter((u) => u.p205.covered && u.p208.inScope).length,
        p210_and_p208: unitsArr.filter((u) => u.p210.hasCard && u.p208.inScope).length,
        p209Active_and_p205: unitsArr.filter((u) => u.p209.liveQuestionCount > 0 && u.p205.covered).map((u) => u.unitId),
        p209Active_and_p210: unitsArr.filter((u) => u.p209.liveQuestionCount > 0 && u.p210.hasCard).map((u) => u.unitId),
        p209Active_and_p208: unitsArr.filter((u) => u.p209.liveQuestionCount > 0 && u.p208.inScope).map((u) => u.unitId)
      }
    },
    p205: deeplinkBridge.summary,
    p208: stageBridge.summary,
    p210: sixBridge.summary,
    targets: toolsBridge.summary,
    channels: Object.keys(S.channels)
  };

  const notConnectable = [
    { projectId: 'P-202', name: '学习节与跟课学', statusFromState: '待启动（init）', hasReceiptDir: fs.existsSync(abs('学业工作台/盘点/项目体系/回执/P-202')), reason: '回执/P-202 目录不存在、状态为 init 待启动、无任何产出文件可读 → 暂无可消费接口；待 P-202 开窗产出后再设通道' },
    { projectId: 'P-207', name: '知识卡与书→单元→节导航', statusFromState: '待命（init）', hasReceiptDir: fs.existsSync(abs('学业工作台/盘点/项目体系/回执/P-207')), reason: '回执/P-207 目录不存在、状态待命未开窗、无任何产出文件可读 → 暂无可消费接口；P-209 知识卡指针已在 v1 学习吸收层' }
  ];
  for (const n of notConnectable) {
    if (n.hasReceiptDir) problems.push('NOT_CONNECTABLE_EXPECTATION_MISMATCH:' + n.projectId);
  }

  const index = {
    schema: 'p209/interop-ext-index/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    joinKey: 'unitId（学习节 id，与 P-401 types.sections 同命名空间）',
    inputs: {
      v1Index: { path: PATHS.v1Index, bytes: S.v1Index.bytes, sha256: S.v1Index.sha256 },
      v2Index: { path: PATHS.v2Index, bytes: S.v2Index.bytes, sha256: S.v2Index.sha256 },
      v2ExamBridge: { path: PATHS.v2Exam, bytes: S.v2Exam.bytes, sha256: S.v2Exam.sha256 },
      p401Sections: { path: PATHS.types, bytes: S.types.bytes, sha256: S.types.sha256 },
      p205Map: { path: PATHS.p205Map, bytes: S.p205Map.bytes, sha256: S.p205Map.sha256 },
      p205Links: { path: PATHS.p205Links, bytes: S.p205Links.bytes, sha256: S.p205Links.sha256 },
      p208Schema: { path: PATHS.p208Schema, bytes: S.p208Schema.bytes, sha256: S.p208Schema.sha256 },
      p208Example: { path: PATHS.p208Example, bytes: S.p208Example.bytes, sha256: S.p208Example.sha256 },
      p210Cards: p210Cards.map((c) => ({ path: c.cardPath, bytes: c.bytes, sha256: c.sha256 }))
    },
    consumption: {
      lookupKeys: ['unitId（主键：byUnitId / 深链桥 / 六科卡桥 / 阶段包 scope）', 'questionId（byQuestionId：164 题 → unitId 或 null）', 'targetType:targetId（byTargetId：P-205 深链 → P-300 解析）'],
      rules: [
        'R1 题→学习节只认 P-401 live active 的 secId（现 3 题）；其余 161 题 unitId=null，不臆造、不拿候选取代',
        'R2 深链可用性只认 P-205 links v1.1 的 clickable===true（status=可用）；待修/待接按 degradeCopy 降级、无配套不显示入口',
        'R3 阶段包 scope 与 passLine 属 P-208；六科卡属 P-210；links 属 P-205；target 解析属 P-300 证据；P-209 只读不写',
        'R4 交集 0 是事实不是缺陷：P-209 现有 active 3 题所在学习节（SX-4-2/SX-5-4/SX-3-2）不在 P-205 覆盖 7 节、不在 P-210 六科卡 6 节、不在 P-208 v0.1 示例 scope；需 P-401/P-205/P-210 配合后才非空',
        'R5 候选关系（candidate-not-official）的 secId 多数非真实节 id（如 SX-EX-B01），不入 byUnitId',
        'R6 正文（深链证据、运行卡正文、阶段包全文）只在原项目文件；本包只放指针与索引'
      ]
    },
    summary,
    notConnectable,
    byUnitId,
    byQuestionId,
    byTargetId: sortKeys(byTargetId)
  };

  const requests = {
    schema: 'p209/interop-contract/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'available-for-consumption',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    purpose: 'P-209 互通 v3 的机器可读契约：学习节（unitId）这一层的四个只读接口与规则。只在学业工作台/盘点/项目体系/回执/P-209/互通/v3/ 内，不改上游。',
    joinKey: 'unitId',
    interfaces: [
      { id: 'IF-V3-01', name: '学习节深链桥（P-205 → 消费方）', file: 'data/深链接口桥-v3.json', lookup: 'byUnitId[unitId] → links[{targetType,targetId,params,status,clickable,p300Resolved}] / degradeCopy / consumeRules', consumer: ['P-201', 'P-210', 'P-211…P-216', 'P-200', 'P-209'], boundary: '只读；links 归属 P-205；不写卡、不写应用' },
      { id: 'IF-V3-02', name: '阶段包规格与 scope 桥（P-208 → 消费方）', file: 'data/阶段包接口桥-v3.json', lookup: 'schemaInfo.fields / example.scopeUnits / example.passLine', consumer: ['P-208', 'P-201', 'P-204', 'P-209'], boundary: '只读；阶段包 schema/实例归 P-208；不写阶段包' },
      { id: 'IF-V3-03', name: '六科学习节运行卡桥（P-210 → 消费方）', file: 'data/六科运行桥-v3.json', lookup: 'byUnitId[unitId] → cardPath/bytes/sha256/title/headings/hasLinksSection/mentionsP209', consumer: ['P-210', 'P-211…P-216', 'P-205', 'P-401', 'P-209'], boundary: '只读；卡正文归 P-210 派工包；仅结构索引' },
      { id: 'IF-V3-04', name: '工具/实验 targetId 解析桥（P-205 × P-300）', file: 'data/工具实验桥-v3.json', lookup: 'targets[{targetType,targetId,resolved,resolvedTo,evidence}]；索引 byTargetId[`targetType:targetId`]', consumer: ['P-205', 'P-300', 'P-301', 'P-302', 'P-209'], boundary: '只读；解析结论均带 P-300 证据路径；resolved=false 不臆造' }
    ],
    rules: [
      'R1 不伪造：题→学习节只认 P-401 live active secId；P-205 links 状态原样照搬；target 解析只认真实 P-300 文件里的 id/名称证据',
      'R2 不重复：v3 不重算题关系/考法/证据/回炉（读 v2 考法桥与索引）；不重造题库；不重建调度/回炉/证据/考法引擎',
      'R3 不写上游：只落 v3/ 目录；其他项目只出提案（data/提案-其他项目-v3.json）',
      'R4 正文唯一源：深链证据/运行卡正文/阶段包全文只在原项目文件，v3 只放指针（path + bytes + sha256）',
      'R5 基线 hash 钉死：verify 对 channels/_基线-pins-v3.json 全部源 + inputs 重算 SHA-256，任一漂移 FAIL',
      'R6 fixtureOnly：samples/*.fixture.json 带 fixtureOnly:true，不得入任何正式写入路径',
      'R7 与应试专项正式源不重合：v3 不读不写 v33 回写、pending62、复合卡裁定、v19 判断库、物理判断卡、v26 题模层、v2-split'
    ],
    idNamespaces: {
      unitId: '学习节 id = P-401 sections id（58 节）与 P-205/P-208/P-210 同命名空间（如 SX-4-2 / SX-4-4 / WL-3-4 / YW-1-1 / YY-0-2 / HX-1-2 / SW-1-2）',
      questionId: 'GK2026-<SUBJ>-<NN>（164，P-209）',
      targetType: 'P-205 links: lab | lab-anchor | tool | resource | model',
      targetId: 'P-205 links 的 targetId（去重 pair 见 data/工具实验桥-v3.json）',
      stageId: 'P-208 阶段包 id（示例 g1-final-2027）'
    },
    notConnectable,
    nonGoals: ['不重造题库', '不重建回炉/调度引擎（P-204/P-201）', '不重建证据引擎（P-203）', '不写 P-401 题关系/知识图', '不重做 P-206 考法', '不重写 P-205 links / P-208 阶段包 / P-210 卡 / P-300 工具', '不碰 v33/pending62/复合卡/正式三源/v2-split', '不部署不打包'],
    rollbackPoint: '删除 回执/P-209/互通/v3/ 整个目录即完全回滚（全部为新增文件，不改任何上游）。'
  };

  const proposals = [];
  const seen = new Set();
  for (const [cid, ch] of Object.entries(S.channels)) {
    for (const p of (ch.json.proposals || [])) {
      const id = p.id || (cid + '-proposal');
      if (seen.has(id)) { problems.push('DUP_PROPOSAL_ID:' + id); continue; }
      seen.add(id);
      proposals.push({ id, from: cid, to: p.to ?? null, title: p.title ?? null, ask: p.ask ?? null, why: p.why ?? null, priority: p.priority ?? null, evidence: p.evidence ?? [] });
    }
  }
  const proposalsDoc = {
    schema: 'p209/interop-proposals/v3',
    version: '3.0.0',
    packageId: PACKAGE,
    generatedAt: GENERATED_AT,
    status: 'proposal-only',
    owner: 'P-209 应试专项（互通 v3 并行通道）',
    note: '只提案、不代改；各 owner 认领与否自定。',
    summary: {
      total: proposals.length,
      byTo: proposals.reduce((a, p) => { const k = p.to || 'unknown'; a[k] = (a[k] || 0) + 1; return a; }, {}),
      byPriority: proposals.reduce((a, p) => { const k = p.priority || 'unknown'; a[k] = (a[k] || 0) + 1; return a; }, {}),
      byFrom: proposals.reduce((a, p) => { a[p.from] = (a[p.from] || 0) + 1; return a; }, {})
    },
    proposals
  };

  for (const cid of Object.keys(S.channels)) {
    const ch = S.channels[cid].json;
    if (ch.channel !== cid) problems.push('CHANNEL_ID_MISMATCH:' + cid);
    if (ch.schema !== 'p209/interop-v3/channel-v1') problems.push('CHANNEL_SCHEMA_MISMATCH:' + cid);
    if (!Array.isArray(ch.entries) || ch.entries.length === 0) problems.push('CHANNEL_ENTRIES_EMPTY:' + cid);
    if (!Array.isArray(ch.sources) || ch.sources.length === 0) problems.push('CHANNEL_SOURCES_EMPTY:' + cid);
  }
  if (chC1.summary && chC1.summary.unitCount !== coveredUnits.length) problems.push('C1_UNITCOUNT_MISMATCH:' + chC1.summary.unitCount + '!=' + coveredUnits.length);
  if (chC1.summary && chC1.summary.linkCount !== mapLinks.length) problems.push('C1_LINKCOUNT_MISMATCH');
  if (chC3.summary && chC3.summary.cardCount !== p210Cards.length) problems.push('C3_CARDCOUNT_MISMATCH:' + chC3.summary.cardCount + '!=' + p210Cards.length);
  for (const c of p210Cards) {
    const ent = (chC3.entries || []).find((e) => e.unitId === c.unitId);
    if (ent && ent.sha256 && ent.sha256 !== c.sha256) problems.push('C3_CARD_SHA_MISMATCH:' + c.unitId);
  }

  const outputs = {
    'data/互通扩展索引-v3.json': w2(index),
    'data/深链接口桥-v3.json': w2(deeplinkBridge),
    'data/阶段包接口桥-v3.json': w2(stageBridge),
    'data/六科运行桥-v3.json': w2(sixBridge),
    'data/工具实验桥-v3.json': w2(toolsBridge),
    'data/接口契约-v3.json': w2(requests),
    'data/提案-其他项目-v3.json': w2(proposalsDoc)
  };

  const outputMeta = Object.entries(outputs).map(([rel, text]) => ({ path: V3 + rel, bytes: Buffer.byteLength(text), sha256: sha256(Buffer.from(text)) }));

  const buildReport = {
    schema: 'p209/interop-build-report/v3',
    packageId: PACKAGE,
    at: GENERATED_AT,
    inputs: Object.values(index.inputs).flat().map((x) => ({ path: x.path, bytes: x.bytes, sha256: x.sha256 })),
    channels: Object.entries(S.channels).map(([cid, c]) => ({ id: cid, path: PATHS.channels[cid], bytes: c.bytes, sha256: c.sha256, entries: Array.isArray(c.json.entries) ? c.json.entries.length : 0, gaps: Array.isArray(c.json.gaps) ? c.json.gaps.length : 0, proposals: Array.isArray(c.json.proposals) ? c.json.proposals.length : 0 })),
    outputs: outputMeta,
    counts: summary,
    proposals: proposalsDoc.summary,
    problems
  };

  outputs['reports/build-report.json'] = w2(buildReport);
  outputMeta.push({ path: V3 + 'reports/build-report.json', bytes: Buffer.byteLength(outputs['reports/build-report.json']), sha256: sha256(Buffer.from(outputs['reports/build-report.json'])) });

  if (write) {
    for (const [rel, text] of Object.entries(outputs)) {
      const target = abs(V3 + rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
    }
  }

  return { files: outputs, outputMeta, report: buildReport, index, deeplinkBridge, stageBridge, sixBridge, toolsBridge, proposalsDoc, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = buildAll({ write: true });
  const ok = r.problems.length === 0;
  console.log((ok ? 'P209_INTEROP_V3_BUILD OK' : 'P209_INTEROP_V3_BUILD PROBLEMS ' + r.problems.join('; ')) + ' outputs=' + r.outputMeta.filter((o) => !o.path.endsWith('build-report.json')).length + ' channels=' + r.report.channels.length + '/4');
  for (const o of r.outputMeta) console.log('  ' + o.path + ' ' + o.bytes + ' ' + o.sha256.slice(0, 16));
  process.exit(ok ? 0 : 1);
}
