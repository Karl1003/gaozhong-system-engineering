# 守中致通 · 学业工作台 配置说明

> 当前配置 `schema: workbench/v2`。v1.1.0 起移除学生/建设双模式，学习、练习、工具、建设四类任务统一进入 `today.tasks`；v1.2.0 起模块位置由 `config/layout.json` 单独管理，任务可用 `view` 直达知识库视图；v1.3.0 起统一“三位合一体”口径，系统观入口替代旧整改方案；v1.3.1 起品牌副标题同步“三位合一体”；v1.3.2 起今日任务可在页面内自定义，不设数量上限；v1.3.3 起三张区卡使用三位真实产品色并显性展示产品别名。
>
> 唯一配置源：`config/workbench.json`（内容）与 `config/layout.json`（位置）。改完后运行 `重建配置.cmd`，再运行 `体检学业工作台.cmd`。
>
> 不要直接改 `config/workbench.js`、`config/layout.js`、`runtime/health.json`、`runtime/health.js`——它们是生成物。

## 1. 文件关系

```
VERSION ─────────────┐
                     ├─ build-config.ps1 ─► config/workbench.js ─┐
config/workbench.json┘                                          │
config/layout.json ── build-layout.ps1 ─► config/layout.js ─────┤
                                                                ├─► index.html
config/workbench.json ─ check.ps1 ─► runtime/health.json        │
                                   └─► runtime/health.js ───────┘
```

- `VERSION` 与 `workbench.json.product.version` 必须一致；不一致时 `build-config.ps1` 直接报错。
- `workbench.js` 是 `window.WORKBENCH = {...}`；`layout.js` 是 `window.WORKBENCH_LAYOUT = {...}`；`health.js` 是 `window.WORKBENCH_HEALTH = {...}`。
- 三者都用 `<script src>` 加载，避免 `file://` 下 `fetch` 本地 JSON 被拦截。

## 2. 顶层结构

```json
{
  "product": {
    "name": "学业工作台",
    "displayName": "守中致通",
    "nameEn": "Centered Flow",
    "shortName": "守中致通",
    "version": "1.3.3",
    "tagline": "一个总装面 + 三位能力域",
    "description": "守中致通：学业工作台，把解行相应（知识库）、巧传成范（工具箱）、法依程式（建设区）按逻辑链组织成一个整体。"
  },
  "today": {
    "greeting": "今天先做这些事",
    "sub": "按自己的节奏安排；可增删改，不设数量上限。做完再从区里加，不把整站摊在首屏。",
    "zoneNote": "三位常显；学习与建设任务合并展示，不再分模式。",
    "tasks": []
  },
  "search": { "placeholder": "搜索区 / 模块 / 动作" },
  "zones": []
}
```

## 3. 区对象 `zones[]`

```json
{
  "id": "knowledge",
  "name": "知识库",
  "displayName": "解行相应",
  "nameEn": "Learning in Practice",
  "role": "学什么",
  "description": "概念卡、板块、公式卡、方法卡与术语的主数据源。",
  "entry": "../源/知识库/index.html",
  "version": "V5.1.4",
  "form": "单文件",
  "color": "var(--kb)",
  "colorSoft": "var(--kb-soft)",
  "order": 1,
  "path": "今日 › 学 › 练 › 查阅 › 复盘",
  "stats": [{ "label": "概念卡", "value": "1,884" }],
  "statsNote": "快照；区内实时计数为准。",
  "modules": [{ "name": "学", "desc": "概念卡与板块学习" }],
  "does": ["概念卡、板块、公式卡、方法卡、术语"],
  "doesNot": ["计算器", "批量文本处理"],
  "openLabel": "打开解行相应"
}
```

