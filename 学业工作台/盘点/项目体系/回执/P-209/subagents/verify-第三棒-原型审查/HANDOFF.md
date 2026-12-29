# HANDOFF · verify-第三棒-原型审查（P-209 应用层竖切静态原型只读复核）

- 复核日期：2026-12-29
- 复核对象：`回执/P-209/prototype/`（index.html、modules/ 12 件、lib/runtime.js、boot.js、styles/exam.css、build-preview.mjs、drop-sim/ 3 件、guard-baseline.json）与 `回执/P-209/check-p209-prototype.mjs`
- 结论：**有条件通过（无实质/阻断问题；提示 11、附带 9，共 20 条）**，详见同目录 `findings.md`
- 时效提示：首次复跑 34/34 PASS；14:01 末次复跑 33/1，唯一 FAIL 为 13:50–13:57 并发构建写 `应用/` 触发的 guard 哈希（非原型问题），详见下文"复跑结果"。
- 边界：全程只读；仅在本目录新建 `findings.md`、`HANDOFF.md`，未改 prototype、check、应用/、content/、法/、项目总表.json 或任何其他回执；未运行 build-preview 写产物。

## 一、复核范围（7 个验收点）

1. 12 模块 ↔ 契约 12 id 一一对应、独立文件/注册导出/failState、调用纪律（只经 `ctx.renderChild`）。
2. index.html 离线自包含与三带结构（Hero 倒计时+今天一件事；中带六科同构卡；底带三矩阵折叠+九面折叠卡）。
3. 不新增一级导航；入口文案仅限 学情·周报「备考模式」/ 解行相应子导航「应试」。
4. 六科同一组件同结构只换数据。
5. 数据真实性：倒计时、todayPlan、sectionStats（题量/active/needs-repair/节点数/题型）、易错条数、19 条缺口、52 filled/2 gap、WL-3-4 两面 gap、能力矩阵空态；并抽查 content 五源与样板题实体。
6. 拿掉检验：复跑 check、审 vm 模拟逻辑、核对 3 个 drop-sim 产物。
7. 禁区：guard v2 基线与 lab-modules.json 13:41 并发修改留痕、脚本写入面、prototype 外写入扫描。

## 二、关键证据与方法

### 复跑结果
- `node 回执/P-209/check-p209-prototype.mjs` 两次实跑：
  - 首次（约 13:47–13:49）**34 PASS / 0 FAIL**（末行：模块=12 六科卡=6 九面=54 缺口面=2 gap条目=19）。
  - 末次（14:01）**33 PASS / 1 FAIL**：唯一失败是 guard 哈希用例——13:50–13:57 另一并发窗口做移动/桌面构建，写入 `应用/`（desktop/build/web-runtime 新增6+变更6，另有 守中致通-手机版.html 新增、build-mobile.ps1、zones/lab/实验目录.html、生物保底.html 变更）；content/法/项目总表.json 零变化。P-209 原型、数据、drop-sim、既有回执哈希等 33 项仍全 PASS。该写入与本原型棒无代码路径关联；未重取 guard 基线（无权改），请总装/P-300 确认构建授权并决定基线重取。
- 日期独立复算（calculator）：2026-12-29→2027-01-25 = 27 天；→01-19 = 21 天、→01-29 = 31 天，与阶段包估算区间一致。

### 数据比对（node 只读脚本，stdin 执行未落盘）
- 六科 sectionStats 对 `content/learning/question-map.json`、`types.json`、`node-card.json`、`section-labs.json` 与 `content/knowledge/map.json` **逐项一致**（完整对照表见 findings.md 验收点 5）。
- 19 缺口 = 3+3+2+3+4+4；页面 19 个 `data-gap-id`；徽标 9/0×3、7/2、9/0×2 = 52/2；易错 3/4/4/4/4/4 与 map.json errors 一致。
- 实体抽查：TEXTBOOK-SX-57（active/T2，题库有答有析）、TEXTBOOK-WL-143（needs-repair，hasAnswer/hasSolution=false）、deepen-KK `items[57]/[28]/[40]` 标题逐字、QJ-YY-YD-002-01（quiz.json `questions[]` 以 `no` 字段存在，ans=C、exp 一致）、QJ-SX-FX-031-37 存在；`content/exam/intents|paths|skills` 仅 SX 样板一套，六节 intentForSample=false 属实。
- 独立 vm 渲染（跳过 boot）抽取：无 undefined/NaN/[object Object]；六节卡、三矩阵、九面顺序、WL 筛选 3 行、gap 默认展开均符合；index 内嵌 12 模块+runtime+css+boot 与磁盘逐字一致；3 个 drop-sim 仅删对应模块、数据块与 index 相同。

