---
name: cartoon-audio-short
description: Make a vertical animated cartoon short. Offers 10 ideas, writes the script, then turns the user's voiceover into a finished MP4 with music, SFX, and kinetic 1-2 word captions. Use for any cartoon short or animated story video request.
---

## Execution Ownership & User Role (CRITICAL)

- **User Role (Input Only):** The user is a non-technical creator. Their ONLY responsibilities are:
  1. Selecting a story angle/idea proposed by the AI and approving the 5-Beat script.
  2. Providing the recorded voiceover audio file (unless TTS is explicitly requested).
- **AI Role (Full Autonomous Execution):** Once the script is approved and voiceover audio is available, the AI MUST autonomously execute every remaining step in the workspace (`setup.sh`, `timing.py`, `captions.py`, scene assembly, `render.mjs`, `mix.py`, and `finish.sh`) until the final `.mp4` file is produced.
- **Zero User-Side Commands:** NEVER ask the user to run terminal commands, edit code, install dependencies, or trigger renders manually. Deliver the completed `.mp4` file path directly upon completion.

# Cartoon short: idea → script → voiceover → finished MP4

## The Look

White-headed stick-figure cartoon characters inside colorful, detailed stylized 3D environments.

**Character design (consistent across all scenes):**
- **Head:** Simple round white/ivory head with a clean dark outline.
- **Face:** Minimal black eyes, eyebrows, and mouth with dynamic, expressive facial changes.
- **Body and limbs:** Simple black line-style arms and legs. Avoid realistic hands, fingers, skin-colored limbs, or detailed anatomy.
- **Clothing:** Colorful outfits that change according to each character's role, profession, and story.
- **Consistency:** Maintain the same basic head shape, facial style, and proportions across all characters and scenes.
- Characters must remain visually simple even when placed in detailed 3D environments.

**Environment and cinematography:**
- Detailed, colorful, stylized 3D environments.
- Cinematic lighting, painted textures, depth-of-field, and dynamic camera movements.
- Use varied camera angles, shot sizes, and cinematic compositions to keep the visuals engaging.

**Visual reference direction:**
Follow the general character design and visual language of the supplied "Why Perfect Railroads Don't Work" reference video. Use it as a style reference, not as a source to copy specific scenes, shots, characters, or story elements.

**Implementation priority:**
- Reuse the existing character engine and drawing functions wherever possible.
- Preserve existing expressions, poses, costumes, props, and animation compatibility.
- Modify only the components necessary to achieve the target visual style.
- Do not rebuild the rendering pipeline just to change character appearance.
- Keep implementation lightweight and token-efficient. Avoid unnecessary exploration, refactoring, and duplicated systems.
- Before a full render, generate a small visual test to verify character consistency.

**Output:** 1080x1920, 30 fps, matching the voiceover duration, with kinetic 1–2 word captions.

## Rules

- Stories, characters, and shots are always original. Never recreate another creator's video shot for shot.
- No real, named living people as characters, and no brand mascots or logos.
- **Kinetic Captions:** Enabled by default via `captions.py` + `finish.sh` (1–2 words per pop, uppercase ExtraBold white with thick black outline, locked at lower-center `y = 72%` safe zone). Pass `--no-captions` to `finish.sh` only if the user explicitly asks for no captions.
- Diegetic text (newspapers, calendars, gauges, signs) must use planar UVs so text never renders mirrored.
- Never edit or re-time the voice. Visual reactions land 0–3 frames before their spoken word.
- **Audio levels:** Music bed defaults to **−18 dB** (`0.125×` voice gated RMS) via `mix.py` so narration and spoken character lines cut through cleanly; SFX sit below the voice with peaks capped at `0.75×` voice peak.
- Keep the user informed with a task list. Send a stills contact sheet before the full render.

## Stage 1: Intake (always first)

If an audio file is already attached, skip to Stage 4. If a script was also given, use it for timing.

Otherwise ask: **"Where are you starting from?"**

- **Voiceover ready**: ask them to upload it, plus the script text if available. Go to Stage 4 when it arrives.
- **I have a script, need the voiceover**: tighten the script per Stage 3, return it with recording tips, ask for the upload, then go to Stage 4.
- **Need video ideas and a script**: go to Stage 2.

Ask target length if unspecified (default 25–35 s; 45–60 s allowed).

## Stage 2: 10 video ideas

Give 10 numbered ideas in one reply and ask the user to reply with a number (or "more"). Each idea gets:

- **Title** (5–8 words, curiosity-driven).
- **Hook line**: first spoken sentence, a paradox or physical mystery stated as fact.
- **The twist** in one line (the ironic or scientific payoff).
- **Why it animates well**: 2–3 visual beats (a breakdown, a macro proof, a dramatic reaction).
- **True or legend**: plainly state whether it is documented history, science/engineering, or folklore.

Verify key facts via search for anything presented as true. Mix across eras and themes (engineering, science, history, weird laws, accidents, inventions).

## Stage 3: Script (after they pick)

