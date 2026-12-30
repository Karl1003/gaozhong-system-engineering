---
name: engineering-playbook
description: 高中系统工程的工程经验与交付手册：把真实故障、构建闸门、接口契约、提交推送和复盘沉淀成可复用规则。用户说工程经验、工作经验、交付经验、怎么改代码、怎么验收、怎么避免返工、把经验做成规则时使用；动工前也可先读。
---

# 高中系统工程 · 工程经验手册

## 用途

把已经踩过的坑变成下一次更快的路径。只写本项目验证过的经验，不写空泛原则；每条经验必须有「现象 → 根因 → 规则 → 机检」四段。

## 一条真事的工作顺序

1. **定真事**：问「明天哪件学习任务更快或更省力」，答不出不做；一轮只做一件。
2. **找单一源**：先读 `本地AGENTS/上下文入口.md`、`决策台账.md` 最新三条、`现在.md` 与 `未完成.md` 的开项；定位唯一源后再改。
3. **先看契约**：模块改 `contracts/module-contract.json`，内容改 `content/`，口径改 `contracts/curriculum-policy.json`，目录改 `目录总账.md`；不在生成物上打补丁。
4. **小步改源**：删旧路径、不留兼容双轨；后端无注释，前端只写「为什么」；不写死计数。
5. **用闸门验收**：专项脚本 → `pwsh scripts/build-all.ps1 -VerifyIdempotent` → `pwsh scripts/check-all.ps1`，末行 `FAIL 0` 才交付；页面改动要真浏览器验证。
6. **收工记账**：更新 `现在.md`、`更新日志.md`、决策台账或未完成；只 `git add` 本轮路径，提交后核对 `HEAD = origin/main`。
7. **反馈升级**：同类故障第二次出现，才升级成规则写入对应 Skill；一次只改一条，并留下验证命令。

## 项目验证过的经验

| 经验 | 真实现象 | 根因 | 规则与机检 |
| --- | --- | --- | --- |
| 门面数字必须派生 | 侧栏写死「970 题」与实际 1,123 对不上 | 计数手写、闸门没扫外壳页 | 页面数字只从 `status.json`/`data.js` 派生；`check-numbers` 扫描源码与外壳 |
| 删入口要删全局引用 | 删掉练习后 `#subject/*` 空页 | `subject.js` 仍调用已删除的全局函数 | 删能力时全仓搜调用；真实浏览器 `check-render` + 控制台零错误 |
| 生成物不手改 | 文档计数、哈希、版本头反复过期 | 手改生成物或口径多源 | 改 `content/` 或 `contracts/` 后重建；`check-generated` 守三份版本头 |
| 闸门失败先修根因 | 阈值一抬就绿，下一轮又红 | 把闸门当障碍 | 红项不改阈值，修源或修契约；构建幂等哈希比对 |
| 体量有硬上限 | `app.js` 越写越大 | 新逻辑都塞主文件 | 新模块拆包登记 `module-ownership.json`；`check-modules` 守基线只降不升 |
| 页面先结构后配图 | 导图被配图覆盖 | 装饰优先于阅读 | 地图/结构图只用文字节点；配图按需折叠；`check-render` 守顺序 |
| 自产资源先对齐考纲 | 自产题与湖北卷不适配 | 产出前没有真题口径验收 | 先对口径与闸门再接活动区；不合适的整体隔离（见 `决策台账`） |
| 变更要同步口径 | 文档写 1,123 题、界面已隔离 | 代码改了文档没改 | 一轮改动同步文档、契约、台账；`check-generated`/`check-topics` 兜底 |
| 自动运行要留痕 | 跑完没记录，看不出好坏 | 只靠人记 | 工作流写 `工作台账/工作流运行.jsonl`，`run-workflow --report` 生成反馈 |
| 反馈先聚类再改 Skill | 一次失败就改规则，规则越堆越乱 | 把一次性排障当长期规则 | 同信号 ≥2 次才提案；`workbench-evolve` 生成提案，人确认后应用 |
| 建议选择状态只留一处 | 总览按 `prefs.swap` 选候选，顶栏另用 `nextBestCursor`，两处对「换一个」给出不同结果 | 同一选择状态两套实现；开始学习后旧偏移还会盖过活动块 | 顶栏与主卡共用 `prefs.swap`，`startBlock/resumeBlock` 归零；`check-usability` + `check-modules --only=实用性/一体化` |
| 新手引导要分步停靠 | 首次打开直接把全部功能讲完，用户只记得一堆字；或只做一次性提示，过后无法重看 | 把引导当静态说明页，没有决策停步与重看入口；弹层未纳入模态判定会漏快捷键 | 先架构后板块、决策步停一次、随时跳过、设置/命令面板可重看；弹层纳入 `wbHmiModalOpen`/全局快捷键与状态键；`check-usability` + 真实 Edge 首开/重看 |

