import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'E:/高中系统工程';
const OUT = path.resolve(process.argv[2]);
const REL = '学业工作台/应用/zones/lab/model-kit.js';
const raw = execFileSync('git', ['show', 'HEAD:' + REL], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString('utf8').replace(/\r\n/g, '\n');
let src = raw;
const rep = (a, b) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error('锚点命中 ' + n + ' 次：' + a.slice(0, 60)); src = src.replace(a, b); };
rep(
  "    drag:null, hover:null, modeBound:false, loopStarted:false\n  };",
  "    drag:null, hover:null, modeBound:false, loopStarted:false, raf:0\n  };"
);
rep(
  "  function loop(){\n    if(panel && panel.style.display!=='none'){\n      if(state.autoRotate && !state.drag){ state.yaw+=0.0045; }\n      draw();\n    }\n    requestAnimationFrame(loop);\n  }",
  "  function reduced(){ return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }\n  function kitActive(){ return !!(panel && !panel.hidden && panel.style.display!=='none' && (!panel.getClientRects || panel.getClientRects().length)); }\n  function loop(){ state.raf=0; if(!kitActive()) return; if(state.autoRotate && !state.drag && !reduced()) state.yaw+=0.0045; draw(); if(!reduced()) state.raf=requestAnimationFrame(loop); }\n  function wakeKit(){ if(!kitActive()){ if(state.raf){ cancelAnimationFrame(state.raf); state.raf=0; } return; } if(reduced()){ draw(); return; } if(!state.raf) state.raf=requestAnimationFrame(loop); }"
);
rep(
  "    if(!state.loopStarted){ state.loopStarted=true; requestAnimationFrame(loop); }",
  "    if(!state.loopStarted){ state.loopStarted=true; }\n    wakeKit();"
);
fs.mkdirSync(OUT, { recursive: true });
const fp = path.join(OUT, 'model-kit.js');
fs.writeFileSync(fp, src, 'utf8');
const lines = src.split('\n').length;
console.log(JSON.stringify({ file: fp, lines, crlf: /\r/.test(src), hasRaf: src.includes('wakeKit()') }, null, 2));