Write spoken narration + **1 short spoken character line** (optional, e.g., an engineer, boss, or witness shouting a 3–6 word reaction), sized at **~2.8 words/s** (30 s ≈ 85 words, 55 s ≈ 155 words):

1. **Anomaly Hook** (sentence 1, no setup): bold paradoxical fact.
2. **Stakes & Setting** (1–2 lines): concrete era, place, and stakes.
3. **Conflict + Spoken Character Line**: escalation with an exaggeration joke and 1 voiced character reaction.
4. **False Victory / Doubt**: everyone assumes the problem is solved.
5. **Visual Proof & Climax**: the hidden physical mechanism revealed and the final punchline.

Use plain spoken language, contractions, short sentences (7–14 words), and numbers written as words. Provide:

- Copyable script block with word count and estimated duration.
- Brief shot-by-shot visual plan.
- Recording tips (steady narrator voice, distinct character voice for the 1 spoken line, natural pauses at periods, export clean without music).

## Stage 4: Build the video (after voiceover upload)

### 4.0 Setup

If `~/cartoon-short/kit` does not exist in the workspace, clone the repository directly without asking the user:

```bash
git clone --depth 1 https://github.com/HaikalRabbani/cartoon-short ~/cartoon-short
```

Clone or extract the kit and create a project folder:

`bash kit/tools/setup.sh ~/shorts/<slug>`

Requirements: Node 22.6+ (`module.stripTypeScriptTypes`), Python 3 (`numpy`, `scipy`, `Pillow`), `ffmpeg`, and Playwright Chromium (`--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Inform the user of estimated render time before starting a long render.

### 4.1 Timing & Kinetic Captions

1. Run `python3 timing.py voice.mp3 script.txt --out work` to produce `work/words.json` and `work/phrases.json`.
2. Run `python3 captions.py work/words.json --out work/captions.ass` to build the 1–2 word kinetic subtitle track.

### 4.2 Shot Plan (`work/PLAN.md` before coding)

- High-velocity pacing: **1.2–2.5 s per shot** (24–32 shots for 60 s; 12–16 shots for 30 s). Never hold a static frame longer than 2.5 s.
- Frame 0 is already the hook image.
- Alternate shot scales: MCU hook → wide establishing → ground/macro insert → two-shot argument → reaction close-up → climax environment spectacle.
- Use light presets (`day`, `golden`, `night`) and 6-frame white flashes (`C.flash`) on time jumps.

### 4.3 World & Visual Proof (`web/story.js` & `web/paint.js`)

- Keep `web/main.js` intact; author your shot plan, cameras, actors, FX, and `buildWorld(scene, E)` inside `web/story.js`.
- Use `window.FX3D` helpers for physical/scientific proof:
  - `FX3D.makeHeatMaterial(baseHex)` + `FX3D.setHeatLevel(mat, 0..1)` for thermal expansion, voltage, pressure, or stress glow.
  - `FX3D.bendMesh(mesh, 0..1, 'z')` for buckling rails, sagging bridges, or flexing beams.
  - `FX3D.createDiegeticPlane(canvas, w, h)` + `P.newspaper` / `P.calendarPage` / `P.gaugeScale` for crisp, non-mirrored diegetic inserts.

### 4.4 Articulated Cast (`web/roman.js` → `web/toon.js`)

- Call `T.castFront(p, outfitKey, opts)` (or `T.romanFront`) on a 600×1000 canvas (`1 unit = 0.00225 m`).
- Use `poseMode` (`'stand'`, `'crouch'`, `'sit'`, `'lean'`, `'stride'`), `torsoLean`, `torsoSquash`, `headYaw` (`-1..1`), `faceTint`, `reaction` (`'steam'`, `'sweat'`, `'shock'`, `'anger'`), and `prop` (`'saw'`, `'caliper'`, `'newspaper'`, `'clipboard'`, `'wrench'`, `'coin'`, `'cane'`).
- Rebuild after edits: `cat web/toonbase.js web/roman.js > web/toon.js`.

### 4.5 Camera & Motion (`web/motion.js`)

- Use `camFromKeys(keys, f, { kicks, shakes })`, `whipPan()`, `snapZoom()`, and `squashStretch()`.
- Apply `idle(f, seed)` and `blinkAt(f, seed)` to every on-screen character card.

### 4.6 Look Check, Mix & Finish

1. Render stills contact sheet: `node render.mjs stills/a "5,45,..."` → `python3 sheet.py stills/a stills/sheet_a.jpg`. Send to user.
2. Render all frames: `node render.mjs frames "0-<N-1>"` (`RESUME=1` to continue).
3. Synthesize stems in `audio.py` (`music.wav`, `sfx.wav`), then mix: `python3 mix.py voice.mp3 music.wav sfx.wav`.
4. Encode & QA: `bash finish.sh "Title Of Short"` (normalizes to −14 LUFS, limits peaks to −1 dBFS, regenerates and burns `work/captions.ass` from `work/words.json` unless `--no-captions` is passed, runs freeze/black QA, and outputs `out/qa_sheet.jpg`). To adjust subtitle text or timing, edit `work/words.json` instead of `work/captions.ass`.