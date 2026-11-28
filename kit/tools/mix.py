#!/usr/bin/env python3
"""Level-lock the stems under the voice. usage: python3 mix.py voice.mp3 music.wav sfx.wav [out=mix_raw.wav]
Music = 50 % of the voice's gated RMS (-6 dB). SFX = 50 % gated RMS, peaks capped at 0.7x the voice peak.
Only one linear gain per stem; no ducking, no compression. finish.sh adds the final loudness gain + peak limiter."""
import sys, subprocess, numpy as np
from scipy.io import wavfile
voice, music, sfx = sys.argv[1:4]; out = sys.argv[4] if len(sys.argv) > 4 else 'mix_raw.wav'
SR, m = wavfile.read(music); SR2, s = wavfile.read(sfx)
assert SR == SR2, 'stems must share a sample rate'
def tofloat(x):
    x = x.astype(np.float64)
    if x.ndim > 1: x = x.mean(axis=1)
    return x / 32768 if np.abs(x).max() > 2 else x
m, s = tofloat(m), tofloat(s)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', voice, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(np.float64)
N = len(v); fit = lambda x: np.pad(x[:N], (0, max(0, N - len(x))))
m, s = fit(m), fit(s)
def grms(x, gate_db):
    blk, hop, p = int(0.4 * SR), int(0.1 * SR), []
    for i in range(0, max(1, len(x) - blk), hop):
        q = np.mean(x[i:i + blk] ** 2)
        if 10 * np.log10(q + 1e-12) > gate_db: p.append(q)
    return np.sqrt(np.mean(p))
rv, rm, rs = grms(v, -50), grms(m, -60), grms(s, -60)
gm = 0.5 * rv / rm
gs = min(0.5 * rv / rs, 0.7 * np.abs(v).max() / max(np.abs(s).max(), 1e-9))
mix = v + gm * m + gs * s
db = lambda a: 20 * np.log10(a)
print(f'voice gated rms {db(rv):.2f} dBFS | music {db(grms(gm*m,-70)/rv):.2f} dB vs voice | sfx {db(grms(gs*s,-70)/rv):.2f} dB vs voice | sfx peak {db(gs*np.abs(s).max()/np.abs(v).max()):.2f} dB vs voice peak')
wavfile.write(out, SR, mix.astype(np.float32))
print('wrote', out, f'{N/SR:.2f}s')
