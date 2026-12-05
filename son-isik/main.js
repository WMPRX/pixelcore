// @ts-check
// SON IŞIK — 30 s, 9:16 (270 × 480 internal, × 4 = 1080 × 1920), a cinematic pixel-art film on the pixelcore engine.
//
// ONE continuous set (an abandoned street, three depth planes of towers, a painted sky) seen by ONE camera that
// travels through six shots. Everything is a pure function of the scene clock t (0 … 30 s), so any shot can be
// rendered on its own:   record.mjs index.html --from <shot.t0> --seconds <shot.len>   (SHOTS below, STORYBOARD.md)
// or previewed alone in the browser with ?shot=N (the film then starts at that shot's first frame).
//
// Story: a small robot walks alone through a dead, dark city, finds a flower that gives off blue light, touches it;
// the energy runs through the street, the windows and lamps wake, and the sun rises. Final line on screen.

import {
  createApp, STEP, mergeEnv, setFrame, bakeScene, layerStack, Z,
  rampFrom, buildPalette, registerPalette, hexToLinear, mixRamps,
  valueNoise, hash1, hash2, clamp, smoothstep,
  shapeRect, shapePoly, shapeEdge, shapeFill, shapeFn, formFlat, formPlane, formRound, formRelief, formBevel,
  patternOf, paintSurface, bakeOcclusion, keyLight, blendEnv,
  Plate, skyGradient, createToneClock, createEmitterSwitch,
  makeStyle, liveStyle, loopParticles, createScore, FONT_BOLD, scaleFont, measureText,
} from './engine/pixelcore.js';
import { draw as drawText } from './engine/ui/font.js';

const FRAME = { width: 270, height: 480, // px:size
};
const S = setFrame(FRAME.width, FRAME.height);
const W = FRAME.width, H = FRAME.height;
const WW = 900, WH = 760;                    // the set (world px): wide for the walk, tall for the tilts
const FLOOR = 700;                           // top of the street
const FEET = FLOOR + 9;                      // where the robot stands (a little into the pavement band)
const FLOWER_X = 600, FLOWER_Y = FEET + 1;
const T_END = 30;

// ---------------------------------------------------------------------------------------------------------------
// SHOTS — the film's timeline. Each shot can be produced alone (record --from t0 --seconds len).
export const SHOTS = [
  { n: 1, t0: 0, t1: 5, name: 'Ölü şehir' },
  { n: 2, t0: 5, t1: 11, name: 'Yalnız yürüyüş' },
  { n: 3, t0: 11, t1: 16, name: 'Mavi ışık' },
  { n: 4, t0: 16, t1: 20, name: 'Dokunuş' },
  { n: 5, t0: 20, t1: 25, name: 'Uyanış' },
  { n: 6, t0: 25, t1: 30, name: 'Gün doğumu' },
];

// ---------------------------------------------------------------------------------------------------------------
// PALETTE — cold dead concrete, the robot's warm rust (it is the only warm thing at night), the flower's blue (the
// only blue light until the touch), the windows' and the sun's warm gold, a night sky and a dawn sky.
const CITY = rampFrom([0x06070c, 0x161a27, 0x2e3346, 0x565c74, 0x8d90a6, 0xc4c3cf], 16);
const RUST = rampFrom([0x2a120a, 0x6e3418, 0xb4642a, 0xe6a04c, 0xffe0a0], 10);
const METAL = rampFrom([0x0b0c11, 0x262a36, 0x4c5466, 0x8a94a6, 0xc8d0dc], 9);
const BLUE = rampFrom([0x061a34, 0x0f58a0, 0x2fb0ff, 0x9eecff, 0xf2ffff], 8);
const WARM = rampFrom([0x4a200e, 0xb8602a, 0xf0a850, 0xffe2a0, 0xfff8e6], 7);
const STEM = rampFrom([0x08161a, 0x15403c, 0x2c7a66, 0x6cc0a0], 6);
const NIGHT = rampFrom([0x03040a, 0x080b18, 0x0f1328, 0x181d3a, 0x22264a, 0x2c2c52], 9);
const DAWN = rampFrom([0x232858, 0x4a3c7a, 0x8c4c82, 0xd0687a, 0xf09868, 0xffc87a, 0xfff0c4], 9);
const STAR = [0x3a4260, 0x7880a8, 0xdce4ff];
const BLUE_LIN = hexToLinear(0x48b8ff), WARM_LIN = hexToLinear(0xffb060), EYE_LIN = hexToLinear(0xffb050);
const LIT_BLUE = mixRamps([CITY.slice(2, 10)], [0.6, 1.4].map((k) => BLUE_LIN.map((c) => c * k)), { fill: [0.03, 0.035, 0.06], steps: 7 });
const LIT_WARM = mixRamps([CITY.slice(3, 12)], [0.6, 1.3].map((k) => WARM_LIN.map((c) => c * k)), { fill: [0.05, 0.05, 0.07], steps: 7 });
const RUST_BLUE = mixRamps([RUST.slice(1, 8)], [1.0].map((k) => BLUE_LIN.map((c) => c * k)), { fill: [0.02, 0.03, 0.05], steps: 6 });
registerPalette('sonisik', buildPalette({ ramps: [CITY, RUST, METAL, BLUE, WARM, STEM, NIGHT, DAWN, STAR, ...LIT_BLUE, ...LIT_WARM, ...RUST_BLUE] }));

// ---------------------------------------------------------------------------------------------------------------
// PLANES — sky (p .05) · skyline (z .92) · far towers (.82) · mid blocks (.72) · the street (play plane) · fore ink
const STACK = layerStack({
  planes: [{ name: 'mid', z: 0.72 }, { name: 'far', z: 0.82 }, { name: 'skyline', z: 0.92 }],
  near: 1, sky: true,
  haze: { color: [0.035, 0.04, 0.08], near: [0.02, 0.024, 0.045], to: 0.62 },
});
const PL = Object.fromEntries(STACK.planes.map((p) => [p.name, p]));

/** a layer px → world px for a plane of parallax p (bake.js: L = X·p + view/2·(1 − p)) */
const toWorld = (L, p, view) => (L - (view / 2) * (1 - p)) / p;

