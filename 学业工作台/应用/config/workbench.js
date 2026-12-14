/* 守中致通 · 学业工作台 · 自动生成，勿手改
   源：config/workbench.json + VERSION
   生成：2026-12-14 16:58:52
*/
window.WORKBENCH =
{
    "schema":  "workbench/v2",
    "product":  {
                    "name":  "学业工作台",
                    "displayName":  "守中致通",
                    "nameEn":  "Centered Flow",
                    "shortName":  "守中致通",
                    "version":  "3.19.10-M5D23",
                    "stage":  "three-in-one-m5d17",
                    "updated":  "2026-12-13",
                    "description":  "守中致通（学业工作台）：一个总装面 + 三位能力域：解行相应（总台 + 六科；语文按册立文言文篇目卡，英语按文章类型，其他科按课本目录与知识板块）、巧传成范（17 工具 + 悬浮窗）、法依程式（建设区）；按逻辑链组织，不是第四位业务。",
                    "principle":  "实用性 / 体系化 / 模块化 / 小型化 / 集成化 / 统一性"
                },
    "paths":  {
                  "appRoot":  ".",
                  "versionFile":  "../VERSION",
                  "healthFile":  "runtime/health.js",
                  "configFile":  "config/workbench.json"
              },
    "zones":  [
                  {
                      "id":  "knowledge",
                      "order":  1,
                      "name":  "知识库",
                      "displayName":  "解行相应",
                      "nameEn":  "Learning in Practice",
                      "legacyName":  "学业知识库",
                      "role":  "学什么",
                      "color":  "var(--kb)",
                      "colorSoft":  "var(--kb-soft)",
                      "version":  "V5.1.4",
                      "form":  "单文件",
                      "entry":  "../源/知识库/index.html",
                      "path":  "../源/知识库/index.html",
                      "description":  "陈述性内容：在工作台内呈现 43 板块 + 六科本科视图（概念/方法/词汇/语法/古文/写作/实验/模型）；每科保留知识板块与课本目录两套分类。",
                      "openLabel":  "打开解行相应",
                      "stats":  [
                                    {
                                        "label":  "本科视图",
                                        "value":  "8"
                                    },
                                    {
                                        "label":  "概念卡",
                                        "value":  "1,891"
                                    },
                                    {
                                        "label":  "板块",
                                        "value":  "43"
                                    },
                                    {
                                        "label":  "术语",
                                        "value":  "656"
                                    }
                                ],
                      "statsNote":  "总台 16 个区内视图、43 个概念板块；六科本科视图各管一类知识，全部在工作台内路由；工作台 4 模块是学习闭环，不是产品导航。",
                      "modules":  [
                                      {
                                          "name":  "学",
                                          "desc":  "概念 / 方法 / 公式 / 模型"
                                      },
                                      {
                                          "name":  "练",
                                          "desc":  "做题 / 逐条验证 / 错题本"
                                      },
                                      {
                                          "name":  "查阅",
                                          "desc":  "搜索 / 知识地图 / 知识表 / 术语 / 教材"
                                      },
                                      {
                                          "name":  "复盘",
                                          "desc":  "掌握进度 / 缺口 / 计划"
                                      }
                                  ],
                      "does":  [
                                   "概念卡、方法卡、公式卡、模型解释",
                                   "题库、错题本、掌握度",
                                   "学科术语、教材正文、知识表"
                               ],
                      "doesNot":  [
                                      "公式计算、模型画布",
                                      "质检后台、版本发布"
                                  ]
                  },
                  {
                      "id":  "toolbox",
                      "order":  2,
                      "name":  "工具箱",
                      "displayName":  "巧传成范",
                      "nameEn":  "Craft into Form",
                      "legacyName":  "巧传成范（工具箱）",
                      "role":  "怎么做",
                      "color":  "var(--tool)",
                      "colorSoft":  "var(--tool-soft)",
                      "version":  "V1.9.2",
                      "form":  "本地工具链 + 静态副本",
                      "entry":  "../工具链/巧传成范/site/index.html",
                      "path":  "../工具链/巧传成范/site/index.html",
                      "desktopEntry":  "",
                      "desktopEntryType":  "",
                      "description":  "程序性操作：输入、处理、输出、可导出。源在 工具链/巧传成范，外壳在工作台内页，内核同源嵌入。",
                      "openLabel":  "打开巧传成范",
                      "stats":  [
                                    {
                                        "label":  "工具标签",
                                        "value":  "17"
                                    },
                                    {
                                        "label":  "功能类",
                                        "value":  "8"
                                    },
                                    {
                                        "label":  "公式（只读）",
                                        "value":  "289"
                                    },
                                    {
                                        "label":  "模型（只读）",
                                        "value":  "44"
                                    }
                                ],
                      "statsNote":  "守中致通内 17 个可操作工具；独立巧传成范同步为 17 个工具面板；6 功能类为工作台归类。逻辑与思维归知识库，不列工具；工具卡支持悬浮窗。",
                      "modules":  [
                                      {
                                          "name":  "计算",
                                          "desc":  "计算器 / 单位换算 / 公式计算 / 模型画布"
                                      },
                                      {
                                          "name":  "学习",
                                          "desc":  "解题台 / 词句镜 / 反应查询"
                                      },
                                      {
                                          "name":  "文本",
                                          "desc":  "格式处理 / 文本处理"
                                      },
                                      {
                                          "name":  "效率",
                                          "desc":  "待办 / 番茄钟 / 密码 / 记账"
                                      },
                                      {
                                          "name":  "AI",
                                          "desc":  "AI 工坊"
                                      },
                                      {
                                          "name":  "悬浮",
                                          "desc":  "工具卡悬浮窗 / 置顶小窗"
                                      }
                                  ],
                      "does":  [
                                   "计算、换算、画布、查询、求解",
                                   "格式与文本处理",
                                   "待办、番茄钟、密码、记账、AI 工坊",
                                   "工具悬浮窗"
                               ],
                      "doesNot":  [
                                      "定义、推导、题库主数据",
                                      "工程台账、模型/平台选型"
                                  ]
                  },
                  {
                      "id":  "build",
                      "order":  3,
                      "name":  "建设区",
                      "displayName":  "法依程式",
                      "nameEn":  "By the Program",
                      "legacyName":  "建设区（AI主题全景）",
                      "role":  "怎么建",
                      "color":  "var(--build)",
                      "colorSoft":  "var(--build-soft)",
                      "version":  "V2.1",
                      "form":  "本地单页",
                      "entry":  "../源/建设区/建设区.html",
                      "path":  "../源/建设区/建设区.html",
                      "description":  "建设元知识：版本、门禁、风险、决策、资产登记；4 tab（营造/法式/法治/器用）× 3 面板，旧全景作参考层只跳转不内嵌。",
                      "openLabel":  "打开法依程式",
                      "hiddenByDefault":  false,
                      "stats":  [
                                    {
                                        "label":  "面板",
                                        "value":  "9"
                                    },
                                    {
                                        "label":  "建设表",
                                        "value":  "64"
                                    },
                                    {
                                        "label":  "已核验表",
                                        "value":  "0"
                                    },
                                    {
                                        "label":  "决策关键表",
                                        "value":  "12"
                                    }
                                ],
                      "statsNote":  "4 tab（营造/法式/法治/器用）× 3 面板；64 表 0 核验；旧 AI 主题全景 7 板块保留为参考层，不再作入口。",
                      "modules":  [
                                      {
                                          "name":  "营造",
                                          "desc":  "现状 / 变更 / 验收"
                                      },
                                      {
                                          "name":  "法式",
                                          "desc":  "标准 / 参考 / 词典"
                                      },
                                      {
                                          "name":  "器用",
                                          "desc":  "工具册 / 模型册 / 数据册"
                                      }
                                  ],
                      "does":  [
                                   "建设状态、门禁、风险、决策",
                                   "资产登记：工具 / 模型 / 数据",
                                   "标准、参考、术语的对照"
                               ],
                      "doesNot":  [
                                      "学科正文、工具运行",
                                      "题库主数据、判分"
                                  ]
                  }
              ],
    "today":  {
                  "greeting":  "今天先做这些事",
                  "sub":  "按自己的节奏安排；可增删改，不设数量上限。做完再从区里加，不把整站摊在首屏。",
                  "zoneNote":  "三位常显；学习与建设任务合并展示，不再分模式。",
                  "tasks":  [
                                {
                                    "id":  "review",
                                    "zone":  "knowledge",
                                    "view":  "cards",
                                    "title":  "复习一张卡",
                                    "desc":  "从错题或待复习里挑一张，读完做一道题。",
                                    "action":  "去复习",
                                    "minutes":  12
                                },
                                {
                                    "id":  "quiz",
                                    "zone":  "knowledge",
                                    "view":  "quiz",
                                    "title":  "做一组题",
                                    "desc":  "10–15 分钟，做完立即记错因。",
                                    "action":  "去做题",
                                    "minutes":  15
                                },
                                {
                                    "id":  "calc",
                                    "zone":  "toolbox",
                                    "title":  "算一个结果",
                                    "desc":  "公式计算 / 单位换算 / 番茄钟，选一个。",
                                    "action":  "去计算",
                                    "minutes":  8
                                },
                                {
                                    "id":  "gap",
                                    "zone":  "build",
                                    "title":  "处理一条缺口",
                                    "desc":  "从缺口总账挑一条，补证据或标待决。",
                                    "action":  "去处理",
                                    "minutes":  20
                                }
                            ]
              },
    "search":  {
                   "placeholder":  "搜索区 / 模块 / 动作",
                   "hint":  "只搜守中致通入口，不复制区内数据。"
               },
    "links":  {
                  "readme":  "README.md",
                  "configDoc":  "docs/CONFIG.md",
                  "planDoc":  "docs/三位合一体与逆熵系统观.md"
              }
};
