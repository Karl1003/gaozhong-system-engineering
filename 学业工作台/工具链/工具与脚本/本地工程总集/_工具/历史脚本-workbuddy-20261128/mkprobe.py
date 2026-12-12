# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
js = r'''
import fs from 'node:fs';
import { hasPair } from 'file:///E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs';
const D=JSON.parse(fs.readFileSync('E:/高中系统工程/产出物/台/学业工作台/学业工作台-数据-v3.8.11.json','utf8'));
const FOOT=/[\u2460-\u2473\u24EA-\u24FF]/g;
const norm=x=>String(x==null?'':x).replace(FOOT,'').replace(/\s+/g,'');
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const LAT_BEG=s=>String(s||'').replace(/^[（(][A-Za-z][A-Za-z0-9 .\-\u2019']{0,40}[）)]/,'');
function rulePrefixAfter(b0,nm){
  const re=/(?:叫作|叫做|称为|称作|称之为|称|简称|统称|所谓)/g; let m;
  while((m=re.exec(b0))){
    const after=LAT_BEG(b0.slice(m.index+m[0].length));
    if(after.startsWith(nm)) return true;
  }
  return false;
}
function ruleChengDeX(b0,nm){
  const re=new RegExp('称(?:为|作)?[^。；]{0,40}?的'+esc(nm)+'(?=[．。；，,、）)]|$)');
  return re.test(b0);
}
function ruleSentenceSubject(b0,nm){
  for(const seg of b0.split(/[。；！？．]/)){
    const t=seg.trim(); const i=t.indexOf(nm);
    if(i<0) continue;
    const rest=t.slice(i+nm.length);
    if(/^[，,]?(是|为|指|就是|是指|指的是|是一种)/.test(rest)) return true;
  }
  return false;
}
const rows=[];
for(const [k,c] of Object.entries(D.cards)){
  if(c.noncon||c.tcard) continue;
  if(c.kind==='语文条目'||c.kind==='英语条目') continue;
  let body=String(c.ex||'');
  if(body.startsWith('【')) body=body.replace(/^【[^】]*】/,'');
  const b0=norm(body), nm=norm(c.c);
  if(!b0||!nm) continue;
  if(hasPair(b0,nm)) continue;
  const r={k:k,c:c.c,pre:rulePrefixAfter(b0,nm),cheng:ruleChengDeX(b0,nm),sent:ruleSentenceSubject(b0,nm),b:b0.slice(0,150)};
  if(r.pre||r.cheng||r.sent) rows.push(r);
}
console.log('new-candidate cards: '+rows.length);
for(const r of rows) console.log(r.k+' | '+r.c+' | '+(r.pre?'PRE':'-')+(r.cheng?' CHENG':'')+(r.sent?' SENT':'')+'\n    '+r.b);
'''
open('E:/高中系统工程/产出物/台/学业工作台/_probe62.mjs','w',encoding='utf-8').write(js)
print('written')