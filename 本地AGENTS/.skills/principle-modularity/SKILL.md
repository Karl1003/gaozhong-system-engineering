---
name: principle-modularity
description: 七项原则之「模块化」：一个模块文件只注册一个 id，模块之间不直接读写彼此内部状态，通过宿主 ctx 或登记的 WB 接口通信。当新增视图、拆模块、修跨模块调用、检查模块归属或出现互相引用时使用。
---

# 七项原则 · 模块化

- 状态：现行 v1.0（2026-12-17）
- 唯一判据源：`学业工作台/应用/docs/七项原则执行清单.md`
- 机检：`cd 学业工作台/应用 && node scripts/check-modules.mjs --only=模块化`；归属检查跑 `node scripts/check-modules.mjs`

## 判据

- `src/modules/*.js` 一个文件只出现一次 `WB.register(`，manifest 只用一个 id。
- 不出现 `WB.get('别的模块')`、`WB.registry.get('别的模块')`、`WB.modules.别的模块` 这类跨模块内部访问。
- 模块需要外部数据时，由 `app.js` 通过 `ctx.data` 或公开的 `WB.<能力>` 传入，而不是自己去读别的模块的内部变量。
- 每个模块文件都在 `contracts/module-ownership.json` 里只归一个包。

## 执行顺序

1. 确认目标模块的 `manifest.id`、文件归属和已有公开接口。
2. 优先复用宿主 `ctx` 或已登记的 `WB.*` 接口；没有才扩接口，并写进契约。
3. 改动只落在自己包内文件；共享件（`app.js`、`modules.index.js`、`data.js`、`styles/increments.css`、`content/**`、`scripts/**`）由主线统一合入。
4. 跑模块化机检与 `check-all.ps1`，确认没有新增跨模块引用。

## 反例

- 在 `today.js` 里直接操作另一个模块的 DOM 或内部状态。
- 一个文件顺手注册两个视图。
- 把共享逻辑复制一份到自己的模块里，再各自维护。

## 自进化

触发信号：模块化机检失败、出现重复注册或跨模块引用、模块归属检查报缺、`未完成.md` 或 `人机连接` 指出职责交叉。

同一误判第二次出现才升级为规则；一次只改一条；在本文件 `## 变更` 记：日期 · 信号 · 改动 · 验证命令。连续 30 天没有新证据不改；被实测推翻的旧规则直接删。

## 变更

- 2026-12-17：建立；接入 `check-modules --only=模块化` 与归属检查。