// @ts-check
// Close on a work surface under one lamp. Variants: spoons (the tools), heads (soap, paper, cement, real hair, paint:
// three dummy heads), raft (raincoats sewn, pressed on a steam pipe, a concertina bellows), file (FBI: case closed 1979).
import {
  bakeScene, keyLight, mergeEnv, shapeRect, shapePoly, formFlat, formBevel, formRound, formPlane,
  paintSurface, patternOf, bakeOcclusion, Z, hash1, cycle, FONT_BOLD, FONT_UI, stampText, scaleFont,
} from '../engine/pixelcore.js';
import { W, H, S, px as px0, NIGHT, STONE, MOSS, WARM, DENIM, NAVY, WOOD, SKIN, HAIR, PAPER, RUBBER, RED, COL, palette, fades, DUR, ST, ease, lerp } from '../kit.js';

const px = (n) => Math.round(px0(n) * 1.7);
const TOP = Math.round(H * 0.4), EDGE = Math.round(H * 0.86);
const sx = (f) => Math.round(W * f);
/** y on the table top for a depth share 0 (back) … 1 (front edge) */
const ty = (k) => Math.round(TOP + (EDGE - TOP) * k);

function hand(b, x, y, dir = 1, sleeve = DENIM) {
  b.style(ST.frontRound);
  b.capsule(x + dir * px(70), y + px(80), x + dir * px(8), y + px(6), px(14), px(11), sleeve[3]);
  b.ellipse(x, y, px(12), px(9), 0, SKIN[3]);
  b.style(ST.front); for (let i = 0; i < 3; i++) b.rect(x - dir * px(10), y - px(4) + i * px(4), px(6), px(3), SKIN[2 + (i % 2)]);
}
function spoon(b, x, y, a, glintT) {
  b.style(ST.front);
  const c = Math.cos(a), s = Math.sin(a), L = px(44);
  b.line(x, y, x + Math.round(c * L), y + Math.round(s * L * 0.4), 3, STONE[11]);
  b.style(ST.frontRound); b.ellipse(x - Math.round(c * px(7)), y - Math.round(s * 3), px(9), px(5), a * 0.4, STONE[12]);
}
function head(b, x, y, k, skinK, hairK, eyes) {          // k: how formed (0 lump … 1 head)
  b.style(ST.frontRound);
  const rx = Math.round(lerp(px(20), px(17), k)), ry = Math.round(lerp(px(12), px(21), k));
  const col = skinK > 0.5 ? SKIN[3] : STONE[10];
  b.ellipse(x, y - ry, rx, ry, 0, col);
  if (skinK > 0 && skinK <= 0.5) { b.style(ST.front); b.rect(x - rx + 2, y - ry * 2 + Math.round((1 - skinK * 2) * ry * 2), rx * 2 - 4, Math.round(skinK * 2 * ry * 2) - 2, SKIN[3]); }
  if (k > 0.6) { b.style(ST.front); b.rect(x - px(2), y - ry - px(2), px(4), px(6), col === SKIN[3] ? SKIN[2] : STONE[9]); b.rect(x - px(5), y - ry + px(8), px(10), 2, col === SKIN[3] ? SKIN[1] : STONE[8]); }
  if (hairK > 0) { b.style(ST.front); const hh = Math.round(ry * 0.5 * hairK); b.ellipse(x, y - ry * 2 + Math.round(hh / 3), rx + 1, Math.max(2, hh), 0, HAIR[1]);
    for (let i = 0; i < 6 * hairK; i++) b.rect(x - rx + Math.round(hash1(i, 3) * rx * 2), y - ry * 2 + hh - 1, 2, px(4), HAIR[2]); }
  if (eyes) { b.style(ST.front); b.rect(x + px(4), y - ry - px(6), px(6), 2, SKIN[1]); b.rect(x - px(6), y - ry - px(6), px(6), 2, SKIN[1]); }
}

