import { chromium } from 'playwright';import path from 'node:path';import { fileURLToPath, pathToFileURL } from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
await p.goto(pathToFileURL(path.join(here,'仪器3D.html')).href,{waitUntil:'load'});await p.waitForTimeout(500);
const r=await p.evaluate(()=>{const c=document.getElementById('c'),g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&(d[i]<250||d[i+1]<250||d[i+2]<250))n++;return{nonWhite:n,w:c.width,h:c.height};});
await p.screenshot({path:path.join(here,'evidence-inst3d.png')});await b.close();console.log(JSON.stringify(r));