| 字段 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 唯一标识；用于 hash、导航、搜索 |
| `name` | 是 | 中文功能名；内部 id 与通讯用 |
| `displayName` | 否 | 前台雅号；为空时回退 `name` |
| `nameEn` | 否 | 英文名；区卡与详情副行显示 |
| `role` | 是 | 一句话职责，如“学什么” |
| `description` | 是 | 区卡与区详情的一句话说明 |
| `entry` | 是 | 产品入口：相对 `应用` 目录，或绝对 Windows 路径，或 `file://` URL |
| `version` | 否 | 产品版本；只写版本号，不把“桌面版/单文件”塞进来；体检只记录，不校验产品内部 |
| `form` | 否 | 产品形态（单文件 / 桌面版 / 本地单页）；只描述，不参与比较；区详情单独显示 |
| `color` / `colorSoft` | 否 | 区色令牌（推荐 `var(--kb)`）或十六进制；用于编号、图标、按钮、状态点。令牌只在 `theme.css` 定义 |
| `order` | 否 | 排序；今日与左栏按此排序 |
| `path` | 否 | 学习/工作路径，仅展示 |
| `stats` | 否 | 快照统计；`label` + `value`。口径：1 个主计数 + 最多 3 个辅计数 |
| `statsNote` | 否 | 计数口径说明；建议固定写“快照；区内实时计数为准” |
| `modules` | 否 | 本区模块；区详情显示名称与说明 |
| `does` / `doesNot` | 否 | 边界清单；区详情“本区做 / 本区不做” |
| `openLabel` | 否 | 打开按钮文案；默认“打开 + displayName” |
| `hiddenByDefault` | 否 | 保留字段；当前三位都为 `false`，三位常显。v1.1.0 起不再用模式控制显隐。 |

### 3.1 入口路径规则

`entry` 支持三种写法：

| 写法 | 示例 | 解析 |
|---|---|---|
| 相对路径 | `../源/知识库/index.html` | 相对 `应用\index.html` |
| 绝对路径 | `E:/高中系统工程/学业工作台/工具链/巧传成范/site/index.html` | 转成 `file:///E:/...` |
| file URL | `file:///E:/.../AI主题全景.html` | 原样使用 |

建议：三位源都放在工作台目录内，用相对路径；网页版由 `build-web.ps1` 统一改写为 `zones/<id>/index.html`，不要手改网页版入口。

### 3.2 调整一个区

本工作台固定 **3 个职责区**（知识库 / 工具箱 / 建设区），`build-config.ps1` 会校验 `zones.Count -eq 3`。要改现有区：

1. 改 `zones[]` 里对应对象的 `name/role/entry/modules`；
2. `order` 保持 1/2/3，不要重复；
3. 运行 `重建配置.cmd`；
4. 运行 `体检学业工作台.cmd`，确认 `exists=true`；
5. 刷新总装面。

如果确实要加第四位业务，必须同时改 `build-config.ps1` 的 3 区校验、`index.html` 的导航结构、`app.css` 的移动端列数，并更新本文件；这不是“只改 JSON”能完成的事。

### 3.3 加一个模块

在对应区的 `modules` 数组追加 `{ "name": "…", "desc": "…" }`。模块目前是**说明性入口**：它告诉你“进产品后用哪个导航”，不会伪造产品内跳转。若要做深链，先在 `entry` 里补产品支持的 URL 参数，再在 `app.js` 中加约定；不要假装已经支持。

## 4. 今日任务 `today`

```json
{
  "greeting": "今天先做这些事",
  "sub": "按自己的节奏安排；可增删改，不设数量上限。做完再从区里加，不把整站摊在首屏。",
  "zoneNote": "三位常显；学习与建设任务合并展示，不再分模式。",
  "tasks": [
    {
      "id": "review",
      "zone": "knowledge",
      "view": "cards",
      "title": "复习一张卡",
      "desc": "从待复习里挑一张，读完对照考试栏。",
      "minutes": 12,
      "action": "去解行相应"
    },
    {
      "id": "gap",
      "zone": "build",
      "title": "处理一条缺口",
      "desc": "从缺口总账挑一条，补证据或标待决。",
      "minutes": 20,
      "action": "去法依程式"
    }
  ]
}
```

