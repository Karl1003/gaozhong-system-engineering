# LAND-TOOL · P-210 六科安全落卡工具（草案）

- 状态：**草案完成，隔离自测 PASS；真实落卡仍为 PENDING 0/6，本工具未对真实项目执行过 `--apply`**。
- 位置：`回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/land-six-subject.mjs`
- 写域：只新增/追加 `p210-landing-gates/` 内文件；未改 `six-subject-dispatch-20261230/` 现有 `DISPATCH.md`、卡片、状态补丁、回执模板、`window-prompts/` 与既有干跑脚本；未改 P-211—P-216 状态/回执、P-210 状态、`content/`、`应用/`。
- 口径红线：**干跑或本工具 `--self-test=1` 的 PASS 不等于真实落卡**。真实是否已落卡只以 `回执/P-21x/<节>-学习节运行卡.md`、`状态/P-21x.json` 和 `回执/P-21x/<节>-学习节运行卡落卡回执.md` 的现场文件为准，并由只读验收闸门 `verify-p210-six-subject-landing.mjs` 复核。

## 1. 功能与安全约束

`land-six-subject.mjs` 只读取派工包 `target-paths.json` 的固定目标，不接受自定义落卡路径：

| 科目 | 节 | 状态文件 | 目标运行卡 | 派工卡源 | 状态补丁 |
| --- | --- | --- | --- | --- | --- |
| P-211 语文 | YW-1-1 | `状态/P-211.json` | `回执/P-211/YW-1-1-学习节运行卡.md` | `cards/YW-1-1-学习节运行卡.md` | `state-patches/P-211-state-patch.md` |
| P-213 英语 | YY-0-2 | `状态/P-213.json` | `回执/P-213/YY-0-2-学习节运行卡.md` | `cards/YY-0-2-学习节运行卡.md` | `state-patches/P-213-state-patch.md` |
| P-212 数学 | SX-4-4 | `状态/P-212.json` | `回执/P-212/SX-4-4-学习节运行卡.md` | `cards/SX-4-4-学习节运行卡.md` | `state-patches/P-212-state-patch.md` |
| P-214 物理 | WL-3-4 | `状态/P-214.json` | `回执/P-214/WL-3-4-学习节运行卡.md` | `cards/WL-3-4-学习节运行卡.md` | `state-patches/P-214-state-patch.md` |
| P-215 化学 | HX-1-2 | `状态/P-215.json` | `回执/P-215/HX-1-2-学习节运行卡.md` | `cards/HX-1-2-学习节运行卡.md` | `state-patches/P-215-state-patch.md` |
| P-216 生物 | SW-1-2 | `状态/P-216.json` | `回执/P-216/SW-1-2-学习节运行卡.md` | `cards/SW-1-2-学习节运行卡.md` | `state-patches/P-216-state-patch.md` |

- **默认 `--check`**：只读显示六科当前落卡状态（卡缺失/同文/异文、状态补丁 0/4 或 4/4、总体 `PENDING`/`APPLIED`/`PARTIAL`/`CONFLICT`），不创建备份目录、不写任何文件。
- **显式 `--apply --subject=P-211`**：只处理指定一科。`--subject` 支持项目号（P-211—P-216）或节号（YW-1-1 等），但每次只能带一个。
- **先备份后写**：备份默认落在 `回执/P-200/subagents/P206回填源级方案-20261230/p210-landing-gates/backups/<UTC时间戳>-<项目号>/`，含：
  - `state.json.bak`（原状态逐字节备份，写前校验 SHA-256）；
  - `card.md.bak`（原卡存在时逐字节备份；原卡不存在则 manifest 记 `cardExisted:false`）；
  - `manifest.json`（项目/节/路径/写前后哈希/是否写状态/是否写卡）。
  - 也可用 `--backup-dir=<dir>` 指定备份根目录。
