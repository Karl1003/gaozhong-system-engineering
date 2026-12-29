# P-317 外部拓展与实验目录 · 首棒盘点（只读子智能体 p317-audit）

- 工位：巧传成范-大项目（P-300）派出子智能体 `p317-audit`｜日期：2026-12-29
- 性质：**只读盘点**；不联网、不改 `应用/`、不镜像 WeduLab、不伪造覆盖
- 依据：`盘点/项目体系/调度/P-317.md` 全文；`应用/zones/lab/` 下 `experiments-data.js`、`catalog.js`、`lab-tools.js`、`plugin.json`、`实验目录.html`、`演示总台.html`；`应用/data/labs.js`；`应用/scripts/sync-labs.mjs`；`回执/P-311/K-01-K-06-接口清单.md`
- 口径：数字一律由脚本实测（node 截取 `window.*` 赋值后 `JSON.parse`），未实测项标「待核」

---

## 1 103卡核验

### 1.1 数据源位置

| 项 | 实测 |
| --- | --- |
| `window.LAB_CATALOG` | `应用/zones/lab/experiments-data.js` **第 1 行**（赋值起始），截取对象 113,400 字符，`JSON.parse` 成功 |
| `window.LAB_EXTERNAL` | 同文件 **第 2 行**，截取对象 3,756 字符，`JSON.parse` 成功 |
| `LAB_CATALOG` 顶层键 | `schema`、`updated`、`totals`、`labs`（**无**顶层 `bySubject` / `byBook`，二者在 `totals` 内） |
| `schema` / `updated` | `workbench/lab-catalog/v2` / `2026-12-24` |
| 卡对象字段 | `id, s, book, ch, title, type, equip, materials, steps, see, why, points, traps, safety, dims, visual, source, purpose, essence, rtype, labNote`（科目字段名是 `s`，不是 `subject`） |

### 1.2 权威数与实测数逐项对账

| 项 | 声明值（`totals`） | 实测值 | 结论 |
| --- | --- | --- | --- |
| `labs.length` | `totals.all = 103` | **103** | 一致 |
| WL（物理） | `bySubject.WL = 24` | **24** | 一致 |
| HX（化学） | `bySubject.HX = 40` | **40** | 一致 |
| SW（生物） | `bySubject.SW = 39` | **39** | 一致 |
| `byBook` 合计 | 14 册合计 **103** | 逐册 14/14 全部与声明相等，合计 **103** | 一致 |
| `exclusive` | `totals.exclusive = 103` | 103 张卡 103 个唯一 id，无重复 | 一致 |

`byBook` 逐册（声明＝实测，全部相等）：必修第一册 31｜必修第二册 9｜必修第三册 4｜选择性必修第一册 4｜选择性必修第二册 3｜选择性必修第三册 2｜选择性必修1 化学反应原理 7｜选择性必修2 物质结构与性质 1｜选择性必修3 有机化学基础 3｜必修1 分子与细胞 15｜必修2 遗传与进化 8｜选择性必修1 稳态与调节 2｜选择性必修2 生物与环境 8｜选择性必修3 生物技术与工程 6。
- 分册归属：WL＋HX 共用「必修第一~三册 / 选择性必修第一~三册」6 册（31+9+4+4+3+2＝53）＋ HX 专有 3 册（7+1+3＝11）＝ 64 ＝ 24+40；SW 4 册（15+8+2+8+6）＝ 39。无跨科错挂。

### 1.3 各科 id 区间与编号规律

