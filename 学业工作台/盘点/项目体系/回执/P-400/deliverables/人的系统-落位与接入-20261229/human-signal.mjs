// 人的系统 → P-406 信号（human-signal.mjs）v0.1 —— 只读：读记录，派生信号，调 recommend 给出「今天走哪张卡」。
// 用法：node human-signal.mjs <dataRoot|export.json> [--userId=u-main] [--asof=YYYY-MM-DD]
// 输出：一行 JSON {asof,userId,total,signals:{consecutiveLowEnergy,plansDueSoon,lowEffectMethods},recommend:{class,card,psych,reason,fallback}}
import fs from 'node:fs';
import path from 'node:path';
import { recommend } from '../P-406-迷茫入口-20261230/recommend.mjs';

const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find((x) => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const input = args.find((a) => !a.startsWith('--'));
if (!input) { console.error('用法：node human-signal.mjs <dataRoot|export.json> [--userId=u-main] [--asof=YYYY-MM-DD]'); process.exit(2); }
const userId = flag('userId', 'u-main');
const asof = flag('asof', (() => { const n = new Date(); return new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); })());

function load() {
  const p = path.resolve(input);
  if (fs.statSync(p).isDirectory()) {
    const f = path.join(p, userId, 'records.jsonl');
    if (!fs.existsSync(f)) return [];
    return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l));
  }
  return JSON.parse(fs.readFileSync(p, 'utf8')).records || [];
}
const all = load();
const day = (ts) => String(ts).slice(0, 10);
const states = all.filter((r) => r.type === 'state').sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
// 连续几天（以 state 记录出现的日期为准）精力 ≤2
let consecutiveLowEnergy = 0;
const byDay = {};
states.forEach((r) => { const d = day(r.ts); const e = Number(r.data && r.data.energy); if (!isNaN(e)) byDay[d] = Math.min(byDay[d] == null ? 5 : byDay[d], e); });
const days = Object.keys(byDay).sort().reverse();
for (const d of days) { if (byDay[d] <= 2) consecutiveLowEnergy++; else break; }
const due = all.filter((r) => r.type === 'plan' && r.data && r.data.due && r.data.due >= asof && r.data.due <= new Date(Date.parse(asof) + 2 * 86400000).toISOString().slice(0, 10)).length;
const recent = all.filter((r) => r.type === 'method' && Date.parse(r.ts) >= Date.parse(asof) - 7 * 86400000);
const lowEffectMethods = recent.filter((r) => Number(r.data && r.data.effect) <= 2).length;
const answers = [];
if (consecutiveLowEnergy >= 2) answers.push('疲惫');
if (due > 3) answers.push('信息过载');
if (lowEffectMethods >= 2) answers.push('受挫');
const rec = recommend({ answers, state: states.slice(-1) });
console.log(JSON.stringify({ asof, userId, total: all.length, signals: { consecutiveLowEnergy, plansDueSoon: due, lowEffectMethods }, recommend: rec }));
