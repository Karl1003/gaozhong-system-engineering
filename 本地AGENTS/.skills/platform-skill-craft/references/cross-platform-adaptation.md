# 跨平台技能适配参考

## 三个平台的实测差异

| 维度 | 豆包工作 | 千问办公 | 百度搭子 | 本工程 |
|---|---|---|---|---|
| 技能位置 | `数据收集\平台资源库\豆包工作\04-技能库\`（内置/用户自建/官方随包） | `E:\千问办公技能\{已安装技能,内置技能}`（C 盘原路径为 Junction） | `数据收集\平台资源库\百度搭子\05-官方技能库\`（官方预置 151；市场目录 574 条） | `本地AGENTS\.skills\`（唯一源） |
| 格式 | `SKILL.md` + 可选 scripts/references/assets；工作台包另用 `plugin.json`/`manifest.json` | 包内 `skills/<name>/SKILL.md`，带 `deps`（如 qwenwork_*、MCP 连接器） | 同 SKILL.md 形态，部分绑钉钉/宜搭/Supabase | `SKILL.md` + `scripts/` + `references/` + `assets/` |
| 平台专有依赖 | dbx、豆包插件/工作台包 | qwenwork_*、QW Pages、千问 MCP | 钉钉、宜搭、百度生态工具 | 本机 PowerShell / Python / 闸门脚本 |
| 适合直接拿来 | 工作台机制/模板/协议（09 卷） | 办公文档、课件、设计类包（先看 `_整理\接入预设.json`） | 模块映射、工作流模板（10 卷） | 自研技能 |
| 风险 | 快照过期，先核版本 | 平台工具不可用时需替换 | 外部服务依赖 | — |

## 跨平台接入时的替换规则

1. 平台专有工具（`qwenwork_*`、`QW Pages`、`dbx`、钉钉/宜搭/Supabase 插件）不直接写进本工程脚本，改为本地等价物：文件读写用 PowerShell/Python，文档用 `word`/`sheet`/`ppt`/`pdf` 技能，检索用 `platform-library-lookup`。
2. MCP/连接器只在已授权且就绪时用；未授权不发起多余授权请求。
3. 平台技能里的“专家角色”“用户可见任务监控”等提示词结构可借鉴，但输出口径以本工程为准（必修一、湖北卷、单一源）。
4. 平台资源只读快照，不自动跟更新；重建索引后校验路径 0 缺失。
5. 平台技能若含出题/组卷/错题内容，只读方法，不回流活动区，不参与推荐/判分。

## 三平台经验 → 项目 Skill 对照

| 经验主题 | 来源 | 落地 Skill |
|---|---|---|
| 工作台机制/四层搭建/验收 | 豆包 02、09 卷；搭子 10 卷；千问 01/05 卷 | `platform-workbench-blueprint` |
| 跨平台找技能、找模板、找包 | 三平台资源库 + 技能库 641 条索引 | `platform-library-lookup` |
| 外部资源库入库、逐包报告、接入预设 | 千问资源库消化 | `resource-preset` |
| 平台深挖归档方法论 | 三平台采集 | `platform-resource-archivist` |
| 经验写成 skill、校验、跨平台适配 | 本次沉淀 | `platform-skill-craft` |
