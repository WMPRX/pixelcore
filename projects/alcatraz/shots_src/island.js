// @ts-check
// SHOT 1 (0 – 7.6 s): "San Francisco açıklarında … Alcatraz." Night. The rock rises out of black water, the lighthouse
// sweeps, the mainland glitters far behind, fog creeps over the swell. Also reused (variant) for later bay shots.
import {
  bakeScene, layerStack, keyLight, mergeEnv, shapeRect, shapePoly, shapeEdge, shapeFn, shapeBlob, shapeOp,
  formFlat, formRelief, rampFrom, createKeyLoop, keyLoopAt, cycle, formPlane, formBevel, formRound, paintSurface, patternOf, bakeOcclusion, Z, hash1, valueNoise,
} from '../engine/pixelcore.js';
import { W, H, S, px, DENIM, RUBBER, WOOD, prisoner, NIGHT, STONE, MOSS, WARM, SEA, COL, palette, fades, DUR, ST, ease, concrete, mat } from '../kit.js';

export const dur = 7.7;
const DAWN = rampFrom([0x2a3440, 0x5a6876, 0x8e9aa4, 0xc4ccd0, 0xe8ecec], 10);
const STACK = layerStack({
  planes: [{ name: 'rock', z: 0.7 }, { name: 'city', z: 0.9 }], sky: true, near: 0,
  haze: { color: 0x1c2c48, near: [0.03, 0.045, 0.08], to: 0.55 },
});
export const rendererOptions = { depth: STACK.depth };

export let HORIZON = Math.round(H * 0.47);

/** paint the night sky into the sky layer: banded gradient, stars, a moon disc. */
export function paintSky(L, seed, moon = [0.74, 0.12], mode = 'night') {
  const RAMP = mode === 'dawn' ? DAWN : NIGHT, base = mode === 'dawn' ? 4 : 0;
  for (let y = 0; y < L.h; y++) {
    const k = y / HORIZON;                                         // 0 top … 1 horizon
    const f = 0.5 + k * 2.4 + (hash1(y, seed) - 0.5) * 0.0;
    for (let x = 0; x < L.w; x++) {
      const d = ((x * 7 + y * 13) % 4) / 4 - 0.375;               // ordered dither in seams
      const step = Math.max(0, Math.min(RAMP.length - 1, base + Math.floor(f + d * 0.6)));
      L.put(x, y, RAMP[step]);
    }
  }
  if (mode === 'dawn') return { mx: 0, my: 0, mr: 0 };
  for (let i = 0; i < S.count(140); i++) {
    const x = Math.floor(hash1(i, seed + 1) * L.w), y = Math.floor(hash1(i, seed + 2) ** 1.6 * HORIZON * 0.9);
    const b = hash1(i, seed + 3);
    L.put(x, y, b > 0.85 ? NIGHT[13] : b > 0.5 ? NIGHT[11] : NIGHT[9]);
    if (b > 0.96) { L.put(x + 1, y, NIGHT[10]); L.put(x - 1, y, NIGHT[10]); L.put(x, y + 1, NIGHT[10]); L.put(x, y - 1, NIGHT[10]); }
  }
  const mx = Math.round(L.w * moon[0]), my = Math.round(L.h * moon[1]), mr = px(14);
  for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) {
    const d = Math.hypot(x, y);
    if (d <= mr) {
      const crater = valueNoise((mx + x) * 0.18, (my + y) * 0.18, seed) > 0.62 ? 1 : 0;
      L.put(mx + x, my + y, NIGHT[13 - crater - (x + y > mr * 0.9 ? 1 : 0)]);
    }
  }
  return { mx, my, mr };
}

