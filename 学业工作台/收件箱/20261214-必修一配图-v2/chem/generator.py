# -*- coding: utf-8 -*-
"""RDKit 从 SMILES 批量生成必修一化学结构式 SVG 与 PNG 预览。

离线运行，不使用任何第三方图片素材；RDKit 本体为 BSD 3-Clause 许可。
产物：chem/<id>.svg、chem/preview/<id>.png、chem/manifest.json。
"""
import json
import re
from pathlib import Path

from rdkit import Chem
from rdkit.Chem.Draw import rdMolDraw2D

BASE = Path(__file__).resolve().parent
PREVIEW = BASE / "preview"
W, H = 800, 500

BG = (0.933, 0.953, 0.973, 1)        # #eef3f8
BOND = (0.122, 0.231, 0.302, 1)      # #1f3b4d
LABEL = (0.055, 0.486, 0.61, 1)      # #0e7c9b
TEXT_DARK = "#14212b"
TEXT_SUB = "#5a6f7e"
FONT = "-apple-system,'Microsoft YaHei',sans-serif"

ITEMS = [
    {"id": "ch-na", "smiles": "[Na+].[Cl-]", "name": "氯化钠",
     "note": "离子化合物，溶于水导电",
     "desc": "氯化钠：钠离子与氯离子构成的离子晶体",
     "highlight": [], "tags": ["离子化合物", "钠盐"]},
    {"id": "ch-baso4", "smiles": "[Ba+2].[O-]S(=O)(=O)[O-]", "name": "硫酸钡",
     "note": "白色沉淀，不溶于水和酸",
     "desc": "硫酸钡：钡离子与硫酸根离子",
     "highlight": ["O"], "tags": ["硫酸盐", "钡盐"]},
    {"id": "ch-hcl", "smiles": "Cl", "name": "盐酸",
     "note": "强酸，在水中完全电离",
     "desc": "氯化氢（盐酸溶质）：氯原子与氢原子",
     "highlight": [], "tags": ["强酸", "氯化物"]},
    {"id": "ch-naoh", "smiles": "[Na+].[OH-]", "name": "氢氧化钠",
     "note": "强碱，俗称烧碱、火碱、苛性钠",
     "desc": "氢氧化钠：钠离子与氢氧根离子",
     "highlight": ["O"], "tags": ["强碱", "钠盐"]},
    {"id": "ch-na2co3", "smiles": "[Na+].[Na+].[O-]C(=O)[O-]", "name": "碳酸钠",
     "note": "纯碱、苏打，水溶液呈碱性",
     "desc": "碳酸钠：两个钠离子与碳酸根离子",
     "highlight": ["O"], "tags": ["碳酸盐", "钠盐"]},
    {"id": "ch-nahco3", "smiles": "[Na+].OC(=O)[O-]", "name": "碳酸氢钠",
     "note": "小苏打，受热易分解",
     "desc": "碳酸氢钠：钠离子与碳酸氢根离子",
     "highlight": ["O"], "tags": ["碳酸氢盐", "钠盐"]},
    {"id": "ch-na2o2", "smiles": "[Na+].[O-][O-].[Na+]", "name": "过氧化钠",
     "note": "淡黄色固体，与水或二氧化碳反应放出氧气",
     "desc": "过氧化钠：两个钠离子与过氧根离子",
     "highlight": ["O"], "tags": ["过氧化物", "钠盐"]},
    {"id": "ch-cl2", "smiles": "ClCl", "name": "氯气",
     "note": "黄绿色气体，强氧化剂",
     "desc": "氯气：两个氯原子以共价键结合",
     "highlight": [], "tags": ["单质", "卤素"]},
    {"id": "ch-hclo", "smiles": "OCl", "name": "次氯酸",
     "note": "弱酸，具有漂白与消毒作用",
     "desc": "次氯酸：氢、氧、氯原子构成",
     "highlight": ["O"], "tags": ["含氧酸", "氯的化合物"]},
    {"id": "ch-fecl3", "smiles": "[Fe+3].[Cl-].[Cl-].[Cl-]", "name": "氯化铁",
     "note": "三价铁盐，溶液呈黄色",
     "desc": "氯化铁：三价铁离子与三个氯离子",
     "highlight": [], "tags": ["铁盐", "氯化物"]},
    {"id": "ch-feso4", "smiles": "[Fe+2].[O-]S(=O)(=O)[O-]", "name": "硫酸亚铁",
     "note": "二价铁盐，溶液呈浅绿色",
     "desc": "硫酸亚铁：亚铁离子与硫酸根离子",
     "highlight": ["O"], "tags": ["亚铁盐", "硫酸盐"]},
    {"id": "ch-feoh2", "smiles": "[Fe+2].[OH-].[OH-]", "name": "氢氧化亚铁",
     "note": "白色沉淀，易被氧化，先变灰绿再变红褐",
     "desc": "氢氧化亚铁：亚铁离子与两个氢氧根离子",
     "highlight": ["O"], "tags": ["亚铁盐", "碱"]},
    {"id": "ch-feoh3", "smiles": "[Fe+3].[OH-].[OH-].[OH-]", "name": "氢氧化铁",
     "note": "红褐色沉淀，受热分解为氧化铁",
     "desc": "氢氧化铁：三价铁离子与三个氢氧根离子",
     "highlight": ["O"], "tags": ["铁盐", "碱"]},
    {"id": "ch-cuso4", "smiles": "[Cu+2].[O-]S(=O)(=O)[O-]", "name": "硫酸铜",
     "note": "白色粉末，遇水变蓝，溶液呈蓝色",
     "desc": "硫酸铜：铜离子与硫酸根离子",
     "highlight": ["O"], "tags": ["铜盐", "硫酸盐"]},
    {"id": "ch-h2so4", "smiles": "OS(=O)(=O)O", "name": "硫酸",
     "note": "强酸，浓硫酸具强吸水性与脱水性",
     "desc": "硫酸：硫原子与两个羟基、两个双键氧",
     "highlight": ["O"], "tags": ["强酸", "含氧酸"]},
    {"id": "ch-hno3", "smiles": "O[N+](=O)[O-]", "name": "硝酸",
     "note": "强酸，见光或受热易分解，具强氧化性",
     "desc": "硝酸：氮原子与羟基、双键氧、氧根离子",
     "highlight": ["O"], "tags": ["强酸", "含氧酸"]},
    {"id": "ch-kclo3", "smiles": "[K+].[O-]Cl(=O)=O", "name": "氯酸钾",
     "note": "白色晶体，受热分解放出氧气",
     "desc": "氯酸钾：钾离子与氯酸根离子",
     "highlight": ["O"], "tags": ["钾盐", "氯酸盐"]},
    {"id": "ch-h2o2", "smiles": "OO", "name": "过氧化氢",
     "note": "俗称双氧水，分解生成水和氧气",
     "desc": "过氧化氢：两个氧原子以过氧键相连",
     "highlight": ["O"], "tags": ["过氧化物"]},
    {"id": "ch-al2o3", "smiles": "[Al+3].[Al+3].[O-2].[O-2].[O-2]", "name": "氧化铝",
     "note": "两性氧化物，熔点高、耐高温",
     "desc": "氧化铝：两个铝离子与三个氧离子",
     "highlight": ["O"], "tags": ["氧化物", "铝的化合物"]},
    {"id": "ch-fe2o3", "smiles": "[Fe+3].[Fe+3].[O-2].[O-2].[O-2]", "name": "氧化铁",
     "note": "红棕色粉末，铁锈的主要成分",
     "desc": "氧化铁：两个三价铁离子与三个氧离子",
     "highlight": ["O"], "tags": ["氧化物", "铁的化合物"]},
]


