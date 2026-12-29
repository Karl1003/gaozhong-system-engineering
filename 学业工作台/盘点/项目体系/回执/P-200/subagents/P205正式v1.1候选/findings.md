# P-205 第七棒前置 · 正式 v1.1 候选 + 正式件校验 + P-302 消费交接草案 · findings

> 角色：P-200 子智能体（只读 + 草案）。本目录：`E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P205正式v1.1候选\`
> 日期：2026-12-29 ｜ 依据：`回执/P-205/20261229-第六棒-v1.1合入交接单.md` §2 精确升版清单 + §3 消费口径；`回执/P-205/20261229-第六棒-复核提示收口回执.md`
> 边界：未改 `回执/P-205/`（现行 v1 三件与两份草案、两校验脚本均只读且 sha256 未变）、未改 `应用/`、`content/`、`法/`、`项目总表.json`、`状态/`。

## 一、做了什么

1. 只读第六棒合并草案两件（`合并版-unitId-targetId-map.v1.1-draft.json` 88,707 B / sha256 `d872250115df7fd2…`；`给-合并版-links.draft.json` 67,763 B / sha256 `3937d57ea880d59d…`）与交接单 §2，按清单**仅改升版元数据字段**，产出正式候选：
   - `unitId-targetId-map.v1.1.json`（**88,680 B**，sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`）
   - `给-合并版-links.json`（**67,715 B**，sha256 `57c6c8a88044cfc2d843c9e88cffe325f054bee0ff47d6ac4331bef08221e925`）
2. 写 `check-formal-v1.1.mjs`：把 P-205 `check-merged-v1.1.mjs`（含 `resources.js` 反扫）与 `check-e05-e06-merged.mjs`（7 节 64 条 E05/E06 静态）逻辑复制到本目录、指向本目录正式候选，并追加正式口径、升版差异白名单、v1 基线 sha256、以及以环境变量指向正式候选**外部复跑 P-205 原两脚本**。
3. 写 `20261229-P205第七棒-P302消费交接-草案.md`：7 卡 pairingState、`answersForP302` 8 键、资源行四类口径、消费步骤/命令、回滚、未做与待决（运行态点击/截图为未做、YY-0-2 模糊回退待 P-301、`#51` 语义保持）。
4. 写本 findings。

## 二、产物清单（本目录）

