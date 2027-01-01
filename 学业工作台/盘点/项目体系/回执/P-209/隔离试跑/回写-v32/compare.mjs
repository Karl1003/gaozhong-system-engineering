import fs from 'node:fs';
import crypto from 'node:crypto';
const iso = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑';
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const rep = read(iso + '/v19-应试判断逻辑库-v2.1/build-report.json');
console.log('auditPatch', JSON.stringify(rep.auditPatch));
console.log('priorityPatch', JSON.stringify(rep.priorityPatch));
console.log('v19 json', rep.artifacts.json.bytes, rep.artifacts.json.sha256);
console.log('v19 html', rep.artifacts.html.bytes, rep.artifacts.html.sha256);

function diff(a, b, p = '', out = []) {
  if (JSON.stringify(a) === JSON.stringify(b)) return out;
  const ax = Array.isArray(a), ay = Array.isArray(b);
  if (ax && ay) {
    if (a.length !== b.length) { out.push(p + ` [len ${a.length} vs ${b.length}]`); return out; }
    for (let i = 0; i < a.length; i++) diff(a[i], b[i], `${p}[${i}]`, out);
    return out;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p ? `${p}.${k}` : k, out);
    return out;
  }
  out.push(`${p}: ${JSON.stringify(a)?.slice(0, 60)} ≠ ${JSON.stringify(b)?.slice(0, 60)}`);
  return out;
}

// 1) judgment: rebuilt vs candidate
const built = read(iso + '/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json');
const cand = read(iso + '/修订候选-v32/data/judgment-candidate.json');
const dj = diff(built, cand);
console.log('judgment rebuilt vs candidate diffs:', dj.length, dj.slice(0, 12).join(' | '));

// 2) physics: rebuilt vs candidate
const pb = read(iso + '/物理15题判断卡-v1/data/物理15题判断卡-v1.json');
const pc = read(iso + '/修订候选-v32/data/physics-candidate.json');
const dp = diff(pb, pc);
console.log('physics rebuilt vs candidate diffs:', dp.length, dp.slice(0, 12).join(' | '));

// 3) models: rebuilt vs candidate
const mb = read(iso + '/v26-统一题目模型层/data/unified-model-cards.json');
const mc = read(iso + '/修订候选-v32/data/models-candidate.json');
const dm = diff(mb, mc);
console.log('models rebuilt vs candidate diffs:', dm.length, dm.slice(0, 12).join(' | '));

// hashes
for (const f of ['/v19-应试判断逻辑库-v2.1/data/应试判断逻辑库.json', '/v19-应试判断逻辑库-v2.1/index.html', '/物理15题判断卡-v1/data/物理15题判断卡-v1.json', '/v26-统一题目模型层/data/unified-model-cards.json']) {
  console.log(f, fs.statSync(iso + f).size, sha(iso + f));
}
