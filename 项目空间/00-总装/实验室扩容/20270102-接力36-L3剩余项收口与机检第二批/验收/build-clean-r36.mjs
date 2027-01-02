import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = 'E:/高中系统工程';
const APP = REPO + '/学业工作台/应用';
const STAGED = 'D:/Temp/r36/staged';
const CLEAN_MODEL_KIT = path.join(HERE, 'clean-blobs', 'model-kit.js');
const git = (args, opts = {}) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1e8, ...opts });
const rels = [
  '学业工作台/应用/zones/lab/model-kit.js',
  '学业工作台/应用/zones/lab/model-kit-lattice-overlay.js',
  '学业工作台/应用/zones/lab/model-reaction.js',
  '学业工作台/应用/zones/lab/模型演示.html',
  '学业工作台/应用/zones/lab/化学演示.html',
  '学业工作台/应用/zones/lab/lab-shell.css',
  '学业工作台/应用/scripts/check-lab-contract.mjs',
  '学业工作台/应用/scripts/check-lab-data-bridge.cjs',
  '学业工作台/应用/scripts/check-lab-a11y.cjs'
];
const manifest = [];
for (const rel of rels) {
  const src = rel.endsWith('model-kit.js') ? CLEAN_MODEL_KIT : path.join(REPO, rel);
  const content = fs.readFileSync(src, 'utf8').replace(/\r\n/g, '\n');
  const tmp = path.join('D:/Temp/r36', 'blob-' + path.basename(rel));
  fs.writeFileSync(tmp, content, 'utf8');
  const hash = git('hash-object -w --path=' + JSON.stringify(rel) + ' ' + JSON.stringify(tmp)).trim();
  manifest.push({ rel, hash, lines: content.split('\n').length - 1 });
  fs.rmSync(tmp, { force: true });
}
fs.writeFileSync(path.join(HERE, 'clean-blobs-manifest.json'), JSON.stringify(manifest, null, 2));
const IDX = 'D:/Temp/r36/tmp-index';
fs.rmSync(IDX, { force: true });
const env = { ...process.env, GIT_INDEX_FILE: IDX };
const g2 = (args) => execSync('git ' + args, { cwd: REPO, encoding: 'utf8', env, maxBuffer: 1e8 });
g2('read-tree HEAD');
for (const m of manifest) g2('update-index --add --cacheinfo 100644,' + m.hash + ',' + m.rel);
fs.rmSync(STAGED, { recursive: true, force: true });
fs.mkdirSync(STAGED, { recursive: true });
g2('checkout-index -a --prefix=' + STAGED + '/');
fs.rmSync(IDX, { force: true });
console.log(JSON.stringify(manifest, null, 2));
console.log('staged ready at ' + STAGED);
