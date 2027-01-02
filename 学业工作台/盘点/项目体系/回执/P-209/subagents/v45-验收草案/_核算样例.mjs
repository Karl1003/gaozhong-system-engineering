// 临时核算：v45 SPEC §5 固定样例 vs 题库答案（只读题库；核算完可删）
import fs from 'node:fs';
const p = 'E:/高中系统工程/学业工作台/content/quiz/banks/gk2026-hb-YY.json';
const j = JSON.parse(fs.readFileSync(p, 'utf8'));
const byN = new Map(j.items.map(it => [Number(it.n), it]));

const scripted = {
  21:'B',22:'A',23:'B',24:'A',25:null,26:'C',27:'B',28:'C',29:'C',30:'B',31:'A',32:'B',33:'A',34:'D',35:'D',
  36:'C',37:'F',38:'A',39:'D',40:'B',
  41:'C',42:'A',43:'B',44:'A',45:'A',46:'D',47:'B',48:'C',49:'A',50:'D',51:'A',52:'B',53:'D',54:'C',55:'B',
};

let correct=0, wrong=0, blank=0, objScore=0;
const detail=[];
for (let q=21;q<=55;q++){
  const it=byN.get(q);
  const ans=String(it.answer||'').trim();
  const pick=scripted[q];
  const score=parseFloat(String(it.score).replace(/[^\d.]/g,''));
  let status;
  if(pick==null){blank++;status='BLANK';}
  else if(pick===ans){correct++;objScore+=score;status='OK';}
  else {wrong++;status='WRONG';}
  detail.push({q, pick, ans, score, status, kind:it.kind, type:it.type, opts:Array.isArray(it.options)?it.options.length:it.options});
}
console.table(detail);
console.log('counts', {correct, wrong, blank, objScore});

// 题分合计
let sum21_40=0, sum41_55=0;
for(let q=21;q<=40;q++) sum21_40+=parseFloat(String(byN.get(q).score).replace(/[^\d.]/g,''));
for(let q=41;q<=55;q++) sum41_55+=parseFloat(String(byN.get(q).score).replace(/[^\d.]/g,''));
console.log('score sums 21-40:',sum21_40,'41-55:',sum41_55,'total obj:',sum21_40+sum41_55);

// 主观题分值
for(let q=56;q<=67;q++){const it=byN.get(q);console.log('SUBJ',q,it.kind,it.type,it.score,'ans=',String(it.answer).slice(0,40),'opts=',Array.isArray(it.options)?it.options.length:typeof it.options,'passLen=',(it.passage||'').length,'stemLen=',(it.stem||'').length);}

// 语法填空答案
console.log('F answers:', [56,57,58,59,60,61,62,63,64,65].map(q=>q+':'+byN.get(q).answer).join(' | '));

// 七选五 options 位置
const q36=byN.get(36);
console.log('Q36 keys:', Object.keys(q36));
console.log('Q36 passage tail:', JSON.stringify((q36.passage||'').slice(-400)));
console.log('Q36 options:', JSON.stringify(q36.options));

// 全量分数和
let all=0; for(let n=21;n<=67;n++) all+=parseFloat(String(byN.get(n).score).replace(/[^\d.]/g,''));
console.log('21-67 score total:', all, 'count:', 67-21+1);
let n20=0; for(let n=1;n<=20;n++) n20+=parseFloat(String(byN.get(n).score).replace(/[^\d.]/g,''));
console.log('1-20 score:', n20);
