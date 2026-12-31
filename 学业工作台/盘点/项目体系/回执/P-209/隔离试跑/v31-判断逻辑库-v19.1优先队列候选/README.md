# v19.1 判断逻辑库优先队列修订候选（隔离试跑）

- 版本：`v19.1-priority-candidate`；候选数据 `应试判断逻辑库 v2.1.1-priority-candidate`、`物理15题判断卡 v1.0.1-priority-candidate`、`统一题目模型层 v2.0-unified-164`（随包原样）
- 定位：按用户「先清优先队列」执行，把 v30 全量机器预审指出的 **7 张硬疑点、53 条绝对化措辞提示、13 条 keyStep 缺失** 一次做成可复核候选修订包；供用户/教研复核定稿。
- 打开：双击 `index.html`（离线单文件，无外链、无 fetch/XHR）。
- 状态：**隔离候选，未回写正式源件**。`v19` 源库、`物理15题判断卡-v1`、`v26` 模型层、正式 `prototype/v2-split`、`content/`、`应用/`、`法/`、`项目总表.json`、P-200 均未改；不部署、不打包。

## 一、优先队列清账（同口径 before → after）

| 指标 | 修订前 | 修订后（候选） | 处理方式 |
| --- | ---: | ---: | --- |
| 硬疑点 `flagged` | 7 | **0** | 7 张物理复合卡 `CP-WL-01`—`CP-WL-07` 的 `logic` 补 `criterion`、`boundary` |
| 绝对化 `absolute_words`（v2 口径） | 17 | **0** | 18 张 v19 文本改写；物理 `CP-WL-03.think` 改写并入物理修订 |
| 绝对化 naive 复核账 | 53 | 53 条全有归因 | 19 条已改写（18 v19 + CP-WL-03）/ 34 条误报排除、不改原文 |
| keyStep 缺失 | 13 | **0** | `basisParts.keyStep = basisParts.criterion`，`basis` 前回填「关键一步：…」 |
| `check_semantics` 备注 | 825 | 825（明示保留） | 825 张考点卡 `logic.check` 存的是易错提醒；本轮不改其语义，不冒充已清 |
| 形式全过 `ok` | 1,227 / 1,234 | **1,234 / 1,234** | 0 重复键、0 互指断链 |
| 卡片总数 | 1,234 | 1,234 | 分层与分科计数不变 |
| v26 模型层改动 | — | **0** | 随包逐字节原样，SHA-256 仍为 `2b254237…48b9` |

说明：`changes.json` 的 `changes` 为 **38 条卡级修订** = 18 条 v19 文本改写 + 13 条 keyStep 补全 + 7 条物理复合 `logic` 补键（`CP-WL-03` 的 `think` 改写并入其物理复合条目，不另计卡数）；`triage` 的 **53 条** 是原 naive 绝对化命中逐条复核账，两者口径不同，不互相冒充。

## 二、改了什么

1. **7 张物理复合卡**（`CP-WL-01`—`CP-WL-07`）：`logic` 对象重排为 `signal, candidate, components, criterion, interface, boundary, check` 七键；`criterion` 从原卡判据句收束，`boundary` 取原卡边界句。`CP-WL-03` 的 `think` 由「磁场题一定画圆心」改为「磁场题先画圆心」。
2. **18 张 v19 考点卡文本修订**：`P206-EXAM-0107 / 0141 / 0188 / 0177 / 0206 / 0346 / 0441 / 0506 / 0508 / 0510 / 0519 / 0521 / 0522 / 0555 / 0577 / 0646 / 0649 / 0786`。按卡递归替换所有字符串字段（`howTested / see / sentence / sentenceParts / logic / basis / basisParts` 同步），每条留字段级 before/after。
3. **13 张考点卡补 keyStep**：`P206-EXAM-0096 / 0097 / 0114 / 0115 / 0134 / 0154 / 0196 / 0208 / 0218 / 0222 / 0223 / 0244 / 0459`。与全库既有 812 张同口径（`keyStep = criterion`），并在 `basis` 前回填「关键一步：…」。
4. **绝对化检测口径（v2）**：先屏蔽安全用法再匹配「绝对 / 一定 / 永远 / 所有都」。屏蔽范围含 `绝对值、绝对误差、绝对零度、绝对黑体、第一定律、不一定、有一定、是否一定、一定区域/条件/次序/天数/时、绝对化（元语言）、全称绝对词` 等；53 条逐条列在 `changes.json.triage` 与审阅页 ②，34 条误报不改原文。
5. **随包不改**：`unified-model-cards.json` 原样复制；825 张考点卡 `logic.check` 不动；未列入 31 张 v19 修订卡的 794 张考点卡逐字节未变；v19 题型/复合/真题层未变；物理题卡/题型卡未变。

## 三、审阅页怎么看

双击 `index.html`，四个页签：

