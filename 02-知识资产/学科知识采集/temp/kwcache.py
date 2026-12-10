# -*- coding: utf-8 -*-
"""全库关键词查重引擎（v2 优化版，替代 occupy3.py 内 dupcount 的 O(K*N) 全量重读）。

优化点：
1. 单遍扫描：一次读入三目录全部 .md，多关键词用正则交替模式一次性 finditer 计数，复杂度由 O(K*N) 降为 O(N + 匹配数)。
2. 增量缓存：pickle 缓存 {relpath: (mtime_ns, size, zlib_text)}，仅重读变更文件；缓存文件 temp\kwcache.pkl。
3. 并发读取：线程池读盘，首次建缓存时缩短墙钟时间。
4. 自校验：--verify 与旧算法（逐词全量重读）比对结果，确保统计口径一致。

用法：
  python kwcache.py --kw "塞曼,朗德因子,玻尔磁子"            # 查重
  python kwcache.py --kw "..." --bench                     # 新旧算法耗时对比
  python kwcache.py --refresh                              # 强制重建缓存
"""
import os, re, sys, time, zlib, pickle, argparse
from concurrent.futures import ThreadPoolExecutor

ROOT = r"D:\学科知识采集"
DIRS = ("资料卡", "证据", "导出包")
CACHE = os.path.join(ROOT, "temp", "kwcache.pkl")


def _files(root):
    out = []
    for d in DIRS:
        p = os.path.join(root, d)
        if not os.path.isdir(p):
            continue
        for f in os.listdir(p):
            if f.endswith(".md"):
                fp = os.path.join(p, f)
                try:
                    st = os.stat(fp)
                except OSError:
                    continue
                out.append((d + "/" + f, fp, st.st_mtime_ns, st.st_size))
    return out


def _load(fp):
    try:
        with open(fp, "rb") as fh:
            return fh.read().decode("utf-8", errors="ignore")
    except OSError:
        return ""


def build_cache(root=ROOT, force=False):
    items = _files(root)
    old = {}
    if not force and os.path.exists(CACHE):
        try:
            with open(CACHE, "rb") as fh:
                old = pickle.load(fh)
        except Exception:
            old = {}
    cur, todo = {}, []
    for rel, fp, mt, sz in items:
        rec = old.get(rel)
        if rec and rec[0] == mt and rec[1] == sz:
            cur[rel] = rec
        else:
            todo.append((rel, fp, mt, sz))
    if todo:
        with ThreadPoolExecutor(max_workers=16) as ex:
            texts = list(ex.map(lambda x: _load(x[1]), todo))
        for (rel, fp, mt, sz), t in zip(todo, texts):
            cur[rel] = (mt, sz, zlib.compress(t.encode("utf-8"), 6))
    try:
        with open(CACHE, "wb") as fh:
            pickle.dump(cur, fh, protocol=4)
    except OSError:
        pass
    return cur, len(todo), len(cur)


def dupcount(kws, root=ROOT, force=False):
    """返回 {kw: (命中文件数, 命中总处数)}，单遍多模式扫描。"""
    cache, reread, total = build_cache(root, force)
    pat = re.compile("|".join(re.escape(k) for k in kws)) if kws else None
    hits = {k: [0, 0] for k in kws}
    for rel, (mt, sz, blob) in cache.items():
        t = zlib.decompress(blob).decode("utf-8", errors="ignore")
        if pat is None:
            continue
        seen = set()
        for m in pat.finditer(t):
            k = m.group(0)
            hits[k][1] += 1
            seen.add(k)
        for k in seen:
            hits[k][0] += 1
    return {k: (v[0], v[1]) for k, v in hits.items()}, {"files": total, "reread": reread}


def legacy_dupcount(kws, root=ROOT):
    hits = {}
    for kw in kws:
        nf = nt = 0
        for d in DIRS:
            p = os.path.join(root, d)
            if not os.path.isdir(p):
                continue
            for f in os.listdir(p):
                if not f.endswith(".md"):
                    continue
                t = _load(os.path.join(p, f))
                c = t.count(kw)
                if c:
                    nf += 1
                    nt += c
        hits[kw] = (nf, nt)
    return hits


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--kw", default="")
    ap.add_argument("--bench", action="store_true")
    ap.add_argument("--refresh", action="store_true")
    ap.add_argument("--root", default=ROOT)
    a = ap.parse_args()
    kws = [k.strip() for k in a.kw.split(",") if k.strip()]
    t0 = time.time()
    h, info = dupcount(kws, a.root, a.refresh)
    t1 = time.time()
    print("缓存文件数 %d，本轮重读 %d，耗时 %.3fs" % (info["files"], info["reread"], t1 - t0))
    for k, v in h.items():
        print("  %s -> %d 文件 / %d 处" % (k, v[0], v[1]))
    if a.bench and kws:
        t2 = time.time()
        lh = legacy_dupcount(kws, a.root)
        t3 = time.time()
        same = all(lh[k] == h[k] for k in kws)
        print("旧算法耗时 %.3fs，结果一致=%s" % (t3 - t2, same))
        if not same:
            for k in kws:
                if lh[k] != h[k]:
                    print("  差异 %s 旧=%s 新=%s" % (k, lh[k], h[k]))
