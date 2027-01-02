# v19 应试判断逻辑库 v2.1.3（v33 抽检遗留叶小补丁回写 + v32 审定修订回写）

- 版本：v2.1.3（schema 仍为 `p209/exam-judgment-library/v2.1`）
- 目录：`回执/P-209/隔离试跑/v19-应试判断逻辑库-v2.1/`
- 打开：直接双击 `index.html`（离线单文件，无外链、无 fetch/XHR）
- 状态：正式源（P-209 应试专项判断逻辑库）；`reviewStatus` 仍为草案，须经教师审定后才写“已过关”；不部署、不打包

## 这版做了什么（v2.1.2 → v2.1.3，2027-01-02，D1=A）

1. **v33 抽检遗留叶小补丁回写**：把 `修订候选-v33` 中 `source=judgment` 的 72 条字段级修订**追加**进 `audit-patch.json`（原 924 条 → 996 条；新条目 seq 925–996，schema `p209/judgment-audit-patch/v1` 不变，packageVersion 升 `v2.1.3`）。追加前逐条核对：`before` 与 v2.1.2 正式源逐字相等；26 条与 v32 同卡同叶的修订形成先后链（前序 `after` === 新条 `before`），其余 46 条为未编辑叶。
   - 本轮 `edits=996 / applied=993 / alreadyApplied=3 / cardsTouched=197`；按类：硬伤修复 713（v32 651 + v33 62）、表述修复 280（v32 270 + v33 10）；按层：knowledgeCards 952（+63）、compositeCards 11（+7）、questionCards 30（+2）。
   - v33 72 条覆盖 17 张卡：考点 15 张（P206-EXAM-0015/0001/0403/0771/0825/0610/0007/0181/0415/0465/0346/0584/0344/0701/0678）、复合 1 张（CP-YW-04）、真题 1 张（GK2026-YW-10）。
   - **CP-YW-04 复合卡收窄**：按真题核实为 GK2026-YW-16 单题内部真链（诗意/手法 → 歌词主张拆层 → 逐点对应），`questionIds` 由 `[GK2026-YW-15, GK2026-YW-16]` 收窄为 `[GK2026-YW-16]`，`howCombine`/`order[1]`/`boundary`/`sentenceParts.exclude`/`logic.boundary`/`logic.criterion` 7 叶同步；GK2026-YW-15 是独立选非题（答案 D）不参与传递。
   - **`build.mjs` 新增 6.7 反向索引派生**：真题 `compositeIds` 改到 priority/audit 补丁之后由复合卡 `questionIds` 派生（原先在补丁前派生会残留旧引用），随 CP-YW-04 收窄自动清空 `GK2026-YW-15.compositeIds`，与 `判断.mjs` 闸门「复合卡必须回指真题」双向闭合；全库挂复合真题 92→**91/149**（语文 21→20，Q15 与 Q17 为单点）。
2. **v26 统一模型层同批回写**：`source=models` 6 条修订（`MD-HX-06` 4 条、`MD-YW-10` 2 条）落到 `v26-统一题目模型层/data/unified-model-cards.json`，重建后 SHA-256 `02fd548dc28515465797c2ece8810dda1bbbdcdcefbc56ba2a669be5f33e557c`（671,111 B，`UNIFIED_MODEL_VERIFY_PASS 29/29`）。
3. **物理 15 题判断卡不动**：仍 `v1.0.2`，json SHA-256 `88f81e1875fb19ad0dd02f0bab40d6cd489d555de25d5b3ce501751acec5a537`（109,179 B）；v33 无 physics 修订，重建后 0 差异。
4. **页面与验收同步**：页头/标题/页脚/总纲拆出 `v2.1.3` 段并保留 `v2.1.2`、`v2.1.1` 段；`priority-patch.mjs` `PACKAGE_VERSION='v2.1.3'`；`verify.mjs` 5 处版本断言改 `v2.1.3` 并在首条断言加 `lib.version==='v2.1.3'` 与 `auditPatch.edits===996/applied===993/alreadyApplied===3`（断言数保持 36）；运行态 36/36 通过。
5. **回写忠实性**（`回写-v33/compare.mjs`）：重建结果 vs `修订候选-v33/data/judgment-candidate.json` 共 6 处预期差异 = `version`（v2.1.3 vs 候选 v2.1.2）+ `principles.gaps`（8 vs 7，新增 v2.1.3 段）+ CP-YW-04 收窄联动（`stats.compositeLinkedQuestions` 91 vs 92、`compositeCoveragePct` 61.1 vs 61.7、`bySubject.语文.compositeLinkedQuestions` 20 vs 21、`questionCards[141].compositeIds` [] vs ["CP-YW-04"]）；v26 0 差异；物理 0 差异。

## 历史（v2.1.1 → v2.1.2，2027-01-01）

- v32 审定修订回写：924 条 edits 并入 `audit-patch.json`（原 0 → 924）；抽检回修 `P206-EXAM-0321` 相位方程 8 叶；物理判断卡升 `v1.0.2`；v26 回写 155 条（124 卡）。
- v2.1.1：优先队列修订（18 张考点卡 153 处措辞替换 + 13 张 `keyStep` 回填）。

