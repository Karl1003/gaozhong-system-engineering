import sys, re
sys.path.insert(0, r"D:\高中系统工程\python-libs")
import fitz
from toc_align import norm, toc_pages, entries_from_lines, parse_physics_block
base = r"E:\高中系统工程\学业工作台\料\教材资产\教材PDF完整版"
for sub, folder, name in [("化学","化学","化学-必修第一册.pdf"),("数学","数学","数学-必修第一册（人教A版）.pdf")]:
    doc = fitz.open(f"{base}\\{folder}\\{name}")
    print(sub, "pages", toc_pages(doc))
    for i in range(2, 8):
        t = norm(doc[i].get_text("text"))
        lines=[x.strip() for x in t.splitlines() if x.strip()]
        d=sum(1 for l in lines if re.fullmatch(r"[0-9]{1,4}", l))
        cjk=sum(1 for c in t if "一"<=c<="龥")
        num=sum(1 for l in lines if re.search(r"[0-9]{1,3}$", l))
        print(f"  p{i+1}: lines={len(lines)} digits_only={d} cjk={cjk} numbered={num}")
    doc.close()
