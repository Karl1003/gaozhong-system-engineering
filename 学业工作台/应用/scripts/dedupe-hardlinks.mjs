import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const APP = path.resolve(import.meta.dirname, '..');
const WB = path.resolve(APP, '..');
const ROOT = path.resolve(WB, '..');
const LEDGER = path.join(WB, '盘点', '数据清理执行记录.json');
const APPLY = process.argv.includes('--apply');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const prel = (p) => path.relative(ROOT, p).replaceAll('\\', '/');
const round = (n, d = 2) => Number(Number(n).toFixed(d));

const roots = [
  { key: '题库与真题', dir: path.join(ROOT, '数据收集', '题库与真题') },
  { key: '学科知识采集', dir: path.join(ROOT, '数据收集', '学科知识采集') },
  { key: '学科工作区', dir: path.join(ROOT, '数据收集', '学科工作区') },
  { key: '信息库存', dir: path.join(ROOT, '数据收集', '信息库存') },
  { key: '原始资料', dir: path.join(ROOT, '数据收集', '原始资料') },
  { key: '台账', dir: path.join(ROOT, '数据收集', '台账') },
  { key: '资料卡', dir: path.join(ROOT, '数据收集', '资料卡') },
  { key: 'AI工作框架数据收集', dir: path.join(ROOT, '数据收集', 'AI工作框架数据收集') },
  { key: '料/题库', dir: path.join(WB, '料', '题库') },
  { key: '料/电子书域', dir: path.join(WB, '料', '电子书域') },
  { key: '料/教材资产', dir: path.join(WB, '料', '教材资产') },
  { key: '料/知识资产', dir: path.join(WB, '料', '知识资产') },
  { key: '料/学习运营', dir: path.join(WB, '料', '学习运营') },
  { key: 'content', dir: path.join(WB, 'content') },
  { key: '法', dir: path.join(WB, '法') },
  { key: '子台', dir: path.join(WB, '子台') },
  { key: '工具链', dir: path.join(WB, '工具链') },
  { key: '应用/assets', dir: path.join(APP, 'assets') },
  { key: '本地工程总集', dir: path.join(ROOT, '本地工程总集') },
  { key: '本地AGENTS', dir: path.join(ROOT, '本地AGENTS') },
];

const files = [];
for (const r of roots) {
  if (!fs.existsSync(r.dir)) continue;
  const stack = [r.dir];
  while (stack.length) {
    const cur = stack.pop();
    let entries;
    try { entries = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      if (e.name === '.git' || e.name === 'node_modules') continue;
      const p = path.join(cur, e.name);
      let st;
      try { st = fs.lstatSync(p); } catch { continue; }
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) stack.push(p);
      else if (st.isFile()) files.push({ p, rel: prel(p), size: st.size, root: r.key, dev: st.dev, ino: st.ino });
    }
  }
}

function quickHash(f) {
  let fd;
  try {
    fd = fs.openSync(f.p, 'r');
    const h = crypto.createHash('sha256').update(String(f.size));
    const len = Math.min(f.size, 64 * 1024);
    const head = Buffer.alloc(len);
    fs.readSync(fd, head, 0, len, 0);
    h.update(head);
    if (f.size > 1024 * 1024) {
      const tail = Buffer.alloc(16 * 1024);
      fs.readSync(fd, tail, 0, tail.length, f.size - tail.length);
      h.update(tail);
    }
    return h.digest('hex');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) try { fs.closeSync(fd); } catch {}
  }
}

async function fullSha(p, size) {
  if (size <= 32 * 1024 * 1024) {
    return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  }
  const h = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(p)) h.update(chunk);
  return h.digest('hex');
}

const bySize = new Map();
for (const f of files) {
  if (f.size < 1024) continue;
  if (!bySize.has(f.size)) bySize.set(f.size, []);
  bySize.get(f.size).push(f);
}

const excluded = (p) => p.startsWith('学业工作台/收件箱/')
  || p.startsWith('归档/')
  || p.startsWith('数据收集/平台资源库/')
  || p.startsWith('数据收集/Surfcore/')
  || p.startsWith('数据收集/_工具与中间件/')
  || p.startsWith('数据收集/_qoder_build/')
  || p.includes('/_归档/')
  || p.includes('/_历史归档/');

const rank = (p) => {
  if (p.startsWith('本地工程总集/')) return 0;
  if (p.startsWith('本地AGENTS/工具/course2md/')) return 1;
  if (p.startsWith('数据收集/') && !p.includes('真题Markdown库-2026-12-20')) return 2;
  if (p.startsWith('学业工作台/料/')) return 3;
  if (p.startsWith('本地AGENTS/')) return 4;
  if (p.startsWith('数据收集/')) return 5;
  return 6;
};

