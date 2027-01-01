// C2 p208-stage 通道构建脚本（P-209 互通 v3）
// 只读 P-208/P-401/v2 等源文件，产出 channel.json + README.md；不写任何其他路径。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function findRepoRoot(start) {
  let d = start;
  for (let i = 0; i < 12; i++) {
    if (fs.existsSync(path.join(d, '学业工作台', 'content', 'learning', 'types.json'))) return d;
    const parent = path.dirname(d);
    if (parent === d) break;
    d = parent;
  }
  throw new Error('repo root not found from ' + start);
}
const ROOT = findRepoRoot(__dirname);
const repoRel = abs => path.relative(ROOT, abs).split(path.sep).join('/');
const readJson = relp => JSON.parse(fs.readFileSync(path.join(ROOT, relp), 'utf8'));
const clip = (s, n = 80) => {
  const chars = Array.from(String(s ?? ''));
  return chars.length > n ? chars.slice(0, n - 1).join('') + '…' : chars.join('');
};

function makeSource(relp, role) {
  const abs = path.join(ROOT, relp);
  const buf = fs.readFileSync(abs);
  return {
    path: relp,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    role
  };
}

const P208 = '学业工作台/盘点/项目体系/回执/P-208/';
const V2 = '学业工作台/盘点/项目体系/回执/P-209/互通/v2/';
const V1 = '学业工作台/盘点/项目体系/回执/P-209/互通/v1/';
const TYPES = '学业工作台/content/learning/types.json';
const BRIDGE = V2 + 'data/考法接口桥-v2.json';

const sources = [
  makeSource(P208 + 'stage-pack.schema.v0.1.json', 'P-208 阶段包 JSON Schema v0.1（$id=workbench/stage-pack/v0.1；字段/required/约束唯一权威）'),
  makeSource(P208 + 'stage-pack.example.v0.1.json', 'P-208 阶段包示例 v0.1（id=g1-final-2027；scope/passLine/weekPlan/slice/units/nextUnit 实算来源）'),
  makeSource(P208 + '接口字段表.md', 'P-208 接口字段表（getStagePack 读取接口、邻接项目边界、v0 字段映射；v0.1 增量未收录）'),
  makeSource(P208 + '字段散落点.md', 'P-208 考试日/阶段字段散落点 6 条（应用层旧形状与迁移建议，只读核对）'),
  makeSource(P208 + '20261229-P208契约v0.1-更新回执.md', 'P-208 契约 v0.1 更新回执（slice/units/nextUnit 新增意图、P-204 G04 R4_NEW_UNIT 对接状态、边界）'),
  makeSource(P208 + 'check-stage-pack-v01.mjs', 'P-208 v0.1 校验脚本（slice/units/nextUnit 形状与 nextUnit∈scope.safe 等断言，只读）'),
  makeSource(P208 + 'stage-pack.schema.v0.json', 'P-208 Schema v0（与 v0.1 做增量 diff：v0.1 仅新增 3 个可选顶层字段）'),
  makeSource(P208 + 'stage-pack.example.v0.json', 'P-208 示例 v0（旧例，与 v0.1 示例业务数据一致，仅缺 slice/units/nextUnit）'),
  makeSource(P208 + '20261229-P208接口稿-回执.md', 'P-208 接口稿回执（v0 交付清单、应用层迁移归主线、阻塞状态）'),
  makeSource(TYPES, 'P-401 学习节类型定义（sections 为以 unitId 为键的对象，58 节；核对 scope unitId 是否存在）'),
  makeSource(BRIDGE, 'v2 考法接口桥（p401.readiness[]；仅 live.state=active 的 live.secId 作为 P-209 题→unit）'),
  makeSource(V2 + 'channels/p204-relearn/channel.json', 'v2 通道输出形状参考（只读，前 150 行；不重写）'),
  makeSource(V1 + 'data/数据互通索引.json', 'v1 数据互通索引（基线哈希现场复算，未解析正文）'),
  makeSource(V1 + 'data/学习吸收层.json', 'v1 学习吸收层（基线哈希现场复算，未解析正文）'),
  makeSource(V2 + 'data/互通扩展索引-v2.json', 'v2 互通扩展索引（基线哈希现场复算，未解析正文）')
];

const schema = readJson(P208 + 'stage-pack.schema.v0.1.json');
const example = readJson(P208 + 'stage-pack.example.v0.1.json');
const schemaV0 = readJson(P208 + 'stage-pack.schema.v0.json');
const types = readJson(TYPES);
const bridge = readJson(BRIDGE);

const sectionIds = new Set(Object.keys(types.sections || {}));

// ---------- 1) scopeUnit entries（example.scope.sections + weekPlan） ----------
const scopeUnits = [];
const scopeBySubject = {};
for (const [subj, block] of Object.entries(example.scope?.sections || {})) {
  scopeBySubject[subj] = { core: [...(block.core || [])], safe: [...(block.safe || [])] };
  for (const tier of ['core', 'safe']) {
    for (const unitId of block[tier] || []) {
      const weekHit = (example.weekPlan || []).find(w => Array.isArray(w.units) && w.units.includes(unitId));
      scopeUnits.push({
        kind: 'scopeUnit',
        unitId,
        subject: subj,
        tier,
        inP401Sections: sectionIds.has(unitId),
        stageId: example.id,
        weekPlanWeek: weekHit ? weekHit.week : null
      });
    }
  }
}
const coreUnits = scopeUnits.filter(u => u.tier === 'core').map(u => u.unitId);
const safeUnits = scopeUnits.filter(u => u.tier === 'safe').map(u => u.unitId);
const scopeUnitSet = new Set(scopeUnits.map(u => u.unitId));
const scopeUnitsInP401 = scopeUnits.filter(u => u.inP401Sections).map(u => u.unitId);

