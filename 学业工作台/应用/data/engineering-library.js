window.WB_ENGINEERING_LIBRARY = {
  "schemaVersion": 3,
  "kind": "engineering-library",
  "updated": "2026-12-19",
  "title": "依法成事 · 内部架构与工程方法库",
  "note": "本文件是依法成事（界面雅号：法依程式）的单一内容源：上半部定义一外壳与三位一体各区的运行系统（组件、状态仓、运行回路、一次运行、失败路径、系统不变量）及静态分层与模块；下半部沉淀从公开课程、规范与工程实践中核过的原则和本工作台案例。原则只作决策依据，不替代闸门实测。",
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
          "components": [
            {
              "id": "router",
              "name": "会话路由",
              "type": "controller",
              "role": "解析 hash 与任务上下文，决定进入卡片、专题、练习或进度会话",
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
              "type": "pipeline",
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
              "type": "engine",
              "role": "把意图装配为一次学习会话：取卡、取题、取专题、带入上次位置",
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
              "type": "ui",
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
              "type": "engine",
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
              "type": "model",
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
              "type": "store",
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
              "type": "store",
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
              "type": "feedback",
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
              "fail": "缺数据或分片加载失败 → 明确空状态与提示；不造题、不造数、不补假进度"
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
              "fail": "无到期项 → 显示空状态并可自选练习"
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
              "fail": "未通过内容契约 → 留收件箱，不带病进正式源"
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
          ]
        },
        "layers": [
          {
            "id": "source",
            "name": "内容源层",
            "role": "唯一事实源（L1）",
            "owns": "content/knowledge、topics、quiz、exam：卡、题、专题与考试事实的唯一正文",
            "inputs": [
              "教材 / 课标 / 真题核过稿",
              "内容线交付件与收件箱验收结论"
            ],
            "outputs": [
              "content/knowledge/**",
              "content/topics/**",
              "content/quiz/**",
              "content/exam/**"
            ],
            "modules": [
              {
                "name": "知识卡与板块",
                "path": "content/knowledge/",
                "duty": "板块、卡片索引、模型、术语、逻辑链、配图清单"
              },
              {
                "name": "专题正文",
                "path": "content/topics/{YW,SX,YY,WL,HX,SW}/",
                "duty": "专题卡、方法、工具边 toolEdges 与缺口 openSlots"
              },
              {
                "name": "真实题库",
                "path": "content/quiz/",
                "duty": "banks 分库与 manifest；只收真题与核过的题，不造题"
              },
              {
                "name": "考试口径",
                "path": "content/exam/",
                "duty": "路径、意图、技能、格式、对比表与表格事实"
              }
            ],
            "gate": [
              "validate-content",
              "check-policy",
              "check-topics"
            ],
            "handoff": "只由内容线 / 主线审后并入；渲染层、工具层、证据层不得写此层。"
          },
          {
            "id": "projection",
            "name": "索引投影层",
            "role": "单向派生（L2）",
            "owns": "build-data / build-topics / build-quiz 生成 data/*.js 与按需分片",
            "inputs": [
              "content/** 内容源",
              "contracts/build-dag.json 节点顺序"
            ],
            "outputs": [
              "src/data.js",
              "data/quiz-index.js + data/quiz/*",
              "data/topic-*.js + data/topic-tools.js",
              "data/subview/*",
              "data/face.js"
            ],
            "modules": [
              {
                "name": "事实数据投影",
                "path": "scripts/build-data.mjs",
                "duty": "content 事实源 → src/data.js 与 data/card-content/"
              },
              {
                "name": "题库分片",
                "path": "scripts/build-quiz.mjs",
                "duty": "真实题库 → quiz-index.js 与按需加载分片"
              },
              {
                "name": "专题投影",
                "path": "scripts/build-topics.mjs",
                "duty": "专题正文 → topic-index.js、topic-*.js、topic-tools.js"
              },
              {
                "name": "视图切片",
                "path": "scripts/build-subview.mjs",
                "duty": "模型视图按学科切片 → data/subview/"
              },
              {
                "name": "工程面貌投影",
                "path": "scripts/build-face.mjs",
                "duty": "face 与 engineering-library 校验 → data/face.js、data/engineering-library.js"
              },
              {
                "name": "辅助索引",
                "path": "scripts/build-map.mjs · build-card-brief.mjs · build-figures.mjs · build-card-book.mjs",
                "duty": "逻辑地图、卡片简报、配图并库、按册索引"
              }
            ],
            "gate": [
              "check-generated",
              "check-budget",
              "check-refs"
            ],
            "handoff": "单向派生，只在源上改；生成物不手改；新增投影先登记 build-dag 节点与 outputs。"
          },
          {
            "id": "view",
            "name": "学习视图层",
            "role": "读与练（L3）",
            "owns": "knowledge / card / board / topic / practice 视图与答题、标记、筛选",
            "inputs": [
              "src/data.js 与按需分片",
              "外壳注入的 ctx、路由与动作层"
            ],
            "outputs": [
              "页面视图",
              "data-action 交互事件",
              "经 store 写入的本地学习状态"
            ],
            "modules": [
              {
                "name": "知识入口",
                "path": "src/modules/knowledge.js · subject.js · subview.js · board.js",
                "duty": "板块 / 学科 / 模型视图 / 章节目录的导航与筛选"
              },
              {
                "name": "学习主视图",
                "path": "src/modules/card.js · topic.js · methods.js · map.js · figures.js · periodic.js · lab.js",
                "duty": "卡片、专题、方法、逻辑地图、配图、周期表与实验视图"
              },
              {
                "name": "练习与输出",
                "path": "src/modules/practice.js · export-ui.js · pack-render.js",
                "duty": "真实题库练习、导出界面与打包渲染"
              },
              {
                "name": "外壳共享能力",
                "path": "src/router.js · registry.js · actions.js · store.js",
                "duty": "路由、视图注册、动作派发与本地状态（由外壳提供）"
              }
            ],
            "gate": [
              "check-actions",
              "check-render",
              "check-modules",
              "check-payload"
            ],
            "handoff": "只读 ctx 与投影数据；交互走 data-action；跨区联动走 tri-rail，不互读模块内部状态。"
          },
          {
            "id": "evidence",
            "name": "学习证据层",
            "role": "学情回流（L4）",
            "owns": "学习记录、错因、复习队列、速记候选",
            "inputs": [
              "答题结果与判分",
              "掌握标记、任务勾选、速记与复盘文本"
            ],
            "outputs": [
              "localStorage（state-keys.json 登记）",
              "工作台账/学习记录/记录.jsonl",
              "收件箱/当日 候选",
              "未完成.md 缺口条目"
            ],
            "modules": [
              {
                "name": "本地学习状态",
                "path": "src/store.js · config/state-keys.json",
                "duty": "任务、进度、标记与偏好；键全部登记，导出导入字节一致"
              },
              {
                "name": "记录写入管线",
                "path": "scripts/study-report.mjs · append-note.mjs · study-backfill",
                "duty": "学习记录、速记与补录只追加；浏览器不直写台账"
              },
              {
                "name": "回流与缺口",
                "path": "工作台账/未完成.md · 收件箱/ · src/modules/progress.js",
                "duty": "错因进复习队列、缺口进收件箱与未完成队列，学情在 progress 汇总"
              }
            ],
            "gate": [
              "check-state",
              "check-generated",
              "check-numbers"
            ],
            "handoff": "证据只追加不覆盖，空样本写 n/a 不造数；回写内容必须经收件箱验收，不直接改 content/。"
          }
        ],
        "flow": [
          {
            "step": "1 读源",
            "detail": "内容源层给出卡、题、专题与考试口径的唯一事实。"
          },
          {
            "step": "2 投影",
            "detail": "build-* 生成 data.js、专题投影、视图切片与按需分片。"
          },
          {
            "step": "3 学习",
            "detail": "路由进学习视图：看卡 → 练题 → 标掌握 → 记速记。"
          },
          {
            "step": "4 留证",
            "detail": "store 落本地状态，记录管线写台账与当日收件箱。"
          },
          {
            "step": "5 回流",
            "detail": "错因进复习队列，内容缺口进未完成队列并回给内容线。"
          }
        ],
        "rules": [
          "内容源只此一份；投影可重建，生成物不手改。",
          "题只来自真实题库，不造题、不造数；自产题隔离在 content/quarantine/。",
          "视图不直接写 content/ 与台账；写操作走动作层与记录管线。",
          "新增内容类型先登记 schema / manifest 与投影脚本，再进视图。"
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
          "components": [
            {
              "id": "registry",
              "name": "能力注册表",
              "type": "registry",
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
              "type": "controller",
              "role": "把点击 / 任务 / 工作流分成内嵌工具、工作流、外包或拒绝",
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
              "type": "adapter",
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
              "type": "engine",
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
              "type": "adapter",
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
              "type": "store",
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
              "type": "store",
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
              "type": "gate",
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
              "type": "feedback",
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
              "fail": "能力 id 未登记 → 如实显示尚未入库；步骤失败 → 停止并写失败回执"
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
              "fail": "缺 manifest 或闸门 FAIL → 拒收并留收件箱"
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
              "fail": "未拍板 → 提案挂起，不自动改产品"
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
          ]
        },
        "layers": [
          {
            "id": "catalog",
            "name": "能力目录层",
            "role": "能力定义（T1）",
            "owns": "content/indexes/tool-index.json、config/skills.json：工具与能力 id",
            "inputs": [
              "工具接入申请",
              "外部交付与脚本实现"
            ],
            "outputs": [
              "content/indexes/tool-index.json",
              "content/toolbox/registry.json",
              "config/skills.json"
            ],
            "modules": [
              {
                "name": "教学工具目录",
                "path": "content/indexes/tool-index.json · content/toolbox/registry.json",
                "duty": "工具 id、名称、说明与入口；工具 id 全局唯一"
              },
              {
                "name": "可执行能力",
                "path": "config/skills.json",
                "duty": "skill id、命令、验收标准与产出位；工作流只引用 id"
              },
              {
                "name": "专题工具边",
                "path": "content/topics/**/toolEdges",
                "duty": "声明工具用在专题哪些节点、以什么模式使用"
              }
            ],
            "gate": [
              "check-refs",
              "check-topics"
            ],
            "handoff": "目录只登记定义与验收，不写学科正文；命令只存 skills.json，不复制到工作流。"
          },
          {
            "id": "workflow",
            "name": "编排层",
            "role": "流程编排（T2）",
            "owns": "config/workflows.json：有序 skill 链，步骤只引用能力 id",
            "inputs": [
              "config/skills.json 的 skill id",
              "任务触发时机与 failFast 声明"
            ],
            "outputs": [
              "config/workflows.json",
              "工作台账/工作流运行.jsonl",
              "交付回执"
            ],
            "modules": [
              {
                "name": "工作流定义",
                "path": "config/workflows.json",
                "duty": "有序步骤、failFast、optional、skipOn；步骤只引用 skill id"
              },
              {
                "name": "运行与分流",
                "path": "scripts/run-workflow.mjs · scripts/outsource-route.mjs",
                "duty": "按链执行并记运行；开工先判外包优先分流"
              },
              {
                "name": "运行回执",
                "path": "工作台账/工作流运行.jsonl",
                "duty": "只追加：工作流、步骤、结果、时间与失败点"
              }
            ],
            "gate": [
              "check-actions",
              "check-engineering-contract"
            ],
            "handoff": "编排不直接改产品与 content/；任一必需步骤失败即停并写回执。"
          },
          {
            "id": "run",
            "name": "执行视图层",
            "role": "调用执行（T3）",
            "owns": "toolbox 视图、工具内嵌、专题工具边与当前页上下文",
            "inputs": [
              "工具目录与 data/topic-tools.js 投影",
              "当前页上下文与选中内容"
            ],
            "outputs": [
              "工具调用结果",
              "专题节点旁的工具入口",
              "页内助手直达请求"
            ],
            "modules": [
              {
                "name": "工具台",
                "path": "src/modules/toolbox.js",
                "duty": "按目录展示工具、内嵌打开并传递当前页上下文"
              },
              {
                "name": "专题工具桥",
                "path": "src/modules/tool-bridge.js",
                "duty": "按 data/topic-tools.js 在专题节点旁注入工具入口"
              },
              {
                "name": "助手与联动",
                "path": "src/assistant.js · src/tri-rail.js",
                "duty": "页内助手的做题直达、速记直达与三区联动入口"
              },
              {
                "name": "工具本体",
                "path": "工具链/巧传成范/",
                "duty": "工具与子台服务的实现，由能力 id 接入工作台"
              }
            ],
            "gate": [
              "check-actions",
              "check-render",
              "check-payload"
            ],
            "handoff": "只调用能力与读目录；结果交回收层，不在视图里直接并入正式源。"
          },
          {
            "id": "return",
            "name": "产物回收层",
            "role": "候选回收（T4）",
            "owns": "收件箱候选稿、运行回执、待转交登记",
            "inputs": [
              "工具产出",
              "工作流运行回执",
              "外包与子线回稿"
            ],
            "outputs": [
              "收件箱/<日期>-<主题>/ 候选稿 + manifest",
              "工作台账/* 登记",
              "审核后并入 content/ 正式位"
            ],
            "modules": [
              {
                "name": "候选回收",
                "path": "收件箱/",
                "duty": "候选稿、manifest 与回执；保留原件，不代改"
              },
              {
                "name": "验收并入",
                "path": "主线 / 内容线复核 → content/",
                "duty": "独立复跑闸门后并入正式位；未通过留收件箱"
              },
              {
                "name": "自进化沉淀",
                "path": "工作台账/进化扫描.json · Skill变更.jsonl · 本地AGENTS/.skills/",
                "duty": "提案 → 拍板 → 修改 → 闸门 → 记录；不自动改产品"
              }
            ],
            "gate": [
              "check-generated",
              "check-refs",
              "validate-content"
            ],
            "handoff": "工具不代写正式位；回收必须带 manifest 与验收结论，主线审后并入。"
          }
        ],
        "flow": [
          {
            "step": "1 登记",
            "detail": "工具或脚本先在能力目录登记唯一 id、命令、验收与产出位。"
          },
          {
            "step": "2 编排",
            "detail": "工作流按 skill id 串步骤，声明 failFast 与可选步骤。"
          },
          {
            "step": "3 执行",
            "detail": "执行视图带当前页上下文调用，或按外包规则派发回稿。"
          },
          {
            "step": "4 回收",
            "detail": "产物落收件箱候选稿 + manifest + 回执。"
          },
          {
            "step": "5 验收",
            "detail": "主线 / 内容线独立复跑闸门，过则并入正式源，未过留件。"
          }
        ],
        "rules": [
          "一个能力一个 id；目录、工作流、视图三处只引用不复制。",
          "工具与工作流不直接改 content/；产物先进收件箱候选位。",
          "外包与子线回稿必须附回执，主线独立复跑验收后并入。",
          "无验收判据、无输出位的一次性任务不硬登记为能力。"
        ]
      },
      {
        "id": "governance",
        "name": "法依程式",
        "alias": "依法成事",
        "verb": "依 / 建",
        "question": "个人学习系统按什么目标运转，工作台自身按什么规矩建设？",
        "mission": "把个人学习系统与工作台自身建设放进同一套治理：学习侧管目标、范围、任务与复盘；建设侧管版本、契约、构建、闸门与交接；方法库为两侧提供可查依据。",
        "system": {
          "kind": "治理控制机（双闭环）",
          "metaphor": "规则约束下，证据驱动学习计划，闸门驱动工作台建设；所有结果回写证据、基线与方法库",
          "input": "学习证据、用户目标与拍板、变更需求、构建 / 闸门报告",
          "output": "今日任务与周计划、通过的变更与基线、决策台账、方法库更新",
          "components": [
            {
              "id": "rules",
              "name": "规则与契约引擎",
              "type": "constraint",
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
              "type": "telemetry",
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
              "type": "engine",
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
              "type": "control",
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
              "type": "knowledge",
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
              "type": "pipeline",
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
              "type": "pipeline",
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
              "type": "gate",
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
              "type": "store",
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
              "type": "gate",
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
              "fail": "记录为 0 条 → 如实标 n/a，不造自进化结论"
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
              "fail": "任一闸门 FAIL → 阻断提交，修复后重跑；未拍板不改目标"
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
              "fail": "未经确认的提案不写入方法库"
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
          ]
        },
        "layers": [
          {
            "id": "learning",
            "name": "个人学习治理",
            "role": "学习侧（G1）",
            "owns": "工程面貌、范围口径、今日任务、周复盘、未完成清单、学习记录",
            "inputs": [
              "学习证据（记录.jsonl 与本地状态）",
              "用户目标与拍板",
              "课程标准与考试口径"
            ],
            "outputs": [
              "今日任务与优先级",
              "周复盘结论",
              "未完成队列排序",
              "范围口径 curriculum-policy.json"
            ],
            "modules": [
              {
                "name": "目标与范围",
                "path": "content/face/engineering-face.json · contracts/curriculum-policy.json",
                "duty": "目标、核心矛盾、计划、方法、教材与考试口径"
              },
              {
                "name": "任务与节奏",
                "path": "src/modules/today.js · 工作台账/未完成.md · 收件箱/当日",
                "duty": "今日任务、课表节奏、未完成队列与当日候选"
              },
              {
                "name": "学情与复盘",
                "path": "src/modules/progress.js · 工作台账/学习记录/记录.jsonl",
                "duty": "学情驾驶舱、周复盘与证据汇总；空样本写 n/a"
              },
              {
                "name": "决策与边界",
                "path": "本地AGENTS/决策台账.md · 学业工作台/法/",
                "duty": "已拍板 / 挂起 / 待用户确认；宪法与项目指令口径"
              }
            ],
            "gate": [
              "check-policy",
              "check-state",
              "check-numbers"
            ],
            "handoff": "只读台账与本地状态，不替用户执行学习；目标与优先级变更必须用户拍板。"
          },
          {
            "id": "engineering",
            "name": "工作台建设治理",
            "role": "工程侧（G2）",
            "owns": "VERSION、contracts、build-dag、21 项闸门、决策台账、交接与重启包",
            "inputs": [
              "变更需求与收件箱补丁",
              "构建与闸门结果",
              "用户拍板与决策台账"
            ],
            "outputs": [
              "VERSION 与生成物",
              "contracts/*.json",
              "闸门报告与构建报告",
              "更新日志 / 重启包 / 接手卡"
            ],
            "modules": [
              {
                "name": "版本与契约",
                "path": "VERSION · config/workbench.json · contracts/*.json",
                "duty": "版本单一源、模块契约、所有权、三桥、预算、构建 DAG 与闸门目录"
              },
              {
                "name": "构建链",
                "path": "scripts/build-all.ps1 · contracts/build-dag.json",
                "duty": "按 DAG 拓扑构建；幂等模式校验输出哈希不变"
              },
              {
                "name": "闸门与验收",
                "path": "scripts/check-all.ps1 · scripts/check-modules.mjs · contracts/gate-catalog.json",
                "duty": "21 项全量闸门 + 八项原则机检；未过不进提交"
              },
              {
                "name": "留痕与交接",
                "path": "更新日志.md · 规划/治理索引.md · 本地AGENTS/{现在,工程现状,上下文入口,重启包}.md · 接手卡.json",
                "duty": "记录本轮改动、决策、基线与下一批入口"
              },
              {
                "name": "发布边界",
                "path": "学业工作台/网页版 · 发布/ · scripts/build-web.ps1",
                "duty": "网页版为独立产物；上线包只在用户明确要求时生成，不自动部署"
              }
            ],
            "gate": [
              "check-generated",
              "check-contract",
              "check-modules",
              "build-all -VerifyIdempotent",
              "check-all.ps1"
            ],
            "handoff": "按「定义 → 实现 → 构建 → 闸门 → 留痕」推进；并行线未提交改动不代提交、不回滚。"
          },
          {
            "id": "methods",
            "name": "工程方法库",
            "role": "方法侧（G3）",
            "owns": "本文件的原则卡、来源、本工作台案例与学习路径",
            "inputs": [
              "公开规范与课程（带 URL）",
              "本工作台真实案例与踩坑"
            ],
            "outputs": [
              "content/face/engineering-library.json（唯一源）",
              "data/engineering-library.js（按需投影）",
              "#build 只读面板"
            ],
            "modules": [
              {
                "name": "架构与方法单一源",
                "path": "content/face/engineering-library.json",
                "duty": "一外壳 + 三区内部架构、闭环、学习路径与原则卡"
              },
              {
                "name": "投影脚本",
                "path": "scripts/build-face.mjs",
                "duty": "逐字段校验并生成 data/engineering-library.js；字段缺失即失败"
              },
              {
                "name": "按需面板",
                "path": "src/build-arch.js · styles/module-build.css",
                "duty": "defer 注入 #build 两个折叠面板，不占入口同步载荷"
              },
              {
                "name": "回写规则",
                "path": "docs/三位一体架构.md · 本地AGENTS/.skills/principle-*",
                "duty": "新经验先改 JSON，再生成与验收；文档只作人读说明"
              }
            ],
            "gate": [
              "check-generated",
              "check-render",
              "check-payload"
            ],
            "handoff": "方法只作决策依据，结论以闸门实测为准；每条原则必须有来源、规则、落点与验收。"
          }
        ],
        "flow": [
          {
            "step": "学 → 依",
            "detail": "学习证据与内容缺口进入个人学习治理，排出优先级。"
          },
          {
            "step": "依 → 建",
            "detail": "用户拍板转成建设任务，走定义 → 实现 → 构建 → 闸门 → 留痕。"
          },
          {
            "step": "建 → 库",
            "detail": "踩坑与有效做法回写工程方法库，下次 Coder 开工先查。"
          },
          {
            "step": "依 → 学",
            "detail": "优先级与范围口径回给解行相应，形成下一轮学习任务。"
          }
        ],
        "rules": [
          "个人学习治理不替用户执行学习；建设治理不越过用户拍板改目标。",
          "版本、契约、闸门目录各只有一处单一源，其他文件只引用。",
          "每次改动必须过构建与全量闸门；未过不进提交，不留假 PASS。",
          "上线包只在用户明确要求时生成；默认不部署、不处理手机版。",
          "方法库先查后改：改 UI 查 UI / 前端，改构建查软件工程，做新模块先过工程方法。"
        ]
      }
    ],
    "loop": [
      "学：解行相应产生学习证据与内容缺口",
      "用：巧传成范按能力目录与工作流执行，产出只落候选稿",
      "依：依法成事用学习治理定优先级，用建设治理过闸门",
      "回：结果回写收件箱、台账与方法库；下一轮从证据继续"
    ],
    "schemaVersion": 3,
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
