---
name: principle-unification
description: 七项原则之「统一性」：模块 id、学科代码、状态键、样式令牌和用户可见口径统一从单一源来，模块级样式不写裸色值。当新增样式、增加枚举或学科代码、改状态键、或发现同名概念多种写法时使用。
---

# 七项原则 · 统一性

- 状态：现行 v1.0（2026-12-17）
- 唯一判据源：`学业工作台/应用/docs/七项原则执行清单.md`
- 机检：`cd 学业工作台/应用 && node scripts/check-modules.mjs --only=统一性`；颜色与基底再跑 `node scripts/check-contrast.js`、`node scripts/check-bases.mjs`；状态键跑 `node scripts/check-state.mjs`

## 判据

- 模块 id 用小写字母加数字，符合 `^[a-z][a-z0-9]*$`。
- `module-*.css` 不写裸 hex 色值，只使用登记令牌；令牌新增先改单一源。
- 学科代码统一用 `YW/SX/YY/WL/HX/SW/LJ/ALL`，不在不同模块各造一套名字。
- 新增 localStorage 键先登记到 `contracts/state-keys.json`，旧键只做兼容读取，不再写入新值。
- 同类结论的单位、枚举、显示口径只写一处。

## 执行顺序

1. 先查现成的学科代码、状态键、令牌和命名规则。
2. 需要新增时先改单一源（`theme.css`、`state-keys.json` 或对应目录总账），再改使用处。
3. 改动后跑统一性机检、相关专项脚本和 `check-all.ps1`。

## 反例

- 在模块 css 里直接写颜色值。
- 新功能自己起一套学科名称或状态键。
- 同一指标在清单、Skill、页面里各写一个数字。

## 自进化

触发信号：统一性机检失败、新增未登记状态键、颜色或命名双源、`未完成.md` 或 `人机连接` 指出口径不一致。

同一误判第二次出现才升级为规则；一次只改一条；在本文件 `## 变更` 记：日期 · 信号 · 改动 · 验证命令。连续 30 天没有新证据不改；被实测推翻的旧规则直接删。

## 变更

- 2026-12-17：建立；接入 `check-modules --only=统一性`、`check-contrast`、`check-bases` 与 `check-state`。