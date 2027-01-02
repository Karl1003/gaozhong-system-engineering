---
name: sz-lab3d-scene-stream
description: 全真实验室（P-316）等单房间代码生成 3D 画布应用的「细节层按需驻留 + 分帧预热 + 延迟回收」做法。当需要按视野/距离卸载远处内容以减卡顿、又不想让墙体家具出现空缺或 pop-in 时使用。触发词：按需加载、流式加载、细节层、pop-in、视野驻留、分帧预热、卸载回收、3D 卡顿、全真实验室。
---

# sz-lab3d-scene-stream · 3D 细节层按需加载与预热预算

- 项目号：P-316（守中致通 · 全真实验室；可迁移到演示页 3D 或其他单空间画布应用）
- 成熟度：草稿（2027-01-02 第四十六轮首次落地；经下一批大场景/新器材接入复用并通过验收后升「试跑」，连续 ≥3 批稳定 + 验收通过升「可交接」）
- 配套 Skill：`sz-lab3d-space-guard`（空间/显示防错）、`sz-lab-subject-excellence`（内容深化）、`sz-lab-fulllab-regression`
- 主要产物：`fulllab-3d-stream.js`（`FullLab3DStream`，UMD，依赖 `FullLab3DCore`）

## 一、适用条件（先判断，不要硬上）

**适合**：对象数量多（几千 items）、由「结构常驻件」和「小细节件（瓶罐、柜内盒、装饰）」混合组成；小件可标记 `detail:true` 且缺失不会破坏房间可读性；`prepare`/几何构建成本显著（首帧一次性 `C.prepare` 会卡）。
**不适合直接照搬**：单房间 15×11 m 的墙体、地面、实验台、通风柜、门、动态件——它们全在默认视距内且由代码生成（无网络贴图/模型 I/O），按半径卸载会立刻出现空缺、pop-in 与拾取丢失；当前项目实测 chem 总面数 17838 / bio 13646 / phy 8912，全部 detail 隐藏也只省约 17% 可见面，收益不值风险。此时应只流式「细节层」，把力气留给渲染排序/fill 与对象池。

## 二、输入

- 世界对象：`world.items`（每项含 `pos/mesh/color/pick/lod/dyn/detail`）、`world.pickables`、`world.lights/fog/labels`。
- 标记入口：`vessels` 的 `put/place` 给生成物默认 `detail:true`；物理壁挂柜内 `wb()` 盒/托盘显式 `{detail:true}`。`dyn:true` 动态件即使标 detail 也归常驻。
- 场景测量：用 Node + mock canvas 统计 items/faces/detail 占比、分块大小与视野命中，**先测再定参数**。

## 三、状态机与关键参数（默认值已落在 `DEFAULTS`）

| 参数 | 默认 | 作用与调法 |
| --- | --- | --- |
| `cell` | 1.25 m | 按物件 `pos.x/z` 网格分块；块太大→单块同步补全重，太小→块多循环多。参考值 1–1.5。 |
| `nearRadius` | 6.8 m | 贴身保底驻留半径（背后近处也不卸），一般 ≥ 玩家 2–3 秒步程。 |
| `viewRadius` | 12.5 m | 主视锥内驻留距离上限；设为「≥房间内最大视距」可保证零可见空缺，设小则省面但会 pop-in。 |
| `prefetchMargin` | 2.4 m | 近距/视锥外扩的暖缓存距离余量，防转身突袭。 |
| `prefetchFovDeg` | 26° | 主视锥两侧外扩角，提前预热即将入视野的块。 |
| `evictIdleMs` | 1600 ms | 暖块离开需求范围后至少保留多久才允许回收；>1 s 防抖，别设 0。 |
| `evictMargin` | 3.2 m | 预留回收余量字段（当前主要按 `!desiredWarm && dist>near+prefetch && idle>evictIdle` 判定）。 |
| `budgetMs` | 0.85 ms | 每 tick 后台 `C.prepare` 时间预算；达到即停，未完成块保持 `WARMING`。 |
| `maxPrepPerTick` | 28 件 | 每 tick 预热件数硬上限，防止大块一帧吃完。 |
| `lookAhead` | 0.8 m | 朝向前瞻点，给正前方额外提前量。 |

状态：`COLD(0)` →（进入需求）→ `LIVE(3)` 同步补全，或 → `WARMING(1)` 后台预算预热 → `WARM(2)`（已 prepared、未激活渲染）；`LIVE` 失去需求立即降 `WARM` 保留缓存，转回直接升 `LIVE` 零 `prepare`；`WARM` 超过 `evictIdleMs` 且 `!desiredWarm && dist > nearRadius + prefetchMargin` → 回收（清 `_wv/_fn/_fc/_rev/_min/_max/_c/_r`，状态回 `COLD`）。俯瞰 `G` 强制全部块 `LIVE`，退出后按行走需求回落。

需求定义：`desiredLive = (inView(ch, 0°) && d ≤ viewRadius) || d ≤ nearRadius`；`desiredWarm = desiredLive || d ≤ nearRadius+prefetchMargin || (inView(ch, prefetchFovDeg) && d ≤ viewRadius+prefetchMargin) || 前瞻点距 ≤ nearRadius+prefetchMargin/2`。视锥判定用球心 + 块半径 `r+0.45` 做保守放宽（`|xc| ≤ max(.05,zc)·(tanH+m)+r·1.4` 与 y 同理）。

## 四、兼容接入（五处，不破坏既有接口）