/** the island: rock mass, cellhouse, lighthouse, water tower — in plane `L` px. Returns key points. */
export function paintIsland(L, seed, z, cx = 0.5, scale = 1, lit = 0.35) {
  const s = (n) => Math.round(px(n) * scale);
  const baseY = HORIZON + s(10), x0 = Math.round(L.w * cx) - s(118), x1 = Math.round(L.w * cx) + s(118);
  // rock: a relief mass, cliffs falling to the water
  const top = new Int16Array(L.w);
  for (let x = 0; x < L.w; x++) {
    const u = (x - x0) / (x1 - x0);
    if (u < 0 || u > 1) { top[x] = 9999; continue; }
    const dome = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.55;
    top[x] = Math.round(baseY - s(64) * dome - s(10) * valueNoise(x * 0.06 / scale, 1, seed) * dome);
  }
  const rock = shapeFn(0, 0, L.w, L.h, (x, y) => (y >= top[x] && y < baseY + s(4) ? 1 : 0));
  paintSurface(L, rock, formRelief({ shape: rock, round: s(16), bumps: [[0.05 / S.k, S.len(7)], [0.12 / S.k, S.len(3)]], ledges: 0.6, seed }),
    { ramp: STONE, body: 4, pattern: patternOf('cells', { cell: s(14), cracks: 0.5, seed }), wear: 0.2, seed }, { z });
  // terraces + the cellhouse: a long block on the crown, windows in rows (some lit)
  const cx0 = Math.round(L.w * cx) - s(62), cw = s(118), ch = s(34), cy = top[Math.round(L.w * cx)] - ch + s(6);
  const house = shapeRect(cx0, cy, cw, ch);
  paintSurface(L, house, formBevel(house, { width: 1 }), { ramp: STONE, body: 9, pattern: patternOf('panels', { cell: [s(9), s(16)], seed }), wear: 0.3, seed }, { z: z - 0.01 });
  const roof = shapePoly([cx0 - 1, cy, cx0 + cw + 1, cy, cx0 + cw - s(4), cy - s(5), cx0 + s(4), cy - s(5)]);
  paintSurface(L, roof, formPlane({ origin: [cx0, cy], pitch: 50 }), { ramp: STONE, body: 6, seed }, { z: z - 0.01 });
  const windows = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) {
    const wx = cx0 + s(5) + Math.round(i * (cw - s(10)) / 12), wy = cy + s(8) + row * s(12);
    const on = hash1(i * 3 + row, seed + 9) < lit;
    L.brush({ z: z - 0.012, occ: 0, emis: on ? 200 : 0 });
    L.rect(wx, wy, Math.max(2, s(3)), Math.max(3, s(6)), on ? WARM[5] : STONE[2]);
    if (on) windows.push([wx + 1, wy + 2]);
  }
  L.brush({ emis: 0 });
  // lighthouse: a slim tower on the left shoulder
  const lx = Math.round(L.w * cx) - s(84), ly = top[lx] ;
  const tower = shapePoly([lx - s(5), ly, lx + s(5), ly, lx + s(3), ly - s(46), lx - s(3), ly - s(46)]);
  paintSurface(L, tower, formRound({ of: 'cylinder', box: [lx - s(5), ly - s(46), s(10), s(46)] }), { ramp: STONE, body: 11, seed }, { z: z - 0.015 });
  L.brush({ z: z - 0.016, occ: 0, emis: 255 });
  L.rect(lx - s(3), ly - s(53), s(6), s(6), WARM[7]);
  L.brush({ emis: 0 });
  L.rect(lx - s(4), ly - s(56), s(8), s(3), STONE[3]);
  // water tower on the right: legs + tank
  const tx = Math.round(L.w * cx) + s(80), ty = top[tx] - s(30);
  L.brush({ z: z - 0.014, occ: 0 });
  for (const dx of [-s(6), s(6)]) L.line(tx + dx, top[tx], tx + dx / 2, ty + s(8), STONE[3], 1);
  const tank = shapeRect(tx - s(8), ty, s(16), s(10));
  paintSurface(L, tank, formRound({ of: 'cylinder', box: [tx - s(8), ty, s(16), s(10)] }), { ramp: STONE, body: 7, seed }, { z: z - 0.014 });
  bakeOcclusion(L);
  return { beam: [lx, ly - s(50)], windows, baseY, x0, x1 };
}

/** far mainland with tiny city lights. */
export function paintCity(L, seed, z, y0 = HORIZON) {
  const top = new Int16Array(L.w);
  for (let x = 0; x < L.w; x++) top[x] = Math.round(y0 - px(6) - px(10) * valueNoise(x * 0.02, 4, seed) - px(6) * valueNoise(x * 0.07, 2, seed));
  const hill = shapeFn(0, 0, L.w, L.h, (x, y) => (y >= top[x] && y <= y0 + 1 ? 1 : 0));
  paintSurface(L, hill, formRelief({ shape: hill, round: px(10), seed }), { ramp: NIGHT, body: 3, seed }, { z });
  for (let i = 0; i < S.count(110); i++) {
    const x = Math.floor(hash1(i, seed + 5) * L.w), y = top[x] + 1 + Math.floor(hash1(i, seed + 6) * (y0 - top[x]));
    L.brush({ z: z - 0.004, occ: 0, emis: 200 });
    L.put(x, y, hash1(i, seed + 7) < 0.7 ? WARM[6] : NIGHT[12]);
  }
  L.brush({ emis: 0 });
}

