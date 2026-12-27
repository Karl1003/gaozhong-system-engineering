import fs from 'node:fs';
const p = 'E:/高中系统工程/学业工作台/应用/index.html';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('data/stage-pack.js')) {
  s = s.replace(/(<script src="data\/final-exam\.js\?v=[^"]+"><\/script>\s*)/, '$1<script src="data/stage-pack.js?v=00000000"></script>\n');
}
if (!s.includes('src/stage-pack.js')) {
  s = s.replace(/(<script src="src\/today-start\.js\?v=[^"]+"><\/script>)/, '<script src="src/stage-pack.js?v=00000000"></script>\n$1');
}
fs.writeFileSync(p, s, 'utf8');
const html = fs.readFileSync(p, 'utf8');
console.log('data-order', html.indexOf('data/stage-pack.js'), 'src-order', html.indexOf('src/stage-pack.js'), 'today-start', html.indexOf('src/today-start.js'));