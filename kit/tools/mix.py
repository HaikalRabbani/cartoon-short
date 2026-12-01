#!/usr/bin/env python3
"""Level-lock the stems under the voice.
Usage: python3 mix.py voice.mp3 music.wav sfx.wav [out=mix_raw.wav] [--music-db -18]
Default music = -18 dB vs voice gated RMS (crystal-clear narration & dialogue).
SFX = 50% (-6 dB) gated RMS, peaks capped at 0.75x voice peak.
"""
import sys, subprocess, numpy as np
from scipy.io import wavfile

args = [a for a in sys.argv[1:] if not a.startswith("--")]
music_db = float(sys.argv[sys.argv.index("--music-db") + 1]) if "--music-db" in sys.argv else -18.0
voice, music, sfx = args[0:3]
out = args[3] if len(args) > 3 else 'mix_raw.wav'

SR, m = wavfile.read(music)
SR2, s = wavfile.read(sfx)
assert SR == SR2, 'stems must share a sample rate'

def tofloat(x):
    x = x.astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    return x / 32768 if np.abs(x).max() > 2 else x

m, s = tofloat(m), tofloat(s)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', voice, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(np.float64)
N = len(v)
fit = lambda x: np.pad(x[:N], (0, max(0, N - len(x))))
m, s = fit(m), fit(s)

def grms(x, gate_db):
    blk, hop, p = int(0.4 * SR), int(0.1 * SR), []
    for i in range(0, max(1, len(x) - blk), hop):
        q = np.mean(x[i:i + blk] ** 2)
        if 10 * np.log10(q + 1e-12) > gate_db: p.append(q)
    return np.sqrt(np.mean(p)) if p else 1e-6

rv, rm, rs = grms(v, -50), grms(m, -60), grms(s, -60)
music_ratio = 10 ** (music_db / 20.0)
gm = music_ratio * rv / max(rm, 1e-6)
gs = min(0.5 * rv / max(rs, 1e-6), 0.75 * np.abs(v).max() / max(np.abs(s).max(), 1e-9))
mix = v + gm * m + gs * s
db = lambda a: 20 * np.log10(max(a, 1e-12))
print(f'voice gated rms {db(rv):.2f} dBFS | music {db(grms(gm*m,-70)/rv):.2f} dB vs voice | sfx {db(grms(gs*s,-70)/rv):.2f} dB vs voice | sfx peak {db(gs*np.abs(s).max()/np.abs(v).max()):.2f} dB vs voice peak')
wavfile.write(out, SR, mix.astype(np.float32))
print('wrote', out, f'{N/SR:.2f}s')