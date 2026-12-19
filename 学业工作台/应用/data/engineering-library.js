window.WB_ENGINEERING_LIBRARY = {
  "schemaVersion": 4,
  "kind": "engineering-library",
  "updated": "2026-12-19",
  "title": "法依程式 · 内部架构与工程方法库",
  "note": "本文件是法依程式（依 / 建）的单一内容源：上半部定义一外壳、系统总体与三位一体各区的运行系统（要素、关系、回路、一次运行、失败路径、不变量）、总系统集成与静态分层；下半部沉淀从公开课程、规范与工程实践中核过的原则和本工作台案例。原则只作决策依据，不替代闸门实测。",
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
        "mission": "把教材、专题与真实题库的唯一事实源，经单向投影送到学习视图，再把答题、标记与速记沉淀为可回流的学习证据。",
        "system": {
          "kind": "学习运行系统（会话机）",
          "metaphor": "一次学习 = 一次会话：装配学习单元 → 呈现 → 作答 / 标记 → 判分 → 写回 → 重排下一步",
          "input": "路由意图、今日任务、用户动作",
          "output": "掌握状态、复习队列、学习记录、内容缺口",
          "stores": [
            {
              "name": "content 内容仓",
              "mode": "只读事实源",
              "owner": "内容线 / 主线",
              "note": "知识卡、专题、题库、考试口径；视图与证据都不能写"
            },
            {
              "name": "runtime 本机状态",
              "mode": "可读可写运行态",
              "owner": "浏览器 store",
              "note": "任务、进度、标记、草稿；键登记在 state-keys.json，可导出导入"
            },
            {
              "name": "ledger 证据仓",
              "mode": "append-only",
              "owner": "学习记录管线",
              "note": "记录.jsonl 与当日收件箱；只追加不覆盖，空样本写 n/a"
            }
          ],
          "loops": [
            {
              "id": "study",
              "name": "学习闭环",
              "trigger": "进入卡片 / 专题 / 题库 或开始今日任务",
              "path": [
                "会话路由",
                "会话控制器",
                "投影索引 / 分片",
                "学习视图",
                "用户动作",
                "练习引擎",
                "store + ledger",
                "掌握与复习模型",
                "学习视图 / 下一件"
              ],
              "result": "掌握与进度更新，下一题 / 下一张可见",
              "fail": "缺数据或分片加载失败 → 明确空状态与提示；不造题、不造数、不补假进度",
              "type": "负反馈",
              "sensor": "练习引擎判分与用户标记",
              "reference": "掌握标准与今日任务范围",
              "effector": "会话控制器与掌握模型（重排下一题／下一张）",
              "delay": "即时判分；稳定掌握需间隔复习多轮"
            },
            {
              "id": "review",
              "name": "复习闭环",
              "trigger": "复习到期或生成今日任务",
              "path": [
                "记录 + 本机状态",
                "掌握与复习模型",
                "今日任务 / 复习队列",
                "会话控制器",
                "练习引擎",
                "掌握与复习模型"
              ],
              "result": "到期队列滚动，记住了 / 没记住更新间隔",
              "fail": "无到期项 → 显示空状态并可自选练习",
              "type": "负反馈",
              "sensor": "记录.jsonl 中的作答与到期时间",
              "reference": "间隔重复到期规则",
              "effector": "掌握与复习模型（调整到期队列与今日任务）",
              "delay": "跨天到数周（认知时滞）"
            },
            {
              "id": "gap",
              "name": "内容缺口闭环",
              "trigger": "视图发现缺题、缺卡、缺图或错因集中",
              "path": [
                "学情分流器",
                "未完成.md / 收件箱",
                "内容线复核",
                "content 正式源",
                "投影器",
                "学习视图"
              ],
              "result": "缺口变成可验收的内容任务并回到学习视图",
              "fail": "未通过内容契约 → 留收件箱，不带病进正式源",
              "type": "负反馈",
              "sensor": "学情分流器与视图空状态",
              "reference": "内容契约与题卡覆盖标准",
              "effector": "内容线／主线（补卡补题后重新投影）",
              "delay": "按内容线排期，可能数天"
            }
          ],
          "scenario": {
            "title": "一次卡片学习",
            "steps": [
              "用户打开任一张卡（#card/<卡 id>）→ 会话路由解析 hash 并带入当前任务上下文。",
              "会话控制器向投影索引取卡与关联题；若题库分片未载则按需加载该分片。",
              "学习视图渲染卡片与练习入口；用户标记掌握或提交答案。",
              "动作层写入本机状态；练习引擎判分并产出 attempt / 错因事件。",
              "掌握与复习模型重算到期队列与今日进度；学情分流器把缺口写入未完成队列。"
            ],
            "fail": "分片加载失败或卡不存在 → 视图给出空状态并记录缺口，不显示假题或假进度。"
          },
          "invariants": [
            "content → data 单向投影，运行态绝不回写内容源。",
            "所有写作走动作层与 store / ledger，视图不直接落盘。",
            "卡、题、专题 id 在源、投影、视图与证据中保持同一身份。",
            "没有真实数据就显示空状态，不造题、不造数、不补假进度。"
          ],
          "what": "解行相应是这台人机复合学习系统中的“学习执行子系统”：它把静态的课程内容（内容仓）与用户的一次学习动作，转换成一节可运行的学习会话、一次可判定的作答和一份可追溯的学习证据。",
          "essence": "它回答并执行“现在学什么、怎么练、练得怎样、下一步学什么”；自身不生产内容，也不修改规则。",
          "function": "把路由意图、今日任务与用户动作转换为学习视图、掌握状态、到期复习队列、学习记录与内容缺口。",
          "boundary": {
            "inside": "会话路由、投影器、学习视图、练习引擎、掌握与复习模型、本机状态仓、学习台账、学情分流器",
            "outside": "课程内容事实源（只读）、规则与优先级（来自法依程式）、工具执行（来自巧传成范）、真实考试",
            "environment": {
              "provides": "课标、教材、题库分片、工具结果",
              "receives": "学习记录、内容缺口、工具使用需求",
              "constraints": "范围口径、认知时滞、离线与本地存储限制"
            }
          },
          "elements": [
            {
              "id": "router",
              "name": "会话路由",
              "class": "控制要素",
              "role": "解析 hash、任务上下文与三区入口，决定进入卡片、专题、练习或进度会话",
              "reads": [
                "路由 hash",
                "今日任务",
                "范围口径"
              ],
              "writes": [
                "会话 ctx"
              ],
              "calls": [
                "session",
                "view"
              ]
            },
            {
              "id": "projector",
              "name": "投影器",
              "class": "转换要素",
              "role": "构建期把 content 编成 data.js、题库分片、专题投影与视图切片；运行时不改源",
              "reads": [
                "content/**"
              ],
              "writes": [
                "src/data.js",
                "data/** 分片"
              ],
              "calls": [
                "build-data",
                "build-quiz",
                "build-topics",
                "build-subview"
              ]
            },
            {
              "id": "session",
              "name": "会话控制器",
              "class": "控制要素",
              "role": "会话编排核心：把路由意图、今日任务、上次位置、到期队列与掌握状态装配成一次学习会话",
              "reads": [
                "会话 ctx",
                "投影索引",
                "本机进度"
              ],
              "writes": [
                "会话状态"
              ],
              "calls": [
                "view",
                "practice"
              ]
            },
            {
              "id": "view",
              "name": "学习视图",
              "class": "界面要素",
              "role": "渲染卡片 / 专题 / 题库 / 进度，发出 data-action；只读 ctx 与投影数据",
              "reads": [
                "会话状态",
                "投影数据"
              ],
              "writes": [
                "动作事件"
              ],
              "calls": [
                "actions"
              ]
            },
            {
              "id": "practice",
              "name": "练习引擎",
              "class": "处理要素",
              "role": "按分片抽题、判分、展开解析，产出作答与错因事件",
              "reads": [
                "quiz 分片",
                "题目状态"
              ],
              "writes": [
                "attempt 事件",
                "错因"
              ],
              "calls": [
                "actions",
                "session"
              ]
            },
            {
              "id": "mastery",
              "name": "掌握与复习模型",
              "class": "模型要素",
              "role": "由作答 / 标记派生掌握度、错因与到期复习队列",
              "reads": [
                "attempt/mark 事件",
                "本机状态"
              ],
              "writes": [
                "复习队列",
                "下一件建议"
              ],
              "calls": [
                "store"
              ]
            },
            {
              "id": "store",
              "name": "本机状态仓",
              "class": "状态要素",
              "role": "保存任务、进度、标记、草稿、会话位置；键全部登记 state-keys",
              "reads": [
                "动作事件"
              ],
              "writes": [
                "localStorage"
              ],
              "calls": []
            },
            {
              "id": "ledger",
              "name": "学习台账",
              "class": "状态要素",
              "role": "append-only 学习记录与速记；由脚本落地，浏览器不直写",
              "reads": [
                "速记 / 复盘候选"
              ],
              "writes": [
                "工作台账/学习记录/记录.jsonl",
                "收件箱/当日"
              ],
              "calls": [
                "study-report",
                "study-backfill"
              ]
            },
            {
              "id": "triage",
              "name": "学情分流器",
              "class": "反馈要素",
              "role": "把错因送回复习队列，把缺卡 / 缺题 / 缺图送未完成与收件箱",
              "reads": [
                "错因",
                "缺口信号"
              ],
              "writes": [
                "未完成.md",
                "收件箱",
                "复习队列"
              ],
              "calls": [
                "governance bridge"
              ]
            }
          ],
          "relations": [
            {
              "from": "router",
              "to": "session",
              "type": "控制流",
              "carries": "路由意图与任务上下文",
              "effect": "装配一次学习会话"
            },
            {
              "from": "projector",
              "to": "session",
              "type": "信息流",
              "carries": "投影索引与按需分片",
              "effect": "提供可取卡、题、专题"
            },
            {
              "from": "session",
              "to": "view",
              "type": "信息流",
              "carries": "会话状态与学习单元",
              "effect": "渲染学习材料"
            },
            {
              "from": "session",
              "to": "practice",
              "type": "控制流",
              "carries": "取题参数与单元类型",
              "effect": "启动一次作答"
            },
            {
              "from": "view",
              "to": "practice",
              "type": "信息流",
              "carries": "用户作答与提交",
              "effect": "触发判分"
            },
            {
              "from": "view",
              "to": "store",
              "type": "信息流",
              "carries": "标记、进度与位置",
              "effect": "写入本机状态"
            },
            {
              "from": "practice",
              "to": "mastery",
              "type": "信息流",
              "carries": "作答结果与错因",
              "effect": "更新掌握度与到期队列"
            },
            {
              "from": "mastery",
              "to": "store",
              "type": "信息流",
              "carries": "复习队列与掌握状态",
              "effect": "保存并重排下一步"
            },
            {
              "from": "store",
              "to": "session",
              "type": "信息流",
              "carries": "上次位置、进度与到期项",
              "effect": "带入下一次会话"
            },
            {
              "from": "practice",
              "to": "ledger",
              "type": "信息流",
              "carries": "作答事件与速记",
              "effect": "追加学习记录"
            },
            {
              "from": "mastery",
              "to": "triage",
              "type": "信息流",
              "carries": "集中错因与内容缺口",
              "effect": "触发缺口分流"
            },
            {
              "from": "ledger",
              "to": "triage",
              "type": "信息流",
              "carries": "记录中的缺口信号",
              "effect": "进入周复盘与内容任务"
            },
            {
              "from": "triage",
              "to": "view",
              "type": "反馈流",
              "carries": "空状态提示与下一步建议",
              "effect": "让缺口在界面上可见"
            }
          ],
          "emergence": [
            "学习节奏与掌握轨迹：单个视图或单道题不具备；只有会话—练习—掌握模型—台账连成回路后才出现。",
            "可执行的下一步：卡片数量本身不产生“今天该学什么”，它由掌握模型与复习队列对用户状态的计算中涌现。"
          ],
          "tradeoffs": [
            "练习即时反馈 ↔ 深度思考时间：默认先作答后展开解析，代价是用户需多花思考时间。",
            "按需分片 ↔ 首屏速度：题库分片按需加载，代价是首次进入某科题目稍慢，换来首屏预算可控。"
          ]
        },
        "layers": [
          {
            "id": "source",
            "name": "内容事实层",
            "role": "唯一事实源（静态输入层）：保存知识卡、专题正文、真实题库与考试口径；运行态只读，下游只能读取或投影。",
            "owns": "知识卡、专题正文、真实题库、考试口径的正文与 manifest；内容缺口在此层由内容线补稿。",
            "inputs": [
              "用户编写与审定的内容稿",
              "内容 schema 与 manifest 契约"
            ],
            "outputs": [
              "content/knowledge 投影源",
              "content/topics 六科专题",
              "content/quiz 真实题库",
              "content/exam 考试口径"
            ],
            "gate": [
              "validate-content",
              "check-policy",
              "check-topics"
            ],
            "handoff": "内容源只在此层定稿；投影层单向读取，会话与视图不得回写；缺卡缺题缺图经证据回流层登记后回到此层补稿。",
            "modules": [
              {
                "name": "知识卡与板块",
                "path": "content/knowledge/",
                "duty": "维护概念卡、板块与 manifest，作为知识投影的唯一正文源"
              },
              {
                "name": "专题正文",
                "path": "content/topics/{YW,SX,YY,WL,HX,SW}/",
                "duty": "维护六科专题正文、节点与专题工具边引用"
              },
              {
                "name": "真实题库",
                "path": "content/quiz/",
                "duty": "保存真实题目、解析与来源，不造题不造数"
              },
              {
                "name": "考试口径",
                "path": "content/exam/",
                "duty": "保存考试范围、题型口径与评价标准"
              }
            ]
          },
          {
            "id": "projection",
            "name": "索引投影层",
            "role": "单向派生层：构建期把内容事实层编成索引、图谱与按需分片；运行期只读，生成物可重建、不手改。",
            "owns": "data/** 投影产物、src/data.js、知识／题库／专题／图谱／方法面板索引与按需分片。",
            "inputs": [
              "content/** 定稿源",
              "投影脚本与 schema 契约"
            ],
            "outputs": [
              "data/** 索引与按需分片",
              "cards / quiz / topics / face / map 投影数据"
            ],
            "gate": [
              "check-generated",
              "check-budget",
              "check-refs"
            ],
            "handoff": "投影索引按需送入会话编排层；投影失败或空数据时明确显示空状态，缺口写到证据回流层，不回写内容源。",
            "modules": [
              {
                "name": "核心数据构建",
                "path": "scripts/build-data.mjs",
                "duty": "把知识卡与板块编成卡片数据、索引与路由入口"
              },
              {
                "name": "题库构建",
                "path": "scripts/build-quiz.mjs",
                "duty": "把真实题库编成题库分片与练习索引"
              },
              {
                "name": "专题构建",
                "path": "scripts/build-topics.mjs",
                "duty": "把六科专题编成专题投影与节点索引"
              },
              {
                "name": "子视图构建",
                "path": "scripts/build-subview.mjs",
                "duty": "生成专题子视图与按需加载切片"
              },
              {
                "name": "面板构建",
                "path": "scripts/build-face.mjs",
                "duty": "把方法库与设计面板编成 #build 按需数据与索引"
              },
              {
                "name": "图谱与卡片册构建",
                "path": "scripts/build-map.mjs · build-card-brief.mjs · build-figures.mjs · build-card-book.mjs",
                "duty": "生成知识图谱、卡片简报、插图与卡片册投影"
              }
            ]
          },
          {
            "id": "session",
            "name": "会话编排层",
            "role": "学习运行控制核心：把路由意图、今日任务、上次位置、到期队列、掌握状态与投影索引装配成一次学习会话。",
            "owns": "会话上下文、下一步单元选择、会话阶段切换、练习参数与三区联动入口。",
            "inputs": [
              "路由意图与动作事件",
              "今日任务、范围口径与阶段计划",
              "上次位置、到期队列与掌握状态",
              "投影索引与按需分片"
            ],
            "outputs": [
              "一次学习会话的单元、顺序与上下文",
              "练习参数与下一步指令",
              "三区联动请求"
            ],
            "gate": [
              "check-actions",
              "check-state"
            ],
            "handoff": "把装配好的会话交给学习执行层渲染与作答；会话结束把结果写回本机状态仓与证据回流层，由下一轮编排读取。",
            "modules": [
              {
                "name": "会话路由与动作",
                "path": "src/router.js · registry.js · actions.js",
                "duty": "解析路由与动作事件，登记视图，分发会话切换与用户操作"
              },
              {
                "name": "今日任务与复习编排",
                "path": "src/modules/today.js · src/store.js · config/state-keys.json",
                "duty": "读取今日任务、上次位置、到期队列与掌握状态，计算下一次会话与下一步单元"
              },
              {
                "name": "三区联动入口",
                "path": "src/tri-rail.js · src/assistant.js",
                "duty": "承接解行相应与巧传成范、法依程式之间的会话入口与上下文传递"
              }
            ]
          },
          {
            "id": "execution",
            "name": "学习执行层",
            "role": "学习运行受控执行器：渲染会话、完成练习判分与输出，产生作答、错因与掌握信号，不直接改内容源与长期策略。",
            "owns": "学习视图、练习引擎、作答与错因事件、学习输出与导出材料。",
            "inputs": [
              "会话编排层的单元与上下文",
              "投影数据与题目分片",
              "用户作答、标记与导出动作"
            ],
            "outputs": [
              "学习视图与交互",
              "作答结果、错因与掌握信号",
              "练习导出与复盘材料"
            ],
            "gate": [
              "check-render",
              "check-modules",
              "check-payload"
            ],
            "handoff": "执行产生的作答、错因与输出事件送入证据回流层；视图只发动作并读会话上下文，不直接写内容源或台账。",
            "modules": [
              {
                "name": "知识入口与学习主视图",
                "path": "src/modules/knowledge.js · subject.js · subview.js · board.js · card.js · topic.js · methods.js · map.js · figures.js · periodic.js · lab.js",
                "duty": "渲染知识入口、卡片、专题、方法、图谱、实验与周期表等学习单元"
              },
              {
                "name": "练习与输出",
                "path": "src/modules/practice.js · export-ui.js · pack-render.js",
                "duty": "抽题、判分、展开解析并生成练习导出与复盘材料"
              }
            ]
          },
          {
            "id": "evidence",
            "name": "证据回流层",
            "role": "学情反馈层：把作答、标记、速记与缺口沉淀为可回流证据，驱动复习到期队列、下一步建议与内容补全。",
            "owns": "本机学情状态、append-only 学习台账、错因与内容缺口分流。",
            "inputs": [
              "作答结果、错因与掌握信号",
              "标记、进度、速记与导出动作",
              "本机状态与学习记录"
            ],
            "outputs": [
              "掌握度、错因与复习到期队列",
              "学习记录.jsonl 与速记",
              "内容缺口清单与回流建议"
            ],
            "gate": [
              "check-state",
              "check-generated",
              "check-numbers"
            ],
            "handoff": "复习队列与下一步建议回会话编排层；内容缺口经三桥交法依程式排优先级、交巧传成范补工具或候选内容。",
            "modules": [
              {
                "name": "记录写入管线",
                "path": "scripts/study-report.mjs · append-note.mjs · study-backfill",
                "duty": "把复盘、速记与补录转换为 append-only 学习记录并校验事实来源"
              },
              {
                "name": "回流与缺口",
                "path": "工作台账/未完成.md · 收件箱/ · src/modules/progress.js",
                "duty": "汇总进度、错因与缺卡缺题缺图信号，形成回流队列与内容缺口"
              }
            ]
          }
        ],
        "flow": [
          {
            "step": "读源",
            "detail": "内容事实层只读提供卡片、专题、题库与考试口径；运行态不改源。"
          },
          {
            "step": "投影",
            "detail": "索引投影层在构建期编成索引、图谱与按需分片；缺卡缺题不得用假数据补位。"
          },
          {
            "step": "编排",
            "detail": "会话编排层合成路由意图、今日任务、上次位置、到期队列与掌握状态，装配一次学习会话。"
          },
          {
            "step": "执行",
            "detail": "学习执行层渲染会话、完成作答与判分，产出作答、错因与输出。"
          },
          {
            "step": "回流",
            "detail": "证据回流层把作答和缺口写进状态仓与台账，生成复习队列，并将内容缺口经桥交法依程式与巧传成范。"
          }
        ],
        "rules": [
          "内容源只此一份；投影可重建，生成物不手改。",
          "题只来自真实题库，不造题、不造数；自产题隔离在 content/quarantine/。",
          "视图不直接写 content/ 与台账；写操作走动作层与记录管线。",
          "新增内容类型先登记 schema / manifest 与投影脚本，再进视图。",
          "会话编排层是学习运行唯一调度核心：下一步单元由今日任务、上次位置、到期队列与掌握状态计算，视图不得自行决定推进。"
        ]
      },
      {
        "id": "toolbox",
        "name": "巧传成范",
        "verb": "用",
        "question": "用什么工具、按什么流程动手，产出回到哪里？",
        "mission": "把学习任务所需的能力登记成唯一 id，按工作流编排，在执行视图中调用，产物只落候选位并回收验收。",
        "system": {
          "kind": "工具执行系统（调用机）",
          "metaphor": "一次调用 = 解析能力 → 绑定上下文 → 执行 → 归一结果 → 落账 → 候选 / 直出",
          "input": "工具点击、工作流触发、外包任务",
          "output": "工具结果、运行回执、收件箱候选稿",
          "stores": [
            {
              "name": "registry 能力目录",
              "mode": "静态受控",
              "owner": "主线 / 能力接入线",
              "note": "skills.json、tool-index.json、toolEdges；新增能力先登记 id、验收与产出位"
            },
            {
              "name": "runs 运行账本",
              "mode": "append-only",
              "owner": "run-workflow / 工具适配器",
              "note": "工作流运行.jsonl；每次运行与失败点都有回执"
            },
            {
              "name": "inbox 产物回收站",
              "mode": "候选隔离",
              "owner": "收件箱",
              "note": "候选稿 + manifest + 回执；验收前不进正式源"
            },
            {
              "name": "skills 技能仓",
              "mode": "版本化受控",
              "owner": "本地AGENTS/.skills",
              "note": "变更必须走提案 → 拍板 → 备份 → 记录"
            }
          ],
          "loops": [
            {
              "id": "run",
              "name": "执行闭环",
              "trigger": "点击工具、触发工作流或外包派发",
              "path": [
                "调度器",
                "能力注册表解析",
                "上下文绑定器",
                "工作流执行器 / 工具适配器",
                "结果回界面",
                "运行账本"
              ],
              "result": "工具结果返回当前页，运行回执落账",
              "fail": "能力 id 未登记 → 如实显示尚未入库；步骤失败 → 停止并写失败回执",
              "type": "负反馈",
              "sensor": "运行账本（每步状态与失败点）",
              "reference": "能力目录中的命令与验收契约",
              "effector": "调度器与工作流执行器（停止失败步骤、降级或转人工）",
              "delay": "单次调用秒级到分钟级"
            },
            {
              "id": "recycle",
              "name": "回收闭环",
              "trigger": "工具产出需要沉淀为正式内容",
              "path": [
                "工具结果",
                "产物回收站 + manifest",
                "验收台复跑闸门",
                "通过 → content 正式位 / 退回 → 重做"
              ],
              "result": "候选稿验收并入正式源",
              "fail": "缺 manifest 或闸门 FAIL → 拒收并留收件箱",
              "type": "负反馈",
              "sensor": "验收台复跑闸门结果",
              "reference": "manifest 与内容／工具契约",
              "effector": "验收台（并入正式位或退回重做）",
              "delay": "数小时到数天（按收件箱排期）"
            },
            {
              "id": "evolve",
              "name": "进化闭环",
              "trigger": "运行失败重复出现或手工步骤反复执行",
              "path": [
                "运行账本 + 反馈",
                "自进化器提案",
                "用户 / 主线拍板",
                "技能仓变更 + 备份",
                "能力注册表"
              ],
              "result": "能力或工作流升级，下次直接调用",
              "fail": "未拍板 → 提案挂起，不自动改产品",
              "type": "正反馈（受控）",
              "sensor": "运行账本、失败回执与重复手工反馈",
              "reference": "方法库原则与用户拍板",
              "effector": "用户／主线（批准 Skill 变更）",
              "delay": "按周或版本；无批准不得自动升级"
            }
          ],
          "scenario": {
            "title": "在专题节点调用工具",
            "steps": [
              "用户在某专题节点点「用工具」→ 调度器读 data/topic-tools.js 找到 tool id 与可作用节点。",
              "上下文绑定器收集当前专题、节点与选中内容，形成调用 payload。",
              "工具适配器打开工具或工作流执行器按 skill 链运行。",
              "结果直接回到界面；需要沉淀时进入产物回收站并写 manifest。",
              "运行账本落回执；验收台通过 check-refs / validate-content 后才并入 content 正式位。"
            ],
            "fail": "工具未登记 → 显示尚未入库；执行超时 / 退出码非 0 → 写失败回执并停止后续步骤。"
          },
          "invariants": [
            "一个能力一个 id；目录、工作流、视图三处只引用不复制。",
            "工具与工作流不直接写 content/；候选稿必须先过验收台。",
            "每次运行都有回执，失败不静默。",
            "工作流步骤只引用 skill id，命令只存在 skills.json。"
          ],
          "what": "巧传成范是这台系统里的“工具生产子系统”：它把一次性的手工方法、反复出现的困难与外部能力，转换成可登记、可调度、可验收、可复用的工具、工作流与候选内容。",
          "essence": "它回答“这件事以后能不能不再手工做、能不能稳定做对”；自身不直接写内容事实源，也不自行拍板产品方向。",
          "function": "把入口事件、调用上下文与外部任务转换为工具结果、运行回执、候选稿与经批准的技能／工作流变更。",
          "boundary": {
            "inside": "能力注册表、调度器、上下文绑定器、工作流执行器、工具适配器、运行账本、产物回收站、验收台、自进化器",
            "outside": "用户点击与委托、content 事实源（只读直到验收）、闸门与决策（来自法依程式）、外部工具与平台",
            "environment": {
              "provides": "工具链、平台能力、运行结果、失败日志",
              "receives": "工具调用、候选稿、技能变更",
              "constraints": "目录契约、验收闸门、不自动改产品、版权与可公开边界"
            }
          },
          "elements": [
            {
              "id": "registry",
              "name": "能力注册表",
              "class": "目录要素",
              "role": "维护 skill / tool id、命令、验收与产出位；工作流只引用 id",
              "reads": [
                "config/skills.json",
                "tool-index.json",
                "topics/**/toolEdges"
              ],
              "writes": [
                "能力目录"
              ],
              "calls": []
            },
            {
              "id": "dispatcher",
              "name": "调度器",
              "class": "控制要素",
              "role": "唯一调用入口：把点击／任务／工作流解析为内嵌工具、工作流、外包或拒绝，并交上下文绑定与执行",
              "reads": [
                "入口事件",
                "当前页上下文",
                "workflows.json"
              ],
              "writes": [
                "run request"
              ],
              "calls": [
                "registry",
                "runner",
                "tool"
              ]
            },
            {
              "id": "context",
              "name": "上下文绑定器",
              "class": "接口要素",
              "role": "收集当前页、专题节点、选中文本与参数，形成调用输入",
              "reads": [
                "route / topic / card / selection"
              ],
              "writes": [
                "调用 payload"
              ],
              "calls": []
            },
            {
              "id": "runner",
              "name": "工作流执行器",
              "class": "处理要素",
              "role": "按步骤顺序调用 skill，支持 failFast / optional，记录每步状态",
              "reads": [
                "workflows.json",
                "skills.json"
              ],
              "writes": [
                "运行事件"
              ],
              "calls": [
                "tool",
                "ledger"
              ]
            },
            {
              "id": "tool",
              "name": "工具适配器",
              "class": "接口要素",
              "role": "打开内嵌工具、子台或外部命令，返回结果",
              "reads": [
                "调用 payload"
              ],
              "writes": [
                "工具结果"
              ],
              "calls": [
                "工具链/巧传成范"
              ]
            },
            {
              "id": "ledger",
              "name": "运行账本",
              "class": "状态要素",
              "role": "append-only 记录每次运行、每步结果与失败点",
              "reads": [
                "运行事件"
              ],
              "writes": [
                "工作台账/工作流运行.jsonl"
              ],
              "calls": []
            },
            {
              "id": "intake",
              "name": "产物回收站",
              "class": "状态要素",
              "role": "承接候选稿与回执，要求 manifest",
              "reads": [
                "工具结果 / artifact"
              ],
              "writes": [
                "收件箱/<日期>-<主题>/"
              ],
              "calls": []
            },
            {
              "id": "review",
              "name": "验收台",
              "class": "闸门要素",
              "role": "主线 / 内容线独立复跑闸门，决定并入或退回",
              "reads": [
                "候选 + manifest",
                "闸门结果"
              ],
              "writes": [
                "content 正式位 / 退回意见"
              ],
              "calls": [
                "check-refs",
                "validate-content"
              ]
            },
            {
              "id": "evolve",
              "name": "自进化器",
              "class": "反馈要素",
              "role": "从失败运行与重复手工中生成 Skill 变更提案",
              "reads": [
                "运行账本",
                "用户反馈"
              ],
              "writes": [
                "进化扫描.json / Skill变更.jsonl"
              ],
              "calls": [
                "用户 / 主线拍板"
              ]
            }
          ],
          "relations": [
            {
              "from": "dispatcher",
              "to": "registry",
              "type": "信息流",
              "carries": "能力查询（id、命令、验收、产出位）",
              "effect": "解析可用工具或工作流"
            },
            {
              "from": "registry",
              "to": "dispatcher",
              "type": "信息流",
              "carries": "能力定义与状态",
              "effect": "决定可执行、降级或拒绝"
            },
            {
              "from": "dispatcher",
              "to": "context",
              "type": "控制流",
              "carries": "入口事件与路由意图",
              "effect": "启动上下文收集"
            },
            {
              "from": "context",
              "to": "runner",
              "type": "信息流",
              "carries": "调用 payload 与工作流参数",
              "effect": "驱动工作流执行"
            },
            {
              "from": "context",
              "to": "tool",
              "type": "信息流",
              "carries": "当前专题、节点、选中内容",
              "effect": "驱动单次工具适配"
            },
            {
              "from": "runner",
              "to": "tool",
              "type": "控制流",
              "carries": "步骤调用与参数",
              "effect": "按序调用工具适配器"
            },
            {
              "from": "runner",
              "to": "ledger",
              "type": "信息流",
              "carries": "每步状态与失败点",
              "effect": "追加运行回执"
            },
            {
              "from": "tool",
              "to": "intake",
              "type": "信息流",
              "carries": "工具结果与待沉淀产物",
              "effect": "进入候选回收站"
            },
            {
              "from": "intake",
              "to": "review",
              "type": "信息流",
              "carries": "候选稿＋manifest＋回执",
              "effect": "请求独立验收"
            },
            {
              "from": "review",
              "to": "evolve",
              "type": "反馈流",
              "carries": "退回原因、失败回执与重复手工信号",
              "effect": "生成技能或工作流改进提案"
            },
            {
              "from": "evolve",
              "to": "registry",
              "type": "控制流",
              "carries": "经拍板的 Skill 变更与备份记录",
              "effect": "更新能力目录与工作流定义"
            }
          ],
          "emergence": [
            "可复用能力：单个工具脚本只解决一次问题；“能力目录＋调度＋回收验收”耦合后才出现“同类问题下次直接调用”的整体能力。",
            "方法沉淀：失败回执与重复手工经过进化闭环，才从个人经验涌现为可检索的 Skill 与工作流。"
          ],
          "tradeoffs": [
            "自动化程度 ↔ 可控与许可证风险：第三方能力与工具先登记再调用，代价是接入前多一步审查，换来可追溯与可撤回。",
            "候选直出 ↔ 验收成本：所有影响正式内容的产物先进回收站，代价是延迟数小时到数天，换取事实源不被污染。"
          ]
        },
        "layers": [
          {
            "id": "catalog",
            "name": "能力目录层",
            "role": "能力定义的唯一登记层：先登记后调用，目录只被引用不被复制。",
            "owns": "skill／tool id、命令、输入输出、验收判据与产出位；专题工具边。",
            "inputs": [
              "工具与技能入库申请",
              "工具链与平台能力清单"
            ],
            "outputs": [
              "能力定义与目录",
              "可执行能力清单",
              "专题工具边"
            ],
            "gate": [
              "check-refs",
              "check-topics"
            ],
            "handoff": "调度编排层按 id 查目录；未登记能力如实拒绝或转外包，不即席造工具、不硬登记一次性任务。",
            "modules": [
              {
                "name": "教学工具目录",
                "path": "content/indexes/tool-index.json · content/toolbox/registry.json",
                "duty": "登记教学工具条目、工具台入口与验收元数据"
              },
              {
                "name": "可执行能力",
                "path": "config/skills.json",
                "duty": "登记可执行 skill 的 id、命令、验收判据与产出位"
              },
              {
                "name": "专题工具边",
                "path": "content/topics/**/toolEdges",
                "duty": "登记专题节点与工具能力的对应关系，只引用能力 id"
              }
            ]
          },
          {
            "id": "orchestration",
            "name": "调度编排层",
            "role": "唯一调用入口与编排控制：把入口事件解析为工具调用、工作流或外包，编排执行顺序并产出每次运行的回执入口。",
            "owns": "入口调度决策、工作流定义、运行参数、失败分流与运行事件。",
            "inputs": [
              "用户点击、会话上下文与委托",
              "能力目录与验收约束",
              "工作流定义与 skill id"
            ],
            "outputs": [
              "单次 run request",
              "按序步骤与参数",
              "外包或拒绝决定",
              "运行事件"
            ],
            "gate": [
              "check-actions",
              "check-engineering-contract"
            ],
            "handoff": "把 run request 交执行适配层执行；运行事件写入运行回执并随候选稿进产物回收层，失败由调度层降级或转人工。",
            "modules": [
              {
                "name": "工作流定义",
                "path": "config/workflows.json",
                "duty": "登记工作流步骤顺序、skill 引用与 failFast／optional 策略"
              },
              {
                "name": "运行与分流",
                "path": "scripts/run-workflow.mjs · scripts/outsource-route.mjs",
                "duty": "把入口事件解析为内嵌工具、工作流、外包或拒绝，并输出运行事件"
              }
            ]
          },
          {
            "id": "execution",
            "name": "执行适配层",
            "role": "工具执行层：绑定上下文、调用工具适配器与工具本体，返回可验收结果和待沉淀候选稿。",
            "owns": "调用上下文、工具台与专题桥入口、工具适配器与工具本体。",
            "inputs": [
              "run request 与调用参数",
              "当前路由、专题、节点与选中内容",
              "能力定义与工具链"
            ],
            "outputs": [
              "工具结果与中间产物",
              "待沉淀候选稿与运行事件"
            ],
            "gate": [
              "check-actions",
              "check-render",
              "check-payload"
            ],
            "handoff": "工具结果不直写 content/；带 manifest 进产物回收层，失败事件写回执由调度编排层降级或转人工。",
            "modules": [
              {
                "name": "工具台与调用入口",
                "path": "src/modules/toolbox.js",
                "duty": "展示可用能力、发起调用并回显运行结果"
              },
              {
                "name": "专题工具桥",
                "path": "src/modules/tool-bridge.js",
                "duty": "把专题节点与工具能力按 toolEdges 关联并传递上下文"
              },
              {
                "name": "助手与三区联动",
                "path": "src/assistant.js · src/tri-rail.js",
                "duty": "承接助手会话与三区联动中的工具调用请求"
              },
              {
                "name": "工具本体",
                "path": "工具链/巧传成范/",
                "duty": "保存具体工具、脚本与外部能力适配本体"
              }
            ]
          },
          {
            "id": "return",
            "name": "回执回收层",
            "role": "结果闭环层：append-only 记录运行回执，候选稿先入收件箱，经独立验收后再并入正式位。",
            "owns": "运行账本、候选回收站、验收台与退回意见。",
            "inputs": [
              "工具结果、候选稿与 manifest",
              "运行事件与失败点",
              "闸门与内容契约"
            ],
            "outputs": [
              "工作流运行.jsonl 回执",
              "收件箱候选稿",
              "验收并入或退回意见"
            ],
            "gate": [
              "check-generated",
              "check-refs",
              "validate-content"
            ],
            "handoff": "验收通过并入 content/ 或工具链；退回原因与重复手工信号交进化登记层；下一次运行重新从能力目录解析。",
            "modules": [
              {
                "name": "运行回执",
                "path": "工作台账/工作流运行.jsonl",
                "duty": "append-only 记录每次运行、每步结果与失败点"
              },
              {
                "name": "候选回收",
                "path": "收件箱/",
                "duty": "承接候选稿、工具结果与 manifest，未验收不进入正式位"
              },
              {
                "name": "验收并入",
                "path": "主线 / 内容线复核 → content/",
                "duty": "独立复跑闸门与内容契约，决定并入正式位或退回并写意见"
              }
            ]
          },
          {
            "id": "evolution",
            "name": "进化登记层",
            "role": "受控正反馈层：把失败、退回与重复手工收敛成技能或工作流变更提案，经拍板后更新能力目录。",
            "owns": "进化扫描、Skill 变更账本与受控登记提案。",
            "inputs": [
              "运行回执与失败点",
              "验收退回原因",
              "用户反馈与重复手工信号"
            ],
            "outputs": [
              "进化扫描.json",
              "Skill变更.jsonl",
              "经拍板的目录与工作流更新提案"
            ],
            "gate": [
              "check-refs",
              "check-modules"
            ],
            "handoff": "未拍板提案挂起；批准后回写能力目录层与工作流定义，形成受控正反馈。",
            "modules": [
              {
                "name": "自进化沉淀",
                "path": "工作台账/进化扫描.json · Skill变更.jsonl · 本地AGENTS/.skills/",
                "duty": "扫描失败与重复手工，登记技能变更提案与备份记录，未拍板不生效"
              }
            ]
          }
        ],
        "flow": [
          {
            "step": "登记",
            "detail": "能力目录层维护 skill／tool id、命令、验收与产出位；未登记不调用。"
          },
          {
            "step": "编排",
            "detail": "调度编排层按入口事件与上下文选工具、工作流、外包或拒绝，生成 run request 与运行事件。"
          },
          {
            "step": "执行",
            "detail": "执行适配层绑定上下文并调用工具适配器与工具本体，产出工具结果和候选稿。"
          },
          {
            "step": "回收",
            "detail": "回执回收层把候选稿收进收件箱，独立复跑闸门后并入正式位或退回。"
          },
          {
            "step": "进化",
            "detail": "进化登记层把失败、退回与重复手工转成提案，拍板后回写目录，形成受控正反馈。"
          }
        ],
        "rules": [
          "一个能力一个 id；目录、工作流、视图三处只引用不复制。",
          "工具与工作流不直接改 content/；产物先进收件箱候选位。",
          "外包与子线回稿必须附回执，主线独立复跑验收后并入。",
          "无验收判据、无输出位的一次性任务不硬登记为能力。",
          "调度编排层是唯一调用入口：所有工具与工作流调用先解析能力 id 并绑定上下文，运行必须写回执并进回收站。"
        ]
      },
      {
        "id": "governance",
        "name": "法依程式",
        "alias": "建设与治理",
        "verb": "依 / 建",
        "question": "个人学习系统按什么目标运转，工作台自身按什么规矩建设？",
        "mission": "把个人学习系统与工作台自身建设放进同一套治理：学习侧管目标、范围、任务与复盘；建设侧管版本、契约、构建、闸门与交接；方法库为两侧提供可查依据。",
        "system": {
          "kind": "治理控制机（双闭环）",
          "metaphor": "规则约束下，证据驱动学习计划，闸门驱动工作台建设；所有结果回写证据、基线与方法库",
          "input": "学习证据、用户目标与拍板、变更需求、构建 / 闸门报告",
          "output": "今日任务与周计划、通过的变更与基线、决策台账、方法库更新",
          "stores": [
            {
              "name": "rules 规则仓",
              "mode": "受控静态源",
              "owner": "法区 / contracts",
              "note": "宪法、项目指令、契约与闸门目录；改动必须走变更流水线"
            },
            {
              "name": "evidence 证据仓",
              "mode": "append-only",
              "owner": "记录 / status / 构建与闸门报告",
              "note": "学习证据与工程实测；不编造、不回改旧快照"
            },
            {
              "name": "decisions 决策仓",
              "mode": "受控记录",
              "owner": "决策台账 / 未完成队列",
              "note": "已拍板、挂起、待确认与优先级"
            },
            {
              "name": "baseline 基线仓",
              "mode": "版本指针",
              "owner": "VERSION / 重启包 / 接手卡",
              "note": "当前版本、提交基线与交接入口"
            },
            {
              "name": "methods 方法库",
              "mode": "单一源 + 按需投影",
              "owner": "engineering-library.json",
              "note": "原则、来源、案例；改 JSON 后由 build-face 生成"
            }
          ],
          "loops": [
            {
              "id": "learning",
              "name": "学习治理闭环",
              "trigger": "学习证据更新、周复盘或生成今日任务",
              "path": [
                "证据汇聚器",
                "规划与优先级器（目标 / 范围约束）",
                "今日任务 / 周计划",
                "解行相应 / 巧传成范执行",
                "新证据",
                "周复盘",
                "规划与优先级器"
              ],
              "result": "优先级与今日任务随证据滚动，范围不越界",
              "fail": "记录为 0 条 → 如实标 n/a，不造自进化结论",
              "type": "负反馈",
              "sensor": "证据汇聚器（记录.jsonl、任务状态、status.json）",
              "reference": "用户目标、课标范围与阶段计划",
              "effector": "规划与优先级器（改今日任务与周计划）",
              "delay": "日到周；学习成效显现以周／月计"
            },
            {
              "id": "build",
              "name": "建设治理闭环",
              "trigger": "用户拍板、证据缺口或收件箱待验收补丁",
              "path": [
                "决策与拍板台",
                "变更流水线（先查方法库）",
                "构建器",
                "闸门引擎",
                "FAIL → 回变更流水线 / PASS → 基线与交接",
                "commit / push"
              ],
              "result": "变更通过闸门并留痕到版本与基线",
              "fail": "任一闸门 FAIL → 阻断提交，修复后重跑；未拍板不改目标",
              "type": "负反馈为主、受控正反馈为辅",
              "sensor": "构建报告与 21 项闸门",
              "reference": "契约、闸门目录与方法库原则",
              "effector": "变更流水线（FAIL 修复或回退，PASS 交基线与交接）",
              "delay": "分钟级到一轮版本（小时／天）"
            },
            {
              "id": "method",
              "name": "方法回写闭环",
              "trigger": "踩坑、失败复盘或验证有效的做法",
              "path": [
                "证据 / 失败回执",
                "工程方法库提案",
                "用户 / 主线确认",
                "更新 engineering-library.json",
                "build-face 投影",
                "面板与下次开工查询"
              ],
              "result": "经验变成可检索的原则卡或案例",
              "fail": "未经确认的提案不写入方法库",
              "type": "正反馈（受控）",
              "sensor": "失败回执、复盘与重复手工",
              "reference": "工程方法库收录标准",
              "effector": "用户／主线（确认后写入 engineering-library.json）",
              "delay": "按周或版本；提案未批准不入库"
            }
          ],
          "scenario": {
            "title": "本轮把三区补成运行系统",
            "steps": [
              "用户提出三区必须有像小系统一样的架构 → 决策与拍板台记为变更单。",
              "规划与优先级器读取规则与工程方法库原则（先边界后实现）。",
              "变更流水线更新 engineering-library.json（protocol + system×3）、build-face 校验、build-arch 渲染与 docs 同步。",
              "构建器按 build-dag 重建；闸门引擎跑 21 项与八项原则机检。",
              "若 FAIL → 回变更流水线修复；若 PASS → 基线与交接写 VERSION / 更新日志 / 重启包 / 接手卡。",
              "提交并推送；发布边界保持休眠（用户未要求出包或部署）。"
            ],
            "fail": "任一闸门 FAIL → 阻断提交并回到变更流水线；无用户明确要求不生成上线包、不部署。"
          },
          "invariants": [
            "规则、版本、闸门目录、方法库各只有一处单一源。",
            "未过闸不提交；未拍板不改目标；未明确要求不出包、不部署。",
            "学习治理只读证据不替用户学习；建设治理结论以闸门实测为准。",
            "每次变更必须留痕到更新日志与基线，下一任 Coder 可复现。"
          ],
          "what": "法依程式是这台系统里的“治理演化子系统”：它在规则约束下，把学习证据与工程证据转换成优先级、裁决、变更与基线，确保系统做的是用户真正需要的事，并且按可行的方式演化。",
          "essence": "它回答“为什么做、先做什么、什么能通过、什么不能动”；不替用户学习，不替内容线写正文，也不代替闸门作判定。",
          "function": "把学习证据、用户目标与拍板、变更需求和构建／闸门报告，转换为今日任务与周计划、通过的变更与基线、决策台账和方法库更新。",
          "boundary": {
            "inside": "规则与契约引擎、证据汇聚器、规划与优先级器、决策与拍板台、工程方法库、变更流水线、构建器、闸门引擎、基线与交接、发布边界闸门",
            "outside": "学习者行为与真实学习成效（只能观测不能代做）、内容线的正文生产、并行线的独立工作、线上部署平台",
            "environment": {
              "provides": "用户指令与拍板、学习记录、构建与闸门结果、外部审查意见",
              "receives": "今日任务与周计划、变更与版本、决策与留痕",
              "constraints": "宪法与项目指令、21 项闸门、不自动部署、上线包红线"
            }
          },
          "elements": [
            {
              "id": "rules",
              "name": "规则与契约引擎",
              "class": "约束要素",
              "role": "提供宪法 / 项目指令、课程范围 policy、模块契约、构建 DAG、闸门目录等硬约束",
              "reads": [
                "学业工作台/法/",
                "contracts/*.json"
              ],
              "writes": [
                "约束视图 / 校验规则"
              ],
              "calls": []
            },
            {
              "id": "evidence",
              "name": "证据汇聚器",
              "class": "感知要素",
              "role": "汇总学习记录、任务状态、status.json、构建报告、闸门报告与运行账本",
              "reads": [
                "记录.jsonl",
                "本机状态",
                "status.json",
                "build-report",
                "闸门报告"
              ],
              "writes": [
                "证据快照"
              ],
              "calls": []
            },
            {
              "id": "planner",
              "name": "规划与优先级器",
              "class": "处理要素",
              "role": "把证据 + 用户目标 + 范围约束转成今日任务、周复盘与本轮变更队列",
              "reads": [
                "证据快照",
                "rules",
                "决策台账",
                "未完成.md"
              ],
              "writes": [
                "今日任务",
                "变更队列"
              ],
              "calls": [
                "decisions"
              ]
            },
            {
              "id": "decisions",
              "name": "决策与拍板台",
              "class": "决策要素",
              "role": "登记用户拍板 / 挂起 / 待确认；未拍板不越权改目标",
              "reads": [
                "用户指令",
                "提案"
              ],
              "writes": [
                "决策台账",
                "变更单"
              ],
              "calls": [
                "planner",
                "change"
              ]
            },
            {
              "id": "method",
              "name": "工程方法库",
              "class": "知识要素",
              "role": "提供原则卡、来源与案例；开工先查，事后回写",
              "reads": [
                "engineering-library.json"
              ],
              "writes": [
                "方法查询结果 / 新原则提案"
              ],
              "calls": []
            },
            {
              "id": "change",
              "name": "变更流水线",
              "class": "处理要素",
              "role": "把变更单按 定义 → 实现 → 构建 → 闸门 → 留痕 推进",
              "reads": [
                "变更单",
                "方法卡",
                "rules"
              ],
              "writes": [
                "代码 / 文档 / 生成物",
                "构建与闸门报告"
              ],
              "calls": [
                "build",
                "gates",
                "baseline"
              ]
            },
            {
              "id": "build",
              "name": "构建器",
              "class": "处理要素",
              "role": "按 build-dag 拓扑构建并校验幂等输出",
              "reads": [
                "content/**",
                "scripts/**",
                "contracts/build-dag.json"
              ],
              "writes": [
                "data/**",
                "src/data.js",
                "VERSION 相关生成物"
              ],
              "calls": [
                "build-all"
              ]
            },
            {
              "id": "gates",
              "name": "闸门引擎",
              "class": "闸门要素",
              "role": "运行 21 项全量闸门与八项原则机检；FAIL 阻断提交并回到变更流水线",
              "reads": [
                "变更产物"
              ],
              "writes": [
                "PASS / FAIL 报告"
              ],
              "calls": [
                "check-all",
                "check-modules"
              ]
            },
            {
              "id": "baseline",
              "name": "基线与交接",
              "class": "状态要素",
              "role": "写版本、更新日志、重启包、接手卡与提交基线",
              "reads": [
                "通过的变更"
              ],
              "writes": [
                "VERSION",
                "更新日志",
                "重启包",
                "接手卡",
                "commit"
              ],
              "calls": [
                "git / push"
              ]
            },
            {
              "id": "release",
              "name": "发布边界闸门",
              "class": "闸门要素",
              "role": "只处理用户明确要求的上线包与部署；默认休眠",
              "reads": [
                "用户明确要求"
              ],
              "writes": [
                "上线包 / 部署（按需）"
              ],
              "calls": []
            }
          ],
          "relations": [
            {
              "from": "evidence",
              "to": "planner",
              "type": "信息流",
              "carries": "证据快照（记录、任务、构建、闸门）",
              "effect": "作为排优先级与周复盘的输入"
            },
            {
              "from": "rules",
              "to": "planner",
              "type": "约束流",
              "carries": "范围口径、契约、红线",
              "effect": "限定可行计划边界"
            },
            {
              "from": "method",
              "to": "planner",
              "type": "信息流",
              "carries": "原则、来源与案例",
              "effect": "先查方法再出方案"
            },
            {
              "from": "planner",
              "to": "decisions",
              "type": "信息流",
              "carries": "候选优先级、周计划与变更队列",
              "effect": "提交需要拍板或登记的决策点"
            },
            {
              "from": "decisions",
              "to": "planner",
              "type": "控制流",
              "carries": "拍板结果、挂起与优先级",
              "effect": "确定本轮做什么与不做什么"
            },
            {
              "from": "decisions",
              "to": "change",
              "type": "控制流",
              "carries": "变更单与验收标准",
              "effect": "启动变更流水线"
            },
            {
              "from": "method",
              "to": "change",
              "type": "信息流",
              "carries": "方法卡与对照案例",
              "effect": "约束实现方式与自查"
            },
            {
              "from": "change",
              "to": "build",
              "type": "控制流",
              "carries": "构建请求与改动范围",
              "effect": "触发按 DAG 构建"
            },
            {
              "from": "build",
              "to": "gates",
              "type": "信息流",
              "carries": "构建产物与构建报告",
              "effect": "进入闸门校验"
            },
            {
              "from": "rules",
              "to": "gates",
              "type": "约束流",
              "carries": "闸门目录、契约与判据",
              "effect": "定义什么算通过"
            },
            {
              "from": "gates",
              "to": "change",
              "type": "反馈流",
              "carries": "FAIL 报告与回退信号",
              "effect": "阻断提交并回到修复"
            },
            {
              "from": "gates",
              "to": "baseline",
              "type": "信息流",
              "carries": "PASS 报告与通过产物",
              "effect": "写入版本、更新日志、重启包与提交基线"
            },
            {
              "from": "baseline",
              "to": "evidence",
              "type": "信息流",
              "carries": "版本、基线与留痕",
              "effect": "成为下一轮证据起点"
            },
            {
              "from": "rules",
              "to": "release",
              "type": "约束流",
              "carries": "发布边界（未明确要求不出包、不部署）",
              "effect": "默认休眠，仅在明确要求时放行"
            }
          ],
          "emergence": [
            "可维护的演化：单条规则、单个脚本或一次提交都不产生；“证据—决策—变更—闸门—基线—方法回写”成环后，工程才涌现出可审计、可回滚、可交给下一位 Coder 的演化能力。",
            "优先级秩序：今日任务不是课表照排，而是目标、证据、范围约束与瓶颈判断共同作用后涌现的下一步。"
          ],
          "tradeoffs": [
            "迭代速度 ↔ 闸门严格度：每次变更全量跑 21 项，代价是提交前多花几分钟，换取线上可信与回归可追。",
            "决策集中 ↔ 自动化：目标与发布边界由用户拍板，代价是吞吐受拍板带宽限制，换取系统不越权。"
          ]
        },
        "layers": [
          {
            "id": "rules",
            "name": "规则约束层",
            "role": "规则源头层：宪法、项目指令、课程范围、契约、闸门目录与发布边界只在此处定义，其他层只引用。",
            "owns": "目标与范围规则、契约与闸门目录、发布边界红线。",
            "inputs": [
              "用户目标与拍板",
              "宪法与项目指令",
              "课程范围 policy"
            ],
            "outputs": [
              "约束视图与判据",
              "闸门目录与发布边界",
              "规划可行边界"
            ],
            "gate": [
              "check-policy",
              "check-contract",
              "check-modules"
            ],
            "handoff": "规则送入证据感知与变更闸门作为比较基准；未拍板不得改写规则，未明确要求不放行上线包。",
            "modules": [
              {
                "name": "目标与范围",
                "path": "content/face/engineering-face.json · contracts/curriculum-policy.json · 学业工作台/法/",
                "duty": "维护学习目标、课程范围、宪法与项目指令等硬约束"
              },
              {
                "name": "契约与闸门目录",
                "path": "contracts/*.json · contracts/gate-catalog.json",
                "duty": "登记模块契约、构建 DAG、桥契约与闸门目录，提供唯一判据"
              },
              {
                "name": "发布边界",
                "path": "学业工作台/网页版 · 发布/ · scripts/build-web.ps1",
                "duty": "守住默认不出包、不部署的边界，仅在用户明确要求时放行"
              }
            ]
          },
          {
            "id": "sensing",
            "name": "证据感知层",
            "role": "治理传感器层：汇聚学习记录、任务状态、运行回执与构建／闸门报告，形成可追溯证据快照。",
            "owns": "学情证据、任务与运行证据、构建与闸门报告快照。",
            "inputs": [
              "学习记录.jsonl 与学习复盘",
              "未完成.md、收件箱与 status.json",
              "build-report、闸门报告与工作流运行.jsonl"
            ],
            "outputs": [
              "证据快照（学习侧＋工程侧）",
              "缺口与异常信号"
            ],
            "gate": [
              "check-numbers",
              "check-generated",
              "check-state"
            ],
            "handoff": "证据快照只读送入规划决策层；记录为 0 条如实标 n/a，不造自进化结论。",
            "modules": [
              {
                "name": "学情与记录",
                "path": "工作台账/学习记录/记录.jsonl · 工作台账/WorkBuddy每日打卡.md",
                "duty": "保存真实学习记录与打卡证据，提供学习治理传感器输入"
              },
              {
                "name": "任务与运行证据",
                "path": "工作台账/未完成.md · 工作台账/工作流运行.jsonl · data/status.json · data/build-report.json",
                "duty": "汇总未完成任务、运行回执、状态与构建报告，形成工程侧证据"
              }
            ]
          },
          {
            "id": "planning",
            "name": "规划决策层",
            "role": "治理决策核心：把证据与约束转成优先级、今日／周计划与变更队列，所有需拍板点在此登记。",
            "owns": "优先级、学习计划、变更队列与决策台账。",
            "inputs": [
              "证据快照",
              "规则与范围约束",
              "待拍板提案与用户指令"
            ],
            "outputs": [
              "今日任务与周计划",
              "本轮变更队列与验收标准",
              "决策台账记录"
            ],
            "gate": [
              "check-policy",
              "check-state",
              "check-numbers"
            ],
            "handoff": "拍板后的变更单交变更闸门层；未拍板项挂起，不越权改目标。",
            "modules": [
              {
                "name": "规划与优先级",
                "path": "src/modules/today.js · src/modules/progress.js · 工作台账/未完成.md · 收件箱/当日",
                "duty": "把证据与范围约束转成今日任务、周复盘和本轮优先级"
              },
              {
                "name": "决策与拍板",
                "path": "本地AGENTS/决策台账.md",
                "duty": "登记用户拍板、挂起与待确认事项，未拍板不启动越权变更"
              }
            ]
          },
          {
            "id": "change",
            "name": "变更闸门层",
            "role": "建设执行与闸门层：按定义、实现、构建、闸门、留痕推进变更，FAIL 阻断提交，PASS 写基线。",
            "owns": "构建链、闸门引擎、版本与留痕、交接基线。",
            "inputs": [
              "拍板后的变更单与验收标准",
              "规则与闸门目录",
              "方法卡与对照案例"
            ],
            "outputs": [
              "构建产物与构建报告",
              "闸门 PASS／FAIL 报告",
              "VERSION、更新日志、重启包与交接基线"
            ],
            "gate": [
              "build-all -VerifyIdempotent",
              "check-all.ps1",
              "check-modules"
            ],
            "handoff": "PASS 写基线并把版本与证据送回感知层；FAIL 退回变更流水线修复，不提交。",
            "modules": [
              {
                "name": "版本与构建",
                "path": "VERSION · config/workbench.json · contracts/build-dag.json",
                "duty": "登记版本与构建 DAG，按拓扑调度构建器"
              },
              {
                "name": "闸门与验收",
                "path": "scripts/build-all.ps1 · scripts/check-all.ps1 · scripts/check-modules.mjs · scripts/check-generated.mjs",
                "duty": "运行构建幂等与全量闸门，输出可复跑的 PASS／FAIL 报告"
              },
              {
                "name": "留痕与交接",
                "path": "更新日志.md · 规划/治理索引.md · 本地AGENTS/{现在,工程现状,上下文入口,重启包}.md · 接手卡.json",
                "duty": "把通过的变更写入版本留痕、交接卡与重启包"
              }
            ]
          },
          {
            "id": "method",
            "name": "方法回写层",
            "role": "受控正反馈层：工程方法库单一源，开工先查、事后把可证伪的经验回写为原则与案例。",
            "owns": "架构与方法库单一源、按需面板、回写规则与原则 Skill。",
            "inputs": [
              "复盘、失败回执与外部方法资料",
              "方法库收录标准与用户批准"
            ],
            "outputs": [
              "工程方法库与按需面板",
              "新原则／案例提案与投影产物"
            ],
            "gate": [
              "check-generated",
              "check-render",
              "check-payload"
            ],
            "handoff": "经批准的方法回写规则并反哺下一轮规划；未批准只留在提案，不写入单一源。",
            "modules": [
              {
                "name": "架构与方法单一源",
                "path": "content/face/engineering-library.json",
                "duty": "集中保存三区系统架构、要素关系、回路、原则与案例，作为唯一方法事实源"
              },
              {
                "name": "投影与按需面板",
                "path": "scripts/build-face.mjs · src/build-arch.js · styles/module-build.css",
                "duty": "把方法库投影成数据与 #build 按需面板并校验结构"
              },
              {
                "name": "回写规则",
                "path": "docs/三位一体架构.md · 本地AGENTS/.skills/principle-*",
                "duty": "记录方法回写口径与八项原则 Skill，承接经验入库与自查"
              }
            ]
          }
        ],
        "flow": [
          {
            "step": "约束",
            "detail": "规则约束层提供目标范围、契约、闸门目录与发布边界，作为比较基准。"
          },
          {
            "step": "感知",
            "detail": "证据感知层汇聚学习记录、任务、运行回执与构建／闸门报告，形成证据快照。"
          },
          {
            "step": "拍板",
            "detail": "规划决策层把证据与约束转成优先级、今日／周计划与变更队列，需拍板点登记决策台账。"
          },
          {
            "step": "变更",
            "detail": "变更闸门层执行构建与全量闸门，FAIL 退回修复，PASS 写版本、留痕与交接基线。"
          },
          {
            "step": "回写",
            "detail": "方法回写层把复盘与失败沉淀为受控方法／原则提案，批准后反哺规则与下一轮规划。"
          }
        ],
        "rules": [
          "个人学习治理不替用户执行学习；建设治理不越过用户拍板改目标。",
          "版本、契约、闸门目录各只有一处单一源，其他文件只引用。",
          "每次改动必须过构建与全量闸门；未过不进提交，不留假 PASS。",
          "上线包只在用户明确要求时生成；默认不部署、不处理手机版。",
          "方法库先查后改：改 UI 查 UI / 前端，改构建查软件工程，做新模块先过工程方法。",
          "所有治理动作走同一条控制回路：规则与证据入、规划拍板、变更闸门、基线与方法回写；不得绕开闸门或拍板直接改变基线。"
        ]
      }
    ],
    "loop": [
      "学：解行相应产生学习证据与内容缺口",
      "用：巧传成范按能力目录与工作流执行，产出只落候选稿",
      "依：法依程式用学习治理定优先级，用建设治理过闸门",
      "回：结果回写收件箱、台账与方法库；下一轮从证据继续"
    ],
    "protocol": {
      "name": "三区运行协议",
      "trigger": "用户事件 / 任务到期 / 用户拍板",
      "cycle": [
        "触发",
        "控制器解析",
        "执行组件",
        "写回本区 store / ledger",
        "闸门或反馈回路",
        "下一步可见"
      ],
      "rules": [
        "跨区只走 contracts/tri-bridge.json 声明的 carrier；区内组件不直接读写另一区内部状态。",
        "每个区按同一拍运行：触发 → 控制器 → 执行 → 写回 → 闸门 / 反馈。",
        "事实源只读进入；运行态只写本区 store / ledger；content/ 只由回收验收或内容线写入。",
        "失败必须可见并进入反馈环（空状态、回执、未完成、提案），不得静默吞掉或造假数据。"
      ]
    },
    "system": {
      "name": "学业工作台（高中学习系统工程）",
      "definition": "由学习者、课程内容、学习执行、工具生产、治理控制与证据等要素相互耦合而成的“人—机复合学习系统”。它把课标、教材、真题、用户时间与学习证据持续转换为掌握状态、可复用工具和下一步行动。",
      "subject": "系统的主体是用户的高中学习过程本身。学业工作台不是知识仓库、工具箱或网页的集合，而是这门学习过程的外部化运行结构：它不替用户学习，而是把“学什么、怎么练、怎么复盘、怎么改工具与规则”连成可持续的闭环。",
      "essence": "卡片、工具或规则各自都不构成学习系统；三者按“执行—生产—治理”结构耦合后，才涌现出每日可执行、可反馈、可演化的学习秩序。",
      "purpose": {
        "forWhom": "用户本人（湖北新高考考生，居家自学）",
        "outcome": "在高考目标与有限时间、注意力约束下，把六科内容、练习、复盘、方法工具和工程建设组织成可持续的自我教育闭环，提升真实解题与得分能力。",
        "enough": "今日任务能按证据生成并完成；周复盘能改变下一周优先级；内容缺口能回到正式源；每次工程变更能过闸门并留痕。",
        "nonGoal": "不替用户执行学习任务；不自动部署；未明确要求不出上线包；不追求功能数量覆盖。"
      },
      "rootDefinition": "CATWOE 根定义：在高考课标、教材、时间与注意力有限（E）的约束下，由学习者（A）与工作台三台子系统（A）把分散的课程内容、学习行为与方法经验（T）转换为掌握状态、可复用工具与治理决策（O），依据“知行合一、用证据改进学习”（W）的世界观，服务用户本人（C），归用户所有（O）。",
      "boundary": {
        "inside": [
          "学习者（用户）及其目标、时间与注意力投入",
          "解行相应：内容投影、学习会话、练习判分、掌握与复习",
          "巧传成范：能力目录、工具调用、工作流、产物回收与验收",
          "法依程式：规则契约、证据、规划、决策、变更、构建、闸门与基线",
          "共享底座：单一源内容、契约与 tri-bridge、构建链、证据与留痕"
        ],
        "outside": [
          "高考政策、课标、教材与真题的原始出版方",
          "学校、家庭、社会与考试环境",
          "第三方平台与工具（豆包、Obsidian、GitHub、GitHub Actions 等）",
          "并行线（资源线、内容线、人机连接线）的独立工作与草稿",
          "情绪、身体状态、同伴与师生互动等社会心理因素（仅作环境扰动与资源约束，见模型边界）"
        ],
        "environment": {
          "provides": "课标与考试口径、教材与真题、可用平台与工具、学习时间与注意力、并行线产出与反馈",
          "receives": "学习记录、内容与工具产物、工程版本与提交、留痕与复盘结论",
          "constraints": "高考范围与湖北口径、每日可用时间与注意力上限、离线/local-first 运行、隐私与不自动部署、用户拍板优先级"
        }
      },
      "elements": [
        {
          "id": "learner",
          "name": "学习者（用户）",
          "class": "主体要素",
          "contribution": "提出目的、投入时间与注意力、产生作答与标记、作出最终拍板；是唯一的目的来源与确认者。"
        },
        {
          "id": "knowledge",
          "name": "解行相应（学习执行子系统）",
          "class": "子系统",
          "contribution": "把静态内容与用户动作转换为掌握状态与学习证据。"
        },
        {
          "id": "toolbox",
          "name": "巧传成范（工具生产子系统）",
          "class": "子系统",
          "contribution": "把重复困难与方法经验转换为可复用工具、工作流与候选内容。"
        },
        {
          "id": "governance",
          "name": "法依程式（治理演化子系统）",
          "class": "子系统",
          "contribution": "把证据、规则与目的转换为优先级、裁决、变更与基线。"
        },
        {
          "id": "substrate",
          "name": "共享底座（单一源与构建链）",
          "class": "支撑要素",
          "contribution": "承载内容事实源、tri-bridge 契约、构建投影、闸门与留痕，使三台子系统说的是同一个系统。"
        }
      ],
      "structure": "三层嵌套结构：内环＝解行相应的学习闭环（日）；中环＝巧传成范的工具生产与回收闭环（周）；外环＝法依程式的治理与演化闭环（周／版本）。学习者位于三环交汇处，向三台子系统下达目的与拍板，并从三台子系统接收下一步行动。",
      "hierarchy": "系统 → 三台子系统＋学习者＋共享底座 → 每台子系统 9—10 个要素 → 要素之间的读写、调用与传递关系 → 43 个静态模块（实现定位）。",
      "function": {
        "main": "把“课标教材真题＋用户时间注意力＋学习证据”转换为“掌握状态＋下一步行动＋可复用工具＋可维护工程”。",
        "sub": [
          "学习执行：取内容、练题、判分、记证据、排复习",
          "工具生产：解析能力、执行工作流、回收候选、验收并入、沉淀方法",
          "治理演化：汇聚证据、排优先级、作决策、过闸门、留基线",
          "共享支撑：单一源投影、契约守护、构建幂等、路径与引用检查"
        ]
      },
      "behavior": "日循环：今日任务 → 学与练 → 记录与错因 → 调整复习与明日任务；周循环：汇总记录 → 找瓶颈与缺口 → 改周计划与派内容／工具任务；版本循环：用户拍板 → 变更流水线 → 构建与闸门 → 提交推送与留痕。",
      "relations": [
        {
          "from": "learner",
          "to": "knowledge",
          "type": "行为／意图",
          "carries": "打开任务、作答、标记掌握、投入时间",
          "effect": "驱动一次学习会话并产生掌握状态与证据"
        },
        {
          "from": "learner",
          "to": "toolbox",
          "type": "调用／委托",
          "carries": "工具点击、专题节点、外包任务",
          "effect": "触发工具／工作流执行或派单"
        },
        {
          "from": "learner",
          "to": "governance",
          "type": "目的／拍板",
          "carries": "目标、优先级、决策、验收意见",
          "effect": "规定规则与目标，决定变更取舍"
        },
        {
          "from": "knowledge",
          "to": "governance",
          "type": "信息流（证据）",
          "carries": "作答、错因、掌握、缺口",
          "effect": "证据汇聚后调整今日任务、周计划与内容任务"
        },
        {
          "from": "governance",
          "to": "knowledge",
          "type": "控制流（约束）",
          "carries": "今日任务、范围口径、优先级、红线",
          "effect": "限定学习范围与下一步"
        },
        {
          "from": "toolbox",
          "to": "knowledge",
          "type": "信息流（产物）",
          "carries": "内容投影、工具结果、验收并入的内容与工具边",
          "effect": "改变可学内容与学习视图"
        },
        {
          "from": "knowledge",
          "to": "toolbox",
          "type": "信息流（需求）",
          "carries": "使用需求、错因引出的方法缺口、专题调用上下文",
          "effect": "触发能力解析、工具调用或改进提案"
        },
        {
          "from": "governance",
          "to": "toolbox",
          "type": "控制流（裁决）",
          "carries": "变更单、决策、验收裁决、闸门失败",
          "effect": "批准或阻断工具与技能变更"
        },
        {
          "from": "toolbox",
          "to": "governance",
          "type": "信息流（回执）",
          "carries": "运行回执、候选稿＋manifest、方法提案",
          "effect": "进入验收、证据与方法回写"
        },
        {
          "from": "governance",
          "to": "toolbox",
          "type": "约束流",
          "carries": "契约、目录规则、发布边界",
          "effect": "约束能力登记、工作流步骤与发布行为"
        }
      ],
      "flows": [
        {
          "id": "info",
          "name": "信息流",
          "carrier": "data/**、记录.jsonl、收件箱、运行账本、闸门报告",
          "note": "内容、证据、回执与方法经验在系统内流动。"
        },
        {
          "id": "control",
          "name": "控制流",
          "carrier": "今日任务、优先级、决策台账、闸门、发布边界",
          "note": "决定下一步做什么、什么能通过、什么禁止。"
        },
        {
          "id": "resource",
          "name": "资源流",
          "carrier": "用户时间与注意力、上下文预算、构建时间、技能与工具额度",
          "note": "有限资源决定瓶颈与权衡；注意力是学习侧最硬的约束。"
        },
        {
          "id": "constraint",
          "name": "约束流",
          "carrier": "宪法与项目指令、课标口径、contracts/*.json、范围 policy、红线",
          "note": "硬约束不可交易，违反即方案不成立。"
        }
      ],
      "loops": [
        {
          "id": "L1",
          "name": "内环 · 学习闭环",
          "cadence": "每次学习／每日",
          "owner": "解行相应",
          "feedback": "负反馈：以今日任务与掌握标准为基准，用错因和到期队列纠偏",
          "delay": "当日到数日；错题间隔重复存在认知时滞"
        },
        {
          "id": "L2",
          "name": "中环 · 方法生产闭环",
          "cadence": "每周／按需调用",
          "owner": "巧传成范",
          "feedback": "候选—验收—回收：运行失败与重复手工经提案变为 Skill 或工作流",
          "delay": "从发现重复到验收并入按周计"
        },
        {
          "id": "L3",
          "name": "外环 · 治理演化闭环",
          "cadence": "每周复盘／每次版本",
          "owner": "法依程式",
          "feedback": "负反馈为主、受控正反馈为辅：证据驱动计划，闸门驱动变更，方法回写抬高下一次起点",
          "delay": "学习效果到分数显现以周／月计；版本迭代以天计"
        }
      ],
      "emergence": [
        {
          "name": "学习秩序",
          "why": "单张卡、单个工具或单条规则都不具备；三台子系统耦合后才出现“每天知道学什么、为何学、学得怎样、下一步改什么”的整体秩序。",
          "test": "连续一周能仅凭今日任务、记录与周复盘自我运行，无需外部催促。"
        },
        {
          "name": "自我教育能力",
          "why": "内容、方法工具与治理规则相互强化，使学习者能自己设定、监控并调整学习过程。",
          "test": "出现新错因时，能自动进入复习队列或内容缺口，并被周复盘处理。"
        },
        {
          "name": "整体一致性",
          "why": "单一源、tri-bridge 与闸门使三区说法不打架，整体可信度高于任一子系统单独水平。",
          "test": "任一事实改动后，check-generated、check-refs、check-render 全过。"
        }
      ],
      "tradeoffs": [
        {
          "between": "覆盖广度 ↔ 掌握深度",
          "choice": "先保必背与高频题型，不追求一次覆盖全部",
          "costBearer": "用户（放弃部分边角内容的即时覆盖）",
          "judge": "以高考得分与错因收敛为准"
        },
        {
          "between": "自动化效率 ↔ 透明度与可控",
          "choice": "local-first＋显式闸门，不自动部署、不静默改产品",
          "costBearer": "维护者（多跑闸门、人工拍板）",
          "judge": "用户要求与红线优先"
        },
        {
          "between": "单一源一致性 ↔ 局部迭代速度",
          "choice": "结构数据统一在 engineering-library.json 等单一源，视图只投影",
          "costBearer": "改动方（先改源再构建，不能直接改页面）",
          "judge": "check-generated 与 check-render"
        },
        {
          "between": "功能数量 ↔ 认知负荷",
          "choice": "小型化，功能不够不加，先问是否让明天学习更快",
          "costBearer": "用户（不得不错过一些新功能）",
          "judge": "首屏预算与模块大小闸门"
        }
      ],
      "bottleneck": "学习侧的长期瓶颈是用户的注意力与有效学习时间；工程侧的瓶颈是用户的拍板带宽与上下文预算。优化非瓶颈环节不能提升整体产出，因此优先缩短瓶颈前的等待与摩擦：任务生成、缺口回流、候选验收。",
      "constraints": {
        "hard": [
          "高考湖北口径与课标范围",
          "不自动部署；未明确要求不出上线包",
          "手机版只在明确要求时处理",
          "单一源，不写死数字"
        ],
        "soft": [
          "界面风格偏好",
          "每日节奏与作息",
          "工具选型偏好"
        ]
      },
      "verification": {
        "verification": "构建与闸门验证“造对了没有”：生成物一致、契约、路径、渲染、模块大小、首屏预算等 21 项。",
        "validation": "真实使用验证“造对了东西没有”：连续学习记录是否增长、今日任务是否被采用、错因是否收敛、周复盘是否改变优先级。"
      },
      "resilience": [
        {
          "potential": "响应",
          "carrier": "缺数据或分片失败显示空状态；闸门 FAIL 阻断提交并回变更流水线",
          "check": "断网或删一条数据后页面不造假、不回退假进度"
        },
        {
          "potential": "监测",
          "carrier": "status.json、记录.jsonl、运行账本、闸门报告",
          "check": "check-generated 与 check-state 一致"
        },
        {
          "potential": "预见",
          "carrier": "未完成队列、决策台账、约束与红线",
          "check": "高风险变更开工前先过合宪自检与契约校验"
        },
        {
          "potential": "学习",
          "carrier": "方法库回写、复盘、更新（含存档）",
          "check": "同类错误两周内不重复出现，重复流程沉淀为 Skill"
        }
      ],
      "modelLimit": "本模型有意忽略情绪、身体状态、同伴与师生互动、学校安排等社会心理因素（只作环境扰动或资源约束），忽略六科知识内部结构差异（由内容线单独建模），忽略第三方平台内部实现（按黑箱接口调用）。忽略理由：这些因素当前不可直接控制，也非本工作台产出；若它们成为主要扰动，应回到边界批判重新划界。",
      "conceptMap": [
        {
          "id": "EN-01",
          "concept": "系统",
          "landing": "三台子系统有要素、有相互作用、有整体功能，三问齐备"
        },
        {
          "id": "EN-02",
          "concept": "要素",
          "landing": "每区 9—10 个可独立替换的要素；子系统不算要素"
        },
        {
          "id": "EN-03",
          "concept": "边界",
          "landing": "系统边界表列明在内、在外与环境；每区也有边界"
        },
        {
          "id": "EN-04",
          "concept": "环境",
          "landing": "写清环境提供什么、接收什么、施加什么约束"
        },
        {
          "id": "EN-05",
          "concept": "结构",
          "landing": "要素关系表＋跨区关系表：怎么连，而不是只写负责什么"
        },
        {
          "id": "EN-06",
          "concept": "层次",
          "landing": "系统→子系统→要素→静态模块，每层唯一归属"
        },
        {
          "id": "EN-07",
          "concept": "接口",
          "landing": "每条关系写传什么、什么格式、错了怎么办（失败路径）"
        },
        {
          "id": "EN-08",
          "concept": "功能",
          "landing": "写成动词＋对象＋条件；性能另计（时滞、延迟）"
        },
        {
          "id": "EN-09",
          "concept": "目的性",
          "landing": "目的三问：为谁、达成什么、到什么程度算够，另列非目标"
        },
        {
          "id": "EN-10",
          "concept": "整体性",
          "landing": "学习秩序不可由卡片数或工具数相加得到"
        },
        {
          "id": "EN-11",
          "concept": "涌现",
          "landing": "三项涌现性质各给检验方式"
        },
        {
          "id": "EN-12",
          "concept": "反馈",
          "landing": "每条回路点明传感器、比较基准、执行器与时滞"
        },
        {
          "id": "EN-13",
          "concept": "负反馈",
          "landing": "学习闭环与复习闭环是带目标值和比较环节的负反馈"
        },
        {
          "id": "EN-14",
          "concept": "正反馈",
          "landing": "方法回写与能力沉淀为受控正反馈，必须带终止条件"
        },
        {
          "id": "EN-15",
          "concept": "时滞",
          "landing": "学习成效、内容回流与版本迭代各自标时滞量级"
        },
        {
          "id": "EN-17",
          "concept": "稳态",
          "landing": "学习秩序靠持续投入时间与注意力维持，不是一劳永逸的平衡"
        },
        {
          "id": "EN-20",
          "concept": "约束",
          "landing": "硬约束（课标范围、不自动部署）不可交易，软约束单列"
        },
        {
          "id": "EN-21",
          "concept": "权衡",
          "landing": "四组权衡各写放弃什么、代价落在谁身上、凭什么判"
        },
        {
          "id": "EN-22",
          "concept": "瓶颈",
          "landing": "注意力／时间与拍板带宽是瓶颈，优先减少瓶颈前摩擦"
        },
        {
          "id": "EN-25",
          "concept": "模块化",
          "landing": "按接口契约切三台子系统，区内强关联、区间只走 carrier"
        },
        {
          "id": "EN-26",
          "concept": "耦合",
          "landing": "把耦合放在稳定一侧：易变视图依赖稳定事实源与契约"
        },
        {
          "id": "EN-30",
          "concept": "模型与理想化",
          "landing": "模型边界写明忽略项、理由与越界重划条件"
        },
        {
          "id": "EN-43",
          "concept": "验证与确认",
          "landing": "闸门是验证（合规格），学习记录与周复盘是确认（合用途）"
        },
        {
          "id": "EN-47",
          "concept": "韧性",
          "landing": "响应／监测／预见／学习四项各给载体与检验"
        }
      ]
    },
    "integration": {
      "statement": "三位一体不是三台互不相干的小系统，而是同一台大系统里三台地位并列的子系统：解行相应、巧传成范、法依程式同层并列、边界清楚、各成系统；它们共享一个主体（用户的高中学习过程）、一个目的（可持续自我教育）、一条边界、一套底座、一套契约、一组账本、一套节奏与一组闸门。三台之间没有上下级，去掉任何一台，另外两台都不能独立完成“从学习证据到下一步行动”的闭环。",
      "wholeType": "三台同层并列子系统＋公共接口＋共享底座：解行相应＝学习运行系统（会话机），巧传成范＝工具执行系统（调用机），法依程式＝治理控制机（治理演化子系统）；三者地位相等、互不隶属，靠三对双向桥协作，不构成上下级嵌套，也不是松散联邦；用户（学习者）是总系统的主体，向三台共同下达目的与拍板。",
      "rootPrinciple": "集成的本质不是把三区放在同一页，也不是让其中一台管住另外两台，而是让三台并列子系统在同一目的、同一事实源、同一证据链、同一节奏和同一闸门上运行。一体化＝目的贯通 × 事实同源 × 接口有契约 × 证据可回放 × 节奏同步 × 闸门统一 × 方法可演化。",
      "layers": [
        {
          "id": "L0",
          "name": "目的与约束层",
          "owner": "学习者 + 法区宪法/项目指令",
          "what": "规定为谁、达成什么、够的标准、非目标、高考范围与红线；三台并列子系统的所有目标都从这里分解，不得自造目的。",
          "carrier": "学业工作台/法、本地AGENTS/现在.md、contracts/curriculum-policy.json"
        },
        {
          "id": "L1",
          "name": "三台并列子系统层",
          "owner": "解行相应 · 巧传成范 · 法依程式（同层并列）",
          "what": "三台子系统地位并列、各有边界与回路：解行相应把内容与用户动作转成会话、练习与学习证据；巧传成范把重复困难转成工具、工作流与候选；法依程式把学习证据与工程证据转成优先级、裁决、变更、基线与方法。三台无上下级，只按公共接口协作。",
          "carrier": "学习会话、练习台账、工具调用、运行账本、决策台账、闸门与基线"
        },
        {
          "id": "L2",
          "name": "公共接口层",
          "owner": "三桥契约 + 共享身份",
          "what": "三对双向桥（知识—工具、知识—治理、工具—治理）定义跨子系统传递的方向、载体、契约与闸门；共享身份、证据回执、节奏与闸门在此对齐。跨子系统只经载体传递，越桥写走验收。",
          "carrier": "contracts/tri-bridge.json、工作台账、data/status.json、data/build-report.json"
        },
        {
          "id": "L3",
          "name": "共享底座层",
          "owner": "单一源与构建链",
          "what": "内容事实源、三桥契约、构建与投影、状态键登记、闸门与留痕；三台子系统只读或按契约写，不各造一份。",
          "carrier": "content/**、contracts/tri-bridge.json、scripts/build-*、check-all、VERSION"
        }
      ],
      "dimensions": [
        {
          "id": "purpose",
          "name": "目的贯通",
          "what": "用户目标分解为阶段/周计划、今日任务、一次学习会话；每次学习与每次变更都能回溯到上层目的。",
          "carrier": "现在.md、决策台账、今日任务、变更单",
          "mechanism": "三台并列子系统都从同一目的与范围约束推导行动：法依程式给出优先级与裁决依据，解行相应按学习状态执行，巧传成范按已登记且被调用的能力执行；彼此按接口协作，互不隶属",
          "failure": "三区各自定目标，学习与工程争时间，工具做了没人用",
          "check": "每条今日任务有来源（证据或范围约束）；每条变更单有决策记录"
        },
        {
          "id": "ontology",
          "name": "事实同源",
          "what": "三台子系统说同一种“语言”：卡/题/专题 id、能力 id、状态键、版本号各只有一处单一源，页面与文档只做投影。",
          "carrier": "content/**、config/skills.json、state-keys.json、engineering-library.json、VERSION",
          "mechanism": "构建期投影；生成物一致性闸门；禁止页面直接写事实源",
          "failure": "同一概念三种写法，卡片与题对不上，工具引用悬空",
          "check": "check-generated、check-refs、check-state、check-modules"
        },
        {
          "id": "interface",
          "name": "接口契约",
          "what": "三对子系统之间双向共 6 条桥，全部在 tri-bridge.json 声明方向、载体、唯一源、投影与闸门；不靠口头约定。",
          "carrier": "contracts/tri-bridge.json（knowledge-tool / knowledge-governance / tool-governance 各双向）",
          "mechanism": "每桥只经由 carrier 传递；build-tri-bridge 生成只读投影；越桥写需走验收",
          "failure": "工具结果散落、缺口传不到治理、规则下不到学习界面",
          "check": "build-face 校验 integration.bridges 引用契约中全部 6 个桥 id；check-engineering-contract"
        },
        {
          "id": "evidence",
          "name": "证据贯通",
          "what": "同一份证据从学习现场贯穿到治理决策再回到学习：记录.jsonl、运行账本、收件箱回执、决策台账、闸门报告共享同一身份与时间线。",
          "carrier": "工作台账/学习记录/记录.jsonl、工作台账/工作流运行.jsonl、收件箱 manifest、决策台账、data/build-report.json",
          "mechanism": "append-only 写入；浏览器不直写台账；空样本写 n/a；每条证据有来源 id",
          "failure": "记录是孤岛，决策凭感觉，学习看不到调整依据",
          "check": "check-state、validate-content、端到端追踪 E2E 样例"
        },
        {
          "id": "cadence",
          "name": "节奏同步",
          "what": "三层节奏错开又咬合：日是学习闭环（解行相应＋法依程式协同），周是复盘与方法生产（三台协同），版本是基线演化（三台共同加载新基线、共同过闸门）。",
          "carrier": "今日任务、周复盘/周计划、版本号与更新日志",
          "mechanism": "内环每次学习触发、中环按周/按需触发、外环每次拍板或版本触发；下游只认上游节奏产出",
          "failure": "工具生产抢学习时间，或治理改版打断正在使用的学习流程",
          "check": "每个节奏都有触发条件、输出物与负责子系统；E2E 循环跨三区"
        },
        {
          "id": "gate",
          "name": "闸门统一",
          "what": "无论内容、工具还是工程变更，放行标准统一收口到同一套闸门与同一条红线（未过闸不提交、不自动部署、未明确要求不出包）。",
          "carrier": "check-all 21 项、check-modules 八项原则、发布边界闸门",
          "mechanism": "验收台复用闸门；法依程式闸门引擎统一裁判；FAIL 回变更流水线",
          "failure": "工具产物绕过验收进内容，口子一多事实源被污染",
          "check": "check-all  FAIL 0；验收台须复跑 check-refs/validate-content"
        },
        {
          "id": "evolution",
          "name": "方法可演化",
          "what": "失败与重复手工沿“信号→提案→拍板→改技能→记录→方法库”回流，使大系统随使用变强而不膨胀。",
          "carrier": "工作流运行.jsonl、进化扫描.json、方法库 engineering-library.json、Skill 变更记录",
          "mechanism": "受控正反馈：必须用户/主线批准；方法库只收可证伪、可验收的原则",
          "failure": "同样错误反复修，经验留在单次对话里",
          "check": "每个方法原则有来源/验收；提案未批准不入库"
        }
      ],
      "bridges": [
        {
          "id": "knowledge-tool",
          "pair": "解行相应 ⇄ 巧传成范",
          "name": "知识-工具桥（双向）",
          "carrier": "content/topics 的 toolEdges/gap → data/topic-tools.js；工具卡反向索引回专题格",
          "contract": "tool id 必须在 tool-index.json；at 指向本专题内 id；工具产出只作候选稿落收件箱，不直改 content",
          "gate": "check-topics / check-refs / check-generated",
          "failure": "未登记工具不可调用；候选稿不回流就是死工具",
          "ids": [
            "knowledge-tool",
            "tool-knowledge"
          ]
        },
        {
          "id": "knowledge-governance",
          "pair": "解行相应 ⇄ 法依程式",
          "name": "知识-治理桥（双向）",
          "carrier": "content/、data/build-report.json、data/status.json、工作台账/学习记录/记录.jsonl ⇄ contracts/curriculum-policy.json、学业工作台/法、现在.md、未完成.md",
          "contract": "浏览器不直写台账；学习记录只经 append-note/study-backfill 写入；空样本写 n/a 不造数；范围口径只认单一源",
          "gate": "validate-content / check-topics / check-state / check-policy",
          "failure": "错因进不了周复盘，或治理任务没有证据依据",
          "ids": [
            "knowledge-governance",
            "governance-knowledge"
          ]
        },
        {
          "id": "tool-governance",
          "pair": "巧传成范 ⇄ 法依程式",
          "name": "工具-治理桥（双向）",
          "carrier": "tool-index.json、config/skills.json、工作台账/工作流运行.jsonl ⇄ config/workflows.json、.skills/workbench-evolve、principle-*",
          "contract": "工作流 = 有序 skill 链，step 只引用 skills.json id；运行只追加；自进化必须信号→提案→拍板→改→闸门→记录",
          "gate": "check-engineering-contract / check-refs / check-generated",
          "failure": "工具升级绕过拍板，或治理决策没有可用执行能力",
          "ids": [
            "tool-governance",
            "governance-tool"
          ]
        }
      ],
      "endToEndLoops": [
        {
          "id": "E2E-D",
          "name": "日循环 · 证据→任务→学习→证据",
          "trigger": "每日开始、学习记录更新或复习到期",
          "steps": [
            "法依程式：证据汇聚器读记录/任务/状态，规划与优先级器排出今日任务",
            "解行相应：会话路由装配今日任务，视图呈现，练习引擎判分",
            "巧传成范：今日任务若需调用工具（组卷、复盘、速记），调度器按已登记能力执行并把结果回学习视图",
            "解行相应：学习台账追加作答与错因，学情分流器标缺口",
            "法依程式：新证据回写，调整到期队列与明日优先级"
          ],
          "output": "今日任务完成状态、掌握与复习队列更新、缺口进未完成/收件箱",
          "invariant": "每条今日任务能回溯到证据或范围约束；每条学习记录都能影响下一步",
          "fail": "记录为 0 条 → 如实标 n/a，只给范围基线任务，不伪造掌握"
        },
        {
          "id": "E2E-W",
          "name": "周循环 · 缺口→工具→验收→回写",
          "trigger": "周复盘、同类错因集中或重复手工出现",
          "steps": [
            "解行相应：学情分流器把缺口送入未完成.md 与收件箱",
            "法依程式：规划与拍板台定优先级；需工具则立变更单",
            "巧传成范：调度器解析能力并执行工作流，产物落回收站并附 manifest",
            "法依程式：验收台复跑闸门，通过并入 content 正式位或退回",
            "解行相应：投影器重建，新内容/工具边进入下一次学习"
          ],
          "output": "缺口闭合或转为有回执的待办；工具可复用；正式源只增经过验收的内容",
          "invariant": "候选稿不直进正式源；每次运行有回执；验收由接口/契约而非口头决定",
          "fail": "缺 manifest 或闸门 FAIL → 拒收并留收件箱，回退到提案"
        },
        {
          "id": "E2E-V",
          "name": "版本循环 · 方法→变更→闸门→基线→方法库",
          "trigger": "用户拍板、反复失败或方法提案",
          "steps": [
            "法依程式：决策与拍板台登记变更单与验收标准；先查工程方法库",
            "法依程式：变更流水线实现改动并调用构建器",
            "法依程式：闸门引擎跑全量闸门；FAIL 回流水线，PASS 交基线与交接",
            "法依程式：写 VERSION、更新日志、重启包、提交并推送",
            "解行相应：投影器重建，下一次学习会话加载新内容、新视图与新工具边",
            "巧传成范：涉及工具或技能变更时，按新基线更新能力目录并留存运行回执",
            "法依程式：可复用经验经确认后回写方法库，下次开工先查"
          ],
          "output": "通过闸门的版本基线、可追溯的提交、可检索的方法原则",
          "invariant": "未过闸不提交；未拍板不改目标；未明确要求不出包不部署；规则与判据各只有一处单一源",
          "fail": "任一闸门 FAIL → 阻断提交并修复；提案未批准不入方法库"
        }
      ],
      "traces": [
        {
          "id": "T1",
          "title": "一条错因如何穿过三台子系统",
          "steps": [
            "解行相应：练习判分记录错因 → 学习台账追加 → 学情分流器将同类错因标为缺口",
            "法依程式：证据汇聚器读记录 → 周复盘排优先级 → 拍板台决定补变式题或新建工具",
            "巧传成范：若需工具，调度器调用选题/组卷工作流 → 产物回收站附 manifest",
            "法依程式：验收台复跑闸门，通过后并入正式源并写基线",
            "解行相应：投影器重建，今日任务更新；下次作答验证错因是否收敛"
          ],
          "oneLine": "错因（学）→ 证据（治）→ 决策（治）→ 工具（用）→ 内容（单一源）→ 下一次学习（学）"
        }
      ],
      "identifiers": [
        {
          "id": "card",
          "name": "卡 / 题 / 专题 id",
          "source": "content/**",
          "usedBy": "解行相应视图与题库、巧传成范工具边、法依程式证据与统计",
          "rule": "同一 id 在源、投影、视图与证据中保持同一身份"
        },
        {
          "id": "capability",
          "name": "能力 id（tool / skill / workflow）",
          "source": "content/indexes/tool-index.json、config/skills.json、config/workflows.json",
          "usedBy": "巧传成范调度与执行、解行相应专题调用、法依程式验收与契约",
          "rule": "工作流 step 只引用 skill id；工具边只引用 tool id"
        },
        {
          "id": "state",
          "name": "本机状态键",
          "source": "config/state-keys.json",
          "usedBy": "解行相应动作层、法依程式状态闸门",
          "rule": "新增键先登记后使用，页面不直接读写未登记键"
        },
        {
          "id": "run",
          "name": "运行/证据回执 id",
          "source": "工作台账/工作流运行.jsonl、收件箱 manifest、记录.jsonl",
          "usedBy": "巧传成范运行账本、法依程式证据汇聚与追溯",
          "rule": "append-only，一条回执能回指来源与产物"
        },
        {
          "id": "version",
          "name": "版本 / 基线",
          "source": "VERSION、config/workbench.json",
          "usedBy": "法依程式基线与交接、全站缓存键与发布边界",
          "rule": "版本单一真源，页面与更新日志只投影"
        }
      ],
      "antiPatterns": [
        {
          "name": "三张皮",
          "sign": "卡片、工具、规则互不引用：工具边为空、治理不读记录、工具不接专题",
          "absence": "缺少接口契约与证据回写",
          "repair": "用端到端追踪 E2E 回放找断点，补桥与 carrier"
        },
        {
          "name": "工具孤岛",
          "sign": "工具跑完结果不回回收站、不写运行账本、不产生候选或回执",
          "absence": "工具生产子系统缺回收/进化闭环",
          "repair": "所有工具写回执；产物附 manifest 进回收站"
        },
        {
          "name": "治理悬空",
          "sign": "今日任务只按课表排、不读记录；周计划不引用证据；规则下不到界面",
          "absence": "治理模块脱离证据与任务流",
          "repair": "规划器必须输入证据；任务单带来源 id"
        },
        {
          "name": "内容失聪",
          "sign": "错因只停留在界面，不进未完成/收件箱；缺口闭环断了",
          "absence": "学情分流器未接台账",
          "repair": "错因与空状态必须写入缺口队列并进周复盘"
        },
        {
          "name": "规范绕过",
          "sign": "候选稿绕过验收直接进 content；工具/技能未拍板即升级",
          "absence": "统一闸门失效",
          "repair": "验收台复跑闸门；自进化必须拍板"
        }
      ],
      "checks": [
        {
          "id": "IC-1",
          "name": "桥契约闭合",
          "how": "integration.bridges 覆盖 tri-bridge.json 全部 6 个方向；每桥有 pair/carrier/contract/gate/failure",
          "gate": "build-face 校验 + check-engineering-contract"
        },
        {
          "id": "IC-2",
          "name": "闭环跨三区",
          "how": "三条 E2E 循环各跨三台子系统至少一次，且有触发、输出、不变量与失败路径",
          "gate": "build-face 校验"
        },
        {
          "id": "IC-3",
          "name": "证据同源",
          "how": "学习记录只由台账管线写；工具/工作流不直写 content；三区共享单一源",
          "gate": "check-state / check-generated / check-refs"
        },
        {
          "id": "IC-4",
          "name": "整体一致性",
          "how": "任一事实变化后生成物一致、35 条路由可达、21 项闸门全过",
          "gate": "check-generated / check-render / check-all"
        }
      ],
      "summary": "一句话：用同一目的定方向，用同一事实源定语言，用三桥契约定接口，用贯通证据定反馈，用日/周/版本三级节奏定同步，用统一闸门定放行，用方法回写定演化——三台子系统才合成一台“解行相应—巧传成范—法依程式”三位一体的完整大系统。"
    }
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
      "apply": "新模块先过四问：独立数据、独立验收、学习闭环、关系类型；法依程式面板先给工程面貌，再给三桥与闸门。",
      "gate": "check-engineering-contract"
    },
    {
      "id": "ENG-02",
      "domain": "工程方法",
      "title": "小步闭环，验证先行",
      "source": "本工程 · 闸门驱动",
      "url": "",
      "rule": "每轮只改一个可判定目标；先跑基线，再实现，再构建与全量闸门；未通过不进提交。",
      "apply": "M5D93–M5D99 每次一个主题；本轮在既有三区层级上补齐层内模块、输入输出、区内流转与区内铁律，全部进单一源再投影。",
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
