# P-209 v5.2 回件验收准备（ACCEPTANCE-PREP）

- 依据：`调度/P-200.md` 顶部「总装长跑批次令（2026-12-30 14:55）」第 4 项
- 性质：**只读验收准备**；本文件及本目录日志/临时副本是唯一写入；未改 `回执/P-209/prototype/v2-split/`、未写 `应用/`、未改任何正式状态/回执/content；未在隔离目录外运行 build/check
- 检查快照时间：2026-12-30 14:58（回件最新文件 mtime = 14:46:49；正式 v2-split 目录哈希复核仍为基线）
- 判定依据（输入包）：`输入包/P209-v5.2-设计方案.md`、`输入包/P209-v5.2-施工细化与20条预审.md`、`提示词.txt`、`输入包/README-输入包说明.md`
- 验收脚本：`验收/run-kimi-accept.ps1`

> **核心发现（先看）**：按 14:58 快照，外援回件**不是完整 v5.2 交付**——回件目录只有工作区（无 `P209-v5.2-拆分工程.zip`、无 `交付说明.md`、无 `quality-review-v52.json`）；v2-split 仅 8 个文件相对 v5.1 变化，源码只出现 **A 项的静态实现痕迹**，B/C/D 未见实现，版本仍 `v5.1`，校验脚本仍是 v5.1 原 39 项（无 v5.2 新增静态/Edge 自测），Skill 未更新。隔离复跑当前回件：`build` exit 0、`check-preview-v2` PASS 39/39（旧基线）；但用**当前正式 content（P-206 回填后）**叠加复跑时，`build` exit 0、`check` **FAIL 2 项（37/39）**，原因是旧 v5.1 断言仍写死 7934/1802 与 P206-EXAM-0580 旧串。→ **当前判定：阻断（回件不完整/疑似仍在写入，不得进入合入验收）**，细则见第 ④ 节。

---

## ① 回件位置 / 哈希 / 文件清单（只读）

### 1.1 目录与交付物现状