- **状态补丁**：严格解析 4 块 `===PATCH target=状态/P-21x.json mode=replace===`，逐块要求 `OLD` 唯一命中且 `NEW` 不存在；应用后保留原 BOM 与原行尾（CRLF 状态仍为 CRLF）；要求 JSON 合法；只允许 `nextAction`、`updatedAt`（→ 2026-12-30）、`P-21x-E01` 状态（→ 进行中）、对应缺口项 `E04/E05` 状态（→ 进行中）变化；其余字段任何变化即失败。
- **运行卡**：目标不存在时逐字节复制派工卡到 `target-paths.json` 固定目标路径；写后立即回读验证目标卡 SHA-256 等于派工卡 SHA-256。目标已存在且同文视为已落；已存在但异文为冲突，**不覆盖、不写入、不建备份**。
- **幂等**：若目标卡已同文且状态 4 块已全部应用，`--apply` 输出 `ALREADY-APPLIED`，退出码 0，不写任何文件也不新增备份。
- **冲突不写**：以下情况 `--apply` 直接 exit 1，不写状态、不写卡、不建备份：
  - 目标卡已存在但内容/哈希与派工卡不同；
  - 状态文件缺失、JSON 非法、补丁块 `OLD/NEW` 计数异常、或 4 块中部分已应用（非 0/4 也非 4/4）；
  - 目标卡状态与状态补丁进度不一致到不可安全补齐（脚本仍可补齐“仅缺卡”或“仅缺状态”，但写前会通过同一套允许范围校验）；
  - 任何写后校验失败会自动回滚到备份字节并 exit 1。
- **范围不扩大**：写入只允许目标状态文件与目标运行卡；写后会比对其他五科状态/回执目录哈希未变，且目标回执目录只允许新增目标运行卡、不得出现 `*落卡回执.md`。**本工具绝不写落卡回执**；回执由对应窗口按 `receipt-templates/P-21x-<节>-回执模板.md` 复制填实后另行提交。

## 2. 命令示例（从任意目录可复制）

设 `TOOL="E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs"`：

```powershell
# 默认只读总览（不改任何文件）
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --check

# 六科窗口逐科执行（每次只带一个 --subject；执行前先 --check 确认本科状态）
node "...\land-six-subject.mjs" --apply --subject=P-211
node "...\land-six-subject.mjs" --apply --subject=P-213
node "...\land-six-subject.mjs" --apply --subject=P-212
node "...\land-six-subject.mjs" --apply --subject=P-214
node "...\land-six-subject.mjs" --apply --subject=P-215
node "...\land-six-subject.mjs" --apply --subject=P-216

# 如需把备份放到指定目录
node "...\land-six-subject.mjs" --apply --subject=P-211 --backup-dir="D:\some\backups"

# 隔离自测（临时副本，清理临时目录，断言真实树哈希不变）
node "...\land-six-subject.mjs" --self-test=1

# 在手工准备的隔离副本上做只读检查（--root 指向包含 状态/、回执/、派工包相对路径的项目体系镜像）
node "...\land-six-subject.mjs" --root="C:\temp\p210-mirror" --check
node "...\land-six-subject.mjs" --root="C:\temp\p210-mirror" --apply --subject=P-211
```

