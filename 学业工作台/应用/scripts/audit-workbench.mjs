import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const ROOT = path.resolve(WB, '..');
const OUT_JSON = path.join(WB, '盘点', '数据体检.json');
const OUT_MD = path.join(WB, '盘点', '数据体检报告.md');
const CLEANUP_LOG = path.join(WB, '盘点', '数据清理执行记录.json');
const DAY = 86400000;
const now = Date.now();
const today = new Date(now).toISOString().slice(0, 10);

const rel = (p) => path.relative(WB, p).replaceAll('\\', '/');
const prel = (p) => path.relative(ROOT, p).replaceAll('\\', '/');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const round = (n, d = 1) => Number(Number(n).toFixed(d));
const mb = (bytes) => round(bytes / 1024 / 1024, 1);

function listDirs(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory() && !e.isSymbolicLink()).map((e) => e.name).sort();
  } catch {
    return [];
  }
}

const inventory = [];
const allDirs = [];
const links = [];
const skipNames = new Set(['.git', 'node_modules']);

function walkRoot(dir) {
  allDirs.push(dir);
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (skipNames.has(e.name)) continue;
    const p = path.join(dir, e.name);
    let st;
    try {
      st = fs.lstatSync(p);
    } catch {
      continue;
    }
    if (st.isSymbolicLink()) {
      let target = '';
      try { target = fs.readlinkSync(p); } catch {}
      let broken = false;
      try { fs.statSync(p); } catch { broken = true; }
      links.push({ path: prel(p), target: String(target).replace(/^\\\\\?\\/, ''), broken });
      continue;
    }
    if (st.isDirectory()) walkRoot(p);
    else if (st.isFile()) {
      inventory.push({
        p,
        rel: prel(p),
        size: st.size,
        mtimeMs: st.mtimeMs,
        nlink: st.nlink || 1,
        dev: String(st.dev || 0),
        ino: String(st.ino || 0),
      });
    }
  }
}
walkRoot(ROOT);

const statCache = new Map();
function statsFor(dir) {
  if (statCache.has(dir)) return statCache.get(dir);
  const prefix = dir === ROOT ? '' : dir + path.sep;
  let files = 0;
  let bytes = 0;
  let physical = 0;
  let hardFiles = 0;
  let hardBytes = 0;
  let newest = 0;
  const seenInodes = new Set();
  for (const f of inventory) {
    if (prefix && !f.p.startsWith(prefix)) continue;
    files++;
    bytes += f.size;
    if (f.mtimeMs > newest) newest = f.mtimeMs;
    const key = f.nlink > 1 ? `${f.dev}:${f.ino}` : '';
    if (f.nlink > 1) {
      hardFiles++;
      hardBytes += f.size;
    }
    if (key && seenInodes.has(key)) continue;
    if (key) seenInodes.add(key);
    physical += f.size;
  }
  const out = { files, bytes, physical_bytes: physical, hardlinked_files: hardFiles, hardlinked_bytes: hardBytes, newest };
  statCache.set(dir, out);
  return out;
}

function zStat(label, dir) {
  if (!fs.existsSync(dir)) return null;
  const s = statsFor(dir);
  return {
    label,
    files: s.files,
    mb: mb(s.bytes),
    physical_mb: mb(s.physical_bytes),
    hardlinked_files: s.hardlinked_files,
    hardlinked_mb: mb(s.hardlinked_bytes),
    newest: s.newest ? new Date(s.newest).toISOString() : '',
    newest_ms: s.newest,
  };
}

function simpleTreeStat(dir) {
  let files = 0;
  let bytes = 0;
  let newest = 0;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const p = path.join(cur, e.name);
      let st;
      try { st = fs.lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) stack.push(p);
      else if (st.isFile()) {
        files++;
        bytes += st.size;
        if (st.mtimeMs > newest) newest = st.mtimeMs;
      }
    }
  }
  return { files, bytes, newest };
}

const rootSummary = {
  files: inventory.length,
  logical_mb: mb(inventory.reduce((a, f) => a + f.size, 0)),
  physical_mb: mb(statsFor(ROOT).physical_bytes),
  hardlinked_files: statsFor(ROOT).hardlinked_files,
  hardlink_saved_mb: mb(statsFor(ROOT).bytes - statsFor(ROOT).physical_bytes),
  scanned_at: new Date(now).toISOString(),
  skipped: ['.git（单列）', 'node_modules（统计口径跳过）'],
};

const brokenLinks = links.filter((l) => l.broken);
const linkSummary = {
  total: links.length,
  broken: brokenLinks.length,
  broken_active: brokenLinks.filter((l) => !l.path.startsWith('归档/')).length,
  broken_archive: brokenLinks.filter((l) => l.path.startsWith('归档/')).length,
  items: links.slice(0, 80),
};

const hardGroupsMap = new Map();
for (const f of inventory) {
  if (f.nlink <= 1 || !f.ino || f.ino === '0') continue;
  const key = `${f.dev}:${f.ino}`;
  if (!hardGroupsMap.has(key)) hardGroupsMap.set(key, []);
  hardGroupsMap.get(key).push(f);
}
const hardlinkGroups = [...hardGroupsMap.values()]
  .filter((g) => g.length > 1)
  .map((g) => ({ size: g[0].size, copies: g.length, saved_bytes: (g.length - 1) * g[0].size, paths: g.map((x) => x.rel) }))
  .sort((a, b) => b.saved_bytes - a.saved_bytes);
const hardlinkSummary = {
  groups: hardlinkGroups.length,
  files: hardlinkGroups.reduce((a, g) => a + g.copies, 0),
  saved_mb: mb(hardlinkGroups.reduce((a, g) => a + g.saved_bytes, 0)),
  top: hardlinkGroups.slice(0, 15).map((g) => ({ ...g, saved_mb: mb(g.saved_bytes), size_mb: mb(g.size) })),
};

