// @ts-check
// Alcatraz film — shared kit: the frame, the palette (ramps + the colours light makes), materials, figures,
// and small painters used by more than one shot. Every shot module imports from here.
import {
  setFrame, rampFrom, buildPalette, registerPalette, hexToLinear, mixRamps, makeStyle, Z,
  createBiped, paintSurface, patternOf, shapeRect, shapePoly, shapeEdge, formFlat, formBevel, formRound, formRelief,
  formPlane, hash1, valueNoise, OCC_CAST,
} from './engine/pixelcore.js';

const _q = new URLSearchParams(globalThis.location?.search || '');
/** landscape (YouTube 16:9) when ?ar=wide, else the 9:16 Shorts frame */
export const WIDE = _q.get('ar') === 'wide';
export const W = WIDE ? 480 : 270, H = WIDE ? 270 : 480;
export const DUR = Number(new URLSearchParams(globalThis.location?.search || '').get('d') || 6);
export const S = setFrame(W, H), px = S.px;

// ---- ramps (dark → light). Values planned: night blue, concrete, warm lamp, skin, denim, navy, rubber, red, leaf, sun
export const NIGHT = rampFrom([0x04060c, 0x0c1424, 0x1c2c48, 0x3a5478, 0x7f9cc0, 0xd8e6f4], 14);
export const STONE = rampFrom([0x0c0d0f, 0x2a2d2e, 0x55585a, 0x8a8a84, 0xc2beb2, 0xebe6d8], 16);
export const MOSS = rampFrom([0x101410, 0x2c3a30, 0x52624f, 0x8c967c], 8);       // damp, salt-stained concrete
export const WARM = rampFrom([0x3a1a08, 0x8a4a18, 0xe0962e, 0xffd27a, 0xfff6d8], 8);
export const SKIN = rampFrom([0x2a160e, 0x6a3c28, 0xae7452, 0xdaa47c, 0xf4d2b0], 7);
export const DENIM = rampFrom([0x0c1420, 0x26405c, 0x4a6e92, 0x86a6c2, 0xcadcea], 8);  // prison shirts
export const NAVY = rampFrom([0x06080e, 0x121a2a, 0x24324a, 0x445a78], 6);         // guard uniform
export const HAIR = rampFrom([0x0a0806, 0x24180f, 0x4a3220, 0x7a5636], 5);
export const RUBBER = rampFrom([0x16120a, 0x3e3214, 0x7a6424, 0xb89c3e, 0xe6d27a], 8); // raincoats, raft
export const RED = rampFrom([0x1a0404, 0x5a0c0a, 0xb01c14, 0xff5a3a, 0xffc0a0], 7);
export const LEAF = rampFrom([0x081208, 0x1a3216, 0x36602a, 0x6e9a3a, 0xc8d870], 8);
export const SUN = rampFrom([0x5a3a2a, 0xc0704a, 0xf0b070, 0xfbe0a8, 0xfffbea], 7);
export const SEA = rampFrom([0x02060a, 0x061420, 0x0e2a3c, 0x1e4a60, 0x4a8296, 0xa8d4dc], 12);
export const PAPER = rampFrom([0x3a3428, 0x8a8068, 0xd8ceb0, 0xf6f0de], 6);
export const WOOD = rampFrom([0x1a0e08, 0x4a2c18, 0x86562e, 0xc08a50], 7);
export const FLOWER = rampFrom([0x3a0a1c, 0xa02848, 0xf0688a, 0xffc8d8], 5);
export const INK = 0x07080c;

export const COL = {
  moon: hexToLinear(0xc8daf0), lamp: hexToLinear(0xffc070), cold: hexToLinear(0x9ab8e0), red: hexToLinear(0xff3a24),
  sun: hexToLinear(0xffe2b0), torch: hexToLinear(0xfff0c8),
};

/** The palette for a shot: the shared ramps + the light-made in-betweens the shot names. @param {string} name
 * @param {{ lights?: number[][], fill?: number[], extra?: number[][] }} [o] */
export function palette(name, o = {}) {
  const base = [NIGHT, STONE, MOSS, WARM, SKIN, DENIM, NAVY, HAIR, RUBBER, RED, LEAF, SUN, SEA, PAPER, WOOD, FLOWER];
  const mixed = o.lights ? mixRamps([STONE.slice(3, 12), DENIM.slice(1, 6), SKIN.slice(1, 6)], o.lights, { fill: o.fill || [0.04, 0.05, 0.07], steps: 6 }) : [];
  registerPalette(name, buildPalette({ ramps: [...base, ...mixed, ...(o.extra || [])] }));
  return name;
}

