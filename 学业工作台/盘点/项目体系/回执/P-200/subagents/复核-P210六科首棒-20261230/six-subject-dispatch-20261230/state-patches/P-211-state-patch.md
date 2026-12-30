# 状态补丁 · P-211（语文 · YW-1-1）

- 目标文件：`状态/P-211.json`
- 适用对象：**仅 P-211 窗口**（P-200 无 P-211 状态写权，只出派工包）
- 配套运行卡：新建 `回执/P-211/YW-1-1-学习节运行卡.md`（内容取自 `cards/YW-1-1-学习节运行卡.md`，v1.0 正式文本）
- 补丁内容：4 块 replace —— `nextAction`（写明运行卡已落、待 P-210 验收）、`updatedAt`（2026-12-30）、`P-211-E01`（→进行中）、`P-211-E04`（→进行中）；不把任何项标「已完成」

## 精确 old→new 补丁块（4 块）

```text
===PATCH target=状态/P-211.json mode=replace===
---OLD
  "nextAction": "首棒只读样板已交（回执/P-211/20261229-P211首棒-只读样板回执.md），校验 PASS；外部缺口待 P-402/P-401/P-205/P-208 等，暂无可做项。",
---NEW
  "nextAction": "首棒只读样板＋§4 运行卡已落（回执/P-211/YW-1-1-学习节运行卡.md，v1.0，来源 P-200 补齐草案经本棒确认），待 P-210 验收；待补：evidence.self、运行路径六步实跑、types 定义与客观题（P-206/P-402/P-401）、P-209 gap impact/nextCheck。 外部缺口仍按 owner 等回执，暂无可做项。",
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
  "updatedAt": "2026-12-29",
---NEW
  "updatedAt": "2026-12-30",
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
      "id": "P-211-E01",
      "name": "语文篇目/题型/必背学习入口映射",
      "acceptance": "篇目、题型、必背在解行相应有独立可见入口，不混进章节页脚",
      "status": "待启动"
---NEW
      "id": "P-211-E01",
      "name": "语文篇目/题型/必背学习入口映射",
      "acceptance": "篇目、题型、必背在解行相应有独立可见入口，不混进章节页脚",
      "status": "进行中"
===END===

===PATCH target=状态/P-211.json mode=replace===
---OLD
      "id": "P-211-E04",
      "name": "语文学习运行缺口清单",
      "acceptance": "缺内容/缺入口/缺证据逐项有来源、影响与下一次验收",
      "status": "待启动"
---NEW
      "id": "P-211-E04",
      "name": "语文学习运行缺口清单",
      "acceptance": "缺内容/缺入口/缺证据逐项有来源、影响与下一次验收",
      "status": "进行中"
===END===
```

## 落盘说明

1. 先确认当前 `状态/P-211.json` 中每个 OLD 串都恰好出现 1 次；若出现 0 次且 NEW 已存在，视为已应用，不重复改；若 0 次且 NEW 也不存在，停止并回报（可能被别的窗口改过），不得强行覆盖。
2. 按 4 块逐一替换为 NEW，保存为合法 JSON（UTF-8 无 BOM）。
3. 只改 `状态/P-211.json` 与新建 `回执/P-211/YW-1-1-学习节运行卡.md`；不改其他状态/回执/P-210/应用/content。

## 验后回读命令

```powershell
node -e "const fs=require('fs');const j=JSON.parse(fs.readFileSync('E:/高中系统工程/学业工作台/盘点/项目体系/状态/P-211.json','utf8'));console.log(JSON.stringify({projectId:j.projectId,updatedAt:j.updatedAt,nextAction:j.nextAction,workItems:j.workItems.filter(w=>["P-211-E01","P-211-E04"].includes(w.id)).map(w=>({id:w.id,status:w.status}))},null,2));"
```

期望看到：`updatedAt` 为 `2026-12-30`；`workItems` 中 `P-211-E01` 与 `P-211-E04` 均为 `进行中`；`nextAction` 含 `YW-1-1-学习节运行卡.md`。

## 验收命令

```powershell
node "E:\高中系统工程\学业工作台\盘点\项目体系\回执\P-200\subagents\复核-P210六科首棒-20261230\six-subject-dispatch-20261230\check-dispatch-pack.mjs" --only=YW-1-1
```
