# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
js = r'''
import fs from 'node:fs';
import { hasPair } from 'file:///E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs';
const D=JSON.parse(fs.readFileSync('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json','utf8'));
const Q=/[“”"'‘’「」『』]/g;
const stripParen=s=>String(s).replace(/[（(][^（）()]{0,80}[）)]/g,'');
const rows=[];
for(const [k,c] of Object.entries(D.cards)){
  if(c.noncon||c.tcard) continue;
  if(c.kind==='语文条目'||c.kind==='英语条目') continue;
  let body=String(c.ex||'');
  if(body.startsWith('【')) body=body.replace(/^【[^】]*】/,'');
  if(!body||!c.c) continue;
  if(hasPair(body,c.c)) continue;
  const nmQ=String(c.c).replace(Q,'');
  const r1=hasPair(String(body).replace(Q,''),nmQ);
  const r2=hasPair(stripParen(body),c.c);
  const r12=hasPair(stripParen(String(body).replace(Q,'')),nmQ);
  if(r1||r2||r12) rows.push({k,c:c.c,r1,r2,r12,b:body.replace(/\s+/g,'').slice(0,130)});
}
console.log('candidates: '+rows.length);
for(const r of rows) console.log(r.k+' | '+r.c+' | '+(r.r1?'Q':'')+(r.r2?'P':'')+(r.r12?'QP':'')+'\n    '+r.b);
'''
open('E:/高中系统工程/产出物/台/学业工作台/_probe63.mjs','w',encoding='utf-8').write(js)
print('ok')