// ---- styles for per-frame drawing (hoisted)
export const ST = {
  prop: makeStyle({ z: Z.PROP, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }),
  propRound: makeStyle({ z: Z.PROP, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'round' }),
  actor: makeStyle({ z: Z.ACTOR, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }),
  front: makeStyle({ z: Z.FRONT, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }),
  frontRound: makeStyle({ z: Z.FRONT, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'round' }),
  near: makeStyle({ z: Z.FORE, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }),
  glow: makeStyle({ z: Z.PROP, occ: 0, emis: 255, emisGI: 0.6, outline: null, shade: 'flat' }),
  glowFront: makeStyle({ z: Z.FRONT, occ: 0, emis: 255, emisGI: 0.6, outline: null, shade: 'flat' }),
  wall: makeStyle({ z: Z.WALL, occ: 0, emis: 0, emisGI: null, outline: null, shade: 'flat' }),
};

// ---- materials
/** @param {number[]} ramp @param {number} body @param {string} kind @param {any} cell @param {number} seed @param {any} [more] */
export const mat = (ramp, body, kind, cell, seed, more) => ({ ramp, body, pattern: kind === 'none' ? null : patternOf(kind, { cell, seed }), wear: 0.25, seed, ...more });

/** A concrete wall face-on with poured courses and salt streaks. */
export function concrete(seed, body = 7, more = {}) {
  return { ramp: STONE, body, pattern: patternOf('courses', { cell: [px(40), px(14)], jitter: 0.2, seed }), wear: 0.45, vary: 0.25, seed, ...more };
}

/** Vertical bars of a cell front, painted into a layer (round members, occ 0). @param {any} pb */
export function paintBars(pb, x0, y0, w, h, gap, z, seed, ramp = NAVY, body = 3) {
  const bw = Math.max(2, px(3));
  for (let x = x0; x + bw <= x0 + w; x += gap) {
    paintSurface(pb, shapeRect(x, y0, bw, h), formRound({ of: 'cylinder', box: [x, y0, bw, h] }), { ramp, body, seed: seed + x, light: { gloss: 0.4 } }, { z });
  }
  for (const yy of [y0, y0 + Math.round(h * 0.36), y0 + h - px(5)]) {
    paintSurface(pb, shapeRect(x0 - 1, yy, w + 2, px(4)), formBevel(shapeRect(x0 - 1, yy, w + 2, px(4)), { width: 1 }), { ramp, body, seed, light: { gloss: 0.3 } }, { z: z - 0.004 });
  }
}

// ---- figures ---------------------------------------------------------------------------------------------------
const OUT = 0x07080c;
/** a prisoner in a denim shirt; variant picks hair and build. @param {number} Hh @param {number} v */
export function prisoner(Hh, v = 0, name = 'prisoner') {
  const hairs = [HAIR, rampFrom([0x0c0a08, 0x3a2a1a, 0x6a4a2a, 0x9a7444], 5), rampFrom([0x0a0806, 0x2a1e14, 0x5a3e26, 0x8a663e], 5)];
  return createBiped({ H: Hh, skin: SKIN, top: DENIM.slice(2, 8), legs: DENIM.slice(0, 5), shoes: NAVY.slice(0, 4), hair: hairs[v % 3],
    outline: OUT, head: Hh > 40 ? 0.2 : 0.24, build: [1, 0.95, 1.08][v % 3], hem: 0.42, folds: 2, face: Hh >= 24, brow: HAIR[0], name, z: Z.ACTOR });
}
/** a guard: navy uniform with a peaked cap. */
export function guard(Hh, name = 'guard') {
  return createBiped({ H: Hh, skin: SKIN, top: NAVY.slice(1, 6), legs: NAVY.slice(0, 5), shoes: NAVY.slice(0, 3), outline: OUT,
    head: Hh > 40 ? 0.2 : 0.24, build: 1.1, hem: 0.4, belt: true, face: Hh >= 24, brow: HAIR[0], name, z: Z.ACTOR,
    parts: { cap: { ramp: NAVY.slice(0, 5), layer: 'head' }, peak: { ramp: NAVY.slice(0, 3), layer: 'head', flat: true } },
    /** @param {any} fig @param {any} J @param {string} layer */
    add(fig, J, layer) {
      if (layer !== 'head') return;
      const r = J.headR, u = J.headU, v = J.headV + r * 0.55;
      fig.ellipse(u - r * 0.1, v + r * 0.25, r * 1.08, r * 0.55, fig.part.cap);
      fig.capsule(u + r * 0.2, v - r * 0.05, u + r * 1.25, v - r * 0.12, r * 0.18, r * 0.12, fig.part.peak);
    } });
}

// ---- per-frame helpers --------------------------------------------------------------------------------------------
/** fade from / to black at the shot's ends (fx over everything). */
export function fades(r, t, dur, fin = 0.35, fout = 0.35) {
  let a = 0;
  if (fin > 0 && t < fin) a = 1 - t / fin;
  if (fout > 0 && t > dur - fout) a = Math.max(a, (t - (dur - fout)) / fout);
  if (a > 0.001) { r.fx.style({ blend: 'alpha', z: 0, lit: false }); r.fx.rect(0, 0, W, H, 0x000000, Math.min(1, Math.round(a * 8) / 8)); }
}

/** whole-px ease between two values over [t0, t1]. */
export const ease = (t, t0, t1) => { const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const hstep = (t, hz) => Math.floor(t * hz) / hz;   // held steps for motion
export { hash1, valueNoise };
