import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const APP = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
fs.mkdirSync(path.join(OUT, 'zones', 'lab'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'contracts'), { recursive: true });
const git = (args) => execFileSync('git', args, { cwd: APP, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const lines = (s) => s.replace(/\r\n/g, '\n').split('\n').length;
function swap(src, pairs) {
  let s = src;
  for (const [a, b] of pairs) {
    const n = s.split(a).length - 1;
    if (n !== 1) throw new Error('锚点命中 ' + n + ' 次：' + a.slice(0, 80));
    s = s.replace(a, b);
  }
  return s;
}
const head = (rel) => git(['show', 'HEAD:./' + rel]);

const coachOld = head('zones/lab/lab-coach.js');
const coach = swap(coachOld, [
  [
`  stickyRestore();
  function stickySetOpen(open){
    stickyOpen=!!open;
    try{ localStorage.setItem('labStickyOpen',stickyOpen?'1':'0'); }catch(err){}
    renderSticky();
  }`,
`  function narrowNotes(){ return window.innerWidth<=720; }
  function collapseLiveNoteForNarrow(){
    if(!narrowNotes()) return;
    var b=q('#labLiveNotesDock .lnote-fixed:not(.collapsed) .lnote-fold');
    if(b) b.click();
  }
  stickyRestore();
  function stickySetOpen(open){
    stickyOpen=!!open;
    if(stickyOpen) collapseLiveNoteForNarrow();
    try{ localStorage.setItem('labStickyOpen',stickyOpen?'1':'0'); }catch(err){}
    renderSticky();
  }`
  ],
  [
`    if(focusOpen) renderFocusChrome();
    stickyClamp();
  }`,
`    if(focusOpen) renderFocusChrome();
    if(stickyOpen) collapseLiveNoteForNarrow();
    stickyClamp();
  }`
  ],
  [
`  window.addEventListener('resize',function(){ stickyClamp(); });`,
`  window.addEventListener('resize',function(){ if(stickyOpen) collapseLiveNoteForNarrow(); stickyClamp(); });`
  ],
  [
`  document.addEventListener('keydown',function(e){
    if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    var k=e.key.toLowerCase();`,
`  document.addEventListener('keydown',function(e){
    if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    var k=e.key.toLowerCase();`
  ]
]);
const basicsOld = head('zones/lab/phy-basics.js');
const basics = swap(basicsOld, [[
  "$('#lbl-mu').textContent=E?E.format(E.fracOf(phy.mu)):phy.mu.toFixed(2);",
  "$('#lbl-mu').textContent=E?E.fracOf(phy.mu):phy.mu.toFixed(2);"
]]);
const notes = fs.readFileSync(path.join(APP, 'zones/lab/lab-live-notes.js'), 'utf8');
const scene = fs.readFileSync(path.join(APP, 'zones/lab/lab-scene.css'), 'utf8');
const coachLines = lines(coach);
const contractOld = head('contracts/lab-modules.json');
const contract = swap(contractOld, [['"lab-coach.js": 1313,', '"lab-coach.js": ' + coachLines + ',']]);
if (coachLines !== 1322) throw new Error('lab-coach.js 干净版行数异常：' + coachLines);
const files = {
  'zones/lab/phy-basics.js': basics,
  'zones/lab/lab-coach.js': coach,
  'zones/lab/lab-live-notes.js': notes,
  'zones/lab/lab-scene.css': scene,
  'contracts/lab-modules.json': contract
};
const out = {};
for (const [rel, content] of Object.entries(files)) {
  const fp = path.join(OUT, rel);
  fs.writeFileSync(fp, content);
  const sha = git(['hash-object', '-w', '--', fp]).trim();
  out[rel] = { sha, lines: lines(content) };
}
fs.writeFileSync(path.join(OUT, '_manifest.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