// windows: { layer, x, y, w, h, on } (layer texels; `on` = the moment the energy reaches it)
/** @type {Record<string, {x:number,y:number,w:number,h:number,on:number}[]>} */
const WINDOWS = { mid: [], far: [], skyline: [], surface: [] };
/** @type {{x:number, y:number, on:number}[]} */
const LAMPS = [];
/** @type {{x:number,y:number,w:number,h:number,c:number,on:number}[]} */
const SURF_WIN = [];
/** @type {{x:number,y:number,w:number,h:number,p:number,z:number,emis:number,c:number,on:number}[]} */
const WIN = [];
let SKY_KEYS = /** @type {any[]} */ ([]);
/** stars in sky-layer px */
const STARS = /** @type {number[]} */ ([]);

/** when the energy front (leaving the flower at t 18.1) reaches world x — near things first, far ones later */
const onTime = (wx, depth, seed) => 18.3 + Math.abs(wx - FLOWER_X) / 260 + depth * 1.3 + hash1(seed, 77) * 0.6;

/** a building block: face-on facade (panels), a darker side face (a turned plane), a broken top, a grid of windows */
function tower(pb, x, top, w, bottom, z, o) {
  const { ramp, body, detail, seed, win, layer, p, depth } = o;
  const face = shapeEdge(shapeRect(x, top, w, bottom - top), { kind: 'chip', sides: 'top', seed });
  paintSurface(pb, face, formFlat({ origin: [x, top] }), {
    ramp, body, pattern: patternOf('panels', { cell: [Math.max(4, win.dx), Math.max(4, win.dy)], seed }), wear: 0.35, detail, seed, occ: 0,
  }, { z });
  if (o.side) {                                       // the side face turned away from the moonlight: one step darker
    const sw = o.side;
    paintSurface(pb, shapePoly([x + w, top + 2, x + w + sw, top + 2 + Math.round(sw * 0.4), x + w + sw, bottom, x + w, bottom]),
      formPlane({ origin: [x + w, top], axes: [1, 0.4, 0, 1], normal: [0.8, 0] }), { ramp, body: Math.max(1, body - 2), pattern: patternOf('boards', { along: 'v', cell: [3, 12], seed }), detail, seed, occ: 0 }, { z: z + 0.004 });
  }
  let lit = false;
  // windows: dark recesses; some carry a lamp behind them (they wake later), some are broken (stay dark)
  for (let yy = top + win.my; yy + win.h < bottom - win.my; yy += win.dy) {
    for (let xx = x + win.mx; xx + win.w <= x + w - win.mx + 1; xx += win.dx) {
      const r = hash2(xx, yy, seed);
      pb.brush({ z: z + 0.006, occ: 0, emis: 0 });
      pb.rect(xx, yy, win.w, win.h, ramp[1]);
      if (r < win.lit) {                                       // a lamp behind it: lit per frame once the energy comes
        const band = Math.floor((bottom - yy) / 60);
        WIN.push({ x: xx, y: yy, w: win.w, h: win.h, p, z: z + 0.002, emis: win.emis,
          c: WARM[2 + (hash2(xx, yy, seed + 3) < 0.3 ? 1 : 0)], on: onTime(toWorld(x + w / 2, p, W), depth, x * 7 + top) + band * 0.22 + hash2(xx, yy, 9) * 0.15 });
      }
      if (false) {
        pb.brush({ z: z + 0.002, occ: 0, emis: win.emis });
        pb.rect(xx, yy, win.w, win.h, WARM[2 + (hash2(xx, yy, seed + 3) < 0.3 ? 1 : 0)]);
        lit = true;
      }
    }
  }
  pb.brush({ emis: 0 });
  // the switch works on whole bands of a facade (few uploads): the energy climbs each building band by band
  if (false) {
    const bands = Math.max(1, Math.min(4, Math.round((bottom - top) / 60))), bh = Math.ceil((bottom - top) / bands);
    const t0 = onTime(toWorld(x + w / 2, p, W), depth, x * 7 + top);
    for (let k = 0; k < bands; k++) {
      const y0 = bottom - (k + 1) * bh;
      const rx = Math.max(0, x), ry = Math.max(0, y0), rw = Math.min(pb.w, x + w) - rx, rh = Math.min(pb.h, y0 + bh) - ry;
      if (rw > 0 && rh > 0) WINDOWS[layer].push({ x: rx, y: ry, w: rw, h: rh, on: t0 + k * 0.22 });
    }
  }
}

