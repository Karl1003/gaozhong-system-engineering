# 证据分级、边界与平台对照

## 一、证据分级（写入清单与说明）

| 级别 | 定义 | 写法 |
| --- | --- | --- |
| 本机实测（一手） | 本机文件、进程、会话注入、目录实测 | 直接陈述，标版本与日期 |
| 官方原文 | 官方帮助中心、更新日志、活动页、协议文档 | 保留 URL 或库内文档路径 |
| 官方截屏 | 官方页面/宣传图上的文字 | 截图归档，截断处注明截断 |
| 媒体报道/实测 | 媒体转述、用户实测帖 | 标来源 URL 与发布日期 |
| 推断 | 只有名称/旁证时的合理推断 | 明确写“推断”，不与官方原文混写 |

禁止：把搜索摘要当原文引用；把推断写成官方；把未取得的云端目录说成已导出；复制凭据/聊天原文/私钥。

## 二、常见平台位置对照

| 平台 | 安装/程序目录 | 技能/扩展目录 | 运行时/文档线索 |
| --- | --- | --- | --- |
| 豆包工作 | `D:\DoubaoWork\App\Application\app`；CLI `D:\DoubaoWork\doubao_cli\app\current` | `%LOCALAPPDATA%\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.skills`、`.user_skills`（部分 Junction）；`connector_runtime` | `task-mode-resource/runtime-bundle`（`skill-*.tar.zst`、`runtime-bundle-manifest.json`）；官方 `https://www.doubao.com/work/docs/llms.txt` |
| 千问办公 | `%USERPROFILE%\.qwenworkcn`（内置）、`...\v2\<n>\identities\<id>\skills`（市场安装）、`...\plugins`（套件） | 同上；技能市场安装需等待落盘并用 `mtime` 过滤 | 技能市场查询接口；`_整理/包清单.csv`、`包索引.json` |
| Claude Code | `~/.claude/skills`、`~/.claude/plugins`、项目 `.claude/skills` | 规则文件、插件清单 | `plugin.json`、`.claude-plugin` |
| Cursor | `~/.cursor/rules`、项目 `.cursor/rules`、`.cursorrules` | 规则 md | 无技能市场时跳过安装步骤 |
| 通用 | `%APPDATA%\<vendor>`、`%LOCALAPPDATA%\<vendor>`、应用 `resources/` | `SKILL.md` / `plugin.json` / `rules/` 特征 | 先看进程路径与安装根 |

## 三、与 `platform-resource-harvester` 的分工与互哺

| 能力 | `platform-resource-harvester`（千问侧） | `platform-resource-archivist`（本技能） |
| --- | --- | --- |
| 技能市场检索、批量安装、落盘核验 | 强项，保留 | 引用其步骤，不重复展开 |
| 技能包分卷、附录总览、市场元数据 | 强项 | 补充多维清单（模板索引、插件清单、工作台清单、文档索引） |
| 客户端/运行时/源码/官方文档取证 | 未覆盖 | 七层取证 + 大二进制剔除 + 脱敏配置 |
| 证据分级与公开目录整理 | 未覆盖 | 强制分级 + 截图归档 + 截断/推断标注 |
| 专题映射层（服务当前项目） | 未覆盖 | 目录/拆解/资源映射/模板/来源说明 |
| 校验脚本 | 内嵌骨架 | 提供可复用 `build_manifest.py`、`verify_library.py` |
| 状态 | v1.1.0 已吸收：深挖非技能层、专题映射层、证据分级、Windows 坑 | 引用其市场安装流程与附录口径 |

## 四、交付边界模板

回复用户时按这四行说明：

1. 规模：X 个文件 / Y MB（`manifest.json` 与 `资源清单.csv` 为准）。
2. 新增：哪些分区、清单、副本、模板、截图，各多少。
3. 未取得/不确定：云端目录未导出、哪些条目只有名称或截断、哪些模板未运行校验。
4. 操作约束：未改源技能目录、未上传/未部署、未复制凭据与聊天原文。