const rootTop = [];
for (const e of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (e.name === '.git') continue;
  const p = path.join(ROOT, e.name);
  let st;
  try { st = fs.lstatSync(p); } catch { continue; }
  if (st.isSymbolicLink()) {
    rootTop.push({ name: e.name, type: 'symlink', files: 0, mb: 0, physical_mb: 0 });
  } else if (st.isDirectory()) {
    const s = statsFor(p);
    rootTop.push({ name: e.name, type: 'dir', files: s.files, mb: mb(s.bytes), physical_mb: mb(s.physical_bytes), hardlinked_files: s.hardlinked_files });
  } else if (st.isFile()) {
    rootTop.push({ name: e.name, type: 'file', files: 1, mb: mb(st.size), physical_mb: mb(st.size) });
  }
}
rootTop.sort((a, b) => b.mb - a.mb);
const gitDir = path.join(ROOT, '.git');
const gitStat = fs.existsSync(gitDir) ? simpleTreeStat(gitDir) : { files: 0, bytes: 0, newest: 0 };

const childBreakdown = (base) => {
  if (!fs.existsSync(base)) return [];
  return listDirs(base).map((name) => {
    const p = path.join(base, name);
    const s = statsFor(p);
    return { name, files: s.files, mb: mb(s.bytes), physical_mb: mb(s.physical_bytes), hardlinked_files: s.hardlinked_files };
  }).sort((a, b) => b.mb - a.mb);
};

const zoneDefs = [
  ['content', path.join(WB, 'content')],
  ['学业工作台/料', path.join(WB, '料')],
  ['学业工作台/收件箱', path.join(WB, '收件箱')],
  ['学业工作台/应用', APP],
  ['学业工作台/网页版', path.join(WB, '网页版')],
  ['学业工作台/发布', path.join(WB, '发布')],
  ['学业工作台/入口', path.join(WB, '入口')],
  ['学业工作台/工具链', path.join(WB, '工具链')],
  ['学业工作台/子台数据', path.join(WB, '子台数据')],
  ['学业工作台/子台', path.join(WB, '子台')],
  ['学业工作台/法', path.join(WB, '法')],
  ['学业工作台/规划', path.join(WB, '规划')],
  ['学业工作台/工作台账', path.join(WB, '工作台账')],
  ['学业工作台/源', path.join(WB, '源')],
  ['数据收集', path.join(ROOT, '数据收集')],
  ['归档', path.join(ROOT, '归档')],
  ['本地工程总集', path.join(ROOT, '本地工程总集')],
  ['总档案', path.join(ROOT, '总档案')],
  ['本地AGENTS', path.join(ROOT, '本地AGENTS')],
];
const zones = zoneDefs.map(([label, dir]) => zStat(label, dir)).filter(Boolean);
const dataTop = childBreakdown(path.join(ROOT, '数据收集'));
const materialTop = childBreakdown(path.join(WB, '料'));
const workbenchTop = childBreakdown(WB);
const archiveTop = childBreakdown(path.join(ROOT, '归档'));
const courseCollectTop = childBreakdown(path.join(ROOT, '数据收集', '学科知识采集'));
const ebookTop = childBreakdown(path.join(WB, '料', '电子书域'));
const textbookTop = childBreakdown(path.join(WB, '料', '教材资产'));
const breakdowns = {
  '数据收集': dataTop,
  '学业工作台': workbenchTop,
  '学业工作台/料': materialTop,
  '学业工作台/料/电子书域': ebookTop,
  '学业工作台/料/教材资产': textbookTop,
  '数据收集/学科知识采集': courseCollectTop,
  '归档': archiveTop,
  '本地工程总集': childBreakdown(path.join(ROOT, '本地工程总集')),
  '总档案': childBreakdown(path.join(ROOT, '总档案')),
};

function walkTextFiles(root, out, exts, maxBytes = 2 * 1024 * 1024) {
  let stat;
  try { stat = fs.lstatSync(root); } catch { return; }
  if (stat.isSymbolicLink()) return;
  if (stat.isFile()) {
    if (stat.size <= maxBytes && exts.has(path.extname(root).toLowerCase())) out.push(root);
    return;
  }
  let entries;
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name === '.git' || e.name === 'node_modules' || e.name === '网页版' || e.name === '发布') continue;
    const p = path.join(root, e.name);
    let st;
    try { st = fs.lstatSync(p); } catch { continue; }
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) walkTextFiles(p, out, exts, maxBytes);
    else if (st.isFile() && st.size <= maxBytes && exts.has(path.extname(p).toLowerCase())) out.push(p);
  }
}

const textExts = new Set(['.md', '.mjs', '.js', '.json', '.ps1', '.py', '.txt', '.yaml', '.yml', '.html', '.csv']);
let activeDocs = [];
walkTextFiles(path.join(WB, '盘点'), activeDocs, textExts);
walkTextFiles(path.join(WB, '工作台账'), activeDocs, textExts);
walkTextFiles(path.join(APP, 'docs'), activeDocs, textExts);
walkTextFiles(path.join(APP, 'scripts'), activeDocs, textExts);
walkTextFiles(path.join(APP, 'config'), activeDocs, textExts);
walkTextFiles(path.join(WB, 'content'), activeDocs, textExts);
walkTextFiles(path.join(WB, '更新日志.md'), activeDocs, textExts);
walkTextFiles(path.join(WB, '使用说明.md'), activeDocs, textExts);
walkTextFiles(path.join(ROOT, '本地AGENTS'), activeDocs, textExts);
walkTextFiles(path.join(ROOT, 'README.md'), activeDocs, textExts);
walkTextFiles(path.join(ROOT, '目录树.md'), activeDocs, textExts);
walkTextFiles(path.join(ROOT, '总档案', '02-锚点', '会话回执'), activeDocs, textExts);
const selfGenerated = new Set(['盘点/数据体检.json', '盘点/数据体检报告.md', '盘点/工作流透明度.md', '盘点/工作流透明度.html', '盘点/数据清理执行记录.json']);
activeDocs = activeDocs.filter((f) => !selfGenerated.has(rel(f)));

const textCache = new Map();
function textOf(file) {
  if (!textCache.has(file)) {
    try { textCache.set(file, fs.readFileSync(file, 'utf8')); } catch { textCache.set(file, ''); }
  }
  return textCache.get(file);
}

