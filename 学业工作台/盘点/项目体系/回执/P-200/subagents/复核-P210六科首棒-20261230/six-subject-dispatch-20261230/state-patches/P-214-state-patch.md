# 状态补丁 · P-214（物理 · WL-3-4）

- 目标文件：`状态/P-214.json`
- 适用对象：**仅 P-214 窗口**（P-200 无 P-214 状态写权，只出派工包）
- 配套运行卡：新建 `回执/P-214/WL-3-4-学习节运行卡.md`（内容取自 `cards/WL-3-4-学习节运行卡.md`，v1.0 正式文本）
- 补丁内容：4 块 replace —— `nextAction`（写明运行卡已落、待 P-210 验收）、`updatedAt`（2026-12-30）、`P-214-E01`（→进行中）、`P-214-E05`（→进行中）；不把任何项标「已完成」

## 精确 old→new 补丁块（4 块）

```text
===PATCH target=状态/P-214.json mode=replace===
---OLD
  "nextAction": "首棒运行样板已交（回执/P-214/20261229-P214首棒-回执.md），校验 PASS；等 P-402/P-401/P-203/P-303 等外部缺口，暂无可做项。",
---NEW
  "nextAction": "首棒运行样板＋§4 运行卡已落（回执/P-214/WL-3-4-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、六步实跑、WL 7 题答案/解析（P-402/P-401）、九面 2 面 gap、nodes 空与 links 待修（P-301/P-312/P-402）。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
      "id": "P-214-E01",
      "name": "物理书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "待启动"
---NEW
      "id": "P-214-E01",
      "name": "物理书→单元→节学习节映射",
      "acceptance": "必修一先行，章节与学习节一一可定位",
      "status": "进行中"
===END===

===PATCH target=状态/P-214.json mode=replace===
---OLD
      "id": "P-214-E05",
      "name": "物理学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-214-E05",
      "name": "物理学习运行缺口清单",
      "acceptance": "缺口逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===
```

## 落盘说明

1. 先确认当前 `状态/P-214.json` 中每个 OLD 串都恰好出现 1 次；若出现 0 次且 NEW 已存在，视为已应用，不重复改；若 0 次且 NEW 也不存在，停止并回报（可能被别的窗口改过），不得强行覆盖。
2. 按 4 块逐一替换为 NEW，保存为合法 JSON（UTF-8 无 BOM）。
3. 只改 `状态/P-214.json` 与新建 `回执/P-214/WL-3-4-学习节运行卡.md`；不改其他状态/回执/P-210/应用/content。

## 验后回读命令

```powershell
node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('E:/高中系统工程/学业工作台/盘点/项目体系/状态/P-214.json','utf8'));console.log(JSON.stringify({projectId:j.projectId,updatedAt:j.updatedAt,nextAction:j.nextAction,workItems:j.workItems.filter(w=>["P-214-E01","P-214-E05"].includes(w.id)).map(w=>({id:w.id,status:w.status}))},null,2));"
```

期望看到：`updatedAt` 为 `2026-12-30`；`workItems` 中 `P-214-E01` 与 `P-214-E05` 均为 `进行中`；`nextAction` 含 `WL-3-4-学习节运行卡.md`。

## 验收命令

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\six-subject-dispatch-20261230\check-dispatch-pack.mjs" --only=WL-3-4
```
