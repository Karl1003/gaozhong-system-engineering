# 全真实验室 3D 内核 · 外援交付文档登记

> 登记时间：2026-12-30（P-316 接力冲刺）
> 来源包：`项目空间/00-总装/实验室扩容/20261230-全真内核外援/交付/`（v1.2.0，外援只读交付）
> 应用落点：`学业工作台/应用/zones/lab/3d/`

## 一、此前缺口的三份文档（已补齐并落盘）

| 文档 | 应用内位置 | 状态 | SHA-256（前 12 位） |
|---|---|---|---|
| manifest（外援交付清单） | `docs/外援交付清单-manifest.json` | 已有，原样登记 | `4CD4BCEAB782` |
| 接入说明 | `docs/接入说明.md` | 已有，原样登记 | `4E3158BBAFD5` |
| 参考与借鉴（开源借鉴卡 + sourceRefs） | `docs/参考与借鉴.md` | 已有，原样登记 | `C88D0A93F35D` |

- 原记录「外援缺 3 份文档」见 P-000 回执 `20261230-全真3D内核外援验收与合入.md` §四·1；三份文档现均已在交付目录中，本轮复制到应用 `3d/docs/` 随应用保留。
- `manifest.json` 是外援 **v1.2.0 交付包快照**（33 文件、42 项测试、最大文件 513 行）；应用侧经本轮整合后的实际状态见下，二者不互相替代。

## 二、应用侧实际整合状态（v1.2.0 + P-316 标签避让）

- 已同步 8 个文件：`fulllab-3d-core.js`、`-physics.js`、`-notes.js`、`-world.js`、`-fp.js`、`-fp.css`、`-curriculum.js`、`-test.cjs`。
- `全真实验室.html` 脚本顺序（实际）：`... → 3d/fulllab-3d-curriculum.js → 3d/fulllab-3d-fp.js`。
  - 与《接入说明》所写「放在 fp.js 之后即可」略有差异：应用把 curriculum 放在 fp 之前加载，`check-integration` 的 `curriculum` 项实测通过（目录按钮、83 项面板、跨科前往工位可用）。
- 标签避让（应用候选改动，外援包未含）：
  - `core.js` 的 `drawLabels` 增加 `scene.shiftLabels` 候选位（上 → 下 → 上移一行 → 左 → 右）与 `labelStats.shifted`；
  - `fp.js` 渲染前设置 `S.world.shiftLabels = true`；
  - `test.cjs` 增第 43 项「标签智能避让」，应用侧 **ALL PASS · 43 项**（外援交付包仍为 42 项，只读不改）。
- 应用核心文件 SHA-256（前 12 位）：
  - `fulllab-3d-core.js` `EB7BB9186844`
  - `fulllab-3d-fp.js` `74AB82F3E9FE`
  - `fulllab-3d-test.cjs` `D9338EC9050C`

## 三、验收证据位置

- 同步前基线：`学业工作台/盘点/项目体系/回执/P-316/验收证据/before-sync/`
- 同步后实拍与整合检查：`学业工作台/盘点/项目体系/回执/P-316/验收证据/after-sync/`
- 回滚点：`学业工作台/盘点/项目体系/回执/P-316/隔离试跑/rollback-20261230-2145/`
