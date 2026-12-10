
# -*- coding: utf-8 -*-
import fitz, os, sys
start, end, tag = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
pngdir = os.path.join(r"D:\学科知识采集\temp\ocr", "png_" + tag)
os.makedirs(pngdir, exist_ok=True)
d = fitz.open(r"D:\学科知识采集\temp\math_kb2022.pdf")
n = 0
for i in range(start-1, min(end, d.page_count)):
    pix = d[i].get_pixmap(dpi=200)
    pix.save(os.path.join(pngdir, "p%03d.png" % (i+1)))
    n += 1
print("rendered", n, pngdir)
