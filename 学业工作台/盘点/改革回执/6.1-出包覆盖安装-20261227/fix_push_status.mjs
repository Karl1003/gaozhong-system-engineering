import fs from 'node:fs';
const root = 'E:/高中系统工程/';
const edits = [
  ['本地AGENTS/决策台账.md',
    '`git push` 因 github.com:443 暂不可达未推（本地领先 origin/main 2 提交，恢复后补推）。',
    '`git push` 首次因 github.com:443 不可达未推，16:42 重试成功：`3339c2da..c689000c main -> main`，回读 `origin/main=c689000c`（含 `4b35de20`、`fc65bab6`、`c689000c`）。'],
  ['本地AGENTS/工作总线/锁表.md',
    'git push 因 github.com:443 不可达未推 | 已释放（2026-12-27 16:41） |',
    'git push 首次失败，16:42 重试成功推至 c689000c 并回读 origin/main | 已释放（2026-12-27 16:41） |'],
  ['本地AGENTS/工作总线/总控台.md',
    '`git push` 因网络不可达待补推。',
    '`git push` 首次失败，16:42 重试成功（`3339c2da..c689000c`），回读 `origin/main=c689000c`。'],
  ['学业工作台/盘点/改革接力台/状态-主线.md',
    '本地 `git push` 因 github.com:443 暂不可达未推（本地领先 origin/main 2 提交：4b35de20、fc65bab6），恢复后补推。',
    '本地 `git push` 首次因 github.com:443 不可达，16:42 重试成功（`3339c2da..c689000c`）并回读 `origin/main=c689000c`；本包回执提交 `c689000c`，含 `4b35de20`、`fc65bab6`。'],
  ['学业工作台/盘点/四线任务分配体系-20261227.md',
    '`git push` 因 github.com 暂不可达待恢复后补推（本地领先 2 提交）。',
    '`git push` 首次失败，16:42 重试成功并回读 `origin/main=c689000c`（含本包回执提交）。'],
  ['学业工作台/盘点/改革执行台账-20261224.md',
    'Git `4b35de20`、`fc65bab6` 已提交；因 github.com:443 不可达未推（本地领先 2 提交），本回执提交后一并待补推。',
    'Git `4b35de20`、`fc65bab6`、`c689000c` 已提交；首次因 github.com:443 不可达未推，16:42 重试成功（`3339c2da..c689000c`），回读 `origin/main=c689000c`。'],
  ['学业工作台/收件箱/20261227-主线-6.1出包覆盖安装/交付回执.md',
    '**未宣告 6.1 完整验收通过（第 5 步次日待验证）；本地 git 领先 origin/main 2 提交，因 github.com:443 暂不可达尚未推送。**',
    '**未宣告 6.1 完整验收通过（第 5 步次日待验证）；Git 已推至 origin/main：`c689000c`（含 `4b35de20`、`fc65bab6`），回读一致。**'],
  ['学业工作台/收件箱/20261227-主线-6.1出包覆盖安装/交付回执.md',
    '- 下一步：① 2026-12-28 真实打开今日页复核第 5 步；② 验收线只读复核安装版探针/后台播放/覆盖安装/数据保留证据；③ 网络恢复后补推本地 2 提交（`4b35de20`、`fc65bab6`）及本回执提交。',
    '- 下一步：① 2026-12-28 真实打开今日页复核第 5 步；② 验收线只读复核安装版探针/后台播放/覆盖安装/数据保留证据。'],
  ['学业工作台/收件箱/20261227-主线-6.1出包覆盖安装/交付回执.md',
    'Git 提交 `4b35de20`、`fc65bab6`＋本回执提交（见最终汇报）；无新知识点编号',
    'Git 提交 `4b35de20`、`fc65bab6`、`c689000c`（已推 origin/main）；无新知识点编号']
];
for (const [rel, oldS, newS] of edits) {
  const p = root + rel;
  let t = fs.readFileSync(p, 'utf8');
  if (!t.includes(oldS)) { console.error('NOT FOUND in ' + rel + ': ' + oldS.slice(0, 40)); process.exitCode = 1; continue; }
  t = t.replace(oldS, newS);
  fs.writeFileSync(p, t, 'utf8');
  console.log('ok ' + rel);
}
// append push event to flow
const ev = { event: 'mainline-push-succeeded', by: '主线(A 总控与施工)', ts: '2026-12-27T16:42:00+08:00', summary: '主线推送成功：3339c2da..c689000c main -> main，回读 origin/main=c689000c（含 4b35de20、fc65bab6、c689000c）' };
const fp = root + '本地AGENTS/工作总线/流水.jsonl';
let f = fs.readFileSync(fp, 'utf8');
if (!f.includes(ev.summary)) { if (!f.endsWith('\n')) f += '\n'; f += JSON.stringify(ev) + '\n'; fs.writeFileSync(fp, f, 'utf8'); console.log('flow ok'); }