---
name: sz-lab3d-space-guard
description: 全真实验室（P-316）等纯 3D 画布应用的穿模、悬空、遮挡、标签压 HUD、俯仰视角与卡顿防错规约。当新增/修改 3D 场景、相机、标签、枪械/第一人称交互或性能调优时使用。触发词：穿模、悬空、墙盖桶、俯仰角、第一人称、标签压 HUD、3D 卡顿、画家算法、全真实验室。
---

# sz-lab3d-space-guard · 3D 空间与显示防错守卫

- 项目号：P-316（守中致通 · 全真实验室；可迁移到演示实验室、其他 3D 工程）
- 成熟度：草稿（第四十五轮首次沉淀；同一流程再经 2 个批次验证后升「试跑」，连续 ≥3 次稳定 + 验收通过升「可交接」）
- 定位：把「穿模 / 空间遮挡 / 显示 / 相机 / 卡顿」从一次修复变成每次改 3D 都先过的检查单与自动化闸门。配套 Skill：`sz-lab-subject-excellence`（内容与实验深化）、`sz-lab-fulllab-regression`。

## 一、触发场景

1. 任何改 `fulllab-3d-core.js / -world.js / -vessels.js / -fp.js / -chem.js`、场景布局、模型摆放、标签、HUD、相机、动作循环的任务。
2. 报障出现：「大墙盖住废液桶 / 柜子」「瓶子悬空 / 浮在顶棚前」「标签压住操作条 / HUD」「近景穿墙」「加了俯仰后 bug 变多」「全真实验室总是卡」。
3. 新增学科/工位/器材时（先跑本 Skill 的检查单，再按 subject-excellence 做内容）。

## 二、输入

- 源码目录：`学业工作台/应用/zones/lab/3d/`（`core` 光栅 + 画家排序 + 标签；`world` 场景/碰撞/形态同步；`vessels` 瓶罐与试剂柜/库/墙架；`fp` 第一人称帧循环/相机/HUD/面板）。
- 离线测试：`fulllab-3d-test.cjs`；静态闸门：`check-fulllab-3d.cjs`、`check-generated.mjs`。
- 真机审计：真实 Edge（无头 + CDP），参考 `回执/P-316/tools/round45-space-perf-smoke.mjs`。
- 用户/同学截图与现象描述（先复现，后改）。

## 三、工作流（先复现 → 定层 → 修复 → 回归 → 留证）

1. **复现与分层**：用 `FullLabFP3D.teleport()` / `lookAt()` / `openStation()` 写一个 CDP 脚本，把截图现象变成可重复的相机位姿与 `state()` 读数；把问题分到五层：模型层（瓶子 y）、画家/光栅层（面排序、裁剪）、相机层（俯仰、近景、碰撞）、标签/HUD 层（安全区、障碍、遮挡）、性能层（面数、分配、分辨率、帧节拍）。
2. **一次只改一层并加回归**：每个根因至少写 1 条离线断言进 `fulllab-3d-test.cjs`（放在第 23 段「空间与显示防错」），再做真机冒烟。先离线全绿，再跑真机。
3. **模型层检查**：道具「底」必须落在承托面「顶」上，一律用承托面绝对高度，禁止再叠加相对基准（反例：层板中心高 0.5/1.0/1.5 厚 0.03 → 瓶底取 `h+0.017`，旧代码写成 `T+h+0.017` 导致整组瓶子浮 0.9 m）。断言用网格最小顶点 y 落在 `[h+0.015, h+0.020]`。
4. **画家排序**：每个面用**最远顶点深度**（`dmax`）排序（`poly.sort((a,b)=> layer!==layer ? layer-a.layer : b.d-a.d)`），不用面心/最近点。大墙面侧向观看时面心比前景小件更近，会把小件整片盖住。回归：大墙斜侧视角 + 前景桶，断言墙色批次先于桶色批次；小于 0.4px 的面剔除。
5. **第一人称相机**：
   - 自由俯仰（行走 R/F 或纵向拖动改 pitch）经同学反馈判为「成本 > 收益」：视角错位、标签投影压 HUD、近景取景冲突、晕动与操作负担增加。**保留**：行走固定 `EYE_PITCH=-0.05`；工位 `openStation` 自动取景（`nearTarget` 算 pitch）；`G` 俯瞰；`teleport(x,z,ang,pitch)` 仅测试/审计可用。**删除**：`PITCH_RATE`、KeyR/KeyF、拖动 dy 改 pitch。别再以「更真实」为由加回，除非有全新收益证据并通过本 Skill 全部回归。
   - `nearTarget(st)`：先算工位 AABB 前表面距离 `front=min(hx/|ux|, hy/|uz|)`，`minD=front+0.24`，`d=min(desired, maxRoom, L+0.12)` 夹到 ≥minD；再以 0.07 步长最多回退 40 次，要求 `WD.inside(w,x,z,0.16)` 且房间内（0.7<x<14.3, 0.7<z<10.3）。禁止只按房间外边界 clamp，否则会穿进工位或退到玩家身后。
   - 关闭近景统一走 `beginNearBack()`：先把 `p.pitch` 恢复 `EYE_PITCH`，再把当前 `S.cam` 作为 `to` 平滑拉回；不要关闭时瞬间跳回玩家相机位置。
