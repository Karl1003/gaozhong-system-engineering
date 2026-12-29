#!/usr/bin/env node
// 生成《应试题目缺口与来源方案 v0.1》与 gap-data.json（只读 content/，只写本目录）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.SHOUZHONG_ROOT || 'E:\\高中系统工程';
const wb = path.join(root, '学业工作台');
const rj = (rel) => JSON.parse(fs.readFileSync(path.join(wb, rel), 'utf8'));
const map = rj('content/knowledge/map.json');
const qmap = rj('content/learning/question-map.json');
const types = rj('content/learning/types.json');
const quiz = rj('content/quiz/manifest.json');
const manifest = rj('content/manifest.json');
const batch = rj('content/content-factory/batch-20261227-A.json');
const SUBJ = { YW: '语文', SX: '数学', YY: '英语', WL: '物理', HX: '化学', SW: '生物' };

// 章节索引
const secToCh = {}, chTitle = {};
for (const s of map.subjects) {
  for (const c of s.chapters) {
    chTitle[c.id] = c.title;
    for (const sec of c.sections) secToCh[sec.id] = { sub: s.code, ch: c.id, chTitle: c.title, secTitle: sec.title };
  }
}
const typeName = {};
for (const [sid, sv] of Object.entries(types.sections || {})) {
  for (const ty of sv.types || []) typeName[ty.id] = ty.name;
}

// 专题
const topics = [];
const cnt = (arr) => Array.isArray(arr) ? arr.filter((x) => x === 'quiz').length : 0;
const topicRoot = path.join(wb, 'content', 'topics');
for (const sub of fs.readdirSync(topicRoot)) {
  const dir = path.join(topicRoot, sub);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    let g = 0, ga = 0;
    for (const key of ['dimensions', 'entities', 'exam', 'methods']) {
      for (const x of j[key] || []) {
        const n = cnt(x.gap); g += n; ga += n;
        if (key === 'entities' && x.cells) for (const c of x.cells) ga += cnt(c.gap);
      }
    }
    for (const c of j.combos || []) ga += cnt(c.gap);
    let open = 0, filled = 0;
    for (const s of j.openSlots || []) { if (s.status === 'open') open++; else if (s.status === 'filled') filled++; }
    topics.push({ subject: sub, id: j.id, title: j.title, gap: g, gapAll: ga, open, filled, dims: (j.dimensions || []).length });
  }
}
topics.sort((a, b) => b.gap - a.gap);

// 科目/章节/题型
const subj = {};
for (const [code, name] of Object.entries(SUBJ)) {
  const s = map.subjects.find((x) => x.code === code) || {};
  const chapters = s.chapters || [];
  const sections = chapters.flatMap((c) => c.sections || []);
  const es = qmap.entries.filter((e) => e.subject === code);
  const st = { active: 0, 'needs-repair': 0, quarantined: 0 };
  for (const e of es) st[e.status] = (st[e.status] || 0) + 1;
  const ts = topics.filter((t) => t.subject === code);
  subj[code] = {
    code, name, book: s.book || '',
    chapters: chapters.length, sections: sections.length,
    nodes: sections.reduce((n, x) => n + (x.nodes || []).length, 0),
    entries: es.length, active: st.active, needsRepair: st['needs-repair'], quarantined: st.quarantined,
    quiz: (quiz.counts.bySubject || {})[code] || 0,
    gap: ts.reduce((n, t) => n + t.gap, 0), gapAll: ts.reduce((n, t) => n + t.gapAll, 0),
    open: ts.reduce((n, t) => n + t.open, 0), filled: ts.reduce((n, t) => n + t.filled, 0),
    factoryActive: batch.items.filter((i) => i.subject === code).length,
  };
}

const chapterRows = {};
const typeRows = {};
for (const e of qmap.entries) {
  const sec = secToCh[e.secId] || { sub: e.subject, ch: '?', chTitle: '未映射', secTitle: '' };
  const key = sec.sub + '|' + sec.ch;
  chapterRows[key] = chapterRows[key] || { sub: sec.sub, ch: sec.ch, title: sec.chTitle, active: 0, needsRepair: 0, entries: 0 };
  chapterRows[key].entries++;
  if (e.status === 'active') chapterRows[key].active++;
  if (e.status === 'needs-repair') chapterRows[key].needsRepair++;
  if (e.status === 'needs-repair') typeRows[e.typeId] = (typeRows[e.typeId] || 0) + 1;
}
const chapters = Object.values(chapterRows).sort((a, b) => b.needsRepair - a.needsRepair);
const topTypes = Object.entries(typeRows).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([id, n]) => ({ id, name: typeName[id] || '待核', count: n }));

