# 案例：豆包工作资源库（2026-12-18 两轮采集）

本案例对应 `E:\高中系统工程-材料\数据收集\豆包工作资源库`，用来把“平台资源深挖”的经验固化成可复用步骤。数字仅作示例，重跑脚本以实测为准。

## 一、两轮结果

| 轮次 | 用户诉求 | 产出 |
| --- | --- | --- |
| 第一轮 | 收集豆包工作的智能体平台资源：工作台、插件、技能、模板、源码、架构 | 01–08 分区；7968 文件 / 233.9 MB；193 内置技能 + 15 用户自建 + 105 官方随包技能、27 插件、91 篇官方文档、应用源码副本 |
| 第二轮 | 进一步收集更多工作台的每一个功能、模板，服务学业工作台，本地随时调用 | 新建 `09-工作台专项资料`：26 条工作台全目录（25 专业 + 自建）、4 份重点拆解、57 条资源映射、1245 条学业模板索引、51 个技能精选副本、plugin-creator 协议全量 + 工作台最小骨架、来源截图；总计 9078 文件 / 253.1 MB |

## 二、七层取证在豆包工作上的落点

| 层 | 本机位置 / 来源 | 实际采集 |
| --- | --- | --- |
| L1 客户端程序 | `D:\DoubaoWork\App\Application\app` | 前端入口 `local_webcontents/apps`（entry-main/moa/audio-recorder/doubao-office/office-runtime-worker）、`biz/biz.pak` 路径表、`extensions/ai-views` 分包、配置文件；大二进制剔除 |
| L2 运行时包 | `task-mode-resource/runtime-bundle`、`packages/skill-*.tar.zst` | 105 个官方随包技能解压、`runtime-bundle-manifest.json`、4 个 artifact 清单 |
| L3 用户数据 | `C:\Users\21724\AppData\Local\DoubaoWork\User Data\Default` | 用户数据目录清单、`cloud_config.json`/`public_config.json` 样本、`connector_runtime` 包/shim/artifact、`tool_prefix_*`；不含 Cookie/聊天/凭据 |
| L4 工作区技能 | `...\agent_mode\workspace\.skills`、`.user_skills` | 193 个内置技能整目录副本、15 个用户技能（部分为 Junction）；`技能总览.csv`、`模板与示例索引.csv`（6128 行） |
| L5 官方文档 | `https://www.doubao.com/work/docs/llms.txt` | 91 篇 Markdown 离线归档、文档索引 CSV |
| L6 平台目录/公开资料 | 官方工作台截屏、更新日志、首批/升级报道、开学季活动页、用户实测 | 25 个工作台逐项信息、截图 3 张、来源 URL 列表、可信度分级 |
| L7 当前会话披露 | 激活工作台（编程开发工作台 ID `60579060495607554`）+ 技能/插件清单 | 与 `04-技能库`、`03-插件` 交叉验证，写入 `02-工作台/工作台清单.csv` |

## 三、专题层（09）的结构

```text
09-工作台专项资料/
├── README.md                      # 结论先行 + 读取顺序 + 调用方式
├── 工作台全目录.csv / .md          # 26 条，含来源与可信度
├── 重点拆解/                       # 编程开发、教师、高校学生、创意设计、其他速览
├── 学业工作台可用资源索引.csv / .md  # 57 条场景→能力→路径→用法
├── 学业相关模板与示例索引.csv        # 1245 条，筛选自 04 的基础索引
├── 工作台配套技能精选/              # 高校学生 19、教师 13、用户自建 15（整目录副本）
├── 工作台构建参考/plugin-creator/   # 官方协议、UI 指南、Overlay/Takeover 示例全量副本
├── 学业工作台搭建模板/              # plugin.json + manifest.json + 随包 study-plan Skill + README
├── 来源截图/                       # 官方列表图、创意设计宣传图
└── 来源与说明.md                    # URL、可信度分级、未取得项
```

## 四、关键经验

1. **先分层再建专题**：基础库按来源性质分卷，专题层只做“面向项目的筛选、拆解、映射”，不重复拷大包；重技能（>10 MB）索引指向原件。
2. **原始素材与改写记录分开**：技能/协议/示例整目录原样复制；分析结论写进专题说明或 CSV，不手改副本。
3. **公开目录带可信度**：首批 21 个工作台的截屏简介多处被截断，未取得完整简介的直接标“官方截屏/截断”；只有名称的后续工作台标“推断”，不冒充官方原文。
4. **索引路径必须回验**：57 条资源映射 + 模板索引 + 工作台清单生成后逐条 `Test-Path`，发现漏路径当场修。
5. **修改后重算清单**：README/HTML/CSV 每改一次，最后重跑 `write_manifest.py`；否则 SHA256 与文件数过期。
6. **同步根入口**：新增 09 后同时更新根 `README.md`、`平台数据概览.md`、`llms.txt`、`AGENTS.md`、`公开资料与延伸阅读.md`、`资源库导航.html`、`02-工作台/工作台清单.csv`、`manifest.json`、`资源清单.csv`。
7. **公开资料留痕**：截图从临时目录归档到 `来源截图/` 并起可读中文名；URL 列表与分级写进 `来源与说明.md`。
8. **可交接的工作台模板**：基于官方 `plugin-creator` 协议做最小 overlay 骨架（欢迎区 + 推荐任务 + 随包 Skill），明确标“未运行 dbx、未上传”，只给本地验证步骤。

## 五、本案例踩过的坑

- PowerShell 传 `python - <<'PY'` 会报 `Missing file specification after redirection`；改成写 `.py` 文件再运行。
- 临时截图与探测脚本混在 `_整理/tmp`；第二轮把 `wb_list2.jpg` 等归档为中文来源名，并删除临时 `_inspect*.py`。
- 大量重复技能目录：高校学生/教师/用户自建精选副本只取强相关轻量技能；`interactive-teaching`（17 MB）、`micro-course-video`（21 MB）只在索引中给路径，不复制进 09。
- 资源索引 CSV 的路径列头带括号 `库内路径（相对资源库根）`，校验脚本需按 `startswith('库内路径')` 识别；`技能内相对路径` 是相对技能目录，不是库根，不能当库根路径校验。
- 官方文档索引的 `本地文件` 相对 08 分区目录而非库根，校验时先尝试 CSV 所在目录再尝试库根。
- 工作台 `manifest.json` 中 `suggestions[].target` 引用随包 Skill 用 `{type:"skill", name:"<name>"}`，不要写 `id`；无预装资源时不要写引用外部 `plugin id` 的推荐项。模板 JSON 写完全部 `ConvertFrom-Json` 校验。