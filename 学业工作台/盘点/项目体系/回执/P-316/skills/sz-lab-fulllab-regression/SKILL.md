---
name: sz-lab-fulllab-regression
description: 全真实验室（P-316）现状盘点与联动核对：入口深链 #chem/#bio/#phy、三科 15 分区与 19 站点、PPE/危废/引导任务、K-05 常量单一源、工程联动与回归。用于全真盘点、联动核对、回归（触发：全真实验室、full lab、togglePpe）。
---

# sz-lab-fulllab-regression · 全真实验室盘点与回归

- 项目号：P-316（P-310 实验室 · P-300 巧传成范）
- 成熟度：草稿（1 次试跑：p316-entry / p316-bridge 只读盘点，未验收）
- 何时用：要盘点全真实验室现状、核对深链与工程联动、检查常量单一源、跑回归时。

## 输入
- `应用/zones/lab/全真实验室.html`（脚本链 L161-182）
- `应用/zones/lab/full-lab.js`、`full-lab-data.js`、`full-lab-bridge.js`、`full-lab-physics.js`、`full-lab-fp*.js`
- `应用/zones/lab/plugin.json`（hashRoutes L196-200）

## 输出
- 现状盘点表：入口/hash、15 分区、19 站点、PPE/危废/引导、常量、联动、回归结论
- 待核清单与 owner

## 工作流步骤
1. 入口：核 `full-lab.js:857/861-862`（hash 解析）与 `plugin.json:196-200`（登记）。
2. 分区：`full-lab-data.js:12-17/175-180/277-282`（三科各 5 = 15）。
3. 站点：`full-lab-fp-data.js:26-31/46-51/66-72`（6+6+7 = 19）。
4. 联动：`full-lab-bridge.js:99`（`#exp-<id>`）、L113-117（嵌入态 `wb-open-tool`）、L123（`/dist/` 非嵌入打不开）。
5. 安全：`full-lab.js:43-49/112-118/873`（PPE）、`:375-441`（危废）、`:510-550`（引导）。
6. 常量：`full-lab-physics.js:3,5,7,8`；注意 `full-lab-fp-stations.js:9,12` 硬编码回退。
7. 回归：先确认 `zones/lab/scripts/check-full-lab*.mjs` 是否存在（本次不存在）；无则如实写「未跑」。

## 自动化命令
- `node "E:\高中系统工程\学业工作台\盘点\项目体系\relay-dispatch.mjs" --check`

## 数据反馈字段
`成功/失败`、`卡点`、`样例`、`耗时`、`下一步`。

## 来源借鉴与许可
- 内部依据：`调度/P-316.md`、`回执/P-310/边界与接口冻结-v2.md`、zones/lab 只读。开源：已查无合适，不硬凑。

## 验收命令
- 盘点表带文件:行号；待核项显式；回归如实（未跑写未跑）。

## 常见坑
- 把「静态可解析」写成「运行态可用」；把 15 分区与 19 站点混为一谈；忽略 `full-lab-fp-stations.js` 的硬编码回退；把 `收件箱` 里的 playwright 脚本当产品回归脚本。
