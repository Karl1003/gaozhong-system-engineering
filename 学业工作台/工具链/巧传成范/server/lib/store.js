'use strict';

/**
 * 数据存储层：JSON 文件持久化（原子写 + 内存缓存）
 * - data/content.json  站点信息与工具条目
 * - data/resources.json 本机资料索引（可后台增删改查）
 * - data/assets.json   上传素材索引
 * - data/audit.log     操作审计日志（JSON Lines）
 * - data/uploads/      素材实体文件
 * - site/content.json  静态快照，供无后端环境（file:// 或静态托管）读取
 */

const fs = require('fs');
const path = require('path');
const { newId, nowISO } = require('./util');

const SERVER_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(SERVER_DIR, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const PROJECT_DIR = path.join(SERVER_DIR, '..');

const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const ASSETS_FILE = path.join(DATA_DIR, 'assets.json');
const RESOURCES_FILE = path.join(DATA_DIR, 'resources.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit.log');
const SNAPSHOT_FILE = path.join(PROJECT_DIR, 'site', 'content.json');

const DEFAULT_CONTENT = {
  version: 1,
  site: {
    name: '巧传成范',
    brand: 'MoJu · KitSet',
    tagline: '墨以立思，矩以立度，器以成事，集以汇用',
    announcement: '',
    description: '待办、番茄钟、科学计算器、23 类单位换算、公式库、密码、JSON、文本、记账，加上格式转换、命题逻辑、权衡矩阵与 AI 工坊。',
    updatedAt: nowISO()
  },
  tools: [
    { key: 'console', name: '控制台', tagline: '今日概览、最近使用与本机资料索引。', category: '控制台', visible: true, order: 1 },
    { key: 'todo', name: '待办清单', tagline: '记录今天要做的事，完成一项划掉一项。', category: '效率', visible: true, order: 2 },
    { key: 'pomodoro', name: '番茄钟', tagline: '25 分钟专注，5 分钟休息，保持节奏。', category: '效率', visible: true, order: 3 },
    { key: 'calc', name: '计算器', tagline: '四则、乘方、开方、三角、对数、阶乘、组合数、方程、导数、积分与进制转换，复杂式子给分步过程。', category: '计算', visible: true, order: 4 },
    { key: 'unit', name: '单位换算', tagline: '长度、面积、体积、质量、温度、力、电学、磁学、光学、化学、天文等 49 类单位。', category: '计算', visible: true, order: 5 },
    { key: 'formula', name: '公式库', tagline: '高中数学、物理、化学 240+ 条公式，支持章节筛选、关键词搜索、填数即算与代入过程。', category: '计算', visible: true, order: 6 },
    { key: 'graph', name: '函数图像', tagline: '输入 y=f(x) 在本地绘制函数图像，支持三角、对数、指数等函数。', category: '计算', visible: true, order: 7 },
    { key: 'password', name: '密码生成', tagline: '生成足够强度的随机密码，全部在本地计算。', category: '安全', visible: true, order: 8 },
    { key: 'json', name: '数据格式', tagline: 'JSON / YAML / XML / CSV / TSV 的校验、格式化与互转，解析全部在本地完成。', category: '开发', visible: true, order: 9 },
    { key: 'text', name: '文本处理', tagline: '统计字数、转换大小写、清理空行与重复行。', category: '文本', visible: true, order: 10 },
    { key: 'ledger', name: '记账本', tagline: '随手记一笔收支，按月自动汇总，数据只存在本机。', category: '生活', visible: true, order: 11 },
    { key: 'convert', name: '格式转换', tagline: 'JSON/CSV、Base64、时间戳、颜色、命名风格等 12 类转换。', category: '转换', visible: true, order: 12 },
    { key: 'logic', name: '命题逻辑', tagline: '真值表、重言式、充分必要条件、四种命题、量词否定、集合运算与推理规则速查。', category: '逻辑', visible: true, order: 13 },
    { key: 'matrix', name: '权衡矩阵', tagline: '准则加权、方案打分与自动排名。', category: '系统', visible: true, order: 14 },
    { key: 'ai', name: 'AI 工坊', tagline: '令牌粗估与可复用的提示词模板。', category: 'AI', visible: true, order: 15 },
    { key: 'guide', name: '使用说明', tagline: '按面板查用法、维护同步说明与五分钟自检。', category: '帮助', visible: true, order: 16 }
  ]
};

const DEFAULT_RESOURCES = [
  { tag: '逻辑', title: 'Open Logic 逻辑学全书', path: 'E:\\电子书\\逻辑学教材\\Open-Logic-逻辑学全书.pdf', note: '开源形式逻辑教材，适合系统刷证明' },
  { tag: '逻辑', title: 'forallx 形式逻辑导论', path: 'E:\\电子书\\逻辑学教材\\forallx-卡尔加里形式逻辑导论.pdf', note: '命题逻辑与谓词逻辑入门' },
  { tag: '逻辑', title: '逻辑学导论（第15版）', path: 'E:\\电子书\\逻辑学教材\\逻辑学导论（第15版）(okbook PDF).pdf', note: '论证结构与谬误章节最全' },
  { tag: '思维', title: '高中数学思想方法导引', path: 'E:\\电子书\\高中思想方法导引\\高中数学思想方法导引.pdf', note: '方法归类的写法可直接迁移到别科' },
  { tag: '思维', title: '高中物理思想方法导引', path: 'E:\\电子书\\高中思想方法导引\\高中物理思想方法导引.pdf', note: '模型化思维的范本' },
  { tag: '系统', title: '系统工程 · 规划', path: 'E:\\高中系统工程\\规划', note: '纲领、架构与规格、派单与交接' },
  { tag: '系统', title: '系统工程 · 方法库', path: 'E:\\高中系统工程\\产出物\\方法库', note: '自己沉淀的方法卡片' },
  { tag: '系统', title: '系统工程 · 逻辑与思维', path: 'E:\\高中系统工程\\产出物\\逻辑与思维', note: '学科产出物，和本页命题逻辑互补' }
];

let resources = null;

function ensureDirs() {
  [DATA_DIR, UPLOAD_DIR, path.join(PROJECT_DIR, 'site')].forEach((dir) => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  });
}

