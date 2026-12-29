# 逆向蒸馏三表 · 3Dmol.js（2026-12-30）

来源：`https://3dmol.org/doc/index.html`（curl 200，正文 10,801 字已读）；许可 BSD-3-Clause（卡 1 已一手核）。用途：模型演示 3D 视图可借行为规格，可直接引入。

## 表 1 · 功能清单（文档里能看到的类/命名空间）

| 类/命名空间 | 干什么 |
| --- | --- |
| GLViewer | 画布容器：建 viewer、setStyle、addModel、addLabel、render、zoom、spin |
| GLModel | 模型：原子/键/链，支持多种样式 |
| GLShape | 几何形状：球、棒、箭头、曲线、三角面 |
| Surface / VolumeData / GLVolumetricRender | 等值面与体渲染 |
| Label / LearningSession | 标签与引导式学习 |
| TrajectoryControls / SceneObjectControls / MouseControlSpec | 轨迹动画与鼠标控制 |

## 表 2 · 交互规格

- 鼠标：拖拽旋转、滚轮缩放、右键平移（文档有 Mouse Controls 节）。
- 原子样式：球棍（stick/sphere）、空间填充（sphere 半径=vdW）、线框（line）、卡通（cartoon，蛋白）。
- 选择：AtomSelectionSpec 按原子/元素/残基选中后单独设样式（高亮）。
- 点击回调：setClickable + 回调，用于点原子出标签。
- 触控：文档 FAQ 列「Does 3Dmol.js work with touch devices?」，支持触屏。

## 表 3 · 数据格式

- 读入：PDB / SDF / MOL / XYZ 等（文档 FAQ 有「Are you planning on supporting additional file formats?」条目）。
- 内部：AtomSpec { x, y, z, elem, bondOrder… }、BondSpec、AtomStyleSpec。

## 对我们 3D 视图的结论

- 分子 3D（球棍/空间填充）直接用 GLViewer + 元素坐标表即可；我们自研 Canvas 3D 可保留作离线兜底。
