#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""采集 B 站视频的元数据、字幕/音频，并在需要时下载视频供截图。"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def normalize_url(value):
    value = value.strip()
    if re.fullmatch(r"BV[0-9A-Za-z]+", value):
        return "https://www.bilibili.com/video/" + value
    if value.startswith("http://") or value.startswith("https://"):
        return value
    raise SystemExit("请输入 B 站视频 URL 或 BV 号")


def find_tool(name):
    path = shutil.which(name)
    if path:
        return path
    tools_root = os.environ.get("TOOLS_ROOT") or os.path.join(os.environ.get("SystemDrive", ""), "Tools")
    for candidate in (
        os.path.join(tools_root, "Python312", "Scripts", name + ".exe"),
        os.path.join(tools_root, "ffmpeg", "bin", name + ".exe"),
    ):
        if os.path.isfile(candidate):
            return candidate
    raise SystemExit("未找到工具: " + name)


def run(cmd, allow_fail=False):
    print("> " + " ".join(str(x) for x in cmd))
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 and not allow_fail:
        tail = (proc.stderr or proc.stdout or "").strip()[-1200:]
        raise SystemExit("命令失败，退出码 {}:\n{}".format(proc.returncode, tail))
    return proc


def vtt_ts_to_hms(value):
    value = value.replace(".", ",").split(",")[0]
    parts = value.split(":")
    try:
        nums = [int(x) for x in parts]
    except ValueError:
        return ""
    if len(nums) == 2:
        nums = [0] + nums
    if len(nums) != 3:
        return ""
    return "%02d:%02d:%02d" % tuple(nums)


def strip_tags(text):
    text = re.sub(r"<[^>]+>", "", text)
    text = text.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
    return text.strip()


def http_json(url):
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
            "Referer": "https://www.bilibili.com/",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def seconds_hms(value):
    try:
        total = float(value)
    except (TypeError, ValueError):
        return ""
    total = int(total)
    return "%02d:%02d:%02d" % (total // 3600, (total % 3600) // 60, total % 60)


def fetch_official_subtitles(bvid, cid, out):
    """尝试 B 站官方字幕/官方 AI 字幕轨（无需下载视频）。"""
    if not bvid or not cid:
        return "", []
    try:
        data = http_json("https://api.bilibili.com/x/player/v2?bvid=%s&cid=%s" % (urllib.parse.quote(bvid), cid))
    except Exception as exc:
        print("官方字幕接口暂不可用：%s" % exc)
        return "", []
    if not isinstance(data, dict) or data.get("code") != 0:
        return "", []
    subs = ((data.get("data") or {}).get("subtitle") or {}).get("subtitles") or []
    if not isinstance(subs, list):
        return "", []
    chosen = None
    for pref in ("zh-Hans", "zh-CN", "zh", "ai-zh"):
        for item in subs:
            if item.get("lan") == pref and item.get("subtitle_url"):
                chosen = item
                break
        if chosen:
            break
    if not chosen:
        return "", [item.get("lan", "") for item in subs if isinstance(item, dict)]
    url = chosen["subtitle_url"]
    if url.startswith("//"):
        url = "https:" + url
    try:
        body = http_json(url)
    except Exception as exc:
        print("官方字幕内容下载失败：%s" % exc)
        return "", [str(chosen.get("lan", ""))]
    items = []
    for row in body.get("body") or []:
        content = str(row.get("content", "")).strip()
        if not content:
            continue
        items.append("[%s] %s" % (seconds_hms(row.get("from", 0)), content))
    if not items:
        return "", [str(chosen.get("lan", ""))]
    path = os.path.join(out, "transcript.official.txt")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(items) + "\n")
    return path, [str(chosen.get("lan", ""))]


def subtitle_to_text(path):
    lines = open(path, encoding="utf-8-sig", errors="replace").read().splitlines()
    out = []
    current_time = ""
    for raw in lines:
        line = raw.strip()
        if not line or line in {"WEBVTT", "NOTE"} or line.startswith("NOTE "):
            continue
        if "-->" in line:
            current_time = vtt_ts_to_hms(line.split("-->")[0].strip())
            continue
        if re.fullmatch(r"\d+", line):
            continue
        if line.startswith("Kind:") or line.startswith("Language:"):
            continue
        text = strip_tags(line)
        if not text:
            continue
        if out and out[-1][1] == text:
            continue
        out.append((current_time, text))
    return "\n".join(("[%s] %s" % (t, txt) if t else txt) for t, txt in out)