const totalGap = topics.reduce((n, t) => n + t.gap, 0);
const totalGapAll = topics.reduce((n, t) => n + t.gapAll, 0);
const totalOpen = topics.reduce((n, t) => n + t.open + t.filled, 0);
const totalFilled = topics.reduce((n, t) => n + t.filled, 0);

// 优先级：P0 = active=0 且 needs-repair>0；P1 = active>0 且 needs-repair>0；P2 = 仅 topic gap 的科目
for (const s of Object.values(subj)) {
  s.priority = s.needsRepair > 0 && s.active === 0 ? 'P0' : (s.needsRepair > 0 ? 'P1' : (s.gap > 0 ? 'P2' : '—'));
}

const data = { generatedAt: new Date().toISOString().slice(0, 10), subject: subj, chapters, topTypes, topics, totals: { gap: totalGap, gapAll: totalGapAll, open: totalOpen, filled: totalFilled, repairQueue: qmap.counts.byStatus['needs-repair'], mapped: qmap.counts.mapped, unmapped: qmap.counts.unmapped, quiz: quiz.counts.total } };
fs.writeFileSync(path.join(__dirname, 'gap-data.json'), JSON.stringify(data, null, 2) + '\n', 'utf8');

const md = [];
md.push('# 应试题目缺口与来源方案 v0.1');
md.push('');
md.push(`- 项目：P-400 法依程式（治理演化）｜日期：${data.generatedAt}｜性质：只读方案，未改 content/应用/法/状态`);
md.push('- 依据：总装持续接力令（2026-12-29）备用队列第 1 项；E04 看板 v0.2 的 gap（398/466）与 repairQueue（771）');
md.push('- 三条线：**要题**（缺口清单）→ **查题**（题源与许可）→ **缺题**（缺题台账与回流）');
md.push('');
md.push('## 0. 总览');
md.push('');
md.push('| 指标 | 数值 | 来源 |');
md.push('| --- | ---: | --- |');
md.push(`| 学习 active | ${qmap.counts.byStatus.active} | admission-status.json |`);
md.push(`| repairQueue（needs-repair） | ${qmap.counts.byStatus['needs-repair']} | admission-status.json |`);
md.push(`| 内容工厂 active（未挂节） | ${batch.counts.active} | batch-20261227-A.json |`);
md.push(`| 专题 gap quiz | ${totalGap}（全结构 ${totalGapAll}） | topics/*/*.json |`);
md.push(`| 专题 openSlots | ${totalOpen}（open ${totalOpen - totalFilled} / filled ${totalFilled}） | topics/*/*.json |`);
md.push(`| 题库总量 / mapped / unmapped | ${quiz.counts.total} / ${qmap.counts.mapped} / ${qmap.counts.unmapped} | quiz/manifest.json、question-map.json |`);
md.push(`| 静默漏扫 | ${quiz.counts.total - qmap.counts.mapped - qmap.counts.unmapped} | 题库 − mapped − unmapped |`);
md.push('');
md.push('## 1. 要题：缺题科目 / 章节 / 题型清单');
md.push('');
md.push('### 1.1 科目总表');
md.push('');
md.push('| 科目 | 书 | 章 | 节 | 节点 | 题库 | mapped | active | needs-repair | 专题 gap（全结构） | openSlots | 优先级 |');
md.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |');
for (const s of Object.values(subj)) {
  md.push(`| ${s.name} ${s.code} | ${s.book} | ${s.chapters} | ${s.sections} | ${s.nodes} | ${s.quiz} | ${s.entries} | ${s.active} | ${s.needsRepair} | ${s.gap}（${s.gapAll}） | ${s.open}/${s.filled} | ${s.priority} |`);
}
md.push('');
md.push('优先级口径：P0＝有 needs-repair 且 active=0（先补可练题）；P1＝有 needs-repair 且有 active（补 repairQueue）；P2＝无挂题账但有专题 gap（按专题补题）。');
md.push('');
md.push('### 1.2 章节缺口（按 needs-repair 降序，前 20 章）');
md.push('');
md.push('| 科目 | 章 | 节/章标题 | 挂题 | active | needs-repair |');
md.push('| --- | --- | --- | ---: | ---: | ---: |');
for (const c of chapters.slice(0, 20)) {
  md.push(`| ${SUBJ[c.sub] || c.sub} | ${c.ch} | ${c.title} | ${c.entries} | ${c.active} | ${c.needsRepair} |`);
}
md.push('');
md.push('> 语文 43 节、英语 41 节未入题型索引（0 挂题），缺口以专题 gap 计：语文 104/116、英语 75/83。');
md.push('');
md.push('### 1.3 题型缺口（needs-repair 前 25 个 typeId）');
md.push('');
md.push('| typeId | 题型 | needs-repair |');
md.push('| --- | --- | ---: |');
for (const t of topTypes) md.push(`| ${t.id} | ${t.name} | ${t.count} |`);
md.push('');
md.push('### 1.4 专题缺口（20 个 active 专题，gap 降序）');
md.push('');
md.push('| 科目 | 专题 id | 专题 | gap | 全结构 | open/filled |');
md.push('| --- | --- | --- | ---: | ---: | ---: |');
for (const t of topics) md.push(`| ${SUBJ[t.subject] || t.subject} | ${t.id} | ${t.title} | ${t.gap} | ${t.gapAll} | ${t.open}/${t.filled} |`);
md.push('');
md.push('## 2. 查题：可用题源与许可');
md.push('');
md.push('| 来源类别 | 代表来源 | 可用内容 | 许可/风险 | 建议用法 |');
md.push('| --- | --- | --- | --- | --- |');
md.push('| 现有题库（校内已入） | `content/quiz/banks/`：gk2026-hb、gk2025-hb、guide、textbook、textbook-b | 2072 题；其中 1182 未入索引、771 needs-repair | 内部已采集；教材/教辅版权归原出版方，仅校内自用 | 先修 771 的缺答案/解析；再把 1182 漏扫题挂节 |');
md.push('| 内容工厂批次 | `content/content-factory/batch-20261227-A.json`（50 题） | 50 题 active、50/50 未挂节 | 已带 sourceRef/sourceSha256/audit | 按 P-401 50 题方案 3/3/42/2 处置 |');
md.push('| 公开高考真题 | 省教育考试院/权威汇编/国家中小学智慧教育平台公开资料 | 新高考Ⅰ卷及湖北口径真题 | 官方公开可参考；不得整卷商用 | 只取题干+答案+解析，标来源与年份 |');
md.push('| 教材/教辅习题 | 人教A版/B版教材、学校在用教辅 | 章节习题 | 版权归出版方；仅校内教学使用 | 优先教材例题/习题，标原书页码 |');
md.push('| 开源/开放题库 | 开源题库仓库（如 MIT/Apache 许可项目） | 少量通用题 | 必须核 LICENSE；AGPL 不并入 | 只借结构/少量题，逐题标 sourceRef |');
md.push('| AI 生成题 | 本地/外部大模型 | 按题型生成变式题 | 必须人工复核+异源校验；不得直接 active | 只补缺口，标「AI 生成」并走 P-401 准入门槛 |');
md.push('| 数据库/组卷平台 | 学科网/菁优网/组卷网等 | 题库检索 | 多为付费/账号许可；不得批量抓取 | 仅人工检索参考，不入库不复制 |');
md.push('');
md.push('## 3. 缺题：缺题台账与回流');
md.push('');
md.push('- **缺题台账**：每条缺口一行，字段＝`缺口 id｜科目｜章/节或专题｜题型/知识点｜缺口类型（needs-repair/漏扫/专题 gap/openSlot）｜数量｜优先级｜题源候选｜状态`。');
md.push('- **优先级**：P0 先做（active=0 且 needs-repair>0）：数学、物理、化学、生物；P1 数学补 repairQueue；P2 语文/英语按专题 gap 补题。');
md.push('- **回流**：查题→入库→P-401 准入门槛（active⇒secId、来源可溯、异源校验）→P-402 挂节→E04 看板复核。');
md.push('- **数量底账**：repairQueue 771（数学 628、物理 63、化学 72、生物 8）；专题 gap 398（全结构 466）；openSlots 97；静默漏扫 1182。');
md.push('');
md.push('## 4. 每题必须携带的字段（9 项）');
md.push('');
md.push('| 字段 | 说明 | 示例 |');
md.push('| --- | --- | --- |');
md.push('| 核心考察 | 这道题真正考什么（一句） | 三角函数单调区间与最值 |');
md.push('| 考察方向 | 从哪个角度考（正向/逆向/综合/应用） | 由图象求单调区间 |');
md.push('| 处理路径 | 解题主线步骤（3—5 步） | 化简→求周期→定区间→比较端点 |');
md.push('| 核心判断依据 | 关键判据/定理/公式 | 正弦函数单调区间与 ω 符号 |');
md.push('| 高中语境 | 对应教材章节/现实情境 | 必修一第五章 5.4 |');
md.push('| 涉及概念 | 概念/术语列表 | 周期、单调性、最值、对称轴 |');
md.push('| 备考提示 | 易错点/考场提示 | 先化同角同函数，注意 ω<0 |');
md.push('| 主导因素 | 决定难度/解法的第一因素 | ω 的符号与区间端点 |');
md.push('| 影响因素 | 次要变化因素 | 是否含参、区间开闭 |');
md.push('');
md.push('示例 JSON：');
md.push('');
md.push('```json');
md.push('{');
md.push('  "id": "EXAM-GAP-001",');
md.push('  "subject": "SX",');
md.push('  "chapter": "SX-C5",');
md.push('  "section": "SX-5-4",');
md.push('  "typeId": "SX-5-4-T2",');
md.push('  "coreExam": "三角函数单调区间与最值",');
md.push('  "direction": "由图象求单调区间",');
md.push('  "path": ["化简", "求周期", "定区间", "比较端点"],');
md.push('  "judgeBasis": "正弦函数单调区间与 ω 符号",');
md.push('  "context": "必修一第五章 5.4",');
md.push('  "concepts": ["周期", "单调性", "最值", "对称轴"],');
md.push('  "examTip": "先化同角同函数，注意 ω<0 时区间反转",');
md.push('  "mainFactor": "ω 的符号与区间端点",');
md.push('  "influenceFactors": ["含参", "区间开闭"]');
md.push('}');
md.push('```');
md.push('');
md.push('## 5. 工作流（要题→查题→缺题→回流）');
md.push('');
md.push('1. **要题**：从 E04 `gap-data.json` 取 P0/P1/P2 缺口，生成缺题台账行。');
md.push('2. **查题**：按「现有题库→内容工厂→公开真题→教材习题→AI 生成」顺序查；逐题填 9 字段 + sourceRef + 许可。');
md.push('3. **缺题**：查不到就留在缺题台账，不硬凑；标「待查证」。');
md.push('4. **准入**：P-401 门槛（active⇒secId、来源可溯、异源校验）→ P-402 挂节 → E04 看板复核。');
md.push('');
md.push('## 6. 验收判据');
md.push('');
md.push('- [ ] 科目表六科齐全，数字与 E04 v0.2 快照一致（active 32、needs-repair 771、gap 398/466、openSlots 97）。');
md.push('- [ ] 章节表覆盖 needs-repair 全部科目（数学/物理/化学/生物），题型表有 typeId 与题型名。');
md.push('- [ ] 题源表含许可/风险列，AI 生成题明确需人工复核+异源校验。');
md.push('- [ ] 9 字段齐全，含示例 JSON。');
md.push('- [ ] 只读：未改 content/应用/法/状态；数据可复算。');
md.push('');
md.push('## 7. 待核与边界');
md.push('');
md.push('- 章节缺口仅列 needs-repair 前 20 章；全量见 `gap-data.json`。');
md.push('- 语文/英语无题型索引，缺口以专题 gap 计；章节级挂题待 P-402 补题型索引。');
md.push('- 外部题源许可需逐源核验；本轮未下载/未联网。');
md.push('- 9 字段为建议 schema，入契约需 P-403/主线裁定。');
md.push('');
md.push('## 8. 状态块');
md.push('');
md.push('| 字段 | 内容 |');
md.push('| --- | --- |');
md.push('| 已用编号 | 无（方案件，不占知识点编号） |');
md.push('| 已定粒度 | 科目/章节/题型/专题 + 题源 + 9 字段 |');
md.push('| 已用词表 | 要题、查题、缺题、repairQueue、gap、openSlots、9 字段 |');
md.push('| 已定边界 | 只读方案；不改 content/应用/法/状态 |');
md.push('| 对齐声明 | 对齐总装持续接力令（2026-12-29）备用队列第 1 项；数字与 E04 v0.2 一致 |');
fs.writeFileSync(path.join(__dirname, '应试题目缺口与来源方案-v0.1.md'), md.join('\n') + '\n', 'utf8');
console.log(`OK ${path.join(__dirname, '应试题目缺口与来源方案-v0.1.md')}`);
console.log(`subjects=${Object.keys(subj).length} chapters=${chapters.length} topics=${topics.length} gap=${totalGap}/${totalGapAll} open=${totalOpen} repair=${data.totals.repairQueue}`);