| 文件 | 说明 |
| --- | --- |
| `unitId-targetId-map.v1.1.json` | 正式 v1.1 候选映射（7 节 64 条；`version=v1.1`；`draftKind=merged（正式 v1.1）`）｜88,680 B｜sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297` |
| `给-合并版-links.json` | 正式 v1.1 候选导出（7 张卡；`version=sourceMapVersion=v1.1`；`sourceMap=回执/P-205/unitId-targetId-map.v1.1.json`）｜67,715 B｜sha256 `57c6c8a88044cfc2d843c9e88cffe325f054bee0ff47d6ac4331bef08221e925` |
| `check-formal-v1.1.mjs` | 只读校验脚本（等价 P-205 两脚本 + 正式口径/升版白名单/v1 哈希/外部复跑）；exit 0 |
| `20261229-P205第七棒-P302消费交接-草案.md` | 给 P-302 的消费交接草案（7 卡 pairingState、8 键、四类口径、步骤/命令、回滚、未做） |
| `findings.md` | 本文件 |

## 三、与第六棒草案的差异（仅升版元数据字段）

### 3.1 映射 `unitId-targetId-map.v1.1.json`（4 处变化）

| 路径 | 草案 | 正式候选 |
| --- | --- | --- |
| `version` | `v1.1-draft` | `v1.1` |
| `draftKind` | `merged（第六棒·v1.1 合入交接）` | `merged（正式 v1.1）` |
| `status` | `draft（v1.1 合并草案：7 节 64 条；不覆盖现行 unitId-targetId-map.json v1 与两份正式导出）` | `v1.1 正式：7 节 64 条；现行 v1 并存保留（unitId-targetId-map.json 与两份 v1 正式导出未改）` |
| `exportDraftFile` ★ | `回执/P-205/给-合并版-links.draft.json` | `回执/P-205/给-合并版-links.json` |

★ `exportDraftFile` 为交接单 §2「只改三处字段」之外的**升版派生物**：字段值是指向导出文件的路径，导出改名后若仍指 `.draft.json` 会误导 P-302；只改路径指向、字段名与其它字段不动。已在 `check-formal-v1.1.mjs` 的差异白名单里精确登记。

**未动（与草案逐字等价，check 断言 deep-equal）**：`schema / updated / owner / note / mergedFrom / resourcePolicy / scope / mergedChecks / mergedChanges / answersForP302（8 键）/ links（64 条）/ gaps（29 条）`。

### 3.2 导出 `给-合并版-links.json`（5 处变化）

| 路径 | 草案 | 正式候选 |
| --- | --- | --- |
| `version` | `v1.1-draft` | `v1.1` |
| `sourceMapVersion` | `v1.1-draft` | `v1.1` |
| `sourceMap` | `回执/P-205/合并版-unitId-targetId-map.v1.1-draft.json` | `回执/P-205/unitId-targetId-map.v1.1.json` |
| `purpose` | 合并草案说明（含「草案」字样） | 正式说明（去「草案」字样，见下） |
| `consumeRules[5]` ★ | 「本文件是合并草案的导出草案（v1.1-draft）…请勿以本草案替换…」 | 「本文件是正式 v1.1 的学习节运行卡 links 导出（sourceMap=回执/P-205/unitId-targetId-map.v1.1.json）；现行 v1 两份正式导出…并存保留作回退；消费方只读、不改副本」 |

- 正式 `purpose`：「v1.1 正式学习节运行卡 links 导出（2026-12-29，自第六棒合并版升版；资源口径四类情形）：覆盖 7 节 7 张卡（…）；正式 v1.1 新件，与现行 v1 两份正式导出并存，不替换 给-P212-P214-学习节links.json、给-WL-3-1-links.json。」
- ★ `consumeRules[5]` 为交接单 §2「只改 version/sourceMapVersion/sourceMap/purpose」之外的**升版派生条目**：该条自称「本文件是合并草案的导出草案…请勿以本草案替换」，若在正式件原样保留会与 `version=v1.1` 自相矛盾并误导消费方；只改末条自称/回退措辞，`consumeRules[0..4]` 原样未动。已在差异白名单精确登记（`consumeRules.5`）。
- **未动（与草案逐字等价，check 断言 deep-equal）**：`schema / generated / owner / contract / cardTitleNote / consumeRules[0..4] / degradeCopy / cards（7 张卡：forProject/subject/unitId/title/summary/links 全部原样）`。

### 3.3 核心内容一致性（check 断言）

- 7 节 `scope.coveredUnits` = `WL-3-4 / SX-4-4 / WL-3-1 / YW-1-1 / YY-0-2 / HX-1-2 / SW-1-2`；`links` 64 条 = v1 25 原样 + SX-4-4 增补 #51/#199 + 四科 37 原样。
- 7 张卡 links 与映射逐行一致；`summary`（total/可用/待修/待接/无配套/clickable/pairingState）与实算一致；导出 7 卡 cards 与草案**逐字等价**。
- `answersForP302` **8 键齐全且与草案逐字等价**：`unitId口径`、`targetType命名空间`、`params键`、`v1字段`、`落盘与校验`、`第五棒增补`、`无配套降级归属`、`资源行口径`。
- 分布：可用 24 / 待修 25 / 待接 1 / 无配套 14；clickable 24；反扫 `resources.js` 7 节精确匹配 11 条 → 已列 7 条 可用、已知错挂 4 条不立行且入 gaps、无错配可用。
- 7 卡 pairingState：`WL-3-4=has_clickable`、`SX-4-4=has_clickable（pending→has_clickable）`、`WL-3-1=has_clickable`、`YW-1-1=has_clickable`、`YY-0-2=no_pairing`、`HX-1-2=has_clickable`、`SW-1-2=has_clickable`。

## 四、check-formal 结果

```
node 回执\P-200\subagents\P205正式v1.1候选\check-formal-v1.1.mjs
→ check-formal-v1.1: PASS（通过 37 / 共 37），exit 0
```

- 37 个检查组：A1 候选可解析；B1 正式件形式（version/draftKind/status/exportDraftFile/sourceMap/purpose/consumeRules[5]/degradeCopy）；C1–C3 升版差异白名单 + 8 键等价；D1–D12 合并映射全量校验（mergedFrom 指纹、resourcePolicy 四类、scope 7 节、v1 25 行、四科 37 行、SX +2、总数 64、逐行字段词表、graph note、目标存在性/params、resources 反扫 11/7/4、mergedChecks 实算）；E1–E3 导出 7 卡逐行/摘要/pairingState；F1–F3 E05/E06 静态（64 条静态解析+原因码、unit 级状态与文案、E05-05 返回学习节 R-01/R-02/R-07 未接通 3/3 如实记录）；G 7 个基线文件 sha256 + v1 三件前 16 位；H1–H2 外部复跑 P-205 原两脚本 PASS + 候选 sha256 与草案不同。
- 外部复跑：以 `P205_MERGED_MAP_FILE` / `P205_MERGED_EXPORT_FILE` 指向本目录正式候选，运行 `回执/P-205/check-merged-v1.1.mjs` 与 `check-e05-e06-merged.mjs` 均 **exit 0 / PASS**（证明「等价」，且未改 P-205 目录）。
- 未做（如实）：运行态点击、截图未做；`check-e05-e06-merged.mjs` 输出 `运行态点击：未做…截图：未做（不伪造）`，本脚本同样如实打印。

## 五、现行 v1 三件与基线件 sha256 复核（未变）

| 文件（`回执/P-205/`） | 字节 | sha256 | 与升版前 |
| --- | ---: | --- | --- |
| `unitId-targetId-map.json`（v1，25 条） | 35,894 | `3466aaf2e586b6b7ba169c9edcb5e357b429c72c8e92499fa2bed41132e6ca1a` | 前 16 `3466aaf2e586b6b7` 一致 ✅ |
| `给-P212-P214-学习节links.json`（v1，2 卡） | 14,043 | `896c8d96f00714ec79ad77a435c779d23d9c9fff8ecc1d3427230500c7602911` | 前 16 `896c8d96f00714ec` 一致 ✅ |
| `给-WL-3-1-links.json`（v1，1 卡） | 14,143 | `b5d0e362cfaa5f4ddbd43b755d4914c88941acdd6c48ce13208f54b0d9b49c88` | 前 16 `b5d0e362cfaa5f4d` 一致 ✅ |
| `四科新节-unitId-targetId-map.v1.1-draft.json` | 49,961 | `8ba5ab5b100f44ebf370ce7c7fdf03c6957b7cd00938096387cdada626c83a3a` | 一致 ✅ |
| `给-四科新节-links.draft.json` | 41,134 | `314bb143df5cffa87c4ccec24184480c3754ccc597ffa1fe93567e1ed49ca0cb` | 一致 ✅ |
| `合并版-unitId-targetId-map.v1.1-draft.json` | 88,707 | `d872250115df7fd29c2c7baf6e7c0b15dc0f9d714000c9fbc0769091ab6346c4` | 一致 ✅ |
| `给-合并版-links.draft.json` | 67,763 | `3937d57ea880d59d02a89f1de669b8cd7db61fe3f1f6507e4bb3c9a299c77427` | 一致 ✅ |

## 六、给 P-205 正式窗的采纳步骤

1. **验收**：由 P-200 / 验收线判定本目录正式候选；通过后再落 `回执/P-205/`（本棒不落）。
2. **复制**：把本目录 `unitId-targetId-map.v1.1.json`、`给-合并版-links.json` 复制到 `回执/P-205/`；**不覆盖** `unitId-targetId-map.json`、`给-P212-P214-学习节links.json`、`给-WL-3-1-links.json` 与两份 `.draft.json`。
3. **复跑原脚本**（暂存环境变量，不覆盖默认草案路径）：
   ```powershell
   $env:P205_MERGED_MAP_FILE = 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\unitId-targetId-map.v1.1.json'
   $env:P205_MERGED_EXPORT_FILE = 'E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\给-合并版-links.json'
   node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\check-merged-v1.1.mjs"
   node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-205\check-e05-e06-merged.mjs"
   Remove-Item Env:P205_MERGED_MAP_FILE, Env:P205_MERGED_EXPORT_FILE
   ```
   期望两条 exit 0（本棒已预演 PASS）。
4. **回归**：`check-link-targets.mjs`（v1 25 条/3 卡/2 导出）、`check-four-subjects-links.mjs`（37 条/4 卡）、`check-e05-e06.mjs`（v1 静态）、两合并脚本默认草案路径、`relay-dispatch.mjs --check`（生成模式归总装/父级，本窗不跑）。
5. **通知 P-302**：按本目录 `20261229-P205第七棒-P302消费交接-草案.md` §2、§5 切换消费，旧 v1 两导出保留作回退（同单 §6）。
6. **可选收尾**：正式窗决定是否把 `answersForP302.落盘与校验` 键里的草案文件名改写为正式文件名（本棒按交接单「原样保留」未动）；并在 `状态/P-205.json` 的 lastReceipt 记录正式落盘回执（本棒未改状态）。

## 七、风险与提示

1. **两处升版派生字段**（映射 `exportDraftFile`、导出 `consumeRules[5]`）超出交接单 §2「三处/四处」字面，但均属元数据自称/路径指针，不触及 64 条 links、7 卡、8 键；`check-formal-v1.1.mjs` 把差异白名单锁死为映射 4 处、导出 5 处，多改即 FAIL。若正式窗坚持「一字不多改」，可在复制前把这两处回退为草案原值（届时需同步调整 check-formal 白名单），但不建议——会与 `version=v1.1` 自相矛盾。
2. **`answersForP302.落盘与校验` 键仍写草案文件名**（交接单要求原样保留）；消费交接草案 §3 已显式提示，正式落盘路径以接单为准，避免 P-302 误读。
3. **运行态未验**：静态 PASS 不等于运行态点击/截图通过；E05-05 返回来源学习节 R-01/R-02/R-07 仍 3/3 未接通，按缺口记录不冒充通过。
4. **YY-0-2 `no_pairing` 与 `knowledge.js` 模糊回退冲突（G4）**：决定权 P-301，本棒不改产品；P-302 勿把 `no_pairing` 当「产品资源区一定为空」。
5. **`#51` 语义**：站内检索外链（`https://basic.smartedu.cn/syncClassroom`，非课时直达），展示须保留 `clickCondition`/`note` 原文，不得写成「精准直达」；`#199` 同属外链非产品内深链。
6. **25 待修 + 1 待接未解锁前不得改写为 可用**；后续 P-402 改挂后必须同步改 可用 并重跑生成器与两合并校验（反扫会拦「精确匹配却仍标待修」）。
7. **正式件命名**：采用第六棒建议名 `unitId-targetId-map.v1.1.json` / `给-合并版-links.json`；备选 `给-v1.1-学习节links.json` 未采用。

## 八、越界声明

本棒为只读 + 草案：全部产物只写 `E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P205正式v1.1候选\`（5 个文件）；**未修改** `回执/P-205/` 任何文件（现行 v1 三件、四科两份草案、合并两份草案 sha256 全部逐一核对未变；两校验脚本只被以环境变量只读复跑）、未修改 `应用/`、`content/`、`法/`、`项目总表.json`、`状态/`；`relay-dispatch.mjs` 未跑生成模式；未做运行态写入/部署。