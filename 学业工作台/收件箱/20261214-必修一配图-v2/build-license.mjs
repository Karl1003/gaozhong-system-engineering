/* build-license.mjs — 汇总四批 manifest 生成「来源与许可.md」（逐张：来源 URL、许可、署名要求）
   用法：node build-license.mjs */
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname;
const BATCHES = [
  ['math', '数学（SymPy + matplotlib 脚本生成）'],
  ['chem', '化学结构式（RDKit 本地离线生成）'],
  ['labs', '实验装置（Lucide 图标 + Commons 开放件 + 近似件）'],
  ['bio', '生物（Lucide 线性图标 + 自绘图元；Servier 无矢量件，未用）']
];

const rows = [];
let total = 0;
for (const [b, label] of BATCHES) {
  const manPath = path.join(HERE, b, 'manifest.json');
  if (!fs.existsSync(manPath)) continue;
  const items = JSON.parse(fs.readFileSync(manPath, 'utf8')).items || [];
  total += items.length;
  rows.push({ batch: b, label, items });
}

const esc = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const out = [];
out.push('# 必修一配图 v2 · 来源与许可');
out.push('');
out.push(`生成时间：2026-12-14；由 \`build-license.mjs\` 从四批 manifest 汇总，共 ${total} 张。`);
out.push('');
out.push('收图口径：只收 MIT / ISC / Apache-2.0 / BSD / CC0 / PD / CC BY 4.0；CC BY-SA 与 CC BY-NC 一律不收。脚本自成的图记「自生成(无第三方素材)」，生成脚本与图同目录，可复跑。');
out.push('');
out.push('产品内署名位：状态页「素材与致谢」（数字由 `data/figures.js` 实时统计）。');
out.push('');

for (const r of rows) {
  out.push(`## ${r.label}（${r.items.length} 张）`);
  out.push('');
  out.push('| id | 标题 | 许可 | 署名要求 | 来源 URL | 备注 |');
  out.push('| --- | --- | --- | --- | --- | --- |');
  for (const it of r.items) {
    const url = (it.source_url || '').split(' | ').filter(Boolean);
    out.push(`| ${esc(it.id)} | ${esc(it.title)} | ${esc(it.license)} | ${esc(it.attribution)} | ${url.length ? url.map((u) => `<${esc(u)}>`).join('<br>') : '—'} | ${esc(it.source || '')}${it.note ? '；' + esc(it.note) : ''} |`);
  }
  out.push('');
}

out.push('## 产品致谢页要写的整句');
out.push('');
out.push('必修一配图除署名件外均由本地脚本生成：数学图由 SymPy 求值后经 matplotlib 绘制，化学结构式由 RDKit 绘制，实验装置与生物示意图以 Lucide 图标（ISC 许可）与基础矢量图元自行绘制；量筒（DBCLS，CC BY 4.0）、试管架（Ryan Kissinger / NIAID，公有领域）、容量瓶（Offnfopt，公有领域）三件取自 Wikimedia Commons，已按各自许可以上方式署名。国家中小学智慧教育平台（教育部主办）仅作外链引用，未复制其内容。');
out.push('');
out.push('## 生物批次说明');
out.push('');
out.push('Servier Medical Art 官方站点本轮只提供 PNG/PPTX 位图，无可内联的 SVG 矢量件；位图不得内嵌进 SVG（规格 v2 §2），故生物 12 张全部改用 Lucide 器材图标（ISC）+ 基础图元自绘细胞、红细胞、细胞器与分裂各期示意，署名记「自生成(无第三方素材)」。核查证据见 `bio\\assets\\来源.md`。');
out.push('');
out.push('## 未挂到页面的图（登记不等于已用）');
out.push('');
out.push('- `ch-fe2o3`（氧化铁）：必修一深化条目里铁与水蒸气的产物是 Fe₃O₄，不是 Fe₂O₃；挂上去会误导，故只登记不挂。');
out.push('- `ch-h2o2`（过氧化氢）：必修一深化条目没有以 H₂O₂ 为主体的条；保留备查。');
out.push('- `sx-trig-id`（同角三角函数基本关系）：与 `sx-trig-def`（单位圆定义）落在同一条深化条目上，一条只挂首图，故暂不挂。');
out.push('- `sx-seq` / `sx-deriv` / `sx-conic`（数列、导数、圆锥曲线）：属选择性必修，按「必修一以外不动」的纪律不落页面，图与脚本存收件箱备查。');
out.push('');
out.push('## 近似件说明');
out.push('');
out.push('实验装置里的铁架台、弹簧、酒精灯、三脚架、陶土网、坩埚、泥三角、导管、集气瓶、量筒、容量瓶、玻璃棒、水槽、点滴板、试管架等，若 Commons 无可用开放矢量件，则由脚本按教材图形自绘为线性近似件，逐件在 manifest 的 `note` 与下表登记；这些件只保证「能认出是什么」，不保证与具体厂牌同形。');
out.push('');

fs.writeFileSync(path.join(HERE, '来源与许可.md'), out.join('\n'), 'utf8');
console.log(`来源与许可.md 已生成：${total} 张`);