function bake() {
  return bakeScene({
    seed: 7, view: [W, H], size: [WW, WH], layers: STACK.layers,
    stages: [
      { name: 'sky', paint(ctx) {
        const L = ctx.layers.sky, idx = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        const plate = (glowY, r, steps) => {
          const P = new Plate(L.w, L.h);
          skyGradient(P, 0, 0, L.w, L.h, idx, { seam: 5, warp: 7, curve: 1.15, glow: { x: L.w * 0.62, y: glowY, r, ry: r * 0.55, steps, toward: 'end' }, seed: 11 });
          return P;
        };
        const N = plate(L.h * 0.62, 160, 1.2), D = plate(L.h * 0.56, 230, 2.6);
        N.flush(L, NIGHT, { despeckle: false });
        SKY_KEYS = [{ plate: N, colors: NIGHT }, { plate: D, colors: DAWN }];
        for (let i = 0; i < 90; i++) {                 // stars: a hash list, drawn per frame (they fade at dawn)
          const sx = Math.floor(hash1(i, 5) * L.w), sy = Math.floor(Math.pow(hash1(i, 6), 1.6) * L.h * 0.55);
          STARS.push(sx, sy, hash1(i, 7) < 0.12 ? 2 : hash1(i, 8) < 0.5 ? 1 : 0);
        }
      } },
      { name: 'skyline', paint(ctx) {                   // far towers: few, large, calm; tiny windows
        const L = ctx.layers.skyline, p = PL.skyline;
        let x = -4, i = 0;
        while (x < L.w) {
          const w = 18 + Math.round(hash1(i, 31) * 26), top = Math.round(250 + hash1(i, 32) * 70 - (i % 4 === 1 ? 40 : 0));
          tower(L, x, top, w, L.h, p.z, { ramp: CITY, body: 3, detail: p.detail, seed: 300 + i, layer: 'skyline', p: p.parallax, depth: 2,
            win: { w: 1, h: 2, dx: 4, dy: 6, mx: 2, my: 4, lit: 0.3, emis: 40 } });
          if (i % 3 === 0) { L.brush({ z: p.z, occ: 0 }); L.rect(x + (w >> 1), top - 12, 1, 12, CITY[3]); }  // masts
          x += w + Math.round(hash1(i, 33) * 6) - 2; i++;
        }
      } },
      { name: 'far', paint(ctx) {
        const L = ctx.layers.far, p = PL.far;
        let x = -10, i = 0;
        while (x < L.w) {
          const w = 30 + Math.round(hash1(i, 41) * 34), top = Math.round(L.h - 250 - hash1(i, 42) * 120);
          tower(L, x, top, w, L.h, p.z, { ramp: CITY, body: 4, detail: p.detail, seed: 400 + i, layer: 'far', p: p.parallax, depth: 1.2, side: 5,
            win: { w: 2, h: 3, dx: 5, dy: 7, mx: 3, my: 5, lit: 0.4, emis: 55 } });
          x += w + 6 + Math.round(hash1(i, 43) * 22); i++;
        }
      } },
      { name: 'mid', paint(ctx) {
        const L = ctx.layers.mid, p = PL.mid;
        let x = -6, i = 0;
        while (x < L.w) {
          const w = 46 + Math.round(hash1(i, 51) * 40), top = Math.round(L.h - 200 - hash1(i, 52) * 140);
          tower(L, x, top, w, L.h, p.z, { ramp: CITY, body: 5, detail: p.detail, seed: 500 + i, layer: 'mid', p: p.parallax, depth: 0.6, side: 7,
            win: { w: 3, h: 4, dx: 8, dy: 10, mx: 5, my: 7, lit: 0.45, emis: 75 } });
          x += w + 14 + Math.round(hash1(i, 53) * 30); i++;
        }
        bakeOcclusion(L);
      } },
      { name: 'street', paint(ctx) {
        const P = ctx.layers.surface;
        // play-plane facades along the street: occ 0 so the lamps and the flower light them
        const blocks = [[-10, 470, 120], [150, 520, 96], [300, 430, 130], [470, 560, 70], [690, 450, 150], [860, 520, 80]];
        blocks.forEach(([bx, top, bw], i) => {
          tower(P, bx, top, bw, FLOOR, Z.WALL, { ramp: CITY, body: 6, detail: 1, seed: 600 + i, layer: 'surface', p: 1, depth: 0, side: 0,
            win: { w: 6, h: 9, dx: 14, dy: 18, mx: 8, my: 10, lit: 0.55, emis: 110 } });
          // a ground-floor opening: a dark doorway
          P.brush({ z: Z.WALL + 0.02, occ: 0, emis: 0 }); P.rect(bx + 10 + (i * 13) % 30, FLOOR - 24, 14, 24, CITY[0]);
        });
        // the street: a plane that faces up and away, paved in slabs, cracked
        const road = shapeRect(0, FLOOR, WW, WH - FLOOR);
        paintSurface(P, road, formPlane({ origin: [0, FLOOR], pitch: 62 }), {
          ramp: CITY, body: 5, pattern: patternOf('cells', { cell: [22, 14], cracks: 0.6, seed: 3 }), wear: 0.4, occ: 255, seed: 3,
        }, { z: Z.SURFACE });
        // the kerb: a lighter band where the pavement meets the road
        paintSurface(P, shapeRect(0, FLOOR, WW, 3), formFlat(), { ramp: CITY, body: 8, occ: 255 }, { z: Z.SURFACE - 0.01, ztest: false });
        // rubble heaps against the walls (relief forms), a dead car
        for (const [rx, rw, rh, s] of [[60, 50, 12, 1], [250, 38, 9, 2], [420, 44, 11, 3], [760, 60, 14, 4]]) {
          const pts = []; for (let k = 0; k <= 8; k++) { const a = k / 8; pts.push(rx + a * rw, FLOOR - Math.sin(a * Math.PI) * rh * (0.7 + 0.5 * hash1(k, s)) + 1); }
          const heap = shapePoly([...pts, rx + rw, FLOOR + 2, rx, FLOOR + 2]);
          paintSurface(P, heap, formRelief({ shape: heap, round: 6, bumps: [[0.15, 2]], seed: s }), { ramp: CITY, body: 5, pattern: patternOf('clumps', { cell: 4, seed: s }), occ: 0, seed: s }, { z: Z.PROP });
        }
        const car = shapeEdge(shapePoly([318, FLOOR + 5, 322, FLOOR - 8, 334, FLOOR - 16, 360, FLOOR - 16, 372, FLOOR - 7, 382, FLOOR - 5, 382, FLOOR + 5]), { kind: 'chip', sides: 'top', seed: 9 });
        paintSurface(P, car, formRound({ of: 'cylinderX', box: [318, FLOOR - 16, 64, 21] }), { ramp: RUST, body: 2, pattern: patternOf('marks', { amount: 0.5, seed: 9 }), wear: 0.8, occ: 0, seed: 9 }, { z: Z.PROP });
        P.brush({ z: Z.PROP - 0.01, occ: 0, emis: 0 }); P.rect(338, FLOOR - 13, 10, 5, CITY[1]); P.rect(350, FLOOR - 13, 9, 5, CITY[1]);
        P.rect(326, FLOOR + 2, 8, 5, METAL[1]); P.rect(366, FLOOR + 2, 8, 5, METAL[1]);
        // street lamps: dark posts, a head that wakes later (a switchable emitter)
        for (const lx of [200, 455, 720]) {
          P.brush({ z: Z.PROP + 0.02, occ: 0, emis: 0 });
          P.rect(lx, FLOOR - 70, 2, 72, METAL[2]); P.rect(lx, FLOOR - 70, 12, 2, METAL[2]);
          P.brush({ z: Z.PROP + 0.01, occ: 0, emis: 0 }); P.rect(lx + 8, FLOOR - 68, 5, 3, METAL[1]);
          WIN.push({ x: lx + 8, y: FLOOR - 68, w: 5, h: 3, p: 1, z: Z.PROP, emis: 200, c: WARM[4], on: onTime(lx, 0, lx) + 0.4 });
          LAMPS.push({ x: lx + 10, y: FLOOR - 64, on: onTime(lx, 0, lx) + 0.4 });
        }
        P.brush({ z: Z.SURFACE, occ: 255, emis: 0 });
        bakeOcclusion(P);
      } },
      { name: 'fore', paint(ctx) {                      // framing ink: broken concrete at the bottom corners
        const N = ctx.layers.fore;
        const a = shapePoly([-4, N.h, -4, N.h - 30, 30, N.h - 22, 70, N.h - 12, 110, N.h - 6, 110, N.h]);
        shapeFill(N, shapeEdge(a, { kind: 'step', sides: 'top', amp: 4, cell: 7, seed: 3 }), CITY[0]);
        const b = shapePoly([N.w + 4, N.h, N.w + 4, N.h - 26, N.w - 40, N.h - 14, N.w - 100, N.h - 4, N.w - 100, N.h]);
        shapeFill(N, shapeEdge(b, { kind: 'step', sides: 'top', amp: 4, cell: 8, seed: 5 }), CITY[0]);
      } },
    ],
  });
}

