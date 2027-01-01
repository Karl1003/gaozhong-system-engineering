import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../../../..');
const V4 = '学业工作台/盘点/项目体系/回执/P-209/互通/v4/';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const abs = (rel) => path.join(ROOT, ...rel.split('/'));

const fixed = [
  '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/回炉接口桥-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/证据接口桥-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/接口契约-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/提案-其他项目-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/互通扩展索引-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/深链接口桥-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/阶段包接口桥-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/六科运行桥-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/工具实验桥-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/接口契约-v3.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/data/提案-其他项目-v3.json',
  V4 + '口径-互通扩展-v4.md',
  V4 + 'channels/_通道输出规范-v4.md',
  V4 + 'drafts/_采用草案规范-v4.md'
];

const all = new Set(fixed);
const channelsDir = abs(V4 + 'channels');
for (const d of fs.readdirSync(channelsDir, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const cj = path.join(channelsDir, d.name, 'channel.json');
  if (!fs.existsSync(cj)) continue;
  all.add(V4 + 'channels/' + d.name + '/channel.json');
  const ch = JSON.parse(fs.readFileSync(cj, 'utf8'));
  for (const s of (ch.sources || [])) all.add(String(s.path).replace(/\\/g, '/'));
}
const draftsDir = abs(V4 + 'drafts');
for (const d of fs.readdirSync(draftsDir, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const dj = path.join(draftsDir, d.name, 'draft.json');
  if (!fs.existsSync(dj)) continue;
  const dr = JSON.parse(fs.readFileSync(dj, 'utf8'));
  for (const f of ((dr.target && dr.target.files) || [])) {
    const p = String(f).replace(/\\/g, '/').split('#')[0];
    if (fs.existsSync(abs(p))) all.add(p);
  }
}

const files = [];
for (const p of [...all].sort()) {
  const buf = fs.readFileSync(abs(p));
  files.push({ path: p, bytes: buf.length, sha256: sha256(buf) });
}
const out = {
  schema: 'p209/interop-v4/baseline-pins',
  packageId: 'p209-interop-v4',
  at: '2027-01-01T11:00:00+08:00',
  note: 'v4 基线 pins：v1/v2/v3 数据 + v4 规范 md + 通道 sources 并集 + 草案 target 文件（去重后逐文件现场 bytes+sha256）。verify 每次重算；任一漂移 FAIL。',
  count: files.length,
  files
};
fs.writeFileSync(path.join(abs(V4 + 'channels'), '_基线-pins-v4.json'), JSON.stringify(out, null, 2) + '\n');
console.log('pins written', files.length);
