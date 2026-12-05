# Alcatraz Firarı — pixel-art short (9:16)

- Final: `alcatraz_firari.mp4` (1080×1920, 24 fps, 4:26, H.264 + AAC 48 kHz, ≈ -15 LUFS)
- Internal frame 270×480, upscaled ×4 nearest. 31 shots, cut to the narration's word timestamps (`shots.json`).
- Narration: ElevenLabs `eleven_v4`, voice "Kaan" (Turkish), `audio/narration.mp3`, alignment in `audio/align.json`.
- Score and sound effects: synthesised locally (`tools/sound.py` → `audio/bed.wav`).
- Shot modules in `shots_src/` (island, cellblock, cell, tunnel, table, portrait); `?shot=<module>&v=<variant>&d=<seconds>`.
- Rebuild: serve the folder (`scripts/serve.mjs --port 8457`), `tools/render_all.sh`, `python3 tools/sound.py`, `tools/assemble.sh`.
- Captured on the low light tier (software WebGL), 2-frame settle; point lights were replaced by plain lights (they hung on SwiftShader).