| 科 | 数量 | id 区间 / 编号规律 | 实测 |
| --- | --- | --- | --- |
| WL | 24 | `WL-01` … `WL-24`，两位零填充，连续无缺号 | 连续 24 个 |
| HX | 40 | **两套并存**：① 点分编号 `HX-LAB-1.1~1.3`（3）、`2.1~2.10`（10）、`3.1~3.5`（5）、`3.5b`（1，**带字母后缀**）、`4.1`（1）＝20；② 无点编号 `HX-LAB-1` … `HX-LAB-20`，连续 20 个。合计 40 | 点分 20 ＋ 无点 20 ＝ 40；**两套前缀重叠**（`HX-LAB-1` 与 `HX-LAB-1.1` 同存），按 id 字符串排序会交错 |
| SW | 39 | `SW-01` … `SW-39`，两位零填充，连续无缺号（文件内出现顺序非升序：SW-37/38/39 排在 SW-10 前） | 连续 39 个 |

- 编号规律提示：HX 的 `3.5b` 与点分/无点双套是**已知异构**，迁移到 K-06 清单（`oldId→newId`）时需显式给出新 id，不能靠规则推导。

---

## 2 覆盖矩阵

### 2.1 `visual.type` 分布（全量 103）

| type | 数量 | 说明 |
| --- | --- | --- |
| `exam` | 80 | 教材核心实验台（物理 15 / 化学 34 / 生物 31） |
| `demo` | 8 | 分步演示（物理 6 / 化学 1 / 生物 1） |
| `bench` | 11 | 交互模型台（物理 3 / 化学 4 / 生物 4） |
| `model` | 2 | 模型演示（化学 1 / 生物 1） |
| `reaction` | 1 | 反应微观（生物 1） |
| `compare` | 1 | 对比模型（生物 1） |
| 无 `visual` | 0 | — |

### 2.2 科目 × 配套类型 覆盖矩阵（实测；没有的写 0）

| 科目 | 卡数 | `visual.type=demo` | `visual.type=exam` | 其他 type（bench/model/reaction/compare） | 无 visual | 有 `visual.href` | 有 `labNote` | 有 `related`（非空数组） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| WL | 24 | 6 | 15 | 3（bench 3） | 0 | 6 | 13 | 2 |
| HX | 40 | 1 | 34 | 5（bench 4、model 1） | 0 | 1 | 33 | 21 |
| SW | 39 | 1 | 31 | 7（bench 4、reaction 1、compare 1、model 1） | 0 | 1 | 36 | 8 |
| **合计** | **103** | **8** | **80** | **15** | **0** | **8** | **82** | **31** |

口径说明（防止夸大）：
- 「有专属交互/模型入口」＝ `visual` 非空且 type≠demo（exam/bench/model/reaction/compare）＝ 80+15＝**95**；其中真正「模型/交互台」类（bench+model+reaction+compare）＝ **15**。
- 「有分步演示」＝ `visual.type==='demo'` 且 `visual.href` 非空 ＝ **8**（WL-02/06/07/13/14/15、HX-LAB-2.4、SW-05，href 均为 `分步演示.html#<id>`）。**不能**把「目录有 103 张」说成「103 个实验都有交互台」。
- `labNote` 有值 82（缺 21：WL 11 / HX 7 / SW 3）；`related` 非空 31（WL 2 / HX 21 / SW 8）。
- 以上计数均按 `labs[].s` 分科实测，与 `totals.bySubject` 同口径。

---

## 3 WeduLab合规

### 3.1 数量核对表