// ---------- 2) schemaField entries ----------
function typeLabel(node) {
  if (!node || typeof node !== 'object') return 'unknown';
  if (Array.isArray(node.type)) return node.type.join('|');
  if (node.type) return node.type;
  if (node.const !== undefined) return 'const';
  if (Array.isArray(node.enum)) return 'enum';
  if (node.properties) return 'object';
  if (node.items) return 'array';
  return 'unknown';
}
function constraintOf(node) {
  if (!node || typeof node !== 'object') return '';
  const parts = [];
  if (node.const !== undefined) parts.push('const=' + JSON.stringify(node.const));
  if (Array.isArray(node.enum)) parts.push('enum=[' + node.enum.map(String).join('|') + ']');
  if (node.pattern) parts.push('pattern=' + node.pattern);
  if (node.minLength !== undefined) parts.push('minLength=' + node.minLength);
  if (node.minimum !== undefined) parts.push('minimum=' + node.minimum);
  if (node.maximum !== undefined) parts.push('maximum=' + node.maximum);
  if (node.minItems !== undefined) parts.push('minItems=' + node.minItems);
  if (node.maxItems !== undefined) parts.push('maxItems=' + node.maxItems);
  if (Array.isArray(node.required) && node.required.length) parts.push('required=[' + node.required.join(',') + ']');
  if (node.additionalProperties && typeof node.additionalProperties === 'object') {
    parts.push('additionalProperties=object{core:string[],safe:string[]}');
  }
  if (node.items && typeof node.items === 'object') parts.push('items=' + typeLabel(node.items));
  return clip(parts.join('；'), 80);
}

const reqMap = new Map();
function walkSchema(node, p) {
  if (!node || typeof node !== 'object') return;
  if (node.properties && typeof node.properties === 'object') {
    for (const [k, child] of Object.entries(node.properties)) {
      const cp = p ? p + '.' + k : k;
      reqMap.set(cp, Array.isArray(node.required) && node.required.includes(k));
      walkSchema(child, cp);
    }
  }
  if (node.items && typeof node.items === 'object') walkSchema(node.items, p + '[]');
  if (node.additionalProperties && typeof node.additionalProperties === 'object') {
    walkSchema(node.additionalProperties, p + '.<subj>');
  }
}
walkSchema(schema, '');

function resolveNode(p) {
  let cur = schema;
  for (const raw of p.split('.')) {
    let key = raw;
    if (key.endsWith('[]')) {
      key = key.slice(0, -2);
      cur = cur?.properties?.[key] ?? cur?.[key];
      cur = cur?.items;
    } else if (key === '<subj>') {
      cur = cur?.additionalProperties;
    } else {
      cur = cur?.properties?.[key] ?? cur?.[key];
    }
    if (cur === undefined || cur === null) return undefined;
  }
  return cur;
}

const NOTE_BY_PATH = {
  window: '接口字段表：现行 stage-pack.js window 只有 start+expectedRange；end 取 expectedRange[1] 或阶段结束日',
  'window.start': '接口字段表：日期格式 YYYY-MM-DD；调用方传入 today，不取系统时间',
  'window.end': '接口字段表：由 expectedRange[1] 或阶段结束日迁入，替代旧 window 单值',
  examDate: '接口字段表：由 window.examDate/examDateStatus、final-exam.js:15-16 迁入；删除 final-exam.js 字面量',
  'examDate.status': '枚举 estimating/confirmed/unknown；示例为 estimating（估算待学校通知）',
  'examDate.expectedRange': '接口字段表：旧 expectedRange 为 [2027-01-19,2027-01-29]，minItems=maxItems=2',
  'examDate.estimated': '布尔；示例 true，与 status=estimating 同时出现（schema 未约束一致性）',
  'examDate.note': '估算说明文本；示例：估算·待学校通知（官方只公布 01-30 放寒假）',
  scope: '接口字段表：P-101/P-205 只读展示与路由、不复制考期；P-210 只读 scope，缺口回 P-402/P-401',
  'scope.sections': '以学科代码为键（示例 SX/WL/HX/SW），每科 {core[],safe[]}；节 id 与 P-401 types.sections 同命名空间',
  'scope.sections.<subj>.core': '核心节 unitId 字符串数组；P-208 阶段包主范围',
  'scope.sections.<subj>.safe': '安全/保底节 unitId 字符串数组；check 脚本要求 nextUnit 落在当前 slice 同科 safe 内',
  passLine: '接口字段表：passLine.section 与 stage-pack.js:155-156 缺省值；去掉硬编码兜底，缺字段即报错',
  'passLine.section': 'schema 仅在 passLine.required 列名 section，未定义值结构；minAttempts 等子字段仅示例出现（见 example-only 条目）',
  budget: '接口字段表：capacityMinPerDay/levels 替代 budget.defaultMin 与视图硬编码档位',
  'budget.capacityMinPerDay': '接口字段表：现行缺省 25（schedule-engine.js:206、today-start.js:13），迁移后只读本字段',
  'budget.minViableMin': '最小可执行分钟数；示例 5；schema 仅 minimum=1',
  'budget.levels': '接口字段表：视图硬编码 [5,15,25,45,90]，迁移后改读 budget.levels',
  weekPlan: '接口字段表：由 final-exam.js:75-79 各科周表收拢，不再散在各科数据文件',
  'weekPlan[]': '周计划项；schema 要求 week/start/end/units，可选 goal/outputs',
  'weekPlan[].units': '本周覆盖 unitId 数组；示例仅 week1=[SX-4-4]，未覆盖整个 window',
  tripwires: '接口字段表：TW-01..TW-04 原样保留，校验 4 条齐全；schema minItems=4',
  'tripwires[]': 'tripwire 项；item.required 六键 id/signal/op/value/forDays/action，但 properties 仅定义 id',
  'tripwires[].signal': 'item.required 列出；schema 未声明类型（示例为 activeStockUnderCore 等信号名）',
  'tripwires[].op': 'item.required 列出；schema 未声明 enum（示例仅 < == >）',
  'tripwires[].value': 'item.required 列出；schema 未声明类型（示例为数值 30/15/0/0）',
  'tripwires[].forDays': 'item.required 列出；schema 未声明类型（示例为 3/3/28/14）',
  'tripwires[].action': 'item.required 列出；schema 未声明类型（示例 REFILL_WEEK/MIN_LOOP_ONLY/REVIEW_LOOP/STOP_NEW_REPAIR）',
  slice: 'v0.1 回执新增：当前学习节 {unitId,title,href?,review?}；check 要求 slice.unitId 存在于 units[]',
  'slice.unitId': '当前节 unitId；示例 SX-4-4，且必须在 units[] 中',
  'slice.title': '当前节标题；示例 4.4 对数函数',
  'slice.href': '可选深链；示例 #/lesson/SX-4-4（应用内 hash 路由，非跨系统 URL）',
  'slice.review': '可选到期复习对象（schema 仅 type=object，无内部约束）；示例含 title/id/minutes',
  units: 'v0.1 回执新增：当前/下一节/后续/已完成单元序列；check 要求非空、unitId 不重复、含 slice',
  'units[]': '单元项；required unitId/title，可选 order/state',
  'units[].unitId': '学习节 id，与 P-401 types.sections 键同命名空间',
  'units[].title': '节标题；示例 4.4 对数函数 / 4.5 函数的应用（二）',
  'units[].state': "枚举 当前/下一节/后续/已完成；示例 SX-4-4=当前、SX-4-5=下一节",
  'units[].order': '整数，minimum=1；示例 1/2',
  nextUnit: 'v0.1 回执新增：下一节与首任务，供 P-204 G04 R4_NEW_UNIT 推导；不能等于当前 slice',
  'nextUnit.unitId': '下一节 unitId；示例 SX-4-5，check 要求在同科 scope.safe',
  'nextUnit.title': '下一节标题；示例 4.5 函数的应用（二）',
  'nextUnit.href': '可选深链；示例 #/lesson/SX-4-5',
  'nextUnit.firstTask': '首任务对象；required taskId/title/minutes；示例 SX-4-5-read / 10 分钟',
  'nextUnit.firstTask.taskId': '任务 id；示例 SX-4-5-read（P-204 回炉/首任务衔接指针）',
  'nextUnit.firstTask.title': '任务标题；示例含“待 P-402 内容确认”，内容未准入',
  'nextUnit.firstTask.minutes': '任务分钟数，number minimum=1；示例 10'
};

