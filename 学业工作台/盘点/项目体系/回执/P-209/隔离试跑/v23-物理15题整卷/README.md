# v23 物理 15 题整卷（2026 湖北物理）

## 产物

- `data/physics-exam-pack.json`：493,714 B，SHA-256 `c984f5d1badb3ee552a0687f225d626b770b638482074d71fd8a39c24bdf1e22`，schema `p209-physics-exam-pack/v1`。
- 15 题 = 7 单选（1–7，每题 4 分）+ 3 多选（8–10，每题 4 分）+ 5 主观（11–15，8/9/9/16/18 分）；总分 100 = 客观 40 + 主观 60；`timeLimitSeconds=4500`。
- 图依赖 11 题、12 张原图：题干已去掉 `（见图：…）` 图注括号，图注文字放 `figure.notes`，原图以 JPEG dataURI 嵌入 `figure.items`（含 page/xref/SHA-256）。
- 答案表：1D 2C 3B 4C 5C 6B 7B 8AC 9BD 10AD；主观题配 17 条自评细则（Q11 4、Q12 5、Q13 2、Q14 3、Q15 3）。
- 测试：`node verify.mjs` 输出 `PHYSICS_EXAM_VERIFY_PASS 27/27`。

## 只读源与锁

- 官方 PDF：`source/gk2026-hb-WL.pdf`，935,944 B，SHA-256 `22674a86ce1a120e8a9554de7a115228ce5b46ada1fb31cabb01db14a1dae80d`；来源 `https://static-gkcx.gaokao.cn/upload/zhenti/20260811/1786439972_1253.pdf`。
- `物理答案复核-v1/data/gk2026-hb-WL.verified.json`，SHA-256 `53ef3eb00ce2727644d21c9751a73bee563d34bbc886af7af5b0d0d1b5ad0903`。
- `物理15题判断卡-v1/data/物理15题判断卡-v1.json`，SHA-256 `15769ed89f457fa0fa703597b0fcfc449e3b0671733beda49443061d05e919f2`。
- `v22-题目模型卡-v1/data/题目模型卡-v1.json`，SHA-256 `595df7b993071ab596374c51e0eeccadd62dca589607a0a5cf8dcffced53a648`。

## 复现

```bash
py extract-figures.py
node build.mjs
node verify.mjs
```

`build.mjs` 固定 `generatedAt=2026-12-31` 以保证可重复构建；如改源数据或图，需同步更新正式 `源码/应试/数据.mjs` 的 `EXPECTED_PHYSICS_SHA256`、内部检查与验收哈希。
