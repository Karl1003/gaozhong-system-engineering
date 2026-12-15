# CC Switch 与 Codex Pass 配置记录（2026-12-15）

## 一、CC Switch

- 程序：`D:\Wetokens_cache\cc-switch.exe`（4.0.47，桌面快捷方式 `CC Switch.lnk` 在公共桌面）
- 配置主库：`C:\Users\21724\.cc-switch\cc-switch.db`（SQLite，`providers` 表）
- 其它：`settings.json`（界面/开关）、`live-state.json`（各客户端 direct 模式）、`backups\`
- 当前界面语言 zh，`currentProviderClaude` / `currentProviderCodex` 均为 `default`；本地代理、堆叠模式、故障转移均关。

### 已写入两条供应商（本次）

| id | 类型 | 名称 | 指向 |
| --- | --- | --- | --- |
| `dsh-local-claude` | claude | 本地桥 8791（Claude Code） | `http://127.0.0.1:8791`，key `local-bridge`，模型 claude-sonnet-4-5，Haiku→deepseek-chat，Opus→deepseek-reasoner |
| `dsh-local-codex` | codex | 本地桥 8788（Codex） | `http://127.0.0.1:8788/v1`，wire_api chat，模型 deepseek-chat |

写入前已备份：`C:\Users\21724\.cc-switch\backups\db_backup_20261215_134933.db`。

使用方式：在 CC Switch 里选中该供应商即会把对应内容写进 `~/.claude/settings.json` 或 `~/.codex/config.toml`。**前提是本地桥在跑**（`工具链\llm-bridge\start.cmd`），并且上游密钥已配。

### 为什么没有加 Wetokens 供应商

`https://wetokens-api.wetokens.cn/wetokens/v1/openai/v1/models` 用本机现有 `DSH_GATEWAY_KEY` 实测 401；`/wetokens/v1/anthropic/v1/messages` 与 `/wetokens/v1/models` 均为 404。没有有效 key 时不写假条目。拿到 Wetokens 套餐 key 后，把 llm-bridge 的 `upstream.baseUrl` 换成上面 `/openai/v1` 即可。

## 二、Codex Pass

- 程序：`C:\Users\21724\AppData\Local\Programs\Codex Pass\cp-dev.exe`（Codex Pass v0.5.96，Tauri/Rust）
- 数据：启动后未在 `%APPDATA%` / `%LOCALAPPDATA%` 新建任何目录；未登录前不落盘
- 网络：启动后**不监听任何本地端口**，没有 OpenAI 兼容端点可接
- 日志关键行：`[Notice] no Console connection or invite code; not checking`、`[Updater] no Console connection or invite code`

结论：Codex Pass 是「邀请码/Console 账号」型客户端，必须先在其窗口内完成登录或填邀请码，才可能起代理。无凭据时无法从外部配置，也不能伪造。

## 三、平台本地端口矩阵（本次实测）

| 平台 | 端口 | 结果 | 说明 |
| --- | --- | --- | --- |
| 百度搭子 | 9222 | 200 CDP | 唯一可直接驱动的窗口，`dispatch.mjs dumate` 可用 |
| 千问办公 | 9225 | 200 CDP | 带 `--remote-debugging-port=9225` 启动，page target 为 `file:///D:/千问办公/…/index.html` |
| 马维斯 | 10123 / 39100 | 401 / 404 | MarvisHost，需会话令牌 |
| 马维斯 | 5284 / 5285 | 400 | MarvisSvr，需正确路径与头 |
| 马维斯 | 5151 | — | 知识库服务 |
| WorkBuddy | 18488 / 55719 | 404 | 静态/业务服务 |
| WorkBuddy | 39099 | 401 | 需令牌 |
| 千问办公（未带参启动时） | — | 无 CDP | 必须带调试参数 |
| 元宝 | 9227 | 未起 | `D:\Yuanbao\2.96.0.603` 为 Electron 结构，未命中主 exe |
| 夸克 | — | — | `D:\夸克` 是真题文件，不是程序；只有安装包 |
| ZCode | — | 按用户指示不再跟进 | |

马维斯工作区有活跃会话（MarvisKnowledgebase 407MB、主进程 758MB），本次未重启，避免打断用户在跑的任务。

## 四、Marvis Codex 桥（发现）

- 程序：`C:\Users\21724\AppData\Local\Marvis-Bridge\bin\current\marvis-codex-bridge.exe`
- 清单：`…\codex-bridge\installation.json` 状态 `disabled`
- 行为：透传式包装外部 Codex CLI，经 WS 接到 Marvis 桌面端；带 `CODEX_CLI_PATH` 指向 `C:\Users\21724\AppData\Local\OpenAI\Codex\bin\896a0166b774037a\codex.exe` 仍报 `external_cli_not_found`
- 结论：需从 Marvis 应用内开启该集成，外部硬改清单不可靠，未继续。

## 五、无账号可用：自建 llm-bridge（2026-12-15 晚）

用户提议用 DeepSeek 官方 API key 做上游。本机实测：没有任何 sk- 形式密钥；DSH 桌面端（`D:\Deepseek Harness`，0.2.2-rc.5）只有 `deepseek-account-platform` 登录态，不是开放平台 key，官方 API 不认。

落地方案：`学业工作台\工具链\llm-bridge\`

| 端口 | 协议 | 用途 |
| --- | --- | --- |
| 8791 | Anthropic `/v1/messages`（SSE 流式、tool_use/tool_result 双向） | Claude Code |
| 8788 | OpenAI `/v1/chat/completions` 透传 + `/v1/models` | Codex |

- 上游默认 `https://api.deepseek.com/v1`，模型 `deepseek-chat`；密钥读 `key.txt` 或 `DEEPSEEK_API_KEY`
- 换中转只改 `config.json`；Wetokens 前缀 `https://wetokens-api.wetokens.cn/wetokens/v1/openai/v1`
- 已用假上游实测：非流式、流式全事件序列、工具调用映射、OpenAI 透传四条全通；测试进程与假上游已清理
- `start.cmd` 一键启动；`key.txt` 已加入 `.gitignore`

已改的客户端配置：

- `~/.claude/settings.json`：`ANTHROPIC_BASE_URL=http://127.0.0.1:8791`、key `local-bridge`、Haiku→deepseek-chat、Opus→deepseek-reasoner
- `~/.codex/config.toml`：`model=deepseek-chat`、`model_provider=local-bridge`、新增 `[model_providers.local-bridge]` base `http://127.0.0.1:8788/v1`、`wire_api="chat"`；原 wetokens/dsh 两条保留未删
- CC Switch 两条供应商同步改名与改配置

结论：**没有账号也能跑，但必须有一个上游密钥**（DeepSeek 官方或中转）。密钥到位后 Claude Code 与 Codex 都只认本地桥，不再依赖官方登录。

## 六、下一步

1. 用户提供 DeepSeek 官方 key（或 Wetokens 套餐 key）→ 写入 `llm-bridge\key.txt` → `start.cmd` → Claude Code / Codex 直接用。
2. Codex Pass 若要接，需在窗口内登录/填邀请码；完成后我再探端口并加供应商。
3. 马维斯/WorkBuddy 要 CDP 时需带调试端口重启；千问办公已可驱动，选择器待首单实测。
4. 元宝找到主 exe 后可同样带端口验证。