6. **标签 / HUD 防压**：`hudObstacles()` 每 20 帧或 UI 变化时采集 `.f3d-top`、`#f3dPpe`、`.f3d-status`、`#f3dPrompt`、`#f3dMapBox`、`#f3dLive.on` 的 DOM rect 并换算到画布像素（外扩 6px），写 `scene.obstacles`；`drawLabels` 的候选位（上、下、上移、左、右）命中障碍或安全区即换位，换无可换且 `cull=true` 就剔除并计 `obstacleHits/safeHits/droppedSafe`。`safeRect()` 内缩 8px、上避 112px 标题区、下避 64px 操作提示。
   - 行走态只显示 **4.6 m 内最近站**的标签（`tagLabels` 与 `readLabels` 同步，tag 的 `maxDist=4.6`）；`syncModels` 只更新 9 m 内工位，超出 9 m 的站要在 `render()` 里主动把残留 `readLabels` 置 `hidden=true`，否则会留在屏幕上。
   - `font` 与 `measureText` 宽度缓存到标签对象（`_tw/_tt`），只随文字变化重算；标签的 `hidden` 变化不需要重建。
7. **性能预算（Canvas2D 软件光栅为主，无 GPU 也要能跑）**：
   - 帧循环：rAF 只做 update；`now-lastDraw >= 24ms` 才 render（≈41fps 上限）；自适应分辨率 `adapt()` 每 45 帧检查：`fpsEma>39 && scale>0.55` 降 0.12；`fpsEma<29 && ema<16 && scale<1` 升 0.1。`DPR` 上限 1（`Math.min(1, devicePixelRatio)*scale`），禁止 1.5 倍超采样。
   - 光栅：逐顶点标量投影、无分配 `lightFace/specular/css`；`scene.obstacles` 存在时标签测宽缓存；同色不透明无高亮多边形用一条 path 合批 `fill()`；取消逐面 `stroke()`（仅高亮描边）；`lod>=2` 距离 >4.2m 裁，`lod>=1` >7.5m 裁，`lodMax` 默认 2。测试约束：地坪 165 片、soft 光斑必须走 `createRadialGradient`，别为了性能合并掉这些（会被既有用例打回）。
   - `setVisual` 禁止每帧重建几何：风挡 `d._sashSh`、温度计 `d._thermoH` 值不变就只更新位置，变值才重建网格。物理模型每帧 eval 只占 ~0.3%，别乱加缓存层。
   - 性能代理口径：`FullLabFP3D.bench(n)` 看 `avgMs`、`facesPerFrame`、`width`；真实 Edge 冒烟看 `state.fps/frameMs/renderMs/faces/scale/dpr` 与独立 rAF 计数。无头 + `--disable-gpu` 的数据是下限，不是真机结论；真机需再录一次（至少 1 次人工实机确认）。
8. **真机验收**：跑第 6 节的命令。冒烟断言要能用「剔除而不是画错」表达标签正确性：`overlaps===0`，且 `drawn + droppedSafe + droppedOverlap === total`；有 `obstacleHits/safeHits` 时要求 `droppedSafe>0 || shifted>0`。不要要求 `obstacleHits===0`（被剔除是正常避让，不是错误）。

## 四、验收命令（在工程根执行）

```powershell
node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs
node 学业工作台/应用/scripts/check-fulllab-3d.cjs
node 学业工作台/应用/scripts/check-generated.mjs
node 学业工作台/盘点/项目体系/回执/P-316/tools/round45-space-perf-smoke.mjs
```

