import { chromium } from 'playwright';import fs from 'node:fs';import path from 'node:path';import { fileURLToPath, pathToFileURL } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const FILES=['建模-1D曲线/1D曲线.html','建模-2D受力图/受力图.html','建模-2D电路图/电路图.html','建模-2D细胞结构/细胞结构.html','建模-3D键角/键角.html','建模-0D式量/式量卡.html'];
const b=await chromium.launch();const out=[];
for(const f of FILES){const p=await b.newPage({viewport:{width:1280,height:900}});const errs=[];p.on('pageerror',e=>errs.push(String(e).slice(0,120)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,120));});
 await p.goto(pathToFileURL(path.join(here,f)).href,{waitUntil:'load'});await p.waitForTimeout(400);
 const r=await p.evaluate(()=>{const cs=[...document.querySelectorAll('canvas')];let n=0;for(const c of cs){try{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&(d[i]<250||d[i+1]<250||d[i+2]<250))n++;}catch(e){}}return{canvas:cs.length,nonWhite:n,sw:document.documentElement.scrollWidth,iw:innerWidth};});
 out.push({f,...r,errs});await p.close();}
await b.close();fs.writeFileSync(path.join(here,'渲染复核-report.json'),JSON.stringify(out,null,1));
for(const x of out)console.log(x.f,'| canvas',x.canvas,'| nonWhite',x.nonWhite,'| 横向溢出',x.sw>x.iw,'| 错误',x.errs.length,x.errs[0]||'');
