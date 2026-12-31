import os
import pymupdf

base = 'E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/隔离试跑/v23-物理15题整卷'
pdf_path = os.path.join(base, 'source/gk2026-hb-WL.pdf')
out_dir = os.path.join(base, 'figures')
os.makedirs(out_dir, exist_ok=True)

mapping = [
    (2, 68, 'q04-vt.jpg'),
    (2, 81, 'q05-ring.jpg'),
    (3, 146, 'q07-rails.jpg'),
    (3, 165, 'q08-transformer.jpg'),
    (3, 174, 'q09-ring-two-balls.jpg'),
    (4, 199, 'q10-cliff.jpg'),
    (4, 220, 'q11-a-b.jpg'),
    (5, 255, 'q11-c.jpg'),
    (5, 260, 'q12-apparatus.jpg'),
    (6, 305, 'q13-wave.jpg'),
    (6, 330, 'q14-fields.jpg'),
    (7, 353, 'q15-track.jpg'),
]

doc = pymupdf.open(pdf_path)
for page_no, xref, name in mapping:
    raw = doc.extract_image(xref)
    if raw['ext'] != 'jpeg':
        raise SystemExit(f'unexpected format {name}: {raw["ext"]}')
    path = os.path.join(out_dir, name)
    with open(path, 'wb') as fh:
        fh.write(raw['image'])
    print(f'{name} page={page_no} xref={xref} bytes={len(raw["image"])}')
