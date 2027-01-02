---
name: sz-lab-wb-intake
description: WorkBuddy 三线回稿验收吸收工作流：盘点收件箱最新回稿与未修台账，做归属裁定、补丁/脚本预检、最小吸收、全套机检与真实 Edge 冒烟，并留痕存档。用于每轮「收三方回稿／收口清单／继续深入」或新回稿到达；关键词：回稿、收口、WorkBuddy、L1/L2/L3、issue-ledger、patch、验收吸收。
---

# WorkBuddy 三线回稿验收吸收

- 项目号：P-000（总装主对话，服务「全真实验室之外」五页演示与模型演示线）
- 成熟度：试跑（2027-01-02 接力 40 首次完整跑通 L3-032/031/023/033 收口）
- 目标：把 WorkBuddy 三线只读回稿收进主线，去重、不抢写权、不重复劳动，并把每次收口经验升级为 Skill／工作流／自动化。

## 何时使用

- 用户说「看看 WorkBuddy 回稿」「收口清单」「你是他们仨的老大」「继续深入」。
- 收件箱出现新的 `进度.json`、`B1/issue-ledger.json`、`主线一键收口清单.md`、`*.patch`、`apply-*.mjs`。
- 需要判断回稿哪些吸收、哪些转交、哪些拒绝，并给用户决策简报。

## 输入（只读）

| 输入 | 位置 |
| --- | --- |
| 三线进度总览 | `学业工作台/收件箱/20261231-wb-实验室UI动效巡检/至0114/进度.json` |
| 未修台账（唯一状态源） | 同上 `B1/issue-ledger.json`（可读版 `.md`） |
| 本批收口清单与补丁脚本 | 同上 `0102-持续推进/` 与最新验收子目录 |
| 三线总台与任务分配 | `项目空间/00-总装/发棒台/20270101-三对话长期接力/00-三线协同总台-至0114.md` |
| 现行契约与入口 | `学业工作台/应用/contracts/lab-modules.json`、`学业工作台/应用/config/skills.json`、`workflows.json` |

## 归属裁定表（先裁后做）

| 回稿对象 | 归属 | 处理 |
| --- | --- | --- |
| 五页演示与模型页源码（`应用/zones/lab/` 下除底账与 `bench/` 外） | 主线（本对话） | 可吸收；改后跑全套验证 |
| `experiments-data.js`（103 卡目录、`manualSafety` 安全字典）、`bench/*`、`全真实验室.html` | P-316 全真实验室 | 只读不代改；在清单登记「转 P-316」并写清缺口 |
| 双基底全局 token（`--acc/--teal/--amber/--red`）、BGM、既有必背专属音效 | 用户明确同意才可动 | 能用局部作用域等价修复就用局部；只加不改既有配乐；过基底/声音/对比度闸门 |
| 共享工作树已有他人未提交改动的文件 | 原改动方 | 不覆盖；需提交己方改动时用 HEAD+己方改动的 clean blob |

## 标准工作流（六步）

1. **只读盘点**：按目录最新修改时间找出三线最新回稿；读 `进度.json`、`issue-ledger.json` 未修项、`主线一键收口清单.md`；先跑 `node 学业工作台/应用/scripts/lab-wb-intake.mjs` 得结构化摘要；不先改任何文件。
2. **双裁**：逐项过「归属裁定表」；输出吸收／部分吸收／转交／拒绝四态表；涉及用户偏好中「基底/声音/对比度闸门」的，先写采用局部等价实现还是请示用户。
3. **预检**：`git apply --check <patch>`；`node <apply-script>.mjs --check`（或先读脚本确认只在 `--apply` 才写）；核对目标文件 `git status --short` 是否脏；锚点/字符串是否仍匹配；准备 clean blob 方案。
4. **最小吸收**：只改目标点。对比度优先局部作用域（如 `html[data-base="soviet"] .basis-grid b`），不随手改全局 token；静态信息 canvas 用 `role="img"`+`aria-label`，无键盘 handler 不盲加 `tabindex`；声音教学语义按元素状态去重，防数值刷新重复告警；JS 零注释、无 `!important`、新文件守 ≤800/≤120 行。
5. **验证**：
   - 全部 `check-*.cjs` 逐个 `node` 跑（当前 47 套，全 exit 0）；
   - `node 学业工作台/应用/scripts/check-lab-contract.mjs`、`check-bases.mjs`、`check-contrast.js`、`check-sound.mjs`、`check-motion.mjs`、`check-hygiene.mjs`、`check-modules.mjs`；
   - 真实 Edge 冒烟（见 `项目空间/00-总装/实验室扩容/20270102-接力40-L3收口与回稿工作流/验收/smoke-r40.mjs`）：测对比度、canvas 语义、8 实验 reduce `raf=0`/墨迹、声音 `alert/complete`；
   - 截图目检；记录 `errors` 三空。