1. `core.render`：`items = (scene.stream && scene.stream.enabled !== false && scene.stream.active) ? scene.stream.active : scene.items`——无 stream 的离线测试自动回退全量。版本 1.2.0。
2. 新模块 `fulllab-3d-stream.js`：`FullLab3DStream.attach(world, opts?)`，返回并挂 `world.stream`；`active/pickables/chunks/stats/cfg` 可读，方法 `update(cam,dt,overhead)`、`configure(partial)`（白名单数值）、`warmAll()`、`reset()`、`chunkAt(x,z)`；`enabled=false` 回退全量。
3. `fp`（1.5.0）：`ensureStream` 随 `ensureWorld` 挂载；`render(dt)` 在 `C.render` 前调 `stream.update(cam, dt||0.016, S.overhead)`；`pickAt` 用 `stream.pickables`；`state().stream` 暴露精简统计（含 `totalFaces/residentFaces`）；`性能 T` HUD 追加「细节 live/总块」。
4. 页面 `全真实验室.html`：在 `3d/fulllab-3d-world.js` 之后、`3d/fulllab-3d-fp.js` 之前加 `3d/fulllab-3d-stream.js`；`plugin.json` 的 `labFull3D.modules` 同序登记，版本同步 fp 1.5.0。
5. 版本：只升有行为变化的 `core/fp/stream`；`world`、`vessels` 有历史脚本硬断言时保持 1.7.0 / 1.0.0 不动，功能改动照样落码并在文档记明。

## 五、自动化与验收命令

- 离线：`node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs`（第 24 段 8 项：分块覆盖恒等/初始驻留/转向即时补全与转回零 prepare/延迟卸载与重入/预热预算/回退与俯瞰/拾取一致/配置与接入）。
- 闸门：`node 学业工作台/应用/scripts/check-fulllab-3d.cjs`、`node 学业工作台/应用/scripts/check-generated.mjs`。
- 真机：`node 学业工作台/盘点/项目体系/回执/P-316/tools/round46-stream-smoke.mjs`（无头 Edge `--disable-gpu`，12 项：出生/静置/转身/转回/G 俯瞰/回落/bio/phy/性能/4 近景工位；`state().stream` 与截图存 `验收证据/round46-stream/`）。
- 性能代理：工作区 `stream-bench.cjs`（Node mock canvas）对三科比「全量 vs 流式」`drawn`、耗时、旋转/行走 update 耗时/最大卡顿、216 个视角缺口检查；结果写 `round46-bench.json`。

## 六、数据反馈与判读

- 必看：`stats.live/warm/warming/cold`、`activeItems/details/activeFaces`、`prepares`、`syncLoads`、`evictions`、`budgetOverruns`、`lastPrepItems/lastPrepMs/lastUpdateMs`。
- 健康标准：静置时 `warming→0`、`syncLoads` 不再涨、`evictions=0`；转身时新增 `syncLoads` 应只有少数块（多为 0–5）；转回 `prepares` 不涨、`activeItems` 回到初始；全部采样视角 `drawn` 与全量一致（缺口 0）。
- 现状基线（2027-01-02）：chem 20 块/480 detail（常驻 1271），bio 15 块/413（常驻 1111），phy 10 块/96（常驻 1280）；首帧 update 5.55/3.73/0.51 ms；chem 旋转 90 帧 update 平均 0.12 ms、最大 1.06 ms，行走 120 帧平均 0.06 ms、最大 0.25 ms；`drawn` 缺口 0/216。
- **诚实口径**：当 `viewRadius` 覆盖房间视距，视野内 detail 全部保留，可见面数与渲染耗时基本不变（±5% 内波动）。本机制解决的是首帧 `prepare` 集中卡顿、后台预算预热、激活项/拾取集与缓存释放；不要宣称它大幅提升 FPS。真机若仍卡，查软件光栅每帧排序/fill 与 GC（玻璃器皿 lod0 简化、对象池/复用），别靠缩小 `viewRadius` 制造 pop-in。

## 七、常见坑

1. 把墙/地/家具当 detail 卸载 → 进视野出现空缺/闪烁、拾取丢失；只给瓶罐/柜内小件打标。
2. 忘记 `core.render` 回退：离线测试直接 `C.render(ctx,cam,w)` 不走 `update`，必须保留 `scene.stream.active` 缺失时用 `scene.items` 的路径。
3. 测试在 `worlds[s]` 共享世界上 `attach` 会污染后续现有断言；测试用 `WD.build` 新建世界。
4. 首帧后断言 `warming===0` 会因真实 `budgetMs` 抖动偶发失败：要么在测试里配置大预算并循环 drain 到 `warming===0`，要么只看预算上限与 `≤ detailItems`。
5. `budgetOverruns>0` 是分帧预热的正常计数（预算截断次数），不是错误；别写成 0 才通过。
6. `state().stream` 没暴露 `totalFaces` 时不要写 `activeFaces < totalFaces` 的真机检查（会永远 false）。
7. `enabled=false` 只是渲染/拾取回退全量，不会清空已预热缓存；需要释放用 `reset()`。
8. 动态件（`dyn:true`）不参与分块；`setVisual` 改的网格不能被回收清空逻辑误伤。

## 八、来源借鉴与许可

- 思路来源：通用 3D 游戏「按视野/距离流式加载 + 预取 + 延迟回收（LRU/hysteresis）」做法，以及用户提供的「只加载视野内与近距离周边、移动时动态加载/回收、避免频繁加载与内容突现」要求。
- 未引入第三方开源代码；全部为本项目自写原生 JS（UMD），无新增依赖与许可负担。已查开源库（three.js 等）不适用于当前无 WebGL 的 Canvas2D 软件光栅架构，故不硬引入。