/** the bay as a plane to the horizon on the play layer (reflective, receives little). */
export function paintWater(L, seed, y0 = HORIZON, lo = 1, hi = 4) {
  // night water reads by what it reflects: an unlit gradient of the sea ramp (lighter at the horizon), long streaks
  L.brush({ z: Z.SURFACE, occ: 0, mat: { unlit: true } });
  for (let y = y0; y < L.h; y++) {
    const k = (y - y0) / (L.h - y0);
    for (let x = 0; x < L.w; x++) {
      const d = ((x * 5 + y * 3) % 4) / 4 - 0.375;
      const streak = valueNoise(x * 0.02 / (0.3 + k), y * 0.5, seed) > 0.68 ? 1 : 0;
      const step = Math.max(0, Math.min(SEA.length - 1, Math.round(hi - (hi - lo) * Math.pow(k, 0.6) + d * 0.7) + streak));
      L.put(x, y, SEA[step]);
    }
  }
  L.brush({ mat: null });
}

/** wave crests drawn per frame: short whole-px dashes that crawl, denser toward the horizon. */
export function drawWaves(r, t, y0, seed, colors = [SEA[6], SEA[7], SEA[8]], speed = 1) {
  const b = r.batch; b.style(ST.actor);
  const n = 120;
  for (let i = 0; i < n; i++) {
    const k = hash1(i, seed);                                      // 0 far … 1 near
    const depth = k * k;
    const y = Math.round(y0 + 2 + depth * (H - y0 - 4));
    const len = 2 + Math.round(depth * px(14));
    const ph = hash1(i, seed + 1), per = 3 + hash1(i, seed + 2) * 3;
    const life = ((t * speed / per) + ph) % 1;                      // each crest rises and fades
    if (life > 0.7) continue;
    const drift = Math.floor((t * (4 + depth * 10) * speed) + ph * 400) % (W + 40) - 20;
    const x = Math.round((hash1(i, seed + 3) * W + drift) % (W + 40)) - 20;
    const c = colors[Math.min(colors.length - 1, Math.floor(life * colors.length * 1.4))];
    b.rect(x, y, len, depth > 0.5 ? 2 : 1, c);
  }
}

export function nightEnv(extra = {}) {
  return STACK.apply(mergeEnv({
    palette: 'bay',
    sky: { top: [0.004, 0.006, 0.014], bottom: [0.02, 0.03, 0.06] },
    ambient: { near: [0.05, 0.06, 0.09], far: [0.08, 0.1, 0.15] },
    sun: { color: [0.55, 0.68, 0.95], intensity: 0.9, cast: { floor: 0.3, floorFar: 0.6 } },
    gi: { sky: [0.03, 0.04, 0.07], emissiveGain: 2.2 },
    bloom: { threshold: 0.85, intensity: 1.6, radius: S.len(8), halo: 0.12, quant: 0.05, glow: { gain: 1.3, radius: S.len(6), window: S.len(9) } },
    lights: { wobble: 0.1, dither: 0.02 },
    grade: { dither: 0.05, ditherFar: 0 },
    toe: [0.012, 0.014, 0.022, 5], litClamp: 0.7, emissiveGain: 0.6,
  }, keyLight({ azimuth: 50, elevation: 28, color: [0.55, 0.68, 0.95], intensity: 0.9 }), extra));
}