## 常见反模式

- **为了「架构更完整」开工**：用户要的是明天那件真事更快，不是更多模块。
- **在生成物上打补丁**：`src/data.js`、`data/subview/*`、`config/*.js` 等改了也会被下一次构建覆盖。
- **双份实现**：同能力有两条路径，路由/状态/主题各维护一套，必然漂移。
- **把未知写成完成**：没跑闸门、没看页面就写「已验收」；必须给证据数字或路径。
- **只改代码不改口径**：界面、文档、台账、版本头任一过期，后续接手就误判。
- **假设外部平台会自动同步**：本机、GitHub、线上是三个边界；不自动部署，推送后核对 `HEAD = origin/main`。

## 验收与留痕

```powershell
cd 学业工作台/应用
pwsh scripts/build-all.ps1 -VerifyIdempotent
pwsh scripts/check-all.ps1
```

- 证据最小集：目的、判据、证据；命令输出末行数字、产物路径、commit。
- 长期规则进 `本地AGENTS/决策台账.md`；待办进 `工作台账/未完成.md`；版本变更进 `学业工作台/更新日志.md`。
- 经验要变成能力时：先写本手册，再由 `workbench-evolve` 提案把可操作规则落进对应 Skill。

## 自进化

- 触发信号：同一类故障第二次出现；闸门/脚本能替代人工检查；实测数字推翻旧口径。
- 一次只升级一条规则，目标 Skill 只有一个；应用后跑 `skill-packager` 校验与对应专项脚本。
- 在 `## 变更` 记：日期 · 信号 · 改动 · 验证。

## 变更

