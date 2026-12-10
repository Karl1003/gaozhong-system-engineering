#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""下载 wh111 上可免费获取的高一上期末试卷 PDF（含答案优先）。"""
import os, re, json, time, urllib.request, urllib.error

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
BASE = "https://www.wh111.com"
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "期末-2026-高一上")
CAND = os.path.join(ROOT, "wh111_qimo_candidates.json")


def fetch(url, referer, binary=False):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": referer})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
        final = r.geturl()
    if binary:
        return data, final
    return data.decode("utf-8", "ignore"), final


def direct_link(down_path):
    url = BASE + down_path
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": BASE + "/"})

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=30) as r:
            return None
    except urllib.error.HTTPError as e:
        loc = e.headers.get("Location")
        return loc if e.code in (301, 302, 303, 307, 308) and loc else None


def safe(name):
    name = re.sub(r'[\\/:*?"<>|]', "_", name)
    return name.strip()[:120]


def main():
    data = json.load(open(CAND, encoding="utf-8"))
    log = []
    for subj, items in data.items():
        d = os.path.join(OUT, subj)
        os.makedirs(d, exist_ok=True)
        for it in items:
            if it.get("points") != 0:
                continue
            t = it["title"]
            if "期末" not in t or "下学期" in t or "高一下" in t:
                continue
            if not it.get("down"):
                continue
            link = direct_link(it["down"])
            if not link:
                print(f"  [skip] 需登录/扣点 {it['id']} {t}")
                log.append({"id": it["id"], "title": t, "status": "blocked"})
                continue
            try:
                blob, _ = fetch(link, BASE + "/", binary=True)
            except Exception as e:
                print(f"  [fail] {it['id']} {e}")
                log.append({"id": it["id"], "title": t, "status": f"fail:{e}"})
                continue
            ext = os.path.splitext(link.split("?")[0])[1] or ".pdf"
            fn = safe(f"{t}") + ext
            path = os.path.join(d, fn)
            with open(path, "wb") as f:
                f.write(blob)
            print(f"  [ok] {subj}/{fn} {len(blob)//1024}KB")
            log.append({"id": it["id"], "title": t, "status": "ok", "file": fn, "bytes": len(blob)})
            time.sleep(0.4)
    with open(os.path.join(ROOT, "wh111_qimo_download_log.json"), "w", encoding="utf-8") as f:
        json.dump(log, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