// ---- the raft and its three passengers (per frame) --------------------------------------------------------------
const ROW = createKeyLoop([
  [0.0, 10, 14, 6, 14, 0.25], [0.3, 14, 8, 10, 8, 0.45], [0.55, 4, 6, 0, 6, 0.1], [0.8, 6, 12, 2, 12, 0.15],
]);
const K = new Float64Array(5);
/** @param {any} r @param {number} x @param {number} y waterline @param {number} k scale (1 = full) @param {any[]} men */
export function drawRaft(r, t, x, y, men, k = 1, rowing = true, size = 1) {
  const b = r.batch, bob = Math.round(Math.sin(t * 1.7) * 2), tilt = Math.round(Math.sin(t * 1.1 + 1) * 2);
  const w = Math.round(px(78) * k * size), h = Math.max(3, Math.round(px(12) * k * size)), yy = y + bob;
  // men first (behind the near tube), seated
  if (k > 0.9) men.forEach((R, i) => {
    const p = R.pose; p.legs = 'sit'; p.seat = 2; p.breath = 0; p.turn = i === 2 ? -1 : 1;
    if (rowing && i !== 1) { keyLoopAt(ROW, cycle(t + i * 0.4, 2.4, 1), K); p.hands[0] = K[0]; p.hands[1] = K[1]; p.hands[2] = K[2]; p.hands[3] = K[3]; p.bow = K[4]; }
    else { p.hands.fill(NaN); p.bow = 0.2; }
    R.build(); R.draw(r, x - Math.round(w * 0.28) + i * Math.round(w * 0.28), yy - h + 3 + (i - 1) * Math.round(tilt / 2));
    if (rowing && i !== 1) {                                       // a paddle: a dark stroke from the hands into the water
      const hx = x - Math.round(w * 0.28) + i * Math.round(w * 0.28) + (i === 2 ? -K[0] : K[0]), hy = yy - h + 3 - K[1];
      b.style(ST.front); b.line(hx, hy, hx + (i === 2 ? -px(10) : px(10)) * size, yy + px(6) * size, 2, WOOD[3]);
    }
  });
  b.style(ST.frontRound);
  b.ellipse(x, yy, w / 2, h / 2, 0, RUBBER[3]);                   // the tube: rubberised cloth
  b.style(ST.front);
  b.rect(x - Math.round(w * 0.45), yy - 1, Math.round(w * 0.9), 2, RUBBER[2]);   // the seam they sewed
  for (let i = -3; i <= 3; i++) b.rect(x + i * Math.round(w / 8), yy - Math.round(h / 2) + 1, 1, h - 2, RUBBER[1]);
  // wake
  r.fx.style({ blend: 'add', z: 0, lit: false });
  r.fx.rect(x - Math.round(w / 2) - 2, yy + Math.round(h / 2), w + 4, 1, SEA[8], 0.35);
}

