import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const pkgRel = '学业工作台/收件箱/20261227-主线-RC1三包收口';
const evRel = '学业工作台/盘点/改革回执/RC1-三包收口';
const docRels = [
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '本地AGENTS/工作总线/锁表.md',
  '本地AGENTS/工作总线/总控台.md',
  '本地AGENTS/工作总线/流水.jsonl',
];
function walk(dir, rel, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel + '/' + e.name;
    if (e.isDirectory()) walk(path.join(dir, e.name), r, out);
    else out.push(r);
  }
}
const all = [];
walk(path.join(root, pkgRel), pkgRel, all);
walk(path.join(root, evRel), evRel, all);
for (const r of docRels) all.push(r);
const files = all.filter((r) => !r.endsWith('/manifest.json')).sort().map((r) => {
  const b = fs.readFileSync(path.join(root, r));
  return { path: r, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
});
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-RC1三包收口',
  title: 'RC-1 三包收口（EXT-A／B／C 机检＋D1—D6 一页）',
  target: 'doc',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-32'],
  task: 'RC-1',
  summary: '三包收口（主线机检）：EXT-A／B／C manifest 与实际文件一致（13／8／11 交付件，JSON 全合法）；check-stage-pack-lite 示例 PASS、现行 data/stage-pack.js FAIL 7 errors＋6 warnings（与 EXT-A 自报一致）；EXT-C validate_catalog.py --batch sample --verify-source PASS（22 题／150 分）；复现 I-01（20 题 16 对 4 错仍判会）、I-03／I-04；SX-4-4 38 题全 needs-repair、考试日 5 文件 14 处属实；EXT-C 一次云端 OCR（cloud_requests:1／cloud_pages:1-8，未用于小样）边界事件已记；D1—D6 压成一页；未改产品代码、不合入产品、不打包不部署。',
  files,
};
fs.writeFileSync(path.join(root, pkgRel, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);