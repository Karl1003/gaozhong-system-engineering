---
name: sz-lab-math-deeplink
description: 数学演示（P-315）深链与模块清单：把 math-lab.js 的 24 个模块注册表与 plugin.json hashRoutes 对齐，产出「模块→稳定 targetId→params schema」与 lab-math 登记候选条目（不改 registry）。用于数学深链新增/入口登记/参数约定；触发词：数学演示、lab-math、#vector、#explog、数学深链、math deeplink。
---

# sz-lab-math-deeplink

- 项目号：P-315 数学演示（P-310 实验室 → P-315）｜成熟度：**草稿**（首棒产出，未验收）
- 何时用：登记 `lab-math`、给数学模块出深链/参数、核 24 模块与 hashRoutes 对齐
- 输入：`应用/zones/lab/math-lab.js`（`KEYS`/`META`/`DEFAULTS`）、`plugin.json`（`hashRoutes['数学演示.html']`）、`数学演示.html`（滑块定义）、`content/toolbox/registry.json`（只读）
- 输出：`回执/P-315/subagents/p315-audit/audit.md`、`lab-math-registry-entry.json`

## 工作流步骤

1. 读 `math-lab.js:9-61`：KEYS / META（title,en,route）/ DEFAULTS → 列 24 模块（键｜标题｜route｜参数默认值与范围）。
2. 与 `hashRoutes['数学演示.html']`（24 键，`plugin.json:114`）比对：应 0 差异、顺序一致。
3. 参数 schema：默认值取 `math-lab.js:36-61`，范围/步长取 `数学演示.html` 对应滑块；写入走 `MathLab.setParams(key, patch)`（`:2839`）、读 `getParams`（`:2993`）。
4. 登记候选：字段照抄 `registry.json` 现有条目（`title`/`embed`/`route`/`group`/`status`/`folds`/`buttons`/`tables`/`desc`），另附 `entry` 与 `hashRoutes`；**不改 registry.json**（归 P-301/主线）。
5. status 规则：`lab-math` 未登记 → 所有 `数学演示.html#<hash>` 为 **待接**，不得标可用。
6. 写回执 + 更新 `状态/P-315.json`。

## 自动化命令

```powershell
node --check "E:\高中系统工程\学业工作台\应用\zones\lab\math-lab.js"
node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check
```

## 数据反馈字段

成功/失败｜模块数（应 24）｜对齐差异数（应 0）｜registry 条目数（21）｜登记后可达性（待浏览器）｜卡点｜耗时｜下一步

## 来源借鉴与许可

- `sourceRefs: []`（项目内只读盘点）；R-06 需求来自 `回执/P-205/接口需求-节上下文与深链.md`。

## 常见坑

- `registry.json` 现有字段用 `title` 与 `embed`（不是 name / entry）——候选条目要照抄。
- `#vector` 默认 `{ax:3,ay:1,bx:1,by:3}`，范围 [-5,5] 步长 0.5，单位无量纲（不默认加单位）。
- `graphView/preset/q` 消费点 0 落地（P-303 盘点）→ 数学侧参数同步同为待接。