export function make(app, v = 'open') {
  const V = {
    open: { hz: 0.5, isl: [0.5, 1.25, 0.3], moon: [0.76, 0.14], sky: 'night', dur: 7.7 },
    raft: { hz: 0.44, isl: [0.24, 0.5, 0.15], moon: [0.8, 0.1], sky: 'night', dur: 6.6 },
    far: { hz: 0.5, isl: null, moon: [0.2, 0.12], sky: 'night', dur: 8.6 },
    launch: { hz: 0.46, isl: null, moon: [0.8, 0.12], sky: 'night', dur: 4.6 },
    debris: { hz: 0.42, isl: [0.2, 0.55, 0], moon: [0, 0], sky: 'dawn', dur: 9.4 },
    storm: { hz: 0.46, isl: [0.72, 0.6, 0.1], moon: [0.3, 0.1], sky: 'night', dur: 5.2 },
    storm2: { hz: 0.46, isl: [0.72, 0.6, 0.0], moon: [0.3, 0.1], sky: 'night', dur: 5.5 },
  }[v || 'open'];
  HORIZON = Math.round(H * V.hz);
  const dawn = V.sky === 'dawn';
  palette('bay', { lights: [COL.moon.map((c) => c * 0.8), COL.lamp.map((c) => c * 1.5)], fill: [0.05, 0.06, 0.09], extra: [DAWN] });
  let isl = null;
  const big = v === 'raft' || v === 'storm2' ? 44 : v === 'launch' ? 40 : 30;
  const men = [prisoner(big, 0, 'morris'), prisoner(big, 1, 'john'), prisoner(big, 2, 'clarence')];
  const baked = bakeScene({ seed: 11, view: [W, H], size: [W, H], layers: STACK.layers, stages: [
    { name: 'sky', paint(ctx) { paintSky(ctx.layers.sky, 3, V.moon, V.sky); } },
    { name: 'city', paint(ctx) { paintCity(ctx.layers.city, 5, STACK.planes[1].z); } },
    { name: 'rock', paint(ctx) { if (V.isl) isl = paintIsland(ctx.layers.rock, 8, STACK.planes[0].z, V.isl[0], V.isl[1], V.isl[2]); } },
    { name: 'water', paint(ctx) { paintWater(ctx.layers.surface, 2, HORIZON, dawn ? 3 : 1, dawn ? 7 : 4); } },
    { name: 'shore', paint(ctx) {
      if (v !== 'far' && v !== 'launch') return;
      const L = ctx.layers.surface, y0 = v === 'far' ? Math.round(H * 0.8) : Math.round(H * 0.8);
      const top = new Int16Array(W);
      for (let x = 0; x < W; x++) top[x] = Math.round(y0 + (v === 'far' ? (x / W) * px(70) : 0) + px(14) * valueNoise(x * 0.05, 9, 3) - px(6) * valueNoise(x * 0.17, 3, 3));
      const rk = shapeFn(0, 0, W, H, (x, y) => (y >= top[x] ? 1 : 0));
      paintSurface(L, rk, formRelief({ shape: rk, round: px(18), bumps: [[0.06 / S.k, S.len(8)], [0.15 / S.k, S.len(3)]], facets: 0.5, seed: 4 }),
        { ramp: STONE, body: 5, pattern: patternOf('cells', { cell: px(16), cracks: 0.6, seed: 4 }), wear: 0.3, occ: 255, seed: 4 }, { z: Z.SURFACE - 0.03, ztest: false });
      bakeOcclusion(L);
    } },
  ] });
  const env = dawn ? nightEnv({ sky: { top: [0.3, 0.33, 0.36], bottom: [0.5, 0.52, 0.53] }, ambient: { near: [0.34, 0.36, 0.38], far: [0.4, 0.42, 0.44] },
    sun: { color: [0.8, 0.82, 0.86], intensity: 0.5 }, gi: { sky: [0.2, 0.21, 0.23] }, toe: [0.06, 0.065, 0.07, 5] })
    : nightEnv();
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch;
      const rough = v === 'storm' || v === 'storm2' ? 2.2 : v === 'raft' ? 1.4 : 1;
      drawWaves(r, t, HORIZON + px(3), 4, dawn ? [SEA[8], SEA[9], SEA[10]] : [SEA[5], SEA[6], SEA[7]], rough);
      if (rough > 2) drawWaves(r, t + 3, HORIZON + px(20), 9, [SEA[3], SEA[4], SEA[6]], rough * 1.3);
      // moon glitter path on the swell
      if (!dawn) {
        r.fx.style({ blend: 'add', z: 0, lit: false });
        const mx = Math.round(W * V.moon[0]);
        for (let i = 0; i < 46; i++) {
          const k = hash1(i, 77), y = HORIZON + 2 + Math.round(k * k * (H - HORIZON) * 0.9);
          const on = ((Math.floor(t * 6) + i * 7) % 5) < 2;
          if (!on) continue;
          const spread = 2 + Math.round(k * px(26));
          const x = mx + Math.round((hash1(i, 78 + Math.floor(t * 3)) - 0.5) * spread * 2);
          r.fx.rect(x, y, 2 + Math.round(k * 5), 1, 0xb8cce8, 0.45 * (1 - k * 0.5));
        }
      }
      if (isl && V.isl[2] > 0) {                                       // lighthouse sweep
        const [bx, by] = isl.beam, a = Math.sin(t * 0.9) * 1.25, face = Math.cos(t * 0.9), len = px(240) * V.isl[1];
        r.fx.style({ blend: 'add', z: 0, lit: false });
        const ex = bx + Math.cos(a) * len * (face > 0 ? 1 : -1), ey = by + Math.sin(a) * px(18);
        r.fx.band(bx, by, ex, ey, 1, px(26) * V.isl[1] * Math.abs(Math.cos(a)) + 2, 0xbfd4f0, 0.1 + 0.06 * Math.abs(face));
        r.fx.glow(bx, by, px(10) * V.isl[1] + 4 * Math.max(0, face), 0xffe6b0, 0.5 + 0.4 * Math.max(0, face));
        if (V.isl[1] > 1) r.addLight({ x: bx, y: by, color: COL.lamp, intensity: 1.2, radius: px(70), kind: 'glow' });
      }
      if (v === 'raft') drawRaft(r, t, Math.round(W * 0.48 + t * 2), Math.round(H * 0.74), men, 1, true, 1.5);
      if (v === 'storm2') drawRaft(r, t, Math.round(W * 0.4 + t * 1.5), Math.round(H * 0.7 + Math.sin(t * 2.3) * 4), men, 1, false, 1.5);
      if (v === 'launch') {
        const k = Math.min(1, 0.35 + Math.floor(t * 4) / 4 * 0.16);   // the raft fills, stroke by stroke
        drawRaft(r, t * 0.2, Math.round(W * 0.5), Math.round(H * 0.8) - 2, men, k > 0.9 ? 1 : k, false, 1.4);
        if (k < 0.9) {                                                 // a kneeling man works the bellows
          const R = men[0], p = R.pose; p.legs = 'kneel'; p.bow = 0.35 + 0.15 * Math.sin(t * 8);
          p.hands[0] = 8; p.hands[1] = 6 + 3 * Math.sin(t * 8); p.hands[2] = 6; p.hands[3] = 6; R.build(); R.draw(r, Math.round(W * 0.2), Math.round(H * 0.81));
          b.style(ST.front); b.rect(Math.round(W * 0.2) + 8, Math.round(H * 0.81) - 10 + Math.round(2 * Math.sin(t * 8)), 7, 5, WOOD[2]);
          const R2 = men[1], p2 = R2.pose; p2.legs = 'kneel'; p2.turn = -1; p2.bow = 0.3; p2.hands[0] = 9; p2.hands[1] = 4; p2.hands[2] = 6; p2.hands[3] = 4; R2.build(); R2.draw(r, Math.round(W * 0.8), Math.round(H * 0.82));
          const R3 = men[2], p3 = R3.pose; p3.legs = 'stand'; p3.turn = -1; p3.look = 1; p3.hands.fill(NaN); R3.build(); R3.draw(r, Math.round(W * 0.92), Math.round(H * 0.83));
        }
      }
      if (v === 'debris') {                                            // what the search found, riding the swell
        const items = [[0.3, 0.68, 0], [0.62, 0.78, 1], [0.78, 0.6, 2], [0.45, 0.88, 1]];
        b.style(ST.actor);
        for (const [fx, fy, kind] of items) {
          const x = Math.round(W * fx + Math.sin(t * 0.5 + fx * 9) * 3), y = Math.round(H * fy + Math.sin(t * 1.3 + fx * 5) * 2);
          if (kind === 0) { b.line(x - px(36), y + 3, x + px(28), y - 5, 3, WOOD[3]); b.ellipse(x + px(32), y - 5, px(8), px(4), -0.12, WOOD[3]); }
          else if (kind === 1) { b.poly([[x - px(18), y], [x + px(15), y - 3], [x + px(20), y + 3], [x - px(10), y + 5]], RUBBER[3]); b.rect(x - px(8), y, px(12), 1, RUBBER[1]); }
          else { b.rect(x - px(8), y - px(6), px(16), px(11), RUBBER[2]); b.rect(x - px(8), y - px(6), px(16), 2, RUBBER[4]); b.rect(x - px(2), y - px(9), px(4), px(3), RUBBER[1]); }
        }
        // a patrol boat crossing far out, its searchlight sweeping
        const bx = Math.round(W * 1.1 - t * px(14)), by = HORIZON + px(16);
        b.style(ST.prop); b.poly([[bx - px(16), by], [bx + px(16), by], [bx + px(12), by + px(5)], [bx - px(13), by + px(5)]], STONE[3]); b.rect(bx - px(5), by - px(7), px(10), px(7), STONE[5]);
        r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.band(bx - px(5), by - px(5), bx - px(70), by + px(60) + Math.sin(t) * px(20), 2, px(24), 0xfff2d0, 0.12);
      }
      // fog banks drifting across the waterline
      r.fx.style({ blend: 'alpha', z: 0.55, lit: false });
      const fogA = dawn ? 0.35 : v === 'far' ? 0.3 : 0.22;
      for (let i = 0; i < (dawn ? 9 : 5); i++) {
        const fx = ((i * 97 + t * (6 + i * 2)) % (W + 160)) - 80, fy = HORIZON + px(2) + i * px(dawn ? 12 : 5);
        r.fx.ellipse(Math.round(fx), fy, px(70), px(6), dawn ? DAWN[7] : NIGHT[4], fogA);
      }
      fades(r, t, DUR, v === 'open' ? 0.8 : 0.1, 0.1);
    },
  };
}