const inboxDir = path.join(WB, '收件箱');
const inboxDirs = listDirs(inboxDir);
const inbox = [];
for (const name of inboxDirs) {
  const dir = path.join(inboxDir, name);
  const s = statsFor(dir);
  const manifestPath = path.join(dir, 'manifest.json');
  let manifest = null;
  let manifestError = '';
  if (fs.existsSync(manifestPath)) {
    try { manifest = readJson(manifestPath); } catch (err) { manifestError = err.message; }
  }
  const hits = [];
  for (const f of activeDocs) {
    if (f.startsWith(dir + path.sep)) continue;
    if (textOf(f).includes(name)) hits.push(rel(f));
  }
  const mtime = s.newest || fs.statSync(dir).mtimeMs;
  const ageDays = round((now - mtime) / DAY, 1);
  const status = String(manifest?.status || manifest?.state || '').trim();
  const summary = String(manifest?.summary || '').trim();
  let classification = '未分类';
  if (hits.length > 0) classification = '活跃引用';
  else if (status.includes('已并入') || status.includes('并入') || status.includes('已接入') || status.includes('完成')) classification = '可归档候选（清单称已并入/完成）';
  else if (status) classification = status;
  else if (!manifest) classification = '无清单-待判定';
  const flags = [];
  if (!manifest) flags.push('无manifest');
  if (manifestError) flags.push('manifest不可解析');
  if (hits.length === 0) flags.push('活跃文档零引用');
  if (s.bytes > 20 * 1024 * 1024) flags.push('大于20MB');
  if (ageDays > 3 && hits.length === 0) flags.push('超过3天且零引用');
  if (status && /待.*验收|待验收|待并入|待主线|待人工/.test(status) && ageDays > 1) flags.push('待验收已超1天');
  inbox.push({
    name,
    files: s.files,
    bytes: s.bytes,
    kb: round(s.bytes / 1024, 1),
    mb: mb(s.bytes),
    modified: new Date(mtime).toISOString(),
    age_days: ageDays,
    has_manifest: Boolean(manifest),
    manifest_error: manifestError,
    status,
    title: String(manifest?.title || '').trim(),
    target: String(manifest?.target || '').trim(),
    summary: summary.length > 220 ? summary.slice(0, 220) + '…' : summary,
    references: { count: hits.length, files: hits.slice(0, 8) },
    classification,
    flags,
  });
}

const inboxSummary = {};
for (const row of inbox) inboxSummary[row.classification] = (inboxSummary[row.classification] || 0) + 1;
const inboxTotal = {
  dirs: inbox.length,
  files: inbox.reduce((a, b) => a + b.files, 0),
  mb: mb(inbox.reduce((a, b) => a + b.bytes, 0)),
  with_manifest: inbox.filter((x) => x.has_manifest).length,
  without_manifest: inbox.filter((x) => !x.has_manifest).length,
  unreferenced: inbox.filter((x) => x.references.count === 0).length,
  no_manifest_and_unreferenced: inbox.filter((x) => !x.has_manifest && x.references.count === 0).length,
  large: inbox.filter((x) => x.bytes > 20 * 1024 * 1024).length,
};

const tempDirs = [];
const tempRegex = /^(\.tmp.*|\.cache|\.pytest_cache|\.mypy_cache|\.ruff_cache|\.venv|__pycache__|Temp|temp|tmp|edge-profile.*)$/i;
const allDirsSorted = [...allDirs].sort((a, b) => a.split(path.sep).length - b.split(path.sep).length);
const pickedTemp = [];
for (const dir of allDirsSorted) {
  if (dir === ROOT) continue;
  const name = path.basename(dir);
  if (!tempRegex.test(name)) continue;
  if (pickedTemp.some((p) => dir === p || dir.startsWith(p + path.sep))) continue;
  pickedTemp.push(dir);
  const s = statsFor(dir);
  const r = prel(dir);
  let classification = '可评估清理';
  if (r.startsWith('归档/')) classification = '历史归档内（保留）';
  else if (r.includes('平台资源库/')) classification = '平台快照内（随快照保留）';
  else if (r.includes('AI工作框架数据收集/temp')) classification = '含研究摘录（先复核）';
  else if (r === '数据收集/学科知识采集/temp') classification = '含证据PDF（先复核）';
  else if (r.includes('豆包工作') || r.includes('_工具/temp')) classification = '平台/工具临时（先复核）';
  tempDirs.push({
    path: r,
    files: s.files,
    bytes: s.bytes,
    mb: mb(s.bytes),
    classification,
    active_references: activeDocs.filter((f) => textOf(f).includes(name)).length,
  });
}
tempDirs.sort((a, b) => b.bytes - a.bytes);

const profileDir = path.join(WB, '入口', '.app-profile');
let browserProfile = null;
if (fs.existsSync(profileDir)) {
  const s = statsFor(profileDir);
  const cacheNames = ['component_crx_cache', 'ProvenanceData', 'GrShaderCache', 'ShaderCache', 'Edge Wallet', 'WidevineCdm', 'Default/Cache', 'Default/Code Cache', 'Default/GPUCache', 'Default/DawnGraphiteCache', 'Default/DawnWebGPUCache'];
  const caches = [];
  for (const n of cacheNames) {
    const p = path.join(profileDir, ...n.split('/'));
    if (fs.existsSync(p)) {
      const cs = statsFor(p);
      caches.push({ name: n, files: cs.files, mb: mb(cs.bytes) });
    }
  }
  const cacheBytes = caches.reduce((a, c) => a + c.mb * 1024 * 1024, 0);
  browserProfile = {
    path: '学业工作台/入口/.app-profile',
    mb: mb(s.bytes),
    files: s.files,
    default_exists: fs.existsSync(path.join(profileDir, 'Default')),
    local_state_exists: fs.existsSync(path.join(profileDir, 'Local State')),
    cache_dirs: caches,
    cache_mb: mb(cacheBytes),
  };
}

const largeFiles = inventory
  .filter((f) => f.size >= 20 * 1024 * 1024)
  .sort((a, b) => b.size - a.size)
  .slice(0, 40)
  .map((f) => ({ path: f.rel, mb: mb(f.size), hardlinked: f.nlink > 1 }));

