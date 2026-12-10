# -*- coding: utf-8 -*-
"""
把 真题/ 下载区的真试卷「成套」迁入 题库/真题卷库/已下载原卷/。
原则：
  1) 成套不拆——答案/试卷/听力必须配套，原文件夹名即最佳元数据，整体移动。
  2) 杂项目录(离宝超欲福利) 不搬不复述；2026-11-14 已由用户确认清出下载区。
  3) 被 武汉卷/ 接管的重复 docx(高一上期中2026-2027/) 跳过，不进题库。
  4) 根目录散落的圆创联盟各科 PDF/mp3 收进一个成套文件夹。
  5) 移动前后做文件数/字节守恒核验，输出 JSON 供台账与人工复核。
"""
import os, shutil, json

SRC = r"E:\高中系统工程\真题"
DST = r"E:\高中系统工程\工作空间\习题负责人\题库\真题卷库\已下载原卷"

# 顶层项名 -> 目标分层（学段优先，保留成套）
GROUPS = {
    "高三-高考": [
        "2026届湖北省八校联考高三上学期一模物理试题（含解析）",
        "【251019】金太阳·湖北省2026届高三上学期10月联考（26-23C）（全科）",
        "湖北省八校2026届高三上学期一模考试化学试题（含答案）",
        "湖北省八校2026届高三上学期一模考试生物试题（含答案）",
        "湖北省八校2026届高三上学期一模考试英语试题（含答案）",
        "湖北省八校2026届高三上学期一模考试语文试题（含答案）",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考化学试卷+答案",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考数学试卷+答案",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考物理试卷+答案",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考生物试卷+答案",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考英语试卷+答案",
        "湖北省楚天协作体2025-2026学年高三上学期12月联考语文试卷+答案",
    ],
    "高一-同步": [
        "【260303】湖北武昌实验中学2025-2026学年高一下学期数学第一次月考模拟",
        "湖北省武汉市部分省级示范高中2025-2026学年高一下学期期中联考（全）",
    ],
    "本届高一上期中": [
        "湖北武汉市2026-2027学年高一上学期11月期中考试数学试题与解析",
    ],
}
YUANCHUANG_DIR = "湖北圆创联盟2026届高三5月模拟（全科）"


def stat(p):
    n = 0
    z = 0
    for root, _, fs in os.walk(p):
        for f in fs:
            n += 1
            try:
                z += os.path.getsize(os.path.join(root, f))
            except OSError:
                pass
    return n, z


log = []
moved_n = 0
moved_z = 0

for grp, items in GROUPS.items():
    gdst = os.path.join(DST, grp)
    os.makedirs(gdst, exist_ok=True)
    for name in items:
        s = os.path.join(SRC, name)
        d = os.path.join(gdst, name)
        if not os.path.exists(s):
            log.append(["MISS", name, "源不存在，跳过（请核对名称）"])
            continue
        if os.path.exists(d):
            log.append(["EXISTS", name, "目标已存在，跳过（幂等）"])
            continue
        n, z = stat(s)
        shutil.move(s, d)
        moved_n += n
        moved_z += z
        log.append(["MOVE", grp + "/" + name, "%d 文件" % n])

# 根目录散落的圆创联盟各科 PDF/mp3 -> 收成一个成套文件夹
ydst = os.path.join(DST, "高三-高考", YUANCHUANG_DIR)
os.makedirs(ydst, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    fp = os.path.join(SRC, f)
    if os.path.isfile(fp) and "圆创联盟" in f and f.lower().endswith((".pdf", ".mp3")):
        d = os.path.join(ydst, f)
        if os.path.exists(d):
            log.append(["EXISTS", f, "目标已存在，跳过（幂等）"])
            continue
        z = os.path.getsize(fp)
        shutil.move(fp, d)
        moved_n += 1
        moved_z += z
        log.append(["MOVE", "高三-高考/" + YUANCHUANG_DIR + "/" + f, "1 文件"])

# 核验：目标目录文件数/字节 == 本次移动量
tn, tz = stat(DST)
res = {
    "moved_files": moved_n,
    "moved_bytes": moved_z,
    "target_files": tn,
    "target_bytes": tz,
    "conservation_ok": (moved_n == tn and moved_z == tz),
    "miss_count": sum(1 for x in log if x[0] == "MISS"),
    "log": log,
}
print(json.dumps(res, ensure_ascii=False, indent=1))
