# -*- coding: utf-8 -*-
"""第251轮落盘登记驱动（调用 register3.py，参数列表避免 shell 引号问题）。"""
import sys, subprocess, os

REG = os.path.join(os.path.dirname(os.path.abspath(__file__)), "register3.py")

args = [
    sys.executable, REG,
    "--date", "20261207",
    "--round", "251",
    "--num", "503",
    "--domain", "物理",
    "--scope", "原子物理·塞曼效应",
    "--theme", "塞曼效应三层判据分层：磁矩与能级移动层、选择定则与偏振层、反常与强场越界层的互不替代",
    "--occ", "占号留痕 1 件，全库 DUP 零命中（塞曼 3 文件/11 处、拉莫尔 6 文件/10 处均落于既有磁光与洛伦兹力卡，主题未覆盖）；gate --stage occupy --expect-cards 1 终态 PASS。",
    "--search", "web_search 单轮 1 批 10 命中，去重后纳入 8 条：A 0、A− 1、B+ 4、B 3；证据件 E1—E8 逐条定级并作三层支撑映射。",
    "--self", "八项实算：玻尔磁子三写法 9.274010e-24 J/T｜5.788382e-5 eV/T｜0.466864 cm⁻¹/T（13.996245 GHz 每特斯拉）；500 nm 处 1 T 位移 0.011672 nm；g 因子 2/3、4/3、2；钠 D1 四条 −1.3333/−0.6667/+0.6667/+1.3333 L；D2 六条 ±0.3333/±1.0000/±1.6667 L；帕邢-巴克临界场 36.84 T；分支强度比 2:1:1 与 1:1:1。",
    "--gap", "W-503-01 至 W-503-10 连续 10 条，首要为无 A 级一手文献（塞曼 1896/1897 原始论文未取）与讲义 PDF 正文未取（WF_UNSUPPORTED_CONTENT_TYPE）。",
]

r = subprocess.run(args, capture_output=True, text=True, encoding="utf-8")
print("RC=", r.returncode)
print(r.stdout)
print(r.stderr)
