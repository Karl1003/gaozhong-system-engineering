// 深度检查（只读）：抽句切分伪影（按「、」拆开/括号截断）、知识点名异常、示例是否真示例、步骤起首词分布、index.html 页内计数。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url));
const EXAM_DIR = 'E:/高中系统工程/学业工作台/content/knowledge/exam-structured';
const V2 = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/prototype/v2';
const a = JSON.parse(fs.readFileSync(path.join(D, 'audit-raw.json'), 'utf8'));
const raw = {};
for (const f of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
  for (const r of JSON.parse(fs.readFileSync(path.join(EXAM_DIR, f + '.json'), 'utf8')).records) raw[r.id] = r;
}
const rec = Object.fromEntries(a.records.map((r) => [r.id, r]));

const bal = (s) => { const pairs = [['（', '）'], ['(', ')'], ['[', ']'], ['「', '」'], ['“', '”'], ['《', '》']]; return pairs.every(([l, r]) => (s.split(l).length === s.split(r).length)); };
const SPLIT_PROOF = [];
const SPLIT_DROP = [];
for (const id of Object.keys(raw)) {
  const r = raw[id]; const f = r.fields || {}; const orig = String((r.original && r.original.gaokao) || '');
  for (const [key, label] of [['steps', '步骤'], ['pitfalls', '易错'], ['angles', '题面'], ['motherQuestions', '母题'], ['examples', '示例']]) {
    const items = (f[key] || []).map((x) => x.text);
    for (let i = 0; i + 1 < items.length; i++) {
      const pair = items[i] + '、' + items[i + 1];
      if (items[i].length <= 24 && orig.includes(pair)) SPLIT_PROOF.push({ id, subject: r.subject, name: r.name, field: label, a: items[i], b: items[i + 1] });
    }
    // 掉落检测：orig 中 item[i] 之后 24 字窗口里出现 item[i+1] 且中间有 、 分隔 → 说明中间还有被丢弃的项
    for (let i = 0; i + 1 < items.length; i++) {
      const p = orig.indexOf(items[i]);
      if (p < 0 || items[i].length > 24) continue;
      const win = orig.slice(p, p + items[i].length + 26);
      const tail = win.slice(items[i].length);
      if (tail.includes(items[i + 1]) && tail.startsWith('、')) {
        const mid = tail.slice(1, tail.indexOf(items[i + 1]));
        if (mid.length > 0) SPLIT_DROP.push({ id, subject: r.subject, name: r.name, field: label, a: items[i], dropped: mid, b: items[i + 1] });
      }
    }
  }
}
const unbalItems = [];
for (const id of Object.keys(raw)) {
  const r = raw[id]; const f = r.fields || {};
  for (const [key, label] of [['steps', '步骤'], ['pitfalls', '易错'], ['angles', '题面'], ['motherQuestions', '母题'], ['examples', '示例']]) {
    for (const x of (f[key] || [])) if (!bal(x.text)) unbalItems.push({ id, subject: r.subject, name: r.name, field: label, text: x.text });
  }
}
const namesAnomaly = a.records.filter((r) => [...r.name].length >= 7 || /不|按照|愿望|什么|是否|一成不变|的/.test(r.name) && [...r.name].length >= 6).map((r) => ({ id: r.id, subject: r.subject, name: r.name, len: [...r.name].length }));
const allNames = a.records.map((r) => r.name);
const nameLenDist = { min: Math.min(...allNames.map((n) => [...n].length)), max: Math.max(...allNames.map((n) => [...n].length)), ge7: allNames.filter((n) => [...n].length >= 7).length };

const exCarrier = [];
for (const r of a.records) {
  const ex = r.examples; if (!ex.length) continue;
  if (ex.every((x) => /为载体|题型为|题干如|题干为|题干给|固定为|常在|常见于|多在|卷面写|常以|以「/.test(x))) exCarrier.push({ id: r.id, subject: r.subject, name: r.name, ex });
}
const stepHead = {};
for (const r of a.records) for (const s of r.path) { const h = s.slice(0, 2); stepHead[h] = (stepHead[h] || 0) + 1; }
const stepHeads = Object.entries(stepHead).sort((x, y) => y[1] - x[1]).slice(0, 25);
const warnStep = a.records.filter((r) => r.path.some((s) => /^(注意|不要|别|不|即|且|另|同时|并|再)/.test(s)));
const notActionStep = a.records.filter((r) => r.path.some((s) => /^(注意|不要|不延|别|即|且)/.test(s) || /(注意|不要忘记|切记)/.test(s) && [...s].length <= 14)).map((r) => ({ id: r.id, subject: r.subject, name: r.name, steps: r.path }));

// index.html 计数
const html = fs.readFileSync(path.join(V2, 'index.html'), 'utf8');
const cnt = (re) => (html.match(re) || []).length;
const htmlCounts = {
  bytes: Buffer.byteLength(html, 'utf8'),
  dataEssenceAttr: cnt(/data-essence="1"/g),
  dataEssenceAny: cnt(/data-essence=/g),
  curatedAttr: cnt(/data-path-source="curated"/g),
  stepsAttr: cnt(/data-path-source="steps"/g),
  noExampleNote: cnt(/原卡未给示例/g),
  essenceTextNodes: cnt(/本质就抓这条链/g),
  oneActionNodes: cnt(/本质就抓这一个动作/g),
  teacherCards: cnt(/老师讲透/g),
};
const res = {
  splitProof: SPLIT_PROOF, splitDrop: SPLIT_DROP, splitProofUniqueIds: [...new Set(SPLIT_PROOF.map((x) => x.id))].length,
  splitDropUniqueIds: [...new Set(SPLIT_DROP.map((x) => x.id))].length,
  splitAllIds: [...new Set([...SPLIT_PROOF, ...SPLIT_DROP].map((x) => x.id))],
  unbalItems, namesAnomaly, nameLenDist, exCarrierCount: exCarrier.length, exCarrier: exCarrier.slice(0, 40),
  stepHeads, warnStepCount: warnStep.length, notActionStep: notActionStep.slice(0, 30), htmlCounts
};
fs.writeFileSync(path.join(D, 'audit-deep.json'), JSON.stringify(res, null, 1), 'utf8');
console.log(JSON.stringify({ splitProof: SPLIT_PROOF.length, splitProofIds: res.splitProofUniqueIds, splitDrop: SPLIT_DROP.length, splitDropIds: res.splitDropUniqueIds, splitAllIds: res.splitAllIds.length, unbalItems: unbalItems.length, namesAnomaly: namesAnomaly.length, nameLenDist, exCarrierCount: res.exCarrierCount, warnStepCount: res.warnStepCount, htmlCounts, stepHeads: stepHeads.slice(0, 15) }, null, 1));
console.log('--- splitProof sample ---'); for (const x of SPLIT_PROOF.slice(0, 15)) console.log(x.id, x.field, '|', x.a, '||', x.b);
console.log('--- splitDrop sample ---'); for (const x of SPLIT_DROP.slice(0, 15)) console.log(x.id, x.field, '|', x.a, '＋[' + x.dropped + ']＋', x.b);
console.log('--- unbal ---'); for (const x of unbalItems.slice(0, 20)) console.log(x.id, x.field, '|', x.text);
console.log('--- namesAnomaly ---'); for (const x of namesAnomaly) console.log(x.id, x.subject, '|', x.name);