P-316 全真实验室 · 电子终端 P2 回滚基线
日期：2026-12-30 22:25
基线：Git cd72a1db（P2 改动前的 HEAD；P1 终端浮层已含于 53d90671）

本目录保存 P2 改动前 5 个应用文件的原样字节快照：
- lab-data-bridge.js（P1 终端只读浮层版 0.1.0）
- full-lab.css（P1 终端样式版）
- 3d/fulllab-3d-world.js（3D 内核 1.2.0，无壁挂终端）
- 3d/fulllab-3d-fp.js（第一人称 1.2.0，无 terminal 拾取）
- 3d/fulllab-3d-test.cjs（44 项测试版）

回退方法（只回退 P2，保留 P1 与其他窗口改动）：
1. 将本目录 5 个文件按原名拷回：
   - lab-data-bridge.js、full-lab.css → 学业工作台/应用/zones/lab/
   - fulllab-3d-world.js、fulllab-3d-fp.js、fulllab-3d-test.cjs → 学业工作台/应用/zones/lab/3d/
2. 重新跑：
   node 学业工作台/盘点/项目体系/回执/P-316/tools/check-lab-terminal.cjs E:/高中系统工程
   node 学业工作台/应用/scripts/check-lab-data-bridge.cjs
   node 学业工作台/应用/zones/lab/3d/fulllab-3d-test.cjs
3. 若 P2 已提交，可直接按 Git 提交哈希回退上述 5 个文件；本快照用于无 Git 或并发提交混入时的字节级恢复。

范围说明：本快照不含盘点/回执、状态、工具与证据文件；这些是文档/测试资产，回退应用不需要动。
