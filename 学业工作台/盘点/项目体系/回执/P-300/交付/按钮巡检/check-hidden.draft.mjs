#!/usr/bin/env node
// 诊断：25 条 timeout 是否为「不可见按钮」造成（只读页面）
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const here = path.dirname(fileURLToPath(import.meta.url)); const ROOT = path.resolve(here, '../../../../../../');
const PAGES = ['物理演示.html','化学演示.html','生物演示.html','数学演示.html','模型演示.html','全真实验室.html','实验目录.html','分步演示.html'];
const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml' };
const server = http.createServer((req,res)=>{const rel=decodeURIComponent(req.url.split('?')[0]);const fp=path.join(ROOT,rel);
 if(!fp.startsWith(ROOT)||!fs.existsSync(fp)||fs.statSync(fp).isDirectory()){res.writeHead(404);res.end('404');return;}
 res.writeHead(200,{'Content-Type':MIME[path.extname(fp)]||'application/octet-stream'});fs.createReadStream(fp).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const base='http://127.0.0.1:'+server.address().port+'/应用/zones/lab/';
const b=await chromium.launch(); const out={when:new Date().toISOString(),pages:[]};
for(const p of PAGES){const pg=await b.newPage({viewport:{width:1280,height:800}});await pg.goto(base+p,{waitUntil:'load'});await pg.waitForTimeout(800);
 const r=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('button,[role="button"]')];const vis=[],hid=[];
  for(const el of bs){const t=(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' ').slice(0,30);const rc=el.getBoundingClientRect();
   const hidden=el.offsetParent===null||rc.width===0||rc.height===0||getComputedStyle(el).visibility==='hidden';
   (hidden?hid:vis).push(t);}
  return {visible:vis.length,hidden:hid.length,hiddenLabels:hid};});
 out.pages.push({page:p,...r}); await pg.close();}
await b.close(); server.close(); fs.writeFileSync(path.join(here,'hidden-report.json'),JSON.stringify(out,null,1));
for(const x of out.pages)console.log(x.page,'visible',x.visible,'hidden',x.hidden,'|',x.hiddenLabels.slice(0,6).join(' / '));
