import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = 'E:/高中系统工程';
const APP = REPO + '/学业工作台/应用';
const SRC = 'D:/Temp/r35/clean/blobs';
const STAGED = 'D:/Temp/r35/staged';
const git = (args, opts = {}) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1e8, ...opts });

function walk(dir, base = dir) {
  const out = [];
  for (const f of fs.readdirSync(dir)) {
    const fp = path.join(dir, f);
    if (fs.statSync(fp).isDirectory()) out.push(...walk(fp, base));
    else out.push(path.relative(base, fp).replace(/\\/g, '/'));
  }
  return out;
}
const rels = walk(SRC).sort();
if (rels.length !== 16) throw new Error('expected 16 clean files, got ' + rels.length);
const manifest = [];
for (const rel of rels) {
  const fp = path.join(SRC, rel);
  const content = fs.readFileSync(fp, 'utf8');
  if (content.includes('\r')) throw new Error('CR found: ' + rel);
  const hash = git('hash-object -w --path=' + JSON.stringify(rel) + ' ' + JSON.stringify(fp)).trim();
  manifest.push({ rel, hash, lines: content.split('\n').length - 1 });
}
fs.writeFileSync(path.join(HERE, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2));
const blobDir = path.join(HERE, 'clean-blobs');
fs.rmSync(blobDir, { recursive: true, force: true });
for (const rel of rels) {
  const dst = path.join(blobDir, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(path.join(SRC, rel), dst);
}
console.log('manifest', manifest.length, 'files');
console.log(manifest.map((m) => m.rel.split('/').pop() + ' ' + m.lines).join(' | '));

const IDX = 'D:/Temp/r35/tmp-index';
fs.rmSync(IDX, { force: true });
const env = { ...process.env, GIT_INDEX_FILE: IDX };
const g2 = (args) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', env, maxBuffer: 1e8 });
g2('read-tree HEAD');
for (const m of manifest) g2('update-index --add --cacheinfo 100644,' + m.hash + ',' + m.rel);
fs.rmSync(STAGED, { recursive: true, force: true });
fs.mkdirSync(STAGED, { recursive: true });
g2('checkout-index -a --prefix=' + STAGED + '/');
for (const f of fs.readdirSync(APP + '/scripts')) {
  if (/^check-.*\.cjs$/.test(f)) fs.copyFileSync(APP + '/scripts/' + f, STAGED + '/学业工作台/应用/scripts/' + f);
}
fs.rmSync(IDX, { force: true });
console.log('staged ready at ' + STAGED);
