# 主线重启包 · 6.0.1-M5D178（2026-12-26）

> 给新主线会话：先读本文件即可接手；除 §0 指定的文件外，不要全量读 `更新日志.md`、`未完成.md`、`data/` 生成物和大 JSON。机器可读细节见 `接手卡.json`。

## 0. 复制给新会话的启动词

```text
你是「高中系统工程」主线助手，产品名「守中致通」，工程根 E:\高中系统工程（唯一 Git 仓库与 Obsidian 库）。

开工只做这些，不要先做别的：
1. 读 本地AGENTS\重启包.md、接管协议.md、上下文入口.md、工作框架.md、避坑清单.md、现在.md、工程现状.md；用 Grep 只看 学业工作台\工作台账\未完成.md 的 [开]/[半] 与 U-100 段，不全量读。
2. 在工程根跑 pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1；跑 git log -3 --oneline；工作树约 1029 项未提交，只看 git status --short | Measure-Object 计数和你要动路径的状态，不整屏列。
3. 报五句：现在到哪／悬什么／准备动哪件／需你配合什么／上次欠什么。
4. 然后按我下面给的主题连续自主推进，做完一个里程碑再收口；称呼用「用户」，回复精简，首屏不铺大段文本。
5. 硬边界：只改 学业工作台\应用、content、本地AGENTS；数据收集\、归档\ 只读；不 git add -A、不回滚、不代提交并行线；未明确要求不出上线包、不自动部署；只做桌面版。
6. 交付前在 学业工作台\应用 跑 pwsh scripts\build-all.ps1 -VerifyIdempotent 与 pwsh scripts\check-all.ps1，末行 FAIL 0 才交付；提交只暂存本轮路径，推送用 git -c http.version=HTTP/1.1 push origin main。

我的本轮主题：<在这里写主题；留空则默认继续 U-100 的下一步>
```

## 1. 当前现场（2026-12-26）

| 项 | 当前值 |
| --- | --- |
| 版本 | `6.0.1-M5D178`（显示 `v6.0.1`），唯一版本源 `学业工作台/应用/VERSION` |
| 产品提交 | `6.0.1-M5D178` 发布口径校准与上线包收口；前承 `6.0.0-M5D177` Windows 桌面版与 U-100 P0–P5 收口；已推送基线 `2dd0ade0`（与 `origin/main` 一致） |
| 最新验证 | T-066 基线：`check-all` 28 项中 27 PASS／1 FAIL（仅并行线新技能 `dev-quality-kit` 未登记 `skill-packs.json`，非本包改动）；`check-architecture` 29/0（含巧传成范 18 面板 5 项契约断言）、`check-modules` 五项 5/5＋体系化缺口 0＋工程化 16 节点/28 闸门、`check-generated` 16/0、`check-learning` 55/0、`check-connect`/`check-policy`/`check-usability` PASS；`check-policy` FAIL 0（语文必背 60 篇，全文 **60/60**）；`check-bases`/`check-sound`/`check-contrast` PASS；`build-all -VerifyIdempotent -SkipChecks` 16 节点＋幂等 PASS（344 产物 e77b8e8f3952）；Electron 实测架构总览与语文必背 60/60、巧传成范 18 面板与懒加载重库（HTTP＋file://）PASS；合宪自检 PASS；`build-all -VerifyIdempotent` 以当次输出为准 |
| 工作树 | 约 1029 项未提交（并行线 HX/SW/WL 板块、settings/sound/lab、统一连接层、用户资料等）；不清理、不回滚、不代提交 |
| 线上与发布 | 线上静态页 `5.2.0-M5D169` 已验证全部 200；本地 `6.0.1-M5D178` 已生成上线包与交接说明（未部署）；Windows 桌面版 `6.0.0` 已安装到 `D:\Apps\守中致通`、数据目录 `D:\Data\ShouzhongZhitong` |
| 主线焦点 | 三线制改革主线 **T-044～T-066** 已落地（T-066 巧传成范 18 面板拆分收口 U-99：index 225.5KB→28.9KB、`site/panels/panel-*.js` 18 片段、架构闸门 29 项；前承 T-065 架构层升级：模块契约 v2 56/56、视图注册与面板槽位单一源、法依程式实时架构总览、16 构建节点、28 项闸门；语文必背 60 篇全文 60/60；前承基底与配乐保留基线、工程清理、H 组助手、K-01/LAB 建模与契约、滴定会话真值、全工作台口径对齐、核心流程巡检与验收清单 10 组全过、过期指向与碎屑清理第三轮）；U-100 P0–P5 已收口；Windows 桌面版 6.0.0 已安装，用户按 T-066 同步后的验收清单确认 OK 后重建 6.0.1 安装包并覆盖旧版（数据目录不动），本轮不打包不部署不覆盖 |
| 下一步 | 用户审阅 T-065/T-066 架构层成果与 `学业工作台/盘点/改革成果验收清单-20261226.md`（OK 后更新守中致通）；T-066 已收尾（U-99 关闭，巧传成范面板拆分与闸门守卫落地）；主线下一棒按用户架构反馈继续加码，候选：新增 44 篇注译/句式/朗读分批／U-94／架构层下一切口；专项线/验收线各自补 manifest 与复核 |

