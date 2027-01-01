import fs from 'node:fs';
import path from 'node:path';
import {
  V1, V2, V3, V4, GENERATED_AT, PACKAGE_ID, LOCK_FROZEN, LOCK_UPSTREAM,
  abs, sha256, norm, lockOf
} from '../lib/interop-v4.mjs';

// 基线 pins（双锁）：v1/v2/v3 数据 + v4 规范 md 归 frozen（逐字节严锁）；
// 通道 sources 并集 + 草案 target 文件归 upstream（其他项目活文件：只锁存在，漂移记 verify-report.upstreamDrift）。
const fixed = [
  V1 + 'data/数据互通索引.json',
  V1 + 'data/学习吸收层.json',
  V2 + 'data/互通扩展索引-v2.json',
  V2 + 'data/回炉接口桥-v2.json',
  V2 + 'data/证据接口桥-v2.json',
  V2 + 'data/考法接口桥-v2.json',
  V2 + 'data/接口契约-v2.json',
  V2 + 'data/提案-其他项目-v2.json',
  V3 + 'data/互通扩展索引-v3.json',
  V3 + 'data/深链接口桥-v3.json',
  V3 + 'data/阶段包接口桥-v3.json',
  V3 + 'data/六科运行桥-v3.json',
  V3 + 'data/工具实验桥-v3.json',
  V3 + 'data/接口契约-v3.json',
  V3 + 'data/提案-其他项目-v3.json',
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
  for (const s of (ch.sources || [])) all.add(norm(s.path));
}
const draftsDir = abs(V4 + 'drafts');
for (const d of fs.readdirSync(draftsDir, { withFileTypes: true })) {
  if (!d.isDirectory()) continue;
  const dj = path.join(draftsDir, d.name, 'draft.json');
  if (!fs.existsSync(dj)) continue;
  const dr = JSON.parse(fs.readFileSync(dj, 'utf8'));
  for (const f of ((dr.target && dr.target.files) || [])) {
    const p = norm(String(f)).split('#')[0];
    if (fs.existsSync(abs(p))) all.add(p);
  }
}

const files = [];
for (const p of [...all].sort()) {
  const buf = fs.readFileSync(abs(p));
  files.push({ path: p, bytes: buf.length, sha256: sha256(buf), lock: lockOf(p) });
}
const frozen = files.filter((f) => f.lock === LOCK_FROZEN).length;
const upstream = files.length - frozen;
const out = {
  schema: 'p209/interop-v4/baseline-pins',
  packageId: PACKAGE_ID,
  at: GENERATED_AT,
  note: 'v4.1 基线双锁 pins：frozen=P-209 互通自有层（v1/v2/v3 数据 + v4 规范 md，逐字节 SHA-256 严锁，失配 FAIL）；upstream=其他项目活文件（通道 sources 并集 + 草案 target 文件，只锁存在，漂移记 verify-report.upstreamDrift，不计 FAIL）。通道 channel.json 本身由 verify 1.2/1.11 与 build 3.3 另锁。',
  count: files.length,
  summary: { frozen, upstream },
  files
};
fs.writeFileSync(path.join(abs(V4 + 'channels'), '_基线-pins-v4.json'), JSON.stringify(out, null, 2) + '\n');
console.log('pins written count=' + files.length + ' frozen=' + frozen + ' upstream=' + upstream);
