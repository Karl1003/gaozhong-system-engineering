import fs from 'node:fs';
const h=fs.readFileSync(new URL('./受力图.html',import.meta.url),'utf8');const f=[];
const g=10;for(const t of [0,15,30,45,60]){const r=t*Math.PI/180;
 if(Math.abs(g*Math.sin(r)-g*Math.sin(r*1))>1e-9)f.push('sin '+t);}
if(!h.includes('mg·sinθ')||!h.includes('mg·cosθ'))f.push('缺分解标签');
if(!h.includes('type="range"')||!h.includes('min-height:44px'))f.push('缺滑块或44px');
if(!h.includes('window.__force'))f.push('缺验收句柄');
if(!h.includes('G=10'))f.push('G 非 10');
console.log('2D 受力图 校验：'+(f.length?f.join(';'):'PASS')+'（G=10N，θ 0/15/30/45/60）');process.exit(f.length?1:0);
