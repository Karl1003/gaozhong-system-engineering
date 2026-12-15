# 内容源仓（M1–M5D8）

- 日期：2026-12-07
- 定位：**唯一事实源**，不是 UI，不是生成物，不是索引。
- 状态：M1 抽取、M4 索引源仓化、M5-A 43 板块全量只读影子页、M5-B0 旧页 43 板块 DOM 对照、M5-B1 可读性修订、M5-B2 主次层级修订、M5-B3 对比度与单计数修订、M5-B4 知识卡搜索接入、M5-B5 任务自由度与命名收口、M5-C1 总览重构与固定快捷、M5-C4 视觉收口、M5-D1 任务→卡→练习入口、M5-D1b 返程桥、P2 溯源抽样、M5D2 全量溯源与 43 板块默认影子切换、M5D3 本机判分/错题本/进度回写、M5D4 元素周期表数据、M5D5 元素周期归入解行相应与公开包脱敏均已完成；M5D7 逻辑与思维四级目录（logic-methods.json）已并入生产构建；M5D8 新增 subtables.json 统一登记总台与词汇/语法/方法/实验/模型/概念/写作/古文八台，生产入口 M5D8，影子页为默认知识入口。
- 搜索消费：`应用` 从 `knowledge/card-index.json` 取 1,891 张已归属卡的标题、学科、板块做统一搜索，不读全文正文；M5D4 起另从 `knowledge/periodic-table.json` 取 118 个元素做元素搜索与详情，M5D5 将入口归入解行相应。
- 状态字段说明：`manifest.json` 的 `status=m4-indexed` 是生成器标签，计数已覆盖 M5D5；不要把它误读为 UI 版本。
- 上级架构：`../规划/长期架构最优解-一源三面-v1.0.md`；`../应用/docs/ADR-002-一源三面长期架构.md`。

## 已抽取

本表只是速览：真值以 `manifest.json` 的 `counts` 为准，`scripts/validate-content.mjs` 就按它逐项比对。

| 内容 | 文件 | 计数 |
|---|---|---:|
| 知识板块 | `knowledge/boards/<boardId>.json` | 43 |
| 板块内卡 | 同上 | 1,891 |
| 未归板卡 | `knowledge/unassigned.json` | 10 |
| 总卡 | — | 1,901 |
| 题库 | `knowledge/quiz.json` | 1,123 |
| 元素周期表 | `knowledge/periodic-table.json` | 118 元素（36 高中重点，100 条反应，125 个化合物） |
| 术语 | `knowledge/terms.json` | 656 |
| 模型 | `knowledge/models.json` | 88 |
| 法依程式表 | `build/tables.json` | 64 |
| 法依程式节 | `build/sections.json` | 52 + 速览 1 |
| 方法 | `methods/registry.json` | 18 |
| 工具注册表 | `toolbox/registry.json` | 18 |

校验结果：`reports/validate-content.json`，`errors: 0`，`warnings: 0`；清单生成器标签 `m4-indexed` 仅表示抽取阶段，计数已覆盖 M5C4。

## 目录

```text
content/
├── README.md
├── manifest.json                 # 计数、状态、板块 hash
├── schemas/
│   └── content.schema.json       # 源仓契约（card/board/quiz/buildTable/method/manifest）
├── boundaries/
│   └── registry.json             # 三位边界：owner、inventory、overlap disposition、未决项
├── knowledge/
│   ├── boards/<boardId>.json     # 43 个板块，每板块一文件
│   ├── unassigned.json           # 10 张 bid 为空的卡；不静默丢失
│   ├── quiz.json
│   ├── terms.json
│   ├── models.json
│   └── card-index.json
├── build/
│   ├── tables.json               # 64 表全文 + headers + rows + html
│   └── sections.json
├── methods/registry.json
├── toolbox/registry.json
├── indexes/                       # 从源仓生成，供工作台构建读取
│   ├── board-index.json           # 43
│   ├── tool-index.json            # 18 / 7 组
│   ├── build-section-index.json   # 52 + 速览 1
│   └── build-table-index.json     # 64 表元数据（全文仍在 build/tables.json）
├── scripts/
│   ├── extract-knowledge.mjs      # 从 学业工作台-数据-v3.8.11.json 抽 43 板块
│   ├── extract-build.mjs          # 从 法依程式/AI主题全景.html DOM 抽 64 表全文
│   ├── normalize-board-meta.mjs   # 把 template/status/route 写入板块元数据
│   ├── build-indexes.mjs          # 生成 indexes/ 四个索引
│   ├── render-shadow.mjs          # 生成 43 板块只读全量影子页
│   ├── legacy-dom-parity.mjs      # 旧页 43 板块概念视图 DOM 逐卡对照
│   ├── validate-content.mjs       # 计数、ID 唯一、板块 hash、契约检查
│   └── validate-indexes.mjs       # 索引与源文件 ID/计数一致性检查
└── reports/
    ├── extract-knowledge-report.json
    ├── extract-build-report.json
    ├── normalize-board-meta.json
    ├── build-indexes.json
    ├── m2-shadow-parity.json
    ├── m5a-ui-probe.json
    ├── m5b-ui-probe.json
    ├── m5b-readable-probe.json
    ├── m5b-hierarchy-probe.json
    ├── legacy-dom-parity.json
    ├── validate-content.json
    └── validate-indexes.json
```