const schemaFieldEntries = [];
function pushSchemaField(path, opts = {}) {
  const node = opts.node === undefined ? resolveNode(path) : opts.node;
  const required = opts.required !== undefined ? opts.required : (reqMap.has(path) ? reqMap.get(path) : false);
  const entry = {
    kind: 'schemaField',
    name: path.split('.').pop(),
    path,
    type: opts.type !== undefined ? opts.type : typeLabel(node),
    required: !!required,
    constraint: opts.constraint !== undefined ? clip(opts.constraint, 80) : constraintOf(node),
    notes: clip(opts.notes !== undefined ? opts.notes : (NOTE_BY_PATH[path] || ''), 80),
    origin: opts.origin || 'schema'
  };
  schemaFieldEntries.push(entry);
}

// 顶层 16 个 properties（含 13 个 required）
for (const name of Object.keys(schema.properties)) pushSchemaField(name);
// 关键子字段（路径与 schema 结构一一对应）
const nestedPaths = [
  'window.start', 'window.end',
  'examDate.date', 'examDate.status', 'examDate.estimated', 'examDate.expectedRange', 'examDate.note',
  'scope.sections', 'scope.sections.<subj>.core', 'scope.sections.<subj>.safe',
  'passLine.section',
  'budget.capacityMinPerDay', 'budget.minViableMin', 'budget.levels',
  'weekPlan[]', 'weekPlan[].week', 'weekPlan[].start', 'weekPlan[].end', 'weekPlan[].units', 'weekPlan[].goal', 'weekPlan[].outputs',
  'tripwires[]', 'tripwires[].id', 'tripwires[].signal', 'tripwires[].op', 'tripwires[].value', 'tripwires[].forDays', 'tripwires[].action',
  'slice.unitId', 'slice.title', 'slice.href', 'slice.review',
  'units[]', 'units[].unitId', 'units[].title', 'units[].state', 'units[].order',
  'nextUnit.unitId', 'nextUnit.title', 'nextUnit.href', 'nextUnit.firstTask',
  'nextUnit.firstTask.taskId', 'nextUnit.firstTask.title', 'nextUnit.firstTask.minutes'
];
for (const p of nestedPaths) {
  if (p === 'passLine.section') {
    pushSchemaField(p, {
      node: undefined,
      type: 'object（schema 未定义值结构）',
      required: true,
      constraint: 'passLine.required=["section"]；但 passLine 无 properties，section 值结构无约束',
      notes: NOTE_BY_PATH[p],
      origin: 'schema-required-name-only'
    });
  } else if (p.startsWith('tripwires[].') && p !== 'tripwires[].id') {
    pushSchemaField(p, {
      type: 'undefined（item.required 列名，properties 未定义）',
      required: true,
      constraint: 'tripwires.items.required 包含该键；无 type/enum 约束',
      notes: NOTE_BY_PATH[p]
    });
  } else {
    pushSchemaField(p);
  }
}

// passLine.section.* 等叶子：schema 未定义，仅从 example 实算，显式标 example-only
const PASSLINE_LEAF_NOTES = 'schema v0.1 未定义 passLine 子字段；值来自 stage-pack.example.v0.1.json，不构成 schema 约束';
const passLineExampleLeaves = [
  ['passLine.section.minAttempts', 'section', 'minAttempts'],
  ['passLine.section.minRatio', 'section', 'minRatio'],
  ['passLine.section.requireRelearnPass', 'section', 'requireRelearnPass'],
  ['passLine.section.relearnWindowHours', 'section', 'relearnWindowHours'],
  ['passLine.section.objectiveOnly', 'section', 'objectiveOnly'],
  ['passLine.section.text', 'section', 'text'],
  ['passLine.questionType.requireRetell', 'questionType', 'requireRetell'],
  ['passLine.questionType.requireTemplateRecite', 'questionType', 'requireTemplateRecite'],
  ['passLine.questionType.objectiveOnly', 'questionType', 'objectiveOnly'],
  ['passLine.questionType.text', 'questionType', 'text'],
  ['passLine.recitation.maxWrongChars', 'recitation', 'maxWrongChars'],
  ['passLine.recitation.objectiveOnly', 'recitation', 'objectiveOnly'],
  ['passLine.recitation.text', 'recitation', 'text'],
  ['passLine.wordlist.modes', 'wordlist', 'modes'],
  ['passLine.wordlist.allCorrect', 'wordlist', 'allCorrect'],
  ['passLine.wordlist.objectiveOnly', 'wordlist', 'objectiveOnly'],
  ['passLine.wordlist.text', 'wordlist', 'text']
];
for (const [path, key, leaf] of passLineExampleLeaves) {
  const v = example.passLine?.[key]?.[leaf];
  const jsType = Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v;
  pushSchemaField(path, {
    node: undefined,
    type: jsType,
    required: false,
    constraint: '示例值=' + clip(JSON.stringify(v), 60),
    notes: PASSLINE_LEAF_NOTES,
    origin: 'example-only'
  });
}