const groups = [];
for (const [size, list] of bySize) {
  if (list.length < 2) continue;
  const quickMap = new Map();
  for (const f of list) {
    const q = quickHash(f);
    if (!q) continue;
    if (!quickMap.has(q)) quickMap.set(q, []);
    quickMap.get(q).push(f);
  }
  for (const [, qlist] of quickMap) {
    if (qlist.length < 2) continue;
    const hashMap = new Map();
    for (const f of qlist) {
      let h = '';
      try { h = await fullSha(f.p, f.size); } catch { continue; }
      if (!h) continue;
      if (!hashMap.has(h)) hashMap.set(h, []);
      hashMap.get(h).push(f);
    }
    for (const [, hlist] of hashMap) {
      if (hlist.length < 2) continue;
      const objByRel = new Map(hlist.map((x) => [x.rel, x]));
      const paths = hlist.map((x) => x.rel);
      if (paths.some(excluded)) continue;
      if (paths.every((p) => p.startsWith('本地工程总集/'))) continue;
      const sorted = [...paths].sort((a, b) => rank(a) - rank(b) || a.length - b.length || a.localeCompare(b));
      const canonical = sorted[0];
      const canonObj = objByRel.get(canonical);
      const dests = sorted.slice(1).filter((p) => {
        if (p.startsWith('本地工程总集/')) return false;
        const o = objByRel.get(p);
        return !o || o.dev !== canonObj.dev || o.ino !== canonObj.ino;
      });
      if (!dests.length) continue;
      groups.push({ size, canonical, dests, paths: sorted });
    }
  }
}

const planned = groups.flatMap((g) => g.dests.map((d) => ({ size: g.size, canonical: g.canonical, dest: d })));
const byRoot = {};
for (const item of planned) {
  const top = item.dest.split('/').slice(0, 3).join('/');
  if (!byRoot[top]) byRoot[top] = { actions: 0, bytes: 0 };
  byRoot[top].actions++;
  byRoot[top].bytes += item.size;
}
const totalBytes = planned.reduce((a, x) => a + x.size, 0);

console.log(`扫描 ${files.length} 文件；重复组 ${groups.length}；计划硬链接 ${planned.length} 个，释放 ${round(totalBytes / 1048576, 1)} MB`);
for (const [k, v] of Object.entries(byRoot).sort((a, b) => b[1].bytes - a[1].bytes)) {
  console.log(`  ${round(v.bytes / 1048576, 1)} MB / ${v.actions} 个  ${k}`);
}
console.log('样例（最大 15 组）：');
for (const g of [...groups].sort((a, b) => b.size * b.dests.length - a.size * a.dests.length).slice(0, 15)) {
  console.log(`  ${round(g.size / 1048576, 1)} MB × ${g.dests.length}  dests  ←  ${g.canonical}  |  ${g.dests.slice(0, 2).join(' ; ')}`);
}

if (!APPLY) {
  console.log('预演模式：未改动任何文件；加 --apply 执行。');
  process.exit(0);
}

const actions = [];
for (const item of planned) {
  const canonicalAbs = path.join(ROOT, item.canonical);
  const destAbs = path.join(ROOT, item.dest);
  if (!fs.existsSync(canonicalAbs) || !fs.existsSync(destAbs)) continue;
  const tmp = destAbs + `.hl-tmp-${process.pid}-${actions.length}`;
  try {
    fs.linkSync(canonicalAbs, tmp);
    fs.rmSync(destAbs);
    fs.renameSync(tmp, destAbs);
    const st = fs.statSync(destAbs);
    if (!st || st.size !== item.size) throw new Error('size mismatch after link');
    actions.push({
      ts: new Date().toISOString(),
      action: 'hardlink',
      category: '跨区/目录重复去重（同盘硬链接）',
      path: destAbs,
      files: 1,
      bytes: item.size,
      mb: round(item.size / 1048576, 2),
      reason: `与 ${item.canonical} SHA256 完全一致；保留双路径可访问，释放一份字节`,
      group: item.dest.split('/').slice(0, 4).join('/'),
    });
  } catch (e) {
    try { fs.rmSync(tmp, { force: true }); } catch {}
    console.error(`跳过失败 ${item.dest}: ${e.message}`);
  }
}

if (actions.length) {
  const doc = fs.existsSync(LEDGER) ? readJson(LEDGER) : { summary: {}, actions: [] };
  const all = [...(doc.actions || []), ...actions];
  const byCategory = {};
  for (const a of all) {
    if (!byCategory[a.category]) byCategory[a.category] = { actions: 0, files: 0, bytes: 0 };
    byCategory[a.category].actions++;
    byCategory[a.category].files += Number(a.files) || 0;
    byCategory[a.category].bytes += Number(a.bytes) || 0;
  }
  for (const k of Object.keys(byCategory)) {
    byCategory[k] = { actions: byCategory[k].actions, files: byCategory[k].files, mb: round(byCategory[k].bytes / 1048576, 2) };
  }
  const summary = {
    ...doc.summary,
    generated_at: new Date().toISOString(),
    actions: all.length,
    deleted_files: all.filter((a) => a.action === 'delete').reduce((s, a) => s + Number(a.files || 0), 0),
    deleted_bytes: all.filter((a) => a.action === 'delete').reduce((s, a) => s + Number(a.bytes || 0), 0),
    hardlinked_bytes: all.filter((a) => a.action === 'hardlink').reduce((s, a) => s + Number(a.bytes || 0), 0),
    by_category: byCategory,
  };
  fs.writeFileSync(LEDGER, JSON.stringify({ summary, actions: all }, null, 2), 'utf8');
}
console.log(`已执行硬链接 ${actions.length} 个，释放 ${round(actions.reduce((a, x) => a + x.bytes, 0) / 1048576, 1)} MB；清理记录已更新。`);