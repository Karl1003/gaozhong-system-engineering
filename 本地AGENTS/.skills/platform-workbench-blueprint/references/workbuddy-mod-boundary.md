# WorkBuddy Mod host-api 服务边界与工程映射

来源：`数据收集\平台资源库\_架构模板库\01-工作台模板\workbuddy-mod-templates\host-api.json`（WorkBuddy 客户端随包契约，21 个服务、149 个事件）。
用途：给工作台模块/插件拆分提供“能力边界”检查表；**只借边界划分，不引入 WorkBuddy 运行时、Electron、daemon 或私有 host API**。

## 1. 服务分组（按职责，不按实现）

| 组 | host-api 服务 | 管什么 | 本工程对应 |
| --- | --- | --- | --- |
| 身份 | `plugin` | 当前插件名、根目录 | 模块/技能入口文件与唯一 id |
| 展示 | `ui` | 面板、通知、重绘、日志 | 页面路由、模块 `entry`、状态条 |
| 会话/模型 | `model`、`session`、`turn`、`prompt`、`tool`、`command`、`agent` | 模型调用、会话读写、工具执行、斜杠命令、子智能体 | `config/skills.json`、`config/workflows.json`、模块动作、子智能体派单 |
| 能力扩展 | `mcp`、`audio` | 外部连接器、语音播放/识别 | 平台技能/工具适配；本项目不把 MCP 细节铺进前端模块 |
| 配置/环境 | `config`、`settings`、`env`、`clock`、`telemetry` | 设置项、只读策略、环境变量、时钟/定时、遥测 | `contracts/` 单一源、`config/`、定时任务；遥测只做本地日志 |
| 存储 | `store`、`state` | 插件持久键值、会话内状态（带版本） | 本地 JSON/CSV/台账；状态键走单一源，不散落模块私有全局 |
| IO/执行 | `fs`、`http`、`process` | 文件读写、网络请求、子进程 | 构建脚本、只读审计脚本；前端模块不直接获得任意 shell/网络 |

事件契约（`PreToolUse`/`PostToolUse`、`SessionStart` 等）只用来提醒一件事：**权限与审批必须在执行前发生**；本工程对应检查是写入/删除/发布前的人工确认与只读边界，不照搬 149 个事件名。

## 2. 搭建时的四问（加到蓝图或模块评审）

1. **入口是否唯一？** 模块 `id`、路由 `entry`、动作命令是否在 `contracts/module-contract.json`、`config/capabilities.json` 各登记一次，没有第二个入口抢同一件事。
2. **编排是否在宿主，不在模块内？** 工作流顺序、子智能体派单写在 `config/workflows.json` / 宿主，模块只做本包渲染与动作；跨模块读写走共享 API，不直接摸别人内部状态。
3. **能力是否声明？** 用到的技能、工具、模型入口在 `config/skills.json`、`capabilities.json` 可查到；平台专属能力（MCP、编辑器 SDK、云发布）标明“需替换”或“跳过”。
4. **资产与权限是否收口？** 口径进 `contracts/`；本地数据进 `content/` 或台账；删除/发布/外发前有确认；不在模块里硬编码路径、计数或密钥。

## 3. 当前工程对照结论（2026-12-18）

- `学业工作台\应用\contracts\module-contract.json` 已按 `source/style/data/entry/acceptance` 定义模块，等价于“插件清单 + 验收”；
- `config\capabilities.json` 已登记 modules/zones/tools/skills/workflows，等价于“能力注册表”；
- `contracts\module-ownership.json` 已把 `src/modules/*.js` 与共享文件分权，等价于“服务边界”；
- 因此 A15 不需要改产品代码：把本页四问用于新增模块/工作台改版前检查即可；若未来新增跨模块动作，再走 `module-contract.json` + `capabilities.json` 同步登记。

## 4. 不能照搬

Electron 主进程/preload/renderer 分层、独立 daemon、Module Federation 扩展宿主、`host-api.json` 的运行时注入、云存储/发布 API、插件签名体系。只保留“服务分组 + 入口/编排/能力/资产四问”作为设计参照。