export function make(app, v = 'spoons') {
  const fbi = v === 'file';
  palette('table', { lights: [COL.lamp.map((c) => c * 1.7)], fill: [0.04, 0.04, 0.06] });
  const baked = bakeScene({ seed: 51, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: Z.SURFACE, parallax: 1, finish: true }], stages: [
    { name: 'set', paint(ctx) {
      const L = ctx.layers.surface;
      paintSurface(L, shapeRect(0, 0, W, TOP), formFlat(), fbi ? { ramp: WOOD, body: 2, pattern: patternOf('boards', { along: 'v', cell: px(26), seed: 2 }), occ: 0, seed: 2 } : { ramp: STONE, body: 6, pattern: patternOf('courses', { cell: [px(60), px(24)], seed: 2 }), wear: 0.5, occ: 0, seed: 2 }, { z: Z.WALL });
      const top = shapeRect(0, TOP, W, EDGE - TOP);
      paintSurface(L, top, formPlane({ origin: [W / 2, EDGE], horizon: TOP - px(140), pitch: 72 }), { ramp: WOOD, body: fbi ? 2 : 3, pattern: patternOf('boards', { along: 'u', cell: px(22), seed: 3 }), wear: 0.4, occ: 0, seed: 3, light: fbi ? { gloss: 0.4 } : undefined }, { z: Z.SURFACE + 0.02 });
      const ed = shapeRect(0, EDGE, W, px(16));
      paintSurface(L, ed, formBevel(ed, { width: 3 }), { ramp: WOOD, body: 2, seed: 4 }, { z: Z.SURFACE - 0.02 });
      L.brush({ z: Z.SURFACE - 0.01, occ: 0 }); L.rect(0, EDGE + px(16), W, H, WOOD[0]);
      if (v === 'raft') {   // a steam pipe along the wall at the back
        paintSurface(L, shapeRect(0, TOP - px(46), W, px(22)), formRound({ of: 'cylinderX', box: [0, TOP - px(46), W, px(22)] }), { ramp: NAVY, body: 3, seed: 5, light: { gloss: 0.5 }, occ: 0 }, { z: Z.WALL - 0.02 });
        for (let x = px(20); x < W; x += px(80)) { L.brush({ z: Z.WALL - 0.03, occ: 0 }); L.rect(x, TOP - px(48), px(8), px(26), STONE[4]); }
      }
      if (fbi) {
        const f = shapeRect(sx(0.14), ty(0.12), sx(0.72), ty(0.86) - ty(0.12));
        paintSurface(L, f, formPlane({ origin: [W / 2, EDGE], horizon: TOP - px(140), pitch: 72 }), { ramp: PAPER, body: 2, occ: 0, seed: 6 }, { z: Z.SURFACE });
        L.brush({ z: Z.SURFACE - 0.004, occ: 0 });
        stampText(L, 'F.B.I.', sx(0.5), ty(0.18), { color: PAPER[0], font: scaleFont(FONT_BOLD, 3), align: 'center' });
        stampText(L, 'ALCATRAZ ESCAPE', sx(0.5), ty(0.18) + 30, { color: PAPER[0], font: FONT_BOLD, align: 'center' });
        stampText(L, 'JUNE 11, 1962', sx(0.5), ty(0.18) + 44, { color: PAPER[0], font: FONT_BOLD, align: 'center' });
        L.brush({ z: Z.SURFACE - 0.006, occ: 0 });
        stampText(L, 'CASE CLOSED', sx(0.5), ty(0.62), { color: RED[2], font: scaleFont(FONT_BOLD, 2), align: 'center' });
        stampText(L, '1979', sx(0.5), ty(0.62) + 18, { color: RED[2], font: scaleFont(FONT_BOLD, 2), align: 'center' });
      }
      bakeOcclusion(L);
    } },
  ] });
  const env = mergeEnv({
    palette: 'table',
    ambient: { near: [0.09, 0.085, 0.1], far: [0.09, 0.085, 0.1] },
    sun: { color: [0.6, 0.65, 0.85], intensity: 0.3 },
    gi: { sky: [0, 0, 0], emissiveGain: 2.6 },
    bloom: { threshold: 0.85, intensity: 1.4, radius: S.len(8), halo: 0.1, quant: 0.05 },
    grade: { dither: 0.05 }, toe: [0.014, 0.014, 0.02, 5], litClamp: 0.8, emissiveGain: 0.7,
  }, keyLight({ azimuth: 90, elevation: 60 }));
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch;
      // the lamp hangs out of frame: its pool on the table, its shade's rim at the top
      r.addLight({ x: W / 2, y: -px0(80), color: COL.lamp, intensity: 2.0, radius: px0(900), kind: 'plain', soft: true, aspect: 1.2 });
      if (v === 'spoons') {
        const ys = [ty(0.45), ty(0.62), ty(0.8)];
        for (let i = 0; i < 3; i++) {
          const k = ease(t, 0.4 + i * 0.9, 0.9 + i * 0.9); if (k <= 0) continue;
          spoon(b, sx(0.2) + i * px(12), Math.round(ys[i] - (1 - k) * px(60)), -0.15 + i * 0.12, t);
          const gl = ((t * 0.7 + i * 0.33) % 1);
          if (gl < 0.12) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.star(sx(0.2) + i * px(12) - px(6), ys[i] - 2, px(6), 0xffffff, 1 - gl * 8, 1); }
        }
        // raincoats: a folded pile slides in, the drill bit beside it
        const k = ease(t, 3.4, 4.6);
        for (let i = 0; i < 4; i++) {
          const y = ty(0.7) - i * px(9), x = Math.round(sx(0.72) + (1 - k) * W * 0.6) + (i % 2) * 3;
          b.style(ST.frontRound); b.ellipse(x, y, px(50), px(8), 0, RUBBER[2 + (i % 2)]);
          b.style(ST.front); b.rect(x - px(48), y + px(2), px(96), 1, RUBBER[1]);
        }
        const kb = ease(t, 5, 5.6);
        if (kb > 0) { b.style(ST.front); b.line(sx(0.42), ty(0.25) - Math.round((1 - kb) * px(50)), sx(0.6), ty(0.18) - Math.round((1 - kb) * px(50)), 2, STONE[8]); for (let i = 0; i < 5; i++) b.rect(sx(0.44) + i * px(6), ty(0.24) - i - Math.round((1 - kb) * px(50)), 2, 3, STONE[6]); }
      }
      if (v === 'heads') {
        const ph = t < 6 ? 0 : t < 12 ? 1 : t < 18 ? 2 : 3;
        if (ph === 0) {   // materials: soap bars, paper rolls, a cement sack; hands knead a grey lump
          b.style(ST.front);
          for (let i = 0; i < 3; i++) { b.rect(sx(0.08) + i * px(18), ty(0.35), px(14), px(9), PAPER[3]); b.rect(sx(0.08) + i * px(18), ty(0.35), px(14), 2, STONE[13]); }
          b.style(ST.frontRound); for (let i = 0; i < 2; i++) b.ellipse(sx(0.86), ty(0.3) - i * px(16), px(12), px(9), 0, PAPER[3]);
          b.style(ST.frontRound); b.ellipse(sx(0.85), ty(0.75), px(26), px(30), 0, PAPER[1]); b.style(ST.front); b.rect(sx(0.85) - px(14), ty(0.75) - px(6), px(28), px(8), PAPER[0]);
          const kn = Math.sin(t * 5);
          head(b, sx(0.47), ty(0.75), 0.1 + t / 30, 0, 0, false);
          hand(b, sx(0.47) - px(26) + Math.round(kn * 4), ty(0.6), -1); hand(b, sx(0.47) + px(26) - Math.round(kn * 4), ty(0.6), 1);
          r.fx.style({ blend: 'alpha', z: 0, lit: true }); for (let i = 0; i < 8; i++) { const p = (t * 0.8 + i / 8) % 1; r.fx.rect(sx(0.42) + Math.round(hash1(i, 2) * px(40)), ty(0.6) - Math.round(p * px(30)), 1, 1, STONE[12], 1 - p); }
        } else if (ph === 1) {   // real hair from the barber's floor, pressed on
          const k = (t - 6) / 6;
          head(b, sx(0.5), ty(0.78), 1, 0, ease(k, 0.1, 0.9), false);
          b.style(ST.front); for (let i = 0; i < 30; i++) b.rect(sx(0.12) + Math.round(hash1(i, 5) * px(60)), ty(0.82) + Math.round(hash1(i, 6) * px(18)), px(5), 1, HAIR[1 + (i % 2)]);
          hand(b, sx(0.5) + px(8) + Math.round(Math.sin(t * 4) * px(6)), ty(0.4) - Math.round(Math.abs(Math.sin(t * 2)) * px(10)), 1);
        } else if (ph === 2) {   // paint from the art shop: the skin goes on
          const k = ease(t, 12.3, 17);
          head(b, sx(0.5), ty(0.78), 1, k > 0.98 ? 1 : k * 0.5, 1, false);
          const bx = sx(0.5) + px(26) + Math.round(Math.sin(t * 6) * px(8)), byy = ty(0.78) - px(40) + Math.round((1 - k) * -px(20) + Math.cos(t * 6) * px(6));
          b.style(ST.front); b.line(bx, byy, bx + px(40), byy + px(50), 3, WOOD[4]); b.rect(bx - 2, byy - 2, px(6), px(6), SKIN[3]);
          b.style(ST.frontRound); for (let i = 0; i < 3; i++) b.ellipse(sx(0.14) + i * px(16), ty(0.86), px(7), px(4), 0, [SKIN[3], SKIN[2], RED[3]][i]);
          hand(b, bx + px(40), byy + px(50), 1);
        } else {                 // three finished heads in a row, eyes painted shut
          const k = ease(t, 18, 19.5);
          for (let i = 0; i < 3; i++) head(b, sx(0.2) + i * sx(0.3), ty(0.75) + (i % 2) * px(6), 1, 1, 1, true);
          r.fx.style({ blend: 'alpha', z: 0, lit: false }); if (k < 1) r.fx.rect(0, 0, W, H, 0x000000, (1 - k) * 0.6);
        }
      }
      if (v === 'raft') {
        const ph = t < 6 ? 0 : t < 12 ? 1 : 2;
        if (ph === 0) {   // panels of raincoat, stitched edge to edge
          b.style(ST.front);
          b.poly([[sx(0.02), ty(0.3)], [sx(0.52), ty(0.25)], [sx(0.55), ty(0.95)], [sx(0.04), ty(0.98)]], RUBBER[3]);
          b.poly([[sx(0.5), ty(0.25)], [sx(0.98), ty(0.3)], [sx(0.97), ty(0.97)], [sx(0.53), ty(0.95)]], RUBBER[2]);
          const k = t / 6, n = Math.round(k * 16);
          for (let i = 0; i < n; i++) { const yy = ty(0.27) + Math.round(i * (ty(0.95) - ty(0.27)) / 16); b.rect(sx(0.515) - 3, yy, 7, 2, PAPER[3]); }
          const ny = ty(0.27) + Math.round(n * (ty(0.95) - ty(0.27)) / 16);
          b.line(sx(0.53), ny, sx(0.53) + px(30), ny - px(30) + Math.round(Math.sin(t * 9) * 6), 1, STONE[13]);
          hand(b, sx(0.53) + px(30), ny - px(30) + Math.round(Math.sin(t * 9) * 6), 1);
        } else if (ph === 1) {   // pressed on the hot pipe: the rubber melts and seals, steam hisses
          const press = Math.round(Math.abs(Math.sin(t * 2)) * px(6));
          b.style(ST.front); b.rect(sx(0.15), TOP - px(26) + press, sx(0.7), px(10), RUBBER[3]); b.rect(sx(0.15), TOP - px(26) + press, sx(0.7), 2, RUBBER[4]);
          hand(b, sx(0.3), TOP - px(28) + press, -1); hand(b, sx(0.7), TOP - px(28) + press, 1);
          r.fx.style({ blend: 'alpha', z: 0, lit: true });
          for (let i = 0; i < 18; i++) { const p = (t * 0.6 + i / 18) % 1; r.fx.circle(sx(0.15) + Math.round(hash1(i, 7) * sx(0.7)) + Math.round(Math.sin(p * 6 + i) * 6), TOP - px(30) - Math.round(p * px(140)), 2 + Math.round(p * px(10)), 0xd8dce4, 0.35 * (1 - p)); }
        } else {                 // a broken concertina, its bellows working as a pump
          const sq = Math.sin(t * 5), cw = px(70) + Math.round(sq * px(22));
          const cx = sx(0.5) - Math.round(cw / 2), cy = ty(0.6) - px(40);
          b.style(ST.front);
          for (let i = 0; i < cw; i += 4) b.rect(cx + i, cy + 2, 3, px(56) - 4, (i / 4) % 2 ? RED[2] : RED[3]);
          b.rect(cx - px(14), cy, px(14), px(56), WOOD[3]); b.rect(cx + cw, cy, px(14), px(56), WOOD[3]);
          for (let i = 0; i < 5; i++) b.rect(cx - px(11), cy + px(6) + i * px(10), px(4), px(4), STONE[13]);
          hand(b, cx - px(8), cy + px(28), -1); hand(b, cx + cw + px(8), cy + px(28), 1);
          b.style(ST.frontRound); b.capsule(cx + cw / 2, cy + px(56), sx(0.5) + px(80), EDGE + px(30), 3, 3, RUBBER[1]);   // the hose
          if (sq < -0.6) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.rect(sx(0.5) - px(30), cy - px(10), px(60), 1, 0xffffff, 0.2); }
        }
      }
      if (fbi) {
        // the stamp comes down at ~4.6 s: before it the CLOSED block is covered by blank paper
        const k = ease(t, 3.6, 4.6), up = ease(t, 4.9, 5.8);
        if (t < 4.6) { b.style(ST.front); b.rect(sx(0.14), ty(0.58), sx(0.72), px(44), PAPER[2]); }
        const sy = Math.round(lerp(-px(120), ty(0.56) - px(60), k) - up * px(160));
        b.style(ST.frontRound); b.rect(sx(0.38), sy, sx(0.24), px(46), WOOD[2]); b.ellipse(sx(0.5), sy, px(22), px(14), 0, WOOD[3]);
        b.style(ST.front); b.rect(sx(0.33), sy + px(46), sx(0.34), px(10), NAVY[2]);
        if (t > 4.6 && t < 4.75) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.rect(0, 0, W, H, 0xffffff, 0.15); }
        hand(b, sx(0.5), sy - px(6), 1, NAVY);
      }
      fades(r, t, DUR, 0.1, 0.1);
    },
  };
}