完整绝对路径版本（可直接复制）：

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --check
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --apply --subject=P-211
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\P206回填源级方案-20261230\p210-landing-gates\land-six-subject.mjs" --self-test=1
```

## 3. 退出码

| 命令 | 退出码 | 含义 |
| --- | --- | --- |
| `--check` | 0 | 六科均可解析且无冲突（可以全 PENDING、全 APPLIED 或部分完成混合） |
| `--check` | 1 | 输入/配置错误，或任一科 `CONFLICT`（卡异文、状态补丁冲突/部分应用、JSON 非法、关键字段不齐等） |
| `--apply --subject=<单科>` | 0 | 本科成功写入并校验通过；或已落卡同文且状态已应用（`ALREADY-APPLIED` 幂等，无改动） |
| `--apply --subject=<单科>` | 1 | 参数错误、冲突、校验失败（冲突不写；写后失败自动回滚） |
| `--self-test=1` | 0 | 隔离自测全部断言通过（六科 apply 6/6、幂等 6/6、两类冲突不写、临时清理、真实哈希不变） |
| `--self-test=1` | 1 | 任一断言失败 |

## 4. 本次实跑输出（2026-12-30 晚间冲刺）

### 4.1 真实项目默认只读检查

```text
land-six-subject: CHECK（只读，不改文件）｜root=E:\高中系统工程\学业工作台\盘点\项目体系
 - P-211 YW-1-1（语文）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-211/YW-1-1-学习节运行卡.md｜状态 状态/P-211.json
 - P-213 YY-0-2（英语）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-213/YY-0-2-学习节运行卡.md｜状态 状态/P-213.json
 - P-212 SX-4-4（数学）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-212/SX-4-4-学习节运行卡.md｜状态 状态/P-212.json
 - P-214 WL-3-4（物理）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-214/WL-3-4-学习节运行卡.md｜状态 状态/P-214.json
 - P-215 HX-1-2（化学）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-215/HX-1-2-学习节运行卡.md｜状态 状态/P-215.json
 - P-216 SW-1-2（生物）：PENDING｜卡=缺失｜状态补丁=0/4 待应用｜目标 回执/P-216/SW-1-2-学习节运行卡.md｜状态 状态/P-216.json
 - 汇总：6 科｜已落卡 0｜待落卡 6｜部分 0｜冲突 0｜退出码 0
```

实际退出码：**0**。当前真实落卡 0/6，未发生任何写入。

### 4.2 隔离自测 `--self-test=1`

```text
land-six-subject: PASS 隔离自测（--self-test=1）
 - 断言：134/134 通过
 - 六科逐一 apply：6/6；幂等重跑：6/6；目标卡冲突：exit 1 且不写；状态补丁冲突：exit 1 且不写；临时目录清理=true
 - 真实状态哈希前后未变=true｜真实回执目录哈希未变=true｜派工包树哈希前后未变=true
