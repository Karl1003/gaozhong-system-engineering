// P-209 第六棒 · 守卫基线 v4 升级：记录 v3 之后 content 正式落盘与并行线漂移，重置当前快照
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROTO = path.resolve(HERE, '..');
const WB = path.resolve(HERE, '../../../../../..');
const J = (...p) => path.join(...p);

function snapshotRoot(absRoot) {
  const st = fs.statSync(absRoot);
  const files = [];
  if (st.isFile()) files.push('');
  else (function walk(p) {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const fp = path.join(p, e.name);
      if (e.isFile()) files.push(path.relative(absRoot, fp).replace(/\\/g, '/'));
      else if (e.isDirectory()) walk(fp);
    }
  })(absRoot);
  files.sort();
  const perFile = {};
  for (const f of files) {
    const b = fs.readFileSync(f ? path.join(absRoot, f) : absRoot);
    perFile[f || '.'] = crypto.createHash('sha1').update(b).digest('hex').slice(0, 16);
  }
  return { files: files.length, perFile };
}
function diff(now, base) {
  return {
    added: Object.keys(now).filter((k) => !(k in base)),
    removed: Object.keys(base).filter((k) => !(k in now)),
    changed: Object.keys(base).filter((k) => k in now && now[k] !== base[k])
  };
}

const old = JSON.parse(fs.readFileSync(J(PROTO, 'guard-baseline.json'), 'utf8'));
if (old.schema === 'p209-guard-baseline/v4') {
  console.log('already v4, skip');
  process.exit(0);
}
const roots = ['应用', 'content', '法', '盘点/项目体系/项目总表.json'];
const newRoots = {};
const drift = {};
for (const r of roots) {
  newRoots[r] = snapshotRoot(J(WB, r));
  const d = diff(newRoots[r].perFile, old.roots[r].perFile);
  drift[r] = { added: d.added.length, removed: d.removed.length, changed: d.changed.length, sampleAdded: d.added.slice(0, 8), sampleChanged: d.changed.slice(0, 8), sampleRemoved: d.removed.slice(0, 8) };
}
fs.copyFileSync(J(PROTO, 'guard-baseline.json'), J(PROTO, 'guard-baseline.v3.json'));
const v4 = {
  schema: 'p209-guard-baseline/v4',
  takenAt: new Date().toISOString(),
  note: 'v4 建于 P-209 第六棒：v3 之后 content/knowledge/exam-structured（P-206 正式首棒 825 条，9 文件）已在主线正式落盘，应用层与桌面构建有并行窗口推进；旧守卫仍按 v3 快照比对因而误报 2 项。v4 保留 v3 快照（guard-baseline.v3.json），把自 v4 时点起 应用/ content/ 法/ 项目总表.json 逐文件 sha1 作为新只读红线；任何并行窗口此后再改，守卫会如实报出，不视为 P-209 本棒写入。',
  superseded: {
    v0: old.superseded.v0,
    v2: old.superseded.v2,
    v3: { schema: old.schema, takenAt: old.takenAt, note: old.note || 'v3 快照（guard-baseline.v3.json）', driftSinceV3: drift }
  },
  roots: newRoots,
  p209Existing: old.p209Existing
};
fs.writeFileSync(J(PROTO, 'guard-baseline.json'), JSON.stringify(v4, null, 2) + '\n', 'utf8');
console.log('v4 written', JSON.stringify(drift));