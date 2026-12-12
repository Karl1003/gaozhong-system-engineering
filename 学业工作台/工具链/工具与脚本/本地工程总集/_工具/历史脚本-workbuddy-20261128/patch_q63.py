# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
assert t.count('export function hasPair(body, name) {')==1
t=t.replace('export function hasPair(body, name) {','function hasPairCore(body, name) {')
anchor='/* ---- 在途外包包归属'
assert t.count(anchor)==1
wrapper=[]
wrapper.append('/* ★r62 规则C：引号与括注归一。教材定义常把术语写成「“回归线”是指…」「灭菌（sterilization）则是指…」，')
wrapper.append('   卡名本身不带引号/英文括注，旧判据按整串比对必失败。做法＝core 判据跑三遍变体（去引号／去括注／两者都去），')
wrapper.append('   任一命中即算；实测全库新增 9 张、减少 0，九条全是真定义（价层电子对／氧化剂／A与B相等／回归线／击穿／')
wrapper.append('   圆频率／灭菌／传感器／基本粒子）。 */')
wrapper.append('export function hasPair(body, name) {')
wrapper.append('  if (hasPairCore(body, name)) return true;')
wrapper.append('  const QS = /[“”"\'‘’「」『』]/g;')
wrapper.append('  const stripP = s => String(s).replace(/[（(][^（）()]{0,80}[）)]/g, \'\');')
wrapper.append('  const b1 = String(body == null ? \'\' : body), n1 = String(name == null ? \'\' : name);')
wrapper.append('  const bq = b1.replace(QS, \'\'), nq = n1.replace(QS, \'\');')
wrapper.append('  const variants = [[bq, nq], [stripP(b1), n1], [stripP(bq), nq]];')
wrapper.append('  for (const pair of variants) {')
wrapper.append('    if (pair[0] === b1 && pair[1] === n1) continue;')
wrapper.append('    if (!pair[0] || !pair[1]) continue;')
wrapper.append('    if (hasPairCore(pair[0], pair[1])) return true;')
wrapper.append('  }')
wrapper.append('  return false;')
wrapper.append('}')
wrapper.append('')
t=t.replace(anchor, chr(10).join(wrapper)+chr(10)+anchor)
open(p,'w',encoding='utf-8').write(t)
print('patched',len(t))