## 2. 下一轮首选任务（一次只推一条，做完收口）

1. **用户审阅验收清单**：请用户逐项试用 `学业工作台/盘点/改革成果验收清单-20261226.md`（已同步 T-065/T-066 架构层、巧传成范 18 面板与必背 60/60；需要用户拍板的项逐条确认），用户说 OK 后再重建 6.0.1 桌面安装包并覆盖 `D:\Apps\守中致通`（数据目录 `D:\Data\ShouzhongZhitong` 不动），未获 OK 不打包不覆盖。
2. **主线下一棒（按用户架构反馈选）**：候选为架构层继续加码／新增 44 篇注译/句式/朗读分批／U-94；开工时按 ready 与无阻塞判据选其一并登记写令牌。T-066 已收尾（U-99 关闭：巧传成范 18 面板拆分、架构闸门 29 项；前承 T-065 架构契约 v2 与单一源、全文 60/60）。
3. **其他队列**：新增 44 篇（教材内 34＋课标补充 10）注译/句式/朗读是否排入下一批；U-90/U-91/U-87/U-94 按用户指定主题推进（U-99 已完）；专项线/验收线各做各的，主线不代改；实验室单点由专项线负责，主线聚焦整个守中智通改革。

## 3. 红线（不可违背）

- 单根 `E:\高中系统工程`；唯一 Git 仓库与 Obsidian 库；内容唯一源 `学业工作台/content/`，产品唯一源 `学业工作台/应用/`。
- 不越界：一个文件一个主人；方法区只读；不代改他人产出；不替用户执行学习任务；不编造来源、答案、数字；不删卡（越界进另册）。
- 长期覆盖高中六科全学段，当前必修一优先深化；非必修一与另册保留，不抢跑。
- 交付时按用户当次明确要求生成上线包（本轮已生成 `6.0.1` 包，未部署）；不自动部署（每周最多一次）；只做桌面版；不动手机版；`数据收集/`、`归档/` 只读历史。
- 版本语义 `主.次.修订-M里程碑`；里程碑交付同时推进语义版本与 M 号，不能只换 M 号。
- 工作树混合：只暂存本轮路径/本轮 hunk；混合文件按 HEAD 基准过滤并行线；不 `git add -A`、不 `git checkout --` 他人改动、不回滚。

## 4. 每轮收口与验证

- 开发中只跑相关单闸门：`node scripts\check-learning.mjs`、`node scripts\check-relations.mjs`、`node scripts\check-modules.mjs`（在 `学业工作台\应用`）。
- 交付前：`pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent`（约 3–5 分钟，只跑一次）与 `pwsh -NoProfile -File scripts\check-all.ps1`，末行 `FAIL 0`。
- 收尾：更新 `本地AGENTS/现在.md`、`工程现状.md`、`重启包.md`、`接手卡.json`，`学业工作台/更新日志.md` 顶部插入条目，`学业工作台/工作台账/未完成.md` 更新 U 项，`总档案/02-锚点/会话回执/` 新建回执（含五列表状态块），跑 `node 学业工作台\法\执行器\合宪自检.mjs`。
- 提交：只暂存本轮路径；提交信息 `M5Dxx：动词短语`；推送 `git -c http.version=HTTP/1.1 push origin main`。

## 5. 关键文件与命令

