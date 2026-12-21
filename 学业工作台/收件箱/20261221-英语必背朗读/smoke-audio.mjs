import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const APP='E:\\高中系统工程\\学业工作台\\应用'; const port=9358, httpPort=8814;
const edge=[path.join(process.env['ProgramFiles(x86)']||'','Microsoft/Edge/Application/msedge.exe'),path.join(process.env.ProgramFiles||'','Microsoft/Edge/Application/msedge.exe')].find(p=>p&&fs.existsSync(p));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'wb-audio-')); const proc=spawn(edge,['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port='+port,'--user-data-dir='+profile,'--window-size=1440,1000','about:blank'],{stdio:'ignore'}); const server=spawn('python',['-m','http.server',String(httpPort),'--bind','127.0.0.1','--directory',APP],{stdio:'ignore'}); const sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{ let target=null; for(let i=0;i<40&&!target;i++){try{const l=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); target=l.find(x=>x.type==='page');}catch(e){} if(!target) await sleep(250);} if(!target) throw new Error('no target');
const ws=new WebSocket(target.webSocketDebuggerUrl); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;}); let seq=0; const pending=new Map(); const reqs=[]; const errs=[];
ws.onmessage=ev=>{const m=JSON.parse(ev.data); if(m.id&&pending.has(m.id)){const p=pending.get(m.id);pending.delete(m.id);m.error?p.j(new Error(JSON.stringify(m.error))):p.r(m.result);} else if(m.method==='Network.requestWillBeSent'&&m.params.request.url.includes('assets/audio/')) reqs.push(decodeURI(m.params.request.url.split('assets/audio/')[1])); else if(m.method==='Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,{r,j});ws.send(JSON.stringify({id,method,params}));});
const ev=async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text); return r.result.value;};
const wait=async(e,t=80)=>{for(let i=0;i<t;i++){try{if(await ev(e))return true;}catch(x){} await sleep(250);} return false;};
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Network.setCacheDisabled',{cacheDisabled:true});
const url=`http://127.0.0.1:${httpPort}/index.html#today`; for(let i=0;i<30;i++){try{if((await fetch(url)).ok)break;}catch(e){} await sleep(200);}
await send('Page.navigate',{url}); await wait("typeof WBSettings!=='undefined'&&typeof WBSound!=='undefined'&&document.readyState!=='loading'");
await ev(`localStorage.setItem('wb-settings-v1',JSON.stringify({base:'coldlight',theme:'day',eye:'soft',sfx:true,sfxLevel:'mid',bgm:true,bgmLevel:'mid',bgmPick:'auto',bgmTrack:'auto',duckOthers:true,sfxKit:'auto',fxTuned:1}))`);
await send('Page.reload',{ignoreCache:true}); await wait("typeof WBSettings!=='undefined'&&typeof WBSound!=='undefined'&&document.readyState!=='loading'"); await sleep(400);
// real click to unlock gesture
await send('Input.dispatchMouseEvent',{type:'mousePressed',x:400,y:300,button:'left',clickCount:1}); await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:400,y:300,button:'left',clickCount:1}); await sleep(1200);
const out={}; out.today=await ev("WBSound.state()");
// go to English recite
await ev("location.hash='#/subject/YY/recite'"); await wait("document.querySelectorAll('.recite-pick').length>0",60); await sleep(600);
out.yy1=await ev(`(()=>{const st=WBSound.state(); const pane=document.querySelector('.recite-pane:not([hidden])'); const aud=pane&&pane.querySelector('audio'); const picks=[...document.querySelectorAll('.recite-pick')].length; return {state:st,picks,paneTitle:pane&&decodeURIComponent(pane.dataset.title||''),audio:aud&&aud.getAttribute('src'),audios:[...document.querySelectorAll('.recite-pane')].filter(x=>x.querySelector('audio')).length}})()`);
// click second pick
const beforeReqs=reqs.length;
await ev(`(()=>{const p=document.querySelectorAll('.recite-pick')[1]; if(p) p.click(); return true;})()`); await sleep(1100);
out.afterPick=await ev(`(()=>{const st=WBSound.state(); const pane=document.querySelector('.recite-pane:not([hidden])'); const aud=pane&&pane.querySelector('audio'); return {state:st,paneTitle:pane&&decodeURIComponent(pane.dataset.title||''),audio:aud&&aud.getAttribute('src'),activeSfx:st.activeSfx}})()`);
out.pickReqs=reqs.slice(beforeReqs);
// click tab
await ev(`(()=>{const t=document.querySelector('.recite-pane:not([hidden]) .rtab:not(.on)'); if(t) t.click(); return true;})()`); await sleep(600);
out.afterTab=await ev("WBSound.state()");
// click 本机朗读
await ev(`(()=>{const b=document.querySelector('.recite-pane:not([hidden]) [data-action="speak-tpl"]'); if(b) b.click(); return true;})()`); await sleep(500);
out.afterSpeak=await ev(`({state:WBSound.state(), toast:(document.querySelector('.toast')||{}).textContent||'', hasSpeech:('speechSynthesis' in window)})`);
// switch base to soviet
await ev("WBSettings.set({base:'soviet'})"); await sleep(1400);
out.sovietRecite=await ev("WBSound.state()");
// switch back today soviet
await ev("location.hash='#/today'"); await sleep(1300); out.sovietToday=await ev("WBSound.state()");
// switch coldlight today
await ev("WBSettings.set({base:'coldlight'})"); await sleep(1400); out.coldToday=await ev("WBSound.state()");
out.audioReqs=[...new Set(reqs)].slice(0,25); out.errors=errs; console.log(JSON.stringify(out,null,2)); await send('Browser.close').catch(()=>{});}finally{try{proc.kill();}catch(e){} try{server.kill();}catch(e){}}