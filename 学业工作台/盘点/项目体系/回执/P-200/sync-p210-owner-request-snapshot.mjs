import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const dir = path.join(root, '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests');
const jsonPath = path.join(dir, 'p210-external-gap-owner-requests.json');
const mdPath = path.join(dir, 'p210-external-gap-owner-requests.md');
const doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
let md = fs.readFileSync(mdPath, 'utf8');
const changes = [];
for (const [id, st] of Object.entries(doc.ownerStates || {})) {
  const sp = path.join(root, st.statusPath);
  if (!fs.existsSync(sp)) { changes.push(`${id}: state missing, skipped`); continue; }
  const actual = JSON.parse(fs.readFileSync(sp, 'utf8'));
  const oldReceipt = st.lastReceiptPath || '';
  const newReceipt = actual.lastReceipt || '';
  st.status = actual.status;
  st.updatedAt = actual.updatedAt;
  st.nextActionBrief = actual.nextAction || '';
  if (newReceipt) {
    st.lastReceiptPath = newReceipt;
    st.lastReceiptStatus = fs.existsSync(path.join(root, newReceipt)) ? '存在' : '待核';
  } else {
    delete st.lastReceiptPath;
    st.lastReceiptStatus = '待核';
  }
  if (oldReceipt && newReceipt && oldReceipt !== newReceipt) {
    md = md.split(oldReceipt).join(newReceipt);
    changes.push(`${id}: receipt ${oldReceipt} -> ${newReceipt}`);
  }
  if (oldReceipt !== newReceipt) changes.push(`${id}: receipt field updated`);
}
const secStart = md.indexOf('### owner 状态与最近回执');
if (secStart < 0) throw new Error('owner status section missing');
let secEnd = md.indexOf('\n## ', secStart);
if (secEnd < 0) secEnd = md.length;
let block = md.slice(secStart, secEnd);
for (const [id, st] of Object.entries(doc.ownerStates || {})) {
  const row = `| ${id} | ${st.status} | ${st.updatedAt} | ${st.lastReceiptPath ? '`' + st.lastReceiptPath + '`' : '—'} | ${st.lastReceiptStatus} |`;
  const rowRe = new RegExp(`^\\| ${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\|.*$`, 'm');
  if (rowRe.test(block)) block = block.replace(rowRe, row);
}
md = md.slice(0, secStart) + block + md.slice(secEnd);
fs.writeFileSync(jsonPath, JSON.stringify(doc, null, 2) + '\n');
fs.writeFileSync(mdPath, md);
console.log(`sync-p210-owner-request-snapshot: ${changes.length} field changes`);
for (const c of changes) console.log(' - ' + c);