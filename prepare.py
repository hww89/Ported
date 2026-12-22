#!/usr/bin/env python3
"""Build the iOS web bundle (ios/www) from a checkout of the upstream game."""
import json, re, shutil, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parent
src = Path(sys.argv[1]).resolve() / "src"
out = root / "ios" / "www"
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(src, out, ignore=shutil.ignore_patterns(
    "__old", "__OLD", "Map Maker", "electron", "node_modules", ".*", "*.map"))
for extra in ("docs", "editor", "files", "manual", "playground", "test", "src", "utils"):
    shutil.rmtree(out / "opensource" / "threejs" / extra, ignore_errors=True)
for f in ("shim.js", "touch.js"):
    shutil.copy(root / "web" / f, out / f)

# Map list that the Electron app used to read from disk.
maps = {d.name: len(list(d.glob("chunk*.json"))) for d in (out / "maps").iterdir() if d.is_dir()}
(out / "maps" / "index.json").write_text(json.dumps(maps))

# Older iOS versions can't play Ogg, so convert to AAC.
for ogg in list(out.rglob("*.ogg")):
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(ogg), "-c:a", "aac", "-b:a", "128k",
                    str(ogg.with_suffix(".m4a"))], check=True)
    ogg.unlink()

def edit(rel, old, new):
    p = out / rel
    text = p.read_text(encoding="utf-8")
    if old not in text:
        sys.exit(f"Patch failed: {old!r} not found in {rel}")
    p.write_text(text.replace(old, new), encoding="utf-8")

edit("Base Game/AudioLibrary.js", ".ogg'", ".m4a'")
# Offline app: drop the CDN polyfill (iOS 16.4+ has import maps).
edit("Base Game/index.html", '<script async src="https://unpkg.com/es-module-shims@1.6.3/dist/es-module-shims.js"></script>', "")
edit("Base Game/index.html", 'setQualityMode("Ultra")', 'setQualityMode("Performance")')
edit("Base Game/index.html", "</html>", '<script src="../touch.js"></script>\n</html>')
edit("Base Game/index.html", "Left-Click to Start", "Tap to Start")
edit("Base Game/index.html", "Click to Resume", "Tap to Resume")
# The menu starts on floor 4; start at the tutorial floor instead.
edit("launcher/menu.html", "const starting_level = `03_FLOOR_04`;", "const starting_level = `00_FLOOR_01`;")
edit("Base Game/cutscene.html", "video.autoplay = true;", "video.autoplay = true;\n    video.playsInline = true;")

# The shim must run before any game script.
for page in out.rglob("*.html"):
    if "opensource" in page.parts:
        continue
    text = page.read_text(encoding="utf-8", errors="ignore")
    text, n = re.subn(r"<head[^>]*>", lambda m: m[0] + '\n<script src="../shim.js"></script>', text, count=1)
    if not n:
        text = '<meta name="viewport" content="width=device-width, initial-scale=1">\n<script src="../shim.js"></script>\n' + text
    page.write_text(text, encoding="utf-8")
print("Built", out)
