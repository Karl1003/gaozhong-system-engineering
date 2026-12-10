#!/usr/bin/env node
/**
 * 便签追加.mjs —— 支线便签追加／状态翻转 + 守恒断言 v1.0（2026-11-26 · 制度化第0批）
 *
 * 立此件的理由：本会话「追加一条 + 翻转状态 + 复跑计数 + 守恒核对」手写>=4 次，
 * 其中一次因重复执行造成 4 条重复行（见 裁定单 v1.2 §十一之二教训）。
 * 改为一条命令，且把守恒断言写死：脚本不通过＝本次登记不算完成。
 *
 * 用法：
 *   node 便签追加.mjs --add "<整行文本>" [--flip "<定位token>" --to 已处理] [--note "<结束标记>"] [--dry]
 *   node 便签追加.mjs --flip "<定位token>" --to 已处理 [--note "<结束标记>"] [--dry]
 *   node 便签追加.mjs --help
 * 默认目标：E:/高中系统工程/支线便签.md；可用 --file <path> 覆盖（回归测试）。
 *
 * 判据（check_id）：
 *   BA-01 定位唯一：--flip 的 token 必须恰好命中 1 条可计数行；0 或 >1 直接 exit 2（不猜）。
 *   BA-02 口径同源：计数正则与 规划/01-架构与规格/_工具/便签计数.mjs BK-01 逐字一致；
 *         改动一处必须同步另一处，否则两份工具会给出不同数字。
 *   BA-03 守恒断言：改后四类合计 - 改前四类合计 == (--add ? 1 : 0)；
 *         flip 只改状态不增删行；不满足即整批回滚（不写盘）。
 *   BA-04 改前备份：写盘前生成同目录 .bak-YYYYMMDD[a-z] 文件（可回滚）。
 * 失败动作：BA-01/03 不成立 → exit 2 且不写盘；--dry 只打印 diff 不写盘。
 * owner：逻辑与思维负责人（判据改动须在本文件头登记，并同步任务卡 TC-02）。
 */
import fs from 'node:fs';
import path from 'node:path';

const HELP = [
  '便签追加.mjs —— 追加／翻转 + 守恒断言 v1.0',
  '用法: node 便签追加.mjs --add "<整行>" [--flip "<token>" --to 已处理] [--note "<标记>"] [--dry] [--file <path>]',
  '判据: BA-01 定位唯一 / BA-02 口径同源 / BA-03 守恒 / BA-04 改前备份',
].join('\n');
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.length === 0) { console.log(HELP); process.exit(0); }
function opt(name) { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : null; }
const add = opt('add');
const flip = opt('flip');
const to = opt('to') || '已处理';
const note = opt('note') || '';
const dry = argv.includes('--dry');
const file = path.resolve(opt('file') || path.resolve(import.meta.dirname, '../../../支线便签.md'));
if (!add && !flip) { console.error('至少给 --add 或 --flip 之一'); process.exit(2); }
if (!['待决','已处理','线索','回复'].includes(to)) { console.error('--to 只能是 待决/已处理/线索/回复'); process.exit(2); }

// BA-02：与 便签计数.mjs BK-01 逐字一致
const RE_COUNT = /^\s*(?:\d{4}-\d{2}-\d{2}\s*)?(?:[-*]\s*)?\[(待决|已处理|线索|回复)\]/;
function tally(lines) {
  const c = { 待决:0, 已处理:0, 线索:0, 回复:0 };
  for (const l of lines) { const m = l.match(RE_COUNT); if (m) c[m[1]]++; }
  return { ...c, sum: c.待决 + c.已处理 + c.线索 + c.回复 };
}
const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split('\n');
const before = tally(lines);
let out = lines.slice();
const actions = [];

if (flip) {
  // 逐字沿用 便签计数.mjs BK-02 三条白名单：格式约定小节 / 说明性前缀 / 反引号引用
  let fmtStart = -1, fmtEnd = -1;
  out.forEach((l, i) => { if (/^##\s*格式约定/.test(l)) { fmtStart = i; return; } if (fmtStart >= 0 && /^##\s/.test(l)) fmtEnd = i; });
  const inFmt = i => fmtStart >= 0 && i > fmtStart && (fmtEnd < 0 || i < fmtEnd);
  const RE_EXPLAIN = /^\s*(?:[>|（(]|\*\*|#{1,6}\s|\d+\.\s*\*\*)/;
  const inBt = l => /\`\[(待决|已处理|线索|回复)\]\`/.test(l);
  const hits = [];
  out.forEach((l, i) => { if (l.includes(flip) && RE_COUNT.test(l) && !inFmt(i) && !RE_EXPLAIN.test(l) && !inBt(l)) hits.push(i); });
  if (hits.length !== 1) {
    console.error('[BA-01 FAIL] token "' + flip + '" 命中 ' + hits.length + ' 条可计数行（要求恰好 1）：' + hits.map(i => 'L' + (i+1)).join(','));
    process.exit(2);
  }
  const i = hits[0];
  const old = out[i].match(RE_COUNT)[1];
  if (old !== to) {
    out[i] = out[i].replace('[' + old + ']', '[' + to + ']');
    if (note) out[i] = out[i].replace(/\s*$/, ' ' + note);
    actions.push('FLIP L' + (i+1) + ' ' + old + '->' + to + ' (' + flip + ')');
  } else {
    actions.push('SKIP L' + (i+1) + ' 已是 ' + to);
  }
}
if (add) {
  if (!RE_COUNT.test(add)) { console.error('--add 的整行必须以 [待决]/[已处理]/[线索]/[回复] 开头（允许日期/列表符前缀）'); process.exit(2); }
  if (out[out.length-1] === '') out = out.slice(0, -1);
  out.push(add);
  out.push('');
  actions.push('ADD 1 条: ' + add.slice(0, 80));
}
const after = tally(out);
const expectedDelta = add ? 1 : 0;
console.log('目标文件: ' + file);
console.log('改前: 待决 ' + before.待决 + '/已处理 ' + before.已处理 + '/线索 ' + before.线索 + '/回复 ' + before.回复 + '，合计 ' + before.sum);
console.log('改后: 待决 ' + after.待决 + '/已处理 ' + after.已处理 + '/线索 ' + after.线索 + '/回复 ' + after.回复 + '，合计 ' + after.sum);
actions.forEach(a => console.log('  ' + a));
const ok = (after.sum - before.sum === expectedDelta);
console.log('[BA-03 守恒断言] 差值 ' + (after.sum - before.sum) + '，期望 ' + expectedDelta + ' → ' + (ok ? 'PASS' : 'FAIL'));
if (!ok) { console.error('守恒不成立，未写盘'); process.exit(2); }
if (dry) { console.log('[DRY-RUN] 未写盘'); process.exit(0); }
const DAY = new Date().toISOString().slice(0,10).replace(/-/g,'');
let bak = file + '.bak-' + DAY;
for (let n = 'a'; fs.existsSync(bak); n = String.fromCharCode(n.charCodeAt(0)+1)) bak = file + '.bak-' + DAY + n;
fs.copyFileSync(file, bak);
console.log('[BA-04 备份] ' + bak);
fs.writeFileSync(file, out.join('\n'), 'utf8');
console.log('[WRITE OK] ' + out.length + ' 行 / ' + Buffer.byteLength(out.join('\n')) + ' B');