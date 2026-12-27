import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:/高中系统工程/学业工作台';
const CAND = path.join(ROOT, '收件箱/20261227-专项线-H1-SX44题源修复/candidates/sx44-candidates.jsonl');
const BANKS = {
  'textbook': path.join(ROOT, 'content/quiz/banks/textbook-SX.json'),
  'textbook-b': path.join(ROOT, 'content/quiz/banks/textbook-b-SX.json'),
};
const ADM = path.join(ROOT, 'content/learning/admission-status.json');
const TYPES = path.join(ROOT, 'content/learning/types.json');
const TODAY = '2026-12-27';
const REVIEW_NOTE = 'H1 合入：答案/解析经专项线推导并由主线异源复核（29/29）';

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJson(p, obj) { fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8'); }

const cands = fs.readFileSync(CAND, 'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
if (cands.length !== 29) throw new Error('候选数不为 29：' + cands.length);

const banks = {};
for (const [k, p] of Object.entries(BANKS)) banks[k] = readJson(p);
const adm = readJson(ADM);
const types = readJson(TYPES);
types.itemOverrides = types.itemOverrides || {};

const byId = new Map();
for (const [k, b] of Object.entries(banks)) {
  for (const it of b.items) byId.set(it.id, { bankKey: k, bank: b, item: it });
}

const issues = [];
const merged = [];
for (const c of cands) {
  const hit = byId.get(c.id);
  if (!hit) { issues.push('题库无 id：' + c.id); continue; }
  const { item } = hit;
  if (!c.stem || !c.answer || !c.solution) { issues.push('候选缺题面/答案/解析：' + c.id); continue; }
  if (c.edition === '人教B版' && item.edition !== '人教B版') issues.push('B 版 edition 不符：' + c.id);
  if (c.secId !== 'SX-4-4') issues.push('候选 secId 非 SX-4-4：' + c.id);
  item.stem = c.stem;
  item.answer = c.answer;
  item.solution = c.solution;
  item.hasAnswer = true;
  item.hasSolution = true;
  item.answerSource = 'derived-reviewed';
  item.reviewedAt = TODAY;
  item.reviewedBy = 'mainline-independent';
  item.quality = String(item.quality || '').replace(/教材原题（[^）]*）/, (m) => m + '；答案推导＋主线异源复核 ' + TODAY);
  if (c.edition === '人教A版') {
    if (c.sourceRef?.block && !item.block) item.block = c.sourceRef.block;
    if (c.sourceRef?.qNo != null && item.qNo == null) item.qNo = c.sourceRef.qNo;
    item.sourceRef = item.sourceRef || `人教A版必修第一册 第四章 指数函数与对数函数 4.4 对数函数 ${c.sourceRef?.block || '习题'} 第${c.sourceRef?.qNo ?? ''}题`;
  }
  if (c.id === 'TEXTBOOK-B-SX-411') {
    item.section = '4.1.2 对数运算';
    item.sourceRef = '人教B版必修第二册 第四章 指数函数对数函数与幂函数 4.1.2 对数运算 练习B 第6题';
    item.sourceSectionNote = '题库原 section 记 4.2；按原书 p24 更正为 4.1.2，Unit 仍按知识点挂 SX-4-4';
    types.itemOverrides[c.id] = {
      secId: 'SX-4-4',
      typeId: 'SX-4-4-T3',
      note: '人教B版 4.1.2 练习B 第6题（原书 p24），按知识点挂人教A版 4.4 对数函数 SX-4-4'
    };
  }
  const old = adm.statuses[c.id] || {};
  if (old.status === 'quarantined') issues.push('候选原为隔离题，不得直接 active：' + c.id);
  adm.statuses[c.id] = {
    status: 'active',
    statusReason: `${REVIEW_NOTE}；题面可读、来源可溯（${c.edition} ${c.sourceRef?.section || ''}），按知识点挂接 ${c.secId} / ${c.typeId}；${TODAY}`,
    statusUpdatedAt: TODAY,
    statusEvidence: { readable: true, hasAnswer: true, hasSolution: true, attached: true }
  };
  merged.push(c.id);
}

if (issues.length) {
  console.error('MERGE-FAIL');
  for (const s of issues) console.error(' - ' + s);
  process.exit(1);
}

const counts = { active: 0, 'needs-repair': 0, quarantined: 0 };
for (const rec of Object.values(adm.statuses)) counts[rec.status] += 1;
adm.counts = {
  total: Object.keys(adm.statuses).length,
  byStatus: counts,
  active: counts.active,
  needsRepair: counts['needs-repair'],
  quarantined: counts.quarantined
};
adm.statusUpdatedAt = TODAY;

for (const [k, p] of Object.entries(BANKS)) writeJson(p, banks[k]);
writeJson(ADM, adm);
writeJson(TYPES, types);
console.log(JSON.stringify({ merged: merged.length, counts: adm.counts, ids: merged }, null, 2));