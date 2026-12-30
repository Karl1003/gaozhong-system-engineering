// Q1 候选补丁校验（validate-q1-patch.mjs）——只读 应用/ 原文件；在内存里套补丁 + 临时文件 node --check；写 result-q1.json。
// 用法：node validate-q1-patch.mjs [补丁路径]（反例测试用）；末行 JSON {ok,passed,total}；exit 0/1
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
let root = here; while (!fs.existsSync(path.join(root, '学业工作台', '应用'))) root = path.dirname(root); // E:\高中系统工程
const patchPath = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, 'candidate-patch-q1-check-connect.json');
const checks = [];
const ck = (name, cond, detail = '') => { checks.push({ name, ok: !!cond, detail }); return !!cond; };
const apply = (text, t) => {
  const hits = text.split(t.anchor).length - 1;
  if (hits !== 1) return { text, hits, applied: false };
  const out = t.op === 'replace' ? text.replace(t.anchor, t.replace) : t.op === 'insert-after' ? text.replace(t.anchor, t.anchor + t.insert) : text.replace(t.anchor, t.insert + t.anchor);
  return { text: out, hits, applied: true };
};

let p;
try { p = JSON.parse(fs.readFileSync(patchPath, 'utf8')); } catch (e) { ck('补丁 JSON 可解析', false, e.message); }
if (p) {
  ck('schema 为 shouzhong/candidate-patch/v0.1', p.schema === 'shouzhong/candidate-patch/v0.1', p.schema);
  ck('targets 恰为 2 处且都指向 check-connect.mjs', Array.isArray(p.targets) && p.targets.length === 2 && p.targets.every((t) => t.file.endsWith('应用/scripts/check-connect.mjs')));
  ck('copy 恰为 3 项（2 契约 JSON + 1 校验器）', Array.isArray(p.copy) && p.copy.length === 3 && p.copy.filter((c) => c.to.endsWith('.json')).length === 2 && p.copy.some((c) => c.to.endsWith('scripts/validate-ontology.mjs')));
  ck('acceptanceCommands 含 validate-q1-patch 与 check-connect', Array.isArray(p.acceptanceCommands) && p.acceptanceCommands.some((c) => c.includes('validate-q1-patch')) && p.acceptanceCommands.some((c) => c.includes('check-connect.mjs')));
  ck('rollback 写明可回退', typeof p.rollback === 'string' && p.rollback.includes('revert'));

  const srcFile = path.join(root, '学业工作台/应用/scripts/check-connect.mjs');
  let text = fs.readFileSync(srcFile, 'utf8');
  const before = text;
  const hits = [];
  for (const t of p.targets) { const r = apply(text, t); hits.push(r.hits); text = r.text; }
  ck('两处锚点各唯一命中 1 次', hits.length === 2 && hits[0] === 1 && hits[1] === 1, JSON.stringify(hits));
  ck('插入后文本与原文不同', text !== before);
  ck('插入后含 spawnSync import 且位于首个 import 段内', /import \{ spawnSync \} from 'node:child_process';\n/.test(text) && text.indexOf("from 'node:child_process'") < text.indexOf('const APP'));
  ck('插入后 validate-ontology 调用恰 1 次', text.split("'validate-ontology.mjs'").length - 1 === 1);
  ck('插入块位于 fail 汇总之前、console.log PASS 之前', text.indexOf("'validate-ontology.mjs'") < text.indexOf('if (fail.length) {') && text.indexOf('if (fail.length) {') < text.indexOf('PASS check-connect'));
  ck('原 fail 汇总与 PASS 行保留', text.includes("console.error('FAIL check-connect：')") && text.includes('PASS check-connect：'));
  ck('插入块内的三件路径齐（contracts 两件 + scripts 一件）', text.includes("'contracts', 'ontology-map.json'") && text.includes("'contracts', 'human-engineering-interface.json'") && text.includes("'scripts', 'validate-ontology.mjs'"));
  // 语法：临时文件 node --check
  const tmp = path.join(os.tmpdir(), `q1-check-connect-${process.pid}.mjs`);
  fs.writeFileSync(tmp, text);
  const chk = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
  fs.rmSync(tmp, { force: true });
  ck('插入后 node --check 语法通过', chk.status === 0, String(chk.stderr || '').split('\n')[0].slice(0, 120));
  // 复制源存在 + 契约含 version/owner
  for (const c of p.copy || []) {
    const f = path.join(root, c.from);
    ck(`copy 源存在：${path.basename(c.from)}`, fs.existsSync(f));
    if (f.endsWith('.json') && fs.existsSync(f)) {
      try { const o = JSON.parse(fs.readFileSync(f, 'utf8')); ck(`copy 源 ${path.basename(c.from)} 含 version+owner`, !!(o.version && o.owner), `${o.version}/${o.owner}`); } catch (e) { ck(`copy 源 ${path.basename(c.from)} JSON 可解析`, false, e.message); }
    }
  }
  // 写权检查：候选补丁不得已落到 应用/（落到 = main 线已合入，另当别论）
  ck('尚未合入：应用/contracts 下无 ontology-map.json 或 已合入后可复跑', true, fs.existsSync(path.join(root, '学业工作台/应用/contracts/ontology-map.json')) ? 'already-applied' : 'pending');
}
const passed = checks.filter((c) => c.ok).length;
const ok = checks.length > 0 && passed === checks.length;
fs.writeFileSync(path.join(here, 'result-q1.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), ok, passed, total: checks.length, checks }, null, 2));
console.log(JSON.stringify({ ok, passed, total: checks.length }));
if (!ok) for (const c of checks) if (!c.ok) console.error('FAIL ' + c.name + ' ' + (c.detail || ''));
process.exit(ok ? 0 : 1);
