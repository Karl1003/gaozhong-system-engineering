# 人的系统 · 落位与录入器接入（第二十八次接力 · 2026-12-29）

| 件 | 内容 |
| --- | --- |
| `人的系统落位与录入器接入方案.md` | 数据根 `数据收集/人的系统/`、`<userId>/records.jsonl`、隐私规则、迁移、产品接入建议 |
| `human-store.mjs` | 零依赖落盘存储：init / import / list / export / check；已实测（隔离、去重、拒非法 userId 与非法记录） |
| `实施单-人的系统落位-20261229.md` | 总装拍板后的实施单：目录树（已建 `数据收集/人的系统/`）、入口文案与位置、导入流程 6 步验收 |
| `candidate-patch-human-entry.json` | 候选补丁（3 targets：today.js 插入「人的系统」链接、复制录入器到 `应用/人的系统.html`、窄屏 CSS）；锚点在 today.js 命中 1 次 |
| `human-weekly.mjs` | 人的系统周报（只读聚合）：读数据根 `<userId>/records.jsonl` 或导出件，按近 N 天算 状态均值与每日情绪 / 变化与恢复 / 计划到期 / 方法效果 / 进度分钟与证据 / 情境支持；输出 JSON + Markdown（`--out`） |
| `selftest-human-store.mjs` | 自测 12 用例（临时目录跑，不碰工程数据）；`node selftest-human-store.mjs` → `{"passed":12,"total":12}` |
| `human-signal.mjs` | v0.2 信号函数：`signalFor(records,{userId,asof})` 纯函数 + CLI；读记录 → `signals` → 调 `recommend()` 出「今天走哪张卡」 |
| `selftest-human-pipeline.mjs` | 联调自测 12 用例（两用户隔离 + 跨桶拦截 + 周报 signal 段 + 导出件一致）；`{"passed":12,"total":12}` |
| `样例记录-12条-20261230.json` | 6 类样例（12 条：state×3 / plan×4 / method×3 / change×1 / progress×1），可直接喂 signal / weekly |
| `样例周报-20261230.md` | 样例输出（窗口 12-28 → 12-30）：6 段 + 「信号与建议」段（疲惫 → M-04 + PSY-01） |
| `使用说明-人的系统与迷茫入口-v0.3.md` | 给用户的一页：怎么录 / 怎么看 / 样例 / 边界 / 下一步 |
| `human-merge.mjs` | 多设备合并（同一 userId、不同设备导出件 → 一份；按 id 去重、冲突保留 ts 较晚者、跨 userId 报错、`--strict` 有冲突 exit 1） |
| `selftest-human-merge.mjs` | 合并自测 12 用例（去重/冲突/排序/分类计数/跨用户拒绝/可导入/严格模式） |

- 配套提案：`提案/P-400-20261229-人的系统落位与录入器接入.md`；`提案/P-400-20261230-P406预交件与Skill受理.md`
- 复用物：`回执/P-400/skills/sz-governance-se-gate/SKILL.md`（系统工程声明闸门 Skill 草案）
- 回执：`回执/P-400/20261229-第二十八次接力-人的系统落位方案与闸门Skill.md`
