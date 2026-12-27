import fs from 'node:fs';
import path from 'node:path';

const root = 'E:/高中系统工程';
const ts = '2026-12-27T12:56:00+08:00';
const lockPath = path.join(root, '本地AGENTS/工作总线/锁表.md');
const consolePath = path.join(root, '本地AGENTS/工作总线/总控台.md');
const flowPath = path.join(root, '本地AGENTS/工作总线/流水.jsonl');
const lockRow = '| ML-20261227-34 | 主线第三轮：RC-1 收口（FL-Q2 结论执行：EXT-A/B 放行、EXT-C 打回项先修＝text-only 只留证不引用＋04-Flash 交接包补硬断言＋FL-S1 cloud 扫描 0 命中；D1—D6 按默认执行＝D3 content-factory quarantined→drafted 限真实来源＋check 36/0；5 个收件箱 manifest 归一使 inbox-check FAIL 0）＋B 版口径改造（curriculum-policy／validate-content／check-policy／校准文档：B 版题入题库、挂 A 版节、参与练习与过关判定，须标来源与原始定位；A 版目录与教学范围为准）＋朗读全量化样板（盘点朗读引擎/音频/授权，统一正文→音频或本机兜底→播放控件，至少新文章一篇；通过后写 Flash 批量交接包；授权拿不到则下掉朗读功能、去登高特例） | `学业工作台/应用`、`学业工作台/content`、`学业工作台/收件箱/20261227-主线-RC1收口/`、`学业工作台/盘点/改革回执/RC1-收口/`、状态-主线.md／现在.md／四线任务分配体系／总控台／锁表／流水／执行台账 | 已占用（2026-12-27 12:56） | 写入中 |';
const consoleLine = '\n\n> 2026-12-27 12:56 A 登记：主线第三轮 / ML-20261227-34——RC-1 收口（FL-Q2 放行项合并、EXT-C 打回项先修、D1—D6 按默认、manifest 归一）＋B 版口径改造＋朗读全量化样板；写入中，完成后回报。';
const flowRow = {
  event: 'mainline-write-token', by: '主线(A 总控与施工)', ts,
  summary: '登记写令牌 ML-20261227-34 → 主线第三轮：RC-1 收口＋B 版口径改造（policy/validate-content/check-policy/docs）＋朗读全量化样板（盘点/授权核查/样板/Flash 交接包）'
};
let lock = fs.readFileSync(lockPath, 'utf8');
if (!lock.includes('ML-20261227-34')) { if (!lock.endsWith('\n')) lock += '\n'; lock += lockRow + '\n'; fs.writeFileSync(lockPath, lock, 'utf8'); }
let ctl = fs.readFileSync(consolePath, 'utf8');
if (!ctl.includes('主线第三轮 / ML-20261227-34')) { ctl += consoleLine; fs.writeFileSync(consolePath, ctl, 'utf8'); }
let flow = fs.readFileSync(flowPath, 'utf8');
if (!flow.endsWith('\n')) flow += '\n';
if (!flow.includes('ML-20261227-34')) { flow += JSON.stringify(flowRow) + '\n'; fs.writeFileSync(flowPath, flow, 'utf8'); }
console.log('TOKEN_REGISTERED ML-20261227-34 第三轮');