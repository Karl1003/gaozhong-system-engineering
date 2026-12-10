# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_hygiene.mjs'
t=open(p,encoding='utf-8').read()
old="  for (const k of realCards) { const b = bodyOf(cards[k].ex); if (b.includes('槡')) list.push(S(k, '槡 ×' + (b.match(/槡/g) || []).length + '（应为根号 √）')); }"
print('math-sqrt anchor',t.count(old))
new="  for (const k of realCards) { const b = bodyOf(cards[k].ex); if (!b.includes('槡')) continue; list.push(S(k, '槡 ×' + (b.match(/槡/g) || []).length + '（教材抽取残留，非本卡错字；须按语义还原为 √／∛）')); }"
assert t.count(old)==1
t=t.replace(old,new)
old2="'振荡电路的固有周期和固有频率','发音现象影响下的易混词辨音']);"
print('longterm anchor',t.count(old2))
new2="'振荡电路的固有周期和固有频率','发音现象影响下的易混词辨音','焦点在x轴正半轴上的抛物线的标准方程','焦点在x轴负半轴上的抛物线的标准方程','焦点在y轴正半轴上的抛物线的标准方程','焦点在y轴负半轴上的抛物线的标准方程']);"
t=t.replace(old2,new2)
open(p,'w',encoding='utf-8').write(t)
print('patched',len(t))