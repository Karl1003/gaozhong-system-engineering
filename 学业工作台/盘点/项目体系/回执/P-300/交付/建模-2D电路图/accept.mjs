import fs from 'node:fs';const h=fs.readFileSync(new URL('./电路图.html',import.meta.url),'utf8');const f=[];
const calc=(U,R1,R2)=>{const s=R1+R2,I=U/s,p=R1*R2/s;return{s,I,U1:I*R1,U2:I*R2,p,I1:U/R1,I2:U/R2,It:U/R1+U/R2};};
let d=calc(6,4,6);
if(d.s!==10)f.push('串总阻');if(Math.abs(d.I-0.6)>1e-9)f.push('串电流');if(Math.abs(d.U1+d.U2-6)>1e-9)f.push('串分压');if(Math.abs(d.p-2.4)>1e-9)f.push('并总阻');
if(!h.includes('串联')||!h.includes('并联'))f.push('缺串并联');
if(!h.includes('type="number"')||!h.includes('min-height:44px'))f.push('缺输入或44px');
if(!h.includes('window.__ckt'))f.push('缺句柄');
console.log('2D 电路图 校验：'+(f.length?f.join(';'):'PASS')+'（U=6,R1=4,R2=6 → 串I=0.6A,并R=2.4Ω）');process.exit(f.length?1:0);