const packRoot = path.join(WB, '料', '知识资产', '课堂知识包');
const packs = [];
for (const name of listDirs(packRoot)) {
  const dir = path.join(packRoot, name);
  const manifestPath = path.join(dir, 'manifest.json');
  let manifest = null;
  try { manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : null; } catch {}
  const readItems = (file) => {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) return [];
    try {
      const d = readJson(p);
      return Array.isArray(d.items) ? d.items : [];
    } catch {
      return [];
    }
  };
  const examples = readItems('examples.json');
  const concepts = readItems('concepts.json');
  const methods = readItems('methods.json');
  const tables = readItems('tables.json');
  const missingImages = [];
  for (const e of examples) {
    if (!e.image) continue;
    const ip = path.resolve(dir, e.image);
    if (!fs.existsSync(ip)) missingImages.push(e.id || e.title || e.image);
  }
  packs.push({
    pack: name,
    subject: manifest?.subject || '',
    topic: manifest?.topic || manifest?.title || '',
    status: manifest?.status || '',
    counts: { concepts: concepts.length, methods: methods.length, examples: examples.length, tables: tables.length },
    missing_images: missingImages,
    files: statsFor(dir).files,
  });
}

const contentManifestPath = path.join(WB, 'content', 'manifest.json');
let contentManifest = null;
try {
  const m = readJson(contentManifestPath);
  contentManifest = { schema: m.schema || '', updated: m.updated || m.generated || '', keys: Object.keys(m) };
} catch {}

function readEdgeHash(f, headLen, tailLen = 0) {
  let fd;
  try {
    fd = fs.openSync(f.p, 'r');
    const h = crypto.createHash('sha256');
    h.update(String(f.size));
    const head = Buffer.alloc(Math.min(headLen, f.size));
    fs.readSync(fd, head, 0, head.length, 0);
    h.update(head);
    if (tailLen > 0 && f.size > head.length) {
      const tlen = Math.min(tailLen, f.size - head.length);
      const tail = Buffer.alloc(tlen);
      fs.readSync(fd, tail, 0, tlen, f.size - tlen);
      h.update(tail);
    }
    return h.digest('hex');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) try { fs.closeSync(fd); } catch {}
  }
}

function fileFingerprint(f) {
  if (f.size <= 8 * 1024 * 1024) {
    try {
      return crypto.createHash('sha256').update(fs.readFileSync(f.p)).digest('hex');
    } catch {
      return '';
    }
  }
  return readEdgeHash(f, 1024 * 1024, 1024 * 1024);
}

function hashDuplicates() {
  const hashSkipPrefixes = ['数据收集/平台资源库/', '数据收集/Surfcore/'];
  const skippedFiles = inventory.filter((f) => hashSkipPrefixes.some((p) => f.rel.startsWith(p)));
  const skippedByPrefix = hashSkipPrefixes.map((prefix) => {
    const rows = skippedFiles.filter((f) => f.rel.startsWith(prefix));
    return { path: prefix.replace(/\/$/, ''), files: rows.length, mb: mb(rows.reduce((a, f) => a + f.size, 0)) };
  });
  const all = inventory.filter((f) => f.size >= 1024 && !hashSkipPrefixes.some((p) => f.rel.startsWith(p)));
  const bySize = new Map();
  for (const f of all) {
    if (!bySize.has(f.size)) bySize.set(f.size, []);
    bySize.get(f.size).push(f);
  }
  const groups = [];
  let quickCandidates = 0;
  let hashCandidates = 0;
  for (const [size, files] of bySize) {
    if (files.length < 2) continue;
    const byInode = new Map();
    for (const f of files) {
      const key = f.nlink > 1 && f.ino && f.ino !== '0' ? `${f.dev}:${f.ino}` : f.p;
      if (!byInode.has(key)) byInode.set(key, []);
      byInode.get(key).push(f);
    }
    if (byInode.size < 2) continue;
    quickCandidates += files.length;
    const byQuick = new Map();
    for (const f of files) {
      const q = size <= 64 * 1024 ? fileFingerprint(f) : readEdgeHash(f, 16 * 1024, 8 * 1024);
      if (!q) continue;
      if (!byQuick.has(q)) byQuick.set(q, []);
      byQuick.get(q).push(f);
    }
    for (const [, quickPaths] of byQuick) {
      if (quickPaths.length < 2) continue;
      hashCandidates += quickPaths.length;
      const byFp = new Map();
      for (const f of quickPaths) {
        const fp = fileFingerprint(f);
        if (!fp) continue;
        if (!byFp.has(fp)) byFp.set(fp, []);
        byFp.get(fp).push(f);
      }
      for (const [, paths] of byFp) {
        if (paths.length < 2) continue;
        const inodeGroups = new Map();
        for (const f of paths) {
          const key = f.nlink > 1 && f.ino && f.ino !== '0' ? `${f.dev}:${f.ino}` : f.p;
          if (!inodeGroups.has(key)) inodeGroups.set(key, []);
          inodeGroups.get(key).push(f);
        }
        if (inodeGroups.size < 2) continue;
        const rels = [...inodeGroups.values()].map((g) => g.map((x) => x.rel).sort()[0]).sort();
        const copies = inodeGroups.size;
        const method = size > 8 * 1024 * 1024 ? '头尾1MB指纹（删除前需全量SHA256复核）' : 'SHA256全文';
        let category = '跨区/其他重复';
        if (rels.every((p) => p.includes('教材Markdown拆分-v1/'))) category = '教材双视图镜像（按教材/按类型）';
        else if (rels.every((p) => p.includes('20261217-专题化内容架构/') && (p.includes('实验室开源包/') || p.includes('实验室原型/')))) category = '实验室原型与打包镜像';
        else if (rels.every((p) => p.includes('高中教材-AI阅读版-MD'))) category = '教材AI阅读版按页重复图（保留）';
        else if (rels.every((p) => p.startsWith('学业工作台/收件箱/'))) category = '收件箱内重复';
        else if (rels.every((p) => p.startsWith('归档/'))) category = '归档历史内重复';
        else if (rels.some((p) => p.startsWith('归档/'))) category = '活跃区与归档重复（归档保留）';
        groups.push({ size, copies, wasted_bytes: (copies - 1) * size, category, method, paths: rels });
      }
    }
  }
  const byCategory = {};
  for (const g of groups) {
    if (!byCategory[g.category]) byCategory[g.category] = { groups: 0, files: 0, wasted_bytes: 0 };
    byCategory[g.category].groups++;
    byCategory[g.category].files += g.copies;
    byCategory[g.category].wasted_bytes += g.wasted_bytes;
  }
  const actionable = groups.filter((g) => g.category === '收件箱内重复' || g.category === '跨区/其他重复');
  const actionableBytes = actionable.reduce((a, g) => a + g.wasted_bytes, 0);
  const scopeKey = (p) => {
    const parts = p.split('/');
    if (parts[0] === '学业工作台' && parts[1] === '料') return parts.slice(0, 4).join('/');
    if (parts[0] === '学业工作台') return parts.slice(0, 3).join('/');
    if (parts[0] === '数据收集') return parts.slice(0, 3).join('/');
    if (parts[0] === '本地工程总集') return parts.slice(0, 4).join('/');
    if (parts[0] === '本地AGENTS') return parts.slice(0, 3).join('/');
    return parts[0];
  };
  const patternMap = new Map();
  for (const g of actionable) {
    const keys = [...new Set(g.paths.map(scopeKey))].sort();
    const key = keys.join(' ↔ ');
    if (!patternMap.has(key)) patternMap.set(key, { pattern: key, groups: 0, wasted_bytes: 0, example: g.paths.slice(0, 2) });
    const p = patternMap.get(key);
    p.groups++;
    p.wasted_bytes += g.wasted_bytes;
  }
  const patterns = [...patternMap.values()].sort((a, b) => b.wasted_bytes - a.wasted_bytes).map((p) => ({ ...p, wasted_mb: mb(p.wasted_bytes) }));
  const largeGroups = groups.filter((g) => g.size > 2 * 1024 * 1024);
  actionable.sort((a, b) => b.wasted_bytes - a.wasted_bytes || b.size - a.size);
  groups.sort((a, b) => b.wasted_bytes - a.wasted_bytes || b.size - a.size);
  const slim = (g) => ({ ...g, size_mb: mb(g.size), wasted_mb: mb(g.wasted_bytes), paths: g.paths.slice(0, 6), path_count: g.paths.length });
  return {
    scope: '全工程（跳过 .git、node_modules；不哈希平台资源库/Surfcore 快照；≤8MB 全文 SHA256，>8MB 头尾 1MB 指纹）；清理建议仅针对学习区，个人生活储备线只盘点不处理',
    scanned_files: all.length,
    skipped_roots: skippedByPrefix,
    quick_candidates: quickCandidates,
    hash_candidates: hashCandidates,
    groups: groups.length,
    duplicate_files: groups.reduce((a, g) => a + g.copies, 0),
    wasted_mb: mb(groups.reduce((a, g) => a + g.wasted_bytes, 0)),
    beyond_2mb_groups: largeGroups.length,
    beyond_2mb_mb: mb(largeGroups.reduce((a, g) => a + g.wasted_bytes, 0)),
    actionable_groups: actionable.length,
    actionable_mb: mb(actionableBytes),
    patterns: patterns.slice(0, 25),
    by_category: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, { groups: v.groups, files: v.files, wasted_mb: mb(v.wasted_bytes) }])),
    top: groups.slice(0, 25).map(slim),
    top_actionable: actionable.slice(0, 25).map(slim),
  };
}

