// 写窗工单 Markdown 渲染（render-write-order.mjs）——读 work-order-20261230.json 写 写窗工单-20261230.md。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const d = JSON.parse(fs.readFileSync(path.join(here, 'work-order-20261230.json'), 'utf8'));
const items = d.items;
const low = items.filter((i) => i.riskLevel === '低').length;
const mid = items.filter((i) => i.riskLevel === '中').length;
const L = [];
L.push('# 写窗工单（2026-12-30 · 长跑批次 · 第五十八次接力）\n');
L.push('- 依据：总装长跑批次令（2026-12-30 14:55）第 1—3 条 + 总装验收后调度令（12:23）第 1 条余项、第 5 条');
L.push('- 机读件：`work-order-20261230.json`；生成器：`build-write-order.mjs`；渲染：`render-write-order.mjs`；校验器：`check-write-order.mjs`（15 项）、`validate-all-patches.mjs`（13 份补丁）');
L.push('- 来源：`patch队列-20261230`（Q0b—Q7）+ `P-403/迁移回滚-patch队列-20261230`（M0—M14）+ 候选补丁 13 份（batch1、batch2、batch4、E04、人的系统入口、减键）');
L.push('- 性质：只读整理 + 候选工单；**不改** `应用/`、`content/`、`项目总表.json`（单写者：main 线按本工单合入）');
L.push('- 去重：M6→Q0、M7→Q0b+Q1；Q5/Q6 待受理入附录；Q4 须与配套 Q4b（登记 wb-dash-tools）同批合入\n');
L.push(`## 1. 工单批次（${items.length} 项：低风险 ${low} 项，中风险 ${mid} 项）\n`);
const labels = {};
for (const it of items) labels[it.batch] = it.batchLabel;
for (const b of Object.keys(labels).sort((x, y) => x - y)) {
  L.push(`### 批次 ${b} · ${labels[b]}\n`);
  L.push('| 序 | 编号 | 源 | 项 | 风险 | 改动文件 | 补丁 | 依赖 |');
  L.push('|---|---|---|---|---|---|---|---|');
  for (const it of items.filter((i) => String(i.batch) === b)) {
    const pf = it.patchRef ? '`' + it.patchRef.split('/').pop() + '`' : (it.patchKind !== 'manual' ? it.patchKind : '无补丁文件（按队列 action）');
    const files = it.targets.map((f) => '`' + f.replace('学业工作台/', '') + '`').join('<br>');
    L.push(`| ${it.order} | ${it.id} | ${it.source} | ${it.sourceTitle} | ${it.riskLevel} | ${files} | ${pf} | ${it.dependsOn.join('、') || '—'} |`);
  }
  L.push('');
}
L.push('## 2. 每项验收与回滚（摘自工单）\n');
for (const it of items) {
  L.push(`**${it.id}（${it.source}）${it.sourceTitle}**`);
  L.push('- 验收：' + it.acceptanceCommands.map((c) => '`' + c + '`').join('；'));
  L.push('- 回滚：' + String(it.rollback).replace(/\n/g, ' '));
  if (it.note) L.push('- 备注：' + String(it.note).replace(/\n/g, ' '));
  L.push('');
}
L.push('## 3. 附录\n');
L.push('### 3.1 待受理（不入批次，等总装受理）\n');
L.push('| 源 | 项 | 风险 | 改动文件 | 说明 |');
L.push('|---|---|---|---|---|');
for (const w of d.waiting) L.push(`| ${w.source} | ${w.sourceTitle} | ${w.riskLevel} | ${w.targets.map((f) => '`' + f.replace('学业工作台/', '') + '`').join('<br>')} | ${w.note} |`);
L.push('');
L.push('### 3.2 未入队\n');
for (const u of d.unqueued) L.push(`- ${u.title}：\`${u.ref.split('/').pop()}\` — ${u.note}`);
L.push('');
L.push('## 4. 实跑（临时镜像，不改应用）\n');
L.push('| 校验 | 结果 |');
L.push('|---|---|');
L.push('| `validate-all-patches.mjs` | 13 份补丁（含 Q4b 配套）锚点唯一、按序套用全命中、node --check / JSON 解析通过 → 5/5 |');
L.push('| 镜像套用 13 份补丁后 `check-connect.mjs` | PASS（含 Q1 本体契约校验 + M14 六科循环） |');
L.push('| 镜像 `check-refs.mjs` | PASS（含 M8「契约 tool.* → DATA.tools（例外 tool.console）」） |');
L.push('| 镜像 `check-architecture.mjs` | 槽位 owner 合法 PASS；镜像基线 2 FAIL（源/ 符号链接未复制，与补丁无关） |');
L.push('| 镜像 `check-state.mjs` | Q4 单套 FAIL 1（wb-dash-tools 未登记）→ 套 Q4b 后 FAIL 0（61 键） |');
L.push('| 镜像 `check-render.mjs` / `check-actions.mjs` / `check-numbers.mjs` | PASS / FAIL 0 / PASS |');
L.push('| 镜像 `validate-ontology.mjs` | 14 项 PASS（exit 0） |');
L.push('| 镜像 gate-catalog / tables.json | 28 门无 cwd 0、占位 0；64 表 owner 64 / version 64 / verifiedAt 键 64 |');
L.push('| 镜像 `validate-content.mjs` | 基线 FAIL（SW-GN-298 卡片索引不同步，套补丁前后一致，与补丁无关） |');
L.push('');
fs.writeFileSync(path.join(here, '写窗工单-20261230.md'), L.join('\n') + '\n');
console.log(JSON.stringify({ ok: true, items: items.length, low, mid }));