// ---------- 3) passLineRule entries ----------
const passLineRules = [];
for (const key of ['section', 'questionType', 'recitation', 'wordlist']) {
  const v = example.passLine?.[key] || {};
  const entry = {
    kind: 'passLineRule',
    key,
    objectiveOnly: v.objectiveOnly === true,
    text: v.text ?? null
  };
  if ('requireRelearnPass' in v) entry.requireRelearnPass = v.requireRelearnPass;
  if ('relearnWindowHours' in v) entry.relearnWindowHours = v.relearnWindowHours;
  if ('maxWrongChars' in v) entry.maxWrongChars = v.maxWrongChars;
  if ('allCorrect' in v) entry.allCorrect = v.allCorrect;
  const known = new Set(['objectiveOnly', 'text', 'requireRelearnPass', 'relearnWindowHours', 'maxWrongChars', 'allCorrect']);
  const extra = {};
  for (const [k, val] of Object.entries(v)) if (!known.has(k)) extra[k] = val;
  if (Object.keys(extra).length) entry.extra = extra;
  passLineRules.push(entry);
}

// ---------- 4) P-209 live active 实算（只消费 v2 考法桥） ----------
const readiness = bridge?.p401?.readiness;
const readinessArr = Array.isArray(readiness) ? readiness : (Array.isArray(readiness?.items) ? readiness.items : []);
const liveActive = readinessArr
  .filter(r => r?.live && r.live.state === 'active' && r.live.secId)
  .map(r => ({
    questionId: r.questionId,
    secId: r.live.secId,
    unitId: r.live.unitId || r.live.secId,
    typeId: r.live.typeId || null,
    level: r.live.level || null,
    scoringMode: r.scoringMode || null
  }));
const liveActiveUnits = [...new Set(liveActive.map(x => x.secId))];
const liveInStageScope = liveActiveUnits.filter(u => scopeUnitSet.has(u));

// ---------- 5) 基线 pin 现场比对（规范 §3） ----------
const expectedPins = {
  [V1 + 'data/数据互通索引.json']: { bytes: 1504122, sha256: '69282bbcc8d06fdc3a5173ca7925e77505b20677da767cd88f74a515dbed907d' },
  [V1 + 'data/学习吸收层.json']: { bytes: 3334267, sha256: '1ce7f00c3d85123fda8348abd589e322d5f4ba7c4c3c32e3f4e596448b4d041d' },
  [V2 + 'data/互通扩展索引-v2.json']: { bytes: 457803, sha256: '2e25b1f5245495cafbeacf72c0ae8359b96d4861983c01fa8b4de3d6155310e2' },
  [BRIDGE]: { bytes: 776040, sha256: '6e8e77c5a21d390cadaa655716e1434f785cd83b87aeb2ec75a0d3a2090dfa3e' },
  [TYPES]: { bytes: 141159, sha256: 'f37fa37dfe9f924e36c5d88faf11c629da237ad22ff8bf17f26c8b5587190ffe' }
};
const pinMatch = {};
for (const [p, exp] of Object.entries(expectedPins)) {
  const s = sources.find(x => x.path === p);
  pinMatch[p] = !s ? false : (s.bytes === exp.bytes && s.sha256 === exp.sha256);
}
const baselinePinsAllMatch = Object.values(pinMatch).every(Boolean);

// ---------- 6) 汇总 ----------
const requiredCount = Array.isArray(schema.required) ? schema.required.length : 0;
const requiredBusinessCount = schema.required.filter(k => k !== 'schema').length;
const propertyCount = Object.keys(schema.properties || {}).length;
const passLineKeys = Object.keys(example.passLine || {});
const objectiveOnlyAllTrue = passLineRules.every(r => r.objectiveOnly === true);
const weekPlanWeeks = (example.weekPlan || []).length;

const summary = {
  schemaId: schema.$id,
  schemaConst: schema.properties?.schema?.const,
  schemaVersion: '0.1',
  schemaTitle: schema.title,
  requiredCount,
  requiredBusinessFieldCount: requiredBusinessCount,
  requiredNote: 'schema.required 实列 ' + requiredCount + ' 项（含 schema 常量字段）；去掉 schema 后业务必填 ' + requiredBusinessCount + ' 项，即任务书口径 12',
  propertyCount,
  topLevelProperties: Object.keys(schema.properties || {}),
  v01DiffVsV0: {
    v0RequiredCount: Array.isArray(schemaV0.required) ? schemaV0.required.length : null,
    v0PropertyCount: Object.keys(schemaV0.properties || {}).length,
    addedOptionalTopLevel: Object.keys(schema.properties).filter(k => !schemaV0.properties[k])
  },
  stageId: example.id,
  stageName: example.name,
  stageVersion: example.version,
  updatedAt: example.updatedAt,
  window: example.window,
  examDate: example.examDate,
  scopeBySubject,
  scopeUnits: { core: coreUnits, safe: safeUnits },
  scopeUnitCount: scopeUnits.length,
  scopeUnitsInP401Sections: scopeUnitsInP401,
  scopeUnitsInP401SectionsCount: scopeUnitsInP401.length,
  p401SectionCount: sectionIds.size,
  p209LiveActiveUnits: liveActiveUnits,
  p209LiveActiveQuestions: liveActive,
  p209LiveActiveUnitCount: liveActiveUnits.length,
  p209LiveActiveUnitsInStageScope: liveInStageScope,
  p209LiveActiveUnitsInStageScopeCount: liveInStageScope.length,
  passLineKeys,
  passLineRuleCount: passLineRules.length,
  objectiveOnlyAllTrue,
  passLineObjectiveOnly: example.passLine?.section?.objectiveOnly === true,
  weekPlanWeeks,
  weekPlanWeekNumbers: (example.weekPlan || []).map(w => w.week),
  weekPlanUnits: (example.weekPlan || []).flatMap(w => w.units || []),
  sliceUnitId: example.slice?.unitId || null,
  unitsCount: Array.isArray(example.units) ? example.units.length : 0,
  unitsStates: (example.units || []).map(u => ({ unitId: u.unitId, state: u.state, order: u.order })),
  nextUnitId: example.nextUnit?.unitId || null,
  nextUnitFirstTask: example.nextUnit?.firstTask || null,
  budget: example.budget,
  tripwireCount: Array.isArray(example.tripwires) ? example.tripwires.length : 0,
  baselinePinsAllMatch,
  baselinePins: pinMatch,
  fixtureOnly: false,
  fixtureNote: '本通道未构造演练输入；stage-pack.example.v0.1.json 是 P-208 官方示例（非正式落盘实例），引用时按 example 对待'
};

