import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const APP='E:\\高中系统工程\\学业工作台\\应用'; const port=9351, httpPort=8807;
const edge=[path.join(process.env['ProgramFiles(x86)']||'','Microsoft/Edge/Application/msedge.exe'),path.join(process.env.ProgramFiles||'','Microsoft/Edge/Application/msedge.exe')].find(p=>p&&fs.existsSync(p));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'wb-eye-'));
const proc=spawn(edge,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore'});
const server=spawn('python',['-m','http.server',String(httpPort),'--bind','127.0.0.1','--directory',APP],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let target=null; for(let i=0;i<40&&!target;i++){try{const l=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); target=l.find(x=>x.type==='page');}catch(e){} if(!target) await sleep(250);}
 const ws=new WebSocket(target.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
 let seq=0; const pending=new Map(); ws.onmessage=ev=>{const m=JSON.parse(ev.data); if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.j(new Error(JSON.stringify(m.error))):p.r(m.result);}};
 const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,{r,j});ws.send(JSON.stringify({id,method,params}));});
 const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text); return r.result.value;};
 const wait=async(e,t=60)=>{for(let i=0;i<t;i++){try{if(await ev(e))return true;}catch(x){} await sleep(250);} return false;};
 await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Network.setCacheDisabled',{cacheDisabled:true});
 const url=`http://127.0.0.1:${httpPort}/index.html#today`; for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break;}catch(e){} await sleep(200);}
 await send('Page.navigate',{url}); await wait("typeof WBSettings!=='undefined'&&document.readyState!=='loading'"); await sleep(500);
 await ev("localStorage.setItem('wb-settings-v1',JSON.stringify({base:'coldlight',theme:'day',eye:'soft',sfx:false,bgm:false,fxTuned:1}))"); await send('Page.reload',{ignoreCache:true}); await wait("typeof WBSettings!=='undefined'&&document.readyState!=='loading'"); await sleep(700);
 await ev('WBSettings.open()'); await sleep(400);
 const info=await ev(`(()=>{const g=document.querySelector('[data-seg="eye"]'); if(!g) return {found:false}; const bs=[...g.querySelectorAll('button')].map(b=>({v:b.dataset.v,on:b.classList.contains('on'),t:b.textContent})); const box=g.closest('.wb-row'); return {found:true,bs,row:box?box.innerText.slice(0,120):''}})()`);
 const before=await ev("document.documentElement.dataset.eye");
 const click=await ev(`(()=>{const b=document.querySelector('[data-seg="eye"] [data-v="deep"]'); if(!b) return 'no-btn'; b.click(); return document.documentElement.dataset.eye;})()`);
 await sleep(300);
 const after=await ev("document.documentElement.dataset.eye");
 const cs=await ev("(()=>{const s=getComputedStyle(document.documentElement); return {veil:s.getPropertyValue('--eye-veil').trim(),edge:s.getPropertyValue('--eye-edge').trim(),plate:s.getPropertyValue('--cl-plate-a').trim()}})()");
 const save=await ev(`(()=>{const b=[...document.querySelectorAll('.wb-btn')].find(x=>/保存并应用/.test(x.textContent)); if(!b) return 'no-save'; b.click(); return 'clicked';})()`); await sleep(500);
 const stored=await ev("JSON.parse(localStorage.getItem('wb-settings-v1')||'{}').eye");
 console.log(JSON.stringify({info,before,click,after,cs,save,stored,htmlEye:await ev("document.documentElement.dataset.eye")},null,2));
 await send('Browser.close').catch(()=>{});
}finally{try{proc.kill();}catch(e){} try{server.kill();}catch(e){}}
