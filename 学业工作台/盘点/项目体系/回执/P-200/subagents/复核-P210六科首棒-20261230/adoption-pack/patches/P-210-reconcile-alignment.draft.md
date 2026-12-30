# P-210 对账口径对齐草案（旧 50 → 正式 v1.1 52）

- 依据：`回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 `a12edbd44d692feb36c17411d54129d51fa1929a9267314f53f03cb4ba386297`，六节 52＝可用21/待修17/待接1/无配套13）；`回执/P-200/proposals/20261230-P210六科学习运行只读对账-v1.1正式口径.md`；`回执/P-200/subagents/复核-P210六科首棒-20261230/findings.md`（A-03/B-07/C-02、A-04、A-06）。
- 口径差：旧 `check-p210-reconcile.mjs` 用 `unitId-targetId-map.json`(v1) + `四科新节-unitId-targetId-map.v1.1-draft.json` 合计 50（19/17/1/13）；正式 v1.1 六节 52（21/17/1/13）。差值只有 SX-4-4 新增 resource #51/#199 两条「可用」；YW-1-1、YY-0-2、WL-3-4、HX-1-2、SW-1-2 五节新旧逐条一致。
- 用法：解冻后① `回执/P-210/check-p210-reconcile.mjs` 二选一——推荐用 `patches/check-p210-reconcile.v1.1.draft.mjs` 整体覆盖；或按下列 3 块 replace 就地改；② 对账表按下列 7 块 replace；③ 状态见 `patches/p210-state-nextAction.txt`。

## A. check-p210-reconcile.mjs（就地最小改动，3 块）

===PATCH target=回执/P-210/check-p210-reconcile.mjs mode=replace===
---OLD
const v1 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.json'), 'utf8'));
const v11 = JSON.parse(fs.readFileSync(path.join(p205, '四科新节-unitId-targetId-map.v1.1-draft.json'), 'utf8'));
---NEW
const v11 = JSON.parse(fs.readFileSync(path.join(p205, 'unitId-targetId-map.v1.1.json'), 'utf8'));
===END===

===PATCH target=回执/P-210/check-p210-reconcile.mjs mode=replace===
---OLD
const allLinks = [...v1.links, ...v11.links].filter(r => units.includes(r.unitId));
---NEW
const allLinks = v11.links.filter(r => units.includes(r.unitId));
===END===

===PATCH target=回执/P-210/check-p210-reconcile.mjs mode=replace===
---OLD
if (summary.total !== 50) errors.push(`六节 links 总数 ${summary.total} ≠ 50`);
if (summary.available !== 19) errors.push(`可用 ${summary.available} ≠ 19`);
---NEW
if (summary.total !== 52) errors.push(`六节 links 总数 ${summary.total} ≠ 52`);
if (summary.available !== 21) errors.push(`可用 ${summary.available} ≠ 21`);
===END===

## B. 20261229-P210-六科样板对账表.md（7 块）

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
- 依据：`回执/P-205/unitId-targetId-map.json`（v1，只读）、`回执/P-205/四科新节-unitId-targetId-map.v1.1-draft.json`（第四棒草案）、`回执/P-209/六科九面样板数据-v0.1.json`（第二棒）、`状态/P-211.json`—`P-216.json`
---NEW
- 依据：`回执/P-205/unitId-targetId-map.v1.1.json`（正式 v1.1，sha256 a12edbd4…6297；旧 v1 与第四棒草案不再作为口径）、`回执/P-209/六科九面样板数据-v0.1.json`（第二棒）、`状态/P-211.json`—`P-216.json`
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
- 校验：`node 回执/P-210/check-p210-reconcile.mjs`
---NEW
- 校验：`node 回执/P-210/check-p210-reconcile.mjs`
- 口径：2026-12-30 切正式 v1.1；六节深链 52＝可用21/待修17/待接1/无配套13（较旧口径 50 多 SX-4-4 resource #51/#199 两条可用）；只读复核 `node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs`
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
| YY-0-2 | 英语 | P-213 只读样板已交 | 4：0/0/0/4（no_pairing） | 9/0 | 四类全无配套（如实不硬凑） | P-402/P-301 |
---NEW
| YY-0-2 | 英语 | P-213 只读样板已交 | 4：0/0/0/4 | 9/0 | 四类全无配套（pairingState=no_pairing，如实不硬凑） | P-402/P-301 |
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
| SX-4-4 | 数学 | P-212 运行样板已交 | 3：0/2/1/0 | 9/0 | 3 条全待修/待接，无可用 | P-301/P-303/P-315 |
---NEW
| SX-4-4 | 数学 | P-212 运行样板已交 | 5：2/2/1/0 | 9/0 | 2 条待修（graph/formula）＋1 条待接（#explog）＋2 条可用资源（#51/#199） | P-301/P-303/P-315 |
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
| **六节合计** | — | 6/6 已有样板回执 | **50：19/17/1/13** | **52/2** | — | — |
---NEW
| **六节合计** | — | 6/6 已有样板回执 | **52：21/17/1/13** | **52/2** | — | — |
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
> 注：v1 的 WL-3-1 不属于 P-210 第二波六节，未计入上表；六节深链合计由 v1 中 SX-4-4（3）＋WL-3-4（10）与 v1.1 草案四节（37）组成。
---NEW
> 注：v1 的 WL-3-1 不属于 P-210 第二波六节，未计入上表；六节深链合计取自正式 v1.1（52 条＝可用21/待修17/待接1/无配套13）。另：WL-3-1 实测 12 条（3 可用/8 待修/0 待接/1 无配套），旧提案「8 条（5/3/0/0）」附注作废。
===END===

===PATCH target=回执/P-210/20261229-P210-六科样板对账表.md mode=replace===
---OLD
2. **深链差距**：六节 50 条深链中可用 19、待修 17、待接 1、无配套 13；无配套以语文/英语为主（语 3、英 4），不硬凑。
---NEW
2. **深链差距**：六节 52 条深链中可用 21、待修 17、待接 1、无配套 13；无配套以语文/英语为主（语 3、英 4），不硬凑。
===END===

## C. 验收（应用后）

- `node 回执/P-210/check-p210-reconcile.mjs` → 期望 `check-p210-reconcile: PASS 六节 links=52（可用21/待修17/待接1/无配套13），九面=54（有据52/缺口2）`（exit 0）。
- `node 回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs` → 仍 `PASS`（exit 0）。
- 对账表兜底检查：`Select-String -Path 回执/P-210/20261229-P210-六科样板对账表.md -Pattern '50：19/17/1/13'` 应无匹配；`'52：21/17/1/13'` 应命中 1 处。