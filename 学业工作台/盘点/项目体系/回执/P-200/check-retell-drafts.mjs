import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(here, 'retell-drafts');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && !f.startsWith('_'));
const errors = [];
let corrected = 0, clean = 0;
const cjk = (s) => (s.match(/[\u4e00-\u9fff]/g) || []).length;

for (const f of files) {
  const raw = fs.readFileSync(path.join(dir, f), 'utf8');
  const heads = ['## 1. 纠错清单', '## 2. 澄清后的理解', '## 3. 待查问题', '## 4. 下次复习点'];
  for (const h of heads) if (!raw.includes(h)) errors.push(`${f} 缺标题 ${h}`);
  if (!/^source: /m.test(raw)) errors.push(`${f} 缺 source 字段`);
  if (/open_id|user_id|message_id|chat_id|oaid|union_id|姓名[:：]|电话[:：]|\b1[3-9]\d{9}\b/i.test(raw)) errors.push(`${f} 含疑似个人/技术标识`);
  const sec2 = (raw.split('## 2. 澄清后的理解')[1] || '').split('## 3.')[0] || '';
  const n = cjk(sec2);
  if (n < 120 || n > 220) errors.push(`${f} 第2段汉字数 ${n} 不在 120—220`);
  const fixes = (raw.match(/^- \[(事实错|逻辑错|说不清)\]/gm) || []).length;
  const hasNone = raw.includes('本轮未见明显错误');
  if (fixes > 5) errors.push(`${f} 纠错 ${fixes} 条 > 5`);
  if (hasNone && fixes > 0) errors.push(`${f} 同时写无错与纠错条目`);
  if (!hasNone && fixes === 0) errors.push(`${f} 既无纠错条目也无「本轮未见明显错误」`);
  if (fixes > 0) corrected++; else clean++;
  const sec4 = (raw.split('## 4. 下次复习点')[1] || '').trim();
  const points = sec4.split('\n').filter((l) => l.trim().startsWith('- ')).length;
  if (points < 1 || points > 3) errors.push(`${f} 下次复习点 ${points} 条不在 1—3`);
  console.log(`${f}: CJK=${n} fixes=${fixes} none=${hasNone} reviewPoints=${points}`);
}
if (files.length < 2) errors.push(`草稿少于 2 份（当前 ${files.length}）`);
if (corrected < 1 || clean < 1) errors.push(`需覆盖纠错样例(${corrected})与无错样例(${clean})各至少 1 份`);
if (errors.length) { console.error('FAIL:', errors.join(' ; ')); process.exit(1); }
console.log(`check-retell-drafts: PASS 样例${files.length}份（纠错${corrected}/无错${clean}）；四段齐全、无疑似个人标识、第2段120—220字、复习点≤3`);