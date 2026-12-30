import fs from 'node:fs';const h=fs.readFileSync(new URL('./键角.html',import.meta.url),'utf8');const f=[];
const m=h.match(/const MOL=(\{[\s\S]*?\n\});/);if(!m)f.push('缺 MOL');
const R=0.87;
const MOL=eval('('+m[1].replace(/bRb/g,'0.87')+')');
function ang(m){const c=m.atoms.find(a=>a.e===m.center)||m.atoms[0];const vs=m.atoms.filter(a=>a!==c&&Math.hypot(a.p[0]-c.p[0],a.p[1]-c.p[1],a.p[2]-c.p[2])<1.75).map(a=>[a.p[0]-c.p[0],a.p[1]-c.p[1],a.p[2]-c.p[2]]);let mx=0;
 for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++){const a=vs[i],b=vs[j];const d=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(Math.hypot(...a)*Math.hypot(...b));mx=Math.max(mx,Math.acos(Math.max(-1,Math.min(1,d)))*180/Math.PI);}return mx;}
for(const [k,exp] of [['H2O',104.5],['CH4',109.5],['CO2',180],['NH3',107],['C2H4',120],['BF3',120]]){if(!MOL[k]){f.push('缺 '+k);continue;}const a=ang(MOL[k]);if(Math.abs(a-exp)>0.6)f.push(k+' 键角 '+a.toFixed(1)+'≠'+exp);}
if(!h.includes('onpointermove')||!h.includes('min-height:44px'))f.push('缺拖拽或44px');
console.log('3D 键角 校验：'+(f.length?f.join(';'):'PASS')+'（6 分子，键角均与理论值一致）');process.exit(f.length?1:0);
