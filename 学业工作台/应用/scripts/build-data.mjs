#!/usr/bin/env node
/**
 * build-data.mjs — content/ → 应用/src/data、data/quiz-bank 与 data/card-content 的生成器（P1-5 骨架）
 *
 * 用法：
 *   node scripts/build-data.mjs                 # 生成到 <产品根>/应用
 *   node scripts/build-data.mjs --check         # 只校验，不写任何文件
 *   node scripts/build-data.mjs --out <dir>     # 生成到指定目录（保持 应用/ 内部结构）
 *   node scripts/build-data.mjs --content <dir> # 指定 content/ 目录
 *   node scripts/build-data.mjs --root <dir>    # 指定产品根（默认由脚本位置推断）
 *   node scripts/build-data.mjs --strict-counts # 计数与台账不符时判失败
 *   node scripts/build-data.mjs --quiet         # 只输出错误与汇总
 *
 * 退出码：0 成功；1 校验失败；2 参数/环境错误。
 *
 * 设计约束（见 OUTPUT/schema.md）：
 *   1. 只读 content/，不改 content/；生成 src/data.js、data/quiz-bank.js 与 data/card-content。
 *   2. 幂等：同一输入重复运行，输出字节一致；未变化的文件不重写。
 *   3. 生成物只用产品根相对路径，禁止盘符与本机绝对路径。
 *   4. 对象键顺序固定：契约键在前，其余键按字典序追加。
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

/* ------------------------------------------------------------------ *
 * 常量
 * ------------------------------------------------------------------ */

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_PATH);

/** DATA 的 12 个顶层键，顺序即输出顺序；subtables 已并入 data/subview/ */
const DATA_KEYS = [
  'manifest', 'methods', 'boards', 'tools', 'sections',
  'tables', 'cards', 'quiz', 'periodic', 'logic', 'logicMethods', 'contentDebt'
];

/** 各顶层键在 core.js 里的固定键序；未列出的键按字典序排在后面 */
const KEY_ORDER = {
  manifest: ['schema', 'updated', 'status', 'products', 'global', 'knownIssues'],
  methods: ['schemaVersion', 'kind', 'source', 'schema', 'updated', 'routeScheme', 'actions', 'methods'],
  boards: ['schema', 'generatedFrom', 'updated', 'total', 'boards'],
  tools: ['schema', 'generatedFrom', 'updated', 'total', 'groups', 'tools'],
  sections: ['schema', 'generatedFrom', 'updated', 'total', 'quicklook', 'sections'],
  tables: ['schema', 'generatedFrom', 'updated', 'total', 'note', 'tables'],
  quiz: ['schemaVersion', 'kind', 'source', 'count', 'bank', 'chunks', 'bySubject', 'byBoard', 'byType', 'answerPolicy'],
  periodic: ['schema', 'updated', 'source', 'note', 'categories', 'elements'],
  logic: ['schemaVersion', 'generatedAt', 'source', 'counts', 'levels', 'branches', 'layers', 'subjects', 'edges'],
  logicMethods: ['schemaVersion', 'generatedAt', 'source', 'counts', 'levels', 'panels'],
  contentDebt: ['schema', 'generated', 'source', 'method', 'totals', 'unassigned', 'byBoard', 'bySubject', 'p2', 'm5d2']
};

/** cards 数组项的固定键序（与旧 DATA.cards 一致） */
const CARD_FIELDS = ['id', 'bid', 'subject', 'board', 'title', 'tools'];

/** 题库按题号前缀归属学科（与 src/modules/practice-run.js 的 quizSubject 同口径） */
const QUIZ_SUBJECT_BY_CODE = { HX: '化学', SW: '生物', SX: '数学', WL: '物理', YW: '语文', YY: '英语' };
function quizSubjectOf(q) {
  if (!q) return '其他';
  if (q.s) return q.s;
  const parts = String(q.no || '').toUpperCase().split('-');
  for (const p of parts.slice(0, 2)) {
    if (QUIZ_SUBJECT_BY_CODE[p]) return QUIZ_SUBJECT_BY_CODE[p];
  }
  return '其他';
}
/* 题库按学科拆片：键是学科名，值是 data/quiz-bank/ 下的文件名；顺序固定以保证幂等 */
const QUIZ_CHUNK_FILES = { 语文: 'yw.js', 数学: 'sx.js', 英语: 'yy.js', 物理: 'wl.js', 化学: 'hx.js', 生物: 'sw.js', 其他: 'qt.js' };
const QUIZ_CHUNK_ORDER = ['语文', '数学', '英语', '物理', '化学', '生物', '其他'];

/** 台账计数（数据契约.md），仅用于 --check 报告与 --strict-counts */
const LEDGER = {
  boards: 43,
  cards: 1881,
  questions: 1123,
  methods: 18,
  tools: 17
};

/* 盘符：前面不能是字母，避免把 https:// 里的 s:/ 误判为盘符 */
const DRIVE_LETTER = /(^|[^A-Za-z])[A-Za-z]:[\\/]/;
const ABS_POSIX = /(^|[\s"'(=,:])\/(?:home|Users|mnt|tmp|var|opt|private)\//;

/* ------------------------------------------------------------------ *
 * 参数解析
 * ------------------------------------------------------------------ */

function parseArgs(argv) {
  const opts = {
    root: null,
    content: null,
    out: null,
    check: false,
    strictCounts: false,
    quiet: false,
    help: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      const v = argv[i + 1];
      if (v == null) usageError(`参数 ${a} 缺少值`);
      i += 1;
      return v;
    };
    if (a === '--check') opts.check = true;
    else if (a === '--out') opts.out = path.resolve(next());
    else if (a === '--content') opts.content = path.resolve(next());
    else if (a === '--root') opts.root = path.resolve(next());
    else if (a === '--strict-counts') opts.strictCounts = true;
    else if (a === '--quiet' || a === '-q') opts.quiet = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else usageError(`未知参数：${a}`);
  }
  return opts;
}

function usageError(msg) {
  console.error(`错误：${msg}`);
  console.error('用法：node scripts/build-data.mjs [--check] [--out <dir>] [--content <dir>] [--root <dir>] [--strict-counts] [--quiet]');
  process.exit(2);
}

/* ------------------------------------------------------------------ *
 * 路径与读写
 * ------------------------------------------------------------------ */

function resolvePaths(opts) {
  // 脚本默认位于 <产品根>/应用/scripts/，产品根即上两级
  const root = opts.root || path.resolve(SCRIPT_DIR, '..', '..');
  const contentDir = opts.content || path.join(root, 'content');
  const appDir = path.join(root, '应用');
  const outDir = opts.out || appDir;
  return { root, contentDir, appDir, outDir };
}

function readJson(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new BuildError(`无法读取 ${rel(file)}：${e.message}`);
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new BuildError(`${rel(file)}：JSON 解析失败（${e.message}）`);
  }
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new BuildError(`无法读取 ${rel(file)}：${e.message}`);
  }
}