def make_options():
    o = rdMolDraw2D.MolDrawOptions()
    o.padding = 0.16
    o.bondLineWidth = 2
    o.singleColourBonds = True
    o.setSymbolColour(BOND)
    o.setBackgroundColour(BG)
    o.updateAtomPalette({num: LABEL for num in o.getAtomPalette()})
    o.maxFontSize = 26
    o.minFontSize = 10
    return o


def recolor_accent(svg, mol, symbols):
    if not symbols:
        return svg
    for idx in {a.GetIdx() for a in mol.GetAtoms() if a.GetSymbol() in symbols}:
        svg = re.sub(
            rf"(<path class='atom-{idx}'[^>]*fill=')#[0-9A-Fa-f]{{6}}",
            r"\1#b4543a", svg)
    return svg


def render_svg(mol, item, opts):
    d = rdMolDraw2D.MolDraw2DSVG(W, H)
    d.SetDrawOptions(opts)
    d.DrawMolecule(mol)
    d.FinishDrawing()
    svg = d.GetDrawingText()

    svg = re.sub(r"<\?xml.*?\?>", "", svg, flags=re.S)
    svg = re.sub(r"<!--.*?-->", "", svg, flags=re.S)

    root = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
    svg = re.sub(r"<svg\b[^>]*>", root, svg, count=1, flags=re.S)
    svg = re.sub(r"(<rect[^>]*fill:)#[0-9A-Fa-f]{6}", r"\1#eef3f8", svg, count=1)
    svg = recolor_accent(svg, mol, item["highlight"])

    inject = "".join([
        f"<title>{item['name']}</title>",
        f"<desc>{item['desc']}</desc>",
        f'<text x="400" y="34" text-anchor="middle" font-family="{FONT}" '
        f'font-size="18" fill="{TEXT_DARK}">{item["name"]}</text>',
        f'<text x="400" y="474" text-anchor="middle" font-family="{FONT}" '
        f'font-size="13" fill="{TEXT_SUB}">{item["note"]}</text>',
    ])
    svg = svg.replace(root, root + inject, 1)
    return svg


def render_png(mol, opts, path):
    d = rdMolDraw2D.MolDraw2DCairo(W, H)
    d.SetDrawOptions(opts)
    d.DrawMolecule(mol)
    d.FinishDrawing()
    path.write_bytes(d.GetDrawingText())


def main():
    PREVIEW.mkdir(parents=True, exist_ok=True)
    opts = make_options()
    manifest = {"kind": "chem", "generated": "2026-12-14", "items": []}

    for item in ITEMS:
        mol = Chem.MolFromSmiles(item["smiles"])
        assert mol is not None, f"SMILES 解析失败: {item['id']} {item['smiles']}"

        svg = render_svg(mol, item, opts)
        (BASE / f"{item['id']}.svg").write_text(svg, encoding="utf-8")
        render_png(mol, opts, PREVIEW / f"{item['id']}.png")

        manifest["items"].append({
            "id": item["id"],
            "file": f"{item['id']}.svg",
            "title": item["name"],
            "subject": "HX",
            "kind": "structure",
            "tags": item["tags"],
            "shows": item["desc"],
            "source": "RDKit MolDraw2DSVG 本地离线生成",
            "source_url": "https://github.com/rdkit/rdkit",
            "license": "自生成(无第三方素材)",
            "attribution": "无",
            "smiles": item["smiles"],
            "note": item["note"],
        })

    (BASE / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"generated {len(manifest['items'])} svgs + png previews")


if __name__ == "__main__":
    main()
