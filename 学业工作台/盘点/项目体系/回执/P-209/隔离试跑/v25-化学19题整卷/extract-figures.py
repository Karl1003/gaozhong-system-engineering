import os
import pymupdf

base = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v25-化学19题整卷'
pdf_path = os.path.join(base, 'source/gk2026-hb-HX.pdf')
out_dir = os.path.join(base, 'figures')
os.makedirs(out_dir, exist_ok=True)

XREF_MAP = [
    (2, 107, 'q06-crystal.jpg'),
    (3, 138, 'q07-ring.jpg'),
    (3, 139, 'q07-supramolecule.jpg'),
    (4, 182, 'q09-mechanophore.jpg'),
    (4, 190, 'q10-reaction.jpg'),
    (5, 225, 'q11-catalytic-cycle.jpg'),
    (5, 230, 'q12-synthesis.jpg'),
    (5, 239, 'q12-apparatus.jpg'),
    (6, 276, 'q14-pulse-cell.jpg'),
    (7, 325, 'q15-distribution.jpg'),
    (7, 348, 'q16-flow.jpg'),
    (8, 409, 'q17-route-a.jpg'),
    (9, 438, 'q17-structure-i.jpg'),
    (9, 457, 'q18-apparatus.jpg'),
    (10, 528, 'q19-fig1.jpg'),
    (11, 567, 'q19-fig2.jpg'),
]

CLIP_MAP = [
    (2, (50, 52, 545, 448), 'q04-apparatus.jpg'),
    (6, (50, 150, 545, 378), 'q13-table.jpg'),
    (9, (50, 55, 545, 132), 'q17-route-b.jpg'),
]

doc = pymupdf.open(pdf_path)
for page_no, xref, name in XREF_MAP:
    raw = doc.extract_image(xref)
    if raw['ext'] != 'jpeg':
        raise SystemExit(f'unexpected format {name}: {raw["ext"]}')
    with open(os.path.join(out_dir, name), 'wb') as fh:
        fh.write(raw['image'])
    print(f'{name} page={page_no} xref={xref} bytes={len(raw["image"])}')

for page_no, rect, name in CLIP_MAP:
    page = doc[page_no - 1]
    pix = page.get_pixmap(clip=pymupdf.Rect(*rect), dpi=200)
    path = os.path.join(out_dir, name)
    pix.save(path, jpg_quality=88)
    print(f'{name} page={page_no} clip={rect} bytes={os.path.getsize(path)}')
