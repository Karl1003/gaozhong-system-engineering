---
name: sz-lab-chem-demo-audit
description: 化学实验演示（P-313）首棒只读盘点与深链清单：核 40 实验卡、26 教材核心模式、交互台、hashRoutes 30 键与跨科错挂，产出静态回归证据与深链候选表。用于化学演示现状核验/深链新增/回归；触发词：化学演示、化学实验卡、HX-LAB、化学深链、chem demo audit。
---

# sz-lab-chem-demo-audit

- 项目号：P-313 化学实验演示（P-310 实验室 → P-313）｜成熟度：**草稿**（首棒产出，未验收）
- 何时用：核化学演示现状、补化学深链、查跨科错挂、做静态回归
- 输入：`应用/zones/lab/experiments-data.js`（`window.LAB_CATALOG`，取 `s==='HX'`）、`plugin.json`（`hashRoutes['化学演示.html']`）、`chem-*.js`、`化学演示.html`
- 输出：`回执/P-313/subagents/p313-audit/audit.md`（40 卡 / 26 模式 / 交互台 / 30 键 / 静态回归）

## 工作流步骤

1. 解析 `experiments-data.js`：截取 `window.LAB_CATALOG=` 到下一个 `;` 之前（文件含第二个赋值 `LAB_EXTERNAL`，不能整文件 JSON.parse）→ 过滤 `s==='HX'`，核数 = 40。
2. `chem-exam.js` 的 `MODES` 数组（`id:'` / `title:'` 计数）核 26 模式；对不上写「待核」不凑数。
3. `hashRoutes['化学演示.html']` 30 键 → 逐键找实现证据（文件:行号），标 status（可用/待修/待接/无配套/待核）。
4. 跨科错挂：化学键不得出现在 `生物演示.html` / `物理演示.html`；全真 `#chem/#bio/#phy` 是按科 tab，不算错挂。
5. 静态回归：`node --check` 各 `chem-*.js`。
6. 写回执 + 更新 `状态/P-313.json`。

## 自动化命令

```powershell
node --check "E:\高中系统工程\学业工作台\应用\zones\lab\chem-exam.js"
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

## 数据反馈字段

成功/失败｜卡数（应 40）｜模式数（应 26）｜深链键数（应 30）｜跨科错挂数｜`node --check` 通过数｜卡点（缺浏览器/联网）｜耗时｜下一步

## 来源借鉴与许可

- 无外部仓库借鉴（`sourceRefs: []`，纯项目内只读盘点）；已查 `platform-skill-router` 无同名化学演示盘点 Skill → 新建。

## 常见坑

- `experiments-data.js` 含两个赋值，整文件 JSON.parse 会报错（Unexpected non-whitespace after JSON）。
- 26 模式里有 4 个无 `@` 深链键（hxfe / hxeq / hxcell / hxester）——写「待接」，别标可用。
- 浏览器运行态本机不可做：真实浏览器连接器 `available=false`，写「待核（需浏览器）」不冒充。