function exists(p) {
  try { return fs.statSync(p).isFile(); } catch (e) { return false; }
}

function listFiles(dir, ext) {
  try {
    return fs.readdirSync(dir)
      .filter((f) => f.endsWith(ext))
      .sort();
  } catch (e) {
    return [];
  }
}

/** 产品根相对路径，统一正斜杠，禁止盘符 */
function rel(p, root) {
  let r = path.relative(root || PROCESS_ROOT, p).split(path.sep).join('/');
  if (!r || r.startsWith('..')) r = p.split(path.sep).join('/');
  return r;
}

let PROCESS_ROOT = process.cwd();

class BuildError extends Error {
  constructor(message, details) {
    super(message);
    this.name = 'BuildError';
    this.details = details || null;
  }
}

/* ------------------------------------------------------------------ *
 * 校验
 * ------------------------------------------------------------------ */

const SCHEMA_VERSION = 'content/v1';
const PROV_STATES = ['exact', 'fuzzy', 'partial', 'composed', 'base-only', 'src-only', 'none'];
const QUIZ_TYPES = ['判断', '单选', '分类', '主观'];
const METHOD_ACTIONS = ['diverge', 'structure', 'validate'];
const CARD_LIFECYCLE = ['active', 'reference', 'archive'];
const PUBLISH_STATES = ['verified', 'active-with-debt', 'draft'];

class Report {
  constructor() {
    this.errors = [];
    this.warnings = [];
  }
  error(where, field, message) {
    this.errors.push({ where, field, message });
  }
  warn(where, field, message) {
    this.warnings.push({ where, field, message });
  }
  get ok() { return this.errors.length === 0; }
  print(quiet) {
    for (const w of this.warnings) {
      if (!quiet) console.warn(`警告  ${w.where}  ${w.field}: ${w.message}`);
    }
    for (const e of this.errors) {
      console.error(`错误  ${e.where}  ${e.field}: ${e.message}`);
    }
  }
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

/** 校验板块文件；返回规范化后的 { board, cards } */
function validateBoardFile(file, doc, report, root, seenCardIds) {
  const where = rel(file, root);
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    report.error(where, '$', '顶层必须是对象');
    return null;
  }
  if (doc.schemaVersion !== SCHEMA_VERSION) {
    report.error(where, 'schemaVersion', `必须是 "${SCHEMA_VERSION}"，实际 ${JSON.stringify(doc.schemaVersion)}`);
  }
  if (doc.kind !== 'knowledge-board') {
    report.error(where, 'kind', `必须是 "knowledge-board"，实际 ${JSON.stringify(doc.kind)}`);
  }
  /* source：契约写的是字符串，实际 content/ 用对象 { file, version, dataRev, ... }；两种都接受 */
  const src = doc.source;
  if (src == null || src === '') {
    report.error(where, 'source', '必填：来源信息（字符串或含 file 的对象）');
  } else if (typeof src === 'object') {
    if (!isNonEmptyString(src.file)) report.error(where, 'source.file', '对象形式的 source 必须给出 file');
    const joined = JSON.stringify(src);
    if (DRIVE_LETTER.test(joined)) report.error(where, 'source', `含盘符路径：${joined.slice(0, 80)}`);
  } else if (typeof src === 'string') {
    if (DRIVE_LETTER.test(src)) report.error(where, 'source', `含盘符路径：${src}`);
    if (src.startsWith('/') || src.startsWith('\\')) report.error(where, 'source', `必须是相对路径：${src}`);
  } else {
    report.error(where, 'source', `类型非法：${typeof src}`);
  }

  const board = doc.board;
  if (!board || typeof board !== 'object') {
    report.error(where, 'board', '必填：板块元数据对象');
    return null;
  }
  for (const f of ['id', 'subject', 'title']) {
    if (!isNonEmptyString(board[f])) report.error(where, `board.${f}`, '必填且不能为空');
  }
  if (board.status && !['active', 'reference', 'archive'].includes(board.status)) {
    report.warn(where, 'board.status', `未知状态 "${board.status}"（允许 active/reference/archive）`);
  }
  if (!isNonEmptyString(board.id)) return null;

  const cards = doc.cards;
  if (!Array.isArray(cards)) {
    report.error(where, 'cards', '必填：数组');
    return { board, cards: [] };
  }
  if (Number.isInteger(doc.cardCount) && doc.cardCount !== cards.length) {
    report.warn(where, 'cardCount', `声明 ${doc.cardCount}，实际 ${cards.length}`);
  }
  if (Number.isInteger(board.declaredCount) && board.declaredCount !== cards.length) {
    report.warn(where, 'board.declaredCount', `声明 ${board.declaredCount}，实际 ${cards.length}`);
  }