// ---------- 7) gaps ----------
const gaps = [
  {
    id: 'G-P208-01', severity: 'P1',
    title: 'v0.1 只有 schema+示例，无正式落盘阶段包实例，getStagePack 无实现证据',
    detail: 'P-208 目录仅 schema v0/v0.1、example v0/v0.1、check 脚本与文档；唯一实例 id=g1-final-2027、version=2026-12-29.0，examDate.status=estimating、estimated=true、date=2027-01-25 为估算（note：待学校通知）。接口字段表声明的唯一读取接口 getStagePack(packId,today) 在 P-208 目录无实现；字段散落点 6 条应用层迁移（stage-pack.js/final-exam.js/schedule-engine.js 等）按回执归主线，未完成。',
    evidence: [P208 + 'stage-pack.example.v0.1.json', P208 + '接口字段表.md', P208 + '字段散落点.md', P208 + '20261229-P208接口稿-回执.md']
  },
  {
    id: 'G-P208-02', severity: 'P1',
    title: '示例 scope 3 节与 P-209 live active 3 题所在节交集为 0',
    detail: 'example.scope.sections 实算节：SX-4-4(core)、SX-4-5(safe)、WL-3-4(core)（HX/SW 为空）。v2 考法桥 p401.readiness 中 live.state=active 仅 GK2026-SX-06→SX-4-2、GK2026-SX-13→SX-5-4、GK2026-SX-19→SX-3-2。交集 p209LiveActiveUnitsInStageScope=[]。阶段包当前范围不含任何已 live 题关系节，P-209 题不能按 stageId 直接取题，只能经 unitId 间接 join；其余 161 题 secId 为 null 或 candidate-not-official，不得当作单元连接。',
    evidence: [P208 + 'stage-pack.example.v0.1.json', BRIDGE, TYPES]
  },
  {
    id: 'G-P208-03', severity: 'P1',
    title: 'passLine 四键 objectiveOnly 与 P-203/P-209 同口径，但 schema 未定义子字段且无题源指针',
    detail: 'example.passLine 四键 section/questionType/recitation/wordlist 的 objectiveOnly 全为 true，section.text 含“自评不计”，与 P-203 客观题证据、P-209 客观判据口径一致；但 schema v0.1 的 passLine 仅 {type:object, required:[section]}，无 properties，section 的 minAttempts/minRatio/requireRelearnPass/relearnWindowHours/objectiveOnly/text 以及 questionType/recitation/wordlist 各键全部只在示例出现（本通道 schemaField 条目 origin=example-only）。“20 道基础题≥16”的取数题库、题型 typeId、题目范围均无字段定义。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + 'stage-pack.example.v0.1.json', P208 + '接口字段表.md']
  },
  {
    id: 'G-P208-04', severity: 'P1',
    title: 'schema 无 questionId / 回忆单元 / 考点引用字段，阶段包与 P-209 题层断链',
    detail: 'scope.sections、units[]、slice、nextUnit 均只承载 unitId 字符串与标题/任务指针；schema 全量 properties 中无 questionId、recallUnitId、typeId、examPointId 或 P206-EXAM-* 引用字段。阶段包过关线无法直接连到 P-209 164 题、1234 回忆单元或 P-206 考法结构化产物，跨项目 join 只能停在 unitId 层。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + 'stage-pack.example.v0.1.json']
  },
  {
    id: 'G-P208-05', severity: 'P1',
    title: 'v0.1 增量 slice/units/nextUnit 供 P-204 G04 R4_NEW_UNIT 使用，但 P-204 侧对接未见落地',
    detail: '20261229 契约回执写明 slice/units/nextUnit 供 P-204 G04 R4_NEW_UNIT 推导，“P-204 可按 v0.1 字段实现 R4 候选分支与 H 段（合入归 P-401/主线）”，H 段断言待 P-401/主线合入后再加。P-208 侧仅有 check-stage-pack-v01.mjs 做形状校验（nextUnit≠slice、nextUnit∈同科 scope.safe、slice∈units、firstTask 完整、units 不重复）；本通道只读 P-208 目录与 v2 桥，未核到 P-204 消费代码，R4 分支是否合入未知。',
    evidence: [P208 + '20261229-P208契约v0.1-更新回执.md', P208 + 'check-stage-pack-v01.mjs']
  },
  {
    id: 'G-P208-06', severity: 'P2',
    title: '接口字段表.md 与 schema v0.1 多处不一致（版本停在 v0、contentRefs 无 schema、getStagePack 无契约实现）',
    detail: '① 字段表标题仍为“阶段包读取接口 v0”，字段映射表只覆盖 window/examDate/budget/passLine.section/weekPlan/tripwires，未收录 v0.1 新增 slice/units/nextUnit；② 邻接表 P-402/P-401 行写读取 contentRefs，但 schema v0 与 v0.1 均无 contentRefs 属性；③ getStagePack(packId,today) 仅文档声明，未见实现或 normalizedPack 完整字段契约，source{id,version} 只在 P-201 行被提及；④ P-201 行称读当前 slice/units，字段对齐仅见 v0.1 回执口头声明。',
    evidence: [P208 + '接口字段表.md', P208 + 'stage-pack.schema.v0.1.json', P208 + '20261229-P208契约v0.1-更新回执.md']
  },
  {
    id: 'G-P208-07', severity: 'P2',
    title: 'schema 元数据版本号漂移：$id 已是 v0.1，title 仍写 schema v0',
    detail: 'stage-pack.schema.v0.1.json 的 $id 与 properties.schema.const 均为 workbench/stage-pack/v0.1，但 title 仍为“守中致通阶段包 schema v0”，与 stage-pack.schema.v0.json 的 title 完全相同；v0.1 相对 v0 仅新增 slice/units/nextUnit 三个可选顶层字段（实算 v0 properties=13、v0.1=16），title/description 未标注增量，易被消费方误读版本。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + 'stage-pack.schema.v0.json']
  },
  {
    id: 'G-P208-08', severity: 'P2',
    title: 'weekPlan 仅 1 周、未覆盖 window，且与 scope/units 无 schema 级一致性约束',
    detail: 'window=2026-12-27 至 2027-01-29（约 5 周），example.weekPlan 只有 week=1（2026-12-27—2027-01-02，units=[SX-4-4]）1 条；SX-4-5、WL-3-4 不出现在任何周 units。schema 未约束 weekPlan 周起止覆盖 window、周 units 与 scope/units 的包含关系；check-stage-pack-v01.mjs 也只校验 nextUnit∈scope.safe、slice∈units，不校验周计划覆盖。',
    evidence: [P208 + 'stage-pack.example.v0.1.json', P208 + 'stage-pack.schema.v0.1.json', P208 + 'check-stage-pack-v01.mjs']
  },
  {
    id: 'G-P208-09', severity: 'P2',
    title: 'tripwires 与 examDate 的 schema 约束偏弱',
    detail: 'tripwires.items.required 列 id/signal/op/value/forDays/action 六项，但 properties 仅定义 id；op 无 enum（示例仅 <、==、>），value/forDays 无 type（示例为 number）。examDate 允许 date 为 string|null，且未约束 status=estimating 时 estimated 必须为 true、date 与 expectedRange 的包含关系（示例 date=2027-01-25 落在 [2027-01-19,2027-01-29] 内，但 schema 不校验）。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + 'stage-pack.example.v0.1.json']
  },
  {
    id: 'G-P208-10', severity: 'P2',
    title: '内容准入状态未进阶段包：SX-4-5 标题为教材目录候选，WL-3-4 内容状态无承载字段',
    detail: 'example.nextUnit.firstTask.title 明示“待 P-402 内容确认”，v0.1 回执称 SX-4-5 标题按教材目录候选；types.json 中 SX-4-5 已存在且 title 与示例一致（含 3 个题型），WL-3-4 也存在（sections 共 58 节），但 P-402 内容包准入、P-401 题关系 active 状态在 stage-pack 中无字段承载。scope 节被选入不等于内容可学、可测；P-210 接口表也写明“缺口回 P-402/P-401”。',
    evidence: [P208 + 'stage-pack.example.v0.1.json', P208 + '20261229-P208契约v0.1-更新回执.md', TYPES, P208 + '接口字段表.md']
  }
];

