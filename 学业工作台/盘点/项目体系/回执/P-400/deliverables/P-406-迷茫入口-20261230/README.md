# P-406 · 心志与动力支持 第一版（第三十九次接力 · 2026-12-30）

| 件 | 内容 |
| --- | --- |
| `01-方案.md` | 缺口 G1—G4 → 4 个入手方面 → 改动清单 → 验收 |
| `02-迷茫自查6类.md` | 6 类（目标缺失/意义感弱/受挫/疲惫/比较/信息过载）× 每类 3 问（≥2「是」计 1 票）× 判据 × 方法卡 × 心理卡 |
| `03-迷茫时入口.md` | 入口文案、6 句自查、3 步流程、转介条件、落位说明 |
| `04-真实案例-C01.md` | 匿名案例 1 个（用户 2026-12-29 原话，可信度 B） |
| `05-方法卡数据.json` | 6 张方法卡 M-01—M-06（schema `shouzhong/method-card/v0.1`；每卡含 recordHint / pitfalls×3 / fallback） |
| `validate-method-cards.mjs` | 校验 12 项：schema / 6 类 / ≥6 张 / id 唯一 / 字段齐 / recordHint / pitfalls+fallback / 全覆盖 / boundary 含 12356 / 无越界词 |
| `06-深化方案.md` | 第四十次接力深化方案：D1 引用一致性 / D2 执行闭环 / D3 判据可算 / D4 无记录兜底 |
| `recommend.mjs` | 分型推荐函数（规则）：`node recommend.mjs --selftest` 7/7；输入答案或 state 记录 → `{class, card, psych, reason, fallback}`（无答案且精力正常 → 引导自查） |
| `validate-cross-links.mjs` | 02 表 ↔ 05 方法卡 ↔ 04 心理卡 交叉校验（5 项）；可传 3 个路径做反例 |
| `08-案例台账.md` | C-01（回放/模拟）+ 待收集 C-02/C-03 + 真实走卡率 |
| `09-案例收集模板与缺口-20261230.md` | 缺口表 + 走卡记录卡 10 字段 + 用户三种给法 + 走卡率定义 |
| `validate-case-ledger.mjs` | 案例台账校验 12 项（主表只 C-01、标回放、待收集齐、模板 10 字段、不编造） |
| `07-迷茫入口-原型.html` | 可点原型（自包含）：精力可选 + 18 问 + 看建议 → 方法卡（步骤/坑/回退/recordHint）+ 心理卡 + 热线栏 |
| `build-misconception-entry.mjs` | 原型生成器：读 02 / 05 / 心理卡数据 → 写 `07-迷茫入口-原型.html` |
| `validate-entry-prototype.mjs` | 原型静态校验 10 项（6×3 问 / 卡一致 / pitfalls / 心理卡 13 / 热线 / 无外链） |
| `07-原型实测记录-20261230.md` | 托管浏览器 9 用例（全部通过；修 2 处：F 兜底文案、fallback 清 psych） |

- 实跑：正例 `ok:true`（6 张，12 项 PASS）exit 0；反例 a/b/c（boundary 缺 12356 / 缺一类 / 步骤 <2）exit 1；第四十二次接力补反例 d（删 pitfalls+fallback）exit 1。
- 第四十次接力实跑：`recommend.mjs --selftest` 6/6；`validate-cross-links.mjs` 5 项 PASS（反例 2 个 exit 1）。
- 第四十二次接力实跑：`recommend.mjs --selftest` 7/7（新增「精力 4 无答案 → 引导自查」）；`validate-method-cards` 12 项 PASS。
- 第四十三次接力实跑：`build-misconception-entry.mjs` 生成 20,559 字节；`validate-entry-prototype.mjs` 10 项 PASS；浏览器 9 用例全过。
- 写窗冻结：未写 `应用/`、`content/`；落位待写窗解除 + 内容契约 + 总装受理。
