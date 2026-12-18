---
name: workbench-content
description: 用于学业工作台内容源仓的增删改、概念卡清理、板块与章节互连、卡片与工具互连、计数与哈希校准。触发词包括 content、概念卡、板块源、章节边、link-overrides、validate-content、build-data、contentHash、unassigned。
---

# 学业工作台 · 内容源流水线

## 何时用

改 `学业工作台\content\` 下的卡片、板块、章节边、工具边，或跑内容校验时用。只改前端代码不走这份，走 `gaozhong-system-workbench`。

## 唯一源

| 事务 | 源 |
|---|---|
| 板块与卡片 | `content\knowledge\boards\*.json` |
| 未归卡 | `content\knowledge\unassigned.json` |
| 内容清单 | `content\manifest.json` |
| 板块索引 | `content\indexes\board-index.json` |
| 板块→章节 | `content\indexes\board-chapters.json` |
| 板块/卡片→工具 | `content\indexes\link-overrides.json` |
| 残片移出表 | `content\indexes\concept-park.v1.json` |
| 截断名修复表 | `content\indexes\concept-repair.v1.json` |

`应用\src\data.js` 与 `应用\data\card-content\` 是生成物，不手改。

## 三条硬约束

1. 板块文件哈希载荷固定为 `{schemaVersion, kind, source, board, cardCount, cards}`；`cardCount` 必须等于 `cards.length`，`board.declaredCount` 同步到实际数。
2. `manifest.counts` 必须满足 `cardsInBoards + unassigned = cardsTotal`，且与 `validate-content` 完全一致；`boardHashes` 跟板块文件同步。
3. 卡片移出不是删除：进 `unassigned.json`，保留 id 与来源，`board` 写 `★非概念·视图层清除`，`fromBoard` 记原板块。

## 工作流

### 1. 修卡片标题或正文

1. 把 `id / title / ex` 写进 `content\indexes\concept-repair.v1.json`；有真实定义、只是 OCR 截断的才修，不凭空造。
2. 跑：

```powershell
cd E:\高中系统工程\学业工作台\content
node scripts\repair-cards.mjs
node scripts\validate-content.mjs
```

3. 再回 `应用` 重建：

```powershell
cd E:\高中系统工程\学业工作台\应用
node scripts\build-data.mjs
pwsh scripts\build-config.ps1
pwsh scripts\check-all.ps1
```

### 2. 移出 OCR/FRAG 残片

1. 把 `id / reason` 写进 `content\indexes\concept-park.v1.json`；只移标题是半句、正文是乱码、无法独立命名的条目。
2. 跑 `node scripts\park-cards.mjs`；它同步板块计数、哈希、`unassigned`、`manifest.counts`、`boardHashes`、`board-index.count`。
3. 跑 `node scripts\validate-content.mjs`，再 `build-data` → `build-config` → `check-all`。

### 3. 补板块覆盖的节

1. 在 `content\indexes\board-chapters.json` 写板块 id 到章节 id 数组；只写真实教材关系，语文/英语不按题型硬套章节。
2. `node scripts\build-data.mjs` 会读该表与 `map.json`，展开 `boards[].sections`；板块或章节不存在直接报错。
3. 跑 `check-render` 与 `check-all`；`SX-B01` 应列 1.1–1.5。

### 4. 补卡片或板块的工具

1. 在 `content\indexes\link-overrides.json` 的 `boards` 或 `cards` 段写工具 `id` 与一句 `why`。
2. `cards` 段写了就覆盖板块默认；不写才继承。工具 id 必须存在于 `content\indexes\tool-index.json`。
3. `node scripts\build-data.mjs` 会校验并写进 `DATA.cards[].tools` / `DATA.boards.boards[].tools`。
4. 页面验证：卡片页显示专用工具；工具页反列「用到的板块」与「用到的卡」，点卡回 `#/card/...`。

## 验收

```powershell
cd E:\高中系统工程\学业工作台
node content\scripts\validate-content.mjs      # errors 0 / warnings 0
cd 应用
node scripts\build-data.mjs                    # 五项计数全 OK
node scripts\check-generated.mjs               # 7 项生成物 FAIL 0
pwsh scripts\check-all.ps1                     # 21 项 FAIL 0
```

## 补充硬约束

- 自产题库隔离在 `content\quarantine\quiz\`，不构建、不判分、不推荐、不进搜索/进度/导出，也不回流活动区。活动区练习源为 `content\quiz\`（真实题库：`extract-quiz.mjs` 抽取高考/导引/教材原题 → `manifest.json` + 分片 → `validate-content` 校验 → `build-quiz.mjs` 生成 `data/quiz-index.js` + `data/quiz/*.js` 按需加载）；禁止自造题或在 `content\quiz\` 混入隔离题。

## 常见坑

- 改完卡片不刷哈希：`validate-content` 会报板块 hash 不一致；用 `stamp-board-hash.mjs` 或对应修复脚本。
- 只改 `manifest.counts` 不改板块：`validate-content` 会逐项对不上。
- 改完内容不跑 `build-data`：`check-generated` 会先报 FAIL 再按源重写；不要把这个 FAIL 当通过。
- `unassigned.note` 写死旧张数：移卡脚本会重写 note，手改时也要同步。
- `board-index.json` 的 `count` 不参与生成，但必须跟板块实际卡数一致；移卡脚本会更新。
- 不把临时迁移脚本留在 `content\scripts\`；一次性迁移写进索引表，脚本做成可重跑的。