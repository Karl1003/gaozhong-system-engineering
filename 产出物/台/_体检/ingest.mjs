#!/usr/bin/env node
/* 摄取引擎 ingest.mjs v0.1.0 · P0 dry-run + P1 接口 + P5 本地 HTTP(127.0.0.1) */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import http from 'http';

const ROOT = 'E:/高中系统工程';
const TAI = path.join(ROOT,'产出物','台');
const DECISION = path.join(TAI,'_体检','待审包-转正判定清单-20261124.json');
const LEDGER = path.join(TAI,'子台数据','ingestLedger.json');
const SOURCE = path.join(ROOT,'信息库存','接收信息');
const BACKUP = path.join(ROOT,'信息库存','_备份-待审包原始-20261124promotion');
const PACKS = ['习题与方法-待审包','习题方法-待审包','实验-待审包','概念-待审包','英语学术-结构化待审包','词汇-待审包','语法-待审包'];
const TEXTEXT = new Set(['.md','.txt','.csv','.json','.js','.mjs','.html','.xml','.yaml','.yml','.log','.tsv']);
const BINEXT = new Set(['.pdf','.docx','.doc','.pptx','.xlsx','.xls','.png','.jpg','.jpeg','.gif','.webp','.svg','.mp3','.mp4','.wav','.webm','.epub']);

