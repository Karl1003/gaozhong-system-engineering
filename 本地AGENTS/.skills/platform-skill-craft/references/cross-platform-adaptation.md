# 跨平台技能适配参考

## 六个平台的实测差异

| 维度 | 豆包工作 | 千问办公 | 百度搭子 | Qoder | Trae CN | WorkBuddy | 本工程 |
|---|---|---|---|---|---|---|---|
| 技能位置 | `数据收集\平台资源库\豆包工作\04-技能库\`（内置/用户自建/官方随包） | `E:\千问办公技能\{已安装技能,内置技能}`（C 盘原路径为 Junction） | `数据收集\平台资源库\百度搭子\05-官方技能库\`（官方预置 151；市场目录 574 条） | `平台资源库\Qoder\{06-本机已装技能库,04-官方内置技能与角色}\` | `平台资源库\Trae CN\{06-本机已装技能库,04-官方内置技能与角色}\` | `平台资源库\WorkBuddy\03-完整文件\国内版-WorkBuddy-5.13.2\app-asar\` 的内置技能/核心插件/CLI 模板（通过 `技能库\07-WorkBuddy` 联接） | `本地AGENTS\.skills\`（唯一源） |
| 格式 | `SKILL.md` + 可选 scripts/references/assets；工作台包另用 `plugin.json`/`manifest.json` | 包内 `skills/<name>/SKILL.md`，带 `deps`（如 qwenwork_*、MCP 连接器） | 同 SKILL.md 形态，部分绑钉钉/宜搭/Supabase | 插件/扩展贡献 `skills/`、`commands/`、`agents/`、`hooks/hooks.json` | 技能来源含 builtin/用户/项目/插件；frontmatter 同 SKILL.md | `SKILL.md` + frontmatter，可选 references/scripts/assets；插件用 `.codebuddy-plugin/plugin.json` 声明 `skills/agents/hooks/mcpServers` | `SKILL.md` + `scripts/` + `references/` + `assets/` |
| 平台专有依赖 | dbx、豆包插件/工作台包 | qwenwork_*、QW Pages、千问 MCP | 钉钉、宜搭、百度生态工具 | Qoder 扩展宿主、插件生命周期进程 | Computer-Use、Trae 插件/扩展宿主 | Electron/daemon、Mod host-api、editor_sdk、workbuddy smart 表格 | 本机 PowerShell / Python / 闸门脚本 |
| 适合直接拿来 | 工作台机制/模板/协议（09 卷） | 办公文档、课件、设计类包（先看 `_整理\接入预设.json`） | 模块映射、工作流模板（10 卷） | 扩展宿主与插件协议、技能 78 | 内置技能物化、模型变体路由、扩展 109 | 工作台 Mod/场景模板、办公插件 docx/sheetagent/pptx/xmind、插件清单结构 | 自研技能 |
| 风险 | 快照过期，先核版本 | 平台工具不可用时需替换 | 外部服务依赖 | 扩展宿主不可本地运行 | 平台工具不可用时需替换 | 云端资料库/专家订阅/签名不可用；Office 工具需替换 | — |

## 跨平台接入时的替换规则

1. 平台专有工具（`qwenwork_*`、`QW Pages`、`dbx`、钉钉/宜搭/Supabase 插件、WorkBuddy `editor_sdk`/Mod host-api/智能表）不直接写进本工程脚本，改为本地等价物：文件读写用 PowerShell/Python，文档用 `word`/`sheet`/`ppt`/`pdf` 技能，检索用 `platform-library-lookup`。
2. MCP/连接器只在已授权且就绪时用；未授权不发起多余授权请求。
3. 平台技能里的“专家角色”“用户可见任务监控”等提示词结构可借鉴，但输出口径以本工程为准（必修一、湖北卷、单一源）。
4. 平台资源只读快照，不自动跟更新；重建索引后校验路径 0 缺失。
5. 平台技能若含出题/组卷/错题内容，只读方法，不回流活动区，不参与推荐/判分。

## 多平台经验 → 项目 Skill 对照

| 经验主题 | 来源 | 落地 Skill |
|---|---|---|
| 工作台机制/四层搭建/验收 | 豆包 02、09 卷；搭子 10 卷；千问 01/05 卷；Qoder 扩展宿主；Trae 工作台装配；WorkBuddy Mod/场景模板 | `platform-workbench-blueprint` |
| 跨平台找技能、找模板、找包 | 六平台资源库 + 技能库 835 条索引 | `platform-library-lookup` |
| 外部资源库入库、逐包报告、接入预设 | 千问资源库消化；WorkBuddy 接入预设 | `resource-preset` |
| 平台深挖归档方法论 | 多平台采集 | `platform-resource-archivist` |
| 经验写成 skill、校验、跨平台适配 | 本次沉淀 | `platform-skill-craft` |
