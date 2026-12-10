# -*- coding: utf-8 -*-
"""第204轮占号：447/448  只增不改，追加前备份，显式 CRLF，事后校验"""
import os, shutil, time

ROOT = r'D:\学科知识采集'
TZ = r'D:\学科知识采集\台账'
ts = time.strftime('%Y%m%d-%H%M%S')

SEG_STATE = """### 第204轮（2026-12-03）占号 447/448 —— 编号制声明 KJ-20261203-447、KJ-20261203-448（建卡轮，占号在先；本轮不落正文，本轮三目录 0 件）
- 选题：447 化学·分析化学：比尔-朗伯定律的成立条件与三类偏离；448 生物·分子生物学：限制性内切酶的识别—切割判据与星号活性条件。
- 界分：447 与 388 号卡（朗缪尔单层吸附与BET多分子层）、394 号卡（缓冲溶液与亨德森-哈塞尔巴尔赫关系的适用边界）、417 号卡（胶体与表面活性剂）、309 号卡（能斯特方程与标准电极电位的约定链）分层，只讲吸光度—浓度线性关系的成立前提、偏离类型与归因路径，不重述吸附等温式、酸碱平衡与电极电位；448 与 294 号卡（酶动力学米氏方程原始推导）、442 号卡（可逆抑制三型与米氏参数判据）、363 号卡（光合Z方案的建立）、422 号卡（神经冲动与突触传递）分层，只讲内切酶识别序列判据、切割位点与星号活性的触发条件，不重述酶动力学参数体系、能量代谢链与电信号传递。
- 纪律：本节仅供门禁解析本轮声明编号，落盘阶段编号仍以三目录实件为凭；段内不引用任何历史完整编号，历史卡号一律以「N 号卡＋题名」指代。
"""

SEG_INDEX = """### 第204轮（2026-12-03）占号 447/448 —— 编号制声明 KJ-20261203-447、KJ-20261203-448（建卡轮，占号在先；本轮不落正文，本轮三目录 0 件）
- 选题：447 化学·分析化学：比尔-朗伯定律的成立条件与三类偏离；448 生物·分子生物学：限制性内切酶的识别—切割判据与星号活性条件。
- 界分：447 与 388 号卡、394 号卡、417 号卡、309 号卡分层，只讲吸光度—浓度线性关系的成立前提、偏离类型与归因路径，不重述吸附等温式、酸碱平衡与电极电位；448 与 294 号卡、442 号卡、363 号卡、422 号卡分层，只讲内切酶识别序列判据、切割位点与星号活性的触发条件，不重述酶动力学参数体系、能量代谢链与电信号传递。
- 纪律：本节仅供门禁解析本轮声明编号，落盘阶段编号仍以三目录实件为凭；段内不引用任何历史完整编号，历史卡号一律以「N 号卡＋题名」指代。
"""


def bare_lf(b):
    return b.count(b'\n') - b.count(b'\r\n')


def append(name, seg):
    p = os.path.join(TZ, name)
    before = open(p, 'rb').read()
    shutil.copy2(p, p + '.bak_' + ts)
    bl0 = bare_lf(before)
    body = seg.replace('\r\n', '\n').replace('\n', '\r\n').encode('utf-8')
    prefix = b''
    if not before.endswith(b'\n'):
        prefix = b'\r\n'
    data = before + prefix + body.encode() if False else before + prefix + body
    open(p, 'wb').write(data)
    after = open(p, 'rb').read()
    ok_prefix = after.startswith(before)
    bl1 = bare_lf(after)
    print(f'[{name}] {len(before)} -> {len(after)} B | startswith(prev)={ok_prefix} | bare_LF {bl0} -> {bl1} | 增量 {bl1-bl0}')
    return ok_prefix and bl1 == bl0


ok1 = append('索引.md', SEG_INDEX)
ok2 = append('状态.md', SEG_STATE)
print('追加校验:', 'PASS' if (ok1 and ok2) else 'FAIL')

# 尾部回显
for n in ['索引.md', '状态.md']:
    b = open(os.path.join(TZ, n), 'rb').read()
    tail = b.decode('utf-8').strip().split('\r\n')[-4:]
    print('---', n, '尾部 4 行 ---')
    for l in tail:
        print('   ', l[:120])
