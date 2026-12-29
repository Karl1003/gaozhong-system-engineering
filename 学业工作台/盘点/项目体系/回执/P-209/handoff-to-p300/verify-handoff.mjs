import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const manifest = JSON.parse(fs.readFileSync(path.join(here, 'manifest.json'), 'utf8'));
const errors = [];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

if (manifest.modules.length !== 12) errors.push(`modules=${manifest.modules.length} != 12`);
const kinds = { view: 0, feature: 0 };
for (const m of manifest.modules) {
  if (!['view', 'feature'].includes(m.kind)) errors.push(`${m.id}: kind ${m.kind}`);
  else kinds[m.kind]++;
  const src = path.join(root, m.source);
  if (!fs.existsSync(src)) errors.push(`missing source ${m.source}`);
  else {
    if (sha(src) !== m.sha256) errors.push(`sha mismatch ${m.source}`);
    if (fs.statSync(src).size !== m.bytes) errors.push(`bytes mismatch ${m.source}`);
  }
  if (!/^应用\/src\/exam\/exam\.[a-z.]+\.js$/.test(m.target)) errors.push(`bad target ${m.target}`);
  if (m.source !== `盘点/项目体系/回执/P-209/prototype/modules/${m.protoId}.js`) errors.push(`source path convention broken ${m.source}`);
}
if (kinds.view !== 1 || kinds.feature !== 11) errors.push(`kind distribution ${JSON.stringify(kinds)}`);
const st = path.join(root, manifest.style.source);
if (!fs.existsSync(st)) errors.push('missing style source');
else if (sha(st) !== manifest.style.sha256) errors.push('style sha mismatch');
if (manifest.style.target !== '应用/styles/exam.css') errors.push('style target');
if (manifest.expectedAfterMerge.modules !== 68 || manifest.expectedAfterMerge.views !== 21 || manifest.expectedAfterMerge.staticViews !== 15) errors.push('expected counts wrong');

if (errors.length) {
  console.error('FAIL\n' + errors.join('\n'));
  process.exit(1);
}
const existing = manifest.modules.filter(m => m.targetExists).length + (manifest.style.targetExists ? 1 : 0);
console.log(`PASS P-209→P-300 交接清单：modules=12（view 1 / feature 11），style=1；源哈希全匹配；目标已存在=${existing}（0 表示尚未合入应用）`);