  cards.forEach((card, i) => {
    const id = card && card.id;
    const cid = isNonEmptyString(id) ? id : `#${i}`;
    if (!isNonEmptyString(id)) {
      report.error(where, `cards[${i}].id`, `第 ${i + 1} 张卡缺少 id`);
    } else if (seenCardIds.has(id)) {
      report.error(where, `cards[${i}].id`, `卡 id 重复：${id}（首次出现在 ${seenCardIds.get(id)}）`);
    } else {
      seenCardIds.set(id, where);
    }
    if (card.bid && board.id && card.bid !== board.id) {
      report.error(where, `cards[${i}].bid`, `${cid} 的 bid="${card.bid}" 与所属板块 "${board.id}" 不一致`);
    }
    if (card.lifecycle && !CARD_LIFECYCLE.includes(card.lifecycle)) {
      report.error(where, `cards[${i}].lifecycle`, `${cid} 取值非法：${card.lifecycle}`);
    }
    if (card.publishState && !PUBLISH_STATES.includes(card.publishState)) {
      report.error(where, `cards[${i}].publishState`, `${cid} 取值非法：${card.publishState}`);
    }
    if (card.prov) {
      if (typeof card.prov !== 'object') report.error(where, `cards[${i}].prov`, `${cid} 必须是对象`);
      else {
        /* 契约写 prov.state，实际 content/ 用 prov.st；两者都认，都没有才算缺 */
        const st = card.prov.state !== undefined ? card.prov.state : card.prov.st;
        if (!PROV_STATES.includes(st)) {
          report.error(where, `cards[${i}].prov.state`, `${cid} 缺少合法 state/st（${PROV_STATES.join('/')}）`);
        }
      }
    }
  });

  return { board, cards };
}

/** 校验题库文件；兼容 数组 与 { questions: [] } 两种外壳 */
function validateQuizFile(file, doc, report, root) {
  const where = rel(file, root);
  const list = Array.isArray(doc) ? doc : (doc && Array.isArray(doc.questions) ? doc.questions : null);
  if (!list) {
    report.error(where, '$', '题库必须是数组，或含 questions 数组的对象');
    return [];
  }
  const seen = new Set();
  list.forEach((q, i) => {
    const no = q && q.no;
    const label = isNonEmptyString(no) ? no : `#${i}`;
    if (!QUIZ_TYPES.includes(q && q.type)) {
      report.error(where, `questions[${i}].type`, `${label} 题型非法：${JSON.stringify(q && q.type)}`);
    }
    if (!isNonEmptyString(no)) report.error(where, `questions[${i}].no`, `第 ${i + 1} 题缺少题号 no`);
    else if (seen.has(no)) report.error(where, `questions[${i}].no`, `题号重复：${no}`);
    else seen.add(no);
    if (!isNonEmptyString(q && q.q)) report.error(where, `questions[${i}].q`, `${label} 缺少题干`);
    if (!isNonEmptyString(q && q.ans)) {
      report.warn(where, `questions[${i}].ans`, `${label} 缺少答案（旧库中 28 道主观题为 ref-derived）`);
    }
  });
  return list;
}

/** 校验方法注册表；兼容 数组 / { methods: [] } / { items: [] } */
function validateMethodsFile(file, doc, report, root) {
  const where = rel(file, root);
  const list = Array.isArray(doc) ? doc
    : (doc && Array.isArray(doc.methods) ? doc.methods
      : (doc && Array.isArray(doc.items) ? doc.items : null));
  if (!list) {
    report.error(where, '$', '方法注册表必须是数组，或含 methods 数组的对象');
    return [];
  }
  const seen = new Set();
  list.forEach((m, i) => {
    const id = m && m.id;
    const label = isNonEmptyString(id) ? id : `#${i}`;
    for (const f of ['id', 'title', 'action']) {
      if (!isNonEmptyString(m && m[f])) report.error(where, `methods[${i}].${f}`, `${label} 缺少 ${f}`);
    }
    if (isNonEmptyString(id)) {
      if (seen.has(id)) report.error(where, `methods[${i}].id`, `方法 id 重复：${id}`);
      else seen.add(id);
    }
    if (m.action && !METHOD_ACTIONS.includes(m.action)) {
      report.error(where, `methods[${i}].action`, `${label} 取值非法：${m.action}`);
    }
  });
  return list;
}

/* ------------------------------------------------------------------ *
 * 稳定序列化
 * ------------------------------------------------------------------ */

/** 按固定键序序列化；未知键按字典序追加；数组保持原顺序 */
function stable(value, keyOrder) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map((v) => stable(v, null)).join(',') + ']';
  const keys = Object.keys(value);
  const head = (keyOrder || []).filter((k) => Object.prototype.hasOwnProperty.call(value, k));
  /* 其余键保持插入顺序：构造顺序由代码固定，同一输入即同一输出 */
  const tail = keys.filter((k) => !head.includes(k));
  const body = head.concat(tail)
    .filter((k) => value[k] !== undefined)
    .map((k) => JSON.stringify(k) + ':' + stable(value[k], null));
  return '{' + body.join(',') + '}';
}

/* ------------------------------------------------------------------ *
 * 组装
 * ------------------------------------------------------------------ */

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (obj && obj[k] !== undefined) out[k] = obj[k];
  return out;
}

function normalizeSource(s, root) {
  if (typeof s !== 'string' || !s.trim()) return s;
  let v = s.trim().split(path.sep).join('/');
  if (DRIVE_LETTER.test(v)) {
    return v;
  }
  return v.replace(/^\.\//, '');
}

/** 把源对象里的本机绝对路径改成产品根相对路径；只用于 source 字段 */
function normalizeSourceTree(value, root) {
  if (typeof value === 'string') {
    const absRoot = path.resolve(root).split(path.sep).join('/');
    const v = value.split(path.sep).join('/');
    const at = v.toLowerCase().indexOf(absRoot.toLowerCase());
    if (at >= 0) return v.slice(at + absRoot.length).replace(/^\/+/, '');
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => normalizeSourceTree(v, root));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = normalizeSourceTree(v, root);
    return out;
  }
  return value;
}

