import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = 'E:/高中系统工程';
const STAGED = 'D:/Temp/r37/staged';
const git = (args, opts = {}) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1e8, ...opts });
const manifest = JSON.parse(fs.readFileSync(path.join(HERE, 'clean-blobs-manifest.json'), 'utf8'));
const blobs = [];
for (const m of manifest) {
  const src = m.blob === 'worktree' ? path.join(REPO, m.rel) : path.join(HERE, m.blob);
  const content = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');
  const tmp = path.join('D:/Temp/r37', 'blob-' + path.basename(m.rel));
  fs.writeFileSync(tmp, content, 'utf8');
  const hash = git('hash-object -w --path=' + JSON.stringify(m.rel) + ' ' + JSON.stringify(tmp)).trim();
  blobs.push({ rel: m.rel, hash, lines: content.split('\n').length });
  fs.rmSync(tmp, { force: true });
}
fs.writeFileSync(path.join(HERE, 'clean-blobs-hashes.json'), JSON.stringify(blobs, null, 2) + '\n');
const IDX = 'D:/Temp/r37/tmp-index';
fs.rmSync(IDX, { force: true });
fs.rmSync(STAGED, { recursive: true, force: true });
fs.mkdirSync(STAGED, { recursive: true });
const env = { ...process.env, GIT_INDEX_FILE: IDX };
const g2 = (args) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', env, maxBuffer: 1e8 });
g2('read-tree HEAD');
for (const b of blobs) g2('update-index --add --cacheinfo 100644,' + b.hash + ',' + b.rel);
g2('checkout-index -a --prefix=' + STAGED + '/');
fs.rmSync(IDX, { force: true });
console.log(JSON.stringify(blobs, null, 2));
console.log('staged ready at ' + STAGED);
