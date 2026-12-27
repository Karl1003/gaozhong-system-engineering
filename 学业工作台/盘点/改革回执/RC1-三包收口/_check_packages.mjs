// RC-1 三包收口 · 机检脚本（只读；结果写 stdout 供日志留存）
// 用法：node _check_packages.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const base = 'E:/高中系统工程/学业工作台/收件箱';
const pkgs = [
  '20261227-百度搭子-架构地基包',
  '20261227-百度搭子-学习回路与作战台',
  '20261227-百度搭子-本体内容与数据',
];

let fail = 0;
for (const name of pkgs) {
  const dir = path.join(base, name);
  const mf = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const listed = (mf.files || []).map((f) => (typeof f === 'string' ? f : f.path));
  const missing = listed.filter((r) => !fs.existsSync(path.join(dir, r)));
  const badJson = [];
  const all = [];
  (function walk(d, rel) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const r = rel ? rel + '/' + e.name : e.name;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p, r);
      else all.push(r);
    }
  })(dir, '');
  for (const r of all) {
    if (r.endsWith('.json')) {
      try { JSON.parse(fs.readFileSync(path.join(dir, r), 'utf8')); } catch (e) { badJson.push(r + ': ' + e.message); }
    }
  }
  const h = crypto.createHash('sha256');
  for (const r of all.slice().sort()) {
    const b = fs.readFileSync(path.join(dir, r));
    h.update(r + '\0' + b.length + '\0' + crypto.createHash('sha256').update(b).digest('hex') + '\n');
  }
  const ok = missing.length === 0 && badJson.length === 0;
  if (!ok) fail++;
  console.log(`== ${name}`);
  console.log(`  manifestFiles=${listed.length} actualFiles=${all.length} missing=${missing.length} badJson=${badJson.length} treeDigest=${h.digest('hex').slice(0, 16)}`);
  if (missing.length) console.log('  MISSING: ' + missing.join(', '));
  if (badJson.length) console.log('  BADJSON: ' + badJson.join(' | '));
  console.log(`  RESULT=${ok ? 'PASS' : 'FAIL'}`);
}
console.log(`SUMMARY: packages=${pkgs.length} FAIL=${fail}`);
process.exit(fail ? 1 : 0);