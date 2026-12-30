---
name: bilibili-course-notes
description: 在 B 站上指定课程：采集视频元数据、字幕或音频，转写并按转写纠错检查表逐项校对；用 course2md 对本地视频自动截图并与语稿逐段对齐（本地离线、无需 LLM），按时间点手动抽帧（make_frames.py）作兜底，输出含转写纠错表、例题截图与待核项的结构化课堂整理；再转化知识包并做针对性消化吸收（absorption.json、样本库），归档到课堂语稿目录并供学业工作台复用。用户说「上这节课」「整理这个 B 站视频」「看这个课程并做笔记」「把视频里的题目收下来」时使用。
---

# B 站课程 · 课堂笔记采集与整理

## 适用输入

- B 站视频 URL 或 BV 号（必填）。
- 学科 + 课题（可选；未给时从视频标题推断，推断不确定就在文件名里保留「待定」并问一次）。
- 是否需要截图收题/图表（默认：正文出现题目、公式推导、实验图、板书时自动截图）。

默认输出目录：

- 整理稿（最终交付）：`E:\高中系统工程\数据收集\学科知识采集\课堂语稿\YYYYMMDD-学科-课题-课堂整理.md`
- 素材：`E:\高中系统工程\数据收集\学科知识采集\课堂语稿\_素材\YYYYMMDD-学科-课题\`
  - `course2md\note\`：course2md 对齐稿（`course.md` + `frames\slide_*.jpg`，默认自动截图线）
  - `course2md\raw\`：course2md 原始输出（`exports\structured.json`、`course.html`、`course.zip` 等，不改）
  - `course2md\work\`：工作副本（同名 `.mp4` 硬链接 + 同名 `.srt`）
  - `course2md\run.json` / `run.log`：本次运行记录（路径、命令、退出码、时长、链接改写数）
  - `frames\`：手动按时间点抽的帧（`make_frames.py` 兜底产物）
- 命名沿用 `课堂语稿\README.md` 的 `YYYYMMDD-学科-课题-课堂整理.md`；不覆盖已有同名文件，先查重再决定加序号或日期时间。

## 输入预处理：语音/口语转规则

用户的语音输入常带同音错词（如「法意城市／依法成事」=「法依程式」，「工程工工程化」=「工程化」）。先按上下文校正再执行，原词与校正都留痕；用户当场自我更正的，以最后一次为准。

语音里夹带的长期口径、禁令、偏好，按 `数据收集\_数据总管\规则库\README.md` 六步处理：留原话 → 校口误 → 拆原子指令 → 分类查重 → 定落点与校验 → 跑 `voice_rules.py check --run` 并 `render`。一次性任务（「继续」「接着处理」）只执行，不进规则库；规则不停留在对话里。

## 工作流程

### 0. 一条链接自动入队（流水线，优先）

拿到单条 B 站分享链接（它可能隶属订阅合集，也可能是多 P 系列）时，先跑统一流水线，不再手工拆课次：

```powershell
cd E:\高中系统工程\数据收集\学科知识采集\课堂语稿\_合集
python 资源线流水线.py "<URL或BV>" --mode intake          # 只登记：展开合集/多P系列 + 刷新处理计划 + 写样本库
python 资源线流水线.py "<URL或BV>" --mode run --page 1    # 机器全流程：查重→采集→ASR→course2md→生成 AI 任务单
```

- **合集/系列展开**：有 `ugc_season` 生成 `season-<id>.json/.md`；无订阅合集但多 P 生成 `series-<BV>.json/.md`；单 P 只登记样本。
- **查重与状态**：样本库 `样本库.json`、队列 `处理计划.json`、运行状态 `流水线状态.json`；同一 BV 不重复采集。
- **无字幕自动转写**：`lark-cli drive +upload`（在素材目录内用相对文件名）→ `minutes +upload --file-token` → `minutes +detail --wait-ready --transcript --output-dir <素材>\notes\minutes\<token>`；把 `transcript.txt` 转成 `@说话人 N MM:SS` 块写到 `素材\notes\<token>\unified_transcript.md`，再跑 `course2md_align.py`。
- **机器步骤止于 `awaiting_ai`**：`素材\pipeline_job.json` 是给 AI 的任务单。AI 按本文件第 4—7 步完成整理稿、知识包、`absorption.json`、索引与校验；内容理解不外包给规则脚本，也不谎称已自动合成。
- 多 P 系列按「系列地图（`series-*.md`）＋逐 P 处理/按主题吸收」推进，不把 200P 硬合并成一节课；单个 P 的素材独立成目录，日期-学科-标题用页面 part 名。
- 英文原声（如 3Blue1Brown）：ASR 得英文逐字稿，整理稿用中文转述并保留英文术语/原句锚点，不冒充中文原话。

### 1. 建素材目录并采集

```powershell
cd E:\高中系统工程
python 本地AGENTS\.skills\bilibili-course-notes\scripts\bili_collect.py "<URL或BV号>" --out "数据收集\学科知识采集\课堂语稿\_素材\YYYYMMDD-学科-课题" --video
```

- 脚本先用 `yt-dlp` 读元数据；依次尝试 B 站官方/官方 AI 字幕接口、`yt-dlp` 中文字幕；都拿不到时才下载 `audio.m4a`；`--video` 下载视频供截图（`course2md` 需要本地视频）。
- 产物可能是 `transcript.official.txt`（官方/AI 字幕，带时间戳）或 `transcript.subtitle.txt`（yt-dlp 字幕）；无字幕时产物是 `audio.m4a`。
- 需要登录才可访问的视频可加 `--cookies-from-browser edge`（或 `chrome`），仅在用户授权使用本机浏览器会话时加；不导出、不保存 Cookie。
- 没有字幕不能硬编语稿。

### 2. 得到逐字语稿

- **有字幕**：读取 `transcript.official.txt` 或 `transcript.subtitle.txt`；官方 AI 字幕也可能有错，直接进入第 4 步校对。
- **无字幕**：先确认这是用户明确要求的课堂笔记任务，再用 `FileBatchUpload` 把 `audio.m4a` 上传为云端 URL，然后调用 `analyze_audio`（参数 `audio_uri` 传该 URL；它只接受云端 URI/URL，不接受本地路径，且会创建妙记并通知用户）。
- `analyze_audio` 返回 `docUrl`/`docToken` 后，`docs +fetch --doc <docUrl> --doc-format markdown` 得到的是智能纪要正文，里面通常只有 `<vc-transcribe-tab vc-node-id="...">` 占位，不是完整逐字稿；需要提取 `vc-node-id` 作为 `note_id`，再查 `lark-cli note +detail --note-id <note_id>`：
  - `note_display_type=unified`：`lark-cli note +transcript --note-id <note_id> --overwrite`，把生成的 `unified_transcript.md` 保存/移动到素材目录，作为 `transcript.raw.md`（或保留在 `notes\<id>\unified_transcript.md`，第 3 步脚本会自动找）。
  - `note_display_type=normal`：用返回的 `verbatim_doc_token` 调 `lark-cli docs +fetch --doc <verbatim_doc_token> --doc-format markdown`。
  - 纪要正文另存 `transcript.summary.json`（可保留 `docUrl` 与 `docToken`），完整逐字稿用于转写纠错与对齐定位。
- 若当前环境没有可用音频转写工具：把视频信息和 `audio.m4a` 位置告诉用户，停止在「已采集音频、待转写」，**不凭标题或常识编造课堂内容**。

### 3. 自动截图 + 语稿对齐（默认：course2md）

```powershell
cd E:\高中系统工程
python 本地AGENTS\.skills\bilibili-course-notes\scripts\course2md_align.py "数据收集\学科知识采集\课堂语稿\_素材\YYYYMMDD-学科-课题"
```

脚本做四件事（只写 `<素材>\course2md\`，不碰素材根 `video.mp4`、`audio.m4a`、`notes\`、`frames\` 和 `课堂语稿\*.md`）：

1. **逐字稿 → SRT**：按顺序自动找 `transcript.raw.md` → `unified_transcript.md` → `notes\*\unified_transcript.md` → `transcript.official.txt` → `transcript.subtitle.txt`；解析 `@说话人 N  MM:SS` 块或 `[HH:MM:SS] 文本` 行，生成 `work\<素材名>.srt`（末条结束时间取 `00-元数据.json` 的 `duration_seconds`，缺则 ffprobe，再缺则末条 +1s）。
2. **准备本地视频**：把 `video.mp4` 硬链接为 `work\<素材名>.mp4`（同名 SRT 即 course2md 的 subtitle sidecar；跨卷/无权限时自动改为复制）。
3. **调用 course2md CLI**（本地离线，不配 LLM/ASR 也能跑）：
   `course2md.exe "<work>\<素材名>.mp4" -o "<素材>\course2md\raw" --transcript-source subtitle --no-llm --no-summarize --no-llm-hint --formats md,html,json --lang zh-Hans`
   - 输出在 `raw\local\<hash>\`：`course.md`（`## [MM:SS]` 时间点标题 + 每张截图 + 对齐的转写段落）、`frames\slide_0001.jpg…`（按画面变化自动截的全屏截图）、`exports\structured.json`、`exports\course.html`、`exports\course.zip`、`document.json`、`manifest.json`、`timeline.jsonl`。
