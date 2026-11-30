# cartoon-short-kit
Audio in, finished vertical cartoon short out. Articulated 2D bean-head cards in an inked, painted 3D world
(three.js in headless Chromium, no Remotion and no GPU needed), with synthesized music/SFX and kinetic 1–2 word captions.

- `engine/` renderer: world helpers, cards, ink pass, lens blur, grade & `FX3D` visual-proof helpers (`main.js`), painted & diegetic textures (`paint.js`),
  articulated universal + historical cast drawing (`roman.js` on top of `toon.ts`),
  snappy camera & squash-stretch motion helpers (`motion.js`).
- `example/soldier/` worked example "The Soldier Who Never Left" (`story.js` + `audio.py`).
- `tools/` `setup.sh` (new project), `timing.py` (word timings), `captions.py` (kinetic 1–2 word ASS subtitles), `render.mjs` (frames), `sheet.py` (contact sheets), `mix.py` (−18 dB music bed + capped SFX under voice), `finish.sh` (loudness normalization, peak limiter, caption burn-in, encode, QA).
- Audio & caption flow: `python3 timing.py voice.mp3 script.txt --out work` -> `audio.py` writes `music.wav` & `sfx.wav` -> `python3 mix.py voice.mp3 music.wav sfx.wav` -> `bash finish.sh "Title"`.

Quick start: `bash tools/setup.sh ~/shorts/my-short && cd ~/shorts/my-short && python3 timing.py voice.mp3 script.txt --out work`