# CC Switch 与 Codex Pass 配置记录（2026-12-15）

## 一、CC Switch

- 程序：`D:\Wetokens_cache\cc-switch.exe`（4.0.47，桌面快捷方式 `CC Switch.lnk` 在公共桌面）
- 配置主库：`C:\Users\21724\.cc-switch\cc-switch.db`（SQLite，`providers` 表）
- 其它：`settings.json`（界面/开关）、`live-state.json`（各客户端 direct 模式）、`backups\`
- 当前界面语言 zh，`currentProviderClaude` / `currentProviderCodex` 均为 `default`；本地代理、堆叠模式、故障转移均关。

### 已写入两条供应商（本次）

| id | 类型 | 名称 | 指向 |
| --- | --- | --- | --- |
| `dsh-local-claude` | claude | DSH 本地桥 8791 | `http://127.0.0.1:8791`，key `dsh-bridge-no-key-required`，模型 claude-sonnet-4-5，Haiku/Opus 映射 deepseek-flash |
| `dsh-local-codex` | codex | DSH 本地网关 8788 | `http://127.0.0.1:8788/v1`，wire_api responses，模型 deepseek-flash |

写入前已备份：`C:\Users\21724\.cc-switch\backups\db_backup_20261215_134933.db`。

使用方式：在 CC Switch 里选中该供应商即会把上表内容写进 `~/.claude/settings.json` 或 `~/.codex/config.toml`。**前提是 DSH 桌面端在跑**——两个桥随 DSH 启动，DSH 关掉后 8791/8788 拒绝连接（本次实测均为拒绝连接）。CC Switch 本身不负责启动桥。

### 为什么没有加 Wetokens 供应商

`https://wetokens-api.wetokens.cn/wetokens/v1/openai/v1/models` 用本机现有 `DSH_GATEWAY_KEY` 实测 401；`/wetokens/v1/anthropic/v1/messages` 与 `/wetokens/v1/models` 均为 404。没有有效 key 时不写假条目，避免界面上出现点了必失败的供应商。拿到 Wetokens 套餐 key 后，在 CC Switch 里新增一条 OpenAI 兼容供应商（base 用上面 `/openai/v1`）即可。

## 二、Codex Pass

- 程序：`C:\Users\21724\AppData\Local\Programs\Codex Pass\cp-dev.exe`（Codex Pass v0.5.96，Tauri/Rust）
- 数据：启动后未在 `%APPDATA%` / `%LOCALAPPDATA%` 新建任何目录；未登录前不落盘
- 网络：启动后**不监听任何本地端口**，没有 OpenAI 兼容端点可接
- 日志关键行：`[Notice] no Console connection or invite code; not checking`、`[Updater] no Console connection or invite code`

结论：Codex Pass 是「邀请码/Console 账号」型客户端，必须先在其窗口内完成登录或填邀请码，才可能起代理。无凭据时无法从外部配置，也不能伪造。下一步等用户在窗口里登录后，再探它监听的端口并写进 `~/.codex/config.toml` 与 CC Switch。

## 三、平台本地端口矩阵（本次实测）

| 平台 | 端口 | 结果 | 说明 |
| --- | --- | --- | --- |
| 百度搭子 | 9222 | 200 CDP | 唯一可直接驱动的窗口，`dispatch.mjs dumate` 可用 |
| 马维斯 | 10123 / 39100 | 401 / 404 | MarvisHost，需会话令牌 |
| 马维斯 | 5284 / 5285 | 400 | MarvisSvr，需正确路径与头 |
| 马维斯 | 5151 | — | 知识库服务 |
| WorkBuddy | 18488 / 55719 | 404 | 静态/业务服务 |
| WorkBuddy | 39099 | 401 | 需令牌 |
| ZCode | 未运行 | — | 需带 `--remote-debugging-port=9226` 启动 |
| 千问办公 | 未运行 | — | 需带 `--remote-debugging-port=9225` 启动 |

马维斯工作区有活跃会话（MarvisKnowledgebase 407MB、主进程 758MB），本次未重启，避免打断用户在跑的任务。

## 四、下一步

1. 用户登录 Codex Pass 后，探端口→写 Codex 配置→在 CC Switch 增加对应供应商。
2. 需要马维斯/WorkBuddy 的 CDP 时，在其空闲时带调试端口重启；411 令牌类服务改用「从应用配置读令牌」而不是猜。
3. Wetokens 套餐 key 到手后补供应商，不写空 key 条目。