const duplicates = hashDuplicates();

const legacy = {};
for (const name of ['题库-台遗留', '自学总台', '检索工具']) {
  const dir = path.join(WB, '料', name);
  if (!fs.existsSync(dir)) continue;
  const s = statsFor(dir);
  const hits = activeDocs.filter((f) => textOf(f).includes(name)).map(rel).slice(0, 6);
  legacy[name] = { files: s.files, mb: mb(s.bytes), references: hits.length, ref_files: hits };
}
const runtimeDir = path.join(WB, 'runtime');
const runtime = fs.existsSync(runtimeDir) ? fs.readdirSync(runtimeDir).map((name) => {
  const p = path.join(runtimeDir, name);
  const st = fs.statSync(p);
  return { name, kb: round(st.size / 1024, 1), modified: new Date(st.mtimeMs).toISOString() };
}) : [];

let cleanupLog = null;
if (fs.existsSync(CLEANUP_LOG)) {
  try {
    const c = readJson(CLEANUP_LOG);
    cleanupLog = { summary: c.summary, recent: (c.actions || []).slice(-30).reverse() };
  } catch {}
}

const findings = [];
const activeBroken = brokenLinks.filter((l) => !l.path.startsWith('归档/'));
const archiveBroken = brokenLinks.filter((l) => l.path.startsWith('归档/'));
if (activeBroken.length > 0) {
  findings.push({
    severity: 'P1',
    id: 'broken-links',
    title: `发现 ${activeBroken.length} 个活跃区失效目录联接/符号链接`,
    evidence: activeBroken.slice(0, 10).map((l) => `${l.path} → ${l.target}`),
    action: '修复目标或确认废弃后移除联接；不要让入口指向不存在目录。',
  });
}
if (archiveBroken.length > 0) {
  findings.push({
    severity: 'P2',
    id: 'archive-broken-links',
    title: `归档历史副本内有 ${archiveBroken.length} 个失效联接（不影响现行入口）`,
    evidence: archiveBroken.slice(0, 4).map((l) => `${l.path} → ${l.target}`),
    action: '属于旧快照，按“旧快照不回改”保留；仅作透明记录，不按现行故障处理。',
  });
}
if (inboxTotal.without_manifest > 0) {
  findings.push({
    severity: 'P1',
    id: 'inbox-world-no-manifest',
    title: `${inboxTotal.without_manifest} 个收件箱目录缺少 manifest.json`,
    evidence: inbox.filter((x) => !x.has_manifest).map((x) => x.name).slice(0, 15),
    action: '给仍需保留的目录补 manifest（title/target/status/summary/checks）；已结束的直接归档。',
  });
}
if (inboxTotal.no_manifest_and_unreferenced > 0) {
  findings.push({
    severity: 'P1',
    id: 'inbox-no-manifest-no-ref',
    title: `${inboxTotal.no_manifest_and_unreferenced} 个收件箱目录既无 manifest 也未被活跃文档引用`,
    evidence: inbox.filter((x) => !x.has_manifest && x.references.count === 0).map((x) => x.name).slice(0, 15),
    action: '优先复核：确认是否为一次性截图/日志/中间稿；无价值则删除或归档并记入吸收台账。',
  });
}
if (inboxTotal.unreferenced > 0) {
  findings.push({
    severity: 'P2',
    id: 'inbox-unreferenced',
    title: `${inboxTotal.unreferenced} 个收件箱目录活跃文档零引用`,
    evidence: inbox.filter((x) => x.references.count === 0).map((x) => x.name).slice(0, 15),
    action: '逐条看是否仍被脚本/产物引用；无引用且任务已完成则归档或删除。',
  });
}
if (duplicates.groups > 0) {
  const catText = Object.entries(duplicates.by_category).map(([k, v]) => `${k} ${v.groups} 组 / ${v.wasted_mb}MB`).join('；');
  findings.push({
    severity: 'P2',
    id: 'duplicate-files',
    title: `全工程发现 ${duplicates.groups} 组完全重复文件（可回收 ${duplicates.wasted_mb} MB）：${catText}`,
    evidence: duplicates.top_actionable.slice(0, 8).map((g) => `[${g.category}] ${g.copies} 份 × ${g.size_mb}MB：${g.paths[0]}${g.paths[1] ? ' ↔ ' + g.paths[1] : ''}`),
    action: `教材双视图镜像、实验室镜像与历史归档保留不按垃圾删；收件箱内/跨区其他重复 ${duplicates.actionable_groups} 组约 ${duplicates.actionable_mb} MB 需逐组复核；大于 8MB 的条目使用头尾指纹，删除前必须全量 SHA256 复核。`,
  });
}
const actionableTemps = tempDirs.filter((x) => x.classification === '可评估清理' && x.bytes > 0);
if (actionableTemps.length > 0) {
  findings.push({
    severity: 'P2',
    id: 'temp-candidates',
    title: `全工程发现 ${actionableTemps.length} 个可评估清理的临时/缓存目录（${round(actionableTemps.reduce((a, x) => a + x.mb, 0), 1)} MB）`,
    evidence: actionableTemps.slice(0, 10).map((x) => `${x.path}（${x.files} 文件 / ${x.mb} MB）`),
    action: '确认没有进程占用或活跃引用后删除，并在 数据清理执行记录.json 留痕。',
  });
}
if (browserProfile && browserProfile.cache_mb > 20) {
  findings.push({
    severity: 'P2',
    id: 'entry-profile-cache',
    title: `入口 .app-profile 仍有 ${browserProfile.cache_mb} MB 可重建浏览器缓存`,
    evidence: browserProfile.cache_dirs.map((c) => `${c.name} ${c.mb} MB`).slice(0, 8),
    action: '只清缓存目录；Default 用户数据与 Local State 必须保留（含今日任务/错题本 localStorage）。',
  });
}
const deskArchive = path.join(ROOT, '归档', 'desktop-20261211');
if (fs.existsSync(deskArchive)) {
  const s = statsFor(deskArchive);
  if (s.bytes > 5 * 1024 * 1024 * 1024) {
    findings.push({
      severity: 'P2',
      id: 'archive-desktop-large',
      title: `归档/desktop-20261211 占用 ${mb(s.bytes)} MB（旧桌面教材 PDF 历史归档）`,
      evidence: [`${s.files} 个文件`, '归档只读保留，不作入口'],
      action: '历史归档默认不清退；若需释放空间，需用户明确批准后按清单处理。',
    });
  }
}
for (const p of packs) {
  if (p.missing_images.length > 0) {
    findings.push({
      severity: 'P2',
      id: `pack-missing-images-${p.pack}`,
      title: `知识包 ${p.pack} 缺 ${p.missing_images.length} 张例题图`,
      evidence: p.missing_images,
      action: p.subject === '生物' && p.pack.includes('被动运输') ? '已确认属预期无图，不补造；在清单保持说明。' : '补图或标记 [待核]。',
    });
  }
}
for (const [name, info] of Object.entries(legacy)) {
  if (info.references === 0) {
    findings.push({
      severity: 'P2',
      id: `legacy-${name}`,
      title: `料/${name} 零活跃引用（${info.files} 文件，${info.mb} MB）`,
      evidence: info.ref_files,
      action: '确认是否为旧工具遗留；无引用可归档，保留在盘点里说明。',
    });
  }
}
if (runtime.some((x) => x.name === 'launch.log' && x.kb > 100)) {
  findings.push({
    severity: 'P2',
    id: 'runtime-log-growth',
    title: 'runtime/launch.log 超过 100KB，属于运行日志',
    evidence: runtime.filter((x) => x.name === 'launch.log'),
    action: '日志可再生；归档或截断前确认没有审计引用。',
  });
}