function readJson(file, fallback) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return fallback;
  }
}

function writeJsonAtomic(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function stamp(tools) {
  const at = nowISO();
  return tools.map((tool) => {
    if (!tool.id) tool.id = newId('t_');
    if (!tool.createdAt) tool.createdAt = at;
    return tool;
  });
}

let content = null;
let assets = null;

function load() {
  ensureDirs();
  const loaded = readJson(CONTENT_FILE, null);
  if (loaded && loaded.site && Array.isArray(loaded.tools)) {
    content = loaded;
    content.tools = stamp(content.tools);
  } else {
    content = JSON.parse(JSON.stringify(DEFAULT_CONTENT));
    content.tools = stamp(content.tools);
    writeJsonAtomic(CONTENT_FILE, content);
  }
}

function loadAssets() {
  ensureDirs();
  const loaded = readJson(ASSETS_FILE, null);
  assets = loaded && Array.isArray(loaded.items) ? loaded : { items: [] };
  if (!loaded) writeJsonAtomic(ASSETS_FILE, assets);
}

function loadResources() {
  ensureDirs();
  const loaded = readJson(RESOURCES_FILE, null);
  if (loaded && Array.isArray(loaded.items) && loaded.items.length) {
    resources = loaded;
  } else {
    const at = nowISO();
    resources = {
      items: DEFAULT_RESOURCES.map((item, index) => Object.assign({}, item, {
        id: newId('r_'),
        order: index + 1,
        createdAt: at,
        updatedAt: at
      }))
    };
    writeJsonAtomic(RESOURCES_FILE, resources);
  }
}

function saveResources() {
  writeJsonAtomic(RESOURCES_FILE, resources);
}

function snapshotResources() {
  try {
    writeJsonAtomic(path.join(PROJECT_DIR, 'site', 'resources.json'), {
      items: resources.items.slice().sort((a, b) => a.order - b.order)
    });
  } catch (err) { /* 静态快照失败不影响主流程 */ }
}

function listResources() {
  return resources.items.slice().sort((a, b) => a.order - b.order);
}

function getResource(id) {
  return resources.items.find((item) => item.id === id) || null;
}

function normalizeResourceOrder() {
  listResources().forEach((item, index) => { item.order = index + 1; });
}

function createResource(input) {
  const at = nowISO();
  const item = {
    id: newId('r_'),
    tag: String(input.tag || '资料').trim().slice(0, 12) || '资料',
    title: String(input.title || '').trim().slice(0, 120),
    path: String(input.path || '').trim().slice(0, 500),
    note: String(input.note || '').trim().slice(0, 200),
    order: Number.isFinite(Number(input.order)) ? Number(input.order) : resources.items.length + 1,
    createdAt: at,
    updatedAt: at
  };
  if (!item.title) {
    const err = new Error('标题不能为空');
    err.code = 'INVALID_INPUT';
    throw err;
  }
  resources.items.push(item);
  normalizeResourceOrder();
  saveResources();
  snapshotResources();
  return item;
}

function updateResource(id, patch) {
  const item = getResource(id);
  if (!item) return null;
  ['tag', 'title', 'path', 'note'].forEach((key) => {
    if (typeof patch[key] === 'string') {
      item[key] = patch[key].trim().slice(0, key === 'tag' ? 12 : key === 'note' ? 200 : key === 'path' ? 500 : 120);
    }
  });
  if (patch.order !== undefined && Number.isFinite(Number(patch.order))) item.order = Number(patch.order);
  item.updatedAt = nowISO();
  normalizeResourceOrder();
  saveResources();
  snapshotResources();
  return item;
}

function deleteResource(id) {
  const index = resources.items.findIndex((item) => item.id === id);
  if (index === -1) return false;
  resources.items.splice(index, 1);
  normalizeResourceOrder();
  saveResources();
  snapshotResources();
  return true;
}

const SCAN_DEFAULT_ROOTS = ['E:\\电子书', 'E:\\高中系统工程'];
const SCAN_EXT = ['.pdf', '.epub', '.md', '.txt', '.docx', '.pptx', '.xlsx', '.csv'];

function scanResources(input) {
  const opts = input || {};
  const roots = Array.isArray(opts.roots) && opts.roots.length
    ? opts.roots.map((item) => String(item)).filter((item) => item.trim())
    : SCAN_DEFAULT_ROOTS;
  const maxDepth = Math.min(Math.max(parseInt(opts.depth, 10) || 3, 1), 6);
  const limit = Math.min(Math.max(parseInt(opts.limit, 10) || 100, 1), 300);
  const existing = new Set(resources.items.map((item) => String(item.path || '').toLowerCase()));
  const added = [];
  const errors = [];
  let scanned = 0;
  let skipped = 0;

  function walk(dir, depth, tag) {
    if (depth > maxDepth || added.length >= limit) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (err) {
      errors.push(dir);
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    entries.forEach((entry) => {
      if (entry.name.startsWith('.') || entry.name.startsWith('_')) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1, depth === 0 ? entry.name : tag);
        return;
      }
      if (!entry.isFile()) return;
      const ext = path.extname(entry.name).toLowerCase();
      if (!SCAN_EXT.includes(ext)) return;
      scanned += 1;
      if (existing.has(full.toLowerCase())) { skipped += 1; return; }
      if (added.length >= limit) return;
      const at = nowISO();
      const item = {
        id: newId('r_'),
        tag: (tag || '资料').slice(0, 12),
        title: entry.name.replace(/\.(pdf|epub|md|txt|docx|pptx|xlsx|csv)$/i, '').slice(0, 120),
        path: full.slice(0, 500),
        note: ('扫描自 ' + dir).slice(0, 200),
        order: resources.items.length + 1,
        createdAt: at,
        updatedAt: at
      };
      resources.items.push(item);
      existing.add(full.toLowerCase());
      added.push(item);
    });
  }

  roots.forEach((root) => walk(root, 0, path.basename(root)));

  if (added.length) {
    normalizeResourceOrder();
    saveResources();
    snapshotResources();
  }

  return {
    roots: roots,
    scanned: scanned,
    added: added.length,
    skipped: skipped,
    errors: errors.slice(0, 5),
    items: added.slice(0, 10).map((item) => ({ id: item.id, title: item.title, tag: item.tag }))
  };
}

