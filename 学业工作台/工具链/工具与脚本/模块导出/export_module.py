# -*- coding: utf-8 -*-
"""板块导出：把任意板块／章节／实验卡打成可独立转发的单文件。

用法示例
  python export_module.py --subject 化学 --base-contains 第七章
  python export_module.py --board HX-B05
  python export_module.py --labs 化学
  python export_module.py --cards HX-GN-022,HX-GN-023

产物：学业工作台\\发布\\模块包\\<名字>-<日期>\\ 下
  <名字>.html   单文件，双击即开，无外链、无本地路径
  data.json     同源数据，便于再加工
  manifest.json 交接清单
  README.md     给收件人看的一页说明
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(r"E:\高中系统工程\学业工作台")
BOARDS = ROOT / "content" / "knowledge" / "boards"
QUIZ = ROOT / "content" / "knowledge" / "quiz.json"
LABS = ROOT / "应用" / "data" / "labs.js"
OUT = ROOT / "发布" / "模块包"
NODE = r"D:\Tools\nodejs\node.exe"


def norm_base(s):
    s = re.sub(r"（P\d+[^）]*）", "", s or "").replace("_成品", "").replace("_按节拆分_new", "").replace("_按节拆分", "")
    s = re.sub(r"[\\/]+", " / ", s)
    s = re.sub(r"^\s*\d{2}_", "", s)
    s = re.sub(r"\s+", " ", s).strip(" /")
    return s


def book_of(base):
    return norm_base(base).split(" / ")[0] if base else ""


def chapter_of(base):
    m = re.search(r"第[一二三四五六七八九十\d]+章[^/／]*", norm_base(base))
    return m.group(0).strip() if m else ""


def sec_of(base):
    parts = norm_base(base).split(" / ")
    return parts[-1] if len(parts) > 1 else ""


def load_cards():
    cards = []
    for p in sorted(BOARDS.glob("*.json")):
        doc = json.loads(p.read_text(encoding="utf-8"))
        for c in doc.get("cards", []):
            c["_bid"] = doc.get("board", {}).get("id", p.stem)
            c["_board"] = doc.get("board", {}).get("title", "")
            cards.append(c)
    return cards


def load_labs():
    if not LABS.exists():
        return []
    js = (
        "const fs=require('fs');const src=fs.readFileSync(process.argv[1],'utf8');"
        "const window={};eval(src);process.stdout.write(JSON.stringify(window.WB_LABS));"
    )
    out = subprocess.run([NODE, "-e", js, str(LABS)], capture_output=True, text=True, encoding="utf-8")
    if out.returncode != 0:
        sys.stderr.write(out.stderr[:400])
        return []
    return json.loads(out.stdout).get("labs", [])


def load_quiz_by_card(card_ids):
    if not QUIZ.exists() or not card_ids:
        return {}
    doc = json.loads(QUIZ.read_text(encoding="utf-8"))
    hit = {}
    for q in doc.get("questions", []):
        src = q.get("src") or ""
        for cid in card_ids:
            if src and src in cid or (q.get("no") or "").find(cid) >= 0:
                hit.setdefault(cid, []).append(q)
    return hit


def esc(s):
    return (str(s or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;"))


def card_html(c, idx):
    term = c.get("term") or {}
    gsrc = c.get("gsrc") or {}
    ex = (c.get("ex") or "").strip()
    rows = []
    if ex:
        rows.append(f'<div class="blk"><b>教材原文</b><p class="ex">{esc(ex)}</p></div>')
    if term.get("en") or term.get("abbr"):
        rows.append(
            f'<div class="blk"><b>术语</b><p>{esc(term.get("en",""))}'
            f'{(" · " + esc(term.get("abbr"))) if term.get("abbr") else ""}'
            f'{"<br><span class=dim>" + esc(term.get("src","")) + "</span>" if term.get("src") else ""}</p></div>'
        )
    if gsrc.get("gaokao"):
        rows.append(f'<div class="blk"><b>高考怎么考</b><p>{esc(gsrc.get("gaokao"))}</p></div>')
    if gsrc.get("trap") or gsrc.get("traps"):
        rows.append(f'<div class="blk"><b>易错</b><p>{esc(gsrc.get("trap") or "；".join(gsrc.get("traps") or []))}</p></div>')
    return (
        f'<details class="card" {"open" if idx < 3 else ""}>'
        f'<summary><span class="idx">{idx+1:02d}</span><span class="name">{esc(c.get("disp_name") or c.get("c"))}</span>'
        f'<span class="tag">{esc(sec_of(c.get("base","")))}</span></summary>'
        f'<div class="body">{"".join(rows) or "<p class=dim>（本卡暂无正文）</p>"}'
        f'<p class="src">出处：{esc(norm_base(c.get("base","")) or "—")}</p></div></details>'
    )


def lab_html(l, idx):
    steps = "".join(f"<li>{esc(s)}</li>" for s in l.get("steps", []))
    traps = "".join(f"<li>{esc(s)}</li>" for s in (l.get("traps") or []))
    gear = "".join(f'<span class="chip">{esc(g)}</span>' for g in (l.get("gear") or []))
    return (
        f'<details class="card lab" {"open" if idx < 2 else ""}>'
        f'<summary><span class="idx">实{idx+1:02d}</span><span class="name">{esc(l.get("title"))}</span>'
        f'<span class="tag">{esc(l.get("ch",""))}</span></summary>'
        f'<div class="body">'
        f'<div class="blk"><b>器材</b><p>{gear or "—"}</p></div>'
        f'<div class="blk"><b>步骤</b><ol>{steps}</ol></div>'
        f'<div class="blk"><b>现象</b><p>{esc(l.get("see"))}</p></div>'
        f'<div class="blk"><b>结论</b><p>{esc(l.get("why"))}</p></div>'
        f'<div class="blk"><b>易错</b><ul>{traps}</ul></div>'
        f"</div></details>"
    )


CSS = """
:root{--bg:#fbfaf6;--fg:#1b1a17;--dim:#6f6a60;--line:#e2ddd0;--acc:#2f6f5e;--card:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#14171a;--fg:#e8e6e1;--dim:#9a978f;--line:#2b3136;--acc:#48d6b0;--card:#1a1f23}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.75 "Noto Serif SC","Songti SC",serif}
.wrap{max-width:860px;margin:0 auto;padding:40px 22px 80px}
header{border-bottom:2px solid var(--acc);padding-bottom:18px;margin-bottom:26px}
h1{font-size:26px;margin:0 0 6px}
.sub{color:var(--dim);font-size:14px}
.meta{margin-top:12px;display:flex;gap:18px;flex-wrap:wrap;color:var(--dim);font-size:13px}
h2{font-size:17px;margin:34px 0 12px;padding-left:9px;border-left:4px solid var(--acc)}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;margin:10px 0;overflow:hidden}
.card summary{cursor:pointer;padding:12px 14px;display:flex;align-items:baseline;gap:10px;list-style:none}
.card summary::-webkit-details-marker{display:none}
.card summary:hover{background:color-mix(in srgb,var(--acc) 7%,transparent)}
.idx{color:var(--acc);font-size:12px;min-width:34px;font-variant-numeric:tabular-nums}
.name{font-weight:600;flex:1}
.tag{color:var(--dim);font-size:12px;border:1px solid var(--line);border-radius:99px;padding:1px 9px}
.body{padding:2px 14px 14px;border-top:1px dashed var(--line)}
.blk{margin:12px 0}
.blk b{display:block;font-size:13px;color:var(--acc);letter-spacing:.04em}
.blk p{margin:4px 0}
.ex{color:var(--fg)}
.dim{color:var(--dim);font-size:13px}
.src{color:var(--dim);font-size:12px;margin-top:14px}
.chip{display:inline-block;border:1px solid var(--line);border-radius:6px;padding:1px 8px;margin:2px 6px 2px 0;font-size:13px}
ol,ul{margin:4px 0;padding-left:22px}
footer{margin-top:44px;border-top:1px solid var(--line);padding-top:16px;color:var(--dim);font-size:12px}
@media print{body{background:#fff;color:#000}.card{break-inside:avoid}.card .body{display:block}details:not([open]) .body{display:block}}
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--subject")
    ap.add_argument("--board")
    ap.add_argument("--base-contains")
    ap.add_argument("--cards")
    ap.add_argument("--labs")
    ap.add_argument("--title")
    ap.add_argument("--no-labs", action="store_true")
    a = ap.parse_args()

    cards = load_cards()
    only_labs = bool(a.labs) and not (a.cards or a.board or a.subject or a.base_contains)
    picked = [] if only_labs else cards
    if a.cards:
        ids = {x.strip() for x in a.cards.split(",") if x.strip()}
        picked = [c for c in cards if c.get("id") in ids or c.get("disp") in ids]
    if a.board:
        picked = [c for c in picked if c.get("_bid") == a.board]
    if a.subject:
        picked = [c for c in picked if c.get("s") == a.subject]
    if a.base_contains:
        picked = [c for c in picked if a.base_contains in norm_base(c.get("base", ""))]

    labs = [] if a.no_labs else load_labs()
    subj_codes = {"物理": "WL", "化学": "HX", "生物": "SW", "数学": "SX"}
    if a.labs:
        code = subj_codes.get(a.labs, a.labs)
        labs = [l for l in labs if l.get("s") == code]
    elif picked:
        subs = {c.get("s") for c in picked if c.get("s")}
        if len(subs) == 1:
            code = subj_codes.get(next(iter(subs)), "")
            labs = [l for l in labs if l.get("s") == code][:6]
        else:
            labs = []
    else:
        labs = []
    if not picked and not labs:
        print("没有匹配到任何卡片或实验卡，检查 --subject/--board/--base-contains 参数")
        return 2

    books = sorted({book_of(c.get("base", "")) for c in picked if c.get("base")})
    chapters = sorted({chapter_of(c.get("base", "")) for c in picked if chapter_of(c.get("base", ""))})
    subjects = sorted({c.get("s", "") for c in picked if c.get("s")})
    boards = sorted({c.get("_board", "") for c in picked if c.get("_board")})

    parts = [x for x in [subjects[0] if len(subjects) == 1 else "", books[0] if len(books) == 1 else "", chapters[0] if len(chapters) == 1 else ""] if x]
    title = a.title or "·".join(parts) or (boards[0] if boards else "实验卡")
    bits = []
    if len(books) == 1:
        bits.append(books[0])
    elif books:
        from collections import Counter
        top = Counter(book_of(c.get("base", "")) for c in picked if c.get("base")).most_common(1)
        bits.append(top[0][0] + (" 等" if len(books) > 1 else ""))
    if len(chapters) == 1:
        bits.append(chapters[0])
    elif chapters:
        bits.append(str(len(chapters)) + " 章")
    subtitle = " · ".join(bits)
    today = dt.date.today()

    body = []
    if picked:
        body.append(f"<h2>知识卡 · {len(picked)} 张</h2>")
        body.extend(card_html(c, i) for i, c in enumerate(picked))
    if labs:
        body.append(f"<h2>实验卡 · {len(labs)} 张</h2>")
        body.extend(lab_html(l, i) for i, l in enumerate(labs))

    html = f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><style>{CSS}</style></head>
<body><div class="wrap">
<header>
  <h1>{esc(title)}</h1>
  <div class="sub">{esc(subtitle or "独立板块包")}</div>
  <div class="meta"><span>知识卡 {len(picked)} 张</span><span>实验卡 {len(labs)} 张</span><span>导出 {today}</span></div>
</header>
{"".join(body)}
<footer>
  本页为单文件离线包：不联网、不引用外部字体与脚本，双击即可打开，可直接打印或转发。<br>
  内容出自「高中系统工程 · 守中致通」学业工作台，按板块导出；卡片正文以教材原文与考点为准。
</footer>
</div></body></html>"""

    safe = re.sub(r"[\\/:*?\"<>|\s]+", "", title)
    folder = OUT / f"{safe}-{today.strftime('%Y%m%d')}"
    folder.mkdir(parents=True, exist_ok=True)
    html_path = folder / f"{safe}.html"
    html_path.write_text(html, encoding="utf-8")

    data = {
        "title": title,
        "subtitle": subtitle,
        "exported": today.isoformat(),
        "cards": [
            {
                "id": c.get("id"),
                "name": c.get("disp_name") or c.get("c"),
                "board": c.get("_board"),
                "base": norm_base(c.get("base", "")),
                "ex": c.get("ex"),
                "term": c.get("term"),
                "gsrc": c.get("gsrc"),
            }
            for c in picked
        ],
        "labs": labs,
    }
    (folder / "data.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")

    manifest = {
        "schema": "module-package/v1",
        "title": title,
        "kind": "board-package",
        "exported": today.isoformat(),
        "counts": {"cards": len(picked), "labs": len(labs)},
        "entry": html_path.name,
        "offline": True,
        "source": "高中系统工程/学业工作台",
        "target": "build",
    }
    (folder / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")

    readme = f"""# {title}

{esc(subtitle or "")}

- 打开：双击 `{html_path.name}`，浏览器直接看，无需联网、无需安装。
- 内容：知识卡 {len(picked)} 张，实验卡 {len(labs)} 张。
- 用法：每张卡可点开/收起；打印时会自动全部展开。
- 来源：高中系统工程 · 学业工作台（板块导出，导出于 {today}）。

本包不含任何个人数据，可直接转发。
"""
    (folder / "README.md").write_text(readme, encoding="utf-8")

    print(json.dumps({"folder": str(folder), "html": str(html_path), "cards": len(picked), "labs": len(labs), "boards": boards, "chapters": chapters}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