4. **后处理 → 交付对齐稿**：把 `course.md` 里的 `file:///…` 机器绝对路径（含 `%E9…` 百分号编码和 `#t=秒` 锚点）改写为相对 `note\course.md` 的路径（`../../video.mp4`、`../../video.mp4#t=10`），正文 `frames/slide_*.jpg` 相对引用原样保留；`note\frames\` 是截图副本，`raw\` 原样留存不覆盖。改写数、缺失截图数、`status`、`exit_code`、耗时写入 `run.json`。

**参数**

- `--llm`：仅在 course2md 已配好 LLM 服务时使用（会改传 `--llm --llm-vision --summarize`）；默认不传，固定 `--no-llm --no-summarize --no-llm-hint`。
- `--similarity` / `--cooldown` / `--sample-interval` / `--no-resume`：透传给 course2md（截图密度、最短间隔、采样间隔、是否续跑）。
- `--video` / `--transcript` / `--out` / `--course2md` / `--stem` / `--lang` / `--formats` / `--timeout`。

**依赖与查找顺序**

- course2md CLI：`--course2md <路径>` → 环境变量 `COURSE2MD_BIN` → `PATH`（`course2md` / `course2md.exe` / `course2md-windows-x86_64.exe`）→ 白名单
  1. `<项目根>\本地AGENTS\工具\course2md\course2md.exe`（首选，v3.0.3，MIT，来源与 SHA-256 见同目录 `SOURCE.txt`）
  2. `<项目根>\本地AGENTS\工具\course2md\course2md-windows-x86_64.exe`
  3. `<工具根>\course2md\course2md.exe`、`<工具根>\course2md\course2md-windows-x86_64.exe`（工具根＝环境变量 `TOOLS_ROOT` → Python 安装目录上一级 → `%SystemDrive%\Tools`）
  - 没有可执行文件时脚本**不抽帧**，打印白名单位置、GitHub releases 下载地址与手动抽帧回退命令，退出码 2；`.gitignore` 含 `*.exe`，二进制不入库，换机需按 `SOURCE.txt` 重新放置。
- 运行期：Windows x86_64；`ffprobe` 可选（仅当 `00-元数据.json` 无时长时才用；查 `PATH` 或 `<工具根>\ffmpeg\bin\ffprobe.exe`）；无需 ffmpeg 转码、无需转写模型、无需任何 API key。
- 退出码：`0` 成功；`1` course2md 运行或后处理失败（看 `run.log` 末尾；若日志含 `memory allocation` 即本机提交内存不足，关占内存程序后原样重跑即可续跑）；`2` 未找到 course2md CLI；`3` 缺视频 / 缺逐字稿 / 逐字稿无时间戳。`status` 为 `success` / `failed` / `blocked`。

**产出边界（重要）**

- 不配 LLM 时，`note\course.md` 是**对齐底稿**：自动截图（画面变化触发的全屏截图）+ 未纠错的逐字转写段落（错字原样保留，如「宇包吞包吐」）+ 时间点锚点 + 结构化 JSON/HTML。
- **没有**：例题/题干切分、答案、逐项解析、易错点清单、转写纠错表、知识点归纳、待核项。这些**必须**继续做第 4、5 步，写进 `课堂整理.md`；不要把 `note\course.md` 当最终交付稿，也不要把它整篇搬进整理稿。
- 自动截图的覆盖由画面变化决定：可能漏掉短暂闪现的题面，也可能截到无关页；例题/图表/板书以 `Read` 看图核对为准，缺的用下面的手动抽帧补齐。

**兜底：手动按时间点抽帧（`make_frames.py`）**

- 何时用：① 没有 course2md CLI 或 CLI 报错且不需要等修复；② 素材缺视频（如只有音频）而环境里另有可播放的视频；③ 自动截图漏了例题题面、需要更高清/定点画面；④ 想给某张图起中文标签。
- 命令：

```powershell
python 本地AGENTS\.skills\bilibili-course-notes\scripts\make_frames.py "<素材目录>\video.mp4" --out "<素材目录>\frames" --at "00:15:30=例题1题干" --at "00:48:10=载体与通道对比表"
```

- 也可用 `--times-file` 读取每行 `HH:MM:SS|标签` 的文本；产物 `NN-HH-MM-SS-标签.jpg` + `frames\index.md/json`，与 `course2md\note\frames\` 互不覆盖。
- 通读语稿，在例题/题干/选项、重要图示、实验装置、公式推导、板书总结处记时间点；时间点可先从 `note\course.md` 的 `## [MM:SS]` 标题或 `work\*.srt` 查。
- 用 `Read` 查看每张截图，逐题核对题干、选项、图表标注；**截图里的文字优先于语音转写**。
- 若视频无法下载（付费、权限、地区限制），改用当前环境可用的浏览器操作打开原视频，在对应时间点截图保存到 `frames\`；仍无法取得时标 `[待核：画面未取证]`。
- 整理稿中只嵌入与正文相关的关键截图，不堆无关画面。

### 4. 按转写纠错检查表校对

**必须完整阅读并执行** `references/transcript-error-check.md`。

最低要求：

- 通读后做两遍校对：先抓错词，再按「学科术语、概念归属、专名与题源、数字与符号、否定与问法」五类逐项核对。`note\course.md` 是未纠错底稿，逐字转写错误要在这里改掉，不要把 `note\course.md` 直接当正文交付。
- 有原始题面/教材出处时，用 `general_search` 或本地资料卡/资料库核对；例题题干以截图（`note\frames\slide_*.jpg` 或 `frames\*.jpg`）为准，不把转写当作定稿。
- 关键概念若转写与学科结论相反（例如把通道蛋白写成「结合并改变构象」），按教材口径修正，并在纠错表标明「原转写/讲解口误」；不要把明显错误照抄进笔记。
- 整理稿末尾必须附 **转写纠错表**（至少：原转写｜修正｜依据｜类型），无法确认的标 `[待核]`。

### 5. 写课堂整理稿

建议结构（可按学科调整，不机械照抄）：

1. 标题与元信息（日期、来源 URL/BV、UP 主、时长、整理口径）。
2. 本课主线（3—6 条）。
3. 知识点正文（定义、分类、条件、公式、图示）。
4. 对比表或流程（适合选择性必修/概念辨析的内容）。
5. 课堂例题：题干、截图、答案、解析、易错选项。
6. 易错点清单。
7. 转写纠错表。
8. 截图索引（相对路径）。
9. 与现有资料卡 / 工作台复用说明。
10. 待核与边界。

写作要求：保留老师讲解顺序与有效比喻；术语、符号、公式规范；截图用相对路径引用（`course2md\note\frames\` 或 `frames\` 二选一，按实际用的图写），例如：

```markdown
![例题1题干](_素材/20261220-生物必修一-主动运输/course2md/note/frames/slide_0015.jpg)
```

### 6. 知识转化与接入（必做）

**必须完整阅读并执行** `references/knowledge-export.md`。课堂整理稿不是终点，每节课都要产出可被其他线/板块调用的结构化知识包：

1. **例题图像**：把例题题面裁成独立图片，放 `学业工作台\料\知识资产\例题图像\YYYYMMDD-学科-课题\`，配 `例题图像索引.md/json`（编号、例号、题目、知识点、时间点、原抽帧、状态）。
2. **表格数据**：把整理稿中的对比表/分类表转成 `tables.json`（`id/title/columns/rows/source_anchor`）并在 `README.md` 保留人读表格。
3. **概念与规则**：把定义、判定顺序、解题模板、易错点转成 `concepts.json`，每条带 `id/title/summary/rules/pitfalls/source_anchor/related_examples`。
4. **题型识别与解题步骤卡**：按“一题型/一考点一张卡”生成 `methods.json`，不按单题建卡；每卡必须有 `recognition`（keywords/force_pattern/decision_rule/distinguish_from）、`steps`（order/action/key_point）、`decision_points`、`pitfalls`、`related_concepts`、`related_examples`、`source_anchor`、`step_origin`（`teacher_explicit` 讲师逐条明示 / `teacher_guided` 讲师给方程式或口诀但未列步骤 / `assistant_distilled` 助手由例题提炼）。**凡 `step_origin` 非 `teacher_explicit` 的学科方法卡，必须同时进入 `学业工作台\料\知识资产\解题步骤提炼\`**：在 `提炼库.json` 追加该题型族 v1（候选号 `SD-*`、C/B 置信度、不确定性清单），方法卡加 `distillation` 标记；讲师未明示时不得写成 `teacher_explicit`。跨包题面信号导航写入 `课堂知识包\方法卡索引.md`，并在对应行标 `〔待复核 C/B〕`。
5. **例题索引**：生成 `examples.json`，关联题面图、答案、知识点 id、方法卡 `method_ids`/`method_role`（核心/变式/反例）和整理稿锚点；题面以截图为准，答案以课堂核对结果为准；同型题共用方法卡，不复制步骤卡。
6. **包入口**：在 `学业工作台\料\知识资产\课堂知识包\YYYYMMDD-学科-课题\` 写 `README.md` 与 `manifest.json`（`schema=course-knowledge-pack/v1`，计数与实际一致，`files.methods` 指向 `methods.json`），登记到 `知识资产索引.md`。
   - **白板/黑板/PPT 手写必转文字**：视频里出现白板、黑板、手写板书或 PPT 提纲，必须逐字转成 `白板板书.md` 放知识包（原貌代码块＋结构化文字版＋对应概念/表 id），并在 `manifest.files.board_notes` 指向它；不能只在整理稿嵌一张截图了事。整理稿正文同步引用该文字版。
7. **单题精讲与演示（可选）**：做题方法论统一口径见 `references/problem-solving-methodology.md`（问题表征 × 搜索控制 × 图式迁移；三层结构 × 七个工作面 × 双循环；长题干先分有用/隐含/无关/待核，方法必须写适用条件与失效条件）。用户要求对某道题详细分析或数形结合演示时，按 `references/problem-to-demo.md` 执行（先判方法族，再走七步法；同族训练见 `学业工作台\料\知识资产\解题步骤提炼\多题训练-动态平衡五题.md`，跨科训练见 `多题训练-跨学科七题与方法变体.md`）：在既有 `EX-* / MS-* / KP-*` 上生成 `<题名>-例题精讲.md` 或 `<题名>-数形结合演示.html`（文件名不带编号；标题与正文去掉题目无关称号；数值用 `sinα` 等带名符号与根号精确式；演示按解题步骤逐步推进且无元素重叠）；回写 `manifest.files.digest / files.demo`、`examples.json.digest_ref / demo_ref` 与 `README.md`，保持题目—方法—概念—精讲—演示互链。演示默认本地单文件 HTML，不自动部署。
8. **文本类题目处理（语文/英语）**：现代文、文学类、文言文、古诗、阅读理解、七选五、语法填空、读后续写等，按 `references/text-response.md`：先定文体/结构，再选答题视角，回文定位，最后套模板；语文三点式（结论→依据→作用/原因），英语（定位→同义替换→排除干扰）；文学类防“无证据象征拔高”，文言文抓断句/翻译采分点，七选五看代词/复现/逻辑，语法填空先句法后词法，读后续写首句是硬约束。模板是脚手架，视角错则三点全偏。
9. **六科题型路由**：拿到题先判“学科—题型—子型”，再调用针对性动作；速查见 `references/question-type-routing.md`，完整表见 `学业工作台\料\知识资产\解题步骤提炼\六科题型针对性应对.md`。题型没判清不套模板；错题按“题型没识别/表征错/方法错/表达错”四类归因。
10. **接入边界**：知识包状态先记 `converted` 或 `pending_intake`；需要进学业工作台内容卡/题库时另走 `content-intake`，不在课堂流程里直接改 `content\knowledge\boards` 或 `content\quiz`。

### 7. 消化与吸收（必做，接在知识包校验后）

**必须完整阅读并执行** `references/digest-and-absorption.md`。转化不等于吸收，每节课要产出「这节课给系统增加了什么、怎么用」：

1. **先定吸收画像**：学科基座 × 课程类型 × 来源形态（单课 / 多P系列 / 订阅合集 / 科普动画 / 方法分享 / 拔高专题）。
2. **写 `absorption.json`**（放知识包目录，schema `course-absorption/v1`）：`digest`（一句话主张、结构、适用边界、未决问题）、`connections`（先修、后续钩子、跨科迁移）、`absorb_targets`（概念卡/方法卡/表/例题/图谱/学习行动/直觉卡/缺口，每个写明去向与真实 refs）、`study_actions`（候选动作，不写台账）、`self_test`（3—5 道检索题，答案回链整理稿）、`transfer_tasks`、`conflicts_or_gaps`、`sample`。
3. **按类型选吸收通道**：概念课进概念卡与判定表；模型/方法课进方法卡（老师给步骤照记，没给则由同型例题提炼）；刷题课只挂卡并进 Markdown 习题库；梳理课出总表/图谱；实验课进实验流程卡；科普/直觉类（如 3Blue1Brown）进「直觉卡 + 可视化解释 + 课内锚点」，不硬套解题卡；学习方法类进学习行动卡；英语构词/词汇类进规则卡 + 构词网络表 + 例词表 + 应用任务；拔高/强基单列难度层；多P/订阅合集先出系列地图，再按主题吸收。
4. **回写与登记**：知识包 `README.md` 加「消化与吸收」段；`manifest.files.absorption` 指向 `absorption.json`；`_合集\样本库.md/json` 新增一条样本（类型、样本价值、流程调整）；更新知识资产索引与课堂语稿 README 状态。
5. **样本反哺**：同类新样本累计 ≥3 条或出现旧流程无法处理的形态时，更新 `合集处理总计划.md` 与吸收矩阵；旧样本不删。
6. **边界**：吸收不编造视频外结论；推断标 `assistant_distilled`；不写 `study-backfill` 学习台账，不改 `content/`。
7. **解题步骤复核（与写方法卡同步）**：未明示步骤的卡入 `知识资产\解题步骤提炼\提炼库.json`（规则见该目录 README）。后续同题型族再遇 ≥2 道新题或同合集下一课出现同类题时：追加 v2（不改 v1）→ `step_distill.py --diff` 摆出两版差异 → 按触发条件/步骤骨架/判定点/易错/证据覆盖/结论逐项比较 → `--promote` 写回方法卡。只有比较后才算定稿；新课时仍可先用当前版。收尾跑 `python scripts\step_distill.py --check`。

### 8. 归档与交付

- 整理稿落在 `课堂语稿\`，素材放在 `课堂语稿\_素材\...`；`course2md\` 是对齐底稿与原始输出，留在素材目录内，不入 README 索引表。
- 更新 `数据收集\学科知识采集\课堂语稿\README.md` 的索引表（日期、学科、课题、文件、状态）；更新 `_合集\样本库.md/json`。
- 如内容与现有 `KJ-*` 资料卡相关，在整理稿里写关联卡号，不改原卡正文。
- 交付给用户时说明：整理稿路径、截图数量与来源（course2md 自动 / 手动补帧）、知识包与例题图像、题型方法卡数量、**消化吸收结论（一句话主张、吸收去向、自测/迁移）**、样本库新增、主要纠错、待核项；用 `present_files` 交付整理稿与知识包入口（含 `absorption.json`）。
- 不在未经用户要求时自动写入 `study-backfill` 学习台账、不改产品源码、不生成上线包。

## 红线

- 不绕过登录/付费/权限；不批量转载视频；不把整段视频搬进知识库，只保留课堂整理所需素材。
- 不编造未出现的字幕、题目、选项或老师原话；看不到、听不清、无法核对的写 `[待核]`。
- 不把转写错误直接带进笔记；不改老师比喻的原意，只做规范化表达。
- 现有 `课堂整理.md` 基线稿只读：重跑 `course2md_align.py` 不改写、不覆盖已交付的整理稿。
- 课堂笔记是复习参考，不替代教材、课标与已有资料卡的判据口径。

## 参考

- 当前总览与数据台账（2026-12-23）：`references/workflow-overview-20261223.md`
- 单题精讲与演示、语文/英语文本题处理：`references/problem-to-demo.md`、`references/text-response.md`
- 六科题型路由速查：`references/question-type-routing.md`（完整表在 `学业工作台\料\知识资产\解题步骤提炼\六科题型针对性应对.md`）
- 转写纠错五类检查表与证据优先级：`references/transcript-error-check.md`
- 开源项目借鉴与对比：`references/open-source-options.md`
- 课堂知识转化与接入规范：`references/knowledge-export.md`
- 针对性消化与吸收规范（absorption.json 与样本库）：`references/digest-and-absorption.md`
- course2md 使用路线图（2026-12-21，历史版；当前见 `references/workflow-overview-20261223.md`）：`references/roadmap-20261221.md`
- course2md 二进制来源与校验：`E:\高中系统工程\本地AGENTS\工具\course2md\SOURCE.txt`
- 课堂语稿目录规范：`E:\高中系统工程\数据收集\学科知识采集\课堂语稿\README.md`
- 现有资料卡交叉核对：`数据收集\学科知识采集\资料卡\`；相关 `KJ-*` 卡只读。