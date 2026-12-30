# P-210 六科学习节运行卡落卡验收快照

- 生成时间：2026-12-30T10:48:39.086Z
- 验收结论：**PENDING**（0/6 accepted，6 pending，0 conflicts）
- 口径：每科必须同时满足 目标运行卡同文（或仅文末「本棒补记」）、状态 4 块已应用、本科落卡回执已填实且含目标卡 sha256 与验收证据；缺一不算 accepted。

| 项目 | 节 | 学科 | 结论 | 卡 | 状态 | 回执 | 缺口/错误 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P-211 | YW-1-1 | 语文 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 YW-1-1-学习节运行卡.md；nextAction 未含 P-210 验收；P-211-E01.status=待启动 != 进行中；P-211-E04.status=待启动 != 进行中；落卡回执未落盘 |
| P-213 | YY-0-2 | 英语 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 YY-0-2-学习节运行卡.md；nextAction 未含 P-210 验收；P-213-E01.status=待启动 != 进行中；P-213-E04.status=待启动 != 进行中；落卡回执未落盘 |
| P-212 | SX-4-4 | 数学 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 SX-4-4-学习节运行卡.md；nextAction 未含 P-210 验收；P-212-E01.status=待启动 != 进行中；P-212-E05.status=待启动 != 进行中；落卡回执未落盘 |
| P-214 | WL-3-4 | 物理 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 WL-3-4-学习节运行卡.md；nextAction 未含 P-210 验收；P-214-E01.status=待启动 != 进行中；P-214-E05.status=待启动 != 进行中；落卡回执未落盘 |
| P-215 | HX-1-2 | 化学 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 HX-1-2-学习节运行卡.md；nextAction 未含 P-210 验收；P-215-E01.status=待启动 != 进行中；P-215-E05.status=待启动 != 进行中；落卡回执未落盘 |
| P-216 | SW-1-2 | 生物 | **PENDING_LANDING** | PENDING_CARD | STATE_MISMATCH | PENDING_RECEIPT | 目标运行卡未落盘；updatedAt=2026-12-29 != 2026-12-30；nextAction 未含 SW-1-2-学习节运行卡.md；nextAction 未含 P-210 验收；P-216-E01.status=待启动 != 进行中；P-216-E05.status=待启动 != 进行中；落卡回执未落盘 |

- 边界：只读快照，不修改 P-211—P-216 状态/回执；accepted 前不宣布六科首棒闭环。
