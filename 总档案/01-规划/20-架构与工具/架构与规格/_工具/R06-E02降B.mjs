#!/usr/bin/env node
// R06-E02降B v1.1 · 82·E-02 代工补全 glv=A 864 条降 B（2026-11-27 · 裁定单 v1.2 §五 R-06／§十四 14.2）
// 用法：node R06-E02降B.mjs [--dry] [--apply] [--json]
//   --dry   只生成 diff 清单，不写数据件（无任何参数=安全模式，只打印计划）
//   --apply 备份 .bak 后精确写入 864 处，写后校验；写入权归学科负责人
// check_id：
//   RB-01 目标集：cards[].term.src_type==='代工补全' && cards[].glv==='A' 恰 864；为 0 时走 R2 幂等闭环出口（数据 r56 已无 A）
//   RB-02 字符串级精确替换：只在目标 card 区间把首个 'glv':'A' 改 'B'，其余逐字不动
//   RB-03 守恒：cards 总数/编号集合不变；非目标条目逐字不变；顶层其他字段不变；目标除 glv 外不变
//   RB-04 --apply 后提示跑 派生字段断言.mjs --before <bak>
// owner 逻辑与思维负责人（判据执行器）；不越界代改生产数据件
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../../..');
let DATA = path.join(ROOT, '产出物/台/学业工作台/学业工作台-数据-v3.8.11.json');
const OUTDIR = path.join(ROOT, '规划/03-工作模式/R-06批次-E02-864条降B');
const DIFF = path.join(OUTDIR, 'E02-864条-diff清单.csv');
const AUDIT = path.join(OUTDIR, 'E02-864条-守恒报告.txt');
const ARGS = process.argv.slice(2);
const di = ARGS.indexOf('--data');
if (di >= 0) DATA = path.resolve(ARGS[di + 1]);
const DRY = ARGS.includes('--dry');
const APPLY = ARGS.includes('--apply');
const ASJSON = ARGS.includes('--json');
const MARK_A = '"glv":"A"';
const MARK_B = '"glv":"B"';

function fail(msg){ console.error('[FAIL] '+msg); process.exit(2); }
function scanObjEnd(s, open){
  let depth=0, inStr=false, esc=false;
  for(let i=open;i<s.length;i++){
    const ch=s[i];
    if(inStr){ if(esc){esc=false;} else if(ch==='\\'){esc=true;} else if(ch==='"'){inStr=false;} continue; }
    if(ch==='"'){inStr=true;}
    else if(ch==='{'){depth++;}
    else if(ch==='}'){depth--; if(depth===0) return i;}
  }
  return -1;
}

const raw = fs.readFileSync(DATA,'utf8');
const j = JSON.parse(raw);
const entries = Object.entries(j.cards || {});
const targets = entries.filter(e => e[1] && e[1].term && e[1].term.src_type==='代工补全' && e[1].glv==='A');

if(targets.length === 0){
  const dataRev = (j.meta && j.meta.data_rev) || '未知';
  console.log('[CLOSED] RB-01 目标集为 0，该批次已闭环（错误态已不存在），无需重跑；data_rev='+dataRev+'（R2 幂等出口，宪法 §五 第二十条）');
  process.exit(0);
}
if(targets.length !== 864) fail('RB-01 目标集应为 864，实得 '+targets.length);
const tid = new Set(targets.map(e=>e[0]));

const ck = raw.indexOf('"cards":{');
if(ck<0) fail('cards 键未找到');
const copen = ck + '"cards":'.length;
const cclose = scanObjEnd(raw, copen);
if(cclose<0) fail('cards 对象未闭合');
const body = raw.slice(copen, cclose+1);

