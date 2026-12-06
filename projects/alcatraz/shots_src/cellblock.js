// @ts-check
// The cellhouse, seen side-on: three tiers of barred cells, catwalk rails, a polished floor, skylights above.
// Variants: walk (guard patrol, a gate slams), music (evening music hour: accordion in one cell, digging in the next),
// lightsout (tier lamps go dark, 21:30), siren (alarm, red sweep, guards run), closed (1963: empty, dust, grey dawn).
import {
  bakeScene, keyLight, mergeEnv, shapeRect, shapePoly, shapeEdge, formFlat, formBevel, formRound, formPlane,
  paintSurface, patternOf, bakeOcclusion, Z, hash1, cycle, createKeyLoop, keyLoopAt,
} from '../engine/pixelcore.js';
import { W, H, WIDE, S, px, NIGHT, STONE, MOSS, WARM, DENIM, NAVY, RUBBER, RED, WOOD, SKIN, COL, palette, fades, DUR, ST, ease, concrete, paintBars, prisoner, guard } from '../kit.js';

const FLOOR = Math.round(H * 0.9), TIER = px(92), CELLW = px(62);
const tiers = [FLOOR - TIER, FLOOR - 2 * TIER - px(6), FLOOR - 3 * TIER - px(12)];   // top of each tier's cells
const ZI = Z.WALL + 0.05, ZB = Z.WALL - 0.02;                      // cell interior · bars
const LAYERS = [
  { name: 'back', z: 0.66, parallax: 1 },
  { name: 'surface', z: Z.SURFACE, parallax: 1, finish: true },
];

function paintCell(L, x, top, seed, night) {
  const h = TIER - px(4);
  // interior: a back wall, a cot with blanket and pillow, a sink
  L.brush({ z: ZI, occ: 0 });
  paintSurface(L, shapeRect(x + 2, top, CELLW - 4, h), formFlat({ origin: [x, top] }), { ramp: STONE, body: 4, pattern: patternOf('courses', { cell: [px(16), px(8)], seed }), wear: 0.3, seed }, { z: ZI });
  const cotY = top + h - px(26);
  paintSurface(L, shapeRect(x + px(6), cotY, px(36), px(8)), formBevel(shapeRect(x + px(6), cotY, px(36), px(8)), { width: 2 }), { ramp: NAVY, body: 2, seed }, { z: ZI - 0.02 });
  paintSurface(L, shapeRect(x + px(6), cotY - px(3), px(9), px(4)), formRound({ of: 'cylinderX', box: [x + px(6), cotY - px(3), px(9), px(4)] }), { ramp: STONE, body: 11, seed }, { z: ZI - 0.025 });
  L.brush({ z: ZI - 0.01, occ: 0 }); L.rect(x + px(8), cotY + px(8), 2, px(18), STONE[3]); L.rect(x + px(38), cotY + px(8), 2, px(18), STONE[3]);
  paintSurface(L, shapeRect(x + px(46), top + h - px(30), px(8), px(5)), formRound({ of: 'cylinderX', box: [x + px(46), top + h - px(30), px(8), px(5)] }), { ramp: STONE, body: 12, seed, light: { gloss: 0.5 } }, { z: ZI - 0.02 });
  // a vent grille low in the back wall
  L.brush({ z: ZI + 0.01, occ: 0 }); L.rect(x + px(44), top + h - px(16), px(9), px(7), STONE[2]);
  for (let i = 0; i < 3; i++) L.rect(x + px(44), top + h - px(15) + i * 2, px(9), 1, STONE[6]);
  // the cell front: bars, with a frame of steel
  paintBars(L, x, top, CELLW, h, px(11), ZB, seed, NAVY, 3);
}

