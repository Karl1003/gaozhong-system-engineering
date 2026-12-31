import io
import json
import pathlib

import pymupdf
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
PDF = HERE / "source/gk2026-hb-SW.pdf"
OUT = HERE / "figures"
OUT.mkdir(exist_ok=True)
PREVIEW_W = 1240

SPEC = {
    "q07": (2, (92, 1236, 1016, 1500), "Q7 酶活性实验数据表"),
    "q10": (3, (78, 1026, 1150, 1308), "Q10 芒萁光合特性双柱图（含图注）"),
    "q14": (4, (64, 1160, 1100, 1478), "Q14 染色体移接与分裂时期示意"),
    "q15": (5, (92, 452, 785, 1112), "Q15 嫁接示意与实验结果表"),
    "q17": (6, (70, 380, 710, 725), "Q17 种子基因型与表型比表"),
    "q18": (6, (150, 1012, 990, 1238), "Q18 基因 A 与质粒 P 酶切图谱"),
    "q19-fig1": (7, (268, 280, 760, 502), "Q19 图 1 PCR 电泳结果"),
    "q19-fig2": (7, (140, 505, 950, 790), "Q19 图 2 融合细胞人染色体表"),
    "q19-fig3": (7, (58, 950, 235, 1102), "Q19 图 3 荧光原位杂交信号"),
    "q21": (8, (100, 852, 1005, 1150), "Q21 玉米低温响应与磷吸收四组柱图"),
    "q22-fig1": (9, (78, 342, 525, 520), "Q22 图 1 sgRNA 与靶 DNA 配对"),
    "q22-fig2": (9, (536, 340, 1025, 552), "Q22 图 2 两种 ABE 编辑效率"),
}

LUT = [255 if i >= 200 else int(i * 255 / 200) for i in range(256)]


def main():
    doc = pymupdf.open(PDF)
    cache = {}
    manifest = []
    for name, (page_no, box, label) in SPEC.items():
        if page_no not in cache:
            pix = doc[page_no - 1].get_pixmap(dpi=200, colorspace=pymupdf.csGRAY)
            cache[page_no] = Image.frombytes("L", (pix.width, pix.height), pix.samples)
        page_img = cache[page_no]
        scale = page_img.width / PREVIEW_W
        crop = page_img.crop(tuple(int(v * scale) for v in box)).point(LUT).convert("RGB")
        target = OUT / f"{name}.jpg"
        crop.save(target, "JPEG", quality=88, optimize=True)
        manifest.append({
            "name": name,
            "file": target.name,
            "label": label,
            "page": page_no,
            "previewBox": list(box),
            "size": list(crop.size),
        })
        print(name, crop.size, target.stat().st_size)
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
