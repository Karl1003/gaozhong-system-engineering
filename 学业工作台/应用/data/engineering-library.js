window.WB_ENGINEERING_LIBRARY = {
  "schemaVersion": 1,
  "kind": "engineering-library",
  "updated": "2026-12-19",
  "title": "依法成事 · 内部架构与工程方法库",
  "note": "本文件是依法成事（界面雅号：法依程式）的单一内容源：上半部定义一外壳与三位一体各区的内部层级，下半部沉淀从公开课程、规范与工程实践中核过的原则和本工作台案例。原则只作决策依据，不替代闸门实测。",
  "architecture": {
    "shell": {
      "name": "守中致通 · 总装壳",
      "question": "页面怎样装配、状态怎样流转？",
      "owns": [
        "路由与视图注册（router / registry / modules.index）",
        "全局状态与持久化（store / actions）",
        "主题令牌与双基底（config/theme.css / styles/bases.css）",
        "统一操作坞、页内助手、联动层（dock / assistant / tri-rail）"
      ],
      "boundary": "只做装配与共享能力，不放学科正文、工具实现、建设台账。"
    },
    "zones": [
      {
        "id": "knowledge",
        "name": "解行相应",
        "verb": "学",
        "question": "学什么、怎样从看懂走到做对？",
        "layers": [
          {
            "id": "source",
            "name": "内容源层",
            "owns": "content/knowledge、topics、quiz、exam：卡、题、专题与考试事实的唯一正文",
            "handoff": "build-* 读取，不在渲染层改源"
          },
          {
            "id": "projection",
            "name": "索引投影层",
            "owns": "build-data / build-topics / build-quiz 生成 data/*.js 与按需分片",
            "handoff": "只派生不放正文；生成物不手改"
          },
          {
            "id": "view",
            "name": "学习视图层",
            "owns": "knowledge / card / board / topic / practice 视图与答题、标记、筛选",
            "handoff": "只读 ctx 数据；交互结果交给动作层"
          },
          {
            "id": "evidence",
            "name": "学习证据层",
            "owns": "学习记录、错因、复习队列、速记候选",
            "handoff": "只经 append-note / study-backfill / 收件箱回写"
          }
        ]
      },
      {
        "id": "toolbox",
        "name": "巧传成范",
        "verb": "用",
        "question": "用什么工具、按什么流程动手，产出回到哪里？",
        "layers": [
          {
            "id": "catalog",
            "name": "能力目录层",
            "owns": "content/indexes/tool-index.json、config/skills.json：工具与能力 id",
            "handoff": "id 唯一，其他层只引用不复制定义"
          },
          {
            "id": "workflow",
            "name": "编排层",
            "owns": "config/workflows.json：有序 skill 链，步骤只引用能力 id",
            "handoff": "运行只追加工作流运行.jsonl"
          },
          {
            "id": "run",
            "name": "执行视图层",
            "owns": "toolbox 视图、工具内嵌、专题工具边与当前页上下文",
            "handoff": "不直接改内容源"
          },
          {
            "id": "return",
            "name": "产物回收层",
            "owns": "收件箱候选稿、运行回执、待转交登记",
            "handoff": "主线审后并入 content；工具不代写正式位"
          }
        ]
      },
      {
        "id": "governance",
        "name": "法依程式",
        "alias": "依法成事",
        "verb": "依 / 建",
        "question": "个人学习系统按什么目标运转，工作台自身按什么规矩建设？",
        "layers": [
          {
            "id": "learning",
            "name": "个人学习治理",
            "owns": "工程面貌、范围口径、今日任务、周复盘、未完成清单、学习记录",
            "handoff": "只读台账与本地状态；不替用户执行学习任务"
          },
          {
            "id": "engineering",
            "name": "工作台建设治理",
            "owns": "VERSION、contracts、build-dag、21 项闸门、决策台账、交接与重启包",
            "handoff": "改动走「定义→实现→构建→闸门→留痕」"
          },
          {
            "id": "methods",
            "name": "工程方法库",
            "owns": "本文件的原则卡、来源、本工作台案例与学习路径",
            "handoff": "Coder 开工先查原则与案例，再动代码；新经验回写本库"
          }
        ]
      }
    ],
    "loop": [
      "学：解行相应产生学习证据与内容缺口",
      "用：巧传成范按能力目录与工作流执行，产出只落候选稿",
      "依：依法成事用学习治理定优先级，用建设治理过闸门",
      "回：结果回写收件箱、台账与方法库；下一轮从证据继续"
    ]
  },
  "learningPath": [
    {
      "step": "1",
      "title": "HTML 语义与可访问性",
      "source": "MDN · Web standards model / HTML accessibility",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/The_web_standards_model",
      "takeaway": "先写正确语义，再叠 CSS/JS；渐进增强、分层、响应式是底线。"
    },
    {
      "step": "2",
      "title": "CSS 与设计系统",
      "source": "web.dev design system / Atomic Design",
      "url": "https://atomicdesign.bradfrost.com/chapter-2",
      "takeaway": "令牌→基础件→组件→模板→页面逐层组合，组件与业务逻辑分离。"
    },
    {
      "step": "3",
      "title": "可用性与交互走查",
      "source": "NN/g · 10 Usability Heuristics",
      "url": "https://media.nngroup.com/media/articles/attachments/Heuristic_Evaluation_Workbook_-_Nielsen_Norman_Group.pdf",
      "takeaway": "状态可见、识别优于回忆、防错可恢复、一致、极简、帮助就地可见。"
    },
    {
      "step": "4",
      "title": "构建、发布与架构演进",
      "source": "12factor / Martin Fowler",
      "url": "https://martinfowler.com/articles/evo-arch-forward.html",
      "takeaway": "单一源、显式依赖、构建发布分离；用适应度函数和小步迁移守住演进方向。"
    }
  ],
  "principles": [
    {
      "id": "UI-01",
      "domain": "UI",
      "title": "状态可见",
      "source": "NN/g · 10 Usability Heuristics #1",
      "url": "https://media.nngroup.com/media/articles/attachments/Heuristic_Evaluation_Workbook_-_Nielsen_Norman_Group.pdf",
      "rule": "用户在合理时间内知道系统在做什么：加载、空状态、成功、失败都要有明确反馈。",
      "apply": "题库空状态补快捷键提示；工程推进面板标出构建期实测与目录项；工具未入库时如实说「尚未入库」。",
      "gate": "check-render · 走查"
    },
    {
      "id": "UI-02",
      "domain": "UI",
      "title": "识别优于回忆",
      "source": "NN/g · 10 Usability Heuristics #6",
      "url": "https://media.nngroup.com/media/articles/attachments/Heuristic_Evaluation_Workbook_-_Nielsen_Norman_Group.pdf",
      "rule": "把可选项、当前位置和下一步入口摆在眼前，不让用户记住隐藏命令。",
      "apply": "页内三格联动栏直接给「学 / 用 / 依」入口；快捷键小抄与右键菜单就地可查。",
      "gate": "check-actions · check-render"
    },
    {
      "id": "UI-03",
      "domain": "UI",
      "title": "防错与可恢复",
      "source": "NN/g · 10 Usability Heuristics #3 / #5",
      "url": "https://media.nngroup.com/media/articles/attachments/Heuristic_Evaluation_Workbook_-_Nielsen_Norman_Group.pdf",
      "rule": "危险动作先防错，误操作有出口；破坏性操作必须可撤销或先确认。",
      "apply": "页面动作统一走 data-action 扫描；删除类操作不交给渲染层直接执行；任务编辑保留撤销路径。",
      "gate": "check-actions"
    },
    {
      "id": "UI-04",
      "domain": "UI",
      "title": "一致与最少惊讶",
      "source": "NN/g · 10 Usability Heuristics #4 / #8",
      "url": "https://media.nngroup.com/media/articles/attachments/Heuristic_Evaluation_Workbook_-_Nielsen_Norman_Group.pdf",
      "rule": "同一概念用同一名称与控件；不堆无关信息，让主要内容先被看见。",
      "apply": "界面统一用雅号、代码与配置统一用功能名；信息显示按 read.css 规范降噪；同心圆角按「内圆角 = 外圆角 − 边距」计算。",
      "gate": "check-modules 统一性 · check-bases"
    },
    {
      "id": "FE-01",
      "domain": "前端",
      "title": "渐进增强与分层",
      "source": "MDN · The web standards model",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Web_standards/The_web_standards_model",
      "rule": "HTML 保底，CSS 管呈现，JS 只做增强；先保证基本可用，再叠交互。",
      "apply": "本地 file:// 双击可用；新增交互优先 defer 脚本或动态分片；同步载荷设硬上限并只降不升。",
      "gate": "check-payload · check-budget"
    },
    {
      "id": "FE-02",
      "domain": "前端",
      "title": "语义 HTML 优先，ARIA 补缺口",
      "source": "MDN · HTML: a good basis for accessibility",
      "url": "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML",
      "rule": "能用 button、a、heading、details 表达就不要用 div 模拟；键盘可达、焦点可见、动态区域加 aria-live。",
      "apply": "页面转场保留焦点；勾选任务不重播；toast 用语义角色；按钮统一带 aria-label 或可见文字。",
      "gate": "check-motion · check-render"
    },
    {
      "id": "FE-03",
      "domain": "前端",
      "title": "设计令牌单一源",
      "source": "web.dev design system · Atomic Design",
      "url": "https://web.developers.google.cn/articles/how-we-build-webdev-and-use-web-components?hl=zh_tw",
      "rule": "颜色、间距、圆角、动效、字号先落令牌；组件不写裸色值、不各建一套变量。",
      "apply": "令牌只定义在 config/theme.css；module-*.css 裸 hex 必须为 0；双基底只切令牌与局部皮肤。",
      "gate": "check-modules 集成化 / 统一性 · check-contrast"
    },
    {
      "id": "FE-04",
      "domain": "前端",
      "title": "组件有界、组合优先",
      "source": "Atomic Design · chapter 2",
      "url": "https://atomicdesign.bradfrost.com/chapter-2",
      "rule": "小组件只做呈现，页面负责组合与编排；组件不互相抓取内部 DOM 或状态。",
      "apply": "视图模块只暴露 manifest / mount / unmount；跨区联动走 tri-rail 只读注入；模块不以 WB.get 互读状态。",
      "gate": "check-modules 模块化 · check-actions"
    },
    {
      "id": "FE-05",
      "domain": "前端",
      "title": "性能预算按需加载",
      "source": "web.dev · Core Web Vitals / Learn",
      "url": "https://web.developers.google.cn/",
      "rule": "首屏只载当前页必需资源；大块数据按需分片；预算写进契约并机检。",
      "apply": "题库 14 分片按需加载；工程方法库与三桥投影走动态脚本；data.js 体积与解析时间入 check-budget，入口同步脚本入 check-payload。",
      "gate": "check-budget · check-payload"
    },
    {
      "id": "SE-01",
      "domain": "软件工程",
      "title": "单一源与可执行契约",
      "source": "12factor · Codebase / Config",
      "url": "https://www.12factor.net/",
      "rule": "同一事实只存一处，其他层只投影；配置与契约显式化，能机检就不靠记忆。",
      "apply": "content/ 为内容唯一源；契约放 contracts/；check-modules 机检八项原则与版本同源；本轮把三区内部架构与方法库也收进单一 JSON。",
      "gate": "check-generated · check-modules 代码优先"
    },
    {
      "id": "SE-02",
      "domain": "软件工程",
      "title": "构建、发布、运行分离",
      "source": "12factor · Build, release, run",
      "url": "https://www.12factor.net/",
      "rule": "构建只从源生成产物；发布单独打包；运行态不依赖构建过程；三者版本可追溯。",
      "apply": "build-all 按 build-dag 拓扑产出；网页版/发布是独立产物且不入库；本地不自动部署，上线包只在用户明确要求时生成。",
      "gate": "build-all -VerifyIdempotent · check-generated"
    },
    {
      "id": "SE-03",
      "domain": "软件工程",
      "title": "适应度函数守演进",
      "source": "Martin Fowler · Building Evolutionary Architectures",
      "url": "https://martinfowler.com/articles/evo-arch-forward.html",
      "rule": "架构不能靠一次性设计守住；把关键约束写成自动检查，每次小步改动都跑反馈环。",
      "apply": "21 项 check-all、八项原则机检、载荷预算、模块行数上限都是适应度函数；先有基线 PASS，再改一处，再全量跑。",
      "gate": "check-all.ps1 · check-modules"
    },
    {
      "id": "SE-04",
      "domain": "软件工程",
      "title": "扩展、迁移、收缩",
      "source": "Martin Fowler · Parallel Change",
      "url": "https://www.martinfowler.com/bliki/ParallelChange.html",
      "rule": "改接口或结构时先并行支持新旧，再迁移调用方，最后删旧；不要一步替换造成断链。",
      "apply": "旧基底 archived 保留兼容、新核心基底进网格；旧入口给指针；改模块先留回退点，再分批提交。",
      "gate": "check-render · check-bases"
    },
    {
      "id": "SE-05",
      "domain": "软件工程",
      "title": "显式依赖与边界隔离",
      "source": "12factor · Dependencies",
      "url": "https://www.12factor.net/",
      "rule": "依赖写清来源与隔离方式；一个模块只回答一个主问题；不越界改别人的事实源。",
      "apply": "三方库放 vendor/ 并留 LICENSE；模块归属登记 module-ownership；三区桥只声明 carrier/source/gate，数据仍在各自唯一源修改。",
      "gate": "check-modules 工程化 · check-engineering-contract"
    },
    {
      "id": "ENG-01",
      "domain": "工程方法",
      "title": "先问题后工具，先边界后实现",
      "source": "本工程 · 系统工程五步三刀",
      "url": "",
      "rule": "先写清目的、边界、接口与验收，再选工具与写法；答不出「让明天哪件真事更快」就不做。",
      "apply": "新模块先过四问：独立数据、独立验收、学习闭环、关系类型；依法成事面板先给工程面貌，再给三桥与闸门。",
      "gate": "check-engineering-contract"
    },
    {
      "id": "ENG-02",
      "domain": "工程方法",
      "title": "小步闭环，验证先行",
      "source": "本工程 · 闸门驱动",
      "url": "",
      "rule": "每轮只改一个可判定目标；先跑基线，再实现，再构建与全量闸门；未通过不进提交。",
      "apply": "M5D93–M5D97 每次一个主题；本轮先出架构单一源与只读面板，再同步文档与版本，最后构建、闸门、提交。",
      "gate": "build-all · check-all"
    },
    {
      "id": "ENG-03",
      "domain": "工程方法",
      "title": "经验回写方法库",
      "source": "本工程 · 工程方法库",
      "url": "",
      "rule": "每次踩坑或验证有效的做法，都要沉淀成原则卡或案例，下一次 Coder 开工可直接检索。",
      "apply": "本库每条原则带来源、规则、落点与闸门；新增经验只改 content/face/engineering-library.json，由 build-face 投影到页面。",
      "gate": "check-generated · check-render"
    }
  ]
};
