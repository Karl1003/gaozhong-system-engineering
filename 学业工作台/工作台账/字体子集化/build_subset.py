import os, subprocess, sys, json
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
ROOTS = [REPO / "应用", REPO / "源", REPO / "子台", REPO / "子台数据", REPO / "工具链"]
EXTS = {".html", ".js", ".css", ".json", ".svg"}
SKIP_PARTS = {"node_modules", "网页版", "发布", "_work", ".workbuddy", "fonts"}
FONT_DIR = REPO / "应用" / "assets" / "fonts"
WORK = Path(__file__).resolve().parent

LATIN = [
    (0x20, 0x7E), (0xA0, 0xFF), (0x100, 0x17F),
    (0x2000, 0x206F), (0x20A0, 0x20BF), (0x2100, 0x214F),
    (0x2190, 0x21FF), (0x2200, 0x22FF), (0x2460, 0x24FF),
    (0x25A0, 0x25FF), (0x2B00, 0x2BFF), (0x3000, 0x303F),
    (0xFF00, 0xFFEF),
]


def collect():
    chars = set()
    for root in ROOTS:
        if not root.is_dir():
            continue
        for dp, dns, fns in os.walk(root):
            dns[:] = [d for d in dns if d not in SKIP_PARTS]
            for fn in fns:
                if os.path.splitext(fn)[1].lower() not in EXTS:
                    continue
                p = Path(dp) / fn
                try:
                    chars.update(p.read_text(encoding="utf-8", errors="ignore"))
                except OSError:
                    pass
    return chars


def bucket(c):
    o = ord(c)
    if any(lo <= o <= hi for lo, hi in LATIN):
        return "common"
    if 0x4E00 <= o <= 0x9FFF:
        return "common"
    if 0x2E80 <= o <= 0x2EFF or 0x3400 <= o <= 0x4DBF or 0xF900 <= o <= 0xFAFF:
        return "ext"
    return None


def subset(src, out, textfile):
    subprocess.run(
        [sys.executable, "-m", "fontTools.subset", str(src),
         f"--output-file={out}", "--flavor=woff2", f"--text-file={textfile}",
         "--layout-features=*", "--no-hinting", "--desubroutinize",
         "--drop-tables+=DSIG", "--name-IDs=1,2,4,6,16,17"],
        check=True,
    )


def main():
    chars = collect()
    common, ext = set(), set()
    for c in chars:
        b = bucket(c)
        if b == "common":
            common.add(c)
        elif b == "ext":
            ext.add(c)
    for lo, hi in LATIN:
        for o in range(lo, hi + 1):
            common.add(chr(o))

    common_file = WORK / "common.txt"
    ext_file = WORK / "ext.txt"
    common_file.write_text("".join(sorted(common)), encoding="utf-8")
    ext_file.write_text("".join(sorted(ext)), encoding="utf-8")

    win_fonts = Path(os.environ["SystemRoot"]) / "Fonts"
    sources = {
        "noto-sans-sc": win_fonts / "NotoSansSC-VF.ttf",
        "noto-serif-sc": win_fonts / "NotoSerifSC-VF.ttf",
        "lxgw-wenkai": WORK / "LXGWWenKai-Regular.ttf",
    }

    report = {"common_glyphs": len(common), "ext_glyphs": len(ext), "files": []}
    for fam, src in sources.items():
        if not src.is_file():
            report["files"].append({"family": fam, "status": "missing-source"})
            continue
        out_common = FONT_DIR / f"{fam}-common.woff2"
        subset(src, out_common, common_file)
        entry = {"family": fam, "common": out_common.name, "common_bytes": out_common.stat().st_size}
        if ext:
            out_ext = FONT_DIR / f"{fam}-ext.woff2"
            subset(src, out_ext, ext_file)
            entry["ext"] = out_ext.name
            entry["ext_bytes"] = out_ext.stat().st_size
        report["files"].append(entry)

    (WORK / "subset-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
