import html
import os
import re

import matplotlib
matplotlib.use("Agg")
import matplotlib as mpl
import matplotlib.pyplot as plt

COLORS = {
    "bg": "#eef3f8",
    "grid": "#cfdbe6",
    "main": "#0e7c9b",
    "aux": "#b4543a",
    "body": "#1f3b4d",
    "sub": "#5a6f7e",
}

FIGSIZE = (8, 5)
VIEWBOX = "0 0 800 500"


def setup_fonts():
    candidates = [r"C:\Windows\Fonts\msyh.ttc", r"C:\Windows\Fonts\simhei.ttf"]
    assert any(os.path.exists(p) for p in candidates), "未找到中文字体文件"
    mpl.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei"]
    mpl.rcParams["axes.unicode_minus"] = False
    mpl.rcParams["svg.fonttype"] = "none"


def style_axes(ax, grid=True):
    ax.set_facecolor(COLORS["bg"])
    for spine in ax.spines.values():
        spine.set_color(COLORS["grid"])
    ax.tick_params(colors=COLORS["sub"], labelsize=12)
    if grid:
        ax.grid(True, color=COLORS["grid"], linewidth=0.8, alpha=0.8)
    ax.set_axisbelow(True)


def finalize_svg(svg_path, title, desc):
    with open(svg_path, encoding="utf-8") as f:
        text = f.read()

    text = re.sub(r"<metadata>.*?</metadata>", "", text, flags=re.S)
    text = re.sub(r"<!DOCTYPE\b.*?dtd\">", "", text, flags=re.S)
    text = re.sub(r"<!DOCTYPE[^>]*>", "", text, flags=re.S)

    m = re.search(r"<svg\b[^>]*>", text)
    assert m, "SVG 根元素未找到"
    root = m.group(0)
    new_root = root
    new_root = re.sub(r"\s(?:width|height)=\"[^\"]*\"", "", new_root)
    new_root = re.sub(r'\sxmlns:xlink="[^"]*"', "", new_root)
    if "xmlns=" not in new_root:
        new_root = new_root.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1)
    if "viewBox" in new_root:
        new_root = re.sub(r'viewBox="[^"]*"', f'viewBox="{VIEWBOX}"', new_root)
    else:
        new_root = new_root[:-1] + f' viewBox="{VIEWBOX}"'

    inject = f"<title>{html.escape(title)}</title><desc>{html.escape(desc)}</desc>"
    text = text.replace(root, new_root + inject, 1)

    with open(svg_path, "w", encoding="utf-8") as f:
        f.write(text)


def save(fig, svg_path, png_path, title, desc):
    fig.savefig(svg_path, format="svg", facecolor=COLORS["bg"])
    fig.savefig(png_path, dpi=100, facecolor=COLORS["bg"])
    plt.close(fig)
    finalize_svg(svg_path, title, desc)
