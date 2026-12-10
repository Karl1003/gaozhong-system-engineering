// theme_lint v1.0 · 控制台主题一致性检查器（ZC-11 沉淀，固化 ZC-02/08 两次盲区教训）
// 用法: node theme_lint.mjs [--json]
// 检查项：
//  T1 全文件硬编码 hex 色（含 JS 区——ZC-02 只扫 CSS 的盲区；排除 token 定义行与白名单）
//  T2 核心 token 缺失（每壳 :root 必含注册表全集）
//  T3 深色块覆盖不全（[data-theme=dark] 必须重定义 :root 全部色 token——防「浅色有深色没有」）
//  T4 JS 变量赋值暗色形态（bg = "#..." —— quizCardHTML 模式）
//  T5 内联 onclick 与 .onclick= 赋值并存于同一按钮（更多按钮覆盖 bug 模式）
//  T6 boot 立即渲染调用（renderAll() 顶层直呼 + 跨块 const 引用 = TDZ 中断模式）
//  T7 槽相对路径错误形态（fetch('子台数据/…')）
//  T8 静态假状态字样（「已接入」「已验证」等出现在源码非动态位置——显示必须实测）
import fs from 'node:fs';
import path from 'node:path';

const ROOTS = [
  ['主台', 'E:/高中系统工程/产出物/台/学业工作台/学业工作台.html'],
  ['词汇壳', 'E:/高中系统工程/规划/分支草案/词汇台/词汇控制台-壳-v0.3.html'],
  ['语法壳', 'E:/高中系统工程/规划/分支草案/语法台/语法控制台-壳-v0.2.html'],
  ['方法壳', 'E:/高中系统工程/规划/分支草案/方法台/方法台-壳-v0.1.html'],
  ['实验壳', 'E:/高中系统工程/规划/分支草案/实验台/实验台-壳-v0.3.html'],
  ['模型壳', 'E:/高中系统工程/产出物/台/可视化模型/实验模型台-v1.0.html'],
  ['概念壳', 'E:/高中系统工程/规划/分支草案/概念台/概念控制台-壳-v0.5.html'],
  ['写作壳', 'E:/高中系统工程/规划/分支草案/写作台/写作控制台-壳-v0.1.html'],
  ['古文壳', 'E:/高中系统工程/规划/分支草案/古文台/古文交互台-壳-v0.1.html'],
];
/* token 注册表：全台 :root 必含（主题一致性的单源定义——新增核心 token 先改这里再改壳） */
const TOKEN_REGISTRY = ['--bg', '--panel', '--panel2', '--line', '--tx', '--tx2', '--tx3', '--acc', '--acc2', '--warn', '--err', '--ok-bg', '--bad-bg'];
const HEX_WHITELIST = new Set(['ffffff', '000000']);
const STATE_WORDS = ['已接入', '已验证']; // T8：这些词只允许出现在动态拼接中（含 ' · 实测' 等），静态 HTML 文案出现即违规

function linemap(s) { const m = [1]; for (let i = 0; i < s.length; i++) if (s[i] === '\n') m.push(i + 1); return idx => { let lo = 0, hi = m.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (m[mid] <= idx) lo = mid; else hi = mid - 1; } return lo + 1; }; }