// ---------------------------------------------------------------------------------------------------------------
// LIGHT — night: a cold moon key high on the left, almost no fill. Dawn: a low warm sun behind the city.
const BASE = {
  palette: 'sonisik',
  sky: { top: [0.004, 0.005, 0.012], bottom: [0.02, 0.022, 0.05] },
  gi: { sky: [0.02, 0.025, 0.05], skyBelow: 0.15, emissiveGain: 2.2 },
  rim: { plane: true, width: 1, color: [0.45, 0.55, 0.95], gain: 0.35 },
  bloom: { threshold: 0.85, intensity: 1.5, radius: S.len(8), halo: 0.1, quant: 0.05, glow: { gain: 0.8, radius: S.len(5), window: S.len(7) } },
  lights: { wobble: 0, dither: 0.02 },
  grade: { dither: 0.03, ditherFar: 0 },
  frame: [0.012, 0.013, 0.02], toe: [0.006, 0.007, 0.012, 5], actorLight: [0.08, 0.08, 0.11],
  litClamp: 0.7, emissiveGain: 0.6, areas: [],
};
const NIGHT_ENV = STACK.apply(mergeEnv(mergeEnv({}, BASE), {
  ambient: { near: [0.025, 0.03, 0.055], far: [0.06, 0.07, 0.12] },
  sun: { color: [0.4, 0.5, 0.95], intensity: 0.45 },
  ...keyLight({ azimuth: 118, elevation: 52 }),
}));
NIGHT_ENV.sun.color = [0.4, 0.5, 0.95]; NIGHT_ENV.sun.intensity = 0.45;
const DAWN_ENV = STACK.apply(mergeEnv(mergeEnv({}, BASE), {
  ambient: { near: [0.1, 0.075, 0.08], far: [0.24, 0.16, 0.16] },
  sun: { color: [1.0, 0.68, 0.42], intensity: 1.25 },
  ...keyLight({ azimuth: 70, elevation: 20 }),
}));
DAWN_ENV.sun.color = [1.0, 0.68, 0.42]; DAWN_ENV.sun.intensity = 1.25;
DAWN_ENV.rim.color = [1.0, 0.7, 0.45]; DAWN_ENV.rim.gain = 1.3;
DAWN_ENV.gi.sky = [0.12, 0.08, 0.09];
DAWN_ENV.actorLight = [0.16, 0.12, 0.11];

