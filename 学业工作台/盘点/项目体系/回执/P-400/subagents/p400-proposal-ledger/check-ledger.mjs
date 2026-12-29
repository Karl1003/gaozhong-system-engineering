// 提案受理台账（p400-proposal-ledger）——只读扫描 盘点/项目体系/提案/*.md，输出每份提案的受理要素。
// 用法：node check-ledger.mjs ；写本目录 result.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const ps = path.join(root, '盘点/项目体系');
const dir = path.join(ps, '提案');
const KEYS = ['定边界', '拆结构', '找接口', '看反馈', '算权衡'];

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const items = files.map((f) => {
  const txt = fs.readFileSync(path.join(dir, f), 'utf8');
  const lines = txt.split(/\r?\n/);
  const pick = (label) => {
    const re = new RegExp('^[-*]?\\s*(?:' + label + ')[：:]');
    const l = lines.find((x) => re.test(x.trim())) || lines.slice(0, 12).find((x) => x.includes(label + '：') || x.includes(label + ':'));
    return l ? l.trim().replace(/^[-*>]\s*/, '').replace(/^\|\s*/, '').replace(/\s*\|\s*$/, '').trim() : '';
  };
  const title = (lines.find((x) => x.startsWith('#')) || '').replace(/^#+\s*/, '');
  const hit = KEYS.filter((k) => txt.includes(k)).length;
  const hasCmd = /验收命令|```/.test(txt) && /node |npm |pwsh /.test(txt);
  const hasOwner = /受理|主线|总装|P-40[0-9]|谁改/.test(txt);
  const date = (f.match(/(20\d{2})(\d{2})(\d{2})/) || []).slice(1).join('-');
  return {
    file: '提案/' + f,
    date,
    title,
    from: pick('发单'),
    to: pick('受理'),
    state: pick('状态'),
    seHit: hit,
    seOk: hit === KEYS.length,
    hasCmd,
    hasOwner,
    ok: hasCmd && hasOwner,
  };
});
const out = {
  date: new Date().toISOString().slice(0, 10),
  total: items.length,
  withSe: items.filter((i) => i.seOk).length,
  actionable: items.filter((i) => i.ok).length,
  items,
};
console.log(JSON.stringify({ total: out.total, withSe: out.withSe, actionable: out.actionable }, null, 0));
for (const i of items) console.log(`${i.ok ? 'OK ' : 'GAP'} ${i.file} 五步三刀 ${i.seHit}/5 命令:${i.hasCmd ? '有' : '无'} 受理方:${i.hasOwner ? '有' : '无'}`);
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
process.exit(0); // 只读台账，不阻断
