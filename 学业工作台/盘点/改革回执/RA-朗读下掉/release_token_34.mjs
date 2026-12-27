import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');

let lock = fs.readFileSync(lockPath, 'utf8');
if (lock.includes('| 已占用（2026-12-27 12:56） | 写入中 |')) {
  lock = lock.replace('| 已占用（2026-12-27 12:56） | 写入中 |', '| 已释放（2026-12-27 13:50） | PASS：check-all 28 项 FAIL 0、build-all 16 节点 344 产物幂等 PASS（SHA256=94e749439394）、check-learning 59/0、check-policy FAIL 0（B 版 740 题中 555 挂接 A 版节）、validate-content errors 0、check-sound PASS 0（朗读已下掉 0 条、LICENSE 51）、Electron 探针 7/7 PASS、合宪自检 PASS；回执 收件箱/20261227-主线-第三轮收口/；BA-1 证据不足未合并；RC-5 前置不齐不出包 |');
  fs.writeFileSync(lockPath, lock, 'utf8');
}

const consoleLine = '\n\n> 2026-12-27 13:50 A 登记：主线第三轮收口 / ML-20261227-34——① RC-1 收口（commit c94641a9）；② B 版口径改造（commit 21ca94ed 已推送：B 版题融题库、挂人教A版节、参与练习与过关判定；A 版定教材目录/学校教学范围；B 版题标来源与原始定位；curriculum-policy／check-policy／validate-content／extract-quiz／题库 manifest＋文档；check-policy PASS 740 中 555 挂接 A 版节，validate-content errors 0）；③ 朗读 42/42 条无公开使用许可 → 按用户口径下调整条朗读链路（删 42 mp3、LICENSE 93→51、templates 42 audio、store.js 引擎 714 行、subject 朗读按钮/播放器/设置、actions 5 分支、settings 朗读组、desktop msedge-tts/desktop:tts；check-sound 改硬断言朗读 0 条）；④ BA-1 独立复核：00–03＋候选/补丁/测试在，缺 04–07＋manifest、weeks 仅占位；候选 18/18 PASS、现行产品 6/12（12 项缺陷复现属实）→ 证据不足未合并；RC-5 前置：①三包验收（第22批复验 EXT-C 先修属实建议放行收口）／⑤闸门构建绿／⑥朗读已下掉 齐，②BA-1 未合并／③SX-4-4 active 0（H1 候选 29 道待主线合入）／④确认五步无证据 不齐 → 不出包、不覆盖安装、未跑 build-desktop、未动 D:\\Apps\\守中致通 与 D:\\Data\\ShouzhongZhitong；验证 check-all 28/0、build-all 16 节点 344 产物幂等 PASS 94e749439394、check-learning 59/0、Electron 7/7、合宪自检 PASS；回执 `收件箱/20261227-主线-第三轮收口/`、证据 `盘点/改革回执/RA-朗读下掉/` 与 `盘点/改革回执/BA1-复核/`；ML-20261227-34 已释放。下一步：BA-1 补件合并 → H1 候选合入置 active → 确认五步 → RC-5 前置齐再出包。';
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('主线第三轮收口 / ML-20261227-34')) {
  ctl += consoleLine;
  fs.writeFileSync(consolePath, ctl, 'utf8');
}

const ts = '2026-12-27T13:50:00+08:00';
const rows = [
  { event: 'mainline-fix-landed', by: '主线(A 总控与施工)', ts, summary: '主线第三轮收口（ML-20261227-34）：RC-1 收口（commit c94641a9）＋B 版口径改造（commit 21ca94ed 已推送，B 版题融题库、挂人教A版节、参与练习与过关判定，A 版定教材目录/教学范围，B 版题标来源与原始定位；check-policy FAIL 0 740 题中 555 挂接 A 版节，validate-content errors 0）＋朗读 42/42 条公开授权拿不到按用户口径下调整条链路（删 42 mp3、LICENSE 93→51、store.js 871→157、templates 0 audio、subject/actions/settings/desktop 去朗读与 msedge-tts、check-sound 硬断言朗读 0）＋BA-1 独立复核（00–03 在，缺 04–07＋manifest、weeks 占位；候选 18/18 PASS、产品 6/12 复现 12 缺陷 → 证据不足未合并）＋RC-5 前置复查（①⑤⑥ 齐，②③④ 不齐 → 不出包不覆盖安装不碰 D 盘）；验证 check-all 28/0、build-all 16 节点 344 产物幂等 PASS 94e749439394、check-learning 59/0、Electron 7/7、合宪自检 PASS' },
  { event: 'mainline-write-token-release', by: '主线(A 总控与施工)', ts, summary: '释放 ML-20261227-34；留痕 收件箱/20261227-主线-第三轮收口/、盘点/改革回执/RA-朗读下掉/、盘点/改革回执/BA1-复核/；停点=第三轮四项按序完成（朗读授权未过已下掉；BA-1 证据不足未合并；RC-5 前置不齐不出包）；下一步：BA-1 补件合并 → H1 候选 29 道合入置 active → 确认五步 → 前置齐再出稳定覆盖版' },
];
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('主线第三轮收口（ML-20261227-34）')) {
  for (const r of rows) flow += JSON.stringify(r) + '\n';
  fs.writeFileSync(flowPath, flow, 'utf8');
}
console.log('RELEASED ML-20261227-34');