| 项 | 任务卡/声明 | 实测 | 结论 |
| --- | --- | --- | --- |
| `window.LAB_EXTERNAL` 键数 | 46 张卡映射 | **46**（`experiments-data.js:2`） | 一致；46 个键全部命中 `LAB_CATALOG.labs[].id`，无悬空键 |
| 分科映射 | —（未声明） | WL 19 / HX 15 / SW 12 | 合计 46 |
| 映射值字段 | — | 46 个值均含 `slug`/`name`/`note` 三字段（46/46/46） | 无缺字段 |
| 映射到的 WeduLab 实验台（唯一 slug） | — | **22** 个（物理 6 / 化学 8 / 生物 8） | — |
| 演示总台 `#external-wedulab` 链接数 | 26 | **26** 个 `<a href="https://wedulab.com/labs/…">`，26 个唯一 URL（区块起于 char 5483） | 一致 |
| 实验目录 `#extWedulab` 链接数 | 26 | **26** 个，26 个唯一 URL（区块起于 char 10357） | 一致 |
| 两页 URL 集合 | 26 个官网直达 | 两页 26 个 URL **完全相同** | 一致 |
| 分科分布 | 物 6 / 化 8 / 生 8 / 数 4 | 物 6（motion/volt/fields/waves/optics/thermo）｜化 8（periodic/electro/crystal/gas/reaction/mechanism/vsepr/analysis）｜生 8（cell/pea/immune/gene/evolve/eco/micro/dna）｜数 4（geo/conic/func/construct）＝26 | 一致 |
| 映射 slug 与官网链接的关系 | — | 交集 20；仅映射有 `sulfur`、`stem` 2 个（`LAB_EXTERNAL` 有、总台无直达链接）；仅官网有 `gas`、`immune`、`geo`、`conic`、`func`、`construct` 6 个 | 记差异，不算错 |
| 全目录 wedulab 出现次数 | — | 演示总台 26、实验目录 26（均为 `<a>`，无 iframe/embed/script 引用） | — |

### 3.2 `plugin.json` → `externalResources` 逐字段

| 字段 | 实测值 |
| --- | --- |
| `id` | `wedulab` |
| `name` | `WeduLab 教学工具集` |
| `url` | `https://wedulab.com/?lang=zh-CN` |
| `author` | `WY` |
| `licenseUrl` | `https://wedulab.com/LICENSE.txt` |
| `mode` | `link-only` ✅ |
| `mirrorAllowed` | `false` ✅ |
| `embedAllowed` | `false` ✅ |
| `entry` | `演示总台.html#external-wedulab` ✅（区块 id 已核存在） |
| `catalog` | `实验目录.html` |
| `portalLinks` | `26` ✅ 与实测 26 一致 |
| `mappedExperiments` | `46` ✅ 与实测 46 一致 |

另核：`plugin.json` `hashRoutes['实验目录.html']` = `["#exp-WL-01","#exp-HX-LAB-1"]`（深链路由登记在位）。插件 `id=gaozhong-virtual-lab`、`name=高中虚拟演示`、`version=3.3.9`。

### 3.3 署名 / 许可 / 外链属性

- 演示总台：`#external-wedulab` 区块内 `<p class="note">` 写明「WeduLab 教学工具集（作者 WY，wedulab.com）…本页只提供官网链接分享，不镜像、不内嵌、不复制其代码、模型、插图或课件文案…请遵守 <LICENSE 链接> 并注明来源」；全页 `target="_blank"` 28 处、`rel="noopener noreferrer"` 28 处（＝26 个实验台链接 ＋ wedulab 首页 ＋ LICENSE）。
- 实验目录：`#extWedulab` 内 `<p class="note">` 写明「来源：WeduLab（wedulab.com），作者 WY…只作链接分享，不镜像、不内嵌、不复制…请遵守 LICENSE」；全页 `target="_blank"` 27、`rel="noopener noreferrer"` 27（＝26 ＋ LICENSE）。
- 结论：26+26 个外链**全部**带 `target="_blank" rel="noopener noreferrer"`；署名 WY 与 LICENSE 链接两页均在位。

### 3.4 镜像核对（只查 `应用/zones/lab/`）

| 检查 | 实测 | 结论 |
| --- | --- | --- |
| 文件名含 `wedu` 的资源文件 | **0 个**（`find -iname "*wedulab*"` 空；目录清单无 wedu 命名文件） | 无镜像文件 |
| 正文提及 `wedulab` 的文件 | 5 个：`catalog.js`(3 处)、`plugin.json`(10)、`README.md`(12)、`实验目录.html`(33)、`演示总台.html`(33) | 均为链接/许可说明文本，非代码、非插图 |
| iframe / embed 引用 wedulab | 0（两页 26 个均为普通 `<a>`） | 无内嵌 |
| WeduLab 代码/模型/插图/文案复制 | 未发现（无其 js/css/图片文件，无 `?embed` 或 iframe） | 无镜像 |

