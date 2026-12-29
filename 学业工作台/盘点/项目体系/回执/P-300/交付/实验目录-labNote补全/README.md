# 实验目录 labNote 补全 21 条（2026-12-29 · 第二十八次接力）

> 来源：第二十七次子智能体盘点（`回执/P-300/subagents/20261229-p313-314-gap/gap-list.md`、`20261229-p312-315-runtime/audit.md`）+ 主对话补核：`experiments-data.js` 103 张卡中 **21 张缺 `labNote`**（详情页少一段「到实验室怎么用」的指引）：WL 11、HX 7、SW 3。

## 做法

- `candidate-patch-labnotes.json`：21 条 `{id, s, labNote}`，文案风格与已有 82 张卡一致（「到实验室「标签」…；…。」），每条点明对应卡片 `visual.label` 的核心词与要看的读数/参数。
  - 物理 11：WL-09、11、13、14、15、16、17、18、19、23、24
  - 化学 7：HX-LAB-6、7、8、10、11、15、18
  - 生物 3：SW-13、16、35
- 合入方式：`experiments-data.js` 是单行 JSON 赋值（`window.LAB_CATALOG = {...}`），在每张卡对象内 `"visual"` 字段之后插入 `"labNote":"…"` 即可（与已有 82 张同构）。
- `check-labnotes.draft.mjs`：读 `应用/zones/lab/experiments-data.js`（vm 加载）与候选补丁，断言 id 集合相等、文案合格、内存模拟合并后缺 0。

## 验收

```powershell
node check-labnotes.draft.mjs   # 11 通过 0 失败
```

- 现状：103 卡；缺 labNote 21（WL 11 / HX 7 / SW 3）；
- 候选 21 条：无重复、与缺卡集合完全一致；每条长度 18–120、指明入口、含对应卡片标签核心词、以句号收尾；
- 模拟合并后：103 卡全部有 labNote，缺 0。

## 边界

只写 `回执/P-300/`；未改 `应用/`（experiments-data.js 仍缺 21 条，等主线合入本候选补丁）。
