# 状态记录

> 用途：让下一次接手（人或 AI）在 30 秒内知道「现在到哪了、什么已证实、什么不能碰」。
> 纪律：只写可核对的事实；推断必须标「待验证」。旧结论被推翻时**就地改写**，不叠加两套口径。

## 当前定位

| 字段 | 内容 |
|---|---|
| 项目性质 | DSH 统一模型提供方（provider）框架，多智能体平台模型接入；非 Agent 编排插件 |
| 当前阶段 | WorkBuddy MVP：协议层已能透传工具，尚未做真实上游冒烟 |
| 模型边界 | 不绑定具体模型；模型目录由各平台动态发现，`ANY_MODEL` 只是探针占位符 |
| 工作路径 | `E:/高中系统工程/学业工作台/工具链/工具与脚本/DSH插件/workbuddy-provider/` |
| 上游基线 | `chengshenyangtai/dsh-workbuddy-trae-qoder-connect` @ `2b4f433f005b4622303b8539c1b2800e3a2fa56d`（MIT） |
| 署名记录 | `ATTRIBUTION.md`；引入任何第三方源码先写这里 |
| 33 项候选筛查 | `CANDIDATE-SCREENING.md`：0 项可作为平台适配器接入；6 项为未来工具面，3 项仅线索；未引入任何代码 |
| 改动记录 | `DEVLOG.md`；上游自己的修复记录保留在 `CHANGELOG.md`，不覆盖 |

## 已验证事实

| 字段 | 内容 |
|---|---|
| 本机 DSH | `D:\Deepseek Harness`，`DSH_HOME=D:\dsh\home`。**版本口径冲突**：12-13 21:10 注册表与 CLI 为 `0.3.0-rc.1`；12-14 11:4x 复测为 `0.2.2-rc.5`（注册表 + CLI + 运行中进程一致）。未查清切换原因 |
| 兼容门控 | 已补 `engines.dsh: ">=0.2.2-rc.5 <0.3.1"`，`dsh --profile web --dump-config` 无 `incompatible-version` |
| 安装位置 | 仅 web profile；desktop profile 未动（其已装 `dsh-connect-workbuddy@5.38.16`，避免 provider id 冲突） |
| 协议链路 | `tools` 原样转发、`tool_choice:none` 才移除、`tool_calls` 流原样透传；离线探针 3 通过 / 0 失败 |
| 额度纪律 | 迄今未启动会话、未发任何模型请求，额度消耗为 0 |
| 适配器骨架 | `lib/adapters/registry.js` 已建立，`verify-adapter-registry` 4 通过 / 0 失败 |
| 装载检查 | `scripts/verify-dsh-load.mjs` 4 通过 / 0 失败（DSH 0.3.0-rc.1、web profile、无门控错误） |
| 运行时 API | `probes/verify-dsh-runtime-api.mjs` 6/6：用 DSH 内置 Node(v24.21.0) 从 app.asar 直接 import，四个宿主导出全部存在（针对当前安装包） |
| 沙箱 apply | `probes/verify-workbuddy-apply.mjs` 5/5：桩宿主 + 临时 DSH_HOME 调 `apply()`，注册 4 个 adapter、20 条路由，无错误 |
| 源码依据 | 12-13 20:28 从当时安装包提取的 `dsh-app-boot/src/plugin-compatibility.ts`：own `engines.dsh` 单独判定、`includePrerelease:true`。当前安装包版本已变，该提取文件不再可复现，结论保留但标注时点 |
| L3 真实目录 | `probes/probe-workbuddy-catalog.mjs` 成功：解封本机凭据 + 只读 `/v3/config`，拉到 **17 个模型**；零额度。HY4 系列 id 为 `hy4std`/`hy4flash`/`hy4flash-free`，DeepSeek-V4.1-Flash 命中；内置兜底 16 个已过时 |
| 0.3.0-rc.1 变更 | 官方 release notes：Node 门槛 24.22.3/26.13.1、React 19、移除 agent-loop 工厂与声明式 agents、PTC 重构、pi-ai 无效工具参数重试。本插件走 `llm.registerAdapter` + pi-ai，未直接依赖被移除的 agent-loop/agents 配置 |

## 内部资料参考（非开源，不进入开源署名）

| 字段 | 内容 |
|---|---|
| `学业工作台/规划/DSH适配层契约-v0.1.md` | 借用的是**纪律**：能力注册表 + 契约测试、稳定 ID、插件不得成为第二份事实；已映射到 `lib/adapters/registry.js` 与契约探针。未复制其代码 |
| `学业工作台/收件箱/20261213-开源复用/报告.md` | 提供 candidate 线索：百度搭子内核为 opencode、CLI 存在但当前状态库损坏、本地千帆代理端口随机且需 token；WorkBuddy 模型经 CC Switch/Wetokens 接入。已登记为 `planned`，未接入 |
| `shaokeyibb/dsh-plugin-product-subagents` 公开页 | CodeBuddy `cbc --acp` 线索；但那是子代理协议，不等于模型 provider，登记为 `planned` |

## 候选平台（未实现，不做能力承诺）

| 字段 | 内容 |
|---|---|
| `dumate` | 百度搭子 DuMate；阻塞：CLI `no such column: config`、随机端口 + token |
| `codebuddy` | CodeBuddy CN；阻塞：ACP 子代理 ≠ 模型 provider，需另证 |

## 未验证 / 风险

| 字段 | 内容 |
|---|---|
| 运行时加载 | `apply` 阶段只在沙箱桩宿主中跑过；真实宿主未在 0.2.2-rc.5 / 0.3.0-rc.1 上启动验证 |
| 版本冲突 | 用户口径为 0.3.0-rc.1，本机当前实测 0.2.2-rc.5；`engines.dsh: >=0.2.2-rc.5 <0.3.1` 同时覆盖两者，但功能验证只在本机当前版本做过 |
| 真实工具调用 | 上游对各模型 function calling 的支持未实测；不能宣称已可用 |
| 上游 27 个探针 | 依赖真 `schemastery` 宿主包，web profile 未安装该包，尚未运行 |
| 网络限制 | `dsh-connect-workbuddy`、`dsh-xdpool` 克隆失败（schannel / 502），只有公开页面信息 |
| 合规 | 令牌来自桌面客户端本地登录态；非官方开放 API，账号风险自负 |

## 下一步

| 字段 | 内容 |
|---|---|
| 默认动作 | 在「涿郡刘伯」设备上用部署包分别验证 0.2.3-alpha.4 与 0.3.0-rc.1（见 `DEPLOY-REMOTE.md`） |
| 远程操作受阻 | 该设备 IPv6 可达（6ms）、SMB 445 通，但共享枚举「拒绝访问」、IPC$ 凭据无效，安全策略拦截凭据交互；不重试等价登录方式 |
| 之后 | 若加载正常，再做一次「零额度」的模型选择器可见性检查；真实模型调用需用户明确授权 |
| 长期 | 按 `lib/adapters/registry.js` 的描述符扩展第二个平台；每加一家先更新 `ATTRIBUTION.md` |

## 禁止事项

| 字段 | 内容 |
|---|---|
| 额度 | 未经用户明确同意，不发送任何会触发模型计费的请求 |
| 配置 | 不修改 desktop profile；不删除旧备份目录（如 `home.pre-rebuild-*`） |
| 署名 | 不在 MIT `LICENSE` 正文里插入致谢段落；致谢只写 `ATTRIBUTION.md` |
