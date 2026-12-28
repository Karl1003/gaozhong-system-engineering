# P-316 全真实验室 · 入口与深链只读盘点（p316-entry）

> 子智能体 p316-entry 回报（工具预算耗尽未落盘，主对话代写；`D.subjects` 容器结构由主对话回读 `full-lab-data.js:6-8` 销项）

## Q1 hash 解析代码
- 存在：`应用/zones/lab/full-lab.js:861-862`（init：`var h=location.hash.replace(/^#/,''); if(SUBJ[h]) S.subject=h;`）
- 存在：`full-lab.js:857`（`hashchange` 监听，命中 `SUBJ[h]` 则 `switchSubject(h,false)`）
- 写入：`full-lab.js:758`（`switchSubject` 用 `history.replaceState(null,'','#'+k)`）
- 旁支：`full-lab-fp.js:443`（仅第一人称漫游 `S.open` 时按 hash 切区）
- 键名：`full-lab-data.js:8` `id:'chem'`、`:171` `id:'bio'`、`:273` `id:'phy'`；`full-lab.js:7` `ORDER=['chem','bio','phy']`
- **容器结构（主对话回读）：`full-lab-data.js:6` `subjects:{ chem:{...}, ... }` 为对象**，`SUBJ['bio']` / `SUBJ['phy']` 可命中 → 静态可解析。
- 结论：**静态可解析（代码路径与键名一致）；运行态可达性待实测**（未跑浏览器）。

## Q2 plugin.json hashRoutes
- `plugin.json:196-200` 已登记 `"全真实验室.html": ["#chem","#bio","#phy"]`（L197/198/199）
- `pages.fulllab = "dist/全真实验室.html"`（`plugin.json:17`），hashRoutes 键为文件名 `全真实验室.html`

## Q3 脚本链顺序（全真实验室.html:161-182，共 22 个）
lab-manifest → lab-v2 → lab-tools → lab-notebook → lab-base → lab-palette → full-lab-data → full-lab-physics → full-lab-icons → full-lab-chem → full-lab-bio → full-lab-phy → full-lab.js → experiments-data → full-lab-bridge → full-lab-fp-data → full-lab-fp-art → full-lab-fp-sprites → full-lab-fp-views → full-lab-fp-stations → full-lab-fp → lab-boot

## Q4 三科 15 分区定义
- 化学 5 区：`full-lab-data.js:12-17`（bench/hood/instrument/store/safety）
- 生物 5 区：`full-lab-data.js:175-180`（prep/micro/culture/wash/safety）
- 物理 5 区：`full-lab-data.js:277-282`（mech/elec/optics/thermal/modern）
- 渲染/计数：`full-lab.js:573`（`s.zones.length+' 分区'`）、`:578`、`:592`、`:819`
- **可静态确认分区数 = 15（三科各 5）**
- 第一人称站点：`full-lab-fp-data.js:26-31`（化 6）/`46-51`（生 6）/`66-72`（物 7）= 19 站点

## 待核
- 运行态 `全真实验室.html#chem/#bio/#phy` 实测（需浏览器）
- `lab-boot.js` / `lab-v2.js` 是否另有 hash 处理（未回读）
