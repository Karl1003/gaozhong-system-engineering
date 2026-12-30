import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.join(here, '20261230-P200专题互通能力查询台.json');
const pkg = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const val = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : undefined;
};
const help = `P-200 专题互通能力查询台（只读快照）
用法：
  node lookup-p200-topic-interconnect.mjs --stats
  node lookup-p200-topic-interconnect.mjs --topic P-209
  node lookup-p200-topic-interconnect.mjs --route R12
  node lookup-p200-topic-interconnect.mjs --bus B6
  node lookup-p200-topic-interconnect.mjs --key questionId
  node lookup-p200-topic-interconnect.mjs --gaps P-209
  node lookup-p200-topic-interconnect.mjs --search 回炉
  node lookup-p200-topic-interconnect.mjs --help
说明：只读快照，不是各专题正式状态/验收。`;

const line = (s = '') => console.log(s);

if (has('--help') || args.length === 0) {
  line(help);
  process.exit(0);
}

if (has('--stats')) {
  const s = pkg.summary;
  line(`P-200 专题互通能力查询台 · ${pkg.generatedAt}`);
  line(`专题 ${s.topicsTotal} / 总线 ${s.busesTotal} / 路由 ${s.routesTotal} / 端到端 Ready ${s.routesEndToEndReady}/${s.routesTotal} / 六科 READY ${s.sixSubjectsReady}/${s.sixSubjectsTotal}`);
  line(`共用键 ${s.sharedKeysTotal} / 缺口记录 ${s.gapsTotal} / 缺失状态 ${s.liveStatesMissing.length} / 回执缺失 ${s.liveStateReceiptMissing.length}`);
  line('专题状态：');
  for (const t of pkg.topics) line(`  ${t.id} ${t.name} | ${t.status} | updatedAt=${t.stateUpdatedAt || '—'} | routes out=${t.outgoingRoutes.join(',') || '—'} in=${t.incomingRoutes.join(',') || '—'}`);
  line(`P-209：${pkg.p209.q6}；v8=${pkg.p209.v8.verdict} ${pkg.p209.v8.assertions}；19卡 draft=${pkg.p209.methodCards.draft}/verified=${pkg.p209.methodCards.verified}；设计稿 required-fix=${pkg.p209.patchDesign.requiredFixCount}`);
  process.exit(0);
}

if (has('--topic')) {
  const id = val('--topic');
  const t = pkg.topics.find((x) => x.id === id);
  if (!t) {
    console.error(`未找到专题：${id}`);
    process.exit(1);
  }
  line(`== ${t.id} ${t.name} ==`);
  line(`归属：${t.ownership}`);
  line(`状态：${t.status}；state.updatedAt=${t.stateUpdatedAt || '—'}；lastReceipt=${t.stateLastReceipt || '—'}（存在=${t.stateLastReceiptExists}）`);
  line(`角色：${t.role}`);
  line('提供：');
  for (const x of t.provides || []) line(`  - ${x}`);
  line('消费：');
  for (const x of t.consumes || []) line(`  - ${x}`);
  line('缺口：');
  for (const x of t.gaps || []) line(`  - ${x}`);
  line(`入路由：${t.incomingRoutes.join('、') || '无'}；出路由：${t.outgoingRoutes.join('、') || '无'}；关联键：${t.relatedKeys.join('、') || '—'}`);
  line(`关键产物：${(t.canonical || []).map((c) => c.path).join(' ; ')}`);
  if (t.id === 'P-209') {
    line(`P-209 状态：state.updatedAt=${pkg.p209.stateUpdatedAt}；lastReceipt=${pkg.p209.lastReceipt}（${pkg.p209.lastReceiptTitle}）`);
    line(`P-209 回执要点：multi-partial-v1=${pkg.p209.receiptFacts.multiPartialFixed}；五步/总纲v0.2=${pkg.p209.docs.outlineV02Exists}；v7 页面仍四段=${pkg.p209.receiptFacts.v7PageStillFourStages}；其余 140 题方法卡未做=${pkg.p209.receiptFacts.remaining140Cards}；本轮仍未写 v2-split 补丁代码`);
    line(`P-209 v8=${pkg.p209.v8.verdict} ${pkg.p209.v8.assertions} 断言/${pkg.p209.v8.questions} 题；方法卡 draft=${pkg.p209.methodCards.draft}/verified=${pkg.p209.methodCards.verified}（${pkg.p209.methodCards.schema}）`);
    line(`P-209 设计稿：${pkg.p209.patchDesign.path}；designOnly=${pkg.p209.patchDesign.designOnly}；required-fix=${pkg.p209.patchDesign.requiredFixCount}`);
    for (const f of pkg.p209.patchDesign.findings) line(`  [${f.severity}] ${f.id} ${f.title}`);
  }
  process.exit(0);
}