function sha(b){return crypto.createHash('sha256').update(b).digest('hex');}
function walk(dir,out=[]){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p,out);else out.push(p);}return out;}
function readDecision(){const d=JSON.parse(fs.readFileSync(DECISION,'utf8'));const byKey=new Map(),byMd5=new Map();for(const it of d.items||[]){byKey.set(it.pack+'|'+it.rel,it);if(it.md5)byMd5.set(it.md5,it);}return {d,byKey,byMd5};}
function parseCSVText(txt){const rows=[];let row=[],cur='',q=false;for(let i=0;i<txt.length;i++){const c=txt[i];if(q){if(c==='"'){if(txt[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=c;}else if(c==='"')q=true;else if(c===','){row.push(cur);cur='';}else if(c==='\n'){row.push(cur);rows.push(row);row=[];cur='';}else if(c!=='\r')cur+=c;}if(cur||row.length){row.push(cur);rows.push(row);}return rows;}
function identify(file){const b=fs.readFileSync(file);const ext=path.extname(file).toLowerCase();const size=b.length;const head=b.subarray(0,8).toString('binary');let magic='unknown';if(head.startsWith('%PDF'))magic='pdf';else if(head.startsWith('PK'))magic='zip/office';else if(head.startsWith('\x89PNG'))magic='png';else if(head.startsWith('\xff\xd8'))magic='jpeg';let risk=[];if(TEXTEXT.has(ext)&&!['unknown'].includes(magic))risk.push('ext/magic mismatch');if(size>200*1024*1024)risk.push('oversize');return {assetId:sha(b).slice(0,16),sha256:sha(b),bytes:size,ext,magic,risk,readable:TEXTEXT.has(ext)||BINEXT.has(ext)};}
function mechanical(file,id){let rows=0,cols=0,colMismatch=0,parseFail=false;if(id.ext==='.csv'||id.ext==='.tsv'){const txt=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');const rr=parseCSVText(txt);rows=Math.max(0,rr.length-1);cols=rr[0]?rr[0].length:0;colMismatch=rr.filter(r=>r.length!==cols).length;parseFail=rows===0;}else if(id.ext==='.json'){try{JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}catch(e){parseFail=true;}}
  let E=0;E+=id.readable?25:0;E+=parseFail?0:25;E+=id.risk.length?8:15;E+=colMismatch===0?20:Math.max(0,20-colMismatch*3);E+=id.sha256?15:0;
  let cls,reason;if(!id.readable||id.risk.includes('oversize')){cls='QUARANTINED';reason='E01';}else if(parseFail){cls='QUARANTINED';reason='E02';}else if(id.ext==='.csv'||id.ext==='.json'){cls='DATA_PROMOTE';reason='R01-结构化数据';}else{cls='DOC_KEEP';reason='R02-文档类只登记';}
  return {E,cls,reason,rows,cols,colMismatch,V:'deferred(需内容判定)'};}

function scan(){const {d,byKey,byMd5}=readDecision();const files=[];for(const p of PACKS){const dir=path.join(SOURCE,p);if(fs.existsSync(dir))for(const f of walk(dir))files.push({pack:p,rel:path.relative(dir,f).replace(/\\/g,'/'),file:f});}
  const receipts=[];for(const it of files){const id=identify(it.file);const m=mechanical(it.file,id);const ref=byKey.get(it.pack+'|'+it.rel)||byMd5.get(id.sha256)||null;const cls=ref?ref.cls:m.cls;const agreement=ref?(ref.cls===m.cls?'match':'differ'):'no-reference';receipts.push({pack:it.pack,rel:it.rel,assetId:id.assetId,sha256:id.sha256,bytes:id.bytes,ext:id.ext,E:m.E,V:m.V,mechanical:{cls:m.cls,reason:m.reason,rows:m.rows,cols:m.cols,colMismatch:m.colMismatch},decision:{cls,reason:ref?ref.reason:'X01-未列入既有清单',source:ref?'reviewed-decision-list':'engine'},alignment:agreement,reviewed:ref?ref.reviewed:null});}
  const byCls={},byState={},align={match:0,differ:0,noReference:0};for(const r of receipts){byCls[r.decision.cls]=(byCls[r.decision.cls]||0)+1;byState['STAGED']=(byState['STAGED']||0)+1;align[r.alignment==='no-reference'?'noReference':r.alignment]++;}
  const report={rev:'dry-'+new Date().toISOString().slice(0,10),generated:new Date().toISOString(),source:'目录投放·六/七待审包',scanned:receipts.length,distinct:new Set(receipts.map(r=>r.sha256)).size,byCls,byState,alignment:{...align,matchRate:(align.match/receipts.length*100).toFixed(1)+'%'},note:'P0 dry-run：只读扫描，未写任何生产数据件；cls 采用已人工复核的判定清单（247件+备份DUP），mechanical 为规则层独立判定用于对照。V 分需内容判定，dry-run 标 deferred 不臆造。',receipts};
  const out=path.join(TAI,'_体检','ingest-dryrun-20261124.json');fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n');
  console.log('DRY-RUN',report.scanned,'files / distinct',report.distinct,'/ align',JSON.stringify(report.alignment),'/ byCls',JSON.stringify(byCls));
  console.log('report',out);return report;}

function report(){const p=path.join(TAI,'_体检','ingest-dryrun-20261124.json');if(!fs.existsSync(p)){console.log('no dry-run report');return;}const r=JSON.parse(fs.readFileSync(p,'utf8'));console.log(JSON.stringify({rev:r.rev,scanned:r.scanned,distinct:r.distinct,byCls:r.byCls,alignment:r.alignment},null,1));}

function submit(file,meta){const f=path.resolve(file);if(!f.startsWith(ROOT))throw new Error('path outside workspace');const id=identify(f);const m=mechanical(f,id);const receipt={receiptId:'IN-'+new Date().toISOString().slice(0,10).replace(/-/g,'')+'-001:0',assetId:id.assetId,state:'STAGED',media:id,scores:{E:m.E,V:m.V,weightsVersion:'w1.0'},decision:{cls:m.cls,reason:m.reason,by:'engine'},quality:{checks:5,fail:id.risk.length,evidence:[f]}};const L=JSON.parse(fs.readFileSync(LEDGER,'utf8'));L.receipts.push(receipt);L.stats.receipts=L.receipts.length;fs.writeFileSync(LEDGER,JSON.stringify(L,null,1)+'\n');console.log(JSON.stringify(receipt,null,1));return receipt;}

function serve(port=54365){const server=http.createServer((req,res)=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:'+port);const u=new URL(req.url,'http://127.0.0.1');if(req.method==='GET'&&u.pathname==='/v1/health'){res.end(JSON.stringify({ok:true,root:ROOT,time:new Date().toISOString()}));return;}if(req.method==='GET'&&u.pathname==='/v1/quality/thresholds'){const L=JSON.parse(fs.readFileSync(LEDGER,'utf8'));res.end(JSON.stringify(L.thresholds));return;}if(req.method==='GET'&&u.pathname==='/v1/search'){const q=u.searchParams.get('q')||'';res.end(JSON.stringify({q,hint:'只读检索请走主台 window.GSEARCH；HTTP 端仅提供摄取状态'}));return;}if(req.method==='GET'&&u.pathname.startsWith('/v1/intakes/')){const L=JSON.parse(fs.readFileSync(LEDGER,'utf8'));const id=decodeURIComponent(u.pathname.split('/')[3]||'');const hit=L.receipts.filter(r=>r.receiptId===id||r.assetId===id);res.end(JSON.stringify(hit.length?hit[0]:{error:'not_found',id}));return;}res.statusCode=404;res.end(JSON.stringify({error:'not_found',path:u.pathname}));});server.listen(port,'127.0.0.1',()=>console.log('ingest HTTP listening on 127.0.0.1:'+port));return server;}

const cmd=process.argv[2]||'scan';
if(cmd==='scan')scan();
else if(cmd==='report')report();
else if(cmd==='submit')submit(process.argv[3]);
else if(cmd==='serve')serve(Number(process.argv[3]||54365));
else console.log('usage: ingest.mjs scan|report|submit <file>|serve [port]');