const result = {
  schema: 'workbench/data-audit/v2',
  generated_at: new Date(now).toISOString(),
  date: today,
  roots: { workbench: WB, project: ROOT },
  root_summary: { ...rootSummary, git: { files: gitStat.files, mb: mb(gitStat.bytes) } },
  root_top: rootTop,
  zones,
  breakdowns,
  data_top: dataTop,
  material_top: materialTop,
  links: linkSummary,
  hardlinks: hardlinkSummary,
  temp_dirs: tempDirs,
  browser_profile: browserProfile,
  large_files: largeFiles,
  cleanup_log: cleanupLog,
  inbox_summary: inboxTotal,
  inbox_classification: Object.fromEntries(Object.entries(inboxSummary).sort((a, b) => b[1] - a[1])),
  inbox,
  knowledge_packs: packs,
  legacy,
  runtime,
  duplicates,
  content_manifest: contentManifest,
  findings,
};

fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(result, null, 2), 'utf8');

const md = [];
md.push(`# 数据体检报告（${today}）`, '');
md.push('> 生成方式：`node 学业工作台/应用/scripts/audit-workbench.mjs`（全工程扫描，只读统计不修改数据；清理另记 `数据清理执行记录.json`）。数字每次重算，不写死。', '');
md.push('## 一、总览', '');
md.push(`- 全工程（跳过 .git / node_modules）：${rootSummary.files} 文件，逻辑 ${rootSummary.logical_mb} MB，去重后物理约 ${rootSummary.physical_mb} MB；硬链接 ${rootSummary.hardlinked_files} 个文件，节省 ${hardlinkSummary.saved_mb} MB。`);
md.push(`- .git：${gitStat.files} 文件 / ${mb(gitStat.bytes)} MB（单列，不计入上述文件数）。`);
md.push('', '| 根下条目 | 类型 | 文件数 | 逻辑 MB | 物理 MB | 硬链接文件 |', '| --- | --- | ---: | ---: | ---: | ---: |');
for (const x of rootTop) md.push(`| ${x.name} | ${x.type} | ${x.files} | ${x.mb} | ${x.physical_mb} | ${x.hardlinked_files || 0} |`);
md.push('', '## 二、区域明细', '', '| 区域 | 文件数 | 逻辑 MB | 物理 MB | 硬链接 | 最近修改 |', '| --- | ---: | ---: | ---: | ---: | --- |');
for (const z of zones) md.push(`| ${z.label} | ${z.files} | ${z.mb} | ${z.physical_mb} | ${z.hardlinked_files} | ${z.newest ? z.newest.slice(0, 16).replace('T', ' ') : '—'} |`);
md.push('', '## 三、二级目录下钻', '');
for (const [name, rows] of Object.entries(breakdowns)) {
  md.push(`### ${name}`, '', '| 子目录 | 文件 | 逻辑 MB | 物理 MB | 硬链接文件 |', '| --- | ---: | ---: | ---: | ---: |');
  if (!rows.length) md.push('| — | — | — | — | — |');
  for (const r of rows.slice(0, 30)) md.push(`| ${r.name} | ${r.files} | ${r.mb} | ${r.physical_mb} | ${r.hardlinked_files} |`);
  md.push('');
}
md.push('## 四、目录联接与硬链接', '');
md.push(`- 联接/符号链接共 ${linkSummary.total} 个，失效 ${linkSummary.broken} 个（活跃区 ${linkSummary.broken_active} / 归档历史副本 ${linkSummary.broken_archive}）；扫描时跳过链接本身，避免重复计体积。`);
if (linkSummary.items.length) {
  md.push('', '| 链接 | 指向 | 状态 |', '| --- | --- | --- |');
  for (const l of linkSummary.items.slice(0, 40)) md.push(`| ${l.path} | ${l.target || '—'} | ${l.broken ? '失效' : '正常'} |`);
}
md.push('', `- 硬链接 ${hardlinkSummary.groups} 组 / ${hardlinkSummary.files} 个路径 / 节省 ${hardlinkSummary.saved_mb} MB（同盘同 inode，不再占双份）。`);
if (hardlinkSummary.top.length) {
  md.push('', '| 路径数 | 单文件 MB | 节省 MB | 路径 |', '| ---: | ---: | ---: | --- |');
  for (const g of hardlinkSummary.top) md.push(`| ${g.copies} | ${g.size_mb} | ${g.saved_mb} | ${g.paths.join(' ↔ ')} |`);
}
md.push('', '## 五、临时/缓存候选与浏览器配置', '');
md.push('| 目录 | 文件 | MB | 分类 | 活跃引用命中 |', '| --- | ---: | ---: | --- | ---: |');
if (!tempDirs.length) md.push('| — | — | — | — | — |');
for (const t of tempDirs) md.push(`| ${t.path} | ${t.files} | ${t.mb} | ${t.classification} | ${t.active_references} |`);
if (browserProfile) {
  md.push('', `### 入口 .app-profile`, '', `- 剩余 ${browserProfile.files} 文件 / ${browserProfile.mb} MB；Default 用户数据：${browserProfile.default_exists ? '存在' : '缺失'}；Local State：${browserProfile.local_state_exists ? '存在' : '缺失'}；可再生缓存合计 ${browserProfile.cache_mb} MB。`);
  if (browserProfile.cache_dirs.length) md.push(`- 仍存在缓存目录：${browserProfile.cache_dirs.map((c) => `${c.name} ${c.mb}MB`).join('；')}`);
  md.push('- 口径：`Default` 与 `Local State` 可能保存今日任务/错题本 localStorage，不得整目录删除；只清浏览器缓存。');
}
md.push('', '## 六、大文件（≥20MB，前 40）', '', '| 文件 | MB | 硬链接 |', '| --- | ---: | --- |');
if (!largeFiles.length) md.push('| — | — | — |');
for (const f of largeFiles) md.push(`| ${f.path} | ${f.mb} | ${f.hardlinked ? '是' : '否'} |`);
md.push('', '## 七、收件箱体检', '', `- 目录 ${inboxTotal.dirs} · 文件 ${inboxTotal.files} · ${inboxTotal.mb} MB`);
md.push(`- 有 manifest ${inboxTotal.with_manifest} · 无 manifest ${inboxTotal.without_manifest} · 活跃文档零引用 ${inboxTotal.unreferenced} · 两者皆无 ${inboxTotal.no_manifest_and_unreferenced} · 大于 20MB ${inboxTotal.large}`);
md.push('', '| 分类 | 目录数 |', '| --- | ---: |');
for (const [k, v] of Object.entries(result.inbox_classification)) md.push(`| ${k} | ${v} |`);
md.push('', '### 无 manifest 且零引用', '', '| 目录 | 文件 | MB | 最近修改 | 标记 |', '| --- | ---: | ---: | --- | --- |');
const noManNoRef = inbox.filter((x) => !x.has_manifest && x.references.count === 0).sort((a, b) => b.mb - a.mb);
if (!noManNoRef.length) md.push('| — | — | — | — | — |');
for (const x of noManNoRef.slice(0, 30)) md.push(`| ${x.name} | ${x.files} | ${x.mb} | ${x.modified.slice(0, 10)} | ${x.flags.join('、')} |`);
md.push('', '### 有 manifest 且零引用', '', '| 目录 | 状态 | 文件 | MB |', '| --- | --- | ---: | ---: |');
const manNoRef = inbox.filter((x) => x.has_manifest && x.references.count === 0).sort((a, b) => b.mb - a.mb);
if (!manNoRef.length) md.push('| — | — | — | — |');
for (const x of manNoRef.slice(0, 30)) md.push(`| ${x.name} | ${x.status || '—'} | ${x.files} | ${x.mb} |`);
md.push('', '### 大于 20MB 的收件箱目录', '', '| 目录 | 文件 | MB |', '| --- | ---: | ---: |');
const bigInbox = inbox.filter((x) => x.bytes > 20 * 1024 * 1024).sort((a, b) => b.mb - a.mb);
if (!bigInbox.length) md.push('| — | — | — |');
for (const x of bigInbox) md.push(`| ${x.name} | ${x.files} | ${x.mb} |`);
md.push('', '## 八、课堂知识包', '', '| 包 | 学科 | 状态 | 概念 | 方法 | 例题 | 表格 | 缺图 |', '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |');
for (const p of packs) md.push(`| ${p.pack} | ${p.subject} | ${p.status || '—'} | ${p.counts.concepts} | ${p.counts.methods} | ${p.counts.examples} | ${p.counts.tables} | ${p.missing_images.length} |`);
md.push('', '## 九、全工程重复文件', '');
md.push(`- 范围：${duplicates.scope}；扫描 ${duplicates.scanned_files} 个 ≥1KB 文件；同尺寸候选 ${duplicates.quick_candidates} 个，经头尾快筛后全文/指纹复核 ${duplicates.hash_candidates} 个。`);
if (duplicates.skipped_roots?.length) md.push(`- 未纳入哈希的外部/历史根：${duplicates.skipped_roots.map((r) => `${r.path}（${r.files} 文件 / ${r.mb} MB）`).join('；')}。`);
md.push(`- 结果：${duplicates.groups} 组重复、${duplicates.duplicate_files} 个独立副本，可回收 ${duplicates.wasted_mb} MB；其中 >2MB 的重复 ${duplicates.beyond_2mb_groups} 组 / ${duplicates.beyond_2mb_mb} MB。`);
md.push(`- 结构镜像、教材AI阅读版按页图、平台/归档保留项不计垃圾；真正待复核的“收件箱内重复/跨区其他重复”${duplicates.actionable_groups} 组、约 ${duplicates.actionable_mb} MB。`);
md.push('', '| 分类 | 组数 | 独立副本数 | 可回收 |', '| --- | ---: | ---: | ---: |');
for (const [k, v] of Object.entries(duplicates.by_category)) md.push(`| ${k} | ${v.groups} | ${v.files} | ${v.wasted_mb} MB |`);
if (duplicates.patterns?.length) {
  md.push('', '### 待复核重复的目录组合（前 25）', '', '| 目录组合 | 组数 | 可回收 | 样例 |', '| --- | ---: | ---: | --- |');
  for (const p of duplicates.patterns) md.push(`| ${p.pattern} | ${p.groups} | ${p.wasted_mb} MB | ${p.example.join(' ↔ ')} |`);
}
md.push('', '### 待复核重复（前 25 组）', '', '| 分类 | 独立副本 | 单文件 | 可回收 | 校验 | 样例路径 |', '| --- | ---: | ---: | ---: | --- | --- |');
if (!duplicates.top_actionable.length) md.push('| — | — | — | — | — | — |');
for (const g of duplicates.top_actionable) md.push(`| ${g.category} | ${g.copies} | ${g.size_mb} MB | ${g.wasted_mb} MB | ${g.method} | ${g.paths[0]}${g.paths[1] ? ' ↔ ' + g.paths[1] : ''} |`);
md.push('', '## 十、最近清理执行记录', '');
if (!cleanupLog) {
  md.push('- 尚未生成 `盘点/数据清理执行记录.json`。');
} else {
  const cs = cleanupLog.summary;
  md.push(`- 记录时间：${cs.generated_at} · 动作 ${cs.actions} 条 · 删除 ${cs.deleted_files} 文件 / ${mb(cs.deleted_bytes)} MB · 硬链接释放 ${mb(cs.hardlinked_bytes)} MB；有效释放合计约 ${round((cs.deleted_bytes + cs.hardlinked_bytes) / 1024 / 1024, 1)} MB。`);
  md.push('', '| 类别 | 动作数 | 文件 | MB |', '| --- | ---: | ---: | ---: |');
  for (const [k, v] of Object.entries(cs.by_category || {})) md.push(`| ${k} | ${v.actions} | ${v.files} | ${v.mb} |`);
  md.push('', '### 最近动作（最近 30 条）', '', '| 动作 | 类别 | 路径 | MB | 原因 |', '| --- | --- | --- | ---: | --- |');
  for (const a of cleanupLog.recent) md.push(`| ${a.action} | ${a.category} | ${a.path.replaceAll('\\', '/')} | ${a.mb} | ${a.reason} |`);
}
md.push('', '## 十一、发现与建议', '');
for (const f of findings) {
  md.push(`### [${f.severity}] ${f.title}`, '', `- 编号：\`${f.id}\``, `- 建议：${f.action}`);
  if (Array.isArray(f.evidence) && f.evidence.length) md.push(`- 证据：${f.evidence.map((e) => typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 8).join('；')}`);
  md.push('');
}
md.push('## 十二、口径', '', '- 本脚本自身只读扫描，不改文件、不删目录；清理执行与留痕见 `盘点/数据清理执行记录.json`，在 `收件箱/吸收台账.md` 登记。', '- 目录联接/符号链接不跟随、不重复计体积；硬链接按同 inode 识别，逻辑 MB 与物理 MB 分列。', '- 引用数来自活跃文档、脚本、配置、内容源、回执的文本命中，仅作候选排序，不能代替人工确认。', '- 重复检测覆盖全工程（跳过 .git / node_modules）：≤8MB 全文 SHA256；>8MB 头尾 1MB 指纹，仅作候选，删除前必须全量 SHA256 复核。', '');
fs.writeFileSync(OUT_MD, md.join('\n'), 'utf8');
console.log(`数据体检完成：${rel(OUT_JSON)} / ${rel(OUT_MD)}`);
console.log(`全工程 ${rootSummary.files} 文件 / 逻辑 ${rootSummary.logical_mb} MB / 物理 ${rootSummary.physical_mb} MB；区域 ${zones.length}；临时候选 ${tempDirs.length}`);
console.log(`收件箱 ${inboxTotal.dirs} 目录 · 无 manifest ${inboxTotal.without_manifest} · 零引用 ${inboxTotal.unreferenced} · 皆无 ${inboxTotal.no_manifest_and_unreferenced}`);
console.log(`知识包 ${packs.length} · 重复组 ${duplicates.groups}（待复核 ${duplicates.actionable_groups}）· 联接 ${linkSummary.total}（失效 ${linkSummary.broken}）· 发现 ${findings.length} 条`);