期望：离线 `ALL PASS · 64 项`；静态闸门 `FAIL 0`；round45 冒烟 `checks 8 / fail [] / jsErrors 0`，19/19 近景相机通过，性能项 `renders ≤ frames`、`dpr ≤ 1`、`frameMs < 34`、`faces < 4200`、独立 rAF ≥ 20。若只改了内容/配方，仍至少跑前两条 + `check-generated.mjs`（它们会连带跑 `fulllab-3d-test.cjs`）。

## 五、数据反馈字段（写回回执/状态块）

`core/fp/world/vessels` 版本号；`bench().avgMs`、`facesPerFrame`、`width/height`、`scale/dpr`；`rafFps`；`labelStats{total,drawn,overlaps,safeHits,obstacleHits,droppedSafe,shifted}`；`obstacles` 数；19 站 `nearTo.d` 与 `cam` 是否在房内/盒外；`jsErrors`。性能前后对比必须注明「无头 Edge 无 GPU 下限」与采样分辨率/scale。

## 六、来源借鉴与许可

- 已查：外部开源 3D 引擎（three.js / Babylon.js 等）许可为 MIT/Apache 2.0，可借鉴其视锥/近平面裁剪与 LOD 思路；本项目是自研 Canvas2D 软件光栅（无 WebGL），不引入外部运行时。`painter's algorithm + farthest-vertex depth` 为公开经典做法；`nearTarget` 盒外回退与 `hudObstacles` DOM→canvas 障碍表为本项目现场审计得出，无外部代码复制。`sourceRefs`：无（自研）；若后续引入 WebGL/three.js 需补许可与体积评估。

## 七、常见坑（按出现频率）

1. 把层板高度写成「基准 + 层高」再叠一次相对量 → 整组瓶子悬空（`addStore` 旧 bug）。
2. 只用面心深度排序 → 斜看大墙/玻璃隔断盖住近处小件（废液桶、瓶罐）。必须最远顶点 `dmax`。
3. 给行走加自由俯仰后，标签与工位取景互相打架、截图视角漂移 → 已判定移除；`teleport` 的 pitch 仅供测试。
4. `nearTarget` 只 clamp 房间外边界，没查碰撞盒与玩家身后 → 近景相机穿进柜子/退到玩家背后再拉回穿墙。
5. 标签安全区只避标题/边缘，不避底部操作条、小地图、PPE 条、实时读数卡 → 用 `hudObstacles()` 统一做 DOM rect → canvas 像素；HUD 显隐变化后设 `uiDirty`，另每 20 帧刷新一次。
6. 标签距离/可见性只在 `syncModels`（9 m 内）里更新，走远后残留 → `render()` 里按 4.6 m 与 `!labelsOn/overhead/stationOpen` 兜底隐藏。
7. `lodMax` 从不赋值 → `lod` 设了也永不裁剪；现在默认 2。
8. `setVisual` 每帧 `C.box()/C.cylinder()` 重建风挡/温度计 → GC 抖动；加同值缓存。
9. 用 `opacity`/DOM 大面板盖在 canvas 上做半透明时同时开重模糊会拖慢合成；本页 HUD 走轻量 rgba，别加 `backdrop-filter: blur(20px)` 级别效果。
10. 冒烟里硬断言 `obstacleHits===0` 会把正确剔除当失败；正确口径见第三节第 8 条。
11. 不要改 `WD.version`（历史脚本 `round21-vessels-smoke.mjs` 期望 1.6.0、`round22-chem-smoke.mjs` 期望 1.7.0；当前基线 1.7.0），除非同批更新这些脚本与回执。

## 八、变更记录

- 2027-01-02 第四十五轮：首版。`core 1.0.0→1.1.0`（dmax 排序、逐顶点标量、LOD 裁剪、同色合批、去逐面 stroke、标签障碍/缓存）；`vessels 1.0.0` 不变（修 `addStore` 瓶底 `h+0.017`、补 LOD）；`world 1.7.0` 不变（`setVisual` 风挡/温度计同值缓存）；`fp 1.3.0→1.4.0`（删自由俯仰、`nearTarget` 防穿墙回退、`beginNearBack`、`hudObstacles`、DPR 上限 1、24ms 帧节拍、自适应分辨率、读数 DOM 缓存、4.6m 标签阈值）。测试 59→64 项全过；真实 Edge 冒烟 8/8、19/19 站；无头下限 bench 35–38ms→约 18–21ms@scale 0.88–1.0，faces 4486–5197→3815–3856，rAF 20.7→约 30（draw cap）。
