import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import { fileURLToPath } from 'node:url';import { chromium } from 'playwright';
const here=path.dirname(fileURLToPath(import.meta.url)),ROOT=path.resolve(here,'../../../../../../');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'};
const s=http.createServer((q,r)=>{const fp=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!fp.startsWith(ROOT)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){r.writeHead(404);r.end('404');return;}r.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream'});fs.createReadStream(fp).pipe(r);});
await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port+'/应用/zones/lab/';
const b=await chromium.launch();const out=[];
const TARGETS={'数学演示.html':['导数与单调性','二项分布与概率','立体几何与 2.5D 投影','复数与复平面'],'物理演示.html':['题图转模拟','教材核心实验台','运动与电磁图像'],'模型演示.html':['复位视角'],'全真实验室.html':['第一人称漫游','物理 物理实验区'],'分步演示.html':['随机一个']};
for(const [p,labels] of Object.entries(TARGETS)){const pg=await b.newPage({viewport:{width:1280,height:800}});await pg.goto(base+p,{waitUntil:'load'});await pg.waitForTimeout(1000);
 const r=await pg.evaluate((labels)=>labels.map(t=>{const el=[...document.querySelectorAll('button,[role="button"]')].find(e=>((e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').startsWith(t)));if(!el)return{t,found:false};
  const rc=el.getBoundingClientRect(),cx=rc.left+rc.width/2,cy=rc.top+rc.height/2,top=document.elementFromPoint(cx,cy);
  return{t,found:true,w:Math.round(rc.width),h:Math.round(rc.height),pe:getComputedStyle(el).pointerEvents,topmost:top?(top.tagName+'.'+String(top.className).slice(0,30)):null,same:top===el||el.contains(top)};}),labels);
 out.push({page:p,items:r});await pg.close();}
await b.close();s.close();fs.writeFileSync(path.join(here,'topmost-report.json'),JSON.stringify(out,null,1));
for(const x of out)for(const i of x.items)console.log(x.page,i.t,'| found',i.found,'| w×h',i.w+'×'+i.h,'| topmost',i.topmost,'| same',i.same);