export function make(app, v = 'walk') {
  const night = v !== 'closed';
  palette('block', { lights: [COL.lamp.map((c) => c * 1.6), COL.moon.map((c) => c * 0.9), ...(v === 'siren' ? [COL.red.map((c) => c * 1.5)] : [])], fill: [0.05, 0.05, 0.07] });
  const baked = bakeScene({ seed: 21, view: [W, H], size: [W, H], layers: LAYERS, stages: [
    { name: 'hall', paint(ctx) {
      const B = ctx.layers.back;
      // the high wall over the tiers, skylight windows, roof trusses
      paintSurface(B, shapeRect(0, 0, W, tiers[2]), formFlat(), concrete(3, 6), { z: 0.66 });
      for (let i = 0; i < (WIDE ? 5 : 3); i++) {
        const wx = px(14) + i * px(92), wy = px(16), ww = px(64), wh = tiers[2] - px(34);
        B.brush({ z: 0.655, occ: 0, mat: { unlit: true } });
        for (let y = wy; y < wy + wh; y++) for (let x = wx; x < wx + ww; x++) {
          const pane = (x - wx) % px(16) < 2 || (y - wy) % px(16) < 2;
          B.put(x, y, pane ? STONE[2] : night ? NIGHT[(y - wy) < wh / 2 ? 4 : 3] : NIGHT[9]);
        }
        B.brush({ mat: null });
      }
      B.brush({ z: 0.64, occ: 0 });
      B.rect(0, tiers[2] - px(18), W, px(4), STONE[4]);
    } },
    { name: 'tiers', paint(ctx) {
      const L = ctx.layers.surface;
      for (let ti = 0; ti < 3; ti++) {
        const top = tiers[ti];
        for (let ci = -1; ci < (WIDE ? 10 : 5); ci++) paintCell(L, px(4) + ci * (CELLW + px(4)) + (ti % 2) * px(10), top, 40 + ti * 10 + ci, night);
        // the slab between tiers and the catwalk (with a rail in front of tiers 2 and 3)
        const slab = shapeRect(0, top + TIER - px(4), W, px(6));
        if (ti > 0) {
          paintSurface(L, slab, formBevel(slab, { width: 2 }), concrete(5, 8, { occ: 0 }), { z: Z.PROP + 0.02 });
          L.brush({ z: Z.PROP, occ: 0 });
          const ry = top + TIER - px(22);
          L.rect(0, ry, W, 2, NAVY[4]); L.rect(0, ry + px(9), W, 1, NAVY[3]);
          for (let x = 2; x < W; x += px(10)) L.rect(x, ry, 1, px(18), NAVY[3]);
        }
      }
      // the floor, polished: it shows the lamps
      const fl = shapeRect(0, FLOOR, W, H - FLOOR);
      paintSurface(L, fl, formPlane({ origin: [W / 2, H], horizon: FLOOR - px(40), pitch: 70 }), { ramp: STONE, body: 6, pattern: patternOf('tiles', { cell: [px(30), px(14)], seed: 2 }), wear: 0.2, occ: 255, seed: 2, light: { reflect: 0.3, receive: 0.8, gloss: 0.5 } }, { z: Z.SURFACE });
      bakeOcclusion(L);
    } },
  ] });
  const lampsY = tiers[2] - px(6);
  const env = mergeEnv({
    palette: 'block',
    sky: { top: [0.01, 0.012, 0.02], bottom: [0.02, 0.025, 0.04] },
    ambient: night ? { near: [0.06, 0.06, 0.08], far: [0.08, 0.09, 0.12] } : { near: [0.22, 0.23, 0.25], far: [0.26, 0.27, 0.3] },
    sun: { color: night ? [0.5, 0.62, 0.9] : [0.75, 0.78, 0.85], intensity: night ? 0.6 : 0.8, cast: { floor: 0.3, floorFar: 0.6 } },
    gi: { sky: [0.02, 0.02, 0.03], emissiveGain: 2.4 },
    bloom: { threshold: 0.85, intensity: 1.5, radius: S.len(8), halo: 0.1, quant: 0.05 },
    grade: { dither: 0.05 }, toe: [0.014, 0.014, 0.02, 5], litClamp: 0.7, emissiveGain: 0.6,
  }, keyLight({ azimuth: 70, elevation: 55 }));
  const G = guard(48, 'guard'), G2 = guard(48, 'guard2');
  const M = prisoner(46, 0, 'morris'), A = prisoner(46, 1, 'john');
  const DIG = createKeyLoop([[0, 14, 6, 10, 6, 0.6], [0.4, 18, 4, 14, 4, 0.75], [0.6, 18, 4, 14, 4, 0.75], [0.9, 13, 7, 9, 7, 0.55]]);
  const K = new Float64Array(5);
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch; const DBG = Number(new URLSearchParams(location.search).get('dbg') || 99);
      // hanging lamps over the floor; lights out steps them off one by one
      const nL = 4;
      for (let i = 0; i < nL; i++) {
        const lx = WIDE ? Math.round(W * (i + 0.5) / nL) : px(34) + i * px(68), on = v === 'closed' ? false : v === 'lightsout' ? t < 2.2 + i * 0.45 : true;
        b.style(ST.prop); b.line(lx, 0, lx, lampsY - px(10), 1, STONE[2]);
        b.style(ST.propRound); b.ellipse(lx, lampsY - px(8), px(7), px(4), 0, STONE[4]);
        b.style(on ? ST.glow : ST.prop); b.rect(lx - 2, lampsY - px(5), 4, 2, on ? WARM[7] : STONE[3]);
        if (on) r.addLight({ x: lx, y: lampsY - px(2), color: v === 'music' ? COL.lamp.map((c) => c * 1.1) : COL.lamp, intensity: 1.5, radius: px(200), kind: 'plain', soft: true, aspect: 1.6 });
      }
      if (DBG < 1) return;
      // moonlight down through the skylights (in the air)
      r.fx.style({ blend: 'add', z: 0.6, lit: false });
      const dark = v === 'lightsout' ? ease(t, 2.2, 4) : v === 'closed' ? 0 : 0.3;
      for (let i = 0; i < (WIDE ? 5 : 3); i++) {
        const x0 = px(14) + i * px(92) + px(32);
        r.fx.band(x0, px(30), x0 + px(40), FLOOR, px(40), px(70), v === 'closed' ? 0xdfe4ea : 0x6c88b8, 0.05 + 0.08 * dark);
      }
      if (v === 'lightsout' || v === 'closed') r.addLight({ x: W / 2, y: FLOOR - px(10), color: v === 'closed' ? [0.7, 0.72, 0.78] : COL.moon, intensity: v === 'closed' ? 1.2 : 0.5 * dark, radius: px(260), kind: 'plain', soft: true, aspect: 0.5 });
      if (v === 'walk') {
        // the guard walks the floor, a torch beam low before him; a gate slides shut at the end
        const gx = Math.round(-px(20) + t * px(30));
        const p = G.pose; p.legs = 'walk'; p.stride = cycle(t, 1.1, 1); p.hands[0] = 12; p.hands[1] = 22; p.hands[2] = NaN; p.hands[3] = NaN; p.turn = 1;
        G.build(); G.draw(r, gx, FLOOR + px(10));
        const hx = gx + px(12), hy = FLOOR + px(10) - px(22);
        b.style(ST.actor); b.rect(hx - 1, hy - 1, px(6), 3, STONE[3]);
        r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.band(hx + px(5), hy, hx + px(90), hy + px(26), 3, px(30), 0xfff0c8, 0.13);
        r.addLight({ x: hx + px(50), y: hy + px(14), color: COL.torch, intensity: 1.2, radius: px(60), kind: 'plain' });
        // a cell door on tier 1 rolls shut at t ≈ 7.5 (slides over the cell beside it)
        const shut = ease(t, 7.3, 7.8), dx = Math.round((1 - shut) * px(40));
        b.style(ST.front); for (let i = 0; i < 6; i++) b.rect(px(150) + dx + i * px(7), tiers[0] + px(2), 2, TIER - px(8), NAVY[4]);
        b.rect(px(150) + dx, tiers[0] + px(2), px(38), 2, NAVY[4]);
        if (t > 7.8 && t < 8.1) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.rect(px(150), tiers[0] + px(10), 2, TIER - px(20), 0xffffff, 0.4); }
      }
      if (DBG < 2) return;
      if (v === 'music') {
        // tier 1, a cell to the left: Morris plays the accordion; the next cell: a brother digs at the vent
        const cx1 = px(4) + 1 * (CELLW + px(4)), cx2 = px(4) + 2 * (CELLW + px(4)), fy = tiers[0] + TIER - px(4);
        const p = M.pose; p.legs = 'sit'; p.seat = px(14); p.turn = 1; p.bow = 0.05 + 0.04 * Math.sin(t * 3);
        const sq = Math.round(Math.sin(t * 3) * 3);
        p.hands[0] = 12 + sq; p.hands[1] = 18; p.hands[2] = 2 - sq; p.hands[3] = 18;
        M.build(); if (DBG < 3) return; M.draw(r, cx1 + px(16), fy, ZI - 0.03); if (DBG < 4) return;
        b.styleZ ? 0 : 0;
        b.style(ST.prop); // accordion between the hands (drawn at the cell's depth band)
        const ax = cx1 + px(16) + 4, ay = fy - px(26);
        for (let i = 0; i < 5 + sq; i++) b.rect(ax + i * 2, ay, 1, px(9), i % 2 ? RED[2] : RED[3]);
        b.rect(ax - 3, ay - 1, 3, px(10), WOOD[4]); b.rect(ax + 10 + sq * 2, ay - 1, 3, px(10), WOOD[4]);
        // notes rising out through the bars
        r.fx.style({ blend: 'add', z: 0, lit: false });
        for (let i = 0; i < 6; i++) {
          const k = ((t * 0.35 + i / 6) % 1), nx = cx1 + px(20) + Math.round(Math.sin(k * 9 + i) * px(14)) + Math.round(k * px(40)), ny = fy - px(30) - Math.round(k * px(120));
          const a = 0.7 * (1 - k);
          r.fx.rect(nx, ny, 3, 2, 0xffe2a0, a); r.fx.rect(nx + 2, ny - 5, 1, 5, 0xffe2a0, a);
        }
        keyLoopAt(DIG, cycle(t, 0.8, 1), K);
        const q = A.pose; q.legs = 'kneel'; q.turn = 1; q.bow = K[4]; q.hands[0] = K[0]; q.hands[1] = K[1]; q.hands[2] = K[2]; q.hands[3] = K[3];
        A.build(); A.draw(r, cx2 + px(26), fy, ZI - 0.03);
        r.fx.style({ blend: 'add', z: 0, lit: false });
        if (K[0] > 16) r.fx.rect(cx2 + px(44), fy - px(10), 2, 2, 0xd8d0c0, 0.6);
        r.addLight({ x: cx1 + px(30), y: fy - px(40), color: COL.lamp, intensity: 0.8, radius: px(60), kind: 'plain', soft: true });
      }
      if (v === 'siren') {
        // a red beacon turns on the high wall; guards run with torches
        const ph = t * 4.2, lx = W / 2, ly = tiers[2] - px(30);
        b.style(ST.glow); b.rect(lx - 3, ly - 3, 6, 5, RED[4]);
        const s = Math.sin(ph);
        r.addLight({ x: lx + s * px(120), y: FLOOR - px(80), color: COL.red, intensity: 2.2, radius: px(180), kind: 'plain', soft: true, aspect: 1.4, gi: 0.2 });
        r.fx.style({ blend: 'add', z: 0, lit: false });
        r.fx.band(lx, ly, lx + s * px(160), ly + Math.abs(Math.cos(ph)) * px(140) + px(40), 4, px(60), 0xff3020, 0.18);
        r.fx.style({ blend: 'alpha', z: 0, lit: false }); r.fx.rect(0, 0, W, H, 0x600000, Math.sin(ph * 2) > 0.3 ? 0.12 : 0.0);
        [[G, 0.3, 1], [G2, 1.6, -1]].forEach(([R, off, dir], i) => {
          const gx = dir > 0 ? Math.round(-px(30) + (t + off) * px(70)) : Math.round(W + px(30) - (t + off) * px(62));
          const p = R.pose; p.legs = 'walk'; p.stride = cycle(t + off, 0.55, 1); p.lean = 0.12 * dir; p.turn = dir; p.hands.fill(NaN); p.swing = 0.8;
          R.build(); R.draw(r, gx, FLOOR + px(12 + i * 8));
        });
      }
      if (v === 'closed') {
        // dust in the light
        r.fx.style({ blend: 'add', z: 0, lit: false });
        for (let i = 0; i < 40; i++) {
          const x = Math.round((hash1(i, 3) * W + t * 3 * (hash1(i, 4) - 0.5)) % W), y = Math.round((hash1(i, 5) * H * 0.8 + t * 4) % (H * 0.85));
          r.fx.rect(x, y, 1, 1, 0xfff2dc, 0.5);
        }
      }
      fades(r, t, DUR, 0.1, 0.1);
    },
  };
}
