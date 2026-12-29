// 系统工程闸门（check-se-declaration）v0.2 —— 只读扫描：每张卡/提案是否含五步三刀 5 行。
// 用法：node check-se-declaration.mjs [--since=YYYY-MM-DD] [目录或文件...]
//   --since 默认 2026-12-30：文件名含 YYYYMMDD（或 mtime）>= since 的算「新卡」，缺 5 行即 FAIL（退出码 1）；
//   早于 since 的算「旧卡 legacy」，只告警（退出码 0）。规则：新卡强制、旧卡豁免、告警不阻断。
// 默认扫：盘点/项目体系/提案/*.md 与 盘点/项目体系/回执/P-400/*.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const ps = path.join(root, '盘点/项目体系');
const KEYS = ['定边界', '拆结构', '找接口', '看反馈', '算权衡'];
const DEFAULT_SINCE = '2026-12-30';

const args = process.argv.slice(2);
const sinceArg = args.find((a) => a.startsWith('--since='));
const since = sinceArg ? sinceArg.slice('--since='.length) : DEFAULT_SINCE;
if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) { console.error('since 格式应为 YYYY-MM-DD'); process.exit(2); }
const inputs = args.filter((a) => !a.startsWith('--'));

const targets = inputs.length
  ? inputs.map((p) => path.resolve(p))
  : [...fs.readdirSync(path.join(ps, '提案')).filter((f) => f.endsWith('.md')).map((f) => path.join(ps, '提案', f)),
     ...fs.readdirSync(path.join(ps, '回执/P-400')).filter((f) => f.endsWith('.md')).map((f) => path.join(ps, '回执/P-400', f))];

function cardDate(f) {
  const m = path.basename(f).match(/(20\d{2})(\d{2})(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  return fs.statSync(f).mtime.toISOString().slice(0, 10);
}

const rows = targets.map((f) => {
  const txt = fs.readFileSync(f, 'utf8');
  const hit = KEYS.filter((k) => txt.includes(k));
  const d = cardDate(f);
  const kind = d >= since ? 'new' : 'legacy';
  return {
    file: path.relative(ps, f),
    date: d,
    kind,
    ok: hit.length === KEYS.length,
    hit: hit.length,
    missing: KEYS.filter((k) => !txt.includes(k)),
  };
});
const newRows = rows.filter((r) => r.kind === 'new');
const legacyRows = rows.filter((r) => r.kind === 'legacy');
const pass = newRows.filter((r) => r.ok).length;
const fail = newRows.length - pass;
const out = {
  date: new Date().toISOString().slice(0, 10),
  since,
  rule: `五步三刀 5 行齐全（定边界/拆结构/找接口/看反馈/算权衡）；${since} 起新卡强制，旧卡 legacy 只告警`,
  total: rows.length,
  newCards: newRows.length,
  pass,
  fail,
  legacy: legacyRows.length,
  legacyMissing: legacyRows.filter((r) => !r.ok).length,
  rows,
};
console.log(JSON.stringify({ since, total: out.total, newCards: out.newCards, pass, fail, legacy: out.legacy, legacyMissing: out.legacyMissing }, null, 0));
for (const r of rows) if (!r.ok) console.log(r.kind === 'new' ? 'FAIL' : 'WARN(legacy)', r.file, `[${r.date}]`, '缺:', r.missing.join('、'));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
process.exit(fail > 0 ? 1 : 0);
