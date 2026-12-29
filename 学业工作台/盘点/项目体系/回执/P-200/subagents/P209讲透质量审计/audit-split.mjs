// 顿号误切 / 引号括号截断的「确认级」检测（只读）。
// 判据（任一）：
//  A. 括号不配对：仅查（）、「」、“”、《》——区间记号 (0,1] / [0,2) 属合法半开半闭，不查 [] 与 ()。
//  B. 顿号误切：连续两项 a+b 拼回原文（a + '、' + b 出现在 original.gaokao），且
//     a 长度 ≤ 16 且不含谓语动词（当/混/归/算/判/用/写/成/为/是/对调/忽略/忘记/漏/误/选错/不/只/…）→ 判 a 为被截断的半句；
//     或 b 以小写拉丁字母/数字开头（续接前项的符号/数字），或 b 是全 ASCII 短词（纯符号项，如 SO₂ / CCl₄ / min）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const D = path.dirname(fileURLToPath(import.meta.url));
const EXAM = 'E:/高中系统工程/学业工作台/content/knowledge/exam-structured';
const raw = {};
for (const f of ['YW', 'SX', 'YY', 'WL', 'HX', 'SW', 'unassigned']) {
  for (const r of JSON.parse(fs.readFileSync(path.join(EXAM, f + '.json'), 'utf8')).records) raw[r.id] = r;
}
const bal = (s) => { const p = [['（', '）'], ['「', '」'], ['“', '”'], ['《', '》']]; return p.every(([l, r]) => s.split(l).length === s.split(r).length); };
const PRED = /当|混|归|算|判别|判定|判|用|写|成|为|是|对调|忽略|忘记|漏|误|选错|不|只|错|颠倒|搞反|说反|纳入|排除|等同|看成|当作|当成|说成|理解为|导致|造成|被|把.*成|记反|套用|计算|答题|作答|答|超限|缺项|失衡|失真|笼统|过宽|断层|堆砌|冲突|无所指/;
const asciiShort = (s) => /^[\x20-\x7E₀-₉⁰-⁹°℃·]+$/.test(s) && [...s].length <= 6;
const out = [];
for (const id of Object.keys(raw)) {
  const r = raw[id]; const f = r.fields || {}; const orig = r.original.gaokao || '';
  for (const [k, label] of [['steps', '步骤'], ['pitfalls', '易错'], ['angles', '题面'], ['motherQuestions', '母题'], ['examples', '示例']]) {
    const arr = (f[k] || []).map((x) => x.text);
    const quoteBad = []; const pairs = [];
    for (let i = 0; i < arr.length; i++) if (!bal(arr[i])) quoteBad.push(arr[i]);
    for (let i = 0; i + 1 < arr.length; i++) {
      const a = arr[i], b = arr[i + 1];
      if (!orig.includes(a + '、' + b)) continue;
      const aNoPred = [...a].length <= 16 && !PRED.test(a);
      const bLower = /^[a-z0-9]/.test(b);
      const bAscii = asciiShort(b);
      if (aNoPred || bLower || bAscii) pairs.push({ a, b, why: [aNoPred ? 'a无谓语' : '', bLower ? 'b以符号/数字起' : '', bAscii ? 'b纯符号短项' : ''].filter(Boolean).join('+') });
    }
    if (quoteBad.length || pairs.length) out.push({ id, subject: r.subject, name: r.name, field: label, quoteBad, pairs });
  }
}
fs.writeFileSync(path.join(D, 'audit-split.json'), JSON.stringify(out, null, 1), 'utf8');
const ids = [...new Set(out.map((x) => x.id))];
console.log('confirmed bad-split records:', ids.length, 'field hits:', out.length);
for (const x of out) console.log(x.id, x.subject, '|', x.name, '|', x.field, '|', x.pairs.map((p) => `«${p.a}»+«${p.b}»(${p.why})`).join(' ; ') || '', x.quoteBad.length ? `| 引号不配: ${x.quoteBad.join(' || ')}` : '');