- 2026-12-17：建立；汇总 M5D63～M5D74 的真实现象与反模式，形成可复用工程经验。
- 2026-12-23：补充「设置页合并与轮播改造」三条实测坑：①DOM 根元素没有 `setTimeout/setInterval`，模块里 `bind(root)` 必须取 `root.ownerDocument.defaultView`，否则整页绑定中断；②合并页签时同步改 `bindDesktopPane/hydrateSoftwarePane` 的 `data-pane` 选择器与 `open('software')` 兼容映射，旧页签 CSS/调用方一处不落；③旧设置项隐藏面板改由面板收起列表单源后，移除 `apply()` 的 body `hide-*` 开关并做一次性迁移，未迁移会丢用户原有隐藏偏好；④真实浏览器审计带 `?t=...` 刷新，防同哈希无刷新导致旧 JS 残留误判。
- 2026-12-23：补充「字体系统与就地调字」三条实测坑：①`styles/bases.css` 等基底样式会用 `html[data-base] .overview-copy h1/page-head h1/section-title h2{font-family:var(--font-body)}` 直接顶掉全局标题字族，且 `[data-base]` 的 `--display:var(--font-body)` 会压过 `:root`；新增角色令牌要放 `config/fonts.css` 并用 `--type-*`，局部改字时必须对作用域与后代加 `!important` 才能压过基底直接规则；②字体文件与 `@font-face` 放 `config/fonts.css` + `assets/fonts`，`styles/*.css` 不得再定义 `--font-body`（`check-bases` 判越权），新增西文字体同步 `config/fonts-catalog.json` 与 `来源与许可.md`；③就地触发器不要塞进 `h1`/`p` 等正文语义节点（会把 `Aa` 混进 textContent 与可访问名），应给外层容器加 `data-type-scope`，触发器绝对定位贴在容器边缘、弹层挂 body 并做视口夹取。
- 2026-12-23：补充「建议选择状态单源」实测：顶栏若另设 cursor，总览与顶栏会对同一「换一个」给出不同结果；开始学习块后旧 `swap` 偏移还会盖过活动块（优先 5 的 resume 候选），故在 `startBlock/resumeBlock` 统一归零，并把 `ls-dismiss` 暴露给命令面板与页内助手，不留「有动作无入口」。
- 2026-12-23：补充「新手引导」实测：弹层追加到 body 后仍要同步 `chrome.js` 的 `wbHmiModalOpen`、`app.js` 的 `modal` 判定与 `settings.js` 的 `Ctrl+,` 让行，否则按键会穿透；设置关闭后 `document.activeElement` 可能落在隐藏节点，归还焦点前必须检查 `getClientRects().length`，否则焦点掉回 body；引导 JS 静态文案避免出现形如编号的字符串，防止 `check-render` 的 ID 扫描误报（本实现未命中）。
- 2026-12-23：补充「点字改字与全键盘调字」两条实测坑：①点选到的细粒度文字块必须打 `data-tf-pick="1"` 并设 `data-tf-bound="1"`，否则 `scan()` 会把它当普通作用域并在段内追加 `.tf-trigger`，污染文本与朗读；重放键用 `pick.<route>.<tag>.<textHash>.<seq>`，仅在当前路由有 pick 键时才构建候选映射，避免每页全量扫描；②点选拦截要在 `document` 捕获阶段处理并在命中后 `stopImmediatePropagation()`，否则会触发按钮/卡片自身点击；键盘流程用块级候选（标题/段落/列表/表格/引用），不要纳入 `button/a/summary`，否则 ↑↓ 首项会落在「今日页设置」等控件上；弹层挂 body 后要 `tabIndex=-1` 主动聚焦、Esc/关闭回原焦点，小屏加 `max-height` 滚动。
- 2026-12-23：补充「中英字体扩充与场景配对」三条实测坑：①`styles/bases.css` 的 `[data-base="coldlight"] { --font-body: 'Microsoft YaHei UI' … }` 会压过 `config/fonts.css` 的 `:root --font-body`，新增中西配对 token 必须用独立角色变量（`--font-ui/display/reading/accent...`）；②`styles/increments.css` 里冷光按钮存在高优先级强规则 `html[data-base="coldlight"][data-theme] .btn { font-family: var(--font-body,…) !important }`，场景字体要生效需把该规则改读 `--type-ui`（或同级强规则），否则计算字体仍是系统雅黑；③新增字体子集统一用 `fontTools.subset --unicodes-file=<应用实际字符> --flavor=woff2 --no-hinting --desubroutinize --layout-features='*'`，两套中文字体压缩后仍占 ~1.1MB，必须核对 `fonts-catalog.json` 的 budget（6MB 上限）与 `来源与许可.md`；设置页字族选项多时给 `.set-font-roles .wb-seg` 开 `flex-wrap: wrap`，否则按钮被挤成竖排字。
- 2026-12-23：补充「文字清晰度层与可读性闸门」两条实测坑：①只在 `readability.css` 守 12px 下限会让全页挤在 12–13px、主次分不开；另建末级 `styles/text-clarity.css`（在 `type-fit.css` 后加载），用字号差（30–38/24/14.5）+ 字重差（800/650/550）+ 文字色（正文 `var(--tx)`、元信息 `tx2/3`）三者同时拉开，且冷光规则要加 `html[data-base="coldlight"]` 防压小苏维埃 56px 英雄标题；②选择器必须按运行时 DOM 验证：学情页没有 `[data-wb-module="progress"]` 祖先，写 `#view .pg-*` 才命中；`lt12` 统计用 `el.checkVisibility({checkVisibilityCSS:true, checkOpacity:true})` 排除关闭的 `details`，否则会把隐藏节点误报成漏网；已退场的旧 UI 断言（如 `lp-fact`/`ls-open-fold`）要随界面契约更新，不可硬改样式去迎合旧类名。