if (has('--route')) {
  const id = val('--route');
  const r = pkg.routes.find((x) => x.id === id);
  if (!r) {
    console.error(`未找到路由：${id}`);
    process.exit(1);
  }
  line(`== ${r.id} ${r.from} → ${(r.to || []).join('/')} ==`);
  line(`能力：${r.capability}`);
  line(`阶段：${r.stage}；端到端 Ready：${r.endToEndReady ? 'YES' : 'NO'}`);
  line('证据：');
  for (const x of r.evidence || []) line(`  - ${x}`);
  line('阻塞：');
  for (const x of r.blockers || []) line(`  - ${x}`);
  process.exit(0);
}

if (has('--bus')) {
  const id = val('--bus');
  const b = pkg.buses.find((x) => x.id === id);
  if (!b) {
    console.error(`未找到总线：${id}`);
    process.exit(1);
  }
  line(`== ${b.id} ${b.name} ==`);
  line(`链路：${b.path}`);
  line(`状态：${b.status}`);
  line('证据：');
  for (const x of b.evidence || []) line(`  - ${x}`);
  line('阻塞：');
  for (const x of b.blockers || []) line(`  - ${x}`);
  line(`下一步：${b.next}`);
  line(`相关路由：${(b.relatedRoutes || []).join('、') || '—'}`);
  process.exit(0);
}

if (has('--key')) {
  const key = val('--key');
  const k = pkg.sharedKeys.find((x) => x.key === key);
  if (!k) {
    console.error(`未找到共用键：${key}`);
    process.exit(1);
  }
  line(`== 共用键 ${k.key}：${k.meaning} ==`);
  line(`值：${k.values.join('、')}`);
  line(`生产：${k.producers.join('；')}`);
  line(`消费：${k.consumers.join('；')}`);
  line(`约束：${k.constraint}`);
  line(`证据：${k.evidence}`);
  process.exit(0);
}

if (has('--gaps')) {
  const topic = val('--gaps');
  const list = topic ? pkg.gaps.filter((g) => g.topic === topic) : pkg.gaps;
  if (list.length === 0) {
    console.error(`未找到缺口：${topic}`);
    process.exit(1);
  }
  line(`== 缺口清单${topic ? `（${topic}）` : ''} ${list.length} 条 ==`);
  for (const g of list) line(`- [${g.scope}] ${g.topic}${g.from ? `（${g.from}→${(g.to || []).join('/')}）` : ''}：${g.text}`);
  process.exit(0);
}

if (has('--search')) {
  const q = val('--search');
  if (!q) {
    console.error('--search 需要关键词');
    process.exit(1);
  }
  const hits = [];
  for (const t of pkg.topics) {
    const text = [t.id, t.name, t.role, ...(t.provides || []), ...(t.consumes || []), ...(t.gaps || [])].join(' ');
    if (text.includes(q)) hits.push(`[topic] ${t.id} ${t.name} :: ${t.role}`);
  }
  for (const r of pkg.routes) {
    const text = [r.id, r.from, ...(r.to || []), r.capability, r.stage, ...(r.blockers || [])].join(' ');
    if (text.includes(q)) hits.push(`[route] ${r.id} ${r.from}→${(r.to || []).join('/')} :: ${r.capability}`);
  }
  for (const b of pkg.buses) {
    const text = [b.id, b.name, b.path, b.status, b.next, ...(b.blockers || [])].join(' ');
    if (text.includes(q)) hits.push(`[bus] ${b.id} ${b.name} :: ${b.status}`);
  }
  for (const k of pkg.sharedKeys) {
    const text = [k.key, k.meaning, ...(k.values || []), ...(k.producers || []), ...(k.consumers || []), k.constraint].join(' ');
    if (text.includes(q)) hits.push(`[key] ${k.key} :: ${k.meaning} — ${k.constraint}`);
  }
  if (hits.length === 0) {
    console.error(`未找到匹配：${q}`);
    process.exit(1);
  }
  line(`== 搜索「${q}」${hits.length} 条 ==`);
  for (const h of hits) line(`- ${h}`);
  process.exit(0);
}

console.error(`未知参数：${args.join(' ')}\n\n${help}`);
process.exit(1);
