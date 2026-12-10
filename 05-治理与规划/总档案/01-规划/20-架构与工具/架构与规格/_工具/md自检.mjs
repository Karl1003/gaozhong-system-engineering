#!/usr/bin/env node
/**
 * md自检.mjs —— Markdown 落盘自检 v1.0（2026-11-26 · 制度化第0批）
 *
 * 立此件的理由：同一段「表格坏行＋替换字符＋ACP 标记＋行数字节」校验在本会话重写>=5 次
 * （自述，非机检；见 规划/03-工作模式/宪法v2与制度化-改进方案-v1.0.md S3）。
 * 抽象为命令，杜绝每次手写和每次写错。
 *
 * 用法：
 *   node md自检.mjs <文件1> [文件2 ...]           人读输出
 *   node md自检.mjs <文件1> [--json]              机器可读
 *   node md自检.mjs --help                       帮助
 *
 * 判据（check_id）：
 *   MD-01 表格坏行：按「连续 | 行块内列数一致」判，不固定列数（四列表合法）。
 *         计数列 = 去掉首尾空字段后保留的 `分隔栏` 数 + 1；表格块首行定基准。
 *         分隔线行（---）按其自身列数校验，不参与基准。
 *   MD-02 替换字符：U+FFFD 出现即失败（排除 fenced code 块内的示例——未实现排除，出现即报）。
 *   MD-03 ACP 标记：真标签 <acp ...>…</acp> 出现即失败；正文提到 m01234 不算。
 *   MD-04 元信息：行数>0、字节>0。
 * 失败动作：任一 MD-01/02/03 命中 → 退出码 2；全过 → 0。
 * owner：逻辑与思维负责人（判据改动须在本文件头登记，并同步任务卡 TC-01）。
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const HELP = [
  'md自检.mjs —— Markdown 落盘自检 v1.0（2026-11-26 · 制度化第0批）',
  '用法: node md自检.mjs <文件1> [文件2 ...] [--json]',
  '判据: MD-01 表格坏行 / MD-02 替换字符 / MD-03 ACP标记 / MD-04 行数字节',
  '失败动作: 任一命中 -> exit 2',
].join('\n');
if (args.includes('--help') || args.length === 0) { console.log(HELP); process.exit(0); }
const json = args.includes('--json');
const files = args.filter(a => !a.startsWith('--'));
if (!files.length) { console.error('用法: node md自检.mjs <文件...> [--json]'); process.exit(2); }

function colCount(line) {
  const s = line.trim();
  if (!s.startsWith('|')) return -1;
  const parts = s.split('|');
  if (parts.length < 3) return -1;
  if (parts[0].trim() !== '') return -1;
  if (parts[parts.length - 1].trim() !== '') return -1;
  return parts.length - 2;
}

function badTableLines(lines) {
  const bad = [];
  let base = -1;
  lines.forEach((line, i) => {
    const n = colCount(line);
    const isSep = n >= 1 && line.split('|').slice(1, -1).every(p => /^\s*:?-{2,}:?\s*$/.test(p));
    if (n < 0) { base = -1; return; }
    if (base < 0) { base = n; return; }
    if (isSep && n !== base) bad.push({ line: i + 1, got: n, expect: base, text: line.slice(0, 90) });
    else if (!isSep && n !== base) bad.push({ line: i + 1, got: n, expect: base, text: line.slice(0, 90) });
  });
  return bad;
}
function hasReplacement(lines) {
  const hits = [];
  lines.forEach((l, i) => { if (l.includes('\uFFFD')) hits.push(i + 1); });
  return hits;
}
function hasAcp(raw) { return /<acp\b[^>]*>[\s\S]*?<\/acp>/i.test(raw); }

const results = [];
for (const f of files) {
  let raw;
  try { raw = fs.readFileSync(path.resolve(f), 'utf8'); }
  catch (e) { results.push({ file: f, error: e.message, fail: true }); continue; }
  const lines = raw.replace(/^\uFEFF/, '').split('\n');
  const r = {
    file: path.resolve(f),
    lines: lines.length,
    bytes: Buffer.byteLength(raw),
    MD_01_badTableLines: badTableLines(lines),
    MD_02_replacementLines: hasReplacement(lines),
    MD_03_acp: hasAcp(raw),
  };
  r.fail = r.MD_01_badTableLines.length > 0 || r.MD_02_replacementLines.length > 0 || r.MD_03_acp;
  results.push(r);
}
const anyFail = results.some(r => r.fail);
if (json) {
  console.log(JSON.stringify({ ok: !anyFail, results }, null, 2));
} else {
  for (const r of results) {
    if (r.error) { console.log('[FAIL] ' + r.file + ' : ' + r.error); continue; }
    console.log((r.fail ? '[FAIL] ' : '[PASS] ') + r.file + ' ' + r.lines + '行/' + r.bytes + 'B');
    console.log('  MD-01 表格坏行 ' + r.MD_01_badTableLines.length + '；MD-02 替换字符 ' + r.MD_02_replacementLines.length + '；MD-03 ACP ' + (r.MD_03_acp ? 1 : 0));
    if (r.MD_01_badTableLines.length) r.MD_01_badTableLines.forEach(x => console.log('    L' + x.line + ' 列数 ' + x.got + '≠基准 ' + x.expect + ': ' + x.text));
    if (r.MD_02_replacementLines.length) console.log('    替换字符行: ' + r.MD_02_replacementLines.join(','));
  }
}
process.exit(anyFail ? 2 : 0);