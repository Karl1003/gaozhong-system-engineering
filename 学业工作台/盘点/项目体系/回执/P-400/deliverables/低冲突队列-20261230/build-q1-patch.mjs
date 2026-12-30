// Q1 候选补丁生成器（build-q1-patch.mjs）——只读 应用/ 原文件，只写本目录 candidate-patch-q1-check-connect.json。
// 用法：node build-q1-patch.mjs ；exit 0/1
// 设计：① 把「本体表 + 接口契约」两份 JSON 复制进 应用/contracts/，校验器复制进 应用/scripts/；
//       ② check-connect.mjs 末尾（if (fail.length) 之前）追加一次 validate-ontology 调用，未通过则 ok(false) 计入 fail。
//       不新增 check-all 步（一退一进：并入现有 check-connect，不扩脚本数）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here; while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root); // E:\高中系统工程
const APP = '学业工作台/应用';
const src = path.join(root, APP, 'scripts/check-connect.mjs');
const text = fs.readFileSync(src, 'utf8');
const rel = (p) => path.relative(root, p).split(path.sep).join('/');

const A1 = "import { fileURLToPath } from 'node:url';\n";
const A2 = 'if (fail.length) {\n';
const count = (s) => text.split(s).length - 1;
if (count(A1) !== 1 || count(A2) !== 1) {
  console.error(JSON.stringify({ ok: false, why: '锚点不唯一', A1: count(A1), A2: count(A2) }));
  process.exit(1);
}

const I1 = "import { spawnSync } from 'node:child_process';\n";
const I2 = [
  '',
  '// 本体表 + 接口契约校验（低冲突队列 Q1 并入；契约与校验器随本补丁一并复制到 contracts/ 与 scripts/）',
  '{',
  "  const vo = path.join(APP, 'scripts', 'validate-ontology.mjs');",
  "  const om = path.join(APP, 'contracts', 'ontology-map.json');",
  "  const hi = path.join(APP, 'contracts', 'human-engineering-interface.json');",
  '  if (!fs.existsSync(vo) || !fs.existsSync(om) || !fs.existsSync(hi)) {',
  "    ok(false, '缺少本体表/接口契约或校验器（scripts/validate-ontology.mjs、contracts/ontology-map.json、contracts/human-engineering-interface.json）');",
  '  } else {',
  '    const r = spawnSync(process.execPath, [vo, om, hi], { encoding: \'utf8\' });',
  '    let last = String(r.stdout || \'\').trim().split(\'\\n\').pop() || \'\';',
  '    if (last.length > 120) last = last.slice(0, 120) + \'…\';',
  "    ok(r.status === 0, '本体表/接口契约校验未通过（validate-ontology）：' + last);",
  '  }',
  '}',
  '',
  '',
].join('\n');

const onto = '学业工作台/盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/本体表-统一映射.json';
const ifc = '学业工作台/盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/human-engineering-interface.draft.json';
const val = '学业工作台/盘点/项目体系/回执/P-400/deliverables/系统工程改造-20261229/validate-ontology.mjs';
const copy = [
  { from: onto, to: `${APP}/contracts/ontology-map.json`, note: '本体表（schema shouzhong/ontology-map/v0.2，version 0.2，owner P-403）' },
  { from: ifc, to: `${APP}/contracts/human-engineering-interface.json`, note: '人的系统↔工程接口契约（v0.2，version/owner 齐）' },
  { from: val, to: `${APP}/scripts/validate-ontology.mjs`, note: '校验器（14 项，反例 exit 1）' },
];
for (const c of copy) if (!fs.existsSync(path.join(root, c.from))) { console.error('缺源文件 ' + c.from); process.exit(1); }
for (const c of copy.filter((c) => c.to.endsWith('.json'))) {
  const o = JSON.parse(fs.readFileSync(path.join(root, c.from), 'utf8'));
  if (!o.version || !o.owner) { console.error('源契约缺 version/owner：' + c.from); process.exit(1); }
}

const patch = {
  schema: 'shouzhong/candidate-patch/v0.1',
  id: 'Q1',
  from: '回执/P-400/deliverables/低冲突队列-20261230/build-q1-patch.mjs',
  date: '2026-12-30',
  status: '候选（未改应用；写权在 main 线）',
  basis: '总装验收后调度令 12:23 第 1 条余项：Q1 check-connect 锚点补丁 + 本体契约复制清单',
  owner: 'main线（单写者）',
  targets: [
    { id: 'T1', op: 'insert-after', file: `${APP}/scripts/check-connect.mjs`, anchor: A1, insert: I1, why: '引入 spawnSync（仅此一处 import 增行）' },
    { id: 'T2', op: 'insert-before', file: `${APP}/scripts/check-connect.mjs`, anchor: A2, insert: I2, why: '在 fail 汇总之前追加本体表/接口契约校验；缺件或校验失败 → ok(false) → 原有 fail 汇总 exit 1' },
  ],
  copy,
  expectedAfter: {
    'check-connect.mjs': '末尾出现 1 次 validate-ontology 调用；node scripts/check-connect.mjs 输出含「本体表/接口契约校验未通过」的失败项数为 0',
    'contracts/': 'ontology-map.json、human-engineering-interface.json 各含 version 与 owner',
    'scripts/': 'validate-ontology.mjs 落位后 node scripts/validate-ontology.mjs contracts/ontology-map.json contracts/human-engineering-interface.json exit 0（14 项）',
  },
  acceptanceCommands: [
    'node 学业工作台/盘点/项目体系/回执/P-400/deliverables/低冲突队列-20261230/validate-q1-patch.mjs',
    'node 学业工作台/应用/scripts/check-connect.mjs',
    'node 学业工作台/应用/scripts/validate-ontology.mjs 学业工作台/应用/contracts/ontology-map.json 学业工作台/应用/contracts/human-engineering-interface.json',
  ],
  rollback: 'git revert 合入提交（仅 1 个文件 2 处插入 + 3 个新增文件）；或手工删 2 处插入块与 3 个新文件即回到合入前状态',
};
const out = path.join(here, 'candidate-patch-q1-check-connect.json');
fs.writeFileSync(out, JSON.stringify(patch, null, 2) + '\n');
console.log(JSON.stringify({ ok: true, wrote: rel(out), targets: patch.targets.length, copy: patch.copy.length, bytes: fs.statSync(out).size }));