def main():
    ap = argparse.ArgumentParser(description="采集 B 站课程视频的音视频与字幕")
    ap.add_argument("url", help="B 站视频 URL 或 BV 号")
    ap.add_argument("--out", required=True, help="输出目录（素材目录）")
    ap.add_argument("--video", action="store_true", help="下载视频，供时间点截图")
    ap.add_argument("--keep-audio", action="store_true", help="有字幕时也保留音频")
    ap.add_argument("--quality", type=int, default=1080, help="视频最大高度，默认 1080")
    ap.add_argument("--cookies-from-browser", default="", help="可选：edge/chrome，使用本机浏览器会话")
    args = ap.parse_args()

    url = normalize_url(args.url)
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)
    ytdlp = find_tool("yt-dlp")

    base = [ytdlp, "--no-warnings", "--no-playlist", "--no-progress"]
    if args.cookies_from_browser:
        base += ["--cookies-from-browser", args.cookies_from_browser]

    meta_proc = run(base + ["--dump-single-json", url])
    info = json.loads(meta_proc.stdout)
    metadata = {
        "source_url": info.get("webpage_url") or url,
        "bvid": info.get("id", ""),
        "title": info.get("title", ""),
        "uploader": info.get("uploader", ""),
        "duration_seconds": info.get("duration"),
        "upload_date": info.get("upload_date", ""),
        "description": info.get("description", ""),
        "tags": info.get("tags") or [],
        "collected_at": datetime.now().isoformat(timespec="seconds"),
        "subtitle_found": False,
        "subtitle_source": "",
        "official_subtitle_langs": [],
        "transcript_file": "",
        "audio_file": "",
        "video_file": "",
    }
    print("视频：%s" % metadata["title"])
    print("UP 主：%s ｜ 时长：%s 秒" % (metadata["uploader"], metadata["duration_seconds"]))

    cid = info.get("cid")
    if not cid:
        try:
            view = http_json("https://api.bilibili.com/x/web-interface/view?bvid=%s" % urllib.parse.quote(str(metadata["bvid"])))
            if isinstance(view, dict) and view.get("code") == 0:
                cid = (view.get("data") or {}).get("cid")
        except Exception:
            cid = None

    official_path, official_langs = fetch_official_subtitles(str(metadata["bvid"]), cid, out)
    metadata["official_subtitle_langs"] = official_langs
    if official_path:
        metadata["subtitle_found"] = True
        metadata["subtitle_source"] = "bilibili-official"
        metadata["subtitle_files"] = [official_path]
        metadata["transcript_file"] = official_path
        print("已提取 B 站官方/AI 字幕：%s" % official_path)

    sub_proc = run(
        base
        + [
            "--skip-download",
            "--write-subs",
            "--write-auto-subs",
            "--sub-langs",
            "zh-Hans,zh-CN,zh,ai-zh,en",
            "--sub-format",
            "vtt/srt/best",
            "--output",
            os.path.join(out, "subtitle.%(language)s.%(ext)s"),
            url,
        ],
        allow_fail=True,
    )
    sub_files = sorted(
        os.path.join(out, name)
        for name in os.listdir(out)
        if name.startswith("subtitle.") and name.lower().endswith((".vtt", ".srt"))
    )
    if sub_files and not official_path:
        metadata["subtitle_found"] = True
        metadata["subtitle_source"] = "yt-dlp"
        metadata["subtitle_files"] = sub_files
        texts = []
        for sub in sub_files:
            text = subtitle_to_text(sub)
            if sub.lower().endswith(".srt") and not text:
                text = subtitle_to_text(sub)
            if text:
                texts.append("### %s\n%s" % (os.path.basename(sub), text))
        if texts:
            transcript_path = os.path.join(out, "transcript.subtitle.txt")
            with open(transcript_path, "w", encoding="utf-8") as f:
                f.write("\n\n".join(texts) + "\n")
            metadata["transcript_file"] = transcript_path
            print("已提取字幕：%s" % transcript_path)
    elif not official_path:
        note = (sub_proc.stderr or "").strip()
        if note:
            print("未取得可用字幕（可能视频无 CC/自动字幕）。")

    need_audio = (not metadata["subtitle_found"]) or args.keep_audio
    if need_audio and not args.video:
        run(
            base
            + ["-f", "ba/b", "-x", "--audio-format", "m4a", "--audio-quality", "0", "-P", out, "-o", "audio.%(ext)s", url]
        )
        for name in os.listdir(out):
            if name.startswith("audio.") and name.endswith(".m4a"):
                metadata["audio_file"] = os.path.join(out, name)
                break
        if metadata["audio_file"]:
            print("已下载音频：%s" % metadata["audio_file"])

    if args.video:
        h = int(args.quality)
        selector = "bv*[height<=%d]+ba/b[height<=%d]/bv*+ba/b" % (h, h)
        run(
            base
            + [
                "-f",
                selector,
                "--merge-output-format",
                "mp4",
                "-P",
                out,
                "-o",
                "video.%(ext)s",
                url,
            ]
        )
        video_path = ""
        for name in os.listdir(out):
            if name.startswith("video.") and name.lower().endswith((".mp4", ".mkv", ".webm")):
                video_path = os.path.join(out, name)
                metadata["video_file"] = video_path
                print("已下载视频：%s" % video_path)
                break
        if video_path and not metadata["subtitle_found"] and not metadata["audio_file"]:
            audio_path = os.path.join(out, "audio.m4a")
            run([find_tool("ffmpeg"), "-y", "-i", video_path, "-vn", "-c:a", "aac", "-b:a", "128k", audio_path])
            metadata["audio_file"] = audio_path
            print("已从视频提取音频：%s" % audio_path)

    if not metadata["subtitle_found"]:
        print("没有字幕文件，请用音频转写工具处理 audio.m4a（或 --keep-audio 重新采集音频）。")
    with open(os.path.join(out, "00-元数据.json"), "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("元数据已写入：%s" % os.path.join(out, "00-元数据.json"))


if __name__ == "__main__":
    main()