function todayStamp() {
  // 输出日期取 content/manifest.json 的 generatedAt，避免“今天”造成不可复现
  return null;
}

function stripVolatile(manifest, updatedAt) {
  const products = (manifest.products || []).map((p) => (
    p.id === 'workbench'
      ? { ...p, version: '', displayVersion: '', productionVersion: '' }
      : p
  ));
  return { ...manifest, updated: updatedAt, status: 'generated', products };
}

function buildCore({ contentDir, root, manifest, boardIndex, toolIndex, methodsDoc, quizList, boards, cards, subtablesDoc, sectionsDoc, tablesDoc, periodicDoc, logicDoc, logicMethodsDoc, debtDoc, productManifest, termsDoc, modelsDoc, linkDoc, report }) {
  const updatedAt = (manifest && manifest.generatedAt) || (boardIndex && boardIndex.updated) || '';
  const counts = {
    boards: boards.length,
    cards: cards.length,
    questions: quizList.length,
    methods: Array.isArray(methodsDoc) ? methodsDoc.length : ((methodsDoc && methodsDoc.methods) || []).length,
    tools: (toolIndex && Array.isArray(toolIndex.tools)) ? toolIndex.tools.length : 0
  };

  const core = {};

  core.manifest = productManifest ? stripVolatile(productManifest, updatedAt) : {
    schema: 'workbench-data/v1',
    updated: updatedAt,
    status: 'generated',
    products: [{
      id: 'workbench',
      name: '学业工作台',
      displayName: '守中致通 · 学业工作台',
      version: (manifest && manifest.productVersion) || '',
      dataRev: (manifest && manifest.schemaVersion) || SCHEMA_VERSION,
      entry: 'index.html',
      form: 'local',
      status: 'generated',
      pathPatch: '',
      counts: {
        boards: counts.boards,
        cards: counts.cards,
        quiz: counts.questions,
        methods: counts.methods,
        tools: counts.tools
      },
      countsNote: '由 scripts/build-data.mjs 从 content/ 生成'
    }],
    global: {},
    knownIssues: []
  };

  /* 清单里的计数以本次生成结果为准，不采信手填值：同一数字只留一处 */
  const knowledge = ((core.manifest.products || []).find((p) => p.id === 'knowledge') || null);
  if (knowledge && knowledge.counts) {
    knowledge.counts.boards = counts.boards;
    knowledge.counts.cards = counts.cards;
    if (knowledge.counts.visibleCards != null) {
      const hidden = Math.max(0, Number(knowledge.counts.hiddenCards) || 0);
      knowledge.counts.visibleCards = Math.max(0, counts.cards - hidden);
    }
    knowledge.counts.questions = counts.questions;
    if (termsDoc && Number.isFinite(termsDoc.count)) knowledge.counts.terms = termsDoc.count;
    if (modelsDoc && Number.isFinite(modelsDoc.count)) knowledge.counts.models = modelsDoc.count;
    knowledge.countsNote = '计数由 scripts/build-data.mjs 从 content/ 覆盖写入';
  }
  const bench = ((core.manifest.products || []).find((p) => p.id === 'workbench') || null);
  if (bench && bench.counts) bench.counts.toolboxTabs = counts.tools;

  core.methods = {
    schemaVersion: 'methods/v1',
    kind: 'method-registry',
    source: 'content/methods/registry.json',
    schema: 'content/schemas/content.schema.json#/$defs/method',
    updated: updatedAt,
    routeScheme: 'methods://method/<id>',
    actions: (methodsDoc && Array.isArray(methodsDoc.actions)) ? methodsDoc.actions : [],
    methods: (Array.isArray(methodsDoc) ? methodsDoc : (methodsDoc && methodsDoc.methods) || [])
      .map((m) => pick(m, ['id', 'kind', 'action', 'title', 'when', 'steps', 'failure', 'source', 'route'])),
    subjectMethods: ((methodsDoc && methodsDoc.subjectMethods) || []).map((p) => ({
      code: p.code,
      subject: p.subject,
      sourceFile: p.sourceFile,
      sourcePath: p.sourcePath,
      items: (p.items || []).map((m) => pick(m, ['id', 'name', 'oneLine', 'useIn', 'steps', 'sourcePage', 'sourceFile']))
    }))
  };

  core.boards = {
    schema: (boardIndex && boardIndex.schema) || 'board-index/v1',
    generatedFrom: 'content/indexes/board-index.json',
    updated: (boardIndex && boardIndex.updated) || updatedAt,
    total: boards.length,
    boards: boards.map((b) => pick(b, ['id', 'subject', 'title', 'count', 'template', 'status', 'route', 'exam', 'tools', 'sections']))
  };

  core.tools = {
    schema: (toolIndex && toolIndex.schema) || 'tool-index/v1',
    generatedFrom: 'content/indexes/tool-index.json',
    updated: (toolIndex && toolIndex.updated) || updatedAt,
    total: (toolIndex && toolIndex.total) || ((toolIndex && toolIndex.tools) || []).length,
    groups: (toolIndex && toolIndex.groups) || [],
    tools: ((toolIndex && toolIndex.tools) || []).map((t) => pick(t, ['id', 'title', 'group', 'status', 'folds', 'buttons', 'tables', 'route']))
  };

  if (linkDoc && linkDoc.cards) {
    const toolById = new Map(((toolIndex && toolIndex.tools) || []).map((t) => [t.id, t]));
    const cardById = new Map(cards.map((c) => [c.id, c]));
    for (const [cid, list] of Object.entries(linkDoc.cards)) {
      const card = cardById.get(cid);
      if (!card) {
        report.error('content/indexes/link-overrides.json', `cards.${cid}`, '卡片不在板块源里');
        continue;
      }
      const tools = [];
      for (const item of Array.isArray(list) ? list : []) {
        const id = typeof item === 'string' ? item : item && item.id;
        const t = toolById.get(id);
        if (!t) {
          report.error('content/indexes/link-overrides.json', `cards.${cid}`, `工具 ${id} 不在 tool-index 里`);
          continue;
        }
        tools.push({ id: t.id, title: t.title || t.id, route: t.route || '', why: (item && item.why) || '' });
      }
      if (tools.length) card.tools = tools;
    }
  }

  core.cards = cards.map((c) => pick(c, CARD_FIELDS));

  /* 首屏只放计数与索引；题目正本按学科拆到 data/quiz-bank/*.js，按练习/板块/卡片/搜索按需装载 */
  const cardBidById = new Map(cards.map((c) => [c.id, c.bid]));
  const quizBySubject = {};
  const quizByBoard = {};
  const quizByType = { objective: 0, subjective: 0 };
  const quizGroups = new Map();
  for (const q of quizList) {
    const s = quizSubjectOf(q);
    quizBySubject[s] = (quizBySubject[s] || 0) + 1;
    if (!quizGroups.has(s)) quizGroups.set(s, []);
    quizGroups.get(s).push(q);
    if (q.type === '主观') quizByType.subjective++; else quizByType.objective++;
    const bid = (q && (q.bid || cardBidById.get(q.src))) || '';
    if (bid) quizByBoard[bid] = (quizByBoard[bid] || 0) + 1;
  }
  const quizChunks = {};
  for (const s of QUIZ_CHUNK_ORDER) {
    if (!quizGroups.has(s)) continue;
    const file = QUIZ_CHUNK_FILES[s];
    if (!file) throw new BuildError(`题库学科 ${s} 没有分片文件名`);
    quizChunks[s] = `data/quiz-bank/${file}`;
  }
  core.quiz = {
    schemaVersion: 'quiz/v1',
    kind: 'quiz-bank',
    source: 'content/knowledge/quiz.json',
    count: quizList.length,
    bank: 'data/quiz-bank.js',
    chunks: quizChunks,
    bySubject: quizBySubject,
    byBoard: quizByBoard,
    byType: quizByType,
    answerPolicy: 'ans 为旧库答案；28 道主观题为 ref-derived 参考答法，官方答案待核对（见 content/README.md）'
  };

  /* subtables 已并入本科视图（data/subview/）：不再把八台索引打进主数据 */

  core.sections = {
    schema: 'build-section-index/v1',
    generatedFrom: 'content/build/sections.json',
    updated: (sectionsDoc && sectionsDoc.updated) || updatedAt,
    total: (sectionsDoc && Array.isArray(sectionsDoc.sections)) ? sectionsDoc.sections.length : 0,
    quicklook: (sectionsDoc && sectionsDoc.quicklook) || null,
    sections: ((sectionsDoc && sectionsDoc.sections) || []).map((s) => pick(s, ['id', 'boardId', 'boardName', 'title', 'tables', 'textLen', 'status', 'route']))
  };

  core.tables = {
    schema: 'build-table-index/v1',
    generatedFrom: 'content/build/tables.json',
    updated: (tablesDoc && tablesDoc.updated) || updatedAt,
    total: (tablesDoc && Array.isArray(tablesDoc.tables)) ? tablesDoc.tables.length : 0,
    note: '由源仓表全文生成元数据索引；正文仍在 content/build/tables.json。',
    tables: ((tablesDoc && tablesDoc.tables) || []).map((t) => ({
      id: t.id,
      boardId: t.boardId,
      sectionId: t.sectionId,
      title: t.title,
      type: t.type,
      volatility: t.volatility,
      decisionKey: t.decisionKey,
      priority: t.priority,
      domSectionId: t.domSectionId,
      heading: t.heading,
      rows: Array.isArray(t.rows) ? t.rows.length : (typeof t.rows === 'number' ? t.rows : 0),
      cols: t.cols,
      textLen: t.textLen,
      titleSource: t.titleSource,
      titleExtractedAt: t.titleExtractedAt,
      verifiedAt: t.verifiedAt,
      status: t.status,
      route: t.route
    }))
  };

  core.periodic = pick(periodicDoc, ['schema', 'updated', 'source', 'note', 'categories', 'elements']);
  core.logic = normalizeSourceTree(pick(logicDoc, ['schemaVersion', 'generatedAt', 'source', 'counts', 'levels', 'branches', 'layers', 'subjects', 'edges']), root);
  core.logicMethods = normalizeSourceTree(pick(logicMethodsDoc, ['schemaVersion', 'generatedAt', 'source', 'counts', 'levels', 'panels']), root);
  core.contentDebt = pick(debtDoc, ['schema', 'generated', 'source', 'method', 'totals', 'unassigned', 'byBoard', 'bySubject', 'p2', 'm5d2']);

  // 固定顶层键序输出
  const ordered = {};
  for (const k of DATA_KEYS) ordered[k] = core[k];
  return { core: ordered, counts };
}

