import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectSystem = path.resolve(here, '../../../../..');
const appRoot = path.resolve(projectSystem, '../..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readText = (p) => fs.readFileSync(p, 'utf8');

const mapSrc = readText(path.join(appRoot, '应用/data/map.js'));
const mapCtx = { window: {} };
vm.createContext(mapCtx);
vm.runInContext(mapSrc, mapCtx);
const MAP = mapCtx.window.WB_MAP;

const v11 = readJson(path.join(projectSystem, '回执/P-205/unitId-targetId-map.v1.1.json'));
const nine = readJson(path.join(projectSystem, '回执/P-209/六科九面样板数据-v0.1.json'));
const qEntries = readJson(path.join(appRoot, 'content/learning/question-map.json')).entries;
const sectionLabs = readJson(path.join(appRoot, 'content/learning/section-labs.json')).links || [];
const nodeCard = readJson(path.join(appRoot, 'content/learning/node-card.json'));

const SOLO_SAMPLE = {
  'SX-4-4': ['回执/P-212/数学学习节样板-SX-4-4.md', '回执/P-212/check-math-sample.mjs'],
  'WL-3-4': ['回执/P-214/物理学习节样板-WL-3-4.md', '回执/P-214/check-physics-sample.mjs']
};
const CORE_SAMPLE = '回执/P-210/20261229-第二波四科学习节样板.md';

const CONF = [
  { sec: 'YW-1-1', code: 'YW', name: '语文', proj: 'P-211', finding: 'A-01' },
  { sec: 'YY-0-2', code: 'YY', name: '英语', proj: 'P-213', finding: 'A-01' },
  { sec: 'SX-4-4', code: 'SX', name: '数学', proj: 'P-212', finding: 'B 组 G-01—G-08' },
  { sec: 'WL-3-4', code: 'WL', name: '物理', proj: 'P-214', finding: 'B 组 G-01—G-08' },
  { sec: 'HX-1-2', code: 'HX', name: '化学', proj: 'P-215', finding: 'C-01' },
  { sec: 'SW-1-2', code: 'SW', name: '生物', proj: 'P-216', finding: 'C-01' }
];

const esc = (s) => String(s ?? '').replace(/\|/g, '／').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();

function findSection(id) {
  for (const sub of MAP.subjects) {
    for (const ch of sub.chapters || []) {
      for (const sec of ch.sections || []) {
        if (sec.id === id) return { sub, ch, sec };
      }
    }
  }
  return null;
}

for (const c of CONF) {
  const st = readJson(path.join(projectSystem, `状态/${c.proj}.json`));
  const receiptRel = st.lastReceipt;
  const p209 = nine.subjects.find((s) => s.sectionId === c.sec);
  const { sub, ch, sec } = findSection(c.sec);
  const links = v11.links.filter((r) => r.unitId === c.sec);
  const vgaps = (v11.gaps || []).filter((g) => g.unitId === c.sec);
  const qs = qEntries.filter((x) => x.secId === c.sec);
  const byStatus = {};
  const typeMap = {};
  for (const q of qs) {
    byStatus[q.status] = (byStatus[q.status] || 0) + 1;
    typeMap[q.typeId] = typeMap[q.typeId] || { active: 0, needsRepair: 0 };
    if (q.status === 'active') typeMap[q.typeId].active += 1;
    if (q.status === 'needs-repair') typeMap[q.typeId].needsRepair += 1;
  }
  const labs = sectionLabs.filter((x) => x.secId === c.sec).map((x) => x.labId);
  const nc = nodeCard.sections?.[c.sec]?.nodes;
  const ncCount = nc && typeof nc === 'object' ? Object.keys(nc).length : 0;
  const stats = p209.sectionStats;
  const typeDefined = !!stats.types?.defined;
  const statStr = Object.entries(byStatus).map(([k, v]) => `${k} ${v}`).join(' / ') || '0 条';
  const scopeHas = c.sec === 'SX-4-4' || c.sec === 'WL-3-4';

  const L = [];
  L.push(`# 学习节运行卡（草案 v0.1）· ${c.name} ${c.sec}「${esc(sec.title)}」`);
  L.push('');
  L.push(`- 草案性质：P-200 冻结期补齐草案（2026-12-30），按 \`盘点/项目体系/回执/P-210/边界与接口冻结.md\` §4「学习节运行卡 v1」起草；**不是正式交付**，待 ${c.proj} 下一棒确认后落回 \`回执/${c.proj}/\` 并过 P-210 验收。`);
  L.push(`- 对应首轮复核差异：${c.finding}（六科 0/6 达到 §4 要求）`);
  L.push(`- 数据来源：\`${receiptRel}\`、P-205 正式 v1.1 映射、P-209 九面数据、应用/内容只读数据；无证据字段标 \`待补\`/\`未提供\`，不编造。`);
  L.push('');
  L.push('## 标识');
  L.push('');
  L.push('| 字段 | 值 |');
  L.push('| --- | --- |');
  L.push('| schema | shouzhong/learning-run-card/v1 |');
  L.push(`| subject | ${c.code} |`);
  L.push(`| sectionId | ${c.sec} |`);
  L.push(`| title | ${esc(sec.title)} |`);
  L.push(`| book | ${esc(sub.book || '待补')}（map.js subject.book）/ ${esc(p209.book)}（P-209 book） |`);
  L.push(`| unit | ${esc(ch.title)}（map.js 章节 id ${ch.id}） |`);
  L.push(`| runner | ${c.proj} ${c.name}学习运行 |`);
  L.push(`| cardStatus | 草案 v0.1（待 ${c.proj} 下一棒确认并落回 \`回执/${c.proj}/\`） |`);
  L.push('');
  L.push('## nodes');
  L.push('');
  if ((sec.nodes || []).length === 0) {
    L.push('| # | 节点 |');
    L.push('| --- | --- |');
    L.push(`| — | 无（map.js nodes=[]，空数组；node-card 节点数 ${ncCount}；待补归 P-402/P-206） |`);
    L.push('');
    L.push(`- 说明：\`应用/data/map.js\` 该节 \`nodes.length=0\`，\`content/learning/node-card.json\` 该节节点数 ${ncCount}；空数组是实测事实，非缺字段。`);
  } else {
    L.push('| # | 节点（map.js `nodes[].k` 原文） |');
    L.push('| --- | --- |');
    sec.nodes.forEach((n, i) => L.push(`| ${i + 1} | ${esc(n.k)} |`));
    L.push('');
    L.push(`- 说明：共 ${sec.nodes.length} 个节点，照录 \`应用/data/map.js\`（章节 ${ch.id} / 节 ${c.sec}）；node-card 该节节点数 ${ncCount}。`);
  }
  L.push('');
  L.push('## types');
  L.push('');
  if (!typeDefined) {
    L.push('| typeId | name | active | needsRepair |');
    L.push('| --- | --- | --- | --- |');
    L.push('| 未定义（待补） | 待补 | 待补 | 待补 |');
    L.push('');
    L.push(`- 说明：\`content/learning/types.json\` 无 ${c.sec} 题型定义（P-209 sectionStats.types.defined=false、count=0；gaps ${c.sec}-G02）；本卡 \`types=[]\`，不编造题型；归 P-206 / P-402。question-map 该节 ${qs.length} 条。`);
  } else {
    L.push('| typeId | name | active | needsRepair |');
    L.push('| --- | --- | --- | --- |');
    for (const nm of stats.types.names) {
      const [tid, ...rest] = nm.split(' ');
      const cnt = typeMap[tid] || { active: 0, needsRepair: 0 };
      L.push(`| ${tid} | ${esc(rest.join(' '))} | ${cnt.active} | ${cnt.needsRepair} |`);
    }
    L.push('');
    L.push(`- 说明：题型名取自 P-209 \`sectionStats.types.names\`；active/needsRepair 按 \`content/learning/question-map.json\` entries（secId=${c.sec}，共 ${qs.length} 条：${esc(statStr)}）逐 typeId 统计。`);
  }
  L.push('');
  L.push('## links');
  L.push('');
  L.push('| # | targetType | targetId | params | status | owner | evidence |');
  L.push('| --- | --- | --- | --- | --- | --- | --- |');
  links.forEach((r, i) => {
    const tid = r.targetId === null || r.targetId === undefined ? 'null' : String(r.targetId);
    L.push(`| ${i + 1} | ${r.targetType} | ${esc(tid)} | ${esc(JSON.stringify(r.params || {}))} | ${r.status} | ${esc(r.owner)} | ${esc(r.evidence)} |`);
  });
  const dist = { 可用: 0, 待修: 0, 待接: 0, 无配套: 0 };
  for (const r of links) dist[r.status] += 1;
  L.push('');
  L.push(`- 说明：共 ${links.length} 条＝可用 ${dist.可用}/待修 ${dist.待修}/待接 ${dist.待接}/无配套 ${dist.无配套}，逐条照录 \`盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json\`（unitId=${c.sec}）；status 仅用冻结 §4 四值；owner/evidence 为该映射原文。`);
  L.push('');
  L.push('## evidence');
  L.push('');
  L.push('| 字段 | 值 |');
  L.push('| --- | --- |');
  const modeReason =
    qs.length === 0
      ? `none（question-map 该节 0 条，无可用客观题）`
      : c.sec === 'SX-4-4'
        ? `none（question-map 该节 active 29 条均为教材主观题、自评不计掌握；P-203 25 道客观候选中立验收前不标 auto）`
        : `none（question-map 该节 ${qs.length} 条全部 needs-repair，无可用客观题）`;
  L.push(`| objective.mode | ${esc(modeReason)} |`);
  const sampleReason =
    c.sec === 'SX-4-4'
      ? `[]（P-203 25 道候选待独立验收、未合入；教材题 TEXTBOOK-SX-57 为 active 主观题，不做客观样本）`
      : c.sec === 'WL-3-4'
        ? `[]（7 条教材题全 needs-repair，无可用样本）`
        : `[]（九面样例题 ${esc(p209.questionId)} 位于隔离区未准入，不入 sampleIds）`;
  L.push(`| objective.sampleIds | ${esc(sampleReason)} |`);
  L.push(`| self | 未提供（待补：本棒无自评证据；自评不计掌握红线，见冻结 §3） |`);
  L.push('');
  L.push('## gaps');
  L.push('');
  L.push('| id | item | owner | impact | nextCheck |');
  L.push('| --- | --- | --- | --- | --- |');
  vgaps.forEach((g, i) => {
    L.push(`| MAP-${String(i + 1).padStart(2, '0')} | ${esc(g.item)} | ${esc(g.owner)} | ${esc(g.impact)} | ${esc(g.nextCheck)} |`);
  });
  for (const g of p209.gaps || []) {
    L.push(`| ${esc(g.id)} | [${esc(g.kind)}] ${esc(g.detail)} | ${esc(g.returnTo)} | 待补（P-209 gaps 未给独立 impact 字段） | 待补（P-209 gaps 未给 nextCheck，待 owner 回执后定义） |`);
  }
  L.push('');
  L.push(`- 说明：MAP-nn 取自 P-205 正式 v1.1 \`gaps\`（unitId=${c.sec}，${vgaps.length} 条）；其余取自 P-209 \`subjects[${c.sec}].gaps\`（${(p209.gaps || []).length} 条）。P-209 gaps 原字段只有 kind/detail/returnTo，本卡将 detail 放入 item、returnTo 放入 owner，impact/nextCheck 显式标待补。`);
  L.push('');
  L.push('## 运行路径');
  L.push('');
  L.push('| 步骤 | 提供方 | 本样板是否已核 | 说明 |');
  L.push('| --- | --- | --- | --- |');
  L.push(`| 总览今日 | P-201（todayPlan 唯一源） | 否（未实跑） | ${scopeHas ? '阶段包 scope 含本节' : '阶段包 scope 仅 SX-4-4/WL-3-4，本节未入排程（P-208）'}；todayPlan 实跑未核 |`);
  L.push(`| 学习节 | P-202 | 否（未实跑；节定位已只读核对） | \`subject=${c.code}\` + \`sectionId=${c.sec}\`；map.js 节存在（${sec.file}） |`);
  L.push(`| 跟课学/练习 | P-202 / P-203 | 否（未实跑） | question-map：${esc(statStr)}；objective.mode=none |`);
  L.push(`| 收口 | P-202 | 否（未实跑） | 收口逻辑归 P-202，本棒只读未核 |`);
  L.push(`| 证据回写 | P-203（客观/自评分开） | 否（未实跑） | 客观证据无可用样本；自评不计掌握 |`);
  L.push(`| 次日变化 | P-204（回炉）/ P-201（deferred） | 否（未实跑） | dueQueue 与 todayPlan.deferred 未核 |`);
  L.push('');
  L.push('## sourceRefs');
  L.push('');
  const refs = [
    [`盘点/项目体系/状态/${c.proj}.json`, '项目状态与 lastReceipt'],
    [`盘点/项目体系/${receiptRel}`, `${c.proj} 首棒回执`],
    ['盘点/项目体系/回执/P-210/边界与接口冻结.md', '§4 运行卡 v1 字段（L52-L84）'],
    [`盘点/项目体系/回执/P-205/unitId-targetId-map.v1.1.json`, `links/gaps（unitId=${c.sec}）`],
    [`盘点/项目体系/回执/P-209/六科九面样板数据-v0.1.json`, `subjects[${c.sec}]（九面、sectionStats、gaps）`],
    ['应用/data/map.js', `节 ${c.sec}（书/章/标题/nodes）`],
    ['content/learning/question-map.json', `secId=${c.sec}（${qs.length} 条）`],
    ['content/learning/section-labs.json', `secId=${c.sec}（${labs.length} 条）`],
    ['content/learning/node-card.json', `sections[${c.sec}]（节点数 ${ncCount}）`],
    ['应用/data/resources.js', 'resources 链接目标实体'],
    ['content/indexes/tool-index.json', 'tool 链接目标实体'],
    ['应用/data/labs.js', '实验卡实体（WL-06/HX-LAB/SW-01）'],
    ['盘点/项目体系/回执/P-210/20261229-P210-六科样板对账表.md', '六科对账表（旧口径 50，待切 v1.1）']
  ];
  if (SOLO_SAMPLE[c.sec]) for (const p of SOLO_SAMPLE[c.sec]) refs.push([`盘点/项目体系/${p}`, `${c.proj} 首棒交付`]);
  else refs.push([`盘点/项目体系/${CORE_SAMPLE}`, '四科共享样板（本卡补齐其缺的 §4 字段）']);
  for (const [p, note] of refs) L.push(`- \`${p}\`｜${note}`);
  L.push('');
  L.push('## 待补清单');
  L.push('');
  L.push('| # | 字段 | 现状 | 归谁 | 解除条件 |');
  L.push('| --- | --- | --- | --- | --- |');
  const todos = [
    ['evidence.self', '未提供（本棒无自评证据）', c.proj, '下一棒运行卡如实填 self 字段；自评不计掌握'],
    ['运行路径六步', '均标「否（未实跑）」', 'P-201/P-202/P-203/P-204/P-208', '有实跑证据后逐步改「已核」并列证据'],
    ['gaps（P-209 来源行）impact/nextCheck', '待补（P-209 gaps 未给）', 'P-206/P-402/P-400（各 gap owner）', 'owner 回执后补两列']
  ];
  if (!typeDefined) {
    todos.push(['types', '待补：types.json 无该节题型定义', 'P-206 / P-402', '题型定义入库后按 typeId 填 counts']);
    todos.push(['客观题/题型内容', `question-map 该节 0 条；隔离区样例题 ${p209.questionId} 未准入`, 'P-402 / P-401 / P-400 / P-206', '补题并准入；隔离区题经 P-400 裁定']);
  }
  if (c.sec === 'SX-4-4') {
    todos.push(['evidence.objective.sampleIds', 'P-203 25 道候选待独立验收，question-map 无 reviewStatus 字段可验', 'P-203 / P-200 验收线', '独立解 5/5＋抽/全解后合入 active 并落 id']);
    todos.push(['links 待修/待接解除', 'graph/formula 待修（P-301/P-303）、#explog 待接（P-301 R-06/P-315）', 'P-301 / P-303 / P-315', '参数透传与工具登记落地后复跑映射校验']);
  }
  if (c.sec === 'WL-3-4') {
    todos.push(['nodes', 'map.js nodes=[]、node-card 为空（实测事实，非缺字段）', 'P-402 / P-206', '节点与节点卡补齐']);
    todos.push(['九面 2 面 gap', '「处理路径」「核心判断依据」缺（7 题无答案解析）', 'P-402 / P-401', '补答案/解析并准入后重核九面']);
  }
  if (c.sec === 'HX-1-2') {
    todos.push(['node-card 3 节点无卡', '电离方程式、自由移动的离子、原子守恒与电荷守恒（P-209 HX-1-2-G04）', 'P-206 / P-402', '节点卡补齐']);
  }
  if (c.sec === 'SW-1-2') {
    todos.push(['nodes / 节点卡', 'map.js nodes=[]、node-card 空（实测事实）', 'P-402 / P-206', '节点与节点卡补齐']);
    todos.push(['SW-01.lab.related', '仅 compare-cell，无 prokcell 入口（P-314）', 'P-314', '补「原核细胞模型」入口或经 lab-model 带 hash']);
  }
  todos.push(['cardStatus', '草案 v0.1，未落回正式回执目录', c.proj, `确认后写入 \`回执/${c.proj}/\`，符合冻结 §4 位置与 ≤3 主文件限制`]);
  todos.forEach((t, i) => L.push(`| ${i + 1} | ${esc(t[0])} | ${esc(t[1])} | ${esc(t[2])} | ${esc(t[3])} |`));
  L.push('');

  const out = path.join(here, `${c.sec}-学习节运行卡.md`);
  fs.writeFileSync(out, L.join('\n'), 'utf8');
  console.log('wrote', out);
}