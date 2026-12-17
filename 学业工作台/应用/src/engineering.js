/* 守中致通 · 工程推进数据（build-engineering-status.mjs 生成，勿手改） */
window.WB_ENGINEERING =
{
  "generatedAt": "2026-12-17",
  "version": "4.3.0-M5D69",
  "gates": [
    {
      "id": "generated",
      "name": "生成物与源一致",
      "cmd": "node scripts/check-generated.mjs",
      "purpose": "十项生成物哈希一致与三份文档版本同步",
      "ok": null
    },
    {
      "id": "config",
      "name": "配置同步与缓存哈希",
      "cmd": "pwsh -File scripts/build-config.ps1",
      "purpose": "版本三处同步，入口脚本与样式 ?v= 按内容哈希重写",
      "ok": null
    },
    {
      "id": "contract",
      "name": "模块契约",
      "cmd": "python scripts/check-engineering-contract.py",
      "purpose": "每个模块 source/style/data/acceptance 齐全且文件存在",
      "pass": 66,
      "fail": 0,
      "ok": true
    },
    {
      "id": "paths",
      "name": "盘符路径",
      "cmd": "node scripts/check-paths.mjs",
      "purpose": "代码与页面无盘符绝对路径、无退场路径",
      "fail": 0,
      "warn": 99,
      "ok": true
    },
    {
      "id": "numbers",
      "name": "数字单一源",
      "cmd": "node scripts/check-numbers.mjs",
      "purpose": "计数只从 data.js manifest 派生，源码不写死数字",
      "ok": null
    },
    {
      "id": "render",
      "name": "渲染与编号",
      "cmd": "node scripts/check-render.mjs",
      "purpose": "首屏必画；主路径可见文本不出现实体编号",
      "ok": null
    },
    {
      "id": "bases",
      "name": "六基底",
      "cmd": "node scripts/check-bases.mjs",
      "purpose": "六基底字段齐全、配方 100%，令牌只在基底块定义",
      "ok": null
    },
    {
      "id": "style-diff",
      "name": "风格差异",
      "cmd": "node scripts/check-style-diff.mjs",
      "purpose": "六基底两两至少 3 项差异",
      "ok": null
    },
    {
      "id": "motion",
      "name": "动效",
      "cmd": "node scripts/check-motion.mjs",
      "purpose": "单一动效实现，减弱动效完整复位",
      "ok": null
    },
    {
      "id": "subview",
      "name": "归属",
      "cmd": "node scripts/check-subview-attribution.mjs",
      "purpose": "模型视图按学科切片，各科 own 与跨科合计等于总数",
      "ok": null
    },
    {
      "id": "actions",
      "name": "动作",
      "cmd": "node scripts/check-actions.mjs",
      "purpose": "src 中每个 data-action 已登记、导航目标已注册",
      "ok": null
    },
    {
      "id": "contrast",
      "name": "对比度",
      "cmd": "node scripts/check-contrast.js",
      "purpose": "日/夜与各基底文字对比度 20 组达标",
      "ok": null
    },
    {
      "id": "modules",
      "name": "模块大小",
      "cmd": "node scripts/check-modules.mjs",
      "purpose": "模块契约与六项原则机检 6/6",
      "ok": null
    },
    {
      "id": "budget",
      "name": "首屏预算",
      "cmd": "node scripts/check-budget.mjs",
      "purpose": "data.js 体积/解析耗时与题库按需分片达标",
      "ok": null
    },
    {
      "id": "refs",
      "name": "引用",
      "cmd": "node scripts/check-refs.mjs",
      "purpose": "工具/板块/卡/方法/节全表交叉引用无悬空",
      "ok": null
    },
    {
      "id": "payload",
      "name": "载荷",
      "cmd": "node scripts/check-payload.mjs",
      "purpose": "入口同步脚本总字节与重块不超硬上限",
      "ok": null
    },
    {
      "id": "state",
      "name": "状态源",
      "cmd": "node scripts/check-state.mjs",
      "purpose": "localStorage 键登记 100%，导出导入字节一致",
      "ok": null
    },
    {
      "id": "content",
      "name": "内容契约",
      "cmd": "node ../content/scripts/validate-content.mjs",
      "purpose": "内容计数与哈希符合 content/manifest.json",
      "ok": null
    },
    {
      "id": "policy",
      "name": "教材口径",
      "cmd": "node scripts/check-policy.mjs",
      "purpose": "湖北新高考语文必背60篇、人教A版数学口径、背诵模板不越界",
      "ok": null
    },
    {
      "id": "library",
      "name": "库同步",
      "cmd": "node scripts/check-library-sync.mjs",
      "purpose": ".gitignore 与 Obsidian 隐藏同一批目录",
      "ok": null
    },
    {
      "id": "topics",
      "name": "专题源",
      "cmd": "node scripts/check-topics.mjs",
      "purpose": "content/topics 结构、引用、工具边与专题内指针可解析",
      "ok": null
    }
  ],
  "liveGates": 2,
  "totalGates": 21,
  "pending": [
    {
      "id": "U-02",
      "title": "知识库仍是 9.6 MB 单页（源）",
      "tag": "开",
      "checkedAt": "2026-12-12（仍为单体；结构定位与处置见 `收件箱\\20261212-架构-统一性判据\\`）"
    },
    {
      "id": "U-03",
      "title": "空料夹具未建立",
      "tag": "开",
      "checkedAt": "2026-12-10（未建立）"
    },
    {
      "id": "U-04",
      "title": "发布三处核验仍靠人记",
      "tag": "开",
      "checkedAt": "2026-12-10（本轮不处理）"
    },
    {
      "id": "U-13",
      "title": "路径依赖仍散在代码中",
      "tag": "开",
      "checkedAt": "2026-12-11（未开工）"
    },
    {
      "id": "U-14",
      "title": "应用化启动器未经长时间使用验证",
      "tag": "开",
      "checkedAt": "2026-12-11"
    },
    {
      "id": "U-16",
      "title": "首页模块拖动未做真机回归",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-18",
      "title": "必背与模板只有静态卡片，没有闭环",
      "tag": "半",
      "checkedAt": ""
    },
    {
      "id": "U-19",
      "title": "按册的「节」级还没有数据",
      "tag": "半",
      "checkedAt": ""
    },
    {
      "id": "U-20",
      "title": "必背剩七篇原文与注释未补",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-21",
      "title": "必背朗读只做了一篇",
      "tag": "开",
      "checkedAt": "2026-12-11（首复审 65 项 0 失败、九组 245 项 0 失败"
    },
    {
      "id": "U-22",
      "title": "必背勾「已背」与复习联动未做",
      "tag": "半",
      "checkedAt": "2026-12-11（首复审 65 项 0 失败、九组 245 项 0 失败、合宪 5/5）"
    },
    {
      "id": "U-23",
      "title": "只有三篇补了全类型句式，七篇仍是「待补原文」",
      "tag": "开",
      "checkedAt": "2026-12-11（首复审 65 项 0 失败、九组 245 项 0 失败、合宪 5/5）"
    },
    {
      "id": "U-26",
      "title": "77 包只查了本机三盘",
      "tag": "开",
      "checkedAt": "2026-12-09（本轮未再查，避免重复劳动）"
    },
    {
      "id": "U-27",
      "title": "宪法第二条是否写入「路由与协作」待用户拍板",
      "tag": "开",
      "checkedAt": "2026-12-11"
    },
    {
      "id": "U-28",
      "title": "制度件 15 件中 5 件全盘未寻回",
      "tag": "开",
      "checkedAt": "2026-12-11（登记见《数据冲突登记》#6）"
    },
    {
      "id": "U-29",
      "title": "教材 Markdown 产物被 Obsidian 索引排除",
      "tag": "开",
      "checkedAt": "2026-12-12"
    },
    {
      "id": "U-30",
      "title": "人教A版五个栏目正文标题是图形",
      "tag": "开",
      "checkedAt": "2026-12-12"
    },
    {
      "id": "U-31",
      "title": "物理目录标题区与页码区数量不等",
      "tag": "开",
      "checkedAt": "2026-12-12"
    },
    {
      "id": "U-32",
      "title": "英语词汇表音标不可还原",
      "tag": "开",
      "checkedAt": "2026-12-12"
    },
    {
      "id": "U-33",
      "title": "四本仍有同名节目录",
      "tag": "开",
      "checkedAt": "2026-12-12"
    },
    {
      "id": "U-34",
      "title": "教材原文公式与插图未抽取",
      "tag": "开",
      "checkedAt": "2026-12-13"
    },
    {
      "id": "U-35",
      "title": "必修一卡片缺成体系，逻辑链有断点",
      "tag": "开",
      "checkedAt": "2026-12-13"
    },
    {
      "id": "U-36",
      "title": "法治 P0 三项未裁决",
      "tag": "开",
      "checkedAt": "2026-12-13"
    },
    {
      "id": "U-37",
      "title": "数理 8 条存疑待原页核对",
      "tag": "开",
      "checkedAt": "2026-12-13"
    },
    {
      "id": "U-38",
      "title": "桌面吸收件的三条待落地",
      "tag": "开",
      "checkedAt": "2026-12-13"
    },
    {
      "id": "U-39",
      "title": "七级目录的 point 层未落地（2026-12-14）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-41",
      "title": "前身吸收映射表未接进产品（2026-12-14）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-44",
      "title": "练习按「节点→题」组卷缺数据字段（2026-12-14）",
      "tag": "开",
      "checkedAt": "2026-12-14（未做）"
    },
    {
      "id": "U-50",
      "title": "外部资源地图的智慧平台深链缺失（2026-12-14）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-51",
      "title": "四段卡只做了数理化 30 条样板（2026-12-14）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-52",
      "title": "化学节点边表未并进「图」（2026-12-14）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-54",
      "title": "四段卡按节匹配失效，17 条卡落不到节（2026-12-15）",
      "tag": "开",
      "checkedAt": "2026-12-15（未开工）"
    },
    {
      "id": "U-65",
      "title": "工程基建欠账（2026-12-15）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-66",
      "title": "外观与导入欠账（2026-12-15 M5D42 记账）",
      "tag": "开",
      "checkedAt": "2026-12-16"
    },
    {
      "id": "U-68",
      "title": "双线匹配显式索引（2026-12-16 M5D53 立，M5D54 更新）",
      "tag": "开",
      "checkedAt": "2026-12-16"
    },
    {
      "id": "U-69",
      "title": "HY4 剩余架构项（2026-12-16 M5D55 立）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-70",
      "title": "语文／英语多数节仍无逐篇深链（2026-12-15）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-71",
      "title": "数据未按册标记，必修一还筛不出来",
      "tag": "半",
      "checkedAt": ""
    },
    {
      "id": "U-72",
      "title": "测试法第二十三、二十四条有判据、没有执行器",
      "tag": "开",
      "checkedAt": "2026-12-11（首复审 65 项 0 失败、九组 245 项 0 失败、合宪 5/5）"
    },
    {
      "id": "U-73",
      "title": "数据冲突 #1–#3 仍是待修壳",
      "tag": "开",
      "checkedAt": "2026-12-11（未动，仅登记）"
    },
    {
      "id": "U-74",
      "title": "19 条样板卡无 secId、图注超 12 字（2026-12-15）",
      "tag": "开",
      "checkedAt": ""
    },
    {
      "id": "U-75",
      "title": "学习速记附件文本摘录保存后需重绘才显示（2026-12-16 M5D60 记账）",
      "tag": "开",
      "checkedAt": "2026-12-16（CDP 实测摘录与文件内容一致）"
    },
    {
      "id": "U-76",
      "title": "百度搭子《学习闭环改造指令 v1》待评估取舍（2026-12-16 M5D60 记账）",
      "tag": "开",
      "checkedAt": "2026-12-16（已读原文并入 U-76，本轮未实施）"
    },
    {
      "id": "U-78",
      "title": "Trae 上线后五条意见待取舍（2026-12-16，2026-12-17 M5D62 部分收口）",
      "tag": "半",
      "checkedAt": "2026-12-17（M5D62：build-all 幂等、check-all 19 FAIL 0、build-web 生成且卫生门禁通过）"
    },
    {
      "id": "U-79",
      "title": "配图与内容线余项待并库（2026-12-17 M5D63 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（M5D63：check-all 19 项 FAIL 0；无头实测 #figures 与节详情通过）"
    },
    {
      "id": "U-80",
      "title": "必修一范围收口：越界卡片与题目另册归档（2026-12-17 智能体巡检立）",
      "tag": "开",
      "checkedAt": "2026-12-17（未收口）"
    },
    {
      "id": "U-81",
      "title": "节—板块—题归属缺口（2026-12-17 智能体巡检立）",
      "tag": "开",
      "checkedAt": "2026-12-17（未收口）"
    },
    {
      "id": "U-82",
      "title": "配图挂节与来源余项（2026-12-17 智能体巡检立）",
      "tag": "开",
      "checkedAt": "2026-12-17（部分收口）"
    },
    {
      "id": "U-83",
      "title": "法依程式与工程面板可见性（2026-12-17 智能体巡检立）",
      "tag": "开",
      "checkedAt": "2026-12-17（全量目录可见性已补；法治台账入口与 U-21 残留仍待做）"
    },
    {
      "id": "U-84",
      "title": "资源、模板与工具箱口径清理（2026-12-17 智能体巡检立）",
      "tag": "开",
      "checkedAt": "2026-12-17（部分收口）"
    },
    {
      "id": "U-85",
      "title": "六项原则 Skill 等待真实学习反馈触发首轮迭代（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（v2 与周报已落地，未触发 Skill 更新）"
    },
    {
      "id": "U-86",
      "title": "V4 学情驾驶舱等待真实使用反馈（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（功能落地，待真实使用）"
    },
    {
      "id": "U-87",
      "title": "V4 子智能体审计待逐条收口（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（清单已登记，未开始逐条收口）"
    },
    {
      "id": "U-88",
      "title": "学情页尚未读台账/周报（V4.1 学习闭环线 D1，2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（V4.1 已登记，未落地）"
    },
    {
      "id": "U-89",
      "title": "语文必背 60 篇覆盖不足（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（清单已上屏，内容待补）"
    },
    {
      "id": "U-90",
      "title": "数学与理科范围收口（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（审计完成，待内容批次）"
    },
    {
      "id": "U-91",
      "title": "答题格式与外部资料待核（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（已在考试分栏标待核，未修复来源）"
    },
    {
      "id": "U-93",
      "title": "考试事实层尚未进内容契约与分片预算（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（事实层已落，契约待补）"
    },
    {
      "id": "U-94",
      "title": "专题只落数学函数一例，其余五科与缺口待补（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（V4.2 首例落地，待扩面）"
    },
    {
      "id": "U-95",
      "title": "显示大改后的模块级版式仍待逐页精修（2026-12-17 立）",
      "tag": "开",
      "checkedAt": "2026-12-17（基础显示层已落，逐页精修待做）"
    }
  ],
  "decisions": [
    {
      "date": "2026-12-17",
      "title": "V4.3 显示与信息排版整改（M5D69）",
      "decision": "信息按「先结论/结构，再细节，配图按需」排布；全局版式覆盖统一落 `styles/read.css`（最后加载、不改基底令牌），细则唯一源 `docs/信息显示与排版规范.md`；逻辑地图与结构图只用文字节点与连线，禁止任何 `<image>`/`<img>`/`<foreignObject>`，解行相应 `data-kn-map` 必须排在配图之前；卡片/实验卡/深化视图/节详情配图默认用 `<details>` 收起，`#figures` 配图库作为唯一集中看图入口；右栏重复「原则」卡移除；`check-render` 增地图无图与结构图顺序判据。本轮只做基础显示层与关键路径，模块级逐页精修立 `U-95` 继续。"
    },
    {
      "date": "2026-12-17",
      "title": "V4.2 专题化内容架构与三区三桥（M5D68）",
      "decision": "专题不新增顶层产品域，归「解行相应」；路由 `#subject/<CODE>/topic` 与 `#topic/<id>`；五类模板（object-matrix / process-condition / method-variant / text-item / writing-block）不搞六科同构；首例数学·函数专题按人教A版必修第一册（B 版只作方法补充）；既有卡/题/图/方法/工具只引用不复制，缺口如实写待补；专题数据按学科分片、defer 加载，不增首屏同步载荷；工具反向索引用 `content/topics` 的 `toolEdges` 构建生成 `data/topic-tools.js`，工具产出只作候选稿落收件箱；`contracts/tri-bridge.json` 为六桥唯一契约，法依程式只读投影「三桥／人的系统」，`记录.jsonl` 留本地且浏览器不直接写；新增 `check-topics.mjs` 为第 21 项闸门，构建 DAG 13 节点，`check-render` 34 条路径。"
    },
    {
      "date": "2026-12-17",
      "title": "V4.1 工程架构升级（M5D67）",
      "decision": "升 `4.1.0-M5D67`，把已收集的答题格式、考点辨析、知识表与必背口径接进六科「考试」子视图（`#subject/<科>/exam`），语文额外给必背 60 篇清单；建立教材口径单一源 `contracts/curriculum-policy.json`（湖北省武汉市新高考全国卷；数学人教A版为主、人教B版仅作方法补充；语文必背 60 篇=文言 20+诗词曲 40，古诗词诵读 19 首在列，《沁园春·长沙》课内拓展）；新增第 20 项闸门 `check-policy.mjs`，`check-all` 与 `gate-catalog` 同步为 20 项；`append-note --from-progress` 把 `#progress` 导出 JSON 归档为复盘记录。"
    }
  ]
};