function snapshot() {
  const payload = {
    site: content.site,
    tools: content.tools.slice().sort((a, b) => a.order - b.order),
    updatedAt: content.site.updatedAt
  };
  try {
    writeJsonAtomic(SNAPSHOT_FILE, payload);
  } catch (err) {
    /* 静态快照写入失败不影响主流程 */
  }
}

function normalizeOrder() {
  const sorted = content.tools.slice().sort((a, b) => {
    const left = Number.isFinite(a.order) ? a.order : 0;
    const right = Number.isFinite(b.order) ? b.order : 0;
    return left - right;
  });
  sorted.forEach((tool, index) => { tool.order = index + 1; });
}

function saveContent() {
  content.site.updatedAt = nowISO();
  writeJsonAtomic(CONTENT_FILE, content);
  snapshot();
}

function getContent() {
  return content;
}

function getSite() {
  return content.site;
}

function updateSite(patch) {
  const allowed = ['name', 'brand', 'tagline', 'announcement', 'description'];
  allowed.forEach((key) => {
    if (typeof patch[key] === 'string') content.site[key] = patch[key].slice(0, 2000);
  });
  saveContent();
  return content.site;
}

function listTools(options) {
  const opts = options || {};
  let items = content.tools.slice().sort((a, b) => a.order - b.order);

  if (opts.q) {
    const q = String(opts.q).toLowerCase();
    items = items.filter((tool) =>
      (tool.name + ' ' + tool.key + ' ' + (tool.tagline || '') + ' ' + (tool.category || '')).toLowerCase().includes(q)
    );
  }
  if (opts.category) items = items.filter((tool) => tool.category === opts.category);
  if (opts.visible === 'true' || opts.visible === 'false') {
    const want = opts.visible === 'true';
    items = items.filter((tool) => Boolean(tool.visible) === want);
  }

  const total = items.length;
  const pageSize = Math.min(Math.max(parseInt(opts.pageSize, 10) || 20, 1), 100);
  const page = Math.max(parseInt(opts.page, 10) || 1, 1);
  const start = (page - 1) * pageSize;

  return { items: items.slice(start, start + pageSize), total: total, page: page, pageSize: pageSize };
}

