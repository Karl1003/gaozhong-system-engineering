import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const appPath = resolve(here, '../site/app.js');
const source = readFileSync(appPath, 'utf8');

let fail = 0;
let pass = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name}${detail ? ' · ' + detail : ''}`); }
}

const body = /function scheduleParseLoose\(value\)[\s\S]*?\n  \}/.exec(source);
check('scheduleParseLoose 存在', Boolean(body));
if (body) {
  const scheduleParseLoose = new Function(`${body[0]}; return scheduleParseLoose;`)();
  const cases = [
    ['9', '09:00'], ['10', '10:00'], ['1', '01:00'], ['0', '00:00'],
    ['9:5', '09:05'], ['930', '09:30'], ['1005', '10:05'], ['10：30', '10:30'],
    ['24', ''], ['9:70', ''], ['abc', ''], ['', '']
  ];
  for (const [input, want] of cases) {
    const got = scheduleParseLoose(input);
    check(`解析 ${JSON.stringify(input)} → ${JSON.stringify(want)}`, got === want, `得到 ${JSON.stringify(got)}`);
  }
}

check('节次时间不再用原生 type="time"', !/class="period-(start|end)"[^>]*type="time"/.test(source));
check('节次时间带宽松输入属性', /class="period-start" type="text" inputmode="numeric"/.test(source));
check('对比只提醒不拦截', /提醒：结束时间不晚于开始时间/.test(source));

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
