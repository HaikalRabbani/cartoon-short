#!/usr/bin/env python3
"""Generate kinetic 1-2 word ASS captions from work/words.json.
Usage: python3 captions.py work/words.json [--out work/captions.ass] [--max-words 2]
Positioned at lower-center safe zone (y = 72% on 1080x1920 -> MarginV = 520).
"""
import json, re, sys, os

def fmt_ass(t):
    t = max(0.0, float(t))
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def build_chunks(words, max_words=2):
    chunks = []
    cur = []
    for i, w in enumerate(words):
        txt = w["w"].strip()
        if not txt:
            continue
        cur.append(w)
        ends_sentence = bool(re.search(r"[.!?,;:]$", txt))
        long_gap = (i + 1 < len(words)) and (words[i + 1]["s"] - w["e"] > 0.22)
        if len(cur) >= max_words or ends_sentence or long_gap:
            raw_text = " ".join(x["w"].strip() for x in cur)
            clean_text = re.sub(r"[\"'“”]", "", raw_text).upper()
            chunks.append({
                "text": clean_text,
                "s": cur[0]["s"],
                "e": cur[-1]["e"]
            })
            cur = []
    if cur:
        raw_text = " ".join(x["w"].strip() for x in cur)
        clean_text = re.sub(r"[\"'“”]", "", raw_text).upper()
        chunks.append({"text": clean_text, "s": cur[0]["s"], "e": cur[-1]["e"]})
    # Ensure seamless non-overlapping display windows with slight hold
    for i in range(len(chunks)):
        if i + 1 < len(chunks):
            chunks[i]["e"] = min(chunks[i + 1]["s"], max(chunks[i]["e"] + 0.08, chunks[i]["s"] + 0.14))
        else:
            chunks[i]["e"] = max(chunks[i]["e"] + 0.15, chunks[i]["s"] + 0.2)
    return chunks

def write_ass(chunks, out_path):
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Kinetic,Arial Black,82,&H00FFFFFF,&H0000FFFF,&H00000000,&H96000000,-1,0,0,0,100,100,1.5,0,1,7.5,3,2,60,60,520,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = [header.strip()]
    for ch in chunks:
        # Subtle 80ms pop-in scale animation {\fscx112\fscy112\t(0,80,\fscx100\fscy100)}
        styled = r"{\fscx112\fscy112\t(0,80,\fscx100\fscy100)}" + ch["text"]
        lines.append(f"Dialogue: 0,{fmt_ass(ch['s'])},{fmt_ass(ch['e'])},Kinetic,,0,0,0,,{styled}")
    os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

if __name__ == "__main__":
    words_path = sys.argv[1] if len(sys.argv) > 1 else "work/words.json"
    out_path = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else "work/captions.ass"
    max_w = int(sys.argv[sys.argv.index("--max-words") + 1]) if "--max-words" in sys.argv else 2
    words = json.load(open(words_path, "r", encoding="utf-8"))
    chunks = build_chunks(words, max_words=max_w)
    write_ass(chunks, out_path)
    print(f"wrote {out_path} ({len(chunks)} kinetic chunks)")