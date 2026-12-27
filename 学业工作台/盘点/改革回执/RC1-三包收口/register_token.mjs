import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T12:30:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const lockRow = '| ML-20261227-32 | 主线 RC-1 三包收口（EXT-A／B／C 机检＋D1—D6 一页＋留痕）：核三包 manifest 与实际文件一致（13／8／11 交付件；EXT-C 全树 39 文件）与 JSON 合法；跑 check-stage-pack-lite（示例 PASS；现行阶段包 FAIL 7 错 6 警，与 EXT-A 自报一致）、EXT-C validate_catalog.py --batch sample --verify-source（PASS 22 题／150 分）；复核 EXT-A 反例 I-01（16/20 带 4 错仍判「会」）与 EXT-B 口径（SX-4-4 38 题全 needs-repair、SX active 仅 3）；核 EXT-C `cloud_requests:1 / cloud_pages:1-8` 回执边界（本机代理 qianfanproxy、未用于小样，标边界风险）；写 D1—D6 一页决策表；只写收件箱与盘点留痕，不改产品代码，不合入产品 | `学业工作台/盘点/改革回执/RC1-三包收口/`、`学业工作台/收件箱/20261227-主线-RC1三包收口/`、`学业工作台/盘点/改革接力台/状态-主线.md`、`本地AGENTS/现在.md`、`学业工作台/盘点/四线任务分配体系-20261227.md`、总控台/锁表/流水 | 已占用（2026-12-27 12:30） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 12:30 A 登记：主线 RC-1 / ML-20261227-32 三包收口（核 EXT-A/B/C manifest、边界与证据，跑候选机检，写 D1—D6 一页决策表与回执；只写收件箱与盘点留痕，不改产品代码）；写入中，完成后回报。';
const flowRow = {
  event: 'mainline-write-token', by: '主线(A 总控与施工)', ts,
  summary: '登记写令牌 ML-20261227-32 → RC-1 三包收口：核 EXT-A/B/C manifest/边界/证据、跑 check-stage-pack-lite 与 EXT-C validate_catalog --verify-source、复核 I-01 与 SX-4-4 口径、核 cloud_requests:1 回执边界、写 D1—D6 一页决策表与回执；只写收件箱与盘点留痕，不改产品代码'
};
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-32')) { if (!lock.endsWith('\n')) lock += '\n'; lock += lockRow + '\n'; fs.writeFileSync(lockPath, lock, 'utf8'); }
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('RC-1 / ML-20261227-32')) { ctl += consoleLine; fs.writeFileSync(consolePath, ctl, 'utf8'); }
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-32')) { flow += JSON.stringify(flowRow) + '\n'; fs.writeFileSync(flowPath, flow, 'utf8'); }
console.log('TOKEN_REGISTERED ML-20261227-32 RC-1');