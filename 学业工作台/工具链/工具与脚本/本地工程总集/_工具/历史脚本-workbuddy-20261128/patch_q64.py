# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
anchor='  return false;'+chr(10)+'}'
i=t.find('function hasPairCore')
j=t.find(anchor,i)
assert j>0
ins=[]
ins.append('')
ins.append('  /* ★r62 规则D：教材对「细胞器/结构」一类多用「X是…」「X主要分布在…」而非「叫作X」。')
ins.append('     判据＝卡名在正文中有左边界（句读/空白/引号，或前文刚重复过同名），且紧跟判定谓词。')
ins.append('     实测全库新增 9 张、减少 0；配合 r62b 清掉 OCR「中心体中心体」重复串后全部为真定义句。 */')
ins.append('  const DB = /[，,；;。：:！？．.（）()、“”\'’「」『』、\\s]/;')
ins.append('  const DP = /^(?:是|为|指|就是|是指|指的是|即|是一种|主要由|由|分布在|主要分布)/;')
ins.append('  for (let p = b0.indexOf(nm); p >= 0; p = b0.indexOf(nm, p + nm.length)) {')
ins.append('    const prev = p === 0 ? \'\' : b0.charAt(p - 1);')
ins.append('    const dup = p >= nm.length && b0.slice(p - nm.length, p) === nm;')
ins.append('    if (!(p === 0 || DB.test(prev) || dup)) continue;')
ins.append('    if (DP.test(b0.slice(p + nm.length))) return true;')
ins.append('  }')
ins.append('  return false;')
ins.append('}')
new=t[:j]+chr(10).join(ins)+t[j+len(anchor):]
open(p,'w',encoding='utf-8').write(new)
print('ok',len(t),'->',len(new))