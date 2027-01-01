import fs from 'node:fs';
const base = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2-split/skill/p209-split-maintain/';
const pairs = [
  ['v2split-exam-v1.14', 'v2split-exam-v1.15'],
  ['16499519', '16503892'],
  ['2d9973ffb5d4fac6670934b84e8e31a37d83ab106d7f5af728d3406ed5480ed1', '208ba2151acff3414958cf4276d62953ea8443dc0d6ca17566b22a3da7735931'],
  ['2d9973ff…0ed1', '208ba215…5931'],
  ['50ff7f621a078e679fd50dbb83c5170af1c71c0af415b0b249e8a463d7c05b19', '8b26762764b7de9e7fcaa2deea8fb5c640c943e78e0fbd7f370be64b7d89b78d'],
  ['50ff7f62…5b19', '8b267627…b78d'],
  ['2b254237…048b9', 'f4742a02…213d7'],
  ['049e13db…66ca9', '79f313a8…f9737'],
  ['ec88d65e…b245', '88f81e18…a537'],
  ['v19 v2.1.1', 'v19 v2.1.2'],
  ["version='v2.1.1'", "version='v2.1.2'"],
  ["version `v2.1.1`", 'version `v2.1.2`'],
  ["version='v1.0.1'", "version='v1.0.2'"],
  ['version `v1.0.1`', 'version `v1.0.2`'],
  ['物理 15 题判断卡 v1.0.1', '物理 15 题判断卡 v1.0.2'],
  ['物理判断卡 v1.0.1', '物理判断卡 v1.0.2'],
  ['v1.0.1`）取物理', 'v1.0.2`）取物理'],
];
for (const f of ['SKILL.md', 'workflow.md', 'pitfalls.md']) {
  let t = fs.readFileSync(base + f, 'utf8');
  const hits = {};
  for (const [a, b] of pairs) {
    const n = t.split(a).length - 1;
    if (n) { hits[a] = n; t = t.split(a).join(b); }
  }
  fs.writeFileSync(base + f, t, 'utf8');
  console.log(f, JSON.stringify(hits));
}
