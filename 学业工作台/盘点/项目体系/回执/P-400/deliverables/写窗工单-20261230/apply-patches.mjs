// 候选补丁套用器（apply-patches.mjs）——只用于临时副本（镜像）实跑；拒绝写入真实 应用/ 与 content/。
// 用法：node apply-patches.mjs <镜像根目录> Q0b Q0 Q1 ...   （按给定顺序套用工单里的候选补丁）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here;
while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root);
const mirror = path.resolve(process.argv[2] || '');
const APPNAME = fs.existsSync(path.join(mirror, '应用')) ? '应用' : 'app';
if (!mirror || mirror === path.join(root, '学业工作台') || !(fs.existsSync(path.join(mirror, 'app')) || fs.existsSync(path.join(mirror, '应用')))) {
  console.error(JSON.stringify({ ok: false, why: '镜像根目录必须是含 app/ 的临时目录（如 scratch/p57），拒绝写真实目录' }));
  process.exit(1);
}
const wo = JSON.parse(fs.readFileSync(path.join(here, 'work-order-20261230.json'), 'utf8'));
const patchOf = {};
for (const it of wo.items) if (it.patchRef) patchOf[it.source] = it.patchRef;
for (const d of ['batch1', 'batch2', 'batch3', 'batch4', 'batch5', 'batch6', 'batch7', 'batch8']) for (const f of fs.readdirSync(path.join(here, d)).filter((x) => x.startsWith('candidate-patch'))) {
  const p = JSON.parse(fs.readFileSync(path.join(here, d, f), 'utf8'));
  if (!patchOf[p.id]) patchOf[p.id] = path.relative(root, path.join(here, d, f)).split(path.sep).join('/');
}
const mapPath = (rel) => {
  if (rel.startsWith('学业工作台/应用/')) return path.join(mirror, APPNAME, rel.slice('学业工作台/应用/'.length));
  if (rel.startsWith('学业工作台/content/')) return path.join(mirror, 'content', rel.slice('学业工作台/content/'.length));
  return path.join(mirror, rel.replace(/^学业工作台\//, ''));
};
const applyText = (text, t) => t.op === 'replace' ? text.replace(t.anchor, t.replace) : (t.op === 'insert-after' || t.op === 'insert-after-schema') ? text.replace(t.anchor, t.anchor + t.insert) : t.op === 'insert-before' ? text.replace(t.anchor, t.insert + t.anchor) : text + t.append;
const log = [];
for (const id of process.argv.slice(3)) {
  const ref = patchOf[id];
  if (!ref) { log.push({ id, ok: false, why: '工单里没有该补丁' }); continue; }
  const p = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  let n = 0;
  for (const t of p.targets || []) {
    if (t.op === 'copy' || t.op === 'create') {
      const from = path.join(root, String(t.from).split('#')[0]);
      let data = fs.readFileSync(from, 'utf8');
      const frag = String(t.from).split('#')[1];
      if (frag) data = JSON.stringify(JSON.parse(data)[frag], null, 2) + '\n';
      const dest = t.to || t.file;
      fs.mkdirSync(path.dirname(mapPath(dest)), { recursive: true });
      fs.writeFileSync(mapPath(dest), data);
      n += 1;
      continue;
    }
    const f = mapPath(t.file);
    const text = fs.readFileSync(f, 'utf8');
    if (t.op === 'append-css' || t.op === 'append') { fs.writeFileSync(f, text + t.append); n += 1; continue; }
    const hits = text.split(t.anchor).length - 1;
    if (hits !== 1) { log.push({ id, target: t.id, ok: false, hits }); continue; }
    fs.writeFileSync(f, applyText(text, t));
    n += 1;
  }
  for (const c of p.copy || []) {
    fs.mkdirSync(path.dirname(mapPath(c.to)), { recursive: true });
    fs.copyFileSync(path.join(root, String(c.from).split('#')[0]), mapPath(c.to));
    n += 1;
  }
  log.push({ id, ok: true, applied: n });
}
console.log(JSON.stringify({ ok: log.every((l) => l.ok), mirror, log }));
process.exit(log.every((l) => l.ok) ? 0 : 1);
