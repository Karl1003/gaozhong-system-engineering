import fs from 'node:fs';
const fp = 'E:/高中系统工程/学业工作台/应用/src/modules/subject.js';
let t = fs.readFileSync(fp, 'utf8');
function cut(a, b, label) {
  const i = t.indexOf(a), j = t.indexOf(b, i + a.length);
  if (i < 0 || j < 0) throw new Error('marker missing: ' + label + ' ' + i + ' ' + j);
  t = t.slice(0, i) + t.slice(j);
  console.log('cut', label, (j - i), 'chars');
}
cut('  function fmtAudioTime(sec){', '  function pickRecite(el){', 'audio-fns');
// pickRecite audio block
cut("    if (typeof pauseAllReciteAudio === 'function') pauseAllReciteAudio(box);\n", "    window.__reciteFocusTitle = t.title || '';", 'pickRecite-audio');
// bindRecite seek lines
const seekA = "      const seek = e.target && e.target.closest ? e.target.closest('[data-audio-seek]') : null;\n";
const seekB = "      if (input) applyReciteSearch(input.closest('.bibei-section'));\n";
if (!t.includes(seekA)) throw new Error('seek marker missing');
// Move seek handling removal: locate seek block after input line
const i0 = t.indexOf("      const input = e.target");
const i1 = t.indexOf("    });\n    root.addEventListener('click'", i0);
if (i0 < 0 || i1 < 0) throw new Error('bind block missing');
const blk = t.slice(i0, i1);
const keep = "      const input = e.target && e.target.closest ? e.target.closest('[data-recite-search]') : null;\n      if (input) applyReciteSearch(input.closest('.bibei-section'));\n";
if (!blk.includes('data-audio-seek')) throw new Error('no seek in block');
t = t.slice(0, i0) + keep + t.slice(i1);
console.log('cut bindRecite seek');
t = t.replace(/    initReciteAudio\([^)]*\);\n/g, '');
t = t.replace(/    if \(typeof window\.syncReaderButtons === 'function'\) window\.syncReaderButtons\(\);\n/g, '');
t = t.replace(/    root\.querySelectorAll\('audio'\)\.forEach\(a => \{ try \{ a\.pause\(\); \} catch \(e\) \{\} \}\);\n/g, '');
t = t.replace(/  WB\.reciteUi = \{ pick: pickRecite, tab: el => showReciteTab\(el\.closest\('\.recite-pane'\), el\.dataset\.tab\), showTab: showReciteTab, toggleAudio, syncAudio, pauseAllAudio: pauseAllReciteAudio \};/,
  '  WB.reciteUi = { pick: pickRecite, tab: el => showReciteTab(el.closest(\'.recite-pane\'), el.dataset.tab), showTab: showReciteTab };');
fs.writeFileSync(fp, t, 'utf8');
for (const w of ['voiceBarHtml','initReciteAudio','syncAudio','pauseAllReciteAudio','toggleAudio','speak-tpl','recite-audio','data-audio','syncReaderButtons','fmtAudioTime','pickRecite(el)']) {
  console.log(w, (t.match(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length);
}