/** 源仓卡 → 旧 card-content 字段名（sample-card.js 的键序与命名） */
function toCardContent(card, boardMeta) {
  const term = card.term && typeof card.term === 'object' ? card.term : {};
  const gsrc = card.gsrc && typeof card.gsrc === 'object' ? card.gsrc : {};
  return {
    id: card.id || '',
    title: card.disp_name || card.title || card.c || '',
    subject: card.s || (boardMeta && boardMeta.subject) || '',
    board: card.board || (boardMeta && boardMeta.title) || '',
    bid: card.bid || ((boardMeta && boardMeta.id && boardMeta.id !== 'UNASSIGNED') ? boardMeta.id : ''),
    oldBig: card.old_big || card.oldBig || '',
    oldMid: card.old_mid || card.oldMid || '',
    definition: card.ex || card.definition || '',
    exam: card.exam || gsrc.gaokao || '',
    position: card.position || gsrc.value || '',
    textbook: card.base || card.textbook || '',
    term: {
      en: term.en || '',
      abbr: term.abbr || '',
      src: term.src || ''
    },
    kind: card.kind || '',
    level: card.glv || card.level || ''
  };
}

function cardContentModule(boardId, cards) {
  const header =
    '/* 守中致通 · 卡片正文 · 由 scripts/build-data.mjs 生成，请勿手改 */\n' +
    `/* board=${boardId} cards=${cards.length} */\n`;
  const body = 'window.__CARD_CONTENT__ = window.__CARD_CONTENT__ || {};\n' +
    `window.__CARD_CONTENT__[${JSON.stringify(boardId)}] = ${stable(cards, null)};\n`;
  return header + body;
}