function getTool(id) {
  return content.tools.find((tool) => tool.id === id || tool.key === id) || null;
}

function createTool(input) {
  const tool = {
    id: newId('t_'),
    key: String(input.key || '').trim() || newId('k_'),
    name: String(input.name || '').trim(),
    tagline: String(input.tagline || '').trim(),
    category: String(input.category || '').trim() || '未分类',
    visible: input.visible === undefined ? true : Boolean(input.visible),
    order: Number.isFinite(Number(input.order)) ? Number(input.order) : content.tools.length + 1
  };
  if (!tool.name) throw new Error('name 不能为空');
  if (content.tools.some((item) => item.key === tool.key)) {
    const err = new Error('工具标识 key 已存在');
    err.code = 'CONFLICT';
    throw err;
  }
  const at = nowISO();
  tool.createdAt = at;
  tool.updatedAt = at;
  content.tools.push(tool);
  normalizeOrder();
  saveContent();
  return tool;
}

function updateTool(id, patch) {
  const tool = getTool(id);
  if (!tool) return null;
  ['name', 'tagline', 'category', 'key'].forEach((key) => {
    if (typeof patch[key] === 'string') tool[key] = patch[key].trim();
  });
  if (patch.visible !== undefined) tool.visible = Boolean(patch.visible);
  if (patch.order !== undefined && Number.isFinite(Number(patch.order))) tool.order = Number(patch.order);
  tool.updatedAt = nowISO();
  normalizeOrder();
  saveContent();
  return tool;
}

function deleteTool(id) {
  const index = content.tools.findIndex((tool) => tool.id === id || tool.key === id);
  if (index === -1) return false;
  content.tools.splice(index, 1);
  normalizeOrder();
  saveContent();
  return true;
}

function reorderTools(ids) {
  if (!Array.isArray(ids)) throw new Error('ids 必须是数组');
  ids.forEach((id, index) => {
    const tool = getTool(id);
    if (tool) {
      tool.order = index + 1;
      tool.updatedAt = nowISO();
    }
  });
  normalizeOrder();
  saveContent();
  return listTools({ pageSize: 100 }).items;
}

function listAssets(options) {
  const opts = options || {};
  let items = assets.items.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (opts.q) {
    const q = String(opts.q).toLowerCase();
    items = items.filter((item) =>
      (item.originalName + ' ' + (item.title || '') + ' ' + (item.tags || '')).toLowerCase().includes(q)
    );
  }
  const total = items.length;
  const pageSize = Math.min(Math.max(parseInt(opts.pageSize, 10) || 20, 1), 100);
  const page = Math.max(parseInt(opts.page, 10) || 1, 1);
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: total, page: page, pageSize: pageSize };
}