| 用途 | 位置／命令 |
| --- | --- |
| 开工必读（小文件） | `AGENTS.md`、`本地AGENTS/接管协议.md`、`重启包.md`、`接手卡.json`、`上下文入口.md`、`现在.md`、`工程现状.md` |
| 任务定位 | `学业工作台/工作台账/未完成.md`（只 Grep `[开]`/`[半]` 与 U 编号） |
| 学习运行总方案 | `学业工作台/应用/docs/学习运行总架构.md`（按段读） |
| 关系索引源／脚本 | `学业工作台/content/learning/types.json`、`section-labs.json`；`应用/scripts/build-relations.mjs`、`check-relations.mjs` |
| 学习层源码 | `应用/src/learning-store.js`、`learning-selectors.js`、`learning-session.js`、`exam-mode.js` |
| 全量构建／闸门 | 在 `学业工作台/应用`：`pwsh -NoProfile -File scripts\build-all.ps1 -VerifyIdempotent`、`pwsh -NoProfile -File scripts\check-all.ps1` |
| 接管体检 | 工程根：`pwsh -NoProfile -File 本地AGENTS\工具\接管体检.ps1` |
| 合宪自检 | 工程根：`node 学业工作台\法\执行器\合宪自检.mjs` |

## 6. 省额度／上下文纪律

- 先 Grep 定位再读局部；大文件用 `Read` 的 `offset/limit`，不整读 `更新日志.md`、`未完成.md`、`data/` 生成物、大 JSON。
- `git status --short` 约 1029 行：只看计数或指定路径，不整屏输出；日志只取 `Tail`、哈希、末行。
- 长任务拆里程碑，每个里程碑单独收口、更新文档、提交；不把全部历史复述进新上下文。
- 临时脚本放 `D:\Temp\wb-*.mjs`，用完即删；不把临时文件留在仓库。
- 新会话禁止重做已收口工作：M5D172 学习层 P0–P2、M5D173 数学 4.1/4.2 与题库四模式、M5D174 备考模式 MVP＋数学 1.1–2.3 索引、M5D175 P4 余项（数学 3–5 章/建模、物化生实验与基础题型、背诵 `recite_done`）均已完成。

## 7. 压缩交接 JSON

```json
{
 "v": 2,
 "ver": "6.0.1-M5D178",
 "productCommit": "见 git log -3",
 "versionSource": "学业工作台/应用/VERSION",
 "focus": "三线制主线 T-044～T-066 落地（T-066 巧传成范 18 面板拆分收口 U-99、架构闸门 29 项；前承 T-065 架构层升级：模块契约 v2 56/56、视图注册与面板槽位单一源、法依程式实时架构总览、16 构建节点、28 项闸门；语文必背 60 篇全文 60/60；前承基底与配乐保留基线、工程清理、H 组助手、K-01/LAB 建模与契约、滴定会话真值、全工作台口径对齐、核心流程巡检与验收清单 10 组全过、过期指向与碎屑清理第三轮）；改革成果验收清单已同步 T-065，待用户确认，OK 后再更新守中致通",
 "verified": "check-all 27/28(1 FAIL=并行线dev-quality-kit契约项); check-architecture 29/0(含T-066巧传成范18面板5项契约); check-modules 5/5+体系化0缺口+工程化16节点/28闸门; check-generated 16/0; check-learning 55/0; check-policy FAIL0(必背60篇,全文60/60); check-sound PASS0(UI22/BGM29/朗读42/授权93); check-bases PASS; check-contrast 12/12; check-usability PASS; check-connect PASS; Electron 实测架构总览与语文必背60/60、巧传成范18面板与懒加载重库(HTTP+file://) PASS; build-all -VerifyIdempotent -SkipChecks 16节点+幂等PASS(344产物 e77b8e8f3952)",
 "worktree": "约1029项并行线与用户资料未提交；不 git add -A、不回滚、不代提交",
 "next": ["用户审阅 学业工作台/盘点/改革成果验收清单-20261226.md（已同步 T-065/T-066 架构层、巧传成范 18 面板与必背 60/60），OK 后重建 6.0.1 桌面安装包并覆盖 D:\\Apps\\守中致通（数据目录不动）", "主线下一棒按用户架构反馈继续加码，候选：新增 44 篇注译/句式/朗读分批／U-94／架构层下一切口（U-99 已关；开工先登记写令牌）", "新增 44 篇注译/句式/朗读是否排下一批待用户确认；专项线/验收线各自补 manifest 与复核；U-90/U-91/U-87/U-94 按用户主题推进（U-99 已完）", "并行线 dev-quality-kit 未入 skill-packs.json 致 check-all 契约项 1 FAIL，待其登记后复跑"],
 "watchouts": ["T-064 后不打包不部署不覆盖安装版；线上5.2.0-M5D169，已装桌面6.0.0", "只做桌面版", "数据收集/与归档/只读", "实验室单点由专项线负责，主线聚焦整个守中智通改革"]
}
```