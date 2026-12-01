#!/usr/bin/env bash
# kit/tools/setup.sh
# Initializes a new vertical cartoon-short project workspace.
# Usage: bash kit/tools/setup.sh ~/shorts/<slug>

set -euo pipefail

if [[ $# -lt 1 || -z "${1:-}" ]]; then
  echo "Usage: bash kit/tools/setup.sh <project_dir>" >&2
  exit 1
fi

RAW_TARGET="${1/#\~/$HOME}"
mkdir -p "$RAW_TARGET"
PROJ_DIR="$(cd "$RAW_TARGET" && pwd)"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KIT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
VENDOR_DIR="$KIT_DIR/vendor"

echo "==> Initializing cartoon-short project at: $PROJ_DIR"

# 1. Create standard project directory tree
mkdir -p "$PROJ_DIR"/{web/lib,work,stills,frames,out}
mkdir -p "$VENDOR_DIR"

# 2. Provision Three.js r160 (prefer bundled vendor/three.module.js; fetch only if absent)
THREE_VER="0.160.0"
THREE_MOD="$VENDOR_DIR/three.module.js"

if [[ ! -s "$THREE_MOD" ]]; then
  echo "==> Caching Three.js v${THREE_VER} (three.module.js)..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "https://unpkg.com/three@${THREE_VER}/build/three.module.js" -o "$THREE_MOD"
  elif command -v wget >/dev/null 2>&1; then
    wget -qO "$THREE_MOD" "https://unpkg.com/three@${THREE_VER}/build/three.module.js"
  else
    echo "[ERROR] three.module.js missing and neither curl nor wget found." >&2
    exit 1
  fi
fi

cp "$THREE_MOD" "$PROJ_DIR/web/lib/three.module.js"

# 3. Copy engine modules & build concatenated web/toon.js
ENGINE_FILES=(main.js paint.js motion.js toonbase.js roman.js story.js)
for f in "${ENGINE_FILES[@]}"; do
  if [[ -f "$KIT_DIR/engine/$f" ]]; then
    cp "$KIT_DIR/engine/$f" "$PROJ_DIR/web/$f"
  else
    echo "[WARN] Engine file missing: $KIT_DIR/engine/$f" >&2
  fi
done

if [[ -f "$PROJ_DIR/web/toonbase.js" && -f "$PROJ_DIR/web/roman.js" ]]; then
  cat "$PROJ_DIR/web/toonbase.js" "$PROJ_DIR/web/roman.js" > "$PROJ_DIR/web/toon.js"
  echo "==> Built web/toon.js (toonbase.js + roman.js)"
else
  echo "[ERROR] Failed to build web/toon.js: toonbase.js or roman.js missing." >&2
  exit 1
fi

# 4. Copy deterministic 1080x1920 web/index.html
if [[ -f "$KIT_DIR/engine/index.html" ]]; then
  cp "$KIT_DIR/engine/index.html" "$PROJ_DIR/web/index.html"
else
  echo "[ERROR] Missing $KIT_DIR/engine/index.html" >&2
  exit 1
fi

# 5. Copy pipeline runner tools into project root (excluding setup.sh)
for tool in "$KIT_DIR/tools/"*; do
  base="$(basename "$tool")"
  [[ "$base" == "setup.sh" ]] && continue
  if [[ -f "$tool" ]]; then
    cp "$tool" "$PROJ_DIR/$base"
    [[ "$base" == *.sh ]] && chmod +x "$PROJ_DIR/$base"
  fi
done

# 6. Link local node_modules (Playwright) if present in kit or repo root
REPO_DIR="$(cd "$KIT_DIR/.." && pwd)"
if [[ ! -e "$PROJ_DIR/node_modules" ]]; then
  if [[ -d "$KIT_DIR/node_modules" ]]; then
    ln -s "$KIT_DIR/node_modules" "$PROJ_DIR/node_modules"
  elif [[ -d "$REPO_DIR/node_modules" ]]; then
    ln -s "$REPO_DIR/node_modules" "$PROJ_DIR/node_modules"
  fi
fi

# 7. Create non-destructive starter files in work/
[[ -f "$PROJ_DIR/work/script.txt" ]] || : > "$PROJ_DIR/work/script.txt"
[[ -f "$PROJ_DIR/work/PLAN.md" ]] || cat > "$PROJ_DIR/work/PLAN.md" <<'EOF'
# Shot Plan (30 fps)
- Beat 1 (Hook):
- Beat 2 (Stakes & Setting):
- Beat 3 (Conflict + Spoken Line):
- Beat 4 (False Victory):
- Beat 5 (Visual Proof & Climax):
EOF

# 8. Preflight runtime check
echo "==> Preflight check:"
for bin in node python3 ffmpeg; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "  [OK] $bin ($(command -v "$bin"))"
  else
    echo "  [WARN] $bin not found in PATH" >&2
  fi
done

echo "==> Ready! Next steps inside $PROJ_DIR:"
echo "    1. Place voice.mp3 and work/script.txt"
echo "    2. python3 timing.py voice.mp3 work/script.txt --out work"
echo "    3. python3 captions.py work/words.json --out work/captions.ass"
