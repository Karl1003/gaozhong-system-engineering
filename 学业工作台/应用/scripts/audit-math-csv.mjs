/* audit-math-csv.mjs — math-lab.js 24 模块真实 CSV 导出函数动态审计（只读应用文件，不写任何产品目录）
 * 用法：
 *   node audit-math-csv.mjs                     # 审计当前运行区 24 模块真实 csvCurrent() 输出（报告模式）
 *   node audit-math-csv.mjs --verify-candidate  # 额外在内存应用本包候选补丁并断言 24/24 模块列错位清零（回归验证）
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..'); // 工程根
const LAB = path.join(ROOT, '学业工作台', '应用', 'zones', 'lab');
const require = createRequire(import.meta.url);
const C = require(path.join(HERE, '..', 'zones', 'lab', 'csv-compare.js'));

/* 候选最小补丁：纯字符串变换，只在内存执行，不触碰磁盘源文件 */
export function applyCandidatePatch(orig) {
  let lines = orig.split('\n').map(l => l.replace(/\r$/, ''));
  const anchorIdx = lines.findIndex(l => l.trim() === 'var C=S.math||{};');
  if (anchorIdx < 0) throw new Error('未找到 math-lab 头部锚点 var C=S.math||{};（文件结构已变，请重审补丁）');
  const helpers = [
    "function csvEsc(s){ s=String(s==null?'':s); return /[\",\\r\\n]/.test(s) ? '\"'+s.replace(/\"/g,'\"\"')+'\"' : s; }",
    "function kvLine(k,v){ return csvEsc(k)+','+csvEsc(v); }"
  ];
  // 若主线已加同名 helper，则不重复插入
  const hasHelper = lines.some(l => l.includes('function kvLine('));
  if (!hasHelper) lines.splice(anchorIdx + 1, 0, ...helpers);

  function wrapPushOnOrigLine(anchorSubstr, targetKeys) {
    const idx = lines.findIndex(l => l.includes(anchorSubstr));
    if (idx < 0) throw new Error('未找到行锚点: ' + anchorSubstr);
    let s = lines[idx], out = '', pos = 0;
    const changedKeys = [];
    while (true) {
      const p = s.indexOf('lines.push(', pos);
      if (p < 0) { out += s.slice(pos); break; }
      let i = p + 11, depth = 1, inStr = false;
      for (; i < s.length && depth > 0; i++) {
        const ch = s[i];
        if (inStr) { if (ch === "'") inStr = false; }
        else if (ch === "'") inStr = true;
        else if (ch === '(') depth++;
        else if (ch === ')') depth--;
      }
      if (depth !== 0) throw new Error('括号不配对 @line ' + origLineNo);
      const inner = s.slice(p + 11, i - 1);
      out += s.slice(pos, p);
      const m = inner.match(/^'([^']*)'/);
      let replaced = false;
      if (m) {
        const lit = m[1], lc = lit.lastIndexOf(',');
        const label = lc >= 0 ? lit.slice(0, lc) : null;
        if (label && targetKeys.includes(label)) {
          const restLit = lit.slice(lc + 1), afterLit = inner.slice(m[0].length);
          let valExpr = (restLit ? "'" + restLit + "'" : '') + (afterLit.startsWith('+') ? afterLit.slice(1) : afterLit);
          // 若 afterLit 是表达式，需给 restLit 与表达式之间补 '+' 连接
          if (restLit) valExpr = "'" + restLit + "'" + (afterLit.startsWith('+') ? afterLit : '+' + afterLit);
          out += "lines.push(kvLine('" + label.replace(/'/g, "\\'") + "', " + valExpr + '))';
          changedKeys.push(label); replaced = true;
        }
      }
      if (!replaced) out += 'lines.push(' + inner + ')';
      pos = i;
    }
    lines[idx] = out;
    for (const k of targetKeys) if (!changedKeys.includes(k)) {
      if (!lines[idx].includes("kvLine('" + k + "'") && !lines[idx].includes('kvLine("' + k + '"')) {
        throw new Error('未命中目标键 ' + k + ' @锚点 ' + anchorSubstr + '（原行可能已被其他方式修改）');
      }
    }
  }

  wrapPushOnOrigLine("'当前组频数,'", ['当前组']);
  wrapPushOnOrigLine("info.bins.map(function(b)", ['频率分布']);
  wrapPushOnOrigLine("'区间概率,'", ['区间']);
  wrapPushOnOrigLine("'幂次 n,'", ['二项式系数 C(n, k)']);
  wrapPushOnOrigLine("'最大二项式系数,'", ['对称系数 C(n, n-k)', '系数和 ΣC(n, k)']);
  wrapPushOnOrigLine("'元素总数 n,'", ['排列数 A(n, m)', '组合数 C(n, m)']);
  wrapPushOnOrigLine("'m 的阶乘 m!,'", ['互补组合数 C(n, n − m)', '当前结果']);
  wrapPushOnOrigLine("'判别式 Δ,'", ['顶点']);
  wrapPushOnOrigLine("'参数角 φ,'", ['P']);
  wrapPushOnOrigLine("'导函数,'", ['单调性']);
  wrapPushOnOrigLine("'准线,x = '", ['焦点', '点 P']);

  // 在 csvCurrent 的 T.downloadCsv 调用前插一行数组行规范化（动态定位，幂等）
  const expLine = lines.findIndex(l => l.includes('if(T.downloadCsv) T.downloadCsv(name,lines);'));
  if (expLine < 0) throw new Error('未找到 csvCurrent 导出调用');
  if (!lines[expLine - 1].includes('Array.isArray(l)')) lines.splice(expLine, 0, "  lines=lines.map(function(l){ return Array.isArray(l) ? l.map(csvEsc).join(',') : l; });");
  return lines.join('\n');
}

