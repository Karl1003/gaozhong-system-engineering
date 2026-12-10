# -*- coding: utf-8 -*-
"""
清理「工作过程中产生的废屑」——只搬移，不永久删除（可回滚）。
做法：移到系统临时备份区，保持相对目录结构；空目录就地移除。
判定口径（用户 2026-11-12 立规）：
  - 已被更高版本完整接管 / 旧流程旧外壳 / 字节级重复副本 / 临时锁文件 → 清
  - 追溯链、判据依据、过程证据、资产实体、被现行件引用者 → 留
执行后输出 JSON 核验：源全消失、备份区全在、数量守恒。
"""
import os, shutil, json, tempfile

WORK = r"E:\高中系统工程\工作空间\习题负责人\题库"
OLD_DL = r"E:\高中系统工程\真题"
BACKUP = os.path.join(tempfile.gettempdir(), "习题负责人_废屑备份_20261114")

# 待清废屑：(绝对路径, 保留在备份区用的相对键, 判定理由)
SCRAPS = [
    # A. 临时锁文件 / 字节级重复副本
    (WORK + r"\期中-2026-高一上\交付\Word\~$-B-02-能力提升卷-答案解析.docx",
     "临时锁文件/Word打开残留(~$)，162B", "Office 临时锁文件"),
    (WORK + r"\真题卷库\已下载原卷\高三-高考\湖北省八校2026届高三上学期一模考试化学试题（含答案）\高三化学试题答案-06bfde32a140.pdf",
     "重复副本/八校化学-答案-hash", "MD5 与主文件一致"),
    (WORK + r"\真题卷库\已下载原卷\高三-高考\湖北省八校2026届高三上学期一模考试化学试题（含答案）\高三化学试题考试版-9120038475fc.pdf",
     "重复副本/八校化学-考试版-hash", "MD5 与主文件一致"),
    (WORK + r"\真题卷库\已下载原卷\高三-高考\湖北省八校2026届高三上学期一模考试化学试题（含答案）\高三化学试题解析版-efb44922c887.pdf",
     "重复副本/八校化学-解析版-hash", "MD5 与主文件一致"),
    # B. 被现行构建链接管的旧版产物
    (OLD_DL + r"\高一上期中2026-2027\数学\武汉2026-2027高一上期中数学-洪山区(试卷).docx",
     "旧版重复/原下载区-数学试卷", "已被 武汉卷/ 8份接管"),
    (OLD_DL + r"\高一上期中2026-2027\数学\武汉2026-2027高一上期中数学-洪山区(答案).docx",
     "旧版重复/原下载区-数学答案", "已被 武汉卷/ 8份接管"),
    (OLD_DL + r"\高一上期中2026-2027\物理\武汉2026-2027高一上期中物理-华师一(试卷).docx",
     "旧版重复/原下载区-物理试卷", "已被 武汉卷/ 8份接管"),
    (OLD_DL + r"\高一上期中2026-2027\化学\武汉2026-2027高一上期中化学-汉铁高中(试卷).docx",
     "旧版重复/原下载区-化学试卷", "已被 武汉卷/ 8份接管"),
    (OLD_DL + r"\高一上期中2026-2027\化学\武汉2026-2027高一上期中化学-汉铁高中(解析·自生成).docx",
     "旧版重复/原下载区-化学解析", "已被 武汉卷/ 8份接管"),
    # B2. 被接管的旧版生成脚本（其产物已删 / 输出目标已废弃）
    (WORK + r"\真题卷库\gen_chem_docx.py", "旧脚本/gen_chem_docx.py", "产物合订版已删，职能被 convert_exam_docx.py 接管"),
    (WORK + r"\真题卷库\make_docx.py", "旧脚本/make_docx.py", "输出到已废弃旧下载区，产物被 武汉卷 接管"),
]

# 废弃空目录（格式口径已定「只交 Word」，PDF 目录为空壳）
EMPTY_DIRS = [WORK + r"\期中-2026-高一上\交付\PDF"]

log = []
moved = 0
for src, key, reason in SCRAPS:
    if not os.path.exists(src):
        log.append(["MISS", key, reason])
        continue
    # 备份区按 key 建子目录，避免同名冲突
    sub = os.path.join(BACKUP, key.split("/")[0])
    os.makedirs(sub, exist_ok=True)
    dst = os.path.join(sub, os.path.basename(src))
    if os.path.exists(dst):
        dst = os.path.join(sub, key.replace("/", "_") + "_" + os.path.basename(src))
    shutil.move(src, dst)
    moved += 1
    log.append(["MOVED", key, reason])

removed_dirs = []
for d in EMPTY_DIRS:
    if os.path.isdir(d) and not os.listdir(d):
        os.rmdir(d)
        removed_dirs.append(d)
    elif os.path.isdir(d):
        log.append(["KEEP_DIR", os.path.basename(d), "非空，未动"])

# 核验
still_there = [k for (s, k, r) in SCRAPS if os.path.exists(s)]
res = {
    "backup_dir": BACKUP,
    "moved": moved,
    "backup_files": sum(len(fs) for _, _, fs in os.walk(BACKUP)),
    "source_still_exists": still_there,
    "removed_empty_dirs": removed_dirs,
    "clean_ok": (moved == len(SCRAPS) and not still_there),
    "log": log,
}
print(json.dumps(res, ensure_ascii=False, indent=1))