## 计数（构建实测，v2.1.3）

| 层 | 数量 | 状态 |
|---|---:|---|
| 题型判断卡 | 30 | 30/30 含题型边界、三句判据、判定链；物理 4 张同源正式物理判断卡 v1.0.2 |
| 考点考法卡 | 825 | 825/825 含对比边界、三句判据、判定链；`keyStep` 缺失 0 |
| 复合考法卡 | 51 | 51/51 含接口边界、三句判据、判定链；五科 44 张挂 91/149 真题 + 物理 7 张同源正式物理判断卡 |
| 真题判断卡 | 149 | 149/149 含 4 工具选项、3 错项排除、三句判据 |
| 判断链覆盖 | 1,055/1,055 | 题型 30 + 考点 825 + 复合 51 + 真题 149 |
| 物理结构索引 | 15 | 含第 7 题；题级判断卡与方法卡见正式「物理15题判断卡-v1」v1.0.2 与 v32 正式方法卡源 |
| 对比边界 | 935 组 | 825 张覆盖；110 张两组对比 |
| 工具选项/错项排除 | 596 / 447 | 149 题 × 4 选项 / × 3 错项 |

按科：考点考法卡 数学 76 / 化学 15 / 生物 251 / 语文 46 / 英语 68 / 物理 363 / 未分科 6；真题卡 数学 19 / 化学 19 / 生物 22 / 英语 67 / 语文 22。

## 验收命令与结果

```powershell
cd "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-209\隔离试跑\v19-应试判断逻辑库-v2.1"
node build.mjs
node verify.mjs
```

- 构建：`P209_V19_LOGIC_LIBRARY_BUILD_PASS knowledge=825 types=30 composite=51 questions=149 linked=91/149 physicsIndexed=15 contrast=825/825 toolExclusions=149/149 judgment=1055/1055`
- 构建检查 31 项全绿；`auditPatch = { edits: 996, applied: 993, alreadyApplied: 3, cardsTouched: 197, byKind: { 硬伤修复: 713, 表述修复: 280 }, byLayer: { knowledgeCards: 952, compositeCards: 11, questionCards: 30 } }`；`priorityPatch = { knowledgeReplacements: 153, replacedCards: 18, keyStepFilled: 13, keyStepRemaining: 0 }`
- 运行态：`P209_V19_LOGIC_LIBRARY_VERIFY_PASS 36/36`，0 pageerror / 0 console error / 0 远程请求；6 张截图落盘。
- 产物指纹（2027-01-02 v2.1.3 重建）：
  - `data/应试判断逻辑库.json` 6,310,677 B，SHA-256 `61937bab4c7c12a6ad9c42332fb050aa41a7cb0166996ed35f7ab0d3716081e7`
  - `index.html` 5,642,903 B，SHA-256 `0ce5426b7f5da9171d7b2b8f75cf0a296034635c2aa25a9c9b5df5121a8856e2`
  - `audit-patch.json` 878,798 B，SHA-256 `f55fa972a05418f326bbec09a66fb1988580777fbc6721a4d8b59455cd6f902a`

## 文件

- `build.mjs`：构建全库（825 考点 + 30 题型 + 51 复合 + 149 真题 + 15 物理索引），生成 JSON 与单文件 HTML。
- `audit-patch.mjs` / `audit-patch.json`：审定修订表（996 条 edits = v32 924 + v33 72；996 条中 993 条实际打补丁、3 条 alreadyApplied）。
- `priority-patch.mjs`：v2.1.1 优先队列修订表（18 张考点卡措辞替换 + 13 张 `keyStep` 回填）。
- `verify.mjs`：静态断言 + Edge headless CDP 运行态 36 断言 + 6 张截图 + `evidence/runtime-evidence.json`。
- `data/补编/{步骤补全-13.json,题型判断卡.json,复合考法卡.json}`：既有补编源（物理题型/复合由构建时以正式物理判断卡替换）。
- `data/应试判断逻辑库.json`、`index.html`、`build-report.json`、`evidence/`、`README.md`。

## 边界与仍缺

- 本目录是 P-209 隔离试跑正式源；不改 `应用/`、`content/`、`法/`、`项目总表.json`、`P-200` 文件。
- 825 张考点卡、30 张题型卡、51 张复合卡仍属规则抽取与改写草案：结构齐全，语义须六科教师逐条审定，不能当定稿。
- 物理 15 题题级判断卡与方法卡的正式源分别为 `物理15题判断卡-v1`（v1.0.2）与 `v32-物理方法卡补齐`（15 张）；本库只并入结构索引、4 张题型卡与 7 张复合卡。
- 英语听力 20 题缺真实音频；语文 150:00、化学/生物 75:00 待核；这些挂账不在本轮范围。
- v33 的 13 张 pending（结构/身份裁定：CP-SW×8、CP-YW×4、P206-EXAM-0276）按用户裁定另走 D2/D3/D5，不在 v2.1.3 内；见回执 `20270102-应试专项冲刺-D1-v33回写v1.16.md`。
