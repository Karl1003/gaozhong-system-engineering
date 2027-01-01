# p402-resource-section-remap · 资源地图物理第二/三章节 sectionId 互换修正

> 只提案不代改：仅新增本草案目录；不写 `料/外部资源/资源地图.json`、`应用/data/resources.js`，不执行目标项目脚本，不 git。

## 一句话

`资源地图.json` 物理必修一第二章 7 条被写成 WL-3-x、第三章 9 条被写成 WL-2-x（含不存在的 `WL-2-5`），共 **16 条**；按 `content/learning/types.json#sections` 的 WL 节标题逐条推导修正，再由 P-402 重跑 `build-card-brief.mjs` 同步 `resources.js`。

## 现状（2027-01-01 现盘实测）

- 资源地图 **211** 条（物理 27）；通道 `audits.resourceSection.wrongSection=16`，`resourcesJsMirrorDiff=[]`。
- 第三章 9 条（数组下标 42-50；no=19/66/67/68/69/70/71/72/73）：WL-2-1/2/3/4/5 → **WL-3-1/2/3/4/5**。
- 第二章 7 条（下标 51-55、203-204；no=74/18/75/76/77/204/205）：WL-3-1/2/3/4 → **WL-2-1/2/3/4**。
- `WL-2-5` 在 types 与 map 均不存在；共点力平衡权威 id 是 `WL-3-5`。
- `resources.js` 以 `no` 为字符串键镜像 211 条；`build-card-brief.mjs --check` 采纳前 exit 0（生成器不校验资源 sectionId 存在性）。
- **不判错挂**：38 条英语板块重名（标题不能唯一对表）+ no=117 语文引号标点差异；通道 `ambiguousTitleCount=38`、`noTitleMatchCount=1`。

## 字段级草案表

| 字段·位置 | 现值 | 拟改 | 兼容性 | 为什么 |
| --- | --- | --- | --- | --- |
| `资源地图.json#/items/<i>/sectionId`（16 个精确指针，见 draft.json ops） | 第二章 WL-3-x / 第三章 WL-2-x / WL-2-5 | 按上表逐条 replace 为 WL-2-x / WL-3-x | backward-compatible | 消除系统性互换与悬空节 id，恢复按节导航 |
| `应用/data/resources.js#/<no>/sectionId`（16 键，生成物） | 镜像错误值 | **不手改**；改源后跑 `node scripts/build-card-brief.mjs` 重生成 | backward-compatible | 前端消费生成物；手改会被覆盖，`--check` 会报不一致 |
| `build-card-brief.mjs` L74-112 | 复制 sectionId、`--check` 字节比对 | 本草案不改代码；仅约束「改源→生成→--check=0」顺序 | — | 防止只改源造成漂移；存在性校验另立 P-402 提案 |

## 验收（`node check.mjs`，当前输出）

- 基线 C0-C4 PASS：draft 形状、16 下标集合、resources.js 211 键、生成器契约、ops 范围。
- 采纳项 D1-D5 PENDING：16 条命中 / 无残余错挂且 WL-2-5 归零 / resources.js 同步 / 生成器字节级复刻一致 / 改动范围最小。
- 末行：`P209_V4_DRAFT p402-resource-section-remap PENDING 5/10 checks`（exit 0，两遍逐字节一致）。
- 官方校验：P-402 采纳后 `node scripts/build-card-brief.mjs --check` 须 exit 0。

## 风险与回滚

- 标题推导仅限物理 WL 且要求 `section` 与 types.title 精确（trim）匹配；英语重名/语文标点条目不扩范围。
- 若 P-402 教材版本或节次调整需人工复核期望值；p209-v4-c5-p3 示例中 no=71 的去向（曾写 WL-3-1）已按标题更正为 **WL-3-4**。
- 回滚：按 draft.json 的 16 条 `test` op 旧值改回源文件，重跑生成器即恢复；本草案未改任何目标文件。

## 不做

不改 38+1 条不可唯一对表条目；不做 YW/YY/SW 节登记（p207）与实验绑定（p202）；不改生成器逻辑、不手改生成物、不换 URL/标题、不 git/部署。

## 给 P-402 窗的一句话

请按 `draft.json` 的 16 条 `replace` op 改 `料/外部资源/资源地图.json`（只动 sectionId），在 `学业工作台/应用` 跑 `node scripts/build-card-brief.mjs` 并确认 `--check` exit 0；P-207 节登记与本修正相互独立。