/* ------------------------------------------------------------------ *
 * 写入（幂等）
 * ------------------------------------------------------------------ */

function writeFileIfChanged(file, text, written) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const prev = exists(file) ? fs.readFileSync(file, 'utf8') : null;
  if (prev === text) return false;
  fs.writeFileSync(file, text, 'utf8');
  written.push(file);
  return true;
}

/* ------------------------------------------------------------------ *
 * 主流程
 * ------------------------------------------------------------------ */

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('build-data.mjs — 从 content/ 生成 src/data 与 data/card-content');
    console.log('  --check            只校验，不写文件');
    console.log('  --out <dir>        输出目录（默认 <产品根>/应用）');
    console.log('  --content <dir>    content 目录（默认 <产品根>/content）');
    console.log('  --root <dir>       产品根目录');
    console.log('  --strict-counts    计数与台账不符时失败');
    console.log('  --quiet            只输出错误与汇总');
    return 0;
  }

  const { root, contentDir, appDir, outDir } = resolvePaths(opts);
  PROCESS_ROOT = root;
  const report = new Report();

  if (!fs.existsSync(contentDir)) {
    console.error(`错误：找不到 content 目录：${contentDir}`);
    console.error('提示：产品根下应有 content/（本任务包只提供了样本，见 TODO.md）');
    return 2;
  }

  /* 1. 读索引与源文件 */
  const manifestFile = path.join(contentDir, 'manifest.json');
  const boardIndexFile = path.join(contentDir, 'indexes', 'board-index.json');
  const boardChaptersFile = path.join(contentDir, 'indexes', 'board-chapters.json');
  const mapFile = path.join(contentDir, 'knowledge', 'map.json');
  const toolIndexFile = path.join(contentDir, 'indexes', 'tool-index.json');
  const methodsFile = path.join(contentDir, 'methods', 'registry.json');
  const quizFile = path.join(contentDir, 'knowledge', 'quiz.json');
  const termsFile = path.join(contentDir, 'knowledge', 'terms.json');
  const modelsFile = path.join(contentDir, 'knowledge', 'models.json');
  const boardsDir = path.join(contentDir, 'knowledge', 'boards');
  const subtablesFile = path.join(contentDir, 'indexes', 'subtables.json');
  const sectionsFile = path.join(contentDir, 'build', 'sections.json');
  const tablesFile = path.join(contentDir, 'build', 'tables.json');
  const periodicFile = path.join(contentDir, 'knowledge', 'periodic-table.json');
  const logicFile = path.join(contentDir, 'knowledge', 'logic-chain.json');
  const logicMethodsFile = path.join(contentDir, 'knowledge', 'logic-methods.json');
  const debtFile = path.join(contentDir, 'reports', 'content-debt.json');
  const unassignedFile = path.join(contentDir, 'knowledge', 'unassigned.json');
  const productManifestFile = path.join(appDir, 'contracts', 'product-manifest.json');

  const manifest = exists(manifestFile) ? readJson(manifestFile) : null;
  const boardIndex = exists(boardIndexFile) ? readJson(boardIndexFile) : null;
  const boardChaptersDoc = exists(boardChaptersFile) ? readJson(boardChaptersFile) : null;
  const mapDoc = exists(mapFile) ? readJson(mapFile) : null;
  const toolIndex = exists(toolIndexFile) ? readJson(toolIndexFile) : null;
  const methodsDoc = exists(methodsFile) ? readJson(methodsFile) : null;
  const quizDoc = exists(quizFile) ? readJson(quizFile) : null;
  const termsDoc = exists(termsFile) ? readJson(termsFile) : null;
  const modelsDoc = exists(modelsFile) ? readJson(modelsFile) : null;
  const subtablesDoc = exists(subtablesFile) ? readJson(subtablesFile) : null;
  const sectionsDoc = exists(sectionsFile) ? readJson(sectionsFile) : null;
  const tablesDoc = exists(tablesFile) ? readJson(tablesFile) : null;
  const periodicDoc = exists(periodicFile) ? readJson(periodicFile) : null;
  const logicDoc = exists(logicFile) ? readJson(logicFile) : null;
  const logicMethodsDoc = exists(logicMethodsFile) ? readJson(logicMethodsFile) : null;
  const debtDoc = exists(debtFile) ? readJson(debtFile) : null;
  const unassignedDoc = exists(unassignedFile) ? readJson(unassignedFile) : null;
  const productManifest = exists(productManifestFile) ? readJson(productManifestFile) : null;

  if (termsDoc && Array.isArray(termsDoc.terms) && termsDoc.terms[0]) {
    const actual = Object.keys(termsDoc.terms[0]).length;
    if (actual !== termsDoc.count) report.warn(rel(termsFile, root), '$.count', `声明 ${termsDoc.count}，实有 ${actual}`);
  }

  if (!boardIndex) report.error(rel(boardIndexFile, root), '$', '缺少板块索引，无法生成 boards');
  if (!methodsDoc) report.warn(rel(methodsFile, root), '$', '缺少 content/methods/registry.json，methods.methods 将为空');
  if (!quizDoc) report.error(rel(quizFile, root), '$', '缺少题库文件，无法生成 quiz');
  for (const [label, doc, file] of [
    ['subtables', subtablesDoc, subtablesFile],
    ['sections', sectionsDoc, sectionsFile],
    ['tables', tablesDoc, tablesFile],
    ['periodic', periodicDoc, periodicFile],
    ['logic', logicDoc, logicFile],
    ['logicMethods', logicMethodsDoc, logicMethodsFile],
    ['contentDebt', debtDoc, debtFile]
  ]) {
    if (!doc) report.error(rel(file, root), '$', `缺少 ${label} 源文件`);
  }

  /* 2. 校验 */
  const seenCardIds = new Map();
  const boards = [];
  const cards = [];
  const fullByBoard = new Map();
  const boardFiles = listFiles(boardsDir, '.json');
  if (boardFiles.length === 0) {
    report.warn(rel(boardsDir, root), '$', 'knowledge/boards 下没有 .json 文件');
  }
  for (const name of boardFiles) {
    const file = path.join(boardsDir, name);
    const doc = readJson(file);
    const checked = validateBoardFile(file, doc, report, root, seenCardIds);
    if (!checked) continue;
    boards.push({
      id: checked.board.id,
      subject: checked.board.subject,
      title: checked.board.title,
      count: checked.cards.length,
      template: checked.board.template || '',
      status: checked.board.status || 'active',
      route: checked.board.route || `knowledge://board/${checked.board.id}`
    });
    fullByBoard.set(checked.board.id, checked.cards);
    for (const c of checked.cards) {
      cards.push({
        id: c.id,
        bid: c.bid || checked.board.id,
        subject: c.s || checked.board.subject,
        board: c.board || checked.board.title,
        title: c.disp_name || c.title || c.c || ''
      });
    }
  }

  // boards 顺序以索引为准；索引缺失时按文件名（即板块 ID）排序
  const order = new Map(((boardIndex && boardIndex.boards) || []).map((b, i) => [b.id, i]));
  boards.sort((a, b) => {
    const ia = order.has(a.id) ? order.get(a.id) : Number.MAX_SAFE_INTEGER;
    const ib = order.has(b.id) ? order.get(b.id) : Number.MAX_SAFE_INTEGER;
    return ia === ib ? a.id.localeCompare(b.id) : ia - ib;
  });
  const examById = new Map(((boardIndex && boardIndex.boards) || []).filter((b) => b.exam).map((b) => [b.id, b.exam]));
  for (const b of boards) if (examById.has(b.id)) b.exam = examById.get(b.id);

  if (boardChaptersDoc && boardChaptersDoc.boards) {
    if (!mapDoc) report.error(rel(mapFile, root), '$', '缺少 map.json，无法把板块章节边展开成节');
    const chapterById = new Map();
    for (const s of (mapDoc && mapDoc.subjects) || []) {
      (s.chapters || []).forEach((c, ci) => chapterById.set(c.id, { subject: s, chapter: c, ci }));
    }
    const boardById = new Map(boards.map((b) => [b.id, b]));
    for (const [bid, chapterIds] of Object.entries(boardChaptersDoc.boards)) {
      const b = boardById.get(bid);
      if (!b) {
        report.error(rel(boardChaptersFile, root), `boards.${bid}`, '板块不在 board-index 里');
        continue;
      }
      const sections = [];
      const seen = new Set();
      for (const cid of Array.isArray(chapterIds) ? chapterIds : []) {
        const hit = chapterById.get(cid);
        if (!hit) {
          report.error(rel(boardChaptersFile, root), `boards.${bid}`, `章节 ${cid} 不在 map.json 里`);
          continue;
        }
        hit.chapter.sections.forEach((sec, si) => {
          if (seen.has(sec.id)) return;
          seen.add(sec.id);
          sections.push({
            id: sec.id,
            no: sec.no || '',
            title: sec.title || sec.id,
            code: hit.subject.code,
            ci: hit.ci,
            si,
            chapterId: hit.chapter.id,
            chapterTitle: hit.chapter.title
          });
        });
      }
      if (sections.length) b.sections = sections;
    }
  }

  const linkFile = path.join(contentDir, 'indexes', 'link-overrides.json');
  const linkDoc = exists(linkFile) ? readJson(linkFile) : null;
  if (linkDoc && linkDoc.boards) {
    const toolById = new Map(((toolIndex && toolIndex.tools) || []).map((t) => [t.id, t]));
    const boardById = new Map(boards.map((b) => [b.id, b]));
    for (const [bid, list] of Object.entries(linkDoc.boards)) {
      const b = boardById.get(bid);
      if (!b) {
        report.error(rel(linkFile, root), `boards.${bid}`, '板块不在 board-index 里');
        continue;
      }
      const tools = [];
      for (const item of Array.isArray(list) ? list : []) {
        const id = typeof item === 'string' ? item : item && item.id;
        const t = toolById.get(id);
        if (!t) {
          report.error(rel(linkFile, root), `boards.${bid}`, `工具 ${id} 不在 tool-index 里`);
          continue;
        }
        tools.push({ id: t.id, title: t.title || t.id, route: t.route || '', why: (item && item.why) || '' });
      }
      if (tools.length) b.tools = tools;
    }
  }

  
  const quizList = quizDoc ? validateQuizFile(quizFile, quizDoc, report, root) : [];
  const methodsList = methodsDoc ? validateMethodsFile(methodsFile, methodsDoc, report, root) : [];

  /* 3. 计数报告 */
  const counts = {
    boards: boards.length,
    cards: cards.length,
    questions: quizList.length,
    methods: methodsList.length,
    tools: (toolIndex && Array.isArray(toolIndex.tools)) ? toolIndex.tools.length : 0
  };
  const countLines = Object.keys(LEDGER).map((k) => {
    const ok = counts[k] === LEDGER[k];
    return `  ${ok ? 'OK  ' : 'DIFF'} ${k}: ${counts[k]}（台账 ${LEDGER[k]}）`;
  });
  if (opts.strictCounts) {
    for (const k of Object.keys(LEDGER)) {
      if (counts[k] !== LEDGER[k]) {
        report.error('content/', `counts.${k}`, `生成 ${counts[k]}，台账 ${LEDGER[k]}`);
      }
    }
  }

  report.print(opts.quiet);
  if (!report.ok) {
    console.error(`\n校验失败：${report.errors.length} 个错误，未写入任何文件。`);
    return 1;
  }

  /* 4. 组装 */
  const { core } = buildCore({
    contentDir, root, manifest, boardIndex, toolIndex, methodsDoc, quizList, boards, cards,
    subtablesDoc, sectionsDoc, tablesDoc, periodicDoc, logicDoc, logicMethodsDoc, debtDoc, productManifest, termsDoc, modelsDoc, linkDoc, report
  });

  const dataText = '/* 守中致通 · 数据核心 · 由 scripts/build-data.mjs 生成，请勿手改 */\n' +
    `/* source=content/ boards=${counts.boards} cards=${counts.cards} quiz=${counts.questions} */\n` +
    'const DATA = ' + stable(core, DATA_KEYS) + ';\n';
  const quizBankText = '/* 守中致通 · 题库清单 · 由 scripts/build-data.mjs 生成，请勿手改 */\n' +
    `/* source=content/knowledge/quiz.json count=${quizList.length} chunks=${Object.keys(core.quiz.chunks).length} */\n` +
    'window.WB_QUIZ_BANK = ' + stable({
      schemaVersion: 'quiz/v1',
      kind: 'quiz-bank',
      count: quizList.length,
      chunks: core.quiz.chunks
    }, ['schemaVersion', 'kind', 'count', 'chunks']) + ';\n';

  /* 5. 生成物自检：不得含盘符或本机绝对路径 */
  const generated = [
    ['src/data.js', dataText],
    ['data/quiz-bank.js', quizBankText]
  ];
  const quizChunkGroups = new Map();
  for (const q of quizList) {
    const s = quizSubjectOf(q);
    if (!quizChunkGroups.has(s)) quizChunkGroups.set(s, []);
    quizChunkGroups.get(s).push(q);
  }
  for (const s of QUIZ_CHUNK_ORDER) {
    const list = quizChunkGroups.get(s);
    if (!list || !list.length) continue;
    const relChunk = core.quiz.chunks[s];
    if (!relChunk) { console.error(`题库分片清单缺少：${s}`); return 1; }
    const chunkText = '/* 守中致通 · 题库分片 · 由 scripts/build-data.mjs 生成，请勿手改 */\n' +
      `/* subject=${s} count=${list.length} */\n` +
      'window.WB_QUIZ_CHUNKS = window.WB_QUIZ_CHUNKS || {};\n' +
      'window.WB_QUIZ_CHUNKS[' + JSON.stringify(s) + '] = ' + stable(list) + ';\n';
    generated.push([relChunk, chunkText]);
  }
  const byBoard = new Map();
  for (const b of boards) byBoard.set(b.id, (fullByBoard.get(b.id) || []).map((c) => toCardContent(c, b)));
  for (const [bid, list] of byBoard) {
    generated.push([`data/card-content/${bid}.js`, cardContentModule(bid, list)]);
  }
  if (unassignedDoc && Array.isArray(unassignedDoc.cards)) {
    const list = unassignedDoc.cards.map((c) => toCardContent(c, { id: 'UNASSIGNED', subject: '', title: '' }));
    generated.push(['data/card-content/UNASSIGNED.js', cardContentModule('UNASSIGNED', list)]);
  }
  for (const [name, text] of generated) {
    const drive = text.match(DRIVE_LETTER);
    if (drive) {
      console.error(`错误：生成物 ${name} 含盘符路径，已中止：${JSON.stringify(text.slice(Math.max(0, drive.index - 30), drive.index + 30))}`);
      return 1;
    }
    const posix = text.match(ABS_POSIX);
    if (posix) {
      console.error(`错误：生成物 ${name} 含本机绝对路径，已中止：${JSON.stringify(text.slice(Math.max(0, posix.index - 30), posix.index + 30))}`);
      return 1;
    }
  }

  /* 6. 输出 */
  if (opts.check) {
    console.log('检查通过（--check，未写入文件）');
    console.log(countLines.join('\n'));
    console.log(`  生成物预估：data.js ${dataText.length} B，quiz-bank.js ${quizBankText.length} B（+${Object.keys(core.quiz.chunks).length} 个分片），card-content ${byBoard.size + (unassignedDoc && Array.isArray(unassignedDoc.cards) ? 1 : 0)} 个文件`);
    return 0;
  }

  const written = [];
  const chunkDir = path.join(outDir, 'data', 'quiz-bank');
  const expectedChunks = new Set(Object.values(core.quiz.chunks || {}).map((p) => path.resolve(outDir, p)));
  if (fs.existsSync(chunkDir)) {
    for (const name of fs.readdirSync(chunkDir)) {
      if (!name.endsWith('.js')) continue;
      const full = path.join(chunkDir, name);
      if (!expectedChunks.has(path.resolve(full))) fs.rmSync(full, { force: true });
    }
  }
  for (const [name, text] of generated) {
    writeFileIfChanged(path.join(outDir, name), text, written);
  }

  const reportJson = {
    schema: 'build-data-report/v1',
    generatedAt: (manifest && manifest.generatedAt) || '',
    counts,
    ledger: LEDGER,
    outputs: generated.map(([name, text]) => ({ file: name, bytes: Buffer.byteLength(text, 'utf8') }))
  };
  const reportText = JSON.stringify(reportJson, null, 2) + '\n';
  writeFileIfChanged(path.join(outDir, 'data', 'build-report.json'), reportText, written);

  if (!opts.quiet) {
    console.log(`已生成到 ${rel(outDir, root)}`);
    console.log(countLines.join('\n'));
    console.log(`  本次写入 ${written.length} 个文件`);
  }
  return 0;
}

let exitCode;
try {
  exitCode = main();
} catch (e) {
  if (e instanceof BuildError) {
    console.error(`错误：${e.message}`);
    exitCode = 1;
  } else {
    console.error(e && e.stack ? e.stack : String(e));
    exitCode = 2;
  }
}
process.exit(exitCode);
