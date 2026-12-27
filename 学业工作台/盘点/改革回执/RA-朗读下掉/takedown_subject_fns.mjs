import fs from 'node:fs';
const fp = 'E:/高中系统工程/学业工作台/应用/src/modules/subject.js';
let t = fs.readFileSync(fp, 'utf8');
const a = '  function fmtAudioTime(sec){', b = '  function pickRecite(el){';
const i = t.indexOf(a), j = t.indexOf(b);
if (i < 0 || j < 0) throw new Error('marker missing ' + i + ' ' + j);
t = t.slice(0, i) + t.slice(j);
fs.writeFileSync(fp, t, 'utf8');
console.log('cut audio-fns', j - i);