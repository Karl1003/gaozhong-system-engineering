---
name: sz-human-misconception-triage
description: P-406 迷茫分型与走卡：6 类自查（每类 3 问）→ 推荐方法卡 M-01—M-06 + 心理卡 PSY-xx → 按卡做 1 件 5—20 分钟的事 → 写人的系统记录复盘。用户说迷茫/没动力/很累/学不进去、或要整理 P-406 心志与动力支持时用；misconception triage / motivation check-in.
---

# sz-human-misconception-triage · 迷茫分型与走卡

- 项目号：P-406（心志与动力支持）· 草案由 P-400 代出（2026-12-30）
- 成熟度：**草稿**（推荐自测 7/7 + 交叉校验 5 项 + 方法卡 12 项 + 原型静态 10 项 + 浏览器 9 用例 + 联调 12/12；未落产品）
- 目录：`回执/P-400/deliverables/P-406-迷茫入口-20261230/`

## 输入

- 6 类 3 问的自查答案（哪几句最像）与最近一条 `state` 记录（情绪/精力/压力/专注/自我效能 1—5）
- 可选：人的系统记录（`数据收集/人的系统/<userId>/records.jsonl` 或导出 JSON）

## 输出

- `recommend({answers, state})` → `{class, card, psych, reason, fallback}`
- 方法卡 1 张（M-xx）+ 心理卡 1 张（PSY-xx）+ `recordHint`（做完写哪条记录）

## 工作流步骤

1. 有记录：`node human-signal.mjs <dataRoot|export.json>` → 看 `recommend`；无记录：先记 1 条 state。
2. 无记录/要手动：让用户读 `02-迷茫自查6类.md` 18 问 → `node recommend.mjs`（或按 `recommend()` 规则）出类。
3. 按 `05-方法卡数据.json` 的 `steps` 做 1 件事（5—20 分钟）。
4. 按 `recordHint` 写 1 条人的系统记录（method/change/state/plan）。
5. 24 小时内写 1 条 change（之前→之后）；落到 `08-案例台账.md`。
6. 转介：持续两周以上情绪低落/失眠 → PSY-09（12356 / 12355 / 120·110）。

## 自动化命令

```
node 回执/P-400/deliverables/P-406-迷茫入口-20261230/recommend.mjs --selftest
node 回执/P-400/deliverables/P-406-迷茫入口-20261230/validate-cross-links.mjs
node 回执/P-400/deliverables/人的系统-落位与接入-20261229/human-signal.mjs <dataRoot|export.json>
```

## 数据反馈字段

`class / card / psych / reason / fallback / signals{consecutiveLowEnergy,plansDueSoon,lowEffectMethods}`

## 来源借鉴与许可

- sourceRefs：无外部代码（L5）。理论来源见 `人的系统-资料补充-20261230/02-来源台账.md`（Zimmerman 2002、Gollwitzer 1999、Ryan & Deci 2000、Dweck 2006、Roediger & Karpicke 2006、Cepeda 2006）。

## 验收命令

```
node …/P-406-迷茫入口-20261230/validate-method-cards.mjs   # ok:true 12 项
node …/P-406-迷茫入口-20261230/validate-cross-links.mjs    # ok:true 5 项
node …/P-406-迷茫入口-20261230/recommend.mjs --selftest    # 7/7
node …/P-406-迷茫入口-20261230/validate-entry-prototype.mjs  # 10 项
node …/人的系统-落位与接入-20261229/selftest-human-pipeline.mjs  # 12/12
```

## 常见坑

- 没记录直接推卡 → 先兜底「先记 1 条 state」。
- 精力 ≤2 时给需要脑力的卡（M-02/M-03）→ 规则强制 M-04。
- 把回放当真实案例 → 必须标注「回放」。
- 写诊断式结论 → 禁止；只给资源与动作。
