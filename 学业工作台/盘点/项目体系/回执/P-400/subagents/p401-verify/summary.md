# p401-verify 复核摘要（summary）

- 复核对象：P-401 首棒成果（`一本账清单.md` / `50题准入方案.md` / `准入门槛与回滚.md` / `README.md`）
- 复核日期：2026-12-29；只读，未改状态/产品/content/法。
- 复算脚本：`check-p401.mjs`，本次末行 **`100 PASS / 0 FAIL`**（exit 0）。

## 总体结论
**通过（一致）。** 四项核心账目关键数、32 条 active 缺口、契约字段、G1—G6 与回滚口径均经独立复算成立；无关键数错误。2 处过期/登记性表述见下。

## 关键数复算
| 项 | 结果 |
| --- | --- |
| 学习准入账 | total 815 / active 32 / needs-repair 771 / quarantined 12（`statuses` 815 条与 `question-map.entries` 815 条一一对应） |
| 学习 active 挂节 | 32/32 有 secId+typeId（secId ∈ map.json 158 节 与 types.json 58 节，typeId ∈ 该节 types），无 secId 0 |
| 学习 active 分布 | 节 SX-4-4=29、SX-3-2/4-2/5-4 各 1；来源 textbook-b 24 / textbook 5 / gk2026-hb 3；日期 3×12-25 + 29×12-27 |
| 工厂账 | batch 50 / active 50；无 secId 50/50；进学习账 0/50、进 entries 0/50、在 unmapped 50/50；科目 SX16/HX19/WL14/SW1；来源 gk2026-hb 50 |
| 工厂 admissionCard | sourceRef/sourceSha256/itemSha256 50/50（哈希复算 50/50 与题库源一致）；statusEvidence 0/50；evidenceMode 0/50；verifiedBy=independentCheck.by=check-content-factory.mjs 50/50；audit 10/10 PASS |
| unmapped | 75 条，全部 reason=「knowledge 未命中别名表」；含坏题 GK2026-SX-03、GK2026-SX-15（均不在 entries/statuses，README A-05 登记） |
| quarantined 12 | 12/12 statusQuarantineRef=content/README.md、statusUpdatedAt=2026-12-25，挂载保留在 entries |
| 50 题分类 | 可挂节候选 3（HX-02/HX-05/WL-05）/ 需异源校验 3（HX-03/HX-16/WL-12）/ 待补 sectionId 42 / 暂不转 2（SX-03/SX-15）= 50；逐题表 50 行与 batch 集合、subject、knowledge、kind 全一致；候选节 id 全真实存在 |
| 32 条 active 缺口 | sourceRef 0/32、sourceSha256 0/32、结构化 independentCheck 0/32（仅 29 条 statusReason 文字提异源复核）、evidenceMode 0/32（admission-status 与 entries 两账均无字段） |
| 契约 | `learning-evidence.json` 全文无 `evidenceMode`、无 `sourceRef`/`sourceSha256`；active 必填仅 status/statusReason/statusUpdatedAt/statusEvidence；`gateConsumption` 指 D-03/D-04 |
| G1—G6 与回滚 | 自洽；check-all.ps1 共 28 项且无 check-content-factory；check-content-factory.mjs 第 77 行确只断言 verifiedBy；questionActive 运行时过滤已核对 |

## 发现的不一致（均不影响关键数）
1. **过期表述**：`一本账清单.md` ②-C 与 `准入门槛与回滚.md` §3.4 称 `应用/src/practice-bank.js` 第 309 行「无索引节静默回退 ids[0]」。当前工作树第 309 行是 `const activeSec = refs.secId || '';`，且第 322–326 行已有显式缺节分支（不回退 ids[0]）；该修复为**未提交修改**（git status M，mtime 2026-12-25，早于 P-401 交付）。旧写法只在 HEAD 版。
2. **登记性事实**：`content/README.md` 第 88 行仍写「active 仅 GK2026-SX-06/13/19」，与事实 active 32 不符——P-401 已自行登记（只登记不改），确认属实。
3. 口径备注（非错误）：「待补 sectionId」定义只列必修二/必修三/选择性必修，但 HX-04、HX-18 按「现行必修一 map 无专节」归入，建议补写定义；G3/G4 为高于契约的自设门槛，建议同 G5 标注「非契约必填」。

## 证据
- 明细与 32 行逐条表：`verify.md`
- 可复跑脚本：`check-p401.mjs`（只读，末行 `N PASS / M FAIL`，FAIL 时退出码非 0）