6. **留痕与 Git**：写 `学业工作台/盘点/项目体系/回执/P-000/<日期>-<标题>.md`（九字段 + 合宪自检）、更新 `状态/P-000.json`、`zones/lab/README.md`、三线总台对账；`git add` 只加本线路径，绝不 `git add -A`；脏共享文件用 clean blob；提交后推送并回读 `origin/main`；把新坑写回本 Skill 与 `lab-vertical-slice`。

## 自动化

```powershell
node 学业工作台\应用\scripts\lab-wb-intake.mjs --brief
node 学业工作台\应用\scripts\run-workflow.mjs lab-wb-intake
node 本地AGENTS\.skills\skill-packager\scripts\pack-skills.mjs --validate
```

- `lab-wb-intake.mjs --brief`：对账四项主线落点（L3-032/031/023/033）与 P-316 转交项（L3-019），输出 `lab-wb-intake PASS main 4/4 routed 1 safety 51/103 open 5`。
- `run-workflow.mjs lab-wb-intake`：可执行工作流入口，登记在 `应用/config/skills.json`（`lab.wb.intake`）与 `workflows.json`；每次运行写 `学业工作台/工作台账/工作流运行.jsonl` 并刷新反馈报告。
- 新回稿若新增同类修复，应同步扩展 `lab-wb-intake.mjs` 的检查项，而不是只手工对账。

## 数据反馈字段

`inbox.found`、`ledger.open/openIds`、`items[].{id,owner,status,pass}`、`safety.runtime.{labs,withSafety,manualSafetyKeys}`、Edge 冒烟 `checks/failed/errors`、提交哈希与 `origin/main` 回读值。至少回填：本轮吸收几项、转交几项、套件通过数、截图数、提交哈希。

## 来源借鉴与许可

- 内部借鉴：`本地AGENTS/.skills/waibao-dispatch/SKILL.md`（收件箱回稿验收边界）、`lab-vertical-slice`（交付与验收留痕）、`skill-packager`（Skill 元信息与校验）。
- 外部开源：已查无合适现成工具，不硬凑；未使用外部代码或许可受限素材。

## 验收命令

```powershell
node 学业工作台\应用\scripts\lab-wb-intake.mjs --brief
node 学业工作台\应用\scripts\run-workflow.mjs lab-wb-intake
node --check 学业工作台\应用\scripts\lab-wb-intake.mjs
pwsh 学业工作台\应用\scripts\check-all.ps1
```

期望：首条 `lab-wb-intake PASS main 4/4 routed 1`；工作流 `结果 PASS`；`check-all.ps1` 末行 `FAIL 0`（如遇并行线既有失败，按路径归属登记，不混入本线提交）。

## 常见坑

1. `进度.json.contractCounts` 是 L3 批次快照（旧值 106/87/19/225/5），现行契约以 `check-lab-contract` 为准（106/93/19/234/5）。
2. 全局基底 token 改动会牵动整个主题；对比度修复优先局部作用域并实测 32 组合不退化，不要顺手替换 `--acc`。
3. `lab-sound.js` 并不被五页 HTML 直接引用，由宿主 `src/modules/sound.js` 动态注入 iframe；独立页本来就静默，声音冒烟必须仿宿主注入后再测。
4. 声音观察器若只做 180ms 节流，会在考试页拖滑块刷新数值时反复 alert；必须按元素状态去重（如 WeakMap 记 tone）。
5. 静态信息 canvas 是 `role="img"`，无键盘交互时不加 `tabindex=0`；只有配了键盘 handler 的交互 canvas 才进 tab 序。
6. `experiments-data.js` 正被 P-316 修改（工作树常脏）；`apply-safety-18.mjs` 即使只改 `manualSafety` 也不由本线执行，转 P-316 并记录覆盖数。
7. `apply-reduce-8.mjs` 用 `src.includes('prefers-reduced-motion: reduce')` 判已修，可能被别处字符串误判；要逐文件 grep 8 个目标并跑 reduce 冒烟确认 `raf=0`。
8. 新 Skill 必须登记 `本地AGENTS/skill-packs.json` 的主题包并过 `pack-skills.mjs --validate`，同时看 description 总预算（8000 字符上限）。
9. 共享工作树常混有并行线暂存/未提交改动；提交前用路径白名单，脏目标用 HEAD+己方改动生成 clean blob，提交后回读 `origin/main`。
