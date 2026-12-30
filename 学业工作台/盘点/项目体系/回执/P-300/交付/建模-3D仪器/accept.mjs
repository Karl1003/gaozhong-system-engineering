import fs from 'node:fs';const h=fs.readFileSync(new URL('./仪器3D.html',import.meta.url),'utf8');const f=[];
const m=h.match(/const INST=(\{[\s\S]*?\n\});/);const I=eval('('+m[1]+')');
if(Object.keys(I).length!==12)f.push('仪器数应为 12，实为 '+Object.keys(I).length);
for(const k of ['beaker','cylinder','tube','flask','gasjar','volflask','rflask','thermo','sepfun','dropper','evapdish','crucible'])if(!I[k])f.push('缺 '+k);
const V=k=>Math.PI*I[k].r*I[k].r*I[k].h;if(!(V('beaker')>V('tube')))f.push('体积排序异常');
if(!h.includes('onpointermove')||!h.includes('min-height:44px'))f.push('缺拖拽或44px');
if(!h.includes('window.__inst'))f.push('缺句柄');
console.log('3D 仪器 校验：'+(f.length?f.join(';'):'PASS')+'（12 件仪器；烧杯 V='+V('beaker').toFixed(3)+'，试管 V='+V('tube').toFixed(3)+'）');process.exit(f.length?1:0);