| 项 | 路径 | 现状 |
| --- | --- | --- |
| 外援任务根 | `E:\高中系统工程\项目空间\00-总装\外援任务\20261230-第二批\KimiK3.1Pro-P209-v5.2\` | 存在 |
| 回件 | `...\KimiK3.1Pro-P209-v5.2\回件\` | **只有** `工作区\P209-原型与校验包\`（120 文件，33,806,331 B）；无 zip、无交付说明 |
| 回件内 v2-split | `...\回件\工作区\P209-原型与校验包\工作台\盘点\项目体系\回执\P-209\prototype\v2-split\` | 45 文件，12,571,062 B，目录哈希 `af798d06cc054a186c08a48a3de8e3c4a1e9e49881bb9d03587bc28a0b6e2dac` |
| `P209-v5.2-拆分工程.zip` | 回件全树搜索 | **缺失** |
| `交付说明.md` | 回件全树搜索 | **缺失** |
| `quality-review-v52.json` | 回件 v2-split 内 | **缺失**（只有 `quality-review-v48.json`） |
| 输入包 zip | `...\输入包\P209-v2-split-v5.1正式基线.zip` | 1,289,063 B；sha256 `673b1353e8308bae1605a0223224450acd425db806f4b278046dca3679a23923`；zip 内仅 `v2-split/` 45 文件（不含 content/工作台） |
| 验收脚本 | `...\验收\run-kimi-accept.ps1` | 2,709 B；sha256 `e93fbf64203f94b7e24412e383670f481664215046ec5f06a06dcfd33d71feab`；本窗未直接运行（其 OutDir 写 `验收\`，越本窗写域），以隔离等价复跑替代 |
| 输入方案 | `...\输入包\P209-v5.2-设计方案.md` | 15,359 B；sha256 `46ef98931cba3792abdc6803c29778eaab559c8435cd5b14a1eb6dec7d099510` |
| 施工细化 | `...\输入包\P209-v5.2-施工细化与20条预审.md` | 17,485 B；sha256 `5e9c3fc65d2f31cfa763a9dc2c36ff9317666e039c306273ba29b5b3be88c95a` |
| 回件整包 `KimiK3.1Pro-P209-v5.2-输入包.zip` | `...\KimiK3.1Pro-P209-v5.2-输入包.zip` | 1,302,784 B（输入侧，非回件） |

### 1.2 目录哈希口径与关键基线哈希

目录哈希口径（本文件统一）：对目录内全部文件按相对路径字典序，逐文件累计 `sha256(相对路径 + "\0" + sha256(文件字节) + "\n")`，再取最终 sha256。

| 目标 | 文件数 | 字节 | 目录哈希 |
| --- | ---: | ---: | --- |
| 正式 v5.1 基线 `回执/P-209/prototype/v2-split/`（本窗检查前/后一致） | 45 | 12,568,114 | `b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31` |
| 回件 v2-split（14:58 快照） | 45 | 12,571,062 | `af798d06cc054a186c08a48a3de8e3c4a1e9e49881bb9d03587bc28a0b6e2dac` |

正式 v2-split 关键文件（只读基线）：
- `index.html` 11,617,712 B sha256 `4ebb62bf85dbea36c49f950fafa64f9c49d5e2431dd051c9e39e8f9d367e9cb5`（与输入包 README 一致）
- `report.json` 10,393 B sha256 `d1ceb7ba63388da7cbf2f0b2ac8885fd1978c2245b9f0ff98cfe62c97d6013b0`（version `v5.1`，schema `p209-exam-fusion/v5.1`）
- `check-preview-v2.mjs` 78,171 B sha256 `6b9d1ce47ee8798011e32b251df41b2d34ad3b7db14c364d53c07a346bd96db8`
- `quality-review.mjs` 64,457 B sha256 `4f7ab4fe521e6f2862a3149a7c426e2b2bb038c7b82bba87c70fc3642166d49a`
- `quality-review-v48.json` 318,388 B sha256 `21b9577a3e2aece5aaff98e203ccfe3fd5fd868f8fccbe103941b4a24931efbe`
- `build-preview-v2.mjs` 290 B sha256 `97eb236a6b8fcdeaf2d04c82c0020b008d97c040c4529944dfa31c0431681240`

### 1.3 回件相对正式 v5.1 的差异：仅 8 文件变化（均在 v2-split 内）

| 文件 | 正式 v5.1 字节 → 回件字节 | 回件 sha256 |
| --- | ---: | --- |
| `index.html` | 11,617,712 → 11,619,186 | `705f707e5c82246689ebb73b192deecc0eca110978ac9e4d170979c958bb347f` |
| `report.json` | 10,393 → 10,393 | `82bd5be1a90bac63d80c37fd65a14f33d70a73e50eba4b08c12accf21573b2c1` |
| `源码/浏览器/运行时.mjs` | 2,259 → 2,274 | `c8d721d597e955cd22d92188ab481dec8fe87ee325f987c377ec5839d7bc5dcc` |
| `源码/浏览器/分区事件.mjs` | 2,776 → 3,145 | `78c147aa43c24616217998c55bba5a9487410a39e76b53dfc1fc8fe80acedc2d` |
| `源码/浏览器/讲弹层.mjs` | 7,046 → 7,231 | `0eaf223f8bfcf5c2c5bacd938def0fbf1a265e48ce85f2e7b6559bd78c6f9a5a` |
| `源码/浏览器/学习操作.mjs` | 5,968 → 6,120 | `60f7afc0d6f105db3401818d4226ad84ecbd71a9d55f1567970d02a22af7fd2c` |
| `源码/浏览器/回炉.mjs` | 12,120 → 12,679 | `ff0c67ffe96b3d8c2d2f5a68846cb8cb24372a336ba5c42967d292bf2466c498` |
| `源码/样式/页面.mjs` | 45,293 → 45,487 | `72f920a9ecde82e284281ee7d3550da6e755a2c009cb4aa3accef0a5112deed4` |

**未变化的 37 文件（含全部 v5.2 必需改动落点）**：`check-preview-v2.mjs`、`quality-review.mjs`、`curation.mjs`、`essence.mjs`、`build-preview-v2.mjs`、`quality-review-v48.json`、`skill/p209-split-maintain/*` 4 文件、`源码/样式` 以外全部源码模块、`拆分映射表.md`、`验证日志.md` 等（与正式 v5.1 逐字节一致）。`report.json` 与正式版仅 `bytes`/`sha256` 两字段不同：`version` 仍 `v5.1`、`schema` 仍 `p209-exam-fusion/v5.1`、`generatedAt` 仍 `2026-12-30`，`review` 仍无 `futureClickable`/`futureModeRule`，`boardPanorama` 仍无 `keyboard`/`focusReturn`，`filterMemory` 仍无 `includeViewOption`/`noViewBehavior`；`qualityReview.summary` 仍 `factChecked=244 / structuralOnly=581 / defects=0`。

### 1.4 回件工作台 content 快照差异（重要，不可合入）

回件 `工作区\...\工作台\` 里带了一份旧版 `content/`（v5.1 基线时的快照，早于 P-206 回填 29 条）：
- 回件 `content/knowledge/exam-structured/meta.json` sha256 `4cfbcdd0…`，stats：slices `7934`、templateParts `1802`、stepsSingle `98`（回件 `report.sourceHashes.p206Meta` 也是 `4cfbcdd0…`）；
- 当前正式 meta sha256 `65c5cb7630c66079c9684ec2c578ce3d0931f10697b9901c35c159a5336f9f4b`，stats：slices `7896`、templateParts `1796`、stepsSingle `99`；
- 相对当前正式工作台，回件工作台 117 文件中 25 个不同：17 个 `content/knowledge/{boards,exam-structured}/*`（9 board + 8 exam-structured）为旧快照，8 个为回件 v2-split 改动。
- **结论**：回件中的 `content/**` 是旧输入快照，不是本轮应合入的内容；验收/合入**只取 v2-split 工程**，绝不能把回件 content 覆盖回正式工作台。

### 1.5 回件 v2-split 完整 45 文件清单（路径 / 字节 / sha256 前 16）

| 相对路径 | 字节 | sha256 前 16 |
| --- | ---: | --- |
| `build-preview-v2.mjs` | 290 | `97eb236a6b8fcdea` |
| `check-preview-v2.mjs` | 78,171 | `6b9d1ce47ee87980` |
| `curation.mjs` | 178,499 | `f19b43dd32e5d4d3` |
| `essence.mjs` | 16,514 | `e0aa8f19cbfd4d91` |
| `index.html` | 11,619,186 | `705f707e5c822466` |
| `quality-review-v48.json` | 318,388 | `21b9577a3e2aece5` |
| `quality-review.mjs` | 64,457 | `4f7ab4fe521e6f28` |
| `report.json` | 10,393 | `82bd5be1a90bac63` |
| `skill/p209-split-maintain/SKILL.md` | 2,274 | `37ccc17bf25fd90d` |
| `skill/p209-split-maintain/pitfalls.md` | 2,287 | `fbb6721f92f3a08f` |
| `skill/p209-split-maintain/scripts/重建并校验.mjs` | 2,524 | `6b347f526cc9ff9a` |
| `skill/p209-split-maintain/workflow.md` | 2,852 | `6f0b7850a6fad4ad` |
| `拆分映射表.md` | 10,256 | `07f9fffe0282099e` |
| `源码/内容/九面.mjs` | 4,553 | `57ec5f92b9b04914` |
| `源码/内容/考法.mjs` | 7,714 | `83817888ed500b15` |
| `源码/内容/覆盖.mjs` | 2,518 | `9b3bbb467e13d44e` |
| `源码/内容/计划.mjs` | 1,376 | `dae0b408dc2861d4` |
| `源码/报告/内部检查.mjs` | 17,457 | `e8962b4bb6fd16f4` |
| `源码/报告/写出.mjs` | 1,267 | `2ff0ca998f236aba` |
| `源码/报告/报告.mjs` | 5,058 | `fe841585fb233c4f` |
| `源码/数据/统计.mjs` | 2,479 | `76f9b52e9125f6bc` |
| `源码/数据/读取.mjs` | 3,269 | `c7ae94613d9081b6` |
| `源码/样式/页面.mjs` | 45,487 | `72f920a9ecde82e2` |
| `源码/模板/作战台.mjs` | 20,565 | `72ef968718bb7976` |
| `源码/模板/弹层.mjs` | 3,429 | `a03af45745b6f02a` |
| `源码/模板/文档.mjs` | 269 | `6f4cd4c501b165f9` |
| `源码/模板/页头.mjs` | 7,414 | `8a1f54d7d69140bf` |
| `源码/浏览器/会话.mjs` | 1,360 | `ceac31e8c925efd3` |
| `源码/浏览器/分区事件.mjs` | 3,145 | `78c147aa43c24616` |
| `源码/浏览器/卡点.mjs` | 17,690 | `7cdc261ffee82ef8` |
| `源码/浏览器/回炉.mjs` | 12,679 | `ff0c67ffe96b3d8c` |
| `源码/浏览器/备份.mjs` | 3,467 | `9d9667295f2c1e25` |
| `源码/浏览器/备份事件.mjs` | 2,833 | `0702f32b709799bd` |
| `源码/浏览器/外壳.mjs` | 2,490 | `219d15eaea4a5ebb` |
| `源码/浏览器/存储.mjs` | 4,164 | `ccf2a6ad04043ec1` |
| `源码/浏览器/学习操作.mjs` | 6,120 | `60f7afc0d6f105db` |
| `源码/浏览器/战报.mjs` | 10,061 | `9ad616233f656026` |
| `源码/浏览器/筛选.mjs` | 7,811 | `35bc1515d1bc3ddf` |
| `源码/浏览器/组合.mjs` | 1,015 | `97b8f243cc9e84f3` |
| `源码/浏览器/自测.mjs` | 49,346 | `7cb174245ded5fa7` |
| `源码/浏览器/讲弹层.mjs` | 7,231 | `0eaf223f8bfcf5c2` |
| `源码/浏览器/运行时.mjs` | 2,274 | `c8d721d597e955cd` |
| `源码/编排.mjs` | 1,817 | `da2c791ba09ee238` |
| `源码/路径.mjs` | 248 | `d857f629fcfab23a` |
| `验证日志.md` | 8,365 | `c262b9b248ba73a5` |

---

## ② 隔离验收步骤与命令

原则：`回执/P-209/prototype/v2-split/` **固定只读**，验收前后各记一次目录哈希；所有 build/check 只在临时隔离副本中跑；绝不写 `应用/`、D 盘、正式 content；只合入 v2-split 工程文件。

### 步骤 0：冻结核对（只读，不改）

```powershell
# 记录正式 v2-split 目录哈希（应与基线 b90c97c9…0a31 一致）
node -e "const fs=require('fs'),path=require('path'),crypto=require('crypto');const d='E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split';const walk=(p,b='')=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(p,e.name),b+e.name+'/'):[b+e.name]);const h=crypto.createHash('sha256');let n=0,t=0;for(const f of walk(d).sort()){const b=fs.readFileSync(path.join(d,f));n++;t+=b.length;h.update(f+'\0'+crypto.createHash('sha256').update(b).digest('hex')+'\n');}console.log(n,t,h.digest('hex'));"
```

验收前另记回件目录当前哈希（确认回件不再变化，避免收到半成品/写到一半的快照）：对 `回件\工作区\P209-原型与校验包\工作台\盘点\项目体系\回执\P-209\prototype\v2-split` 用同一脚本算目录哈希，与本节 1.2 的 `af798d06…` 比对；若不同，说明回件仍在更新或已被替换，先停下等总装确认。

### 步骤 1：复制回件到临时隔离目录（保留 6 层工作台路径）

`源码/路径.mjs` 用 `workspace = here/../../../../../..` 定位工作台，因此隔离目录必须保留 `工作台\盘点\项目体系\回执\P-209\prototype\v2-split` 的层级。

```powershell
$src  = 'E:\高中系统工程\项目空间\00-总装\外援任务\20261230-第二批\KimiK3.1Pro-P209-v5.2\回件\工作区\P209-原型与校验包'
$iso  = Join-Path $env:TEMP ('p209-v52-accept-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $iso -Force | Out-Null
Copy-Item -LiteralPath $src -Destination (Join-Path $iso 'pkg') -Recurse -Force
$run  = Join-Path $iso 'pkg\工作台\盘点\项目体系\回执\P-209\prototype\v2-split'
```

（总装若直接跑 `验收\run-kimi-accept.ps1`：该脚本用 `$OutDir` 写 `accept-build.log` / `accept-check.log` 到 `验收\`，做法相同——把 `pkgRoot` 复制到 `%TEMP%\kimi-accept-<guid>`，在副本内 build/check 后删除临时目录；本窗因写域限制未直接调用它，以下实际隔离复跑与其等价。）

### 步骤 2：隔离构建与校验（回件自带快照；期望：build exit 0 / checks 全 true / check PASS "原 39 项 + v5.2 新增"，无 SKIP）

```powershell
Push-Location -LiteralPath $run
node build-preview-v2.mjs       # 期望 exit 0；输出 checks {…全 true…}；生成 index.html / report.json / quality-review-v52.json
node check-preview-v2.mjs       # 期望 exit 0；PASS（原 39 项 + v5.2 新增静态/Edge 自测），不许 SKIP、不许删旧断言
Pop-Location
```

回件自带快照的**本轮实测**（见 `isolated-build.log` / `isolated-check.log`）：
- `build` exit 0：`P-209 v5.1 preview written: bytes=11619186 sha256=705f707e…347f`；`checks` 全 true（43 项，仍为 v5.1 的 checks，无 v5.2 新项）；
- `check-preview-v2` exit 0：`check-preview-v2: PASS（39 项；…11619186 B）`；
- 结论：这只证明“当前快照在旧 content 快照下旧 39 项仍 PASS”，**不等于 v5.2 验收通过**（版本仍 v5.1，无新检查/新 selftest/新文件）。

### 步骤 3：用当前正式 content 叠加复跑（本窗新增的必做兼容性门禁）

原因：P-206 回填 29 条已更新正式 `content/knowledge/{boards,exam-structured}`，回件 workspace 是回填前旧快照；若不先修正 v5.2 校验，合入正式工作台后会直接 FAIL。隔离做法（只在隔离副本中覆盖 content）：

```powershell
$dst = Join-Path $iso 'pkg\工作台\content\knowledge'
Remove-Item -LiteralPath (Join-Path $dst 'boards'), (Join-Path $dst 'exam-structured') -Recurse -Force
Copy-Item -LiteralPath 'E:\高中系统工程\学业工作台\content\knowledge\boards'          -Destination (Join-Path $dst 'boards')          -Recurse -Force
Copy-Item -LiteralPath 'E:\高中系统工程\学业工作台\content\knowledge\exam-structured' -Destination (Join-Path $dst 'exam-structured') -Recurse -Force
Push-Location -LiteralPath $run
node build-preview-v2.mjs
node check-preview-v2.mjs
Pop-Location
```

**本轮实测**（见 `isolated-current-build.log` / `isolated-current-check.log`）：
- `build` exit 0：`bytes=11618524 sha256=71849b14e3cc1cb01242502beef57a4fba0d90859a2b63a2c46e263f473bc579`；
- `check` exit 1：`FAIL 2 / 通过 37`：
  1. `源统计与 meta 一致`：旧断言写死 `meta.stats.slices.total === 7934` 与 `templateParts === 1802`，当前正式 meta 为 `7896 / 1796`（校验输出 `7896 !== 7934`）；
  2. `编校修逐条核源`：旧脚本 `TEXT_REPLACEMENTS` 仍期待 `P206-EXAM-0580` 原卡含旧待修串「`「负载增大」指电阻减小还是增大`」，P-206 回填后原卡该串已修复/不存在。
- 结论：**v5.2 回件/验收脚本必须把这两条旧断言同步到 P-206 回填后的正式 content（7896/1796 + 0580 核源口径），否则即使四项功能齐，合入当前正式工作台仍会 FAIL**。此项已列入 ③/④ 的阻断风险与待总装确认点。

### 步骤 4：差异边界、产物与回滚

```powershell
# 1) 隔离构建产物核对（完整 v5.2 应齐全）
Get-ChildItem -LiteralPath $run | Where-Object { $_.Name -in 'index.html','report.json','quality-review-v52.json' } | Select-Object Name,Length,LastWriteTime
# 2) 只允许 v2-split 内变化：回件 45 文件中变化列表应只含 v2-split 相对路径；不得含 content/、v2/、应用/、D 盘
# 3) 正式 v2-split 目录哈希复核：验收/合入前后均应为 b90c97c9…0a31（合入前）
# 4) 合入前保留回滚基线：P209-v2-split-v5.1正式基线.zip sha256=673b1353…3923；正式 v2-split 备份或依赖 v5.1 zip 回滚
```

验收通过后的合入动作（由总装/有写权窗口执行）：只从回件/zip 取 v2-split 的 45 个工程文件写入正式 `回执/P-209/prototype/v2-split/`，绝不复制回件 `content/**`；随后在正式目录重跑 `node build-preview-v2.mjs` + `node check-preview-v2.mjs`（应对当前正式 content PASS），复核 v2-split 目录哈希与 report 版本 `v5.2`。任何 FAIL/异常按第 ④ 节回滚到 v5.1 zip（sha256 `673b1353…`）并停手回报。

### 验收运行注意

- 本机 `node` 版本 v22.23.2；总装的 `run-kimi-accept.ps1` 内写死 sandbox_runtime 的 node 路径（`C:\Users\21724\AppData\Local\DoubaoWork\User Data\sandbox_runtime\bases\443d029cf52a32ab98529bf54f395ce1\node\node.exe`），需确认该路径存在或改 `$node`。
- 若 Edge 无头不可用：按提示词“跑不了 Edge 就如实说明，并跑完其余全部检查”，但静态检查必须全跑、无 SKIP，并在回执里单列未实跑项；若 Edge 可用，A/B/C 三项的 Edge selftest 段必须实跑出现，不允许以静态检查代替。
- 验收只读原则：不直接运行 `回执/P-209/prototype/v2-split` 内的 `build-preview-v2.mjs`（它会覆盖正式 index/report/quality-review）；本窗只对隔离副本运行。

---

## ③ v5.2 四项 A/B/C/D 逐项判定表

| 项 | v5.2 要求（摘要） | 回件/隔离实测证据（14:58 快照） | 通过条件 | 判定 |
| --- | --- | --- | --- | --- |
| **A 未来 7 天预告点击直达回炉** | 总览未来预告 chip 可点（`button`/`data-ov-rev-future`），打开自测弹层并显示「未来预告·原定日期·可提前自测」；只写 `clearedLog` 一处，提前通过/磕绊从今天重排；report 增 `review.futureClickable=true`、`futureModeRule=…`；新增 `v52FutureClick` 静态检查与 `future-click` Edge selftest | **源码有 A 痕迹**：`回炉.mjs` L130-131 生成 `<button type="button" ... data-ov-rev-future=... aria-label="未来预告：…">`；`分区事件.mjs` L30-31 委托到 `showTalk(futureRow,'future')`；`讲弹层.mjs` L21-22/65 `reviewMode`；`学习操作.mjs` L7/29/32/35 `earlyFuture`；`运行时.mjs` 增 `reviewMode=''`；`页面.mjs` 增 `:focus-visible`/`[aria-disabled]` 样式；`index.html` 含 `data-ov-rev-future` 3 处、`未来预告` 2 处（11,619,186 B sha `705f707e…`）。**但**：`report.review` 仍无 `futureClickable/futureModeRule`；版本仍 `v5.1`；`check-preview-v2.mjs` 未变（0 个 `v52FutureClick`/`future-click`）；`自测.mjs` 未变，无 A 的 Edge 自测。 | 隔离 `build` checks 全 true 且 report 版本 `v5.2`、`review.futureClickable===true`+`futureModeRule`；`check` 含 v52 静态项与 `future-click` 段且 PASS/无 SKIP；A 的点击→banner→未评分无流水→磕绊→`clearedLog` hard→明天复练 / 通过→下次到期≥+3 天 实际跑通（或 Edge 不可用如实说明且其余全过）；只写 `clearedLog` 一处 | **部分实现（A 源码静态有，报告/版本/校验/自测未落；交互未实跑）→ 不通过** |
| **B 薄弱板块按科工具条 + 36 组列表键盘焦点** | `#p2-ov-boardsubj` 升 `role="toolbar"`，roving tabindex（选中 0、其余 -1），←/→/Home/End 循环选中并回焦；`#p2-ov-boards` 全部视角 `role="region" tabindex="0" aria-label=…（全部 N 组）`，PageUp/PageDown/Home/End 滚动；重绘后回焦不丢；report `boardPanorama.keyboard='toolbar-roving+scroll-region'`、`focusReturn`；静态 `v52BoardKeyboard` + `board-keyboard` Edge selftest | 回件：`role="toolbar"` 0 处（仍 `role="group"` 4 处）；`PageDown` 0 处；`toolbar-roving` 0 处；`源码/模板/作战台.mjs`、`源码/浏览器/分区事件.mjs` 等无 B 相关改动（仅分区事件 A 改动；`回炉.mjs` B 相关未变）；`report.boardPanorama` 仅 `ranges/allGroups/default/subjectFilter/note`；无 `v52BoardKeyboard`、无 `board-keyboard` 段。 | 静态检查与 Edge selftest 均实跑 PASS（或 Edge 不可用说明+其余全过）；键盘交互证据含切科/aria-pressed 唯一/Home·End/列表滚动/回焦；report 字段齐；无新增裸色值 | **未实现（未实跑）→ 不通过** |
| **C 备份导出可选含/不含筛选视图** | 备份卡增 `#p2-bk-withview`（默认勾选）；`buildBackup(opts)` 支持 `includeView===false` 时整段不写 `view`（version `5.2`）；导入仍兼容，提示「筛选记忆 未包含」且不恢复筛选；导出下载与文本框同一 checkbox；report `filterMemory.backup.includeViewOption=true`、`noViewBehavior`；静态 `v52BackupOption` + `backup-view-option` Edge selftest | 回件：`p2-bk-withview` 0 处、`includeView` 0 处、`筛选记忆 未包含` 0 处；`源码/浏览器/备份.mjs` 仍 `function buildBackup(){`（无 opts），`备份事件.mjs` 导入仍只 `res.view?' · 筛选记忆 已恢复':''`；两文件与正式 v5.1 字节一致；`report.filterMemory` 仍只有 `key/fields/restore/backup` 旧描述；无 `v52BackupOption`、无 `backup-view-option`。 | 静态检查 + Edge selftest 实跑 PASS；取消勾选备份 JSON `!("view" in bk)` 且 version `5.2`；导入后筛选不变且提示「未包含」；勾选时仍有 view；report 字段齐 | **未实现（未实跑）→ 不通过** |
| **D 质量事实审校 244→264** | 对 20 条预审清单（数学 10 + 生物 10）对照源数据逐条核实，真实修正不硬凑；`quality-review.mjs` 增 `twelfthBatch` 20 条并生成 `quality-review-v52.json`；summary `factChecked=264`、`structuralOnly=561`、`defects` 按实际；页面审校节增第十二批；build/check 旧 244/581 断言同步；不覆盖 v48 | 回件：`quality-review.mjs` 与 `curation.mjs` 与正式 v5.1 逐字节一致（无 `twelfthBatch`）；无 `quality-review-v52.json`；`quality-review-v48.json` 未变；`report.qualityReview.summary` 仍 `factChecked=244 / structuralOnly=581 / defects=0`；无新增 20 条审校记录、无 264 断言；20 条预审 ID 均不在 P-206 回填 29 条目标内（可对照源卡，但仍须在 P-206 回填后的当前正式 content 上核源）。 | 正式 `quality-review-v52.json` 存在且含 20 条逐条 `verdict`/`note`（对照当前源卡，结论可复核）；`factChecked=264`（`structuralOnly=561`），`defects` 与逐条一致、不凑 0；构建页/报告/check 的 244/581 断言更新；旧 v48 保留；20 条发现错即改并记缺陷 | **未实现（未实跑）→ 不通过** |

### 全局 v5.2 交付要求核对（与四项并列的硬条件）

| 要求 | 回件现状 | 判定 |
| --- | --- | --- |
| 版本统一升 `5.2`（页面/report/schema/备份 version） | `report.version='v5.1'`、`schema='p209-exam-fusion/v5.1'`；`index.html` 标题/页脚仍 v5.1；`build` 输出 `P-209 v5.1 preview written` | **未达** |
| `build-preview-v2.mjs` 内部 checks 全 true + 新增 v52 检查 | 回件 build checks 仍 43 项（全 true），无 v52 新项 | **未达（仅旧 checks）** |
| `check-preview-v2.mjs` 全 PASS：原 39 项 + 新增静态/Edge，不 SKIP、不删旧断言 | 脚本与 v5.1 逐字节一致；隔离回件快照 PASS 39 项（旧）；隔离叠加当前正式 content FAIL 2（7934 vs 7896；P206-EXAM-0580 旧串） | **未达 + 当前 formal content 下直接 FAIL** |
| `quality-review-v52.json` 及 `report` v5.2 字段齐全 | 缺失 `quality-review-v52.json`；review/boardPanorama/filterMemory 均无 v5.2 新字段 | **未达** |
| 同步更新 `skill/p209-split-maintain` 到 v5.2 口径 | SKILL.md/pitfalls.md/workflow.md/重建并校验.mjs 与正式 v5.1 逐字节一致 | **未达** |
| 交付 `P209-v5.2-拆分工程.zip` + `交付说明.md` | 回件全树均缺失 | **未达（仅工作区快照）** |
| 只改 v2-split 工程；不碰应用/content/D 盘/不新增存储键/第二套排期 | 回件 v2-split 8 文件变动限于工程内（源码含 A 痕迹）；但回件工作台带旧 content 快照（17 文件与当前正式不同），须只合工程不合 content | **需总装确认（只合 v2-split）** |
| `v2/`、`应用/`、`content/`、D 盘未动 | 回件工作台无 v2/ 或 应用/ 目录；content 为旧快照（非新改）；未写 D 盘可能须总装核 | **待总装确认（隔离合入时只取 v2-split）** |

### 未实跑项清单（明确标注）

- **A 交互链路未实跑**：只做了源码/构建页面静态取证；回件 `自测.mjs` 与 `check-preview-v2.mjs` 未新增 A 的 Edge selftest，`future-click` 未运行。
- **B 键盘交互未实跑**：无实现、无 selftest。
- **C 备份选项未实跑**：无实现、无 selftest。
- **D 事实审校未实跑**：无 `twelfthBatch`、无 `quality-review-v52.json`、无 264 断言。
- **Edge 无头**：回件旧 39 项内的 Edge 测试在隔离回件快照跑到了 PASS（日志末尾 `Edge 无头 DOM`、`Edge 无头自测模式 v5.1` 两行 PASS）；但 v5.2 新增 Edge 自测不存在、未实跑。叠加当前正式 content 的 `check` 在进入 Edge 前即因 2 项静态 FAIL 退出，其 Edge 段结果不完整。
- **回件完整性**：14:58 快照未见交付 zip/交付说明，且回件最新 mtime 停在 14:46:49；不排除外援仍在写入或只做了 A 就中断，须总装确认后再取最终回件重算哈希。

---

## ④ 通过 / 返工 / 阻断判定规则

| 判定 | 触达条件 | 处置 | 本轮回件对应 |
| --- | --- | --- | --- |
| **阻断（BLOCK）** | ① 回件不完整或仍在写入：无 `P209-v5.2-拆分工程.zip` 或无 `交付说明.md`，或缺 `quality-review-v52.json`，或回件目录哈希在验收窗口内变化；② 回件含越界改动（v2-split 之外有 content/应用/v2/D 盘写入或无法排除旧 content 覆盖风险）；③ 隔离 `build` exit≠0 或 `checks` 有 false；④ 隔离 `check-preview-v2` 有 FAIL 或 SKIP；⑤ 用当前正式 content 叠加复跑仍 FAIL；⑥ Edge 不可用且未如实说明，或拒绝说明未实跑项 | 不进入合入；退回总装/外援补齐；文件保持正式 v2-split 只读（目录哈希 `b90c97c9…` 不变）；写清缺口与复跑命令 | **当前命中**：无 zip/交付说明/quality-review-v52、版本仍 v5.1、B/C/D 未实现、check 未增项；且当前快照 14:58 未再更新（疑似未完成/中断）。→ 暂判阻断，等总装确认最终回件 |
| **返工（REWORK）** | 回件完整且可隔离构建/check，但任一硬条件未达：A/B/C/D 任一验收点不通过；report 缺 v5.2 字段；版本未升 `5.2`；Skill 未同步；D 审校未按 20 条逐条核实/有错未记/凑 0；未适配 P-206 回填后 content（meta 7896/1796、P206-EXAM-0580 核源断言）导致正式目录 check FAIL；功能有实现但 selftest 覆盖不足/无证据 | 出返工单列明条目前后证据与复跑命令，退回 Kimi/外援修；正式 v2-split 不动；v5.1 基线保留 | 即使补交 zip+交付说明，仅当前四项状态（A 部分、B/C/D 无）也会按返工处理 |
| **通过（PASS）** | 全部满足：① 回件齐（zip + 交付说明 + v2-split 45 文件/或新增文件清单）；② 隔离回件 `build` exit 0、checks 全 true、`check-preview-v2` PASS（原 39 + v5.2 新增静态/Edge，无 SKIP），三产物 `index.html`/`report.json`/`quality-review-v52.json` 齐；③ 逐项 A/B/C/D 满足上表通过条件（含 Edge 自测；或 Edge 不可用如实说明且其余全过，未实跑项单列）；④ 用当前正式 content 叠加隔离复跑同样 PASS（7896/1796、0580 口径正确）；⑤ 只改 v2-split，无越界，Skill 同步，版本 5.2/report 字段齐；⑥ 正式 v2-split 目录哈希验收前后保持基线（合入前 `b90c97c9…`），回滚基线 v5.1 zip 保留 | 方可由总装/有写权窗口执行合入：只合 v2-split 工程文件，不合回件 content；合入后正式目录复跑 build/check 并复核目录哈希；保留 v5.1 zip | 当前未达 |

**待总装确认点（回件补齐后仍需裁定的边界）**：
1. **content 基线**：回件 workspace 是 P-206 回填前快照（meta `4cfbcdd0…` 7934/1802/98）；合入正式当前 `content`（meta `65c5cb76…` 7896/1796/99）后，旧 check 的 2 条断言必须改（详见第 ② 步骤 3）。请总装确认验收以**当前正式 content**为准，并要求外援在回件校验里同步这两项（而不是用旧 content 过关）。
2. **回件是否最终版**：14:58 快照缺 zip/交付说明且 B/C/D 未落地；请确认外援是否仍在写（若仍在写，等最终回件后重算哈希再验收；若已终止，则按返工/阻断退回）。
3. **A 的提前通过排期口径**：设计方案默认「提前自测按今天重排下一次」；若总装/用户要求「提前通过不缩短原间隔」，需在 A 中改 `reviewModel` 一条规则（`good` 取 `max(原到期+原间隔, 今天+3)`），当前回件未见说明；连讲态点击未来 chip 是直接 `return` 还是 `aria-disabled` 也请确认（回件 `回炉.mjs` 用 `drillChain?' aria-disabled="true"':''` 且委托 `if(drillChain)return;`）。
4. **B 的 DOM/焦点细节**：是否接受 `role="toolbar"` + roving tabindex + `role="region"` 键盘滚动；重绘后回焦与 `aria-pressed` 唯一性需 Edge 自测证明（当前无 B 实现）。
5. **C 的导入提示**：无 `view` 时提示「筛选记忆 未包含」是否对旧备份也统一显示（设计方案建议统一）；导出下载与填入文本框是否共用同一 checkbox。
6. **D 的 20 条与 note 口径**：是否要求 20 条全部逐条对照当前 `content/knowledge/exam-structured/SX.json` / `SW.json` 的 `original.value`（P-206 回填后）；预审待核 2 条（0329 常规约定/+k 一般式、0177 内环境作用表述）是否按预审补边界说明；如发现缺陷不得凑 0。
7. **合入范围**：只接受 v2-split 工程文件与 `skill/p209-split-maintain` 同步；回件工作台里的 content/旧快照绝不覆盖正式 content；合入前正式 v2-split 目录哈希保持 `b90c97c9…`，v5.1 zip 保留回滚。
8. **Edge 可用性**：验收机 Edge 无头是否可用；若不可用是否接受“如实说明 + 其余全跑”（提示词允许，但须总装确认）。

---

## ⑤ 五项原则验收表与开源借鉴卡（简表）

### 5.1 五项原则验收表

| 原则 | 验收要点 | 当前回件证据 | 判定 |
| --- | --- | --- | --- |
| 体系化 | A 复用 `reviewModel().future` 与 `clearedLog` 单一排期源；B 沿用 `boardSubj`/`aria-pressed`；C 复用 `buildBackup`/`applyBackup`/`viewPayload`；D 沿用 `quality-review.mjs` 批次结构；不改既有账本/存储键 | A 源码在旧函数链上增 `reviewMode/earlyFuture`（未见第二套排期/新存储键）；B/C/D 未实现；版本/报告未升 v5.2 | **部分（仅 A 静态）** |
| 模块化 | A/B/C/D 各自独立函数/控件/批次，可单项回退；不打破 v2-split 模块边界；回件变化仅在 `源码/浏览器/*`、`源码/样式` 等对应模块 | 改动 8 文件集中在 v2-split 工程内，源码按模块分布；B/C/D 尚无改动；无单项回退说明/提交粒度证据 | **部分（结构尚可，交付未齐）** |
| 小型化 | 无新页面/库/存储键；`buildBackup` 仅增布尔选项；`reviewModel` 传回 row 引用；审校仅追加 20 条 | A 增少量代码/样式（+6 ~ +559 B/文件）；未新增依赖/存储键（static 未见）；B/C/D 未落；缺 `quality-review-v52.json` | **待完整回件复核** |
| 一体化 | 未来预告→弹层提前自测→同一 banner/战报/回炉队列刷新；工具条键盘与点击同源；备份选项与导入同源；审校进入同一清单 | A 有 `reviewMode/earlyFuture` 联动迹象；B/C/D 未实现，无法验同源闭环 | **未达** |
| 实用性 | 提前练不用等明天、键盘可达、分享备份可去个人筛选、审校补到 264 条；可用/可验证/可回退 | 当前仅 A 静态痕迹；B/C/D 未实现，`check` 仍 39 旧项且当前正式 content 下 FAIL 2；缺交付说明/回滚口径 | **未达** |

### 5.2 开源借鉴卡（简表）

| 层 | 查了什么 | 命中什么 | 借用级别与合规 | 当前证据 |
| --- | --- | --- | --- | --- |
| 项目 / 子项目 | 沿用 `回执/P-209/开源借鉴/P-209-开源借鉴清单-v2.md` 对照（Anki Forecast、WAI-ARIA APG、FSRS、Obsidian、Anthropic Skills） | 无新增仓库；本轮输入方案未新增外网检索 | L1—L3 只读思路（无复制代码/无新依赖） | 回件未改 `开源借鉴/` 文件；`index.html` 无外链（旧 check `noExternal` PASS；回件快照 checks `noExternal:true`） |
| 模块 / 小模块 | ① APG toolbar roving tabindex → B 按科工具条键盘；② Anki Forecast 直达/提前复习 → A 未来预告点击；③ Obsidian 本地可携带 → C 备份视图可选 | 均自写，不复制第三方源码，不新增依赖 | L1—L2（只读思路） | 当前回件仅 A 有部分自写痕迹；B/C 未见实现；未见 v5.2 新增对照记录（`开源借鉴清单-v2.md` 未更新） |

---

## 附：本目录产物（只读复核留痕）

- `ACCEPTANCE-PREP.md`（本文件）
- `isolated-build.log`：回件快照隔离 build 输出（v5.1，exit 0，bytes 11,619,186 sha `705f707e…`）
- `isolated-check.log`：回件快照隔离 check 输出（PASS 39/39，旧基线）
- `isolated-current-build.log`：回件 v2-split + 当前正式 content 隔离 build 输出（exit 0，bytes 11,618,524 sha `71849b14…`）
- `isolated-current-check.log`：回件 v2-split + 当前正式 content 隔离 check 输出（FAIL 2 / 通过 37；7934≠7896；P206-EXAM-0580 旧串缺失）
- 隔离副本内的临时文件已清理（仅残留一个空的 `isolated-current\` 目录，被运行句柄占用暂未删，不影响验收/无正式文件影响）；正式 `回执/P-209/prototype/v2-split/` 目录哈希复核保持 `b90c97c9a42862de55082afab8c052a06064889a6aaa774c6a136d6b36db0a31`（零改动）。