const findings = [];
for (const [name, f] of ROOTS) {
  const s = fs.readFileSync(f, 'utf8');
  const ln = linemap(s);
  const cssEnd = s.indexOf('</style>');
  // T2/T3 token 覆盖（使用即需定义：文件里出现 var(--x) 才要求 :root/深色块定义）
  const rootM = s.match(/:root\{([^}]*)\}/);
  const darkM = s.match(/\[data-theme="dark"\]\{([^}]*)\}/);
  const rootTokens = rootM ? (rootM[1].match(/--[a-z0-9-]+/g) || []) : [];
  const darkTokens = darkM ? (darkM[1].match(/--[a-z0-9-]+/g) || []) : [];
  for (const t of TOKEN_REGISTRY) {
    if (!s.includes('var(' + t + ')')) continue; // 未使用不要求
    if (!rootTokens.includes(t)) findings.push({ f: name, t: 'T2', msg: ':root 缺核心 token ' + t });
    if (darkM && !darkTokens.includes(t)) findings.push({ f: name, t: 'T3', msg: '深色块缺 token ' + t });
  }
  if (!darkM) findings.push({ f: name, t: 'T3', msg: '无 [data-theme="dark"] 深色块' });
  // T1/T4 硬编码 hex（token 定义行 --x:#hex 豁免；var(--x,#hex) 回退豁免；JS 变量赋值形态照抓）
  const hexAll = [...s.matchAll(/#([0-9a-fA-F]{6})\b/g)];
  for (const m of hexAll) {
    const hex = m[1].toLowerCase();
    if (HEX_WHITELIST.has(hex)) continue;
    const before = s.slice(Math.max(0, m.index - 40), m.index);
    if (/--[a-z0-9-]+\s*:\s*$/.test(before)) continue; // token 定义行（含 :root{--x: 同行形态）
    if (/var\(--[a-z0-9-]+,\s*$/.test(before)) continue; // var(--x,#hex) 回退豁免
    const line = ln(m.index);
    const lineText = s.slice(s.lastIndexOf('\n', m.index) + 1, s.indexOf('\n', m.index)).trim();
    const inCss = m.index < cssEnd;
    findings.push({ f: name, t: inCss ? 'T1' : 'T4', msg: '硬编码 #' + hex + ' @行' + line + (inCss ? '（CSS）' : '（JS）') + '：' + lineText.slice(0, 90) });
  }
  // T5 同按钮双绑定（同一行内 onclick= 且其后同块内 .onclick= 赋值到同 id）
  const btnOnclickAttr = [...s.matchAll(/<button[^>]*id="([a-zA-Z0-9-]+)"[^>]*onclick="[^"]+"/g)];
  for (const m of btnOnclickAttr) {
    const id = m[1];
    const assignRe = new RegExp('getElementById\\("' + id + '"\\)\\s*\\.\\s*onclick\\s*=');
    if (assignRe.test(s)) findings.push({ f: name, t: 'T5', msg: '按钮 #' + id + ' 内联 onclick 与 .onclick 赋值并存（赋值会覆盖内联——更多按钮事故模式）' });
  }
  // T6 boot TDZ 风险：独立 renderAll(); 调用若与 const PG 不在同一 <script> 块、或在同块内先于 const PG → 真 TDZ 风险
  if (/const\s+PG\s*=/.test(s)) {
    const pgI = s.indexOf('const PG');
    const scriptStarts = [...s.matchAll(/<script\b[^>]*>/g)].map(m2 => m2.index);
    const scriptEnds = [...s.matchAll(/<\/script>/g)].map(m2 => m2.index);
    const blockOf = idx => { let st = -1; for (const st2 of scriptStarts) { if (st2 <= idx) st = st2; else break; } for (const e2 of scriptEnds) { if (e2 >= idx) return [st, e2]; } return [st, s.length]; };
    const standalone = [...s.matchAll(/(?:^|\n)[ \t]*renderAll\(\);[ \t]*(?=\r?\n|$)/g)];
    for (const m3 of standalone) {
      const before = s.slice(Math.max(0, m3.index - 600), m3.index);
      if (/function\s*\(|=>|addEventListener|setTimeout|\.then\(/.test(before)) continue; // 回调/延后内调用=运行时晚于全块执行，豁免
      const [bs, be] = blockOf(m3.index);
      if (pgI < bs || pgI > be) findings.push({ f: name, t: 'T6', msg: 'boot 独立 renderAll() 与 const PG 跨块且先于其执行——TDZ 中断风险（实验壳事故模式；修法=go 延后一拍 setTimeout）@位置 ' + m3.index });
    }
  }
  // T7 槽路径
  if (/fetch\(['"]子台数据\//.test(s)) findings.push({ f: name, t: 'T7', msg: "fetch('子台数据/…') 相对路径错误形态（应为 ../../../产出物/台/子台数据/…）" });
  // T8 静态假状态
  for (const w of STATE_WORDS) {
    const re = new RegExp('>[^<>]{0,6}' + w + '[^a-zA-Z]', 'g');
    let m2;
    while ((m2 = re.exec(s)) !== null) {
      const seg = s.slice(m2.index, m2.index + 80);
      if (/postMessage|badge|connBadge|textContent|=|\+/.test(seg)) continue; // 动态拼接/赋值豁免
      findings.push({ f: name, t: 'T8', msg: '静态文案含「' + w + '」（显示必须实测）@行' + ln(m2.index) + '：' + seg.slice(0, 70).replace(/\r?\n/g, ' ') });
      break;
    }
  }
}
// 输出
const byT = {};
findings.forEach(x => { byT[x.t] = (byT[x.t] || 0) + 1; });
if (process.argv.includes('--json')) { console.log(JSON.stringify({ total: findings.length, byT, findings }, null, 1)); }
else {
  console.log('theme_lint v1.0 · 检查 ' + ROOTS.length + ' 件 · 违规 ' + findings.length + ' 条');
  const byFile = {};
  findings.forEach(x => { (byFile[x.f] = byFile[x.f] || []).push(x); });
  for (const [f, list] of Object.entries(byFile)) {
    console.log('△ ' + f);
    list.forEach(x => console.log('   [' + x.t + '] ' + x.msg));
  }
  if (!findings.length) console.log('✓ 全部通过');
}
process.exitCode = findings.length ? 1 : 0;
