# 法依程式 · AI 调用入口

一页给 AI 用：先跑三件套，再跑两道闸门，全绿才动手。判据只写这一处，别处不再复制。

## 0. 位置
- 根：`学业工作台\`
- 判据：`学业工作台\法\项目指令.md`（J1–J8、术语）
- 执行器：`学业工作台\法\执行器`

## 1. 开工三件套（改法、改产品前必跑）
```powershell
cd E:\高中系统工程\学业工作台\法\执行器
& "D:\Tools\Python312\python.exe" "首复审-20261208\首复审审计.py"      # 62 项：版本／位阶／判据入口／引用新鲜度
& "D:\Tools\nodejs\node.exe" "合宪自检.mjs"                          # 5 项：宪法标志／开工三件／任务卡／启动器
Get-ChildItem "法治测试-20261207" -Filter *.py | % { & "D:\Tools\Python312\python.exe" $_.FullName }   # 9 组 238 项
```
口径：三项全绿才可开工；哪项红就修哪项，不说「大部分通过」。项数以脚本末行为准。

## 2. 交付闸门（改产品后必跑）
```powershell
cd E:\高中系统工程\学业工作台\应用
python scripts\check-engineering-contract.py    # 模块契约：PASS 62 / FAIL 0
node   scripts\check-paths.mjs                  # 盘符与退场路径：FAIL 0（WARN 仅文档）
node   scripts\check-actions.mjs                # 动作↔登记、导航目标、按钮钩子：FAIL 0 / WARN 0
node   scripts\check-modules.mjs                # M1–M4 模块契约
node   scripts\check-contrast.js                # 令牌对比度 20/20 + 强调色矩阵 144/144 ≥3:1
```

## 3. 起服务与自检
```powershell
# 一键进窗（静态 8772 + 工具箱 8090，失败写 runtime\launch.log）
& "E:\高中系统工程\学业工作台\启动学业工作台.cmd"
# 只做环境自检，不起服务
& "E:\高中系统工程\学业工作台\start-app.ps1" -Check
```

## 4. 判据速查
| 编号 | 判据 | 落点 |
| --- | --- | --- |
| J1 | 唯一源：知识库/建设区/工具箱各一处 | 根 `AGENTS.md` 三处源 |
| J2 | 一次改动一个主人，同文件不双写 | `本地AGENTS\对话分工表.md` |
| J3 | 结论落盘才算完成 | 决策台账 / 未完成 / 更新日志 |
| J4 | 产品只服 `应用/`，`网页版/` 只作导出 | `AGENTS.md` 定位与验收 |
| J5 | 必修一深度优先 | `应用\data\curriculum.js` |
| J6 | 面板两态 + 骨架与基底分离 | `config\settings.js` |
| J7 | 授权色对比度 ≥3:1 | `scripts\check-contrast.js` |
| J8 | 路径不写盘符 | `scripts\check-paths.mjs` |

## 5. 给 AI 的调用顺序
1. 读本页 → 2. 跑三件套 → 3. 读 `决策台账.md` 最新 3 条 → 4. 动手 → 5. 跑五道闸门 → 6. 记账（台账一行 + 未完成一行）。

失败时：先看脚本最后一行；不要重试同一命令超过两次；红了先修判据入口，不改判据本身。
