#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""按时间点从课程视频抽帧，供题目、图表与板书截图归档。"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def parse_time(value):
    value = value.strip()
    if re.fullmatch(r"\d+(\.\d+)?", value):
        return float(value)
    parts = value.split(":")
    try:
        nums = [float(x) for x in parts]
    except ValueError:
        raise SystemExit("无法解析时间: " + value)
    if len(nums) == 2:
        return nums[0] * 60 + nums[1]
    if len(nums) == 3:
        return nums[0] * 3600 + nums[1] * 60 + nums[2]
    raise SystemExit("时间格式应为 HH:MM:SS、MM:SS 或秒: " + value)


def find_ffmpeg():
    path = shutil.which("ffmpeg")
    if path:
        return path
    tools_root = os.environ.get("TOOLS_ROOT") or os.path.join(os.environ.get("SystemDrive", ""), "Tools")
    candidate = os.path.join(tools_root, "ffmpeg", "bin", "ffmpeg.exe")
    if os.path.isfile(candidate):
        return candidate
    raise SystemExit("未找到 ffmpeg")


def safe_name(text):
    text = re.sub(r'[\\/:*?"<>|\s]+', "-", text.strip())
    return text.strip("-")[:60] or "frame"


def hms(seconds):
    seconds = int(round(seconds))
    return "%02d-%02d-%02d" % (seconds // 3600, (seconds % 3600) // 60, seconds % 60)


def main():
    ap = argparse.ArgumentParser(description="从视频按时间点抽帧")
    ap.add_argument("video", help="视频文件路径")
    ap.add_argument("--out", required=True, help="输出目录（素材目录下的 frames）")
    ap.add_argument("--at", action="append", default=[], help="时间=标签，可重复，如 00:15:30=例题1")
    ap.add_argument("--times-file", default="", help="包含「时间|标签」或「时间=标签」的文本文件")
    args = ap.parse_args()

    video = os.path.abspath(args.video)
    if not os.path.isfile(video):
        raise SystemExit("视频不存在: " + video)
    out = os.path.abspath(args.out)
    os.makedirs(out, exist_ok=True)
    ffmpeg = find_ffmpeg()

    specs = []
    for item in args.at:
        if "=" in item:
            t, label = item.split("=", 1)
        elif "|" in item:
            t, label = item.split("|", 1)
        else:
            t, label = item, "截图"
        specs.append((t.strip(), label.strip() or "截图"))
    if args.times_file:
        with open(args.times_file, encoding="utf-8-sig") as f:
            for raw in f:
                line = raw.strip()
                if not line or line.startswith("#"):
                    continue
                if "|" in line:
                    t, label = line.split("|", 1)
                elif "=" in line:
                    t, label = line.split("=", 1)
                else:
                    t, label = line, "截图"
                specs.append((t.strip(), label.strip() or "截图"))

    if not specs:
        raise SystemExit("至少提供一个 --at 时间=标签，或 --times-file")

    index = []
    seen = set()
    for i, (time_text, label) in enumerate(specs, start=1):
        seconds = parse_time(time_text)
        key = hms(seconds)
        if key in seen:
            continue
        seen.add(key)
        filename = "%02d-%s-%s.jpg" % (len(index) + 1, key, safe_name(label))
        target = os.path.join(out, filename)
        cmd = [
            ffmpeg,
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            "%.3f" % seconds,
            "-i",
            video,
            "-frames:v",
            "1",
            "-q:v",
            "2",
            "-y",
            target,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if proc.returncode != 0 or not os.path.isfile(target):
            print("抽帧失败 %s: %s" % (time_text, (proc.stderr or "").strip()[:400]))
            continue
        index.append({
            "seconds": seconds,
            "time": "%02d:%02d:%02d" % (int(seconds) // 3600, (int(seconds) % 3600) // 60, int(seconds) % 60),
            "label": label,
            "file": filename,
        })
        print("已抽帧 %s → %s" % (time_text, target))

    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
        f.write("\n")
    lines = ["# 抽帧索引", "", "| 时间 | 标签 | 文件 |", "| --- | --- | --- |"]
    for row in index:
        lines.append("| %s | %s | `%s` |" % (row["time"], row["label"], row["file"]))
    with open(os.path.join(out, "index.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("索引已写入：%s" % os.path.join(out, "index.md"))


if __name__ == "__main__":
    main()