function elStub() {
  const base = { textContent: '', innerHTML: '', style: {}, value: '0', width: 600, height: 400, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } } };
  return new Proxy(base, {
    get(t, k) { if (k in t) return t[k]; if (k === 'getContext') return () => new Proxy({}, { get() { return () => {}; } }); if (typeof k === 'string') return () => {}; return undefined; },
    set(t, k, v) { t[k] = v; return true; }
  });
}
function runModules(mlSource) {
  const sci = fs.readFileSync(path.join(LAB, 'lab-sci.js'), 'utf8');
  const hookPos = mlSource.lastIndexOf('})();');
  const mlHook = mlSource.slice(0, hookPos) + '\nwindow.__csvFor = function(k){ state.key = k; return csvCurrent(); };\n' + mlSource.slice(hookPos);
  const documentStub = new Proxy({ readyState: 'loading' }, {
    get(t, k) { if (k === 'readyState') return t.readyState; if (k === 'addEventListener') return () => {}; if (k === 'getElementById' || k === 'querySelector' || k === 'createElement') return () => elStub(); if (k === 'querySelectorAll') return () => []; if (k === 'body' || k === 'documentElement') return elStub(); return t[k]; }
  });
  const sandbox = { document: documentStub, localStorage: { getItem() { return null; }, setItem() {} }, console: { log() {}, error() {} }, setTimeout: () => 0, clearTimeout: () => {} };
  sandbox.window = sandbox; sandbox.globalThis = sandbox;
  vm.runInNewContext(sci, sandbox, { timeout: 10000 });
  sandbox.S = sandbox.LabSci;
  vm.runInNewContext(mlHook, sandbox, { timeout: 10000 });
  const out = [];
  for (const k of sandbox.MathLab.keys) {
    const lines = sandbox.__csvFor(k);
    const a = C.auditCsv(lines.join('\r\n'));
    out.push({ key: k, rowCount: a.rowCount, error: a.error, raggedCount: a.ragged.length, unitMixedCount: a.unitInValue.length, brokenLines: a.ragged.map(r => r.rowNumber) });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const orig = fs.readFileSync(path.join(LAB, 'math-lab.js'), 'utf8');
  if (process.argv.includes('--emit-patched-source')) {
    process.stdout.write(applyCandidatePatch(orig));
    process.exit(0);
  }
  const cur = runModules(orig);
  const errMods = cur.filter(r => r.error > 0);
  const totalRagged = cur.reduce((s, r) => s + r.raggedCount, 0);
  const totalUnitMixed = cur.reduce((s, r) => s + r.unitMixedCount, 0);
  console.log('CURRENT 24-MODULE AUDIT (read-only):');
  for (const r of cur) console.log(`  ${r.error ? 'ERR ' : 'ok  '} ${r.key.padEnd(11)} raggedRows=${r.raggedCount} lines=${JSON.stringify(r.brokenLines)} unitMixedCells=${r.unitMixedCount}`);
  console.log(`SUMMARY: modules=${cur.length} errorModules=${errMods.length} brokenRows=${totalRagged} unitMixedCells(WARN)=${totalUnitMixed}`);

  if (process.argv.includes('--verify-candidate')) {
    const patched = applyCandidatePatch(orig);
    const after = runModules(patched);
    const e2 = after.filter(r => r.error > 0).length, b2 = after.reduce((s, r) => s + r.raggedCount, 0);
    const clean = e2 === 0 && b2 === 0 && after.length === 24;
    console.log(`CANDIDATE PREVIEW (in-memory only): modules=${after.length} modulesClean=${24 - e2} errorModules=${e2} brokenRows=${b2}`);
    process.exit(clean ? 0 : 1);
  }
  process.exit(0);
}
