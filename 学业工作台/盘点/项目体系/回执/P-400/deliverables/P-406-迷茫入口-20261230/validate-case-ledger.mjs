// 案例台账校验（validate-case-ledger.mjs）——只读：08 台账 + 09 模板 + 04 案例回放标注一致性。
// 用法：node validate-case-ledger.mjs ；末行 JSON {ok,checks}；exit 0/1
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const md = (f) => fs.readFileSync(path.join(here, f), 'utf8');
const t08 = md('08-案例台账.md'), t09 = md('09-案例收集模板与缺口-20261230.md'), t04 = md('04-真实案例-C01.md');
const checks = [];
const ck = (name, cond) => checks.push((cond ? 'PASS ' : 'FAIL ') + name);
const dataRows = (t) => t.split(/\r?\n/).filter((l) => /^\|\s*(C-\d+|[^|]+)\s*\|/.test(l) && !/^\|\s*-+/.test(l) && !/编号|需要/.test(l));

const main = dataRows(t08.split('## 待收集')[0]);
ck('08 主表只有 C-01 一条数据行（不编造未发生案例）', main.length === 1 && main[0].includes('C-01'));
ck('08 C-01 行标注「回放」或「模拟」', /回放|模拟/.test(main[0]));
ck('08 待收集表含 C-02 / C-03 / 真实走卡率', /C-02/.test(t08) && /C-03/.test(t08) && /真实走卡率/.test(t08));
ck('08 规则含「不记姓名」与「不做诊断」', /不记录姓名|不记姓名/.test(t08) && /不做诊断/.test(t08));
ck('04 有 §5 四步回放且标「回放」', /## 5\. 四步回放/.test(t04) && /回放/.test(t04) && /模拟/.test(t04));
const fields = ['日期', '分型', '卡号', '做了哪一步', '耗时', '之前', '之后', '记录 id', '24h 回看', '困难'];
ck('09 走卡记录卡 10 字段齐', fields.every((f) => t09.includes(f)));
ck('09 含「不编造」声明', /不编造/.test(t09));
ck('09 含走卡率定义（有 change 回看 ÷ 出卡）', /走卡率\s*=\s*有 change 回看/.test(t09));
ck('09 含三种给法（口头 / 录入器 / 数据根）', /口头/.test(t09) && /录入器/.test(t09) && /数据根/.test(t09));
ck('09 含安全资源 12356 / 12355', /12356/.test(t09) && /12355/.test(t09));
ck('09 结构示例标注「不是真实案例」', /不是真实案例/.test(t09));
ck('09 验收命令指向本脚本', t09.includes('validate-case-ledger.mjs'));

const ok = checks.every((c) => c.startsWith('PASS'));
console.log(JSON.stringify({ ok, checks }));
process.exit(ok ? 0 : 1);