---

## 4 双向联动（子智能体实测；主对话代补 §4—§8）

- `catalog.js:216` 关闭详情时清 `#exp-` hash；`:218-223` `openFromHash` 取 `#exp-<id>` → `decodeURIComponent` → `labs.some(id)` → `openDetail`（103 id 全覆盖，静态 0 死链）。
- `plugin.json hashRoutes['实验目录.html']` = `["#exp-WL-01","#exp-HX-LAB-1"]`（仅 2 个样本键）。
- `lab-tools.js:24-35` `visualHref` 支持 `demo / compare / reaction / periodic / model / exam`（另按 key 兜底到 物理/化学/生物演示.html）。
- `应用/data/labs.js`（`sync-labs.mjs` 生成）：`labs` 46 条均带 `lab` bridge `{note,visual,related,demo,catalog,preview,external}`（external 14 条）；`catalog` 103 条 kind 全为 `visual`，`href=zones/lab/…?embed=1#…`、`page=…实验目录.html?embed=1#exp-<id>`。
- 锚点运行时解析**未实测 → 待核（需浏览器）**。

## 5 巡检脚本与 dry-run 输出

- 脚本：`回执/P-317/subagents/p317-audit/check-external-links.draft.mjs`（只读、离线 `--dry-run`，不联网）。
- 主对话复跑：`node …/check-external-links.draft.mjs --dry-run` → EXIT=0；输出 **待检链接 28 条**（26 官网直达 ＋ 2 仅卡映射 sulfur/stem）；「仅官网直达（无卡映射）6 条：gas、immune、geo、conic、func、construct」；「仅卡映射（无官网直达链接）2 条：sulfur、stem」。
- 本地静态死链：`data/labs.js` catalog 条目 103；目标文件缺失 0；demo 型卡 href 目标文件缺失 0；锚点运行时解析待核。
- 联网 HEAD 巡检**未跑**（无网络授权），脚本 `--check-online` 形态留待下一棒。

## 6 K-06 映射

1. `expId ← LAB_CATALOG.labs[].id`（稳定 id，如 `WL-01`、`HX-LAB-2.6`）；`oldId ←` 现 id（未迁移时 `oldId===newId`）；`newId ←` 待建（HX 双套编号 `HX-LAB-1` 与 `HX-LAB-1.1`、`3.5b` 需显式给值）。
2. `targetId ← visualHref(visual)` 产出的 `<page>#<hash>`（如 `物理演示.html#phy-exam@wl01`、`模型演示.html#compare-dnarna`）或 catalog bridge 的 `实验目录.html#exp-<id>`。
3. `params ← {}`（现 `visual.mode` 内嵌在 hash `@wl01`，迁移时可提升为 `params.mode`）；`status ←` 有 visual 且目标文件存在 → `可用`（当前 103/103 静态通过）、`无配套` 当前 0、锚点未实测 → `待核`；WeduLab 外链（46 卡）**不进** targetId，另置 external。

## 7 待核项

- 28 条外链联网 HEAD 巡检（需网络授权）。
- 深链 / 锚点运行时解析、`@info-` 组合（需浏览器）。
- `catalog.js` 3 处 wedulab 文本用途（渲染外链块）运行态表现（需浏览器）。

## 8 一句话结论

103 卡目录三处计数一致（labs 103 = bySubject 24/40/39 = byBook 合计 103）；WeduLab 46 卡映射 / 26 链接（6/8/8/4）link-only 合规、无镜像；巡检脚本 dry-run 可跑（待检 28 条）；双向联动静态 0 死链，锚点运行时待核。

