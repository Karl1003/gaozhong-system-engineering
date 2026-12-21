/* 守中致通 · 工程推进数据（build-engineering-status.mjs 生成，勿手改） */
window.WB_ENGINEERING =
{
  "generatedAt": "2026-12-21",
  "version": "5.0.0-M5D148",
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
      "purpose": "每个模块 source/style/data/acceptance 齐全且文件存在；模块内嵌静态页引用与项目技能分包可定位",
      "pass": 71,
      "fail": 0,
      "ok": true
    },
    {
      "id": "paths",
      "name": "盘符路径",
      "cmd": "node scripts/check-paths.mjs",
      "purpose": "代码与页面无盘符绝对路径、无退场路径",
      "fail": 0,
      "warn": 119,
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
      "purpose": "模块契约与八项原则机检 8/8（含工程化与代码优先）",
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
      "purpose": "湖北新高考语文必背篇目、人教A版数学口径、背诵模板不越界",
      "ok": null
    },
    {
      "id": "sound",
      "name": "声音策略",
      "cmd": "node scripts/check-sound.mjs",
      "purpose": "提示音与 BGM 清单、授权登记、逐曲增益、分基底选曲与实验音效桥接一致",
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
  "totalGates": 22,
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
      "id": "U-21",
      "title": "必背朗读只做了一篇",
      "tag": "半",
      "checkedAt": ""
    },
    {
      "id": "U-22",
      "title": "必背勾「已背」与复习联动未做",
      "tag": "半",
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
      "title": "必修一范围收口：越界卡片另册归档（2026-12-17 智能体巡检立；M5D74 题目部分已随隔离作废）",
      "tag": "开",
      "checkedAt": "2026-12-17（未收口）"
    },
    {
      "id": "U-81",
      "title": "节—板块归属缺口（2026-12-17 智能体巡检立；M5D74 题目部分已作废）",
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
      "title": "七项原则 Skill 等待真实学习反馈触发首轮迭代（2026-12-17 立）",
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
      "title": "V4 子智能体审计待逐条收口（2026-12-17 立，2026-12-18 M5D91 部分收口）",
      "tag": "半",
      "checkedAt": "2026-12-18（M5D91；语文另册与英语 Welcome Unit 已修）"
    },
    {
      "id": "U-89",
      "title": "语文必背覆盖不足（2026-12-17 立；2026-12-18 M5D86 推进；2026-12-21 M5D131 范围澄清；2026-12-21 M5D135 音频补齐）",
      "tag": "半",
      "checkedAt": "2026-12-21（M5D135：必背页主从改版 + 16 篇朗读入库；`check-usability`、`build-all -VerifyIdempotent`、`check-all` 待本轮重跑）"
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
      "id": "U-94",
      "title": "专题缺口/槽位回填与 20 个专题维护（2026-12-17 立，2026-12-18 并库后更新）",
      "tag": "半",
      "checkedAt": "2026-12-18（20 个专题 build-topics + check-topics FAIL 0）"
    },
    {
      "id": "U-97",
      "title": "BGM 听感确认与登高音频公开使用前复核（2026-12-20 立）",
      "tag": "开",
      "checkedAt": "2026-12-20（`check-sound` PASS、`check-all` 22 项 FAIL 0；详见 `学业工作台/收件箱/20261220-音频落地/说明.md` 与 `学业工作台/收件箱/20261220-必背音频/说明.md`）"
    },
    {
      "id": "U-98",
      "title": "信息处理统一方案未建立（2026-12-21 立，2026-12-21 修订）",
      "tag": "开",
      "checkedAt": "2026-12-21（Junction 三个可枚举；`validate-content.mjs` errors 0；`check-generated.mjs` FAIL 0；`合宪自检.mjs` SC-01~05 全过；`sync-labs.mjs --check` PASS；`merge-labs.mjs --check` PASS；`knowledge-pack-intake.mjs --check` PASS：7 包/51 概念候选/22 表/26 例题/7 方法）"
    }
  ],
  "decisions": [
    {
      "date": "2026-12-20",
      "title": "全局面板布局补齐与异步自动接入（M5D123）",
      "decision": "总览小面板拖动/大小/收起/重置/持久化能力继续全站通用；题库侧栏、专题列、学科目录章卡纳入 `AUTO_GROUPS`，不把总览专属「版式皮肤」全局下放以保持基底统一；整卡 `<a>/<button>`、答案选项、步骤条、逻辑导航不启拖（遵守规则 7 排除链接/按钮/文字标签）；`initAll` 在 `#view` 挂 `MutationObserver` 自动接入异步渲染与局部重绘的新面板组；`check-usability` 登记 15 个面板组与动态接入机检。"
    },
    {
      "date": "2026-12-20",
      "title": "全站页面重排与题库加载修复（M5D113）",
      "decision": "按「首屏先给主内容、信息分级与渐进披露」重排 15 个页面；题库 lazy-load 修复 `old.dataset` 空引用。"
    },
    {
      "date": "2026-12-20",
      "title": "基础可用性清理、全局功能清单与工具/解行布局收口（M5D112）",
      "decision": "页面按钮/统计格必须有真实动作（总览四格接学情/focus-next/start-review/`#practice`，侧栏补真实题库）；新增 `src/func-catalog.js` 与侧栏「功能」按钮作为全局功能总入口，列表项必须接真实路由或动作；工具列表卡不铺专题/板块关系碎字，关系只在工具详页显示；巧传成范改搜索 + 真过滤分组 chip + 紧凑常用行 + 单组工具卡，固定/悬浮图标悬停/聚焦才露；知识/工具/法依/方法/状态页头改 `.page-tools`，不留空白页头条；离开巧传成范清 `toolInline`。本轮未出上线包、未部署。"
    }
  ]
};
