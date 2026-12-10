# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
anchor='  return false;'+chr(10)+'}'
i=t.find('function hasPairCore')
j=t.find(anchor,i)
ins=[]
ins.append('')
ins.append('  /* ★r62 规则E：教材对「结构/成分/类群」常写成描述句（「X有的附于…」「X位于…」「X包括…三个层次」），')
ins.append('     没有系动词「是/为/指」。判据＝左边界同上，紧跟描述性谓词。实测新增 5、减少 0，五条逐条过目全为真定义。 */')
ins.append('  const DP2 = /^(?:位于|主要存在|存在于|有的|主要是|主要分布|分布在|由|包括|分为|能够|可以|具有|呈|含)/;')
ins.append('  for (let p2 = b0.indexOf(nm); p2 >= 0; p2 = b0.indexOf(nm, p2 + nm.length)) {')
ins.append('    const pv2 = p2 === 0 ? \'\' : b0.charAt(p2 - 1);')
ins.append('    const dp2 = p2 >= nm.length && b0.slice(p2 - nm.length, p2) === nm;')
ins.append('    if (!(p2 === 0 || DB.test(pv2) || dp2)) continue;')
ins.append('    if (DP2.test(b0.slice(p2 + nm.length))) return true;')
ins.append('  }')
ins.append('  return false;')
ins.append('}')
new=t[:j]+chr(10).join(ins)+t[j+len(anchor):]
open(p,'w',encoding='utf-8').write(new)
print('ok',len(new))