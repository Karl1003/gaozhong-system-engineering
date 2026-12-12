# -*- coding: utf-8 -*-
"""要素导出：把任意一件取出来，打成可独立转发的单文件。

取法（可组合）
  --subject 化学              按学科
  --board HX-B05              按板块
  --base-contains 第七章       按册章关键字
  --cards HX-GN-022,HX-GN-023 按卡号（可多个）
  --labs 化学                 只要该学科实验卡
  --quiz 化学                 只要该学科题目
  --no-labs                   不带实验卡
  --title 自定义标题

渲染只有一处实现：应用/src/modules/pack-render.js，本脚本只负责取数与落盘。
产物：学业工作台\\发布\\模块包\\<标题>-<日期>\\ 下 html + data.json + manifest.json + README.md
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(r"E:\高中系统工程\学业工作台")
BOARDS = ROOT / "content" / "knowledge" / "boards"
QUIZ = ROOT / "content" / "knowledge" / "quiz.json"
LABS = ROOT / "应用" / "data" / "labs.js"
OUT = ROOT / "发布" / "模块包"
RENDER = ROOT / "工具链" / "工具与脚本" / "模块导出" / "render_pack.mjs"
NODE = r"D:\Tools\nodejs\node.exe"

CODE = {"物理": "WL", "化学": "HX", "生物": "SW", "数学": "SX", "语文": "YW", "英语": "YY"}


def norm(s):
    s = re.sub(r"（P\d+[^）]*）", "", s or "")
    s = s.replace("_成品", "").replace("_按节拆分_new", "").replace("_按节拆分", "")
    s = re.sub(r"[\\/]+", " / ", s)
    s = re.sub(r"^\s*\d{2}_", "", s)
    return re.sub(r"\s+", " ", s).strip(" /")


def sec_of(base):
    parts = norm(base).split(" / ")
    return parts[-1] if len(parts) > 1 else ""


def book_of(base):
    return norm(base).split(" / ")[0]


def load_cards():
    cards = []
    for p in sorted(BOARDS.glob("*.json")):
        doc = json.loads(p.read_text(encoding="utf-8"))
        b = doc.get("board", {})
        for c in doc.get("cards", []):
            c["_bid"] = b.get("id", p.stem)
            c["_board"] = b.get("title", "")
            cards.append(c)
    return cards


def load_labs():
    js = (
        "const fs=require('fs');const src=fs.readFileSync(process.argv[1],'utf8');"
        "const window={};eval(src);process.stdout.write(JSON.stringify(window.WB_LABS));"
    )
    out = subprocess.run([NODE, "-e", js, str(LABS)], capture_output=True, text=True, encoding="utf-8")
    if out.returncode != 0:
        sys.stderr.write(out.stderr[:300])
        return []
    return json.loads(out.stdout).get("labs", [])


def load_quiz():
    if not QUIZ.exists():
        return []
    return json.loads(QUIZ.read_text(encoding="utf-8")).get("questions", [])


def to_card(c):
    g = c.get("gsrc") or {}
    return {
        "name": c.get("disp_name") or c.get("c"),
        "ex": (c.get("ex") or "").strip(),
        "pos": (c.get("position") or "").strip(),
        "kind": c.get("kind") or "",
        "term": c.get("term"),
        "gaokao": g.get("gaokao", "") or (c.get("exam") or "").strip(),
        "traps": "；".join(g.get("traps") or []) if g.get("traps") else "",
        "base": norm(c.get("base", "")),
        "tag": sec_of(c.get("base", "")),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--subject")
    ap.add_argument("--board")
    ap.add_argument("--base-contains")
    ap.add_argument("--cards")
    ap.add_argument("--labs")
    ap.add_argument("--quiz")
    ap.add_argument("--title")
    ap.add_argument("--no-labs", action="store_true")
    a = ap.parse_args()

    picked = load_cards()
    if a.cards:
        ids = {x.strip() for x in a.cards.split(",") if x.strip()}
        picked = [c for c in picked if c.get("id") in ids or c.get("disp") in ids]
    if a.board:
        picked = [c for c in picked if c.get("_bid") == a.board]
    if a.subject:
        picked = [c for c in picked if c.get("s") == a.subject]
    if a.base_contains:
        picked = [c for c in picked if a.base_contains in norm(c.get("base", ""))]
    if (a.labs or a.quiz) and not (a.cards or a.board or a.subject or a.base_contains):
        picked = []

    subjects = {c.get("s") for c in picked if c.get("s")}
    subj = next(iter(subjects)) if len(subjects) == 1 else (a.labs or a.quiz or "")
    code = CODE.get(subj, subj)

    all_labs = [] if a.no_labs else load_labs()
    if a.labs:
        labs = [l for l in all_labs if l.get("s") == CODE.get(a.labs, a.labs)]
    elif picked and code:
        labs = [l for l in all_labs if l.get("s") == code][:6]
    else:
        labs = []

    quiz = []
    if a.quiz:
        quiz = [q for q in load_quiz() if code and code in (q.get("no") or "")][:60]

    if not picked and not labs and not quiz:
        print("没有匹配到内容，检查参数")
        return 2

    books = sorted({book_of(c.get("base", "")) for c in picked if c.get("base")})
    chapters = sorted({re.search(r"第[一二三四五六七八九十\d]+章[^/／]*", norm(c.get("base", ""))).group(0).strip()
                       for c in picked if re.search(r"第[一二三四五六七八九十\d]+章[^/／]*", norm(c.get("base", "")))})
    bits = []
    if len(books) == 1:
        bits.append(books[0])
    elif books:
        from collections import Counter
        bits.append(Counter(book_of(c.get("base", "")) for c in picked if c.get("base")).most_common(1)[0][0] + " 等")
    if len(chapters) == 1:
        bits.append(chapters[0])
    elif chapters:
        bits.append(f"{len(chapters)} 章")

    if len(picked) == 1 and (a.cards or a.base_contains is None and not a.subject):
        title = a.title or (subj + "·" + (picked[0].get("disp_name") or picked[0].get("c") or "单卡"))
    else:
        title = a.title or "·".join([x for x in [subj, chapters[0] if len(chapters) == 1 else ""] if x]) or "板块包"
    today = dt.date.today()

    model = {
        "title": title,
        "subtitle": " · ".join(bits),
        "unit": "实验卡" if (a.labs and not picked) else "板块",
        "date": today.isoformat(),
        "cards": [to_card(c) for c in picked],
        "labs": labs,
        "quiz": quiz,
    }

    safe = re.sub(r"[\\/:*?\"<>|\s]+", "", title)
    folder = OUT / f"{safe}-{today.strftime('%Y%m%d')}"
    folder.mkdir(parents=True, exist_ok=True)
    html_path = folder / f"{safe}.html"

    with tempfile.TemporaryDirectory() as td:
        mp = pathlib.Path(td) / "model.json"
        mp.write_text(json.dumps(model, ensure_ascii=False), encoding="utf-8")
        r = subprocess.run([NODE, str(RENDER), str(mp), str(html_path)], capture_output=True, text=True, encoding="utf-8")
        if r.returncode != 0:
            print("渲染失败：" + (r.stderr or "")[:400])
            return 3

    (folder / "data.json").write_text(json.dumps(model, ensure_ascii=False, indent=1), encoding="utf-8")
    manifest = {
        "schema": "module-package/v1", "title": title, "kind": "element-package",
        "exported": today.isoformat(),
        "counts": {"cards": len(model["cards"]), "labs": len(labs), "quiz": len(quiz)},
        "entry": html_path.name, "offline": True, "source": "高中系统工程/学业工作台", "target": "build",
    }
    (folder / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    (folder / "README.md").write_text(
        f"# {title}\n\n{model['subtitle']}\n\n"
        f"- 打开：双击 `{html_path.name}`，浏览器直接看，无需联网、无需安装。\n"
        f"- 内容：知识卡 {len(model['cards'])}，实验卡 {len(labs)}，题 {len(quiz)}。\n"
        f"- 用法：每张卡可点开/收起；打印时自动全部展开。\n"
        f"- 来源：高中系统工程 · 学业工作台（导出于 {today}）。\n\n本包不含任何个人数据，可直接转发。\n",
        encoding="utf-8")

    print(json.dumps({"folder": str(folder), "html": str(html_path), **manifest["counts"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