- `tasks` 是默认今日卡片源，统一承载知识库、工具箱、建设区任务；不再有 `buildTask`，也不再有学生/建设模式。
- 默认建议 4 条：知识库 2 条（学 / 练）+ 工具箱 1 条 + 建设区 1 条；用户可在首页“管理任务”中增删改、上移下移，**不设数量上限**。
- 自定义结果写入浏览器 `localStorage` 的 `xy-today-tasks-v1`，不修改 `workbench.json`；换浏览器或清缓存后回到默认 4 条。
- `id` 必填且唯一；布局、拖动、存储都用它。新增任务自动生成 `task-...` id。
- `zone` 必须是 `zones[].id`；找不到时按钮仍会显示，但区名回退为 id。
- `view` 可选：只允许 `knowledge` 区的现行视图（`home/cards/methods/vis/map/tables/terms/textbook/verify/progress/fav/comp/exam/format`）；`quiz`、`wrong` 已随自产题库隔离移除；有 `view` 时按钮直达该视图，没有则回退区入口。
- 工具箱、建设区目前没有稳定 hash 路由，不要填 `view`，也不要伪造 `#calc`。
- 当前默认值是**静态配置**，没有接产品实时数据；自定义任务也只是本机计划，不要描述成“今日智能推荐”。

## 4.1 布局 `layout.json`

`config/layout.json` 只记录模块位置，不复制内容。

```json
{
  "schema": "workbench/layout-v1",
  "slots": [
    { "id": "today.tasks", "type": "task", "movable": true, "order": ["review", "recite", "calc", "gap"] },
    { "id": "today.zones", "type": "zone", "movable": true, "order": ["knowledge", "toolbox", "build"] }
  ]
}
```

- 每个槽位的 `order` 必须**恰好覆盖**该槽全部默认模块：不漏、不多、不重复，否则 `build-layout.ps1` 直接报错。
- 新增默认模块要同时改 `workbench.json` 与 `layout.json`；两处 id 必须对得上。
- 浏览器拖动结果存 `localStorage` 的 `xy-layout-v1`；点系统条“复位布局”清空，回到 `layout.json` 默认。
- 自定义任务不写入 `layout.json`；其顺序存 `xy-today-tasks-v1`，可在编辑器中上移/下移，桌面端也可拖动任务卡保存。
- 拖动区卡仍只在精确指针设备启用；触屏可用任务编辑器的上移/下移改任务顺序。
- 跨槽位移动未开放；不要用改 CSS 的方式绕过。

## 5. 主题与本地状态

| localStorage 键 | 值 | 作用 |
|---|---|---|
| `xy-theme` | `light` / `dark` | 浅色 / 深色令牌 |
| `xy-layout-v1` | JSON | 默认模块顺序覆盖；只存 id 数组 |
| `xy-today-tasks-v1` | JSON | 用户自定义今日任务列表；含 id、zone、view、标题、说明、分钟、按钮文字 |

v1.1.0 起移除 `xy-mode`。旧值即使留在浏览器里也不会被读取，不会再改变今日卡片或区卡。主题默认浅色，切换按钮在左栏底部。

## 6. 生成物与日志

| 文件 | 生成者 | 何时重建 |
|---|---|---|
| `config/workbench.js` | `build-config.ps1` | 改 `workbench.json` 或 `VERSION` 后 |
| `config/layout.js` | `build-layout.ps1` | 改 `layout.json`、任务 id 或区 id 后 |
| `runtime/health.json` | `check.ps1` | 改入口、搬文件、换版本后 |
| `runtime/health.js` | `check.ps1` | 同上 |
| `runtime/check.log` | `check.ps1` | 每次体检追加 |
| `runtime/launch.log` | `launch.ps1` | 每次启动追加 |
| `assets/app-icon*.png/.ico` | 设计终稿导出（512/256/192 PNG＋多尺寸 ICO） | 换图标时；`make-icon.ps1` 为旧版程序化字标脚本，不用于现行图标 |

## 7. 常见问题