function addAsset(asset) {
  assets.items.push(asset);
  writeJsonAtomic(ASSETS_FILE, assets);
  return asset;
}

function getAsset(id) {
  return assets.items.find((item) => item.id === id) || null;
}

function deleteAsset(id) {
  const index = assets.items.findIndex((item) => item.id === id);
  if (index === -1) return null;
  const [removed] = assets.items.splice(index, 1);
  writeJsonAtomic(ASSETS_FILE, assets);
  return removed;
}

function audit(entry) {
  const line = JSON.stringify(Object.assign({ at: nowISO() }, entry)) + '\n';
  fs.appendFile(AUDIT_FILE, line, 'utf8', () => {});
}

function readAudit(limit) {
  const max = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 500);
  try {
    const lines = fs.readFileSync(AUDIT_FILE, 'utf8').trim().split('\n');
    return lines.slice(-max).map((line) => {
      try { return JSON.parse(line); } catch (err) { return null; }
    }).filter(Boolean).reverse();
  } catch (err) {
    return [];
  }
}

function exportAll() {
  return {
    app: '巧传成范 · 器集',
    version: 1,
    exportedAt: nowISO(),
    site: content.site,
    tools: content.tools.slice().sort((a, b) => a.order - b.order),
    resources: resources.items.slice().sort((a, b) => a.order - b.order),
    assets: assets.items.slice()
  };
}

function replaceAll(payload) {
  if (!payload || !Array.isArray(payload.tools) || !payload.tools.length) {
    const err = new Error('导入数据缺少有效的 tools 数组');
    err.code = 'INVALID_BACKUP';
    throw err;
  }

  const at = nowISO();
  const sitePatch = payload.site && typeof payload.site === 'object' ? payload.site : {};
  ['name', 'brand', 'tagline', 'announcement', 'description'].forEach((key) => {
    if (typeof sitePatch[key] === 'string') content.site[key] = sitePatch[key].slice(0, 2000);
  });

  content.tools = payload.tools.map((item) => ({
    id: item && item.id ? String(item.id) : newId('t_'),
    key: String((item && item.key) || '').trim(),
    name: String((item && item.name) || '').trim(),
    tagline: String((item && item.tagline) || '').trim(),
    category: String((item && item.category) || '未分类').trim() || '未分类',
    visible: item && item.visible !== undefined ? Boolean(item.visible) : true,
    order: item && Number.isFinite(Number(item.order)) ? Number(item.order) : 999,
    createdAt: (item && item.createdAt) || at,
    updatedAt: at
  })).filter((tool) => tool.key && tool.name);

  if (!content.tools.length) {
    const err = new Error('导入数据中没有可用的工具条目（key 与 name 不能为空）');
    err.code = 'INVALID_BACKUP';
    throw err;
  }

  normalizeOrder();
  saveContent();

  if (Array.isArray(payload.resources) && payload.resources.length) {
    const rat = nowISO();
    resources.items = payload.resources.map((item, index) => ({
      id: item && item.id ? String(item.id) : newId('r_'),
      tag: String((item && item.tag) || '资料').trim().slice(0, 12) || '资料',
      title: String((item && item.title) || '').trim().slice(0, 120),
      path: String((item && item.path) || '').trim().slice(0, 500),
      note: String((item && item.note) || '').trim().slice(0, 200),
      order: index + 1,
      createdAt: (item && item.createdAt) || rat,
      updatedAt: rat
    })).filter((item) => item.title);
    saveResources();
    snapshotResources();
  }

  return { site: content.site, tools: content.tools.length, resources: resources.items.length };
}

module.exports = {
  DATA_DIR,
  UPLOAD_DIR,
  CONTENT_FILE,
  ASSETS_FILE,
  RESOURCES_FILE,
  AUDIT_FILE,
  SNAPSHOT_FILE,
  load,
  loadAssets,
  loadResources,
  snapshot,
  getContent,
  getSite,
  updateSite,
  listTools,
  getTool,
  createTool,
  updateTool,
  deleteTool,
  reorderTools,
  listResources,
  getResource,
  createResource,
  updateResource,
  deleteResource,
  scanResources,
  listAssets,
  addAsset,
  getAsset,
  deleteAsset,
  audit,
  readAudit,
  exportAll,
  replaceAll
};
