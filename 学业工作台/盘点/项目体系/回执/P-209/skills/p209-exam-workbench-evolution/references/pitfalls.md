# P-209 迭代踩坑清单

- **id 前缀**：全库行 id 是 `m-P206-EXAM-xxxx`；总览回炉按钮 `data-review-open` 去掉 `m-` 前缀，读取时 `document.getElementById('m-'+id)`。
- **`clearedLog` 一题一天一条**：`recordCleared` 先 `filter(x=>x.id!==r.id)` 再 push；`unrecordCleared` 标「还卡住」时撤回今日记录；新增 `grade` 只能加在流水条目，不要把 `marks` 值扩成三种。
- **旧数据兼容**：历史 `clearedLog` 条目没有 `grade`，统计与备份导入一律视为 `good`；备份导入 `applyBackup` 要保留 `grade`，否则回炉模型被旧版覆盖。v5.1 起备份对象新增 `view`（version 1），旧备份缺 `view` 时 `res.view=0`，不能清空用户现有筛选。
- **`curLv` 保留**：点科 chip 不应重置 `curLv`（旧自测依赖「先选必掌握再切全部=572」）；只有 `window.setFilter` / `window.setBoardFilter` 才重置层级为全部。
- **视图恢复不能自覆盖**：初始 `applyMethods()` 不写 `view` 键；`saveViewState()` 只在用户动作处理器（chips、层级、板块、搜索输入、仅看缺口、薄弱板块按科）里调。`restoreViewState()` 放在 localStorage 读取之后调用。
- **`boardSubj` 三处同步**：state var、`saveViewState` / `viewPayload` / `restoreViewState`、`buildBackup().view` 与 `applyBackup` 校验；点击 `[data-ov-board-subj]` 后要 `saveViewState()`，非法科目回退 `''`。
- **自测清理**：`runSelftest()` 开头保存 `oldView`；末段先 `window.setFilter('全部')`（它会写 view 键），再按 `oldView===null ? removeItem : setItem(oldView)` 还原；同时 `boardTop=5`、`boardSubj=''`，否则总览仍停在「全部 36 组」或按科过滤视角。
- **弹层文案更新**：旧静态断言可能写死按钮 listener 文本（如 `document.getElementById('p2-mark-ok').addEventListener('click',function(){`）或 `this.disabled`；重构为 `markPassed` 后要同步改 check-preview 的静态断言。
- **自测错误定位**：修改 selftest 后若失败，看 `data-selftest-step`（写入 `dbg`，catch 后 `err:...`）和 `#p2-talk-msg` / `#p2-review-banner` 文本；每次新增一段前设新 `dbg='步骤名'`。
- **薄弱板块全量视图**：`boardTop===0` 用 `scopeBoards`（按 `boardSubj` 过滤后的全部组；未选科时 36 组含 `unassigned` 未分科 6 条）；默认 Top 5 只取 `stuck>0` 前 5；零卡点面板默认空状态文案是旧测试依赖，不要改（按科空状态用单独文案）。
- **回炉次数与预告**：`clearedLabel(x)` 依赖 `clearedHistory()`（函数声明提升，但调用发生在数据加载后）；`reviewModel().future` 要按 `daysUntil` 升序，`soon` 只取 `>0 && <=7`；测试「昨天磕绊今天到期」用独立 row 写 `d-1 hard` 与 `d-4 good`，不要改动正在测的 0267/0280 历史。
- **深链与筛选**：`window.setBoardFilter(code)` 内部 `setZone('all')` 并 `applyMethods()`，同时要 `saveViewState()`；`clearBoardFilter()` 也要写记忆。
- **回炉通过后计数**：`refresh` 顺序是 `saveMarks/saveGaps → updateProgress()（内部 renderOverview）→ reviewBanner`；如果先算 banner 再 `updateProgress` 会拿到旧 due。
- **截图在 .gitignore**：`preview-*.png` 可留盘但不入提交；不要 `git add -A`。
- **relay 刷新会改他人状态**：`relay-dispatch.mjs` 刷新生成物（接力入口/开窗台/入口索引）不入本棒提交；只 stage 本棒文件。
- **守卫基线**：`check-p209-prototype.mjs` 会按 baseline 哈希校验既有顶层回执文件；新增回执只能加新文件名到 `allowedNewFiles`，不改旧回执。
- **Skill 同时落两处**：`workspace/.user_skills/p209-exam-workbench-evolution/` 是本机可加载版本；项目侧 `回执/P-209/skills/p209-exam-workbench-evolution/` 随提交留档，改完要保持两份一致。