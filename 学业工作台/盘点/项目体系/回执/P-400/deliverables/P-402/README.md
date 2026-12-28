# P-402 可验收成果（P-400 汇总）

- 来源：子智能体 `p402-contentpack` 只读草案；主对话复核并汇总到本目录。
- 文件：`六科内容包缺口清单.md`、`P-210接口与准入边界.md`、`skills/sz-content-package-gap/SKILL.md`。
- 关键结论：
  - 六科现状（书→单元→节）：语文 43 节无题型/无挂题、23 题未入索引、46 卡全无来源；英语 41 节无题型/无挂题、268 题未入索引；数学 active 32、needs-repair 628、SX-6-1 无挂题、386 题漏扫；物理 11/19 节 0 节点（含 WL-3-4）、0 active、230 题漏扫；化学 0 active、72 needs-repair、275 题漏扫；生物 16/19 节未入题型索引（含 SW-4-1）、0 active、unmapped 26。
  - 跨科：静默漏扫 1182 题；`content/textbook/` 缺位（已收口为文档残留）；专题 refs.quiz 全空、gap quiz 398（全结构 466）、openSlots 97；实验卡只在 WL/HX/SW。
- 边界：未改 `content/`、产品、法、状态；与 P-210 只做接口对齐，不代做学习运行适配；内容变动须经 P-401 准入。
- 第二轮复核（p402-verify）：核心数字全部复算一致，可验收；5 个待核项已收口（textbook 目录不存在且无脚本读取；语文必背必修上 16 篇 1:1 挂节；英语 noProv 75；SX 空板 B03/B05/B07、非空 B06/B09；content-debt 未覆盖 12-27 工厂批次）；并修正 SW-3 51→52、gap 口径、board-chapters 口径、admission 日期。
