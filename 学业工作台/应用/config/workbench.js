/* 守中致通 · 学业工作台 · 自动生成，勿手改
   源：config/workbench.json + VERSION
   生成：scripts/build-config.ps1
*/
window.WORKBENCH =
{
  "schema": "workbench/v2",
  "product": {
    "name": "学业工作台",
    "displayName": "守中致通",
    "nameEn": "Centered Flow",
    "shortName": "守中致通",
    "version": "4.31.0-M5D101",
    "stage": "v4.31-tri-runtime-systems",
    "updated": "2026-12-19",
    "description": "守中致通（学业工作台）：一个总装面 + 三位能力域：解行相应（总台 + 六科 + 专题）、巧传成范（工具 + 悬浮窗）、法依程式（建设区 + 三桥）；按逻辑链组织；V4.3 起文字优先、图片按需、逻辑地图不放图；V4.4 统一右下操作坞、页内助手与上下文取用，并补齐成套编排动效；V4.5 落三位一体联动层并把「工程化」列为第七项原则；V4.5.0-M5D74 起自产题库整体隔离（不构建、不判分、不推荐、不进搜索与进度、不回流），隔离件留在 content/quarantine/quiz/；V4.6 起工作流自动化与 Skill 自进化：技能校验/打包、条件触发自动巡检、反馈扫描与受控提案应用；V4.7 起专题 schema v2 并库六科七专题（面/注/深三层、对象档案/矩阵按收益切换），Skill 分产品技能与通用教材处理两层，入口文档压缩为单页导航；V4.8 起手机端与电脑端软件化（PWA 可安装、离线缓存、移动端抽屉导航与安全区适配），并生成静态上线包；4.8.1 起 Service Worker 缓存名持久化到元缓存，重启后仍命中版本缓存，离线按需缓存不预载配图库；4.9 起解行相应合并课本／方法／专题三线为教材章节唯一主轴，方法内联并可在节内开详情抽屉，专题按板块嵌回章节与学科页，不再并列切换分线；4.10 起停止自造题，接入真实题库 1,327 题（2026 湖北高考、思想方法导引例题、教材原题），按来源与学科分片按需加载，练习视图支持 KaTeX 公式、选择判分、思路/解答/反思展开，自产隔离题不回流；4.11 起清理旧案废料与旧口径文档，新增 workspace-upkeep 技能固化归档、上下文压缩与工程现状更新流程；4.12 起并入内容线 20 个有效专题（6 科 507 格、693 缺口、94 槽位）与页内助手 v0.4 本机离线语音增强（保留真实题库口径），资源线 5 个平台技能独立成 platform-resources 包（不属产品路由），实验室与模型工具原型留后续拍板参考；4.13 起 `#progress` 学情页可导入 `study-report.mjs` 生成的周报 JSON（本机键 `sz-assets-study-report-v1`），展示三指标、六科累计与本周 v2 摘要，本机作答与台账复盘分开口径；4.14 起 `#progress` 可一键导出单文件离线学情报告（内联 SVG 图表与学习数据，不联网，可归档/打印）；4.15 起新增本地台账清洗脚本 `clean-ledger.mjs`（只读原始文件，校验学习记录、按同名列合并 CSV/TSV，输出质量报告与隔离件，不自动修复）；4.16 起 `textbook-symbols` 增补只读 OCR/扫描页质量审计 `ocr_audit.py`（按页锚标 PUA/乱码/空页/脚注缺口，输出待人工复核清单，不自动改教材）；4.17 起单根目录与代码优先：E 盘不再并列 -材料/-归档 兄弟根，数据与归档内置为 `数据收集/`、`归档/`，主线/支线总则落 `本地AGENTS/主线与支线.md`，狭义架构功能 100% 用代码呈现、广义产品至少 80% 靠代码；4.18 起合入人机连接线四个 app 补丁——同心圆角、动效与焦点修正、真实设备互联 v1.0、页内助手 v0.5（口述速记直写、序号指代、做题直达），app.js 守 1,339 行基线；4.19 起跨平台接手层：根与各平台入口指针只指向 AGENTS.md 与 接管协议.md，接手卡 JSON 与 接管体检脚本（环境/入口/版本一致/可选构建闸门）让任一智能体平台按同一入口接手；4.20 起 P1 基底第一阶段：设置网格只留两套现役核心（冷光核、苏维埃波），纸/台账/自然/牛皮标记 archived 休眠兼容（旧配置显示归档说明），台账表格与纸阅读局部特征拆入 app-inline.css 复用现役基底令牌，check-bases 六条计数暂不改。；4.21 起考试事实层进内容契约：content/manifest.json 增 examFormat/examContrast/examTables 计数与 examHashes，module-contract 增 subtab.exam、module-ownership 共享 content/exam/**，check-budget 增 exam 分片 300000 B 单片上限；V4 余项：语文 taxonomy 必修下/选必 28 篇标另册默认折叠（保留源），英语逻辑地图补 Welcome Unit（YY-C0，6 节，旧节 id 与编号不变）并同步 9 月课表。4.22 起线路接入层落地：contracts/line-integration.json 声明内容、人机、资源、架构四线入口/界面/闸门/交付包，check-engineering-contract 校验；人机线接入题库筛选/答对答错统计/跳题与搜索学情周报速记必背入口，离线本地朗读（本机音色优先、分段朗读、点读/读选中与当前段落高亮）与双核心深化（冷光、苏维埃波母题）一并合入。4.23 起今日任务按天结算：任务带创建日、跨天未完成归入「以前遗留」可逐项或全部带入今天，任务可编辑且无关联任务点开始改为打开编辑器补关联，开始即计时（startedAt/doneAt）并在今日任务行与「下一件」显示已学分钟。4.24 起复习闭环：到期复习改为可连续队列（记住了/没记住自动下一张、跳过、今天再测不破坏间隔排程），学情间隔文案从复习常量派生；题库结果与知识卡可一键记到速记，右侧栏字面量计数全部改为数据派生。4.25 起今日课表默认开始时间顺延上一节结束（无上一节取当前时段整点/08:00），结束自动 +45 分钟；课表与 planId 对应任务完成状态双向同步。4.26 起新增第八项原则「代码优先（可执行单一源）」：新增 principle-codeification 技能，check-modules 扩为八项机检（当前状态文档版本同源、check-numbers 入闸门、八项清单与 Skill 登记）；工程化管交付复现，代码优先管真相存放。4.27 起题库空状态/筛选无结果提示补充快捷键入口（按 1–6 切换视图、按 ? 查看全部快捷键）。4.29 起三位一体内部架构收进单一源 content/face/engineering-library.json：一外壳加三区各四层，依法成事（法依程式）拆为个人学习治理、工作台建设治理、工程方法库三层；#build 新增只读架构面板与 17 条原则的方法库（来源 web.dev/MDN/NN-g/Atomic Design/martinfowler/12factor，含本工作台落点与验收闸门），按需加载不占入口同步载荷。4.30 起三区内部架构细化到层内模块：11 层补 43 个模块，每层写角色、输入输出、层内闸门与交接，每区写使命、区内流转与区内铁律；#build 架构面板逐层展开，build-face 逐字段校验，仍按需加载不占入口同步载荷。4.31 起把三区升级为三台运行系统：解行相应＝学习运行系统（会话机），巧传成范＝工具执行系统（调用机），依法成事＝治理控制机（双闭环）；单一源增运行协议与每区组件、状态仓、运行回路、一次运行、失败路径和系统不变量，面板先看运行系统再折叠静态分层。",
    "principle": "实用性 / 体系化 / 模块化 / 小型化 / 集成化 / 统一性 / 工程化 / 代码优先"
  },
  "paths": {
    "appRoot": ".",
    "versionFile": "../VERSION",
    "healthFile": "runtime/health.js",
    "configFile": "config/workbench.json"
  },
  "zones": [
    {
      "id": "knowledge",
      "order": 1,
      "name": "知识库",
      "displayName": "解行相应",
      "nameEn": "Learning in Practice",
      "legacyName": "学业知识库",
      "role": "学什么",
      "color": "var(--kb)",
      "colorSoft": "var(--kb-soft)",
      "version": "3.21.11-M5D46",
      "form": "单文件",
      "entry": "../源/知识库/index.html",
      "path": "../源/知识库/index.html",
      "description": "陈述性内容：在工作台内呈现 43 板块 + 六科本科视图（概念/方法/词汇/语法/古文/写作/实验/模型）；每科保留知识板块与课本目录两套分类。",
      "openLabel": "打开解行相应",
      "stats": [
        {
          "label": "本科视图",
          "value": "8"
        },
        {
          "label": "概念卡",
          "value": "1,884"
        },
        {
          "label": "板块",
          "value": "43"
        },
        {
          "label": "术语",
          "value": "656"
        }
      ],
      "statsNote": "总台 16 个区内视图、43 个概念板块；六科本科视图各管一类知识，全部在工作台内路由；工作台 4 模块是学习闭环，不是产品导航。",
      "modules": [
        {
          "name": "学",
          "desc": "概念 / 方法 / 公式 / 模型"
        },
        {
          "name": "背",
          "desc": "必背篇目 / 背诵进度 / 默写自查"
        },
        {
          "name": "查阅",
          "desc": "搜索 / 知识地图 / 知识表 / 术语 / 教材"
        },
        {
          "name": "复盘",
          "desc": "掌握进度 / 缺口 / 计划"
        }
      ],
      "does": [
        "概念卡、方法卡、公式卡、模型解释",
        "必背篇目、考试栏考法与答题格式、配套资源",
        "学科术语、教材正文、知识表"
      ],
      "doesNot": [
        "公式计算、模型画布",
        "质检后台、版本发布"
      ]
    },
    {
      "id": "toolbox",
      "order": 2,
      "name": "工具箱",
      "displayName": "巧传成范",
      "nameEn": "Craft into Form",
      "legacyName": "巧传成范（工具箱）",
      "role": "怎么做",
      "color": "var(--tool)",
      "colorSoft": "var(--tool-soft)",
      "version": "3.21.11-M5D46",
      "form": "本地工具链 + 静态副本",
      "entry": "../工具链/巧传成范/site/index.html",
      "path": "../工具链/巧传成范/site/index.html",
      "desktopEntry": "",
      "desktopEntryType": "",
      "description": "程序性操作：输入、处理、输出、可导出。源在 工具链/巧传成范，外壳在工作台内页，内核同源嵌入。",
      "openLabel": "打开巧传成范",
      "stats": [
        {
          "label": "工具标签",
          "value": "17"
        },
        {
          "label": "功能类",
          "value": "8"
        },
        {
          "label": "公式（只读）",
          "value": "289"
        },
        {
          "label": "模型（只读）",
          "value": "44"
        }
      ],
      "statsNote": "守中致通内 17 个可操作工具；独立巧传成范同步为 17 个工具面板；6 功能类为工作台归类。逻辑与思维归知识库，不列工具；工具卡支持悬浮窗。",
      "modules": [
        {
          "name": "计算",
          "desc": "计算器 / 单位换算 / 公式计算 / 模型画布"
        },
        {
          "name": "学习",
          "desc": "解题台 / 词句镜 / 反应查询"
        },
        {
          "name": "文本",
          "desc": "格式处理 / 文本处理"
        },
        {
          "name": "效率",
          "desc": "待办 / 番茄钟 / 密码 / 记账"
        },
        {
          "name": "AI",
          "desc": "AI 工坊"
        },
        {
          "name": "悬浮",
          "desc": "工具卡悬浮窗 / 置顶小窗"
        }
      ],
      "does": [
        "计算、换算、画布、查询、求解",
        "格式与文本处理",
        "待办、番茄钟、密码、记账、AI 工坊",
        "工具悬浮窗"
      ],
      "doesNot": [
        "定义、推导、题库主数据",
        "工程台账、模型/平台选型"
      ]
    },
    {
      "id": "build",
      "order": 3,
      "name": "建设区",
      "displayName": "法依程式",
      "nameEn": "By the Program",
      "legacyName": "建设区（AI主题全景）",
      "role": "怎么建",
      "color": "var(--build)",
      "colorSoft": "var(--build-soft)",
      "version": "3.21.11-M5D46",
      "form": "本地单页",
      "entry": "../源/建设区/建设区.html",
      "path": "../源/建设区/建设区.html",
      "description": "建设元知识：版本、门禁、风险、决策、资产登记；4 tab（营造/法式/法治/器用）× 3 面板，旧全景作参考层只跳转不内嵌。",
      "openLabel": "打开法依程式",
      "hiddenByDefault": false,
      "stats": [
        {
          "label": "面板",
          "value": "9"
        },
        {
          "label": "建设表",
          "value": "64"
        },
        {
          "label": "已核验表",
          "value": "0"
        },
        {
          "label": "决策关键表",
          "value": "12"
        }
      ],
      "statsNote": "4 tab（营造/法式/法治/器用）× 3 面板；64 表 0 核验；旧 AI 主题全景 7 板块保留为参考层，不再作入口。",
      "modules": [
        {
          "name": "营造",
          "desc": "现状 / 变更 / 验收"
        },
        {
          "name": "法式",
          "desc": "标准 / 参考 / 词典"
        },
        {
          "name": "器用",
          "desc": "工具册 / 模型册 / 数据册"
        }
      ],
      "does": [
        "建设状态、门禁、风险、决策",
        "资产登记：工具 / 模型 / 数据",
        "标准、参考、术语的对照"
      ],
      "doesNot": [
        "学科正文、工具运行",
        "题库主数据、判分"
      ]
    }
  ],
  "today": {
    "greeting": "今天先做这些事",
    "sub": "按自己的节奏安排；可增删改，不设数量上限。做完再从区里加，不把整站摊在首屏。",
    "zoneNote": "三位常显；学习与建设任务合并展示，不再分模式。",
    "tasks": [
      {
        "id": "review",
        "zone": "knowledge",
        "view": "cards",
        "title": "复习一张卡",
        "desc": "从待复习里挑一张，读完对照考试栏。",
        "action": "去复习",
        "minutes": 12
      },
      {
        "id": "recite",
        "zone": "knowledge",
        "title": "背一篇必背",
        "desc": "选一篇必背，读原文、背本篇、再默写自查。",
        "action": "去背诵",
        "minutes": 15
      },
      {
        "id": "calc",
        "zone": "toolbox",
        "title": "算一个结果",
        "desc": "公式计算 / 单位换算 / 番茄钟，选一个。",
        "action": "去计算",
        "minutes": 8
      },
      {
        "id": "gap",
        "zone": "build",
        "title": "处理一条缺口",
        "desc": "从缺口总账挑一条，补证据或标待决。",
        "action": "去处理",
        "minutes": 20
      }
    ]
  },
  "search": {
    "placeholder": "搜索区 / 模块 / 动作",
    "hint": "只搜守中致通入口，不复制区内数据。"
  },
  "links": {
    "readme": "README.md",
    "configDoc": "docs/CONFIG.md",
    "planDoc": "docs/三位合一体与逆熵系统观.md"
  },
  "updated": "2026-12-17"
};
