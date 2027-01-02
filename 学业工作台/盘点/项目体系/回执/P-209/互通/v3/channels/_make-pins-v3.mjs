import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../../../../../../..');
const V3 = '学业工作台/盘点/项目体系/回执/P-209/互通/v3/';
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const abs = (rel) => path.join(ROOT, ...rel.split('/'));

const fixed = [
  '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/数据互通索引.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v1/data/学习吸收层.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/互通扩展索引-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/考法接口桥-v2.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v2/data/接口契约-v2.json',
  '学业工作台/content/learning/types.json',
  '学业工作台/content/learning/question-map.json',
  '学业工作台/盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json',
  '学业工作台/盘点/项目体系/回执/P-205/给-合并版-links.json',
  '学业工作台/盘点/项目体系/回执/P-208/stage-pack.schema.v0.1.json',
  '学业工作台/盘点/项目体系/回执/P-208/stage-pack.example.v0.1.json',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/channels/_通道输出规范-v3.md',
  '学业工作台/盘点/项目体系/回执/P-209/互通/v3/口径-互通扩展-v3.md'
];
const cardsDir = abs('学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards');
const cardsPrefix = '学业工作台/盘点/项目体系/回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards/';
for (const f of fs.readdirSync(cardsDir).filter((x) => x.endsWith('-学习节运行卡.md')).sort()) fixed.push(cardsPrefix + f);

const all = new Set(fixed);
for (const id of ['p205-deeplink', 'p208-stage', 'p210-six-subject', 'p300-tools-labs']) {
  const ch = JSON.parse(fs.readFileSync(path.join(abs(V3 + 'channels/' + id), 'channel.json'), 'utf8'));
  for (const s of (ch.sources || [])) all.add(String(s.path).replace(/\\/g, '/'));
}

const files = [];
for (const p of [...all].sort()) {
  const buf = fs.readFileSync(abs(p));
  files.push({ path: p, bytes: buf.length, sha256: sha256(buf) });
}
const out = {
  schema: 'p209/interop-v3/baseline-pins',
  packageId: 'p209-interop-v3',
  at: '2027-01-02T17:58:00+08:00',
  note: 'v3 基线 pins：v3 build 输入 + 4 通道 sources 并集（去重后逐文件现场 bytes+sha256）。verify 每次重算；任一漂移 FAIL。',
  count: files.length,
  files
};
fs.writeFileSync(path.join(abs(V3 + 'channels'), '_基线-pins-v3.json'), JSON.stringify(out, null, 2) + '\n');
console.log('pins written', files.length);
