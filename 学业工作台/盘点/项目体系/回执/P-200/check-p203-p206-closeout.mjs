// P-200 只读校验：P-203—P-206 父级验收收口清单（状态/回执/证据/缺口）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const errors = [];
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const exists = (p) => fs.existsSync(path.join(root, p));
const expect = {
  'P-203': { status: '待命', receipt: '回执/P-203/20261229-第六棒-候选参考实现-回执.md', hasParent: true },
  'P-204': { status: '待命', receipt: '回执/P-204/20261229-第五棒-合入交接与v02联调-回执.md', hasParent: true },
  'P-205': { status: '待命', receipt: '回执/P-205/20261229-第七棒-正式v1.1落盘回执.md', hasParent: true },
  'P-206': { status: '已完成', receipt: '回执/P-200/20261230-P206回填29条执行回执.md', hasParent: true }
};
for (const [id, exp] of Object.entries(expect)) {
  const s = read(`状态/${id}.json`);
  if (s.status !== exp.status) errors.push(`${id} status=${s.status} expected ${exp.status}`);
  if (s.lastReceipt !== exp.receipt) errors.push(`${id} lastReceipt=${s.lastReceipt} expected ${exp.receipt}`);
  if (!exists(s.lastReceipt)) errors.push(`${id} lastReceipt missing ${s.lastReceipt}`);
  const pa = s.parentAcceptance;
  if (!pa || !pa.date || !pa.conclusion || !pa.receipt || !Array.isArray(pa.evidence)) errors.push(`${id} parentAcceptance incomplete`);
  else {
    if (!exists(pa.receipt)) errors.push(`${id} parentAcceptance receipt missing ${pa.receipt}`);
    if (!Array.isArray(pa.gaps) || pa.gaps.length < 1) errors.push(`${id} parentAcceptance gaps missing`);
  }
  if (id === 'P-206') {
    if (!Array.isArray(s.workItems) || s.workItems.length !== 6 || s.workItems.some((w) => w.status !== '已完成')) errors.push('P-206 workItems not all completed');
    if (!pa.postBackfill || !pa.postBackfill.receipt || !exists(pa.postBackfill.receipt)) errors.push('P-206 postBackfill receipt missing');
    if (!/slices 7896/.test(pa.conclusion || '') || !/templateParts 1796/.test(pa.conclusion || '') || !/stepsSingle 99/.test(pa.conclusion || '') || !/40293/.test(pa.conclusion || '')) errors.push('P-206 parentAcceptance conclusion missing 7896/1796/99/40293');
  }
}
for (const f of ['验收记录/P-203.md', '验收记录/P-204.md', '验收记录/P-205.md', '回执/P-200/20261230-父级验收收口-P203至P206.md', '回执/P-200/20261230-P206回填29条执行回执.md']) {
  if (!exists(f)) errors.push('missing ' + f);
}
if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log('check-p203-p206-closeout: PASS P-203/P-204/P-205 待命归档（parentAcceptance+回执齐）· P-206 已完成（E01—E06 全完成，postBackfill 7896/40293 齐）');