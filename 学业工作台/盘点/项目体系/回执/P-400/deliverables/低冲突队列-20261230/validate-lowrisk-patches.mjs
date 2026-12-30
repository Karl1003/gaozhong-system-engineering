// 低冲突 patch 校验（validate-lowrisk-patches.mjs）——只读：把两份候选补丁在内存里套到 应用/contracts/ 原文件上，校验锚点唯一、JSON 可解析、结果字段正确。
// 用法：node validate-lowrisk-patches.mjs ；末行 JSON {ok,passed,total,checks}；写 result.json；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../../'); // E:\高中系统工程
const pdir = process.argv[2] ? path.resolve(process.argv[2]) : here; // 可选：补丁所在目录（反例测试用）
const checks = [];
const rows = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const applyOne = (t) => {
  const text = fs.readFileSync(path.join(root, t.file), 'utf8');
  const hits = text.split(t.anchor).length - 1;
  if (hits === 0) {
    // 已合入？看目标字段是否已存在
    return { text, hits, applied: false };
  }
  const out = t.op === 'replace' ? text.replace(t.anchor, t.replace) : text.replace(t.anchor, t.anchor + t.insert);
  return { text: out, hits, applied: true };
};

// 1) product-manifest
const pm = JSON.parse(fs.readFileSync(path.join(pdir, 'candidate-patch-product-manifest-counts.json'), 'utf8'));
const pmFile = pm.targets[0].file;
const pmCur = JSON.parse(fs.readFileSync(path.join(root, pmFile), 'utf8'));
const kn = (pmCur.products || []).find((p) => p.id === 'knowledge') || {};
const curCounts = kn.counts || {};
const already = curCounts.cardsInBoards === 1670 && curCounts.cardsTotal === 1947 && curCounts.questions === 2072;
let pmAfter;
if (already) { pmAfter = pmCur; ck('product-manifest 已合入（counts 已是 1670/1947/2072）', true, 'already-applied'); }
else {
  const r = applyOne(pm.targets[0]);
  ck('product-manifest 锚点唯一命中', r.hits === 1, `hits=${r.hits}`);
  try { pmAfter = JSON.parse(r.text); ck('product-manifest 替换后 JSON 可解析', true); } catch (e) { ck('product-manifest 替换后 JSON 可解析', false, e.message); }
}
const k2 = ((pmAfter || {}).products || []).find((p) => p.id === 'knowledge') || {};
const c2 = k2.counts || {};
ck('product-manifest 结果：cardsInBoards=1670', c2.cardsInBoards === 1670, String(c2.cardsInBoards));
ck('product-manifest 结果：cardsTotal=1947', c2.cardsTotal === 1947, String(c2.cardsTotal));
ck('product-manifest 结果：cards=1670 且 visibleCards=1670', c2.cards === 1670 && c2.visibleCards === 1670, `${c2.cards}/${c2.visibleCards}`);
ck('product-manifest 结果：questions=2072', c2.questions === 2072, String(c2.questions));
ck('product-manifest 结果：旧值 1881/1327 已消失', JSON.stringify(c2).indexOf('1881') === -1 && JSON.stringify(c2).indexOf('1327') === -1);

// 2) contracts version/owner
const cp = JSON.parse(fs.readFileSync(path.join(pdir, 'candidate-patch-contracts-version-owner.json'), 'utf8'));
const after = {};
let okAll = true;
for (const t of cp.targets) {
  const r = applyOne(t);
  if (r.hits > 1) { okAll = false; rows.push({ file: t.file, hits: r.hits, note: '锚点不唯一' }); continue; }
  let obj = null;
  try { obj = JSON.parse(r.text); } catch (e) { okAll = false; rows.push({ file: t.file, note: 'JSON 解析失败 ' + e.message }); continue; }
  after[t.file] = obj;
  const okV = typeof obj.version === 'string' && obj.version.length > 0;
  const okO = typeof obj.owner === 'string' && obj.owner.length > 0;
  if (!okV || !okO) okAll = false;
  rows.push({ file: t.file, hits: r.hits, applied: r.applied, version: obj.version || null, owner: obj.owner || null, ok: okV && okO });
}
ck('契约补丁：全部目标锚点唯一命中且结果含 version + owner', okAll);
ck('契约补丁：14 份契约均被覆盖（缺 version 11 + 缺 owner 14）', cp.targets.length === 14 && cp.current.length === 14);
ck('契约补丁：3 份已有 version 保留原值（不覆盖）', cp.targets.every((t) => !(t.insert || '').includes('"version"') || cp.current.find((c) => t.file.endsWith(c.file)).version === null));

const passed = checks.filter((c) => c.ok).length;
const ok = passed === checks.length;
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, passed, total: checks.length, checks, rows }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length, checks }));
process.exit(ok ? 0 : 1);