// ---------------------------------------------------------------------------------------------------------------
// THE ROBOT — one design for every shot: a rust-orange box body on two short legs, a wide head with ONE round eye,
// an antenna, one working arm. Drawn per frame from primitives the engine lights (round / bevel shading).
const ST_DARK = makeStyle({ z: Z.ACTOR + 0.004, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'round' });
const ST_BODY = makeStyle({ z: Z.ACTOR, occ: 0, emis: 0, emisGI: null, outline: METAL[0], shade: 'round' });
const ST_HEAD = makeStyle({ z: Z.ACTOR - 0.004, occ: 0, emis: 0, emisGI: null, outline: METAL[0], shade: 'round' });
const ST_FLAT = makeStyle({ z: Z.ACTOR - 0.008, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' });
const ST_EYE = makeStyle({ z: Z.ACTOR - 0.01, occ: 0, emis: 255, emisGI: 0, outline: null, shade: 'flat' });
const ST_EYE_DIM = makeStyle({ z: Z.ACTOR - 0.01, occ: 0, emis: 40, emisGI: 0, outline: null, shade: 'flat' });
const ST_ARM = makeStyle({ z: Z.ACTOR - 0.012, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'round' });

/** robot state at time t: position, walk phase, crouch, head look, arm reach, eye */
function robotAt(t) {
  const st = { x: 100, walk: 0, moving: false, crouch: 0, look: 1, tilt: 0, reach: 0, eye: 0, eyeBlue: 0, face: 1 };
  // eye wakes at the end of shot 1
  st.eye = t < 3.6 ? 0 : t < 3.75 ? 1 : t < 3.9 ? 0 : t < 4.05 ? 1 : 1;
  if (t < 5) { st.x = 100; }
  else if (t < 11) { const u = (t - 5) / 6; st.x = 100 + 330 * u; st.walk = (t - 5) / 0.42; st.moving = true; }
  else if (t < 12.2) { st.x = 430; st.look = t > 11.25 && t < 11.75 ? -1 : 1; }
  else if (t < 14.6) { const u = (t - 12.2) / 2.4; st.x = 430 + 142 * smoothstep(0, 1, u); st.walk = (t - 12.2) / 0.5; st.moving = u < 0.97; }
  else { st.x = 572; }
  if (t >= 14.6) st.tilt = smoothstep(14.6, 15.3, t);
  st.crouch = smoothstep(16.0, 16.9, t) * (1 - smoothstep(19.4, 20.4, t));
  st.reach = smoothstep(16.9, 18.0, t) * (1 - smoothstep(19.0, 19.8, t));
  if (t > 19.4) st.tilt = 1 - smoothstep(19.4, 20.4, t) * 1.6;           // looks up at the waking city
  if (t > 20.4) st.tilt = -0.6;
  if (t > 25.5) st.tilt = -0.6 + 0.3 * smoothstep(25.5, 27, t);
  st.eyeBlue = smoothstep(18.0, 18.6, t);
  return st;
}

/** @param {any} b the batch @param {ReturnType<typeof robotAt>} s */
function drawRobot(b, s) {
  const x = Math.round(s.x), f = s.face;
  const step = s.moving ? Math.floor(s.walk * 2) % 2 : 0;                 // held steps: two poses per stride
  const lift = s.moving ? 1 : 0;
  const cr = Math.round(s.crouch * 4);
  const bob = s.moving && step === 1 ? -1 : 0;
  const hip = FEET - 8 + cr + bob;                                       // top of the legs
  const bodyTop = hip - 14, bodyX = x - 9;
  // far leg and far arm (behind the body, darker)
  b.style(ST_DARK);
  const lA = step === 0 ? lift : 0, lB = step === 1 ? lift : 0;
  b.rect(x + 1 * f, hip, 4, FEET - hip - lB, METAL[2]); b.rect(x + 1 * f - 1, FEET - 2 - lB, 6, 2, METAL[1]);
  b.rect(x - 7 * f - (f < 0 ? 4 : 0) + 2, bodyTop + 4, 3, 9, METAL[2]);
  // near leg
  b.style(ST_BODY);
  b.rect(x - 5, hip, 4, FEET - hip - lA, METAL[4]); b.rect(x - 6, FEET - 2 - lA, 6, 2, METAL[2]);
  // body: a rounded rust box with a chest panel and a small indicator
  b.rect(bodyX, bodyTop, 18, 14, RUST[5]);
  b.style(ST_FLAT);
  b.rect(bodyX + 4, bodyTop + 4, 8, 6, METAL[2]);
  b.rect(bodyX + 1, bodyTop + 12, 16, 1, RUST[2]);
  b.style(s.eye ? ST_EYE : ST_EYE_DIM);
  b.rect(bodyX + 9, bodyTop + 6, 2, 2, s.eyeBlue > 0.5 ? BLUE[4] : RUST[8]);
  // neck and head
  const tilt = Math.round(s.tilt * 2);
  const headY = bodyTop - 12 + cr * 0 + (tilt > 0 ? tilt : 0), headX = x - 8 + (s.look < 0 ? -1 : 0);
  b.style(ST_FLAT); b.rect(x - 1, bodyTop - 3, 3, 3, METAL[3]);
  b.style(ST_HEAD); b.rect(headX, headY, 17, 11, RUST[6]);
  // antenna
  b.style(ST_FLAT); b.rect(headX + 4, headY - 5, 1, 5, METAL[4]);
  b.style(s.eye ? ST_EYE : ST_EYE_DIM); b.rect(headX + 3, headY - 7, 3, 2, s.eyeBlue > 0.5 ? BLUE[5] : RUST[8]);
  // the eye: a dark ring, a lit lens, on the side the robot looks to
  const ex = s.look > 0 ? headX + 11 : headX + 2, ey = headY + 3 + (tilt > 0 ? 1 : tilt < 0 ? -1 : 0);
  b.style(ST_FLAT); b.rect(ex - 1, ey - 1, 6, 6, METAL[0]);
  b.style(s.eye ? ST_EYE : ST_EYE_DIM);
  const lens = s.eyeBlue > 0.5 ? BLUE[5] : WARM[4];
  b.rect(ex, ey, 4, 4, lens);
  b.style(ST_FLAT); if (s.eye) b.rect(ex + (s.look > 0 ? 2 : 0), ey, 2, 2, s.eyeBlue > 0.5 ? BLUE[7] : WARM[6]);
  // near arm: hangs at the side; reaches toward the flower
  b.style(ST_ARM);
  const sx = x + 6, sy = bodyTop + 4;
  const ang = (1 - s.reach) * 1.45 + s.reach * 0.32;                     // radians below horizontal
  const len = 11 + Math.round(s.reach * 5);
  const hx = sx + Math.round(Math.cos(ang) * len), hy = sy + Math.round(Math.sin(ang) * len) + (s.moving ? (step === 0 ? 1 : -1) : 0);
  b.capsule(sx, sy, hx, hy, 1.5, 1.5, METAL[4]);
  b.rect(hx - 1, hy - 1, 3, 3, METAL[3]);
  return { eyeX: ex + 2, eyeY: ey + 2, handX: hx, handY: hy, chestX: bodyX + 10, chestY: bodyTop + 7 };
}

// THE FLOWER — a thin stem from a crack, two leaves, five petals of blue light round a white core.
const ST_STEM = makeStyle({ z: Z.PROP - 0.03, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' });
const ST_PETAL = makeStyle({ z: Z.PROP - 0.035, occ: 0, emis: 170, emisGI: 0, outline: null, shade: 'flat' });
const ST_CORE = makeStyle({ z: Z.PROP - 0.04, occ: 0, emis: 255, emisGI: 0, outline: null, shade: 'flat' });
function drawFlower(b, t) {
  const sway = Math.round(Math.sin(Math.floor(t * 6) / 6 * 1.7) * 1);    // held steps, 6 a second
  const bx = FLOWER_X, by = FLOWER_Y;
  b.style(ST_STEM);
  b.rect(bx, by - 6, 1, 7, STEM[3]); b.rect(bx + sway, by - 12, 1, 6, STEM[3]);
  b.rect(bx - 3, by - 5, 3, 2, STEM[4]); b.rect(bx + 1, by - 8, 3, 2, STEM[4]);
  const hx = bx + sway, hy = by - 14;
  b.style(ST_PETAL);
  b.rect(hx - 1, hy - 3, 3, 2, BLUE[5]); b.rect(hx - 3, hy - 1, 2, 3, BLUE[5]); b.rect(hx + 2, hy - 1, 2, 3, BLUE[5]);
  b.rect(hx - 2, hy + 2, 2, 2, BLUE[4]); b.rect(hx + 1, hy + 2, 2, 2, BLUE[4]);
  b.style(ST_CORE); b.rect(hx - 1, hy - 1, 3, 3, BLUE[7]);
  return { x: hx, y: hy };
}

// ENERGY — glowing cracks that run out from the flower along the street after the touch (precomputed paths)
const CRACKS = (() => {
  const out = [];
  for (let k = 0; k < 6; k++) {
    const dir = k % 2 ? 1 : -1, pts = [FLOWER_X, FLOWER_Y + 1];
    let x = FLOWER_X, y = FLOWER_Y + 1 + (k % 3);
    for (let i = 0; i < 70; i++) {
      x += dir * (5 + Math.round(hash1(i, k + 20) * 5));
      y = clamp(y + Math.round((hash1(i, k + 40) - 0.5) * 4), FLOOR + 3, WH - 6);
      pts.push(x, y);
    }
    out.push({ pts, delay: k * 0.08 });
  }
  return out;
})();
/** a light catching: on, off, half, on @param {number} u seconds since its moment */
const levelAt = (u) => (u < 0 ? 0 : u < 0.12 ? 1 : u < 0.2 ? 0 : u < 0.32 ? 0.6 : 1);
const WSTYLE = liveStyle({ z: 0.5, occ: 0, emis: 150, emisGI: 0, outline: null, shade: 'flat' });
const ST_WIN = makeStyle({ z: Z.WALL - 0.004, occ: 0, emis: 150, emisGI: null, outline: null, shade: 'flat' });
const ST_CRACK = makeStyle({ z: Z.SURFACE - 0.015, occ: 0, emis: 220, emisGI: 0, outline: null, shade: 'flat' });

// ---------------------------------------------------------------------------------------------------------------
// TEXT — the title and the final line, in the engine's bitmap font with Turkish marks drawn on top.
const BASE_OF = { 'Ş': 'S', 'Ç': 'C', 'Ğ': 'G', 'Ü': 'U', 'Ö': 'O', 'İ': 'I' };
function drawTr(ui, text, cx, y, font, color, alpha, n) {
  const plain = [...text].map((c) => BASE_OF[c] ?? c).join('');
  const w = measureText(plain, font), x0 = Math.round(cx - w / 2);
  drawText(ui, plain, x0 + n, y + n, { font, color: 0x05060a, alpha: alpha * 0.85 });   // a drop shadow
  drawText(ui, plain, x0, y, { font, color, alpha });
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]; if (!BASE_OF[c]) continue;
    const gx = x0 + measureText(plain.slice(0, i), font), gw = measureText(BASE_OF[c], font) - n, mid = gx + Math.floor(gw / 2);
    const dots = (xs, yy) => { for (const xx of xs) { ui.rect(xx + n, yy + n, n, n, 0x05060a, alpha * 0.85); ui.rect(xx, yy, n, n, color, alpha); } };
    if (c === 'Ş' || c === 'Ç') dots([mid - (n > 1 ? 0 : 0), mid - n], y + 7 * n);
    else if (c === 'Ü' || c === 'Ö') dots([gx + n, gx + gw - 2 * n], y - 2 * n);
    else if (c === 'İ') dots([mid - Math.floor(n / 2)], y - 2 * n);
    else if (c === 'Ğ') { dots([gx + n, gx + gw - 2 * n], y - 3 * n); dots([gx + 2 * n, gx + gw - 3 * n], y - 2 * n); }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// SOUND — a score on the film clock: wind over a dead city, servo blips, footsteps, the flower's chime, the touch,
// the city humming back to life, a rising chord at sunrise.
const stepsA = [], stepsB = [];
for (let tt = 5.1; tt < 11; tt += 0.42) stepsA.push(+tt.toFixed(2));
for (let tt = 12.3; tt < 14.5; tt += 0.5) stepsB.push(+tt.toFixed(2));
const lampOnTimes = [...new Set(LAMPS.map((l) => +l.on.toFixed(2)))];
const score = createScore({
  loop: 0,
  beds: [{ id: 'wind', gain: 0.32 }],
  cues: [
    { at: 0.1, note: 'pad', n: 'A2', len: 4.6, gain: 0.35 },
    { at: 0.1, note: 'bass', n: 'A1', len: 4.5, gain: 0.25 },
    { at: [3.6, 3.9], play: 'blip', gain: 0.35, pitch: 0.7 },
    { at: 4.3, play: 'ui_select', gain: 0.25, pitch: 0.6 },
    { at: stepsA, play: 'step', gain: 0.32, vary: 0.12 },
    { at: stepsB, play: 'step', gain: 0.24, vary: 0.12 },
    { at: 5.2, note: 'pad', n: 'F2', len: 5.5, gain: 0.28 },
    { at: 11.3, note: 'bell', n: 'E6', len: 1.2, gain: 0.35 },
    { at: 11.5, play: 'blip', gain: 0.3, pitch: 1.3 },
    { at: 12.0, note: 'bell', n: 'B5', len: 1.2, gain: 0.25 },
    { at: 11.0, note: 'pad', n: 'C3', len: 5.0, gain: 0.3 },
    { at: 13.6, note: 'bell', n: 'G6', len: 1.0, gain: 0.22 },
    { at: 15.0, note: 'bell', n: 'E6', len: 1.5, gain: 0.3 },
    { at: 16.1, play: 'whoosh', gain: 0.25, pitch: 0.6 },
    { at: [16.9, 17.4], play: 'blip', gain: 0.2, pitch: 0.9 },
    { at: 18.0, play: 'explosion', gain: 0.55, pitch: 1.5 },
    { at: 18.0, play: 'ignite', gain: 0.6 },
    { at: 18.0, note: 'bell', n: 'E5', len: 3, gain: 0.5 },
    { at: 18.02, note: 'bell', n: 'B5', len: 3, gain: 0.4 },
    { at: 18.05, note: 'bell', n: 'E6', len: 3, gain: 0.35 },
    { at: 18.2, play: 'whoosh', gain: 0.5, pitch: 1.2 },
    { at: lampOnTimes, play: 'ignite', gain: 0.3, pitch: 1.6 },
    { at: [19.0, 19.6, 20.2, 20.8, 21.4, 22.0, 22.6], play: 'pickup', gain: 0.16, vary: 0.2 },
    { at: 19.5, note: 'pad', n: 'C3', len: 5.5, gain: 0.32 },
    { at: 19.5, note: 'pad', n: 'G3', len: 5.5, gain: 0.26 },
    { at: 19.6, note: 'bowed', n: 'E4', len: 5.0, gain: 0.22 },
    { at: 21.0, note: 'bass', n: 'C2', len: 4, gain: 0.3 },
    { at: 24.8, note: 'pad', n: 'F3', len: 5, gain: 0.32 },
    { at: 24.8, note: 'pad', n: 'A3', len: 5, gain: 0.28 },
    { at: 24.8, note: 'bowed', n: 'C5', len: 4.8, gain: 0.22 },
    { at: 24.8, note: 'bass', n: 'F2', len: 5, gain: 0.3 },
    { at: [25.0, 25.4, 25.8, 26.2], note: 'bell', n: ['C6', 'E6', 'G6', 'C7'].map(String)[0], len: 1.6, gain: 0.18, vary: 0.05 },
    { at: 26.4, note: 'bell', n: 'G6', len: 2.5, gain: 0.22 },
    { at: 27.0, note: 'bell', n: 'E6', len: 3.0, gain: 0.2 },
  ],
});

// ---------------------------------------------------------------------------------------------------------------
// THE CAMERA — one move through the six shots (world px, the view's top-left); shake on the touch.
function camAt(t, out) {
  const robotX = robotAt(Math.min(t, 14.6)).x;
  let x = 0, y = 280;
  if (t < 5) { x = 0; y = 280 * smoothstep(0.2, 4.6, t); }                                   // 1: tilt down from the stars
  else if (t < 14.6) { x = clamp(robotX - 110, 0, WW - W); y = 280; }                       // 2–3: track the walk
  else if (t < 20) { x = 462 + 10 * smoothstep(14.6, 18, t); y = 280; }                     // 3–4: hold, a slow drift in
  else if (t < 24.8) { const u = smoothstep(20, 24.6, t); x = 472 - 80 * u; y = 280 - 250 * u; }  // 5: tilt up to the waking towers
  else { const u = smoothstep(24.8, 27.8, t); x = 392 + 40 * u; y = 30 + 250 * u; }        // 6: back down to the robot, sunrise
  out.x = x; out.y = y;
  const k = t > 18 && t < 18.9 ? (1 - (t - 18) / 0.9) : 0;                                   // shake on the touch
  out.shakeX = k > 0 ? Math.round((hash1(Math.floor(t * 30), 3) - 0.5) * 5 * k) : 0;
  out.shakeY = k > 0 ? Math.round((hash1(Math.floor(t * 30), 4) - 0.5) * 4 * k) : 0;
}

// ---------------------------------------------------------------------------------------------------------------
const ASH = loopParticles({ count: 60, life: 6, T: T_END, seed: 4 });
const FX_ADD = { blend: /** @type {const} */ ('add'), lit: false, gain: 1, z: 0 };
const FX_ALPHA = { blend: /** @type {const} */ ('alpha'), lit: false, gain: 1, z: 0 };
const FX_SKY = { blend: /** @type {const} */ ('alpha'), lit: false, gain: 1, z: Z.SKY };
const FX_SKY_ADD = { blend: /** @type {const} */ ('add'), lit: false, gain: 1.4, z: Z.SKY };

const film = (app) => {
  const ENV = mergeEnv({}, NIGHT_ENV);
  let clock = /** @type {any} */ (null), switches = /** @type {any[]} */ ([]);
  const shot = Number(app.param('shot', 0)), dbg = String(app.param('dbg', ''));
  const now = () => (app.timeOverride ?? app.loop.frame * STEP + app.timeOffset);
  const camera = {
    x: 0, y: 0, shakeX: 0, shakeY: 0,
    interp(alpha, out) {
      const t = app.timeOverride ?? (app.loop.frame + alpha) * STEP + app.timeOffset;
      camAt(Math.max(0, Math.min(T_END, t)), camera); out.x = camera.x; out.y = camera.y;
    },
  };
  return {
    score, camera,
    enter() {
      const baked = bake();
      app.renderer.setEnvironment(ENV);
      app.setLayers(baked.layers);
      clock = createToneClock(baked.buffers.sky, SKY_KEYS, { sweep: 0.85, dir: 'up' });
      WIN.sort((a, b) => a.z - b.z || a.emis - b.emis);
      if (shot > 0) { const s = SHOTS.find((q) => q.n === shot); if (s) app.timeOffset = s.t0; }
    },
    time() {},
    render(r) {
      const t = Math.max(0, Math.min(T_END, r.time)), b = r.batch;
      // light: night → dawn
      const dawn = smoothstep(21, 29, t);
      if (!dbg.includes('env')) blendEnv(ENV, NIGHT_ENV, DAWN_ENV, dawn);
      if (!dbg.includes('clk') && clock && clock.set(smoothstep(20.5, 28.5, t))) r.updateLayerRect('sky', 0, clock.y0, clock.layer.w, clock.y1 - clock.y0);
      
      // stars (fade at dawn), the sun rising behind the towers
      const skyP = STACK.layers[0].parallax;
      r.fx.style(FX_SKY);
      const starA = 1 - smoothstep(21, 26, t);
      const cX = r.camera.x, cY = r.camera.y;                       // a sky-layer px L sits at world L + cam·(1 − p)
      if (starA > 0.02) for (let i = 0; i < STARS.length; i += 3) {
        const wx = STARS[i] + cX * (1 - skyP), wy = STARS[i + 1] + cY * (1 - skyP);
        const tw = STARS[i + 2] === 2 && hash2(i, Math.floor(t * 3), 1) < 0.2 ? 1 : 2;
        r.fx.rect(Math.round(wx), Math.round(wy), STARS[i + 2] === 2 ? 2 : 1, STARS[i + 2] === 2 ? 2 : 1, STAR[Math.min(2, STARS[i + 2] + (tw === 1 ? -1 : 0))], starA);
      }
      const sunU = smoothstep(22.5, 29.5, t);
      if (sunU > 0 && !dbg.includes('sun')) {
        const sx = 182 + 430 * skyP + cX * (1 - skyP), sy = 262 - 105 * sunU + 280 * skyP + cY * (1 - skyP);
        r.fx.style(FX_SKY_ADD);
        r.fx.circle(Math.round(sx), Math.round(sy), 34, WARM[2], 0.12 * sunU);
        r.fx.circle(Math.round(sx), Math.round(sy), 22, WARM[3], 0.18 * sunU);
        r.fx.style(FX_SKY);
        r.fx.circle(Math.round(sx), Math.round(sy), 14, WARM[4], Math.min(1, sunU * 2));
        r.fx.circle(Math.round(sx), Math.round(sy), 11, WARM[5], Math.min(1, sunU * 2));
      }
      // a punch-in (whole ×2, a CUT): the robot finds the flower and reaches for it; the flash cuts back out
      if (t >= 15.2 && t < 18.0) r.setZoom(2, Math.round(588 - r.camera.x), 360); else r.setZoom(1);
      // the flower and its light
      const fl = drawFlower(b, t);
      const pulse = 1 + 0.18 * Math.sin(t * 2.4) + (t > 11 && t < 18 ? 0.25 * smoothstep(11, 17.5, t) : 0);
      r.addLight({ x: fl.x, y: fl.y, color: BLUE_LIN, intensity: 1.3 * pulse * (t > 18 ? 1.3 : 1), radius: 90, kind: 'point', important: true, name: 'flower' });
      // the robot
      const rs = robotAt(t);
      const rb = drawRobot(b, rs);
      if (rs.eye) r.addLight({ x: rb.eyeX + 6, y: rb.eyeY, color: rs.eyeBlue > 0.5 ? BLUE_LIN : EYE_LIN, intensity: 0.7, radius: 30, kind: 'spark', gi: 0, name: 'eye' });
      // the touch: a flash, a ring along the street, energy running through the cracks
      if (t >= 18) {
        const u = t - 18;
        if (u < 1.2) r.addLight({ x: FLOWER_X, y: FLOWER_Y - 20, color: [0.75, 0.9, 1.0], intensity: 1.4 * (1 - u / 1.2), radius: 180, kind: 'glow', gi: 0, name: 'flash' });
        r.fx.style(FX_ADD);
        if (u < 1.6) r.fx.ring(FLOWER_X, FLOWER_Y, 8 + u * 260, 3, BLUE[5], 0.9 * (1 - u / 1.6), 0.28);
        if (u < 1.0) r.fx.ring(FLOWER_X, FLOWER_Y - 14, 4 + u * 150, 2, BLUE[6], 0.7 * (1 - u), 1);
        b.style(ST_CRACK);
        for (const c of CRACKS) {
          const reach = Math.max(0, (u - c.delay) * 140);                 // px of crack lit so far
          let run = 0;
          for (let i = 2; i < c.pts.length; i += 2) {
            const x0 = c.pts[i - 2], y0 = c.pts[i - 1], x1 = c.pts[i], y1 = c.pts[i + 1];
            const seg = Math.abs(x1 - x0) + Math.abs(y1 - y0);
            if (run > reach) break;
            const fade = u > 6 ? Math.max(0, 1 - (u - 6) / 3) : 1;
            if (fade <= 0) break;
            b.line(x0, y0, x1, y1, 1, BLUE[fade > 0.5 ? 5 : 3]);
            run += seg;
          }
        }
      }
      // play-plane windows and lamp heads: emissive rects drawn per frame once the energy reaches them
      // windows on every plane, placed in their own layer px (world = L + cam·(1 − p): rigid with the layer)
      const camX = r.camera.x, camY = r.camera.y;
      let lastZ = -1, lastE = -1;
      for (const q of WIN) {
        const lv = levelAt(t - q.on); if (lv <= 0) continue;
        const e = lv < 1 ? Math.round(q.emis * 0.5) : q.emis;
        if (q.z !== lastZ || e !== lastE) { WSTYLE.z = lastZ = q.z; WSTYLE.emis = lastE = e; b.style(WSTYLE); }
        b.rect(Math.round(q.x + camX * (1 - q.p)), Math.round(q.y + camY * (1 - q.p)), q.w, q.h, lv < 1 ? WARM[1] : q.c);
      }
      // street lamps: their pools come on with their heads
      for (const L of LAMPS) {
        const u = t - L.on;
        if (u > 0.32 || (u > 0 && u < 0.12)) r.addLight({ x: L.x, y: L.y, color: WARM_LIN, intensity: 1.4, radius: 110, kind: 'point', name: 'lamp' });
      }
      // ash drifting in the air; after dawn it catches the light
      r.fx.style(FX_ALPHA);
      const cx = r.camera.x, cy = r.camera.y;
      ASH.each(t, (i, age, r1, r2) => {
        const x = cx + ((r1 * W + age * 30 + Math.sin((age + r2) * 6.28) * 6) % W);
        const y = cy + ((r2 * H + age * 70) % H);
        r.fx.rect(Math.round(x), Math.round(y), 1, 1, dawn > 0.5 ? WARM[3] : CITY[4], 0.5 * Math.sin(age * Math.PI));
      });
      // a white flash on the touch
      if (t >= 18 && t < 18.3) { r.fx.style(FX_ADD); r.fx.rect(cx - 8, cy - 8, W + 16, H + 16, 0xbfe8ff, 0.3 * (1 - (t - 18) / 0.3)); }
    },
    drawUi(ui) {
      const t = Math.max(0, Math.min(T_END, now()));
      // fade from black / to black
      if (t < 0.8) ui.rect(0, 0, W, H, 0x000000, 1 - t / 0.8);
      // title
      const tA = smoothstep(0.9, 1.6, t) * (1 - smoothstep(3.6, 4.4, t));
      if (tA > 0.01) {
        const big = scaleFont(FONT_BOLD, 3);
        drawTr(ui, 'SON IŞIK', W / 2, 150, big, 0xe8ecf6, tA, 3);
      }
      // the final line
      const mA = smoothstep(26.4, 27.4, t);
      if (mA > 0.01) {
        const f2 = scaleFont(FONT_BOLD, 2);
        const lines = ['BAZEN BİR', 'DÜNYAYI DEĞİŞTİRMEK', 'İÇİN TEK BİR', 'KIVILCIM YETER.'];
        lines.forEach((ln, i) => {
          const fits = measureText([...ln].map((c) => BASE_OF[c] ?? c).join(''), f2) <= W - 16;
          drawTr(ui, ln, W / 2, 52 + i * 26, fits ? f2 : FONT_BOLD, 0xfff4dc, mA, fits ? 2 : 1);
        });
      }
      if (t > 29.5) ui.rect(0, 0, W, H, 0x000000, (t - 29.5) / 0.5);
    },
  };
};

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
const app = await createApp({
  canvas, ...FRAME, seed: 1,
  scenes: { film }, initial: 'film',
  rendererOptions: { depth: STACK.depth },
  audio: { manifest: {} },
});
app.start();
canvas.focus();
