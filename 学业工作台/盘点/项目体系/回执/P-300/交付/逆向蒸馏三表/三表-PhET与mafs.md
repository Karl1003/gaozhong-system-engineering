# 逆向蒸馏三表 · PhET / mafs（2026-12-30）

## 一、PhET

来源：`https://phet.colorado.edu/services/metadata/1.0/simulations?format=json`（curl 200，11,249,535 字节，JSON 已解析）；许可见卡 2。

| 项 | 内容 |
| --- | --- |
| 规模 | 227 个项目（project），255 个仿真条目（simulations） |
| 技术类型 | html 128 / java 73 / flash 26（项目级 `type`） |
| 条目字段 | name、id、description、learningGoals、subjects、topics、simPageUrl、screenshotUrl、licenseUrls、gradeLevel… |
| 交互 | 每个仿真带 learningGoals（学习目标）与 description；页面内参数面板 + 拖拽 |
| 可借 | 交互规格（参数滑块→实时结果）、学习目标写法；**CC BY 4.0 仿真内容可引用并署名** |
| 不借 | GPLv3 仿真源码不并入 |

## 二、mafs

来源：`api.github.com/repos/stevenpetryk/mafs/contents/README.md`（200，1,275 字节）；`mafs.dev` 直连 000 不可达。许可 MIT。

| 项 | 内容 |
| --- | --- |
| 是什么 | React 组件库，做数学可视化 |
| 形态 | `<Mafs>` 容器 + 坐标轴/函数图像/点/线/多边形 等组件 |
| 可借 | 函数图像与几何图形的坐标映射、网格与轴刻度做法（MIT，可直接引入 React 场景） |
| 对本工程 | 我们当前用原生 Canvas；可借鉴其「坐标变换 + 采样点」思路，不引入 React 依赖 |

## 结论
- PhET：可作交互规格来源（227 项目清单），不可并入 GPL 源码。
- mafs：MIT，可借坐标映射做法；官网不可达，文档待补读。
