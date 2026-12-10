#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""武汉教育资源网(wh111) 高一上期末试卷抓取：列表->详情->免费下载->落盘。
仅抓取站点允许免费下载的条目（GetDown 返回 302 到 OSS 时才下载）。"""
import os, re, sys, json, time, urllib.request, urllib.error

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
BASE = "https://www.wh111.com"

SUBJECTS = {
    "语文": ("/yuwen/jingxuanshiti/gaozhongyuwen/gaoyiyuwenqimo/", 200),
    "数学": ("/shuxue/jingxuanshiti/gaozhongshuxue/gaoyishuxueqimo/", 191),
    "英语": ("/yingyu/jingxuanshiti/gaozhongyingyu/gaoyiyingyuqimo/", 205),
    "物理": ("/lihuasheng/jingxuanshiti/gaozhongwuli/gaoyiwuliqimo/", 195),
    "化学": ("/lihuasheng/jingxuanshiti/gaozhonghuaxue/gaoyihuaxueqimo/", 197),
    "生物": ("/lihuasheng/jingxuanshiti/gaozhongshengwu/gaoyishengwuqimo/", 199),
}


def get(url, referer=None, binary=False, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    if referer:
        req.add_header("Referer", referer)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        data = r.read()
    if binary:
        return data
    for enc in ("utf-8", "gb18030"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", "ignore")


def fetch_final_url(url, referer=None):
    """不跟随跳转，返回 (status, location)。"""
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    if referer:
        req.add_header("Referer", referer)
    try:
        with opener.open(req, timeout=30) as r:
            return r.status, None
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Location")


def list_items(path, pages=4):
    items = []
    for p in range(1, pages + 1):
        url = BASE + path + ("" if p == 1 else f"index_{p}.html")
        try:
            html = get(url)
        except Exception as e:
            print(f"  [list fail] {url} {e}")
            break
        found = re.findall(r'href="(' + re.escape(path) + r'(\d{4}-\d{2}-\d{2})/(\d+)\.html)"[^>]*>(.*?)</a>', html, re.S)
        if not found:
            break
        for href, date, aid, title in found:
            t = re.sub(r"<[^>]+>", "", title)
            t = re.sub(r"\s+", "", t)
            items.append({"href": href, "date": date, "id": aid, "title": t})
    seen, out = set(), []
    for it in items:
        if it["id"] in seen:
            continue
        seen.add(it["id"])
        out.append(it)
    return out


def article_info(href):
    html = get(BASE + href)
    m = re.search(r"<title>(.*?)</title>", html, re.S)
    title = re.sub(r"\s+", "", m.group(1)) if m else ""
    title = re.sub(r"[\-_|–—]\s*武汉.*$", "", title)
    dm = re.search(r"getDownFunc\((\d+),'/e/DownSys/GetDown/\?classid=(\d+)&id=(\d+)&pathid=(\d+)'", html)
    if not dm:
        return {"title": title, "points": None, "down": None}
    return {"title": title, "points": int(dm.group(1)),
            "down": f"/e/DownSys/GetDown/?classid={dm.group(2)}&id={dm.group(3)}&pathid={dm.group(4)}"}


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    report = {}
    for subj, (path, classid) in SUBJECTS.items():
        if only and only != subj:
            continue
        print(f"\n=== {subj} ===")
        items = list_items(path)
        print(f"  列表条目 {len(items)}")
        cands = []
        for it in items:
            t = it["title"]
            if "期末" not in t:
                continue
            if "高一下" in t or "下学期" in t:
                continue
            cands.append(it)
        for it in cands:
            info = article_info(it["href"])
            it.update(info)
            print(f"  [{it['id']}] {it['date']} pts={it['points']} {it['title']}")
            time.sleep(0.2)
        report[subj] = cands
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "wh111_qimo_candidates.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("\nsaved:", out)


if __name__ == "__main__":
    main()