const re = /"([A-Z]{2}-[A-Z0-9]*-\d+)":\{/g;
let m, positions=[];
while((m=re.exec(body))!==null){ positions.push({id:m[1], pos:m.index}); }
if(positions.length !== entries.length) fail('card 键扫描数 '+positions.length+' ≠ entries '+entries.length);

let changes=[], bad=[];
for(let i=0;i<positions.length;i++){
  if(!tid.has(positions[i].id)) continue;
  const seg = body.slice(positions[i].pos, i+1<positions.length?positions[i+1].pos:body.length);
  const idx = seg.indexOf(MARK_A);
  if(idx<0){ bad.push(positions[i].id+':未找到glv=A'); continue; }
  if(seg.indexOf(MARK_A, idx+1)>=0){ bad.push(positions[i].id+':多处glv=A'); continue; }
  changes.push({ id: positions[i].id, abs: copen + positions[i].pos + idx });
}
if(bad.length) fail('RB-02 区间定位异常 '+bad.slice(0,5).join(' | '));
if(changes.length !== 864) fail('RB-02 替换点应 864，实得 '+changes.length);

let out = raw;
for(const c of changes.slice().sort((a,b)=>b.abs-a.abs)){
  out = out.slice(0,c.abs) + MARK_B + out.slice(c.abs+MARK_A.length);
}

const j2 = JSON.parse(out);
if(Object.keys(j2.cards).length !== entries.length) fail('RB-03 cards 总数变化');
const t2 = targets.filter(e => j2.cards[e[0]] && j2.cards[e[0]].glv==='B').length;
if(t2 !== 864) fail('RB-03 目标改 B 数 '+t2);
for(const [k,c] of entries){ if(tid.has(k)) continue; if(JSON.stringify(j2.cards[k])!==JSON.stringify(c)) fail('RB-03 非目标被改 '+k); }
for(const k of Object.keys(j)){ if(k==='cards') continue; if(JSON.stringify(j2[k])!==JSON.stringify(j[k])) fail('RB-03 顶层字段被改 '+k); }
for(const [k,c] of targets){ const n=JSON.parse(JSON.stringify(j2.cards[k])); if(n.glv!=='B') fail('RB-03 glv未降B '+k); n.glv=c.glv; if(JSON.stringify(n)!==JSON.stringify(c)) fail('RB-03 目标其他字段被改 '+k); }

const dist=targets.reduce((a,e)=>{a[e[1].s]=(a[e[1].s]||0)+1;return a;},{});
const summary={rb01:targets.length,rb02:changes.length,rb03:'PASS',cards:entries.length,dist};
if(ASJSON) console.log(JSON.stringify(summary,null,2));
else { console.log('RB-01/02/03 PASS：目标 '+targets.length+'，替换点 '+changes.length+'，cards '+entries.length+' 不变，逐字守恒通过'); console.log('目标分布 '+JSON.stringify(dist)); }

if(!DRY && !APPLY){ console.log('安全模式：未写入。加 --dry 生成 diff 清单，加 --apply 执行写入（写入权归学科负责人）。'); process.exit(0); }

fs.mkdirSync(OUTDIR,{recursive:true});
const clean=s=>String(s==null?'':s).replace(/,/g,' ').replace(/\n/g,' ');
const lines=['id,学科,原glv,新glv,src_type,src_name,判定依据'];
for(const [k,c] of targets){ lines.push([k,clean(c.s),c.glv,'B',clean(c.term.src_type),clean(c.term.src_name),'SR-01无印刷页原文→B（裁定单§十四14.2）'].join(',')); }
fs.writeFileSync(DIFF, lines.join('\n'), 'utf8');
const report=[
 'R-06 批次 E02-864条降B · 守恒报告 · '+new Date().toISOString(),
 '数据件 '+path.relative(ROOT,DATA),
 'RB-01 目标 864（代工补全 且 glv=A）',
 'RB-02 精确替换 '+changes.length+' 处，字符串级逐字替换',
 'RB-03 cards '+entries.length+' 不变；非目标条目逐字不变；顶层其他字段不变；目标除 glv 外逐字不变',
 'diff清单 '+path.relative(ROOT,DIFF)+'（'+lines.length+' 行含表头）',
 '写入状态 '+(APPLY?'已执行 --apply':'未写入（--dry）')
].join('\n');
fs.writeFileSync(AUDIT, report, 'utf8');
if(!ASJSON) console.log('diff清单 '+path.relative(ROOT,DIFF)+' | 守恒报告 '+path.relative(ROOT,AUDIT));
if(DRY && !APPLY){ if(!ASJSON) console.log('--dry 完成：未改数据件。'); process.exit(0); }

const DAY=new Date().toISOString().slice(0,10).replace(/-/g,'');
let bak=DATA+'.bak-'+DAY; let n='a';
while(fs.existsSync(bak)){bak=DATA+'.bak-'+DAY+n; n=String.fromCharCode(n.charCodeAt(0)+1);}
fs.copyFileSync(DATA,bak);
if(!ASJSON) console.log('备份 '+path.relative(ROOT,bak));
try{
  fs.writeFileSync(DATA,out,'utf8');
  const chk = JSON.parse(fs.readFileSync(DATA,'utf8'));
  if(Object.keys(chk.cards).length!==entries.length) throw new Error('写后 cards 数异常');
  if(!ASJSON) console.log('写入完成：864 条 glv A→B。请跑：node 派生字段断言.mjs --before '+JSON.stringify(bak));
}catch(e){
  fs.copyFileSync(bak,DATA);
  fail('写入失败已回滚：'+e.message);
}
