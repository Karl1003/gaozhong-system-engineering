import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root = 'E:/高中系统工程';
const pkgRel = '学业工作台/收件箱/20261227-主线-RC1收口';
const evRel = '学业工作台/盘点/改革回执/RC1-收口';
const codeRels = [
  '学业工作台/应用/src/content-factory.js',
  '学业工作台/应用/scripts/check-content-factory.mjs',
  '学业工作台/应用/index.html',
  '学业工作台/收件箱/20261227-主线-RC1三包收口/D1-D6决策一页.md',
  '学业工作台/收件箱/20261227-百度搭子-本体内容与数据/04-Flash批量交接包.md',
  '学业工作台/收件箱/20261227-百度搭子-本体内容与数据/ocr-work/text-only/只留证不引用.md',
  '学业工作台/收件箱/20261226-LAB-三维模型/manifest.json',
  '学业工作台/收件箱/20261227-专项线-FL-S1试卷编目/manifest.json',
  '学业工作台/收件箱/20261227-百度搭子-学习回路与作战台/manifest.json',
  '学业工作台/收件箱/20261227-百度搭子-本体内容与数据/manifest.json',
  '学业工作台/收件箱/20261227-百度搭子-架构地基包/manifest.json',
  '学业工作台/盘点/收件箱状态.json',
];
const docRels = [
  '学业工作台/盘点/改革接力台/状态-主线.md',
  '本地AGENTS/现在.md',
  '学业工作台/盘点/四线任务分配体系-20261227.md',
  '学业工作台/盘点/改革执行台账-20261224.md',
  '学业工作台/更新日志.md',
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
const all = [...codeRels];
walk(path.join(root, pkgRel), pkgRel, all);
walk(path.join(root, evRel), evRel, all);
for (const r of docRels) all.push(r);
const files = all.filter((r) => !r.endsWith('/manifest.json')).sort().map((r) => {
  const b = fs.readFileSync(path.join(root, r));
  return { path: r, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') };
});
const manifest = {
  schema: 'inbox-manifest/v1',
  package: '20261227-主线-RC1收口',
  title: 'RC-1 收口（FL-Q2 结论执行：打回先修、放行合并、D1—D6 默认生效、manifest 归一）',
  target: 'app',
  status: '待验收',
  date: '2026-12-27',
  manifest_updated: '2026-12-27',
  tokens: ['ML-20261227-34'],
  task: 'RC-1-收口',
  summary: '按验收线 FL-Q2 第 21 批结论收口：EXT-A／EXT-B 放行合并（P0 建议已落 RC-3）；EXT-C 打回项先修三项（ocr-work/text-only 只留证不引用；04-Flash批量交接包补 §9 硬断言默认仅本机严禁 cloud；FL-S1 批量 cloud 扫描 0 命中）；D1—D6 按默认生效（D3 落 content-factory quarantined→drafted 限真实来源，check-content-factory 36/0）；5 个收件箱 manifest 归一 → inbox-check PASS FAIL 0。RC-5 前置不齐，暂不出包。',
  files,
};
fs.writeFileSync(path.join(root, pkgRel, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log('manifest written files=' + files.length);