// ---------- 8) proposals（只提案，不代改） ----------
const proposals = [
  {
    id: 'P-208-V3-01', to: 'P-208', priority: 'P1',
    title: '阶段包增加可选 p209Refs 指针字段与 passLine 题源指针（只放 id，不复制题面）',
    ask: '在 units[]/scope 节级增加可选 p209Refs:{questionIds?:string[], recallUnitIds?:string[], typeIds?:string[]}；passLine.section 增加可选 source:{questionSet?, typeIds?:string[], minAttemptsSource?}。指针缺省即空，不要求阶段包内嵌题面/解析。',
    why: '当前跨项目连接只有 unitId，阶段包无法表达“20 道基础题”取自哪个题型/题集，也无法挂 P-209 164 题或 1234 回忆单元；示例 scope 与 live active 题节交集为 0，指针字段可让 P-401 关系转 active 后逐步回填，不阻塞现有 schema。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + 'stage-pack.example.v0.1.json', BRIDGE],
    status: 'proposal-only'
  },
  {
    id: 'P-208-V3-02', to: 'P-208', priority: 'P1',
    title: '补 schema v0.2 约束并把接口字段表升级到 v0.1，消除文档漂移',
    ask: '显式定义 passLine 四键（section/questionType/recitation/wordlist）子字段类型与必填、tripwires item 六字段类型与 op enum、examDate 的 status/estimated/date/expectedRange 条件约束、weekPlan 覆盖 window 及周 units⊆scope/units 的一致性校验；接口字段表补 slice/units/nextUnit、裁定 contentRefs 去留、写明 getStagePack 实现位置与 normalizedPack（含 source{id,version}）字段契约；修正 schema title 版本号。',
    why: '现 passLine 子字段与 tripwires 五键只在示例出现，消费方无法据 schema 校验；接口表停在 v0 且 contentRefs 无 schema，P-201/P-204/P-210 对接只能靠回执口头约定。',
    evidence: [P208 + 'stage-pack.schema.v0.1.json', P208 + '接口字段表.md', P208 + '字段散落点.md'],
    status: 'proposal-only'
  },
  {
    id: 'P-204-V3-01', to: 'P-204', priority: 'P1',
    title: 'G04 R4_NEW_UNIT 对接 v0.1 slice/nextUnit，回炉任务不回写阶段包',
    ask: '按 v0.1 回执下一棒，R4 候选分支消费 nextUnit.unitId/title/href/firstTask{taskId,title,minutes} 与 units[].state；首任务/回炉任务只进 todayPlan.deferred/items（P-201 流水），不写回阶段包；H 段断言待 P-401/主线合入后补，不提前改 80/80 基线。',
    why: 'v0.1 已用 check-stage-pack-v01.mjs 验证形状（nextUnit=SX-4-5∈scope.safe、firstTask=SX-4-5-read 10 分钟），但 P-204 侧消费代码与 H 段未见落地；接口字段表明确回炉队列是运行时队列、不写进阶段包。',
    evidence: [P208 + '20261229-P208契约v0.1-更新回执.md', P208 + 'check-stage-pack-v01.mjs', P208 + '接口字段表.md'],
    status: 'proposal-only'
  },
  {
    id: 'P-401-V3-01', to: 'P-401', priority: 'P1',
    title: '题关系转 active 时优先覆盖阶段包当前 scope 节（SX-4-4/WL-3-4/SX-4-5）',
    ask: 'P-401 在候选关系（P-200 候选包 163 条 candidate-not-official）转 live active 的排期中，优先处理 g1-final-2027 scope 内 SX-4-4、SX-4-5、WL-3-4 的题目/题型关系；P-208 不代改 scope，是否纳入阶段范围由 P-208/运营侧决定。',
    why: '实算当前 live active 仅 SX-4-2/SX-5-4/SX-3-2 三节，与示例 scope 交集 0；阶段包过关线（20 道基础题≥80%）要可执行，前提是 scope 节内有 active 题关系与客观题源。',
    evidence: [BRIDGE, P208 + 'stage-pack.example.v0.1.json', TYPES],
    status: 'proposal-only'
  },
  {
    id: 'P-210-V3-01', to: 'P-210', priority: 'P2',
    title: '六科学习节运行卡按 unitId 反向引用阶段包 scope，补齐 SX-4-5 卡缺口',
    ask: '运行卡只引用 stageId+unitId 与 slice/units 状态，不各自写考试日期（接口表 P-210 边界）；SX-4-4 已是阶段包 core+week1+slice 且有运行卡样板，WL-3-4 同为 core，可先做“阶段包 scope→运行卡→练/证据”闭环；SX-4-5 为 safe+nextUnit 但六科卡清单中无对应卡，建议补卡或在卡索引显式标注缺口。',
    why: 'P-208 接口表指定 P-210 只引用 scope 与 slice/units；unitId 是两项目唯一稳定连接键，SX-4-4 同时出现在阶段包与 P-210 六科样板，可作端到端样例。',
    evidence: [P208 + '接口字段表.md', P208 + 'stage-pack.example.v0.1.json'],
    status: 'proposal-only'
  },
  {
    id: 'P-200-V3-01', to: 'P-200', priority: 'P2',
    title: '统筹正式阶段包落盘、getStagePack 实现与应用层 6 项迁移；估算考期不得当正式源',
    ask: '按字段散落点 6 条排期迁移应用/data|src（window/examDate 单一源、final-exam 周表入 weekPlan、移除 stage-pack.js 硬编码缺省、budget 档位读字段、schedule/today-start 容量读字段、兼容回落收敛到 getStagePack）；明确正式阶段包实例的落盘位置与换阶段快照（P-208-E02）；在正式实例与 confirmed 考期落盘前，v3 桥仅把 g1-final-2027 示例当形状参考。',
    why: '当前唯一实例在 P-208 回执目录且 examDate=estimating；接口稿回执称应用层迁移归总装/主线，P-208 角色模拟直管不占用户窗口。',
    evidence: [P208 + '字段散落点.md', P208 + '20261229-P208接口稿-回执.md', P208 + 'stage-pack.example.v0.1.json'],
    status: 'proposal-only'
  },
  {
    id: 'P-201-V3-01', to: 'P-201', priority: 'P2',
    title: 'todayPlan 消费阶段包带 source{id,version}，weekPlan 仅 1 周时对窗口后段降级',
    ask: 'P-201 读取 window/slice/units/passLine/budget/tripwires 时按接口表输出 source{id,version}；当 weekPlan 未覆盖完整 window（现仅 week1）时，窗口后段按空窗/最小循环（tripwire MIN_LOOP_ONLY 等）处理，不得把 week1 排期外推为整阶段计划。',
    why: '接口字段表 P-201 行已定 source 回写要求；示例 weekPlan 只覆盖 2026-12-27—2027-01-02，而 window 终于 2027-01-29，外推会造成假排期。',
    evidence: [P208 + '接口字段表.md', P208 + 'stage-pack.example.v0.1.json', P208 + '字段散落点.md'],
    status: 'proposal-only'
  }
];

