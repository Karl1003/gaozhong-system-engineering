# B 站课程笔记 · 开源项目借鉴清单（2026-12-20）

> 用途：给 `bilibili-course-notes` 找可直接借鉴的开源实现。原则：先借方法与结构，不盲目引入重依赖；复制代码前先核对该仓库许可证。

| 优先级 | 项目 | Stars | 可借鉴点 | 与本 skill 的关系 |
| --- | --- | ---: | --- | --- |
| P0 | [mizorewww/course2md](https://github.com/mizorewww/course2md) | 584 | 字幕优先、无字幕再语音识别；把「字幕段落 + 对应画面截图」放在一起，输出 Markdown/HTML；支持断点与 JSON 进度 | 本 skill 已采用「字幕优先 + 抽帧 + 图文并排」结构；下一步可借「按画面变化抓帧 + 段落对齐」 |
| P0 | [asdhabdua/bilibili-video-notes-skill](https://github.com/asdhabdua/bilibili-video-notes-skill) | 62 | B 站网课全流程：AI 字幕、全覆盖抽帧、OCR + 感知哈希去重、AI 视觉打分精选关键帧、提取题目关键内容 | 本 skill 当前是「按时间点抽帧」；下一步可借「感知哈希去重 + 画面质量筛选 + OCR 辅助收题」 |
| P0 | [le876/bilibili-obsidian-notes](https://github.com/le876/bilibili-obsidian-notes) | 10 | Codex skill：字幕下载、关键帧截图、公式修正、补充解释、Obsidian 笔记；MIT | 可借「公式修正/补充解释」的校对顺序；与本 skill 的「转写纠错表」互补 |
| P0 | [lcx03876-hue/bili-learn](https://github.com/lcx03876-hue/bili-learn) | 3 | 不下载视频、不跑 ASR，直接取 B 站官方 AI 字幕；板书按画面变化抓帧、按在场时长挑关键帧；读图前算额度 | 本 skill 已加入 B 站官方/AI 字幕接口；下一步可借「画面变化/在场时长挑帧」和「先估图片/视觉预算」 |
| P1 | [KIRVO-REPORTING/video-to-notes](https://github.com/KIRVO-REPORTING/video-to-notes) | 118 | 本地优先 CLI；字幕 → Whisper 兜底；带时间戳摘要；Notion/Obsidian 导出；Codex skill；MIT | 借鉴其技能流程与「裸 URL 即视为完整请求」的入口；本地 Whisper 当前未装，保留为可选后续 |
| P1 | [DFameMaster/bilibili-transcript](https://github.com/DFameMaster/bilibili-transcript) | 52 | 单视频/分 P 字幕提取、多格式导出、字幕搜索定位 | 下一步可给脚本补「分 P/合集」与「字幕按关键词搜索」 |
| P1 | [anneheartrecord/florilegium](https://github.com/anneheartrecord/florilegium) | 35 | 不绑定运行时的本地 agent 工作流：字幕或本地 Whisper → 可读 Obsidian 笔记 | 借鉴其「agent workflow 说明 + 本地优先」写法，不绑定某一家模型 |
| P1 | [HanshuoZhu/BiliScribe-Audio](https://github.com/HanshuoZhu/BiliScribe-Audio) | 1 | Codex skill：从 B 站字幕与语音逐字稿产出「可溯源学习笔记」 | 借鉴其 source-traceable 口径，对应本 skill 的「纠错表必须写依据」 |
| P1 | [PathGao/MoonDigest](https://github.com/PathGao/MoonDigest) | 350 | 浏览器扩展：B 站/YouTube 字幕、AI 摘要、收藏夹分拣、Markdown/Obsidian 导出 | 借鉴其「收藏夹 → 课程待学队列 → 笔记」的入口设计；本 skill 先不做扩展 |
| P2 | [SocialSisterYi/bilibili-API-collect](https://github.com/SocialSisterYi/bilibili-API-collect) / [BACNext/BACNext](https://github.com/BACNext/BACNext) | 20k / 209 | B 站 API 字段与字幕/player 接口参考 | 仅查接口字段；原仓库已归档，优先看仍维护的复刻/新版 |
| P2 | [JimmyLv/BibiGPT-v1](https://github.com/JimmyLv/BibiGPT-v1) | 6.3k | 音视频 AI 总结/问答/学习内容产品化 | 只作产品形态参考，不引入其云端账号与 SaaS 链路 |

## 当前已采用与暂不采用

**已采用**
- 字幕优先（B 站官方/AI 字幕接口 + yt-dlp 字幕）、无字幕才下载音频。
- **course2md CLI 作为默认「自动截图 + 语稿对齐」引擎**（2026-12-20 接入）：`scripts/course2md_align.py` 把逐字稿转 SRT，以 `--transcript-source subtitle --no-llm --formats md,html,json --lang zh-Hans` 本地离线运行，输出 `course2md\note\course.md` + `frames\`，并把 `file:///` 绝对路径改写为相对路径。二进制白名单：`本地AGENTS\工具\course2md\course2md.exe`（v3.0.3，MIT，见 `SOURCE.txt`）。
- 按时间点手动抽帧（`make_frames.py`）保留为兜底与定点补帧。
- 转写纠错表 + 截图证据优先。

**暂不采用（避免过重或超边界）**
- course2md 的云端 ASR 模型（`--transcript-source asr` 默认路径需 llama-server；本机未装）与 LLM 校对/摘要（需自配 AI 服务地址）；脚本默认 `--no-llm`，仅在显式 `--llm` 且已配好时启用。
- Rust 桌面端/完整 GUI（course2md GUI、course2md-learning）。
- 浏览器扩展与收藏夹同步（MoonDigest）。
- 云端 SaaS/账号绑定（BibiGPT）。
- 本地 Whisper 模型安装与推理（当前环境未装，且音频转写已有 `analyze_audio` 路径；后续确有离线需求再评估）。

## 开源 5 项目同题试跑（2026-12-20，BV1MQ17zhESX 主动运输 52 分钟）

试跑报告在素材目录 `_素材\20261220-生物必修一-主动运输\_开源试跑\`（`综合对比.md` 与各项目 `report.md`）。结论：只有 course2md 跑通（字幕 sidecar 路径，141 s、¥0、32 张全屏截图、例1–例8 题干页全在），定位为「自动截图 + 语稿对齐 + 多格式导出」引擎；其余 4 个项目均只部分跑通（依赖官方字幕/视觉 API key/Whisper 模型下载），不纳入正式流程。

## 本 skill 实测结论（2026-12-20，BV1MQ17zhESX 主动运输 52 分钟）

- B 站 `player/v2` 返回 `subtitles=[]`，该视频无官方/AI 字幕；走“下载音频 → `analyze_audio` → 飞书妙记逐字稿 → course2md 自动截图对齐 + 手动补帧”链路成功。
- `course2md_align.py` 回归（同一素材）：69 条逐字稿 → SRT，course2md 退出 0，32 张截图 / 59 段正文 / 33 处 `file:///` 全部改写为相对路径 / 0 张缺图 / 例1–例8 题干页（slide_0015–0019、0029–0031）全含；基线 `20261220-生物必修一-主动运输-课堂整理.md` 未改动。
- course2md 不产出答案、解析、易错点、纠错表，这些仍由第 4、5 步完成；`course2md\note\course.md` 只是对齐底稿。
- `--video` 路径已修复为“下载视频合并流后抽音频”，避免重复下载音频。

## 下一轮可选增强

> 2026-12-21 起的使用优先级、验收口径与暂不做清单见 `references/roadmap-20261221.md`。

1. 把整理稿里的例题截图（slide 编号）与例题解析自动建立映射表（仍由人工核对题面）。
2. 例题截图 OCR 后进入转写纠错表，与题干文本互证。
3. 分 P/合集批量采集。
4. ~~字幕段落与截图按时间区间自动配对，输出「图随文走」的 Obsidian 版式~~（已由 course2md 实现，见 `course2md\note\course.md`）。