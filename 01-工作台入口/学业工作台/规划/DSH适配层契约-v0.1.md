# DSH 适配层契约 v0.1（草案）

- 日期：2026-12-06
- 状态：方向已定，待 DSH 实际插件 API 确认后映射；当前 43 板块全量影子页可作为 `knowledge-surface` 的 v1 参考实现，但尚未接 DSH API。
- 关联：`长期架构最优解-一源三面-v1.0.md` 第 10 节；`应用-v2/docs/ADR-002-一源三面长期架构.md`

## 1. 定位

DSH 不是第四个内容仓库，也不是源仓 owner。它适合做**宿主/壳**：把工作台、知识库、工具箱、建设区作为可插拔的“面”装进去。

```text
content/                 源仓：唯一事实，不是插件
   │
domain                   知识库 / 工具箱 / 建设区：各自拥有内容与写入权
   │
DSH 插件 / 适配层         渲染器、工具、入口、面板：可插拔、可替换
   │
宿主                      DSH 或工作台：编排、路由、任务、上下文
```

## 2. 四条硬规则

1. **插件只读源仓索引，不直接写 `content/`。** 要写，走 domain command，经 schema 校验后落源仓。
2. **插件卸载不丢数据。** 卡片、表、方法、任务都在源仓或明确的数据文件里；插件只是面。
3. **插件替换不改 ID。** 路由认稳定 ID，不认插件内部路径。
4. **一个事实一个 owner。** 知识卡正文归知识库，公式归工具箱，决策表归建设区；插件不得复制第二份正文。

## 3. 插件清单字段（建议）

```json
{
  "id": "knowledge-surface",
  "kind": "surface",
  "version": "0.1.0",
  "entry": "shadow/index.html",
  "capabilities": ["render-board", "search-board", "open-card"],
  "routes": ["knowledge://board/{id}", "knowledge://card/{id}"],
  "dataNeeds": ["content/indexes/board-index.json", "content/knowledge/boards/{id}.json"],
  "writeScopes": [],
  "lifecycle": "active"
}
```

- `kind`：`surface`（产品面）/ `tool`（工具）/ `renderer`（渲染器）/ `host`（宿主）。
- `capabilities`：只写能力名，不写 UI 细节；宿主据此决定入口。
- `routes`：只写逻辑路由；实际文件路径由适配层解析。
- `dataNeeds`：声明读哪些源仓文件；不得声明“全库”。
- `writeScopes`：默认空；需要写时只允许写自己的 domain。
- `lifecycle`：`active / reference / archive`；与卡片生命周期同构。

## 4. 四个面的建议清单

| 插件 | kind | 读 | 写 | 说明 |
|---|---|---|---|---|
| `workbench-core` | host | 所有索引 + 任务/方法 | `xy-today-tasks-v1`、`xy-method-usage-v1` | 任务、路由、搜索、方法层、健康 |
| `knowledge-surface` | surface | `content/knowledge/*`、`board-index` | 无（经 command） | 板块页/卡片页；43 板块全量影子页是 v1 |
| `toolbox-surface` | surface | `content/toolbox/registry.json` | 工具自己的 localStorage | 18 工具入口；不复制公式/模型正文 |
| `build-surface` | surface | `content/build/*`、`build-table-index` | 无（经 command） | 7 板块/64 表；决策表只读 |

## 5. 命令与写入

任何写操作统一走命令信封：

```json
{
  "command": "card.update",
  "target": "knowledge://card/SX-GN-030",
  "payload": { "field": "ex", "value": "..." },
  "actor": "user",
  "at": "2026-12-06T12:00:00+08:00"
}
```

- 宿主只负责转发；domain 负责校验 schema、写源仓、重算 hash。
- 插件不得直接改 `content/` 文件；不得绕过 hash 校验。
- 失败要返回结构化错误，不静默丢弃。

## 6. 接入时机与门禁

DSH 接入不早于以下条件：

1. M2/M3 影子页通过逐卡对照；当前 7 板块已通过。
2. `content/indexes` 可由源仓重建；当前已完成。
3. 至少一个面的插件契约测试通过（卸载/重装不丢数据、路由不冲突）。
4. DSH 实际 API 已确认；未确认前只写契约，不写适配代码。

## 7. 风险

- **插件版本矩阵**：DSH 升级可能破坏路由/权限；需要 capability registry + contract test。
- **路由冲突**：多个插件声明同一 `knowledge://board/{id}`；宿主必须拒绝重复 owner。
- **第二套正文**：插件为了性能复制卡片正文；必须禁止，只能读源仓或缓存哈希。
- **生命周期错位**：插件 archive 但卡片 active；以卡片 lifecycle 为准，插件只做入口显隐。

## 8. 一句话

**DSH 可以是壳，可以是插件宿主，但不能是源仓；插件可以是面，但不能是第二份事实。**