## 规则

1. **源仓之外不手改生成物**。`应用/index.html` 是生成物；改内容改 `content/`，跑构建。
2. **ID 永不复用**。显示名可以改，`id` 不改；路由只认 ID。
3. **正文与来源分离**。`card.prov` 记录来源状态；没有来源的卡可以 `active-with-debt`，不能标 `verified`。
4. **迁移只搬结构，不补正文**。M5D2 已补 366 张主题卡/主干概念的 fuzzy 教材定位；M5D3 已把 28 道主观题的 `ref` 整理为 `ans/exp`，标 `ref-derived`，官方答案仍待核对。
5. **未归板卡不丢**。`unassigned.json` 保留 10 张 `bid` 为空的卡；它们不进 43 板块，但计入 1,901 总卡。

## 当前边界

- 没有切换 `解行相应.html`、`应用` 1.3.3、`法依程式`、`巧传成范` 的入口。
- 没有重建解行相应 UI；没有删除旧单体。
- `models.json` 保留 A/B/C 三线原始结构；C 线许可仍需逐条核。
- `quiz.json` 保留原始结构；28 道主观题仍缺 `ans/exp`。
- 64 表已抽全文，但正文准确性、数据时点、价格/额度未逐表复核。

## 复现旧页 DOM 对照

```powershell
# 1. 静态服务根目录是 学业工作台；旧库已移到 源/知识库/index.html
python -m http.server 8790 --bind 127.0.0.1 --directory 'E:\高中系统工程\产出物\台\学业工作台'
# 2. Edge 独立 profile + CDP 9471（不要复用旧 page）
& 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' --headless=new --remote-debugging-port=9471 --user-data-dir='E:\Projects\_tmp\edge-profile-dom' about:blank
# 3. 逐板块对照，输出 reports/legacy-dom-parity.json
node content/scripts/legacy-dom-parity.mjs
```

## 当前进度（2026-12-06）

M1 源仓完成；M2/M3 完成 7 个板块试点；M4 索引层完成——`应用/build.ps1` 已改读 `content/methods` 与 `content/indexes`，不再读应用内的旧索引副本。M5-A 把只读影子页扩到 43 板块 / 1,891 卡，`changed 0 / missing 0 / extra 0`；工作台知识页有全局与板块级 `legacy|canonical` 路由。M5-A 同时完成三位边界审计：知识页移除五个练习入口，移入工具箱；建设区明确为 AI 生产力/系统工程元层。M5-B0 完成旧页 43 板块概念视图 DOM 逐卡对照：1,871 张可见卡，missing 0 / extra 0 / 标题不一致 0；旧页按设计隐藏 20 张 `noncon:true` 卡，源仓与影子页仍保留 1,891 张。M5-B1 完成可读性修订：正文 15px、桌面 3 列、状态页 2×2、辅助文字 12.5px；局部裁切验收图已替换整页缩略图。M5-B2 完成主次层级修订：板块/工具/方法标题 18–19px 成为第一视觉层，数量、编号、状态降到 11.5–12.5px 辅助层；状态页数字增加指标名。M5-B3 完成对比度与单计数修订：补 `.card` 主文字色，43 张知识卡标题全部高对比；状态页和全局界面改为单值计数，不再出现“前数 / 后数”。

下一步：

1. 43 板块逐板块切换；旧单体进 `legacy/` 只读。
2. 内容债剩余 122 条：121 条语言条目 + 1 张 OK 卡；28 道主观题已有 ref-derived 参考答法，官方答案待核对。
3. 内容债之外，再谈手机版/线上部署。



