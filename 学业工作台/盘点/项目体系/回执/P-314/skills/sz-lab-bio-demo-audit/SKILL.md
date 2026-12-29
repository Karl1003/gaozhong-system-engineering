---
name: sz-lab-bio-demo-audit
description: 生物实验演示（P-314）首棒只读盘点与深链清单：核 39 实验卡、28 教材核心模式、6 个交互台、hashRoutes 32 键与跨科错挂，产出静态回归证据。用于生物演示现状核验/深链新增/回归；触发词：生物演示、生物实验卡、SW 实验、生物深链、bio demo audit。
---

# sz-lab-bio-demo-audit

- 项目号：P-314 生物实验演示（P-310 实验室 → P-314）｜成熟度：**草稿**（首棒产出，未验收）
- 何时用：核生物演示现状、补生物深链、查跨科错挂、做静态回归
- 输入：`应用/zones/lab/experiments-data.js`（`LAB_CATALOG` 取 `s==='SW'`）、`plugin.json`（`hashRoutes['生物演示.html']`）、`bio-*.js`、`生物演示.html`
- 输出：`回执/P-314/subagents/p314-audit/audit.md`（39 卡 / 28 模式 / 6 台 / 32 键 / 静态回归）

## 工作流步骤

1. 解析 `LAB_CATALOG`（截取 `window.LAB_CATALOG=` 到下一个 `;`）→ `s==='SW'`，核数 = 39。
2. `bio-exam.js` 的 `MODES`（L37—L335）核 28 模式；`demo-interact.js` 生物部分实查 0（只有物/化场景）。
3. 6 个交互台（microscope / plasmolysis / respiration / pigments / blood / transport）→ 列 台名 / hash / window 全局 / 记录本 / 读数。
4. `hashRoutes['生物演示.html']` 32 键 → 逐键证据 + status；`#planar` 为生物/化学共享键、`#compare-*` 挂 `模型演示.html`，标「共享/跨页」不算错挂。
5. 静态回归：`node --check` 各 `bio-*.js`。
6. 写回执 + 更新 `状态/P-314.json`。

## 自动化命令

```powershell
node --check "E:\高中系统工程\学业工作台\应用\zones\lab\bio-transport.js"
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

## 数据反馈字段

成功/失败｜卡数（应 39）｜模式数（应 28）｜交互台（应 6）｜深链键（应 32）｜跨科错挂数｜`node --check` 通过数｜卡点｜耗时｜下一步

## 来源借鉴与许可

- `sourceRefs: []`（纯项目内只读盘点）；Nobel Blood Typing Game 仅为范式借鉴（README v2.29.0），未复制其代码/素材。

## 常见坑

- 4 个模式无 `@` 深链键（bioenzyme / biophoto / biomitosis / biogenetics）→ 待接。
- 3 张卡无 labNote（SW-13 / SW-16 / SW-35）。
- `#planar` 双页共享，不是错挂。
- 运行态需浏览器（`available=false`）→ 写待核。
