import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');

let lock = fs.readFileSync(lockPath, 'utf8');
if (lock.includes('| 已占用（2026-12-27 12:30） | 写入中 |')) {
  lock = lock.replace('| 已占用（2026-12-27 12:30） | 写入中 |', '| 已释放（2026-12-27 12:46） | PASS：manifest 3 包全 PASS（13／8／11 交付件）；EXT-A 示例 PASS、现行 7 错 6 警；EXT-C 小样 22 题／150 分 PASS；I-01 复现；D1—D6 一页已交；未改产品代码、不合入产品 |');
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const consoleLine = '\n\n> 2026-12-27 12:46 A 登记：主线 RC-1 / ML-20261227-32 三包收口落地——三包 manifest 13／8／11 全 PASS；`check-stage-pack-lite.mjs` 示例 PASS＋现行阶段包 7 错 6 警（复现 EXT-A 自报）；EXT-C `validate_catalog.py --batch sample --verify-source` PASS（22 题／150 分）；复现 I-01（16/20 带 4 错仍判「会」）；SX-4-4 38 题全 needs-repair 与考试日 5 文件 14 处属实；记 EXT-C `cloud_requests:1 / cloud_pages:1-8`（未用于小样）边界事件；D1—D6 压成一页；回执 `收件箱/20261227-主线-RC1三包收口/`、证据 `盘点/改革回执/RC1-三包收口/`；ML-20261227-32 已释放；未改产品代码、不合入产品、不打包不部署。待验收线 FL-Q2 复核＋用户终判（D1—D6 一句）；下一步 RC-3 架构 P0 落草。';
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('主线 RC-1 / ML-20261227-32 三包收口落地')) {
  ctl += consoleLine;
  fs.writeFileSync(consolePath, ctl, 'utf8');
}

const ts = '2026-12-27T12:46:00+08:00';
const rows = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts, summary: 'RC-1 三包收口（ML-20261227-32）落地：三包 manifest／文件／JSON 核对 PASS（EXT-A 13／EXT-B 8／EXT-C 11 交付件，EXT-C 全树 39 文件；树摘要 395faa4cc35fd611／72e38ae0302e1449／d4855ea1cf2a0058）；check-stage-pack-lite（示例 PASS 1/0；现行 data/stage-pack.js FAIL 7 errors＋6 warnings 与 EXT-A 自报一致）；EXT-C validate_catalog.py --batch sample --verify-source PASS（items 22／scoreTotal 150／errors []）；node vm 复现 I-01（20 题 16 对 4 错→会）、I-03/I-04（不会）；核 question-map/admission-status（SX-4-4 38 题全 needs-repair；SX active 3／needs-repair 657／quarantined 12；总 815＝3／800／12）；核 2027-01-25 5 文件 14 处；记 EXT-C ocr-work/text-only cloud_requests:1／cloud_pages:1-8（route=cloud、未用于小样）边界事件；D1—D6 压成一页（D1—D6决策一页.md）；未改产品代码、不合入产品' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts, summary: '释放 ML-20261227-32；留痕 收件箱/20261227-主线-RC1三包收口/ 与 盘点/改革回执/RC1-三包收口/；停点=RC-1 已交（待 FL-Q2 复核＋用户终判）；未改产品代码、不合入产品；下一步 RC-3 架构 P0 落草（P0-1 判定补回炉＋词表统一／P0-3 考试日单一源＋退项／P0-2 巩固引擎小包），保持 28 闸门/16 节点构建绿' },
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
for (const r of rows) {
  if (!flow.includes('RC-1 三包收口（ML-20261227-32）落地')) flow += JSON.stringify(r) + '\n';
  else break;
}
fs.writeFileSync(flowPath, flow, 'utf8');
console.log('RELEASED ML-20261227-32');