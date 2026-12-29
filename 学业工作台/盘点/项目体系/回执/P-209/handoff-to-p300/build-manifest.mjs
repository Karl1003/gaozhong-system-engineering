import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const p209 = path.resolve(here, '..');
const draft = JSON.parse(fs.readFileSync(path.join(p209, 'exam-modules-contract.v2-gate.draft.json'), 'utf8'));
const items = draft.modules || draft.items || [];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const files = items.map((m) => {
  const protoId = m.protoId;
  const srcAbs = path.join(p209, 'prototype', 'modules', `${protoId}.js`);
  if (!fs.existsSync(srcAbs)) throw new Error(`missing prototype module: ${protoId}`);
  return {
    id: m.id,
    protoId,
    kind: m.kind,
    source: path.relative(path.resolve(here, '../../../../..'), srcAbs).replaceAll('\\', '/'),
    target: m.source,
    bytes: fs.statSync(srcAbs).size,
    sha256: sha(srcAbs),
    targetExists: fs.existsSync(path.resolve(here, '../../../../..', m.source)),
  };
});
const styleSrc = path.join(p209, 'prototype', 'styles', 'exam.css');
const style = {
  source: path.relative(path.resolve(here, '../../../../..'), styleSrc).replaceAll('\\', '/'),
  target: '应用/styles/exam.css',
  bytes: fs.statSync(styleSrc).size,
  sha256: sha(styleSrc),
  targetExists: fs.existsSync(path.resolve(here, '../../../../..', '应用/styles/exam.css')),
};
const manifest = {
  schema: 'shouzhong/p209/p300-handoff/v1',
  date: '2026-12-29',
  notes: '只读交接清单；不执行写入。target 为 P-300/主线合入目标路径。',
  modules: files,
  style,
  expectedAfterMerge: { modules: 68, views: 21, staticViews: 15, kinds: { view: 21, feature: 12, frame: 1, zone: 3, subtab: 9, tool: 22 } },
};
fs.writeFileSync(path.join(here, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest: ${files.length} modules + 1 style; targets existing=${files.filter(f => f.targetExists).length + (style.targetExists ? 1 : 0)}`);