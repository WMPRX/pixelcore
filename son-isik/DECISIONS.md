# Decisions: SON IŞIK

- **Deliverable:** film, 30.0 s, 9:16, `out/son-isik.mp4` (1080×1920, 24 fps, AAC). Each of the 6 shots can be produced alone: `clips/shotN.mp4`. Shot plan: `STORYBOARD.md`.
- **Budget:** 90 min (film default). Software WebGL (SwiftShader) runs at 1–7 s/frame, so the shots were recorded in parallel at q=med.
- **Frame:** 270×480 internal, the 9:16 preset. The smallest thing that must read is the robot's eye: a 4 px lens inside a 6 px ring. Robot about 40 px tall (8 % of the long side). Output ×4. One continuous set of 900×760 world px, one keyed camera (`camAt`), one ×2 punch-in (15.2–18.0 s).
- **Input:** words only (the user's brief). The brief is the authority for the story, the 30 s length, the 9:16 format, the single consistent robot, 16-bit pixel art, no dialogue and the final line.
- **Planes:** sky (painted, z 1, tone clock night→dawn) · skyline z .92 (calm, 1×2 windows) · far z .82 · mid z .72 · street (play plane: facades occ 0, the road occ 255) · fore ink. The darkest darks are on the play plane and in the fore ink; the lightest lights are the flower core and the sun.
- **Shapes:** tower blocks with chipped tops (recur, varied per instance by hash), rubble heaps (relief), a rusted car, 3 lamp posts, the robot, the flower.
- **Forms:** facades flat; side faces turned planes; the road a plane pitched 62°; rubble relief; the car round (cylinderX); the robot's body and head round-shaded.
- **Materials:** CITY concrete with panels (facades) and cracked cells (road); RUST car; windows as emissive WARM recesses.
- **Light:** night key azimuth 118° / elevation 52°, cold [.4 .5 .95] at .45 · dawn key azimuth 70° / elevation 20°, warm [1 .68 .42] at 1.25. Lamps: flower (blue point light, pulsing), robot eye (spark), 3 street lamps (warm point lights), the touch flash (glow). Windows glow through bloom only (`emisGI 0`: thousands of tiny emitters feeding the GI stalled the software renderer).
- **Motion:** robot walk (held 2-pose steps), head look, crouch, reach. Flower sway in 6 Hz held steps. Ash particles. Energy cracks. Windows waking per facade band. Stars twinkle. Sun rises. The camera tilts, tracks and drifts.
- **Palette:** CITY 16, RUST 10, METAL 9, BLUE 8, WARM 7, STEM 6, NIGHT 9, DAWN 9, STAR 3, plus mix ramps (city × blue, city × warm, rust × blue). Accent: BLUE, which is rare until 18 s.
- **Sound:** an engine synth score (createScore, loop 0), rendered once for the whole 30 s and muxed into the joined film.
- **Out of scope:** no generated or recorded music files (synth placeholders), no dialogue.