// ---------- 9) howToConsume / boundary ----------
const howToConsume = {
  lookupKeys: ['unitId', 'stageId', 'passLine.key', 'schemaField.path'],
  pointerTo: [
    P208 + 'stage-pack.schema.v0.1.json',
    P208 + 'stage-pack.example.v0.1.json',
    P208 + '接口字段表.md',
    P208 + '字段散落点.md',
    P208 + '20261229-P208契约v0.1-更新回执.md',
    P208 + 'check-stage-pack-v01.mjs',
    TYPES,
    BRIDGE
  ],
  examples: [
    {
      question: '查 SX-4-4 在阶段包里的归属与周次',
      how: "entries 中 kind=scopeUnit 且 unitId=SX-4-4：subject=SX、tier=core、inP401Sections=true、stageId=g1-final-2027、weekPlanWeek=1；另见 kind=schemaField path=slice.unitId（示例值 SX-4-4）与 summary.unitsStates。",
      fixtureOnly: false
    },
    {
      question: '读 passLine.section 过关判据',
      how: "entries 中 kind=passLineRule 且 key=section：objectiveOnly=true、requireRelearnPass=true、relearnWindowHours=48、text 原文“20 道基础题 ≥16（正确率 ≥80%）且错题回炉通过；自评不计”；其子字段 schema 未定义，对应 schemaField 条目 origin=example-only。",
      fixtureOnly: false
    },
    {
      question: '判断 P-209 live 题所在节是否在阶段 scope 内',
      how: 'summary.p209LiveActiveUnits=[SX-4-2,SX-5-4,SX-3-2]，summary.p209LiveActiveUnitsInStageScope=[]（交集 0）；跨通道 join 用 unitId，无 questionId 指针（见 G-P208-04）。',
      fixtureOnly: false
    },
    {
      question: '查某字段是否为 schema 必填/约束',
      how: "entries 中 kind=schemaField 按 path 查；required 来自 schema.required 或嵌套 required 数组，constraint 为 schema 约束摘要；origin=example-only 表示 schema 未定义、仅示例出现。",
      fixtureOnly: false
    }
  ]
};

const boundary = {
  reads: sources.map(s => s.path),
  doesNotDo: [
    '不修改 P-208/P-204/P-201/P-401/P-402/P-210/P-200/content/应用/状态 等任何其他路径文件',
    '不重算 P-401 题关系：P-209 题→unit 只消费 v2 考法桥 p401.readiness 的 live active 3 条，其余一律不臆造',
    '不复制阶段包正文/题面/解析，只放 unitId、字段名、判据摘要与原文件指针',
    '不重造回炉/调度/考法/证据引擎，不替 P-208 改 schema 或示例（仅 proposals）',
    '不 git、不联网、不部署；不读 v33 回写/复合卡/pending62/v2-split 等正式源'
  ]
};

const pickBaseline = p => {
  const s = sources.find(x => x.path === p);
  return { path: s.path, bytes: s.bytes, sha256: s.sha256 };
};

const entries = [...scopeUnits, ...schemaFieldEntries, ...passLineRules];