```

实际退出码：**0**。自测在 `%TEMP%` 的隔离副本中复制六科状态、六科回执目录与完整派工包；用子进程逐一调用 `--root=<temp> --apply --subject=P-21x`，并逐项断言仅目标科状态变化、目标卡 SHA 等于派工卡、备份 manifest 存在且备份状态哈希等于 apply 前状态、其他五科状态/回执目录不变、不写 `*落卡回执.md`；再跑六科幂等重跑并断言临时树哈希不变；随后构造目标卡异文冲突与状态补丁冲突，断言 exit 1 且临时树零变化；最后清理临时目录并断言真实状态/回执/派工包树哈希前后不变。

## 5. 当前六科目标路径与哈希（真实现场）

| 科目 | 目标运行卡（当前缺失） | 派工卡源 SHA-256 | 当前状态文件 SHA-256 |
| --- | --- | --- | --- |
| P-211 语文 YW-1-1 | `回执/P-211/YW-1-1-学习节运行卡.md` | `39d33b32db03f92033939024b72d2f2897262f9620c6a704117f4e5ca72cdea9` | `2873c914b0478ebcd922afabc5067d719008b7df46dbb1fecd8c87871ec77d4b` |
| P-213 英语 YY-0-2 | `回执/P-213/YY-0-2-学习节运行卡.md` | `90687b857fab61d53dba3c87519f2ea93d149572d4c995aa637c2f116603fecd` | `366703ee6b3d6f9619168667e0edc5101e4b95f34e3ec4244ba577eb56871bb0` |
| P-212 数学 SX-4-4 | `回执/P-212/SX-4-4-学习节运行卡.md` | `a5fd7ec5bfec5a96e64381deb3354f12efbb8650a55146641536f9df236f37c6` | `8c98b05228fd0ae9399749df0a20a6e515fb023fe599633d03581f84fa79db33` |
| P-214 物理 WL-3-4 | `回执/P-214/WL-3-4-学习节运行卡.md` | `678ed5f85fb61487ee2ace58735e625b24dc9e18d1d49e8f7a53299dfc4984cd` | `2cb4fb8ecc05ec1f33c6aa696c6a916e30f9894dc4919b4dc8be981a1ed37f64` |
| P-215 化学 HX-1-2 | `回执/P-215/HX-1-2-学习节运行卡.md` | `fe17e7892a491f2fbd2e7ea401456b60cb87bbb6d9e372ffcad977eddb476e24` | `e1ed46ff8e35f05adc9f4c3727409380528046bf49da6b91e2195e17982b9647` |
| P-216 生物 SW-1-2 | `回执/P-216/SW-1-2-学习节运行卡.md` | `d44edc567732d021dfaed43c68c615fe3a8381038a81b7f4123f1b0c94f12941` | `3fdf67ad10ffa829ae7a65ef463c846a7644d7c4ce3d1d553368d56ebb2f0524` |

## 6. 风险与回滚

- **风险**：即使工具只写单科，`--apply` 仍会真实修改该科 `状态/P-21x.json` 并新增目标运行卡（属正式项目状态/回执目录内的运行卡文件）；故只能在对应窗口确认当前 `--check` 为 `PENDING` 后执行，且不得跨科批量误用。工具不会写 `落卡回执`，窗口仍须按模板单独提交回执。
- **自动回滚**：写入阶段任意校验失败或写后范围校验失败，工具会立即用备份字节恢复原状态、恢复原卡（原卡不存在则删除本次新增卡），并 exit 1；若回滚本身失败，会打印手动恢复提示与备份目录。
- **手动回滚**：按 `<备份目录>/manifest.json`：
  1. `state.json.bak` 覆盖回 `状态/<项目号>.json`；
  2. 若 `cardExisted:true`，用 `card.md.bak` 覆盖回目标运行卡；若 `cardExisted:false`，删除目标运行卡；
  3. 用 `Get-FileHash -Algorithm SHA256` 核对回滚后哈希等于 manifest 的 `stateSha256Before` / `cardSha256Before`；
  4. 重跑 `--check` 应回到 `PENDING`，必要时再跑只读验收闸门确认。
- **备份位置注意**：默认备份在 `p210-landing-gates/backups/`（P-200 子智能体草案目录）；若窗口执行环境限制该写域，可传 `--backup-dir=<可写目录>`，但必须先确认备份写成功（工具强制校验备份哈希）。本次未执行任何真实 `--apply`，故真实目录未生成 `backups/`。

## 7. 与 dryrun / 验收闸门的关系

| 组件 | 写不写真实文件 | 职责 |
| --- | --- | --- |
| `six-subject-dispatch-dryrun-20261230/dryrun-apply-six-subject-dispatch.mjs` | 否（仅 `%TEMP%` 镜像） | 既有六科整包模拟干跑；证明派工包可被应用、保留 BOM/CRLF、6 科 24 块通过 |
| 本工具 `land-six-subject.mjs --check` | 否 | 只读看六科当前状态，供窗口落卡前后自查 |
| 本工具 `land-six-subject.mjs --apply --subject=P-21x` | **仅指定一科**：目标状态 + 目标运行卡（+ 备份） | 六科窗口可安全执行的单科落卡工具；冲突不写、幂等、写后校验、范围断言、失败回滚；不写回执 |
| `p210-landing-gates/verify-p210-six-subject-landing.mjs` | 否 | 落卡后只读验收闸门：live 当前 `PENDING 0/6` exit 2；`--self-test=1` 隔离副本 `PASS 6/6` exit 0；检查卡、4 块状态、落卡回执、派工包等 |
| 六科窗口回执动作 | 由窗口写 `回执/P-21x/<节>-学习节运行卡落卡回执.md` | 工具不代写，须按 `receipt-templates/` 复制填实后提交；之后由验收闸门检查回执与状态 |

**当前真实结论**：`--check` = 六科 PENDING 0/6、冲突 0；`--self-test=1` = PASS 134/134；真实状态/回执/派工包树哈希前后未变。真实仍为 0/6 已落卡，**未因自测通过而写成已落卡**。
