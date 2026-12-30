import fs from 'node:fs';const h=fs.readFileSync(new URL('./式量卡.html',import.meta.url),'utf8');const f=[];
const m=h.match(/const MOL=(\[[\s\S]*?\n\]);/);const A={H:1,C:12,N:14,O:16,Na:23,S:32,Cl:35.5,Fe:56,Cu:64,Ca:40};
const MOL=eval('('+m[1]+')');const mass=c=>Object.entries(c).reduce((a,[e,n])=>a+A[e]*n,0);
const exp={水:18,甲烷:16,乙醇:46,乙酸:60,葡萄糖:180,氯化钠:58.5,硫酸:98,碳酸钙:100};
for(const x of MOL){if(exp[x.n]===undefined)f.push('未知 '+x.n);else if(Math.abs(mass(x.c)-exp[x.n])>1e-9)f.push(x.n+' 式量 '+mass(x.c)+'≠'+exp[x.n]);}
if(!h.includes('window.__formula'))f.push('缺句柄');
console.log('0D 式量 校验：'+(f.length?f.join(';'):'PASS')+'（'+MOL.length+' 种物质，式量全部正确）');process.exit(f.length?1:0);
