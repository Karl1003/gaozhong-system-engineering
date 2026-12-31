# 维护工作流

## 1. 定位事实源与改动层

1. 阅读工程根 `拆分映射表.md`，按原函数或页面职责找到模块，不在入口堆业务逻辑。
2. 阅读 `源码/编排.mjs`，确认数据在上下文中的来源与消费位置；应试模块由 `loadExamModule()` 动态装载并写入 `context.examPatch` / `context.examCardHtml`。
3. 数据事实只能来自既有只读 JSON、P-206 渲染器及原样支撑模块；不要在模板里复制数据清单。
4. 浏览器交互的源代码是返回字符串的构建模块。修改前先阅读 `源码/浏览器/组合.mjs`，理解共享 IIFE 闭包与拼接顺序；应试模块运行态由 `界面.mjs` 的 `examClientRuntime` 序列化注入，不要改回字符串拼接或 `eval`。

## 2. 小步修改

- 数据读取/归一化：改 `源码/数据/读取.mjs`；统计派生改 `统计.mjs`。
- 考法、九面、知识坐标、口述稿：改 `源码/内容/`，通过参数显式注入依赖。
- CSS：改 `源码/样式/页面.mjs`，保留模板字符串首尾换行；应试 CSS 由 `renderExamStyles()` 返回，只并入 `cssPage` 在 `<head>` 注入一次，禁止在卡片里再插 `<style>`。
- HTML：改 `源码/模板/`。动态值继续通过上下文注入，不能新增重复常量副本；总览与今日的 `#p2-ov-exam-slot` / `#p2-today-exam-slot` 不能删除。
- 浏览器行为：只改对应领域文件。跨领域函数仍依赖同一闭包，不要重排组合顺序或改成独立脚本标签。
- 应试模块：
  - `数据.mjs` 负责 M1 读 v8 数学 19 题与 v7 方法卡、校验 SHA/题量/schema 并返回显式字段；
  - `判分.mjs` 负责 M2，`clientGradeSource()` 必须能序列化进运行态；
  - `存储.mjs` 负责 M3，`review.answers` 持久化回炉草稿，`clientStorageSource()` 必须能序列化进运行态；
  - `界面.mjs` 负责 M4，构建期用 Temml 预渲染公式；运行态函数 `examClientRuntime` 用 `toString()` 注入，函数内只用浏览器可用语法。
- 报告：改 `源码/报告/报告.mjs`；写盘与哈希归 `写出.mjs`；内部断言归 `内部检查.mjs`（当前 48 键）。

## 3. 每次修改后的回归

在 `v2-split/` 运行：

```bash
node build-preview-v2.mjs
node 验收-应试模块.mjs
node check-preview-v2.mjs
```

- 构建必须退出 0，内部 48 项 `checks` 全部为 `true`，产出固定 bytes/SHA。
- 应试验收必须 `P209_V2SPLIT_EXAM_PASS 84/84`，含 M1—M3 单测、双构建同哈希、4 次逐模块拿掉仍通过、Edge 无头闭环与 7 张截图。
- `check-preview-v2.mjs` 当前已知基线为 36 通过 / 3 失败（源统计 7896 vs 7934、P206-EXAM-0580 编校核源、Edge selftest），不属于应试模块引入；若出现其它失败必须查清，不能改 `content/` 或删除断言来掩盖。

## 4. 完整验收

运行一键脚本：

```bash
node skill/p209-split-maintain/scripts/重建并校验.mjs
```

再检查：

- `index.html`、`report.json` 均重新生成；`report.json.examPatch.version = v2split-exam-v1.4`。
- `验收证据/runtime-evidence.json` 与 7 张截图刷新，断言 84/84。
- 四个原样支撑/校验模块与 `../v2/` 逐字节一致；`../v2/index.html` 仍是旧冻结哈希。
- 一键脚本对 `check-preview-v2.mjs` 只放行上述 3 项已知存量失败，出现新失败即退出非 0。
- 没有新增 npm、网络、外链、机器绝对路径或临时文件依赖。

## 5. 干净目录重建

1. 将交付 ZIP 解压到输入包原来的 `prototype/` 下，使目录为 `prototype/v2-split/`。
2. 保留输入包的 `工作台/content/`、P-201/P-206/P-208、P-209 只读数据与 skills；ZIP 本身不复制这些只读事实源。
3. 删除已存在的生成产物（`index.html`、`report.json`、`验收证据/` 下旧证据或在全新解压目录操作），运行一键脚本。
4. 对比重建前后 `index.html` 与 `report.json` 的哈希/字段；`index.html` 必须逐字节一致。
5. 将真实命令、退出码、bytes/SHA、84 项结果、已知 3 项失败与哈希审计写入 `验证日志.md`。

## 6. 扩展原则

新增模块应先回答“它负责哪一个主问题”。不要把无关职责塞入 `运行时.mjs` 或新建巨大 `utils`；不要保留旧实现副本、兼容空壳或未使用的 re-export。若确需改变冻结行为，应另开版本与验收任务，不能借维护名义改变本版字节契约。新产物统一交学业工作台接入，不修改旧工具箱；不部署、不打包、不覆盖安装。