### 禁区与留痕
- guard v2（takenAt 2026-12-29 13:44:02+08:00）复跑 PASS；独立 sha1 抽验 lab-modules.json、项目总表.json、question-map.json、法/AI-入口.md 全部 MATCH。
- 13:35–13:50 四根管 mtime 扫描：content/、法/ 零修改；应用/ 仅 `contracts/lab-modules.json`（13:41:01，33687B，与 superseded.note 一致；pages 10→16、updated=2026-12-29，属实质性并发更新）；项目总表.json 未变。
- prototype 写入面：仅 build-preview.mjs 写 `--out`（默认 prototype/index.html）；check 脚本零写调用；模块/runtime/boot 无 fs。
- 并发背景：P-200 第十八次接力回执（13:49:05）记载 P-203/P-205 等窗口并发，主窗口声明未改 应用/content/法/总表；lab-modules 属实验室线契约（P-310/P-311、实验室接力入口）。

### 主要问题索引（详见 findings.md）
- 提示：T1 九面卡不在"底带"DOM 分组（5 个并列 band）；T2 "估算（估算）"重复（countdown.js:28,34）；T3 "高一上期末（高一上期末）"重复（hero.js:26）；T4 HX"节点卡 8 个"含 3 空卡口径（map.tree.js:41；node-card.json:41,42,49）；T5 考试范围仅 4 科且 HX/SW 空、缺口径说明；T6 "换一个"仅顺序轮换非契约重排（hero.next.js:32,49）；T7 拿掉检验缺"单科移除/单科空态/render 抛错"覆盖；T8 entry 入口回退无运行时接线（entry.js:9 仅字符串）；T9 hero-cell/diag-box 同心圆角 inset12/r8 与公式不符（exam.css:74,77,173,176）；T10 19/52/2 汇总未上屏；T11 双日期基准就近提示弱。
- 附带：B1 check:238 短路断言+digestOf 死代码；B2 guard 守护范围/命名；B3 v0 未存逐文件哈希、lab-modules 写入窗口未记录；B4 草案 vs 真实 v2 契约字段/枚举差异及既有 `subtab.exam`、`exam-mode.js` 归并（转 B 应用口径/P-300）；B5 verify-A/B 数据遗留继承；B6 抽题/回炉/深链/来源链接等集成占位；B7 项目总表 P-209 仍"待启动"；B8 第三棒回执未落盘（白名单文件名已预留）；B9 check 晚于构建 48 秒（已排除陈旧）。

## 三、不确定项 / 未覆盖

1. **未做真实浏览器点击与视觉实测**：结论基于 vm 渲染、静态代码审查与源码比对；boot.js 事件委托（换一个/先不做/筛选/定位）经代码与 check 用例覆盖，但未在 Chrome/Edge 实点，未验响应式、对比度、焦点与读屏。
2. **lab-modules.json 13:41:01 的具体写入窗口/操作者无直接日志**：仅有 mtime、文件内容变化、并发时间线与归属目录的旁证；v0 基线未保留逐文件哈希/旧副本，"仅该文件相对 v0 变更"无法第三方独立复算，建议总装向实验室线核实并补记。
3. **任务书"NL-3-4 两面 gap"在六节 id 中不存在**：六节为 YW-1-1/YY-0-2/SX-4-4/WL-3-4/HX-1-2/SW-1-2，本次按 **WL-3-4（物理）** 核对，其"处理路径/核心判断依据"两面确为 gap 且如实显示；若"NL-3-4"另指他节，需组织方澄清。
4. 未复核教材 PDF 实物页（沿用 verify-A/B 边界）；未深审 B 应用口径复核范围（v2 字段映射、`subtab.exam`/路由/nav 归并），仅记录只读旁证。
5. 第三棒正式回执 `20261229-P209第三棒-应用层竖切草案.md` 尚未落盘，无法核对主棒对 T1/T6/T7/T8/B3 的处置说明；本复核不代替主对话验收。
6. mtime 扫描窗口为 13:35–13:50（覆盖本棒全部产物写入 13:40:05–13:45:23 并外扩），另在 14:01 末次复跑后补扫 13:50–14:05，发现并发移动/桌面构建写入 `应用/`（见"复跑结果"）；14:05 之后的写入未再监控，guard 基线是否需要重取由主对话决定。
7. 未运行 `build-preview.mjs` 重新构建（边界要求只读且仅允许新建 2 个 md）；"产物与源码一致"以逐字包含比对验证，未做字节级重新生成比对。

## 四、给主棒的最小处置建议（不代改）

1. 回执中对 T1 结构口径、T6/T8 契约占位、T7 测试覆盖、B3 并发留痕归属给出明确说明或转办单（P-300/P-204/P-205/总装）。
2. 低成本文案/样式可在合入前修：T2、T3、T4、T9（T5/T10/T11 为增强项）。
3. 若验收坚持"九面卡与三矩阵同处底带"，T1 需在 P-300 合入前调 shell 带序并同步 check 的 band 断言。
4. B4 与"应用口径 B 复核"结论合并后再定 `#exam` 与 `subtab.exam`/备考模式的归并方案；本原型不写 `应用/`，不构成违规。