### 7.1 打开总装面显示“配置未加载”

`config/workbench.js` 不存在或损坏。运行 `重建配置.cmd`。

### 7.2 状态点灰色“未体检”

`runtime/health.js` 不存在。运行 `体检学业工作台.cmd`。

### 7.3 状态点黄色 / 红色

某个 `entry` 路径失效。打开 `runtime/health.json` 看 `zones[].path` 与 `exists`；修正 `workbench.json` 后重建、体检。

### 7.4 按钮点了没反应

- 确认 `entry` 指向的是文件而不是目录；
- 确认路径没有多余引号；
- 绝对路径用 `E:/...` 或 `E:\...` 均可，脚本会转成 `file:///`；
- Edge app 模式下若 `target=_blank` 行为异常，先在普通浏览器打开 `index.html` 对照。

### 7.5 中文路径乱码

`.ps1` 已存 UTF-8 BOM，`powershell.exe` 5.1 可读。若自己新增脚本，保存为“UTF-8 带 BOM”；VBS 内容保持 ASCII，用 `WScript.ScriptFullName` 取目录。

### 7.6 版本不一致

改 `VERSION` 后同步改 `workbench.json.product.version`；或只改 `VERSION` 并让构建脚本报错提醒。构建脚本不会自动改 JSON，避免隐式写配置。

## 8. 最小改动清单

只改一个入口：

1. `config/workbench.json` → `zones[].entry`
2. `重建配置.cmd`
3. `体检学业工作台.cmd`
4. 刷新总装面

只改今日任务：

1. `today.tasks`（四类任务统一放这里，每条带唯一 `id`）
2. `config/layout.json` 的 `order` 里加上或调整该 `id`
3. `重建配置.cmd`（会同时跑 `build-config` 与 `build-layout`）
4. 刷新总装面（无需体检，体检只关心入口）

只改模块顺序：

1. `config/layout.json` → 对应槽位的 `order`
2. `重建配置.cmd`
3. 刷新总装面；已拖动过的浏览器先点“复位布局”再看默认顺序

只改视觉：

1. `config/theme.css`（全局令牌）
2. `assets/app.css`（布局与组件）
3. 刷新总装面

不要改 `assets/app.js` 里的区名/区色硬编码——它从配置读。

## 9. 网页版

运行 `scripts\build-web.ps1` 会生成 `..\网页版`。网页版配置由 `config/workbench.json` 派生，自动去掉：

- `zones[].path` 的本机绝对路径；
- `desktopEntry` / `desktopEntryType`；
- `links` 里的本地说明入口；
- 本地体检结果与日志；
- `mode` 字段：双模式已在 v1.1.0 移除，网页配置不再写入该字段。

网页版的三位 `entry` 固定为 `zones/knowledge/index.html`、`zones/toolbox/index.html`、`zones/build/index.html`；三位是副本，建设区仅新增扩展页入口，原有正文未改。网页版 `runtime/health.js` 只记录打包时校验，不代表运行时探测。`config/layout.js` 原样复制进网页版；任务深链会自动拼到网页版区入口后面（如 `zones/knowledge/index.html#cards`），不需要在配置里写死环境路径。

### 9.1 网页版 schema 为什么是 v1

网页版 `config/workbench.js` 的 `schema` 固定为 `workbench/v1`，并带 `web: true`、`stage: web-static`；应用源是 `workbench/v2`。这是 `build-web.ps1` 的**有意降级格式**，不是遗留：

- 网页版要去掉本机路径、桌面启动字段、本地说明入口，字段集本来就是应用配置的子集；
- `assets/app.js` 不校验 `schema` 版本，只按字段读取配置，v1 / v2 都能正常渲染（已核对：`app.js` 中无 `schema` 判断）；
- 不要把网页版 schema 直接改成 v2：那样会让“网页版是降级产物”这一事实失去标记，也容易让后续维护误以为网页版与本地应用同构。

要改网页版 schema，先改 `build-web.ps1` 与本节，再重跑构建与验收。
