# -*- coding: utf-8 -*-
import io,sys
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
p='E:/高中系统工程/产出物/台/学业工作台/gen_quality.mjs'
t=open(p,encoding='utf-8').read()
old='  return false;\n}\n\n/* ---- 在途外包包归属'
print('anchor count',t.count(old))
new = r'''  /* ★r62 规则A（PRE）：cue 后紧跟卡名且卡名后即断句或接「或…」。
     教材定义常写「一种叫作验电器的简单装置」「这称为乳腺生物反应器或乳房生物反应器」，
     旧判据要求 cue 后短语与卡名完全相等（或仅差后缀 ≤6），遇到「或/逗号/句号」即判失败。
     ★必须有断字守卫：SW-GN-129「…也称为下丘脑—垂体—甲状腺轴」会因 startsWith(下丘脑) 假命中，
     SW-GN-167「称为神经—体液调节」同理；故卡名后紧跟「—、－、-、、、和、与、及、／、/」一律不算。
     实测全库新增 3 张、减少 0（SX-GN-009 单调递增区间／WL-GN-147 验电器／SW-GN-225 乳腺生物反应器），
     三条都是真定义；两个已知假阳性（SW-GN-129／SW-GN-167）被断字守卫挡掉。 */
  {
    const PRECUE = /(?:叫作|叫做|称为|称作|称之为|简称|统称|所谓|称)/g;
    const STOP = /[—–－\-、和与及／\/]/;
    let m5;
    while ((m5 = PRECUE.exec(b0))) {
      const after = LAT_BEG(b0.slice(m5.index + m5[0].length));
      if (!after.startsWith(nm)) continue;
      const nxt = after.charAt(nm.length);
      if (nxt && STOP.test(nxt)) continue;
      return true;
    }
  }
  /* ★r62 规则B（CHENG 的X）：cue 与卡名之间可以夹逗号列举（「数（a＋b）／2称为a，b的算术平均值」），
     旧 CHENG 的 Y 段遇逗号即截断，只能取到「a」。新判据只要求「称…（含逗号）…的卡名」出现在同一句内。
     实测全库新增 5 张、减少 0（SX-GN-022 最大值／SX-GN-277 几何平均值／SX-GN-282 算术平均值／
     SX-GN-290 元素／SX-GN-306 必要条件），五条都是真定义。 */
  {
    const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('称(?:为|作)?[^。；！？]{0,40}?的' + esc + '(?=[．。；，,、）)]|$)').test(b0)) return true;
  }
  return false;
}

/* ---- 在途外包包归属'''
assert t.count(old)==1
t=t.replace(old,new)
open(p,'w',encoding='utf-8').write(t)
print('patched gen_quality.mjs', len(t))