1. **① 硬疑点 7 张**：每张显示新增 `logic.criterion` / `logic.boundary`，可展开字段级 before/after（`CP-WL-03` 为 3 项，含 `think`）。
2. **② 绝对化复核 53 条**：可按「全部 53 / 已改写 19 / 误报排除 34」、学科（全部/语文/数学/英语/物理/化学/生物）筛选；支持按卡号、名称、命中上下文或理由搜索；已改写条目可展开字段 diff。
3. **③ keyStep 13 张**：显示补入的 `keyStep` 文本与 `basisParts.keyStep` / `basis` 字段 diff。
4. **④ 变更边界与重审账**：before/after 对照表、本包实际改哪里 / 明确没改哪里、检测口径说明。

页签按钮可点击，也可按键盘 `1`—`4` 切换；暴露只读审阅 API `window.__P19_1_REVIEW__` 供自动验收。

## 四、产物与哈希

| 文件 | 体积 | SHA-256 |
| --- | ---: | --- |
| `index.html` | 169,405 B | `02a1ef6dbd17901de57ec5e884442b11df02bd3fa58bd6d443bdc395c0eaf2de` |
| `data/应试判断逻辑库.json` | 6,222,884 B | `6a31bd168e804038ccc1499915cfa0ed3f41794cb0cff6213e70cf16d15ec678` |
| `data/物理15题判断卡-v1.json` | 108,654 B | `9383be4a9b45f34e55fabc044c8b0928a986861be910bebacdc20be01c93e68e` |
| `data/unified-model-cards.json` | 659,051 B | `2b25423704f44debd73ba8fd0080a7990b69c602e01333f371be6dd45f1048b9` |
| `changes.json` | 298,412 B | `521656abbf4ed9edd6c396befff2302d5cef29a59f8de3e3c244441564f2bad8` |
| `reports/priority-before-after.json` | 1,593 B | `fb714570e45c0d93cbf6d0ec1f7dbacc50a87603f14b31cd9400d0e9c86cfa75` |
| `verify-report.json` | 7,420 B+ | 随运行时间戳记入报告 |

源基线 SHA-256（只读校验，未改）：

- v19 `隔离试跑/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json`：`75b7389d…57783`
- 物理判断卡 `隔离试跑/物理15题判断卡-v1/data/物理15题判断卡-v1.json`：`15769ed8…919f2`
- v26 模型层 `隔离试跑/v26-统一题目模型层/data/unified-model-cards.json`：`2b254237…48b9`

脚本与证据：

- `patch-spec.mjs`：声明式修订规格（13 个 keyStep ID、18 条 v19 文本替换、7 张物理复合补键、CP-WL-03 think 替换）。
- `audit-lib.mjs`：候选版审计库（`loadSources / buildCardSet / autoAudit / linkChecker / auditAll / findAbsoluteCues`）。
- `build.mjs`：校验三源 SHA → 深克隆 → 应用补丁 → 写候选数据 / `changes.json` / 前后审计 → 注入 `template.html` 生成离线审阅页。
- `verify.mjs`：静态数据断言 + 边界断言 + 检测器正反例 + Edge 无头运行态验收（筛选/搜索/页签/快捷键/离线/截图）。
- `template.html`：审阅页模板。
- `evidence/01-总览-硬疑点.png`、`02-绝对化-已改写19.png`、`03-绝对化-误报排除34.png`、`04-keyStep13张.png`、`05-变更边界.png`。

## 五、验收命令与实测

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v31-判断逻辑库-v19.1优先队列候选"
node build.mjs
node verify.mjs
```

- 构建：`P19_1_CANDIDATE_BUILD_OK total=1234 beforeFlagged=7 afterFlagged=0 beforeAbsolute=17 afterAbsolute=0 beforeKeyStepMissing=13 afterKeyStepMissing=0 triage=53 reworded=19 falsePositive=34 changes=38`；候选数据三次构建哈希稳定。
- 验收：`P19_1_CANDIDATE_VERIFY_PASS 50/50`。数据 32 项（哈希/规模/分层分科/硬疑点归零/绝对化归零/keyStep 归零/825 check_semantics 保留/1234 全过/794 张未动/基线未改/检测器正反例）+ 页面 18 项（离线单文件/KPI/四页签/19 与 34 筛选/搜索 CP-WL-03 命 1/学科筛选/组合筛选/keyStep 13 张/边界 8 行账/快捷键/0 异常/0 控制台 error/0 远程请求/5 张截图）。5 张截图已目检。
- `verify-report.json` 记录完整断言列表、截图清单与哈希；运行时间戳每次会变，不影响产物哈希。

## 六、边界与下一步

- 本包是**候选草案**，未改正式源件；候选卡 `reviewStatus` 仍为待审/草案，不冒充已审定。
- 待用户/教研复核定稿后，再由主线决定：① 是否将 v19.1 候选数据回写为正式 v19.1；② 如何同步下游 `v2-split`（v1.13 六卷 164 题）的源 SHA 常量、判断库版本校验与检查；③ 825 条 `check_semantics` 是否另开修订（非本轮阻断项）。
- 未清挂账：34 条绝对化误报已留痕不改原文；英语听力真实音频先不做；作文教师评阅未接；化学考点卡仅 15 条；P-200 旧快照与 v11/v12/v16 冻结页待核；全部判断卡/模型卡仍待逐条审定。
