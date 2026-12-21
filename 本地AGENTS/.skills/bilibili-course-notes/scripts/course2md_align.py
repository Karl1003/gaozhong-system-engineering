#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""course2md_align.py —— 用 course2md CLI 对本地课程视频做「自动截图 + 语稿对齐」。

输入（素材目录里已有的公共素材）：
  video.mp4（或 video.mkv/.webm/.flv/.mov/.m4v）
  逐字稿：transcript.raw.md / notes\\<id>\\unified_transcript.md（@说话人 MM:SS 块）
         或 transcript.official.txt / transcript.subtitle.txt（[HH:MM:SS] 行）

输出（默认 <素材目录>\\course2md\\）：
  work\\<stem>.mp4   指向视频的硬链接（失败则复制）
  work\\<stem>.srt   由逐字稿生成的带时间戳字幕
  raw\\              course2md 原始输出（不修改）：raw\\local\\<hash>\\{course.md, frames\\, exports\\, ...}
  note\\             交付稿：course.md（file:/// 绝对路径已改写为相对路径）+ frames\\
  run.log / run.json

退出码：0 成功；1 course2md 或后处理失败；2 未找到 course2md CLI；3 缺少视频/逐字稿/时间戳。
"""
import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote, urlparse

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[4]
VIDEO_EXTS = (".mp4", ".mkv", ".webm", ".flv", ".mov", ".m4v")
CLI_NAMES = ("course2md", "course2md.exe", "course2md-windows-x86_64.exe", "course2md-windows-x86_64")
SPEAKER_RE = re.compile(r"^@说话人\s*\d+\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*$")
BRACKET_RE = re.compile(r"^\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*(.+)$")
FILE_LINK_RE = re.compile(r"\[([^\]]+)\]\((file:///[^)]+)\)")
IMAGE_RE = re.compile(r"!\[[^\]]*\]\(([^)]+)\)")
SLIDE_HEADING_RE = re.compile(r"^## \[(\d{2}):(\d{2})\]", re.M)
EXIT_OK, EXIT_FAIL, EXIT_NO_CLI, EXIT_NO_INPUT = 0, 1, 2, 3


def tools_roots():
    """工具根候选：TOOLS_ROOT 环境变量 → Python 安装目录的上一级 → %SystemDrive%\\Tools。"""
    roots = []
    env = os.environ.get("TOOLS_ROOT")
    if env:
        roots.append(Path(env))
    try:
        roots.append(Path(sys.executable).resolve().parents[1])
    except (IndexError, OSError):
        pass
    roots.append(Path(os.environ.get("SystemDrive", "C:") + "\\") / "Tools")
    unique = []
    for root in roots:
        if root not in unique:
            unique.append(root)
    return unique


def cli_candidates():
    """course2md CLI 白名单查找位置（按顺序）。"""
    local = ROOT / "本地AGENTS" / "工具" / "course2md"
    candidates = [local / "course2md.exe", local / "course2md-windows-x86_64.exe"]
    for root in tools_roots():
        candidates += [root / "course2md" / "course2md.exe", root / "course2md" / "course2md-windows-x86_64.exe"]
    return candidates


def resolve_cli(explicit):
    if explicit:
        path = Path(explicit).expanduser()
        if path.is_file():
            return path.resolve(), "--course2md"
        return None, "指定的 --course2md 文件不存在：" + str(path)
    env = os.environ.get("COURSE2MD_BIN", "")
    if env:
        path = Path(env).expanduser()
        if path.is_file():
            return path.resolve(), "COURSE2MD_BIN"
        return None, "环境变量 COURSE2MD_BIN 指向的文件不存在：" + str(path)
    for name in CLI_NAMES:
        found = shutil.which(name)
        if found and Path(found).is_file():
            return Path(found).resolve(), "PATH:" + name
    for cand in cli_candidates():
        if cand.is_file():
            return cand.resolve(), "白名单"
    return None, ""


def cli_missing_message(reason):
    lines = ["未找到 course2md 可执行文件（未开始抽帧）。"]
    if reason:
        lines.append("原因：" + reason)
    lines.append("白名单查找位置（按顺序）：")
    for cand in cli_candidates():
        lines.append("  - " + str(cand))
    lines.append("也可用 --course2md <路径> 或环境变量 COURSE2MD_BIN 指定。")
    lines.append("获取方式：从 https://github.com/mizorewww/course2md/releases 下载 Windows CLI")
    lines.append("（course2md-windows-x86_64.exe），放到上面的第一个位置并命名为 course2md.exe。")
    lines.append("回退（手动抽帧）：本轮不改用自动截图，按 SKILL.md「3. 抽帧」兜底：")
    lines.append('  python 本地AGENTS\\.skills\\bilibili-course-notes\\scripts\\make_frames.py '
                 '"<素材目录>\\video.mp4" --out "<素材目录>\\frames" --at "00:15:30=例题1题干"')
    return "\n".join(lines)


def find_video(asset_dir, explicit):
    if explicit:
        path = Path(explicit).expanduser()
        if path.is_file():
            return path.resolve()
        raise LookupError("指定的 --video 不存在：" + str(path))
    for ext in VIDEO_EXTS:
        cand = asset_dir / ("video" + ext)
        if cand.is_file():
            return cand.resolve()
    return None


def find_transcript(asset_dir, explicit):
    if explicit:
        path = Path(explicit).expanduser()
        if path.is_file():
            return path.resolve()
        raise LookupError("指定的 --transcript 不存在：" + str(path))
    direct = [asset_dir / "transcript.raw.md", asset_dir / "unified_transcript.md"]
    for cand in direct:
        if cand.is_file():
            return cand.resolve()
    notes = [p for p in asset_dir.glob("notes/*/unified_transcript.md") if p.is_file()]
    if notes:
        notes.sort(key=lambda p: p.stat().st_mtime, reverse=True)
        return notes[0].resolve()
    for name in ("transcript.official.txt", "transcript.subtitle.txt"):
        cand = asset_dir / name
        if cand.is_file():
            return cand.resolve()
    return None


def clock_to_seconds(g1, g2, g3):
    if g3:
        return int(g1) * 3600 + int(g2) * 60 + int(g3)
    return int(g1) * 60 + int(g2)


def parse_speaker_blocks(lines):
    cues = []
    start = None
    buf = []

    def flush():
        if start is None:
            return
        text = "\n".join(x.strip() for x in buf if x.strip())
        if text:
            cues.append((float(start), text))

    for raw in lines:
        line = raw.strip()
        m = SPEAKER_RE.match(line)
        if m:
            flush()
            start = clock_to_seconds(*m.groups())
            buf = []
        elif start is not None and line:
            buf.append(line)
    flush()
    return cues


def parse_bracket_lines(lines):
    cues = []
    for raw in lines:
        m = BRACKET_RE.match(raw.strip())
        if m:
            text = m.group(4).strip()
            if text:
                cues.append((float(clock_to_seconds(m.group(1), m.group(2), m.group(3))), text))
    return cues


def parse_transcript(path):
    lines = path.read_text(encoding="utf-8-sig", errors="replace").splitlines()
    cues = parse_speaker_blocks(lines)
    kind = "speaker_blocks"
    if not cues:
        cues = parse_bracket_lines(lines)
        kind = "bracket_lines"
    cues.sort(key=lambda item: item[0])
    merged = []
    for start, text in cues:
        if merged and merged[-1][0] == start:
            merged[-1] = (start, merged[-1][1] + "\n" + text)
        else:
            merged.append((start, text))
    return merged, kind


def probe_duration(asset_dir, video):
    meta = asset_dir / "00-元数据.json"
    if meta.is_file():
        try:
            value = json.loads(meta.read_text(encoding="utf-8")).get("duration_seconds")
            if value and float(value) > 0:
                return float(value), "00-元数据.json"
        except Exception:
            pass
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        for root in tools_roots():
            cand = root / "ffmpeg" / "bin" / "ffprobe.exe"
            if cand.is_file():
                ffprobe = str(cand)
                break
    if ffprobe:
        try:
            proc = subprocess.run(
                [ffprobe, "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", str(video)],
                capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=60)
            if proc.returncode == 0 and proc.stdout.strip():
                return float(proc.stdout.strip()), "ffprobe"
        except Exception:
            pass
    return 0.0, ""


def srt_time(seconds):
    total_ms = int(round(float(seconds) * 1000))
    ms = total_ms % 1000
    total = total_ms // 1000
    return "%02d:%02d:%02d,%03d" % (total // 3600, (total % 3600) // 60, total % 60, ms)


def build_srt(cues, duration):
    out = []
    for index, (start, text) in enumerate(cues):
        end = cues[index + 1][0] if index + 1 < len(cues) else duration
        if end <= start:
            end = start + 1.0
        out.append("%d\n%s --> %s\n%s\n" % (index + 1, srt_time(start), srt_time(end), text))
    return "\n".join(out)


def sha256_of(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def rewrite_file_links(markdown, note_dir, video):
    stats = {"rewritten": 0, "plain": 0, "unresolved": []}

    def repl(match):
        label, target = match.group(1), match.group(2)
        parsed = urlparse(target)
        raw_path = unquote(parsed.path)
        if re.match(r"^/[A-Za-z]:", raw_path):
            raw_path = raw_path[1:]
        src = Path(raw_path)
        new_target = None
        same_video = False
        try:
            if src.exists() and video.exists() and os.path.samefile(src, video):
                new_target = os.path.relpath(str(video), str(note_dir))
                same_video = True
        except OSError:
            new_target = None
        if same_video and (label.lower().endswith(video.suffix.lower()) or "\\" in label or "/" in label):
            label = video.name
        if new_target is None and src.is_file():
            try:
                new_target = os.path.relpath(str(src), str(note_dir))
            except ValueError:
                new_target = None
        if new_target is None:
            stats["plain"] += 1
            stats["unresolved"].append(target[:160])
            return "[%s]" % label
        new_target = new_target.replace("\\", "/")
        if parsed.fragment:
            new_target += "#" + parsed.fragment
        stats["rewritten"] += 1
        if re.search(r'[\s()<>]', new_target):
            return "[%s](<%s>)" % (label, new_target)
        return "[%s](%s)" % (label, new_target)

    rewritten_md = FILE_LINK_RE.sub(repl, markdown)
    return rewritten_md, stats


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="course2md 自动截图 + 语稿对齐（本地素材）")
    parser.add_argument("asset_dir", help="素材目录（含 video.mp4 与逐字稿）")
    parser.add_argument("--video", default="", help="视频路径（默认 素材目录\\video.mp4）")
    parser.add_argument("--transcript", default="", help="逐字稿路径（默认自动查找）")
    parser.add_argument("--out", default="", help="输出目录（默认 素材目录\\course2md）")
    parser.add_argument("--course2md", default="", help="course2md 可执行文件路径（默认白名单/PATH）")
    parser.add_argument("--stem", default="", help="工作副本与标题名（默认 素材目录名）")
    parser.add_argument("--lang", default="zh-Hans", help="界面语言（默认 zh-Hans）")
    parser.add_argument("--formats", default="md,html,json", help="导出格式（默认 md,html,json）")
    parser.add_argument("--similarity", type=float, default=None, help="透传 --similarity 画面相似度阈值")
    parser.add_argument("--cooldown", type=float, default=None, help="透传 --cooldown 截图最短间隔秒")
    parser.add_argument("--sample-interval", type=float, default=None, help="透传 --sample-interval 采样间隔秒")
    parser.add_argument("--llm", action="store_true", help="启用 course2md AI 校对/摘要（需先配置好 llm）")
    parser.add_argument("--no-resume", action="store_true", help="透传 --no-resume，从头重新扫描")
    parser.add_argument("--timeout", type=int, default=3600, help="等待 course2md 的最长秒数（默认 3600）")
    parser.add_argument("--no-hardlink", action="store_true", help="视频工作副本用复制而不是硬链接")
    args = parser.parse_args()

    asset_dir = Path(args.asset_dir).expanduser().resolve()
    if not asset_dir.is_dir():
        raise SystemExit("素材目录不存在：" + str(asset_dir))
    out_root = Path(args.out).expanduser().resolve() if args.out else asset_dir / "course2md"
    work_dir = out_root / "work"
    raw_root = out_root / "raw"
    note_dir = out_root / "note"
    out_root.mkdir(parents=True, exist_ok=True)
    work_dir.mkdir(parents=True, exist_ok=True)
    started = time.time()
    report = {
        "schema": "bilibili-course-notes/course2md-align/v1",
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "status": "failed",
        "asset_dir": str(asset_dir),
        "out_root": str(out_root),
        "note_dir": str(note_dir),
        "log": str(out_root / "run.log"),
    }

    def finish(code, status, error=""):
        report["status"] = status
        report["exit_code"] = code
        report["elapsed_seconds"] = round(time.time() - started, 1)
        if error:
            report["error"] = error
        write_json(out_root / "run.json", report)
        return code

    cli, cli_source = resolve_cli(args.course2md)
    if not cli:
        print(cli_missing_message(cli_source), file=sys.stderr)
        return finish(EXIT_NO_CLI, "blocked", cli_source or "course2md CLI 未找到")

    try:
        video = find_video(asset_dir, args.video)
        transcript = find_transcript(asset_dir, args.transcript)
    except LookupError as exc:
        print(str(exc), file=sys.stderr)
        return finish(EXIT_NO_INPUT, "blocked", str(exc))
    if video is None:
        msg = ("未找到视频：%s 下没有 video.mp4/.mkv/.webm/.flv/.mov/.m4v。\n"
               "先用 bili_collect.py --video 采集视频，或用 --video 指定路径；"
               "本脚本不下载视频，也不编造截图。" % asset_dir)
        print(msg, file=sys.stderr)
        return finish(EXIT_NO_INPUT, "blocked", "missing video")
    if transcript is None:
        msg = ("未找到逐字稿：%s 下没有 transcript.raw.md / notes\\*\\unified_transcript.md / "
               "transcript.official.txt / transcript.subtitle.txt。\n"
               "先用 analyze_audio 得到逐字稿（见 SKILL.md 第 2 步），或用 --transcript 指定；"
               "没有逐字稿不能硬编时间戳。" % asset_dir)
        print(msg, file=sys.stderr)
        return finish(EXIT_NO_INPUT, "blocked", "missing transcript")

    cues, kind = parse_transcript(transcript)
    if not cues:
        msg = ("逐字稿里没有解析到时间戳：%s\n支持「@说话人 1  MM:SS」块或「[HH:MM:SS] 文本」行；"
               "没有时间戳无法生成 SRT。" % transcript)
        print(msg, file=sys.stderr)
        return finish(EXIT_NO_INPUT, "blocked", "no timestamped cues")

    duration, duration_source = probe_duration(asset_dir, video)
    if duration <= cues[-1][0]:
        duration = cues[-1][0] + 1.0
        duration_source = duration_source or "last_cue+1"

    stem = re.sub(r'[\\/:*?"<>|]+', "-", (args.stem or asset_dir.name).strip()) or "lecture"
    work_video = work_dir / (stem + video.suffix.lower())
    srt_path = work_dir / (stem + ".srt")

    if work_video.exists():
        work_video.unlink()
    video_mode = "hardlink"
    if args.no_hardlink:
        video_mode = "copy"
        shutil.copy2(str(video), str(work_video))
    else:
        try:
            os.link(str(video), str(work_video))
        except OSError:
            video_mode = "copy"
            shutil.copy2(str(video), str(work_video))
    srt_path.write_text(build_srt(cues, duration), encoding="utf-8")

    cmd = [str(cli), str(work_video), "-o", str(raw_root), "--transcript-source", "subtitle",
           "--formats", args.formats, "--lang", args.lang]
    if args.llm:
        cmd += ["--llm", "--llm-vision", "--summarize"]
    else:
        cmd += ["--no-llm", "--no-summarize", "--no-llm-hint"]
    if args.similarity is not None:
        cmd += ["--similarity", str(args.similarity)]
    if args.cooldown is not None:
        cmd += ["--cooldown", str(args.cooldown)]
    if args.sample_interval is not None:
        cmd += ["--sample-interval", str(args.sample_interval)]
    if args.no_resume:
        cmd += ["--no-resume"]

    report.update({
        "video": str(video),
        "video_mode": video_mode,
        "work_video": str(work_video),
        "transcript": str(transcript),
        "transcript_format": kind,
        "cues": len(cues),
        "duration_seconds": duration,
        "duration_source": duration_source,
        "srt": str(srt_path),
        "course2md": {"path": str(cli), "resolved_by": cli_source, "sha256": sha256_of(cli)},
        "command": cmd,
    })

    print("[1/4] 逐字稿 → SRT：%s（%d 条，格式 %s，时长 %.0f s）" % (srt_path, len(cues), kind, duration))
    print("[2/4] 视频工作副本：%s（%s）" % (work_video, video_mode))
    print("[3/4] 运行 course2md（本地视频 + 字幕 sidecar + 无 LLM；52 分钟视频约 2–4 分钟）…")
    log_path = out_root / "run.log"
    with open(log_path, "w", encoding="utf-8") as log:
        log.write("# " + " ".join('"%s"' % c if " " in c else c for c in cmd) + "\n\n")
        log.flush()
        try:
            proc = subprocess.run(cmd, cwd=str(work_dir), stdout=log, stderr=subprocess.STDOUT,
                                  timeout=args.timeout)
            exit_code = proc.returncode
        except subprocess.TimeoutExpired:
            exit_code = -1
            log.write("\n[course2md_align] timeout after %s s\n" % args.timeout)
    log_text = log_path.read_text(encoding="utf-8", errors="replace")
    print("      course2md 退出码 %s（日志：%s）" % (exit_code, log_path))

    if exit_code != 0:
        tail = "\n".join(log_text.strip().splitlines()[-12:])
        print("course2md 运行失败（退出码 %s）。日志末尾：\n%s" % (exit_code, tail), file=sys.stderr)
        if "memory allocation" in log_text:
            print("提示：本次是内存分配失败（本机提交内存紧张）。关闭占内存的程序后重跑本脚本即可续跑；"
                  "或改用手动抽帧（make_frames.py）。", file=sys.stderr)
        return finish(EXIT_FAIL, "failed", "course2md exit %s" % exit_code)

    local_dir = raw_root / "local"
    dirs = []
    if local_dir.is_dir():
        dirs = [sub for sub in local_dir.iterdir()
                if sub.is_dir() and sub.name != ".course2md" and (sub / "course.md").is_file()]
    video_sha = sha256_of(work_video)
    matched = []
    for sub in dirs:
        try:
            sid = json.loads((sub / "manifest.json").read_text(encoding="utf-8")).get("source_id", "")
        except Exception:
            sid = ""
        if sid == "local:sha256:" + video_sha:
            matched.append(sub)
    pool = matched or dirs
    fresh = [sub for sub in pool if (sub / "course.md").stat().st_mtime >= started - 2]
    if not pool:
        msg = "course2md 返回 0，但在 %s 下找不到生成的 course.md" % local_dir
        print(msg, file=sys.stderr)
        return finish(EXIT_FAIL, "failed", "course.md not found")
    raw_note = max(fresh or pool, key=lambda p: (p / "course.md").stat().st_mtime)
    report["video_sha256"] = video_sha
    report["reused_existing_output"] = not bool(fresh)
    if not fresh:
        print("      course2md --resume 判为已完成，复用已有输出（source_id 与视频 SHA-256 一致）")

    print("[4/4] 后处理 course.md：file:/// → 相对路径，复制 frames → note\\")
    raw_md = (raw_note / "course.md").read_text(encoding="utf-8")
    note_dir.mkdir(parents=True, exist_ok=True)
    if (note_dir / "frames").exists():
        shutil.rmtree(note_dir / "frames")
    frames_src = raw_note / "frames"
    if frames_src.is_dir():
        shutil.copytree(frames_src, note_dir / "frames")
    clean_md, link_stats = rewrite_file_links(raw_md, note_dir, video)
    (note_dir / "course.md").write_text(clean_md, encoding="utf-8")

    images = IMAGE_RE.findall(clean_md)
    missing_images = [img for img in images if not (note_dir / img).is_file()]
    headings = SLIDE_HEADING_RE.findall(clean_md)
    slide_times = ["%s:%s" % (h, m) for h, m in headings]
    lines = [ln for ln in clean_md.splitlines() if ln.strip()]
    paragraphs = [ln for ln in lines if not ln.startswith("#") and not ln.startswith("![")
                  and not ln.startswith("- ") and ln != "---"]
    frames = sorted(p.name for p in (note_dir / "frames").glob("slide_*.jpg")) if (note_dir / "frames").is_dir() else []
    structured = raw_note / "exports" / "structured.json"
    report["note"] = {
        "raw_note_dir": str(raw_note),
        "dir": str(note_dir),
        "course_md": str(note_dir / "course.md"),
        "headings": len(headings),
        "slide_times": slide_times,
        "frames": len(frames),
        "images_referenced": len(images),
        "images_missing": missing_images,
        "paragraphs": len(paragraphs),
        "chars": len(clean_md),
        "links_rewritten": link_stats["rewritten"],
        "links_plain": link_stats["plain"],
        "links_unresolved": link_stats["unresolved"],
        "remaining_file_urls": clean_md.count("file:///"),
        "structured_json": str(structured) if structured.is_file() else "",
        "html": str(raw_note / "exports" / "course.html"),
        "zip": str(raw_note / "exports" / "course.zip"),
    }

    print("")
    print("course2md_align: PASS  slides=%d  cues=%d  paragraphs=%d  links_fixed=%d  frames_missing=%d  elapsed=%.0fs"
          % (len(headings), len(cues), len(paragraphs), link_stats["rewritten"], len(missing_images),
             time.time() - started))
    print("  交付稿 : %s" % (note_dir / "course.md"))
    print("  截图   : %d 张 → %s" % (len(frames), note_dir / "frames"))
    print("  原始件 : %s（含 exports\\structured.json / course.html / course.zip，未改动）" % raw_note)
    if missing_images:
        print("  警告：有 %d 张正文引用的截图不存在：%s" % (len(missing_images), ", ".join(missing_images[:5])),
              file=sys.stderr)
    if link_stats["plain"]:
        print("  警告：%d 处 file:/// 链接无法映射为相对路径，已退成纯文本" % link_stats["plain"], file=sys.stderr)
    return finish(EXIT_OK, "success")


if __name__ == "__main__":
    raise SystemExit(main())