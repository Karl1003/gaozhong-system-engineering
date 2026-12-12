# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
js = r'''
import fs from 'node:fs';
import { hasPair } from 'file:///E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs';
const D=JSON.parse(fs.readFileSync('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json','utf8'));
const B=/[，,；;。：:！？．.（）()、“”"'’「」『』、\s]/;
const FOOT=/[\u2460-\u2473\u24EA-\u24FF]/g;
const norm=x=>String(x==null?'':x).replace(FOOT,'').replace(/\s+/g,'');
function ruleD(b0,nm){
  let idx=0;
  while((idx=b0.indexOf(nm,idx))>=0){
    const prev=idx===0?'':b0.charAt(idx-1);
    const rest=b0.slice(idx+nm.length);
    const boundary = idx===0 || B.test(prev) || b0.slice(Math.max(0,idx-nm.length),idx)===nm;
    if(boundary && /^(是|为|指|就是|是指|指的是|即|是一种|主要由|由|分布在|主要分布)/.test(rest)) return true;
    idx+=nm.length;
  }
  return false;
}
const rows=[];
for(const [k,c] of Object.entries(D.cards)){
  if(c.noncon||c.tcard) continue;
  if(c.kind==='语文条目'||c.kind==='英语条目') continue;
  let body=String(c.ex||''); if(body.startsWith('【')) body=body.replace(/^【[^】]*】/,'');
  if(!body||!c.c) continue;
  if(hasPair(body,c.c)) continue;
  const b0=norm(body), nm=norm(c.c);
  if(ruleD(b0,nm)) rows.push({k,c:c.c,b:b0.slice(0,120)});
}
console.log('ruleD hits: '+rows.length);
for(const r of rows) console.log(r.k+' | '+r.c+'\n    '+r.b);
'''
open('E:/高中系统工程/产出物/台/学业工作台/_probe64.mjs','w',encoding='utf-8').write(js)
print('ok')