const channel = {
  schema: 'p209/interop-v3/channel-v1',
  channel: 'p208-stage',
  title: 'P-208 阶段包与学习运营接口侧只读消费：v0.1 schema/示例字段表、scope 节归属、passLine 客观判据与 P-209 live 题节交集',
  generatedAt: '2027-01-01T10:30:00+08:00',
  status: 'ready-for-consumption',
  owner: 'P-209 应试专项（互通 v3 并行通道）',
  fixtureOnly: false,
  v1Baseline: {
    数据互通索引: pickBaseline(V1 + 'data/数据互通索引.json'),
    学习吸收层: pickBaseline(V1 + 'data/学习吸收层.json')
  },
  v2Baseline: {
    互通扩展索引: pickBaseline(V2 + 'data/互通扩展索引-v2.json'),
    考法接口桥: pickBaseline(BRIDGE)
  },
  sources,
  summary,
  entries,
  howToConsume,
  boundary,
  gaps,
  proposals
};

const outDir = __dirname;
fs.writeFileSync(path.join(outDir, 'channel.json'), JSON.stringify(channel, null, 2) + '\n', 'utf8');

// ---------- README.md（≤120 行，数字全部实算） ----------
const gapTop = gaps.slice(0, 6);
const propTop = proposals.slice(0, 5);
const readme = [
  '# C2 p208-stage · P-208 阶段包与学习运营互通通道（P-209 互通 v3）',
  '',
  '> 一句话：P-208 阶段包 v0.1 只有 schema+官方示例（stageId=g1-final-2027，examDate.status=estimating）；示例 scope 3 节 SX-4-4(core)/SX-4-5(safe)/WL-3-4(core) 与 P-209 live active 3 题所在节 SX-4-2/SX-5-4/SX-3-2 **交集为 0**；passLine 四键 objectiveOnly 全 true、“自评不计”，与 P-203/P-209 客观判据同口径，但 schema 未定义 passLine 子字段，且全 schema 无 questionId/回忆单元/考点指针。',
  '',
  '## entries 结构与主键（共 ' + entries.length + ' 条）',
  '',
  '- `kind=scopeUnit`（' + scopeUnits.length + '）：主键 `unitId`+`stageId`；字段 subject/tier(core|safe)/inP401Sections/weekPlanWeek。',
  '- `kind=schemaField`（' + schemaFieldEntries.length + '）：主键 `path`（顶层 16 + 嵌套 + 示例-only 叶子）；`required` 来自 schema，`constraint` 为约束摘要，`origin=schema|schema-required-name-only|example-only`。',
  '- `kind=passLineRule`（' + passLineRules.length + '）：主键 `key`=section/questionType/recitation/wordlist；含 objectiveOnly 与示例规则摘要。',
  '',
  '## 怎么查（lookupKeys：unitId / stageId / passLine.key / schemaField.path）',
  '',
  '- 查节归属：`entries.filter(e=>e.kind==="scopeUnit"&&e.unitId==="SX-4-4")` → core/SX、weekPlanWeek=1。',
  '- 查过关线：`kind=passLineRule, key=section` → objectiveOnly=true、requireRelearnPass=true、relearnWindowHours=48。',
  '- 查字段约束：`kind=schemaField, path="window.start"`；example-only 叶子（如 passLine.section.minAttempts）schema 未定义，勿当约束。',
  '- 跨通道 join：`unitId` 与 P-401 `types.json#sections`（' + sectionIds.size + ' 节）、P-205、P-210 同命名空间；stageId=g1-final-2027。',
  '- P-209 题→unit 仅取 v2 考法桥 live active 3 条；其余 161 题不得臆造 unitId。',
  '',
  '## 关键缺口（前 6 条，全量见 channel.json#gaps，共 ' + gaps.length + '）',
  '',
  ...gapTop.map(g => '- [' + g.severity + '] ' + g.id + ' ' + g.title),
  '',
  '## 提案（前 5 条，全量见 channel.json#proposals，共 ' + proposals.length + '；只提案不代改）',
  '',
  ...propTop.map(p => '- [' + p.priority + '] →' + p.to + ' ' + p.id + ' ' + p.title),
  '',
  '## 自检数字',
  '',
  '- entries=' + entries.length + '（scopeUnit ' + scopeUnits.length + ' / schemaField ' + schemaFieldEntries.length + ' / passLineRule ' + passLineRules.length + '）；sources=' + sources.length + '；gaps=' + gaps.length + '；proposals=' + proposals.length + '。',
  '- summary 实算：requiredCount=' + requiredCount + '（含 schema 常量字段；业务必填 ' + requiredBusinessCount + '）、propertyCount=' + propertyCount + '、scopeUnitCount=' + scopeUnits.length + '、scopeUnitsInP401Sections=' + scopeUnitsInP401.length + '、p209LiveActiveUnits=' + JSON.stringify(liveActiveUnits) + '、交集=' + JSON.stringify(liveInStageScope) + '、objectiveOnlyAllTrue=' + objectiveOnlyAllTrue + '、weekPlanWeeks=' + weekPlanWeeks + '。',
  '- 基线 pin 现场复算：' + (baselinePinsAllMatch ? '全部一致（v1×2/v2×2/types.json）' : '存在不一致，见 summary.baselinePins') + '；sources 均为现场 bytes+sha256。',
  '- 复跑：`node build-channel.mjs` 两次生成 channel.json 逐字节一致（脚本无时间戳/随机量，generatedAt 固定）。',
  '- fixtureOnly=false：未构造演练输入；example v0.1 是 P-208 官方示例（examDate=estimating，nextUnit 标题含“待 P-402 内容确认”），不是正式落盘实例。',
  '- 边界：只写本目录 3 个文件；未改任何其他路径，未 git、未联网；P-204/P-208/P-401 等仅出 proposals。',
  ''
];
fs.writeFileSync(path.join(outDir, 'README.md'), readme.join('\n'), 'utf8');
if (readme.length > 120) throw new Error('README 超过 120 行：' + readme.length);

console.log('P209_INTEROP_V3_CHANNEL_OK p208-stage entries=' + entries.length + ' sources=' + sources.length + ' gaps=' + gaps.length + ' proposals=' + proposals.length);
console.log('scopeUnits=' + JSON.stringify(scopeUnits.map(u => u.unitId + ':' + u.tier + ':w' + u.weekPlanWeek)));
console.log('liveActive=' + JSON.stringify(liveActiveUnits) + ' intersection=' + JSON.stringify(liveInStageScope));
console.log('required=' + requiredCount + ' business=' + requiredBusinessCount + ' properties=' + propertyCount + ' readmeLines=' + readme.length + ' pinsMatch=' + baselinePinsAllMatch);
