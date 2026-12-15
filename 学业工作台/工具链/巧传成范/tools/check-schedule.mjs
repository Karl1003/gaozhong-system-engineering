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

const htmlPath = resolve(here, '../site/index.html');
const html = readFileSync(htmlPath, 'utf8');
for (const id of ['scheduleImport', 'scheduleImportBox', 'scheduleImportText', 'scheduleImportApply', 'scheduleFilePick', 'scheduleFile']) {
  check(`导入控件 ${id}`, html.includes(`id="${id}"`));
}

function grab(name) {
  const hit = new RegExp(`function ${name}\\([^)]*\\)[\\s\\S]*?\\n  \\}`).exec(source);
  return hit ? hit[0] : '';
}
const parserNames = ['scheduleImportTable', 'scheduleDayIndex', 'schedulePeriodIndex', 'scheduleEnsurePeriods', 'scheduleImportApply'];
const parserBodies = parserNames.map(grab).join('\n');
check('导入解析函数齐全', parserBodies.length > 0 && parserNames.every((n) => parserBodies.includes('function ' + n)));

if (parserBodies) {
  function runImport(text) {
    const factory = new Function(`
      var SCHEDULE_PERIODS = [
        { no: '1', start: '08:00', end: '08:45', time: '08:00' },
        { no: '2', start: '08:55', end: '09:40', time: '08:55' }
      ];
      var SCHEDULE_DATA = {};
      var SCHEDULE_WEEK = '2026-12-14';
      var scheduleParseLoose = function (v) {
        var t = String(v == null ? '' : v).trim();
        var m = /^(\\d{1,2}):(\\d{2})$/.exec(t);
        return m ? (String(m[1]).padStart(2, '0') + ':' + m[2]) : '';
      };
      var scheduleAddMinutes = function (time, minutes) {
        var m = /^(\\d{1,2}):(\\d{2})$/.exec(time || '');
        if (!m) return '08:45';
        var total = Number(m[1]) * 60 + Number(m[2]) + minutes;
        return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
      };
      var scheduleSavePeriods = function () {};
      var scheduleWeekData = function () { return SCHEDULE_DATA[SCHEDULE_WEEK] || {}; };
      var scheduleCurrentWeek = function () { return SCHEDULE_WEEK; };
      var scheduleSave = function () {};
      var scheduleRender = function () {};
      var updateConsoleSchedule = function () {};
      var scheduleImportStatus = function () {};
      var window = { confirm: function () { return true; } };
      ${parserBodies}
      var used = scheduleImportApply(${JSON.stringify(text)});
      return { used: used, cells: SCHEDULE_DATA[SCHEDULE_WEEK] || {} };
    `);
    return factory();
  }

  const matrix = runImport('节次,周一,周二\n1,数学,语文\n2,物理,\n3,化学,生物');
  check('矩阵导入格数', matrix.used === 5, `得到 ${matrix.used}`);
  check('矩阵：周一第1节', matrix.cells['0-0'] === '数学', JSON.stringify(matrix.cells['0-0']));
  check('矩阵：周二第3节', matrix.cells['1-2'] === '生物', JSON.stringify(matrix.cells['1-2']));
  check('矩阵：自动补第3节', matrix.cells['0-2'] === '化学', JSON.stringify(matrix.cells['0-2']));

  const long = runImport('星期,节次,课程\n周二,2,物理\n周日,1,复盘');
  check('长表导入格数', long.used === 2, `得到 ${long.used}`);
  check('长表：周二第2节', long.cells['1-1'] === '物理', JSON.stringify(long.cells['1-1']));
  check('长表：周日第1节', long.cells['6-0'] === '复盘', JSON.stringify(long.cells['6-0']));
}

console.log(`\n${pass} PASS / ${fail} FAIL`);
process.exit(fail ? 1 : 0);
