# 人的系统 · 落位与录入器接入（第二十八次接力 · 2026-12-29）

| 件 | 内容 |
| --- | --- |
| `人的系统落位与录入器接入方案.md` | 数据根 `数据收集/人的系统/`、`<userId>/records.jsonl`、隐私规则、迁移、产品接入建议 |
| `human-store.mjs` | 零依赖落盘存储：init / import / list / export / check；已实测（隔离、去重、拒非法 userId 与非法记录） |
| `实施单-人的系统落位-20261229.md` | 总装拍板后的实施单：目录树（已建 `数据收集/人的系统/`）、入口文案与位置、导入流程 6 步验收 |
| `candidate-patch-human-entry.json` | 候选补丁（3 targets：today.js 插入「人的系统」链接、复制录入器到 `应用/人的系统.html`、窄屏 CSS）；锚点在 today.js 命中 1 次 |
| `human-weekly.mjs` | 人的系统周报（只读聚合）：读数据根 `<userId>/records.jsonl` 或导出件，按近 N 天算 状态均值与每日情绪 / 变化与恢复 / 计划到期 / 方法效果 / 进度分钟与证据 / 情境支持；输出 JSON + Markdown（`--out`） |
| `selftest-human-store.mjs` | 自测 12 用例（临时目录跑，不碰工程数据）；`node selftest-human-store.mjs` → `{"passed":12,"total":12}` |

- 配套提案：`提案/P-400-20261229-人的系统落位与录入器接入.md`
- 复用物：`回执/P-400/skills/sz-governance-se-gate/SKILL.md`（系统工程声明闸门 Skill 草案）
- 回执：`回执/P-400/20261229-第二十八次接力-人的系统落位方案与闸门Skill.md`
