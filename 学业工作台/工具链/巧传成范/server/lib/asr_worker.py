import json
import os
import sys
import time
import wave

MODEL_DIR = os.environ.get("WB_ASR_MODEL", r"D:\Tools\models\fw-small")
PROMPT = os.environ.get(
    "WB_ASR_PROMPT",
    "学业工作台口令：打开解行相应，巧传成范，法依程式，配图库，逻辑地图，真实题库，学情，总览，检查一下，今天该干什么，哪有离子反应，记速记，速记，错题，疑问，待办，复盘，要点，化学第三章第二节。",
)
HALLUCINATIONS = (
    "字幕由",
    "请不吝点赞",
    "谢谢观看",
    "谢谢收看",
    "Subtitles by",
    "Amara.org",
)

model = None


def ensure_stdout():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass


def emit(obj):
    sys.stdout.write(json.dumps(obj, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def load_model():
    global model
    if model is not None:
        return model
    from faster_whisper import WhisperModel

    threads = int(os.environ.get("WB_ASR_THREADS", "4") or 4)
    model = WhisperModel(MODEL_DIR, device="cpu", compute_type="int8", cpu_threads=threads)
    return model


def duration_of(path):
    try:
        if path.lower().endswith(".wav"):
            with wave.open(path, "rb") as w:
                rate = w.getframerate() or 16000
                return w.getnframes() / float(rate)
    except Exception:
        return 0.0
    return 0.0


def clean(text):
    text = (text or "").strip()
    for bad in HALLUCINATIONS:
        if bad.lower() in text.lower():
            return ""
    return text


def transcribe(path):
    started = time.time()
    m = load_model()
    segments, info = m.transcribe(
        path,
        language="zh",
        beam_size=1,
        best_of=1,
        temperature=0.0,
        condition_on_previous_text=False,
        initial_prompt=PROMPT,
        vad_filter=False,
        without_timestamps=True,
    )
    parts = []
    for seg in segments:
        if seg.no_speech_prob and seg.no_speech_prob > 0.75 and (seg.avg_logprob or 0) < -1.0:
            continue
        parts.append(seg.text)
    text = clean("".join(parts))
    return {
        "ok": True,
        "text": text,
        "ms": int((time.time() - started) * 1000),
        "audioSeconds": round(float(getattr(info, "duration", 0.0) or duration_of(path)), 2),
    }


def main():
    ensure_stdout()
    for raw in sys.stdin:
        raw = raw.strip()
        if not raw:
            continue
        req_id = None
        try:
            req = json.loads(raw)
            req_id = req.get("id")
            action = req.get("action") or "transcribe"
            if action == "ping":
                m = load_model()
                emit({"id": req_id, "ok": True, "ready": True, "model": os.path.basename(MODEL_DIR), "modelType": type(m).__name__})
                continue
            if action == "quit":
                emit({"id": req_id, "ok": True, "bye": True})
                break
            path = req.get("path") or ""
            if not path or not os.path.isfile(path):
                emit({"id": req_id, "ok": False, "error": "AUDIO_NOT_FOUND", "message": "音频文件不存在"})
                continue
            out = transcribe(path)
            out["id"] = req_id
            emit(out)
        except Exception as err:
            emit({"id": req_id, "ok": False, "error": "ASR_FAILED", "message": str(err)})


if __name__ == "__main__":
    main()