// @ts-check
// Inside one cell, side-on and close: back wall, cot, pillow, sink, shelf, the barred door on the right.
// Variants: reveal (morning: the guard leans over a sleeper that is a dummy), bed (night: a dummy head is laid on
// the pillow, blanket pulled to the shoulders), roll (the guard touches it, the head rolls to the floor),
// calendar (night, June 1962 on the wall), music (Morris plays the accordion), dawn (empty: the vent hole glows).
import {
  bakeScene, keyLight, mergeEnv, shapeRect, shapeEllipse, shapeEdge, formFlat, formBevel, formRound, formPlane,
  paintSurface, patternOf, bakeOcclusion, Z, hash1, cycle, FONT_BOLD, FONT_UI, scaleFont, stampText,
} from '../engine/pixelcore.js';
import { W, H, S, px, NIGHT, STONE, MOSS, WARM, DENIM, NAVY, RED, WOOD, SKIN, HAIR, PAPER, RUBBER, COL, palette, fades, DUR, ST, ease, lerp, concrete, paintBars, prisoner, guard } from '../kit.js';

const FL = Math.round(H * 0.82);
const COT = { x: Math.round(W * 0.05), w: Math.round(W * 0.56), y: Math.round(H * 0.69), h: px(12) };
const PILLOW = { x: COT.x + px(4), y: COT.y - px(9), w: px(30), h: px(10) };
const HEAD = { x: PILLOW.x + px(16), y: PILLOW.y - px(4) };
const VENT = { x: Math.round(W * 0.68), y: Math.round(H * 0.64), w: px(40), h: px(30) };
const DOOR = Math.round(W * 0.9);

/** a sleeping head (real or dummy, the same at a glance) @param {any} b */
function drawHead(b, x, y, rot = 0, eyes = true) {
  b.style(ST.frontRound);
  const r = px(11);
  b.ellipse(x, y, r, Math.round(r * 0.9), rot, SKIN[3]);
  b.style(ST.front);
  b.ellipse(x + Math.round(Math.sin(rot) * 3), y - Math.round(r * 0.45), r, Math.round(r * 0.55), rot, HAIR[2]);   // hair cap
  b.rect(x - Math.round(r * 0.9) + Math.round(rot * 6), y - 2, 3, 4, HAIR[1]);
  if (eyes) { b.rect(x + Math.round(r * 0.35), y + 1, 3, 1, SKIN[1]); b.rect(x + Math.round(r * 0.85), y + 2, 2, 3, SKIN[2]); }
}

export function make(app, v = 'reveal') {
  const morning = v === 'reveal' || v === 'roll';
  const dawn = v === 'dawn';
  palette('cell', { lights: [COL.lamp.map((c) => c * 1.6), (morning ? [0.75, 0.8, 0.9] : COL.moon).map((c) => c * 1.2), COL.sun.map((c) => c * 1.6)], fill: [0.06, 0.06, 0.08] });
  const baked = bakeScene({ seed: 31, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: Z.SURFACE, parallax: 1, finish: true }], stages: [
    { name: 'room', paint(ctx) {
      const L = ctx.layers.surface;
      paintSurface(L, shapeRect(0, 0, W, FL), formFlat(), { ramp: STONE, body: 8, pattern: patternOf('courses', { cell: [px(52), px(20)], jitter: 0.15, seed: 4 }), wear: 0.5, vary: 0.3, occ: 0, seed: 4 }, { z: Z.WALL });
      // salt bloom at the wall's foot
      paintSurface(L, shapeEdge(shapeRect(0, FL - px(40), W, px(40)), { kind: 'scallop', sides: 'top', amp: px(16), cell: px(30), seed: 3 }), formFlat(), { ramp: MOSS, body: 4, pattern: patternOf('streaks', { along: 'v', seed: 3 }), wear: 0.4, occ: 0, seed: 3 }, { z: Z.WALL - 0.004 });
      const fl = shapeRect(0, FL, W, H - FL);
      paintSurface(L, fl, formPlane({ origin: [W / 2, H], horizon: FL - px(60), pitch: 70 }), { ramp: STONE, body: 5, pattern: patternOf('grain', { cell: [px(30), px(6)], seed: 2 }), occ: 255, seed: 2 }, { z: Z.SURFACE });
      // vent grille (or, at dawn, the hole they dug)
      const V = shapeRect(VENT.x, VENT.y, VENT.w, VENT.h);
      if (dawn) { L.brush({ z: Z.WALL + 0.02, occ: 0, emis: 200 }); L.rect(VENT.x + 2, VENT.y + 2, VENT.w - 4, VENT.h - 4, WARM[6]); L.brush({ emis: 0 }); }
      else {
        paintSurface(L, V, formBevel(V, { width: 2, profile: 'groove' }), { ramp: STONE, body: 4, seed: 6 }, { z: Z.WALL - 0.01 });
        L.brush({ z: Z.WALL - 0.015, occ: 0 });
        for (let i = 0; i < 6; i++) L.rect(VENT.x + 3, VENT.y + 3 + i * Math.round((VENT.h - 6) / 6), VENT.w - 6, 2, STONE[2]);
      }
      // sink and shelf
      const sk = shapeRect(Math.round(W * 0.72), Math.round(H * 0.5), px(34), px(14));
      paintSurface(L, sk, formRound({ of: 'cylinderX', box: [sk.x, sk.y, sk.w, sk.h] }), { ramp: STONE, body: 13, occ: 0, seed: 5, light: { gloss: 0.5 } }, { z: Z.PROP });
      const sh = shapeRect(Math.round(W * 0.55), Math.round(H * 0.28), px(90), px(5));
      paintSurface(L, sh, formBevel(sh, { width: 1 }), { ramp: WOOD, body: 3, occ: 0, seed: 7 }, { z: Z.PROP });
      L.brush({ z: Z.PROP - 0.01, occ: 0 });
      for (let i = 0; i < 4; i++) L.rect(Math.round(W * 0.57) + i * px(8), Math.round(H * 0.28) - px(16 + (i % 2) * 3), px(6), px(16 + (i % 2) * 3), [RED[2], DENIM[2], WOOD[4], PAPER[2]][i]);
      L.rect(Math.round(W * 0.82), Math.round(H * 0.28) - px(9), px(9), px(9), STONE[11]);
      // the cot: frame, mattress, pillow
      const C = shapeRect(COT.x, COT.y, COT.w, COT.h);
      paintSurface(L, C, formBevel(C, { width: 3, profile: 'round' }), { ramp: STONE, body: 10, pattern: patternOf('boards', { along: 'u', cell: px(8), seed: 8 }), occ: 0, seed: 8 }, { z: Z.PROP });
      L.brush({ z: Z.PROP + 0.01, occ: 0 }); L.rect(COT.x + px(4), COT.y + COT.h, 3, FL - COT.y - COT.h, NAVY[3]); L.rect(COT.x + COT.w - px(7), COT.y + COT.h, 3, FL - COT.y - COT.h, NAVY[3]);
      const P = shapeEllipse(PILLOW.x + PILLOW.w / 2, PILLOW.y + PILLOW.h / 2, PILLOW.w / 2, PILLOW.h / 2);
      paintSurface(L, P, formRound({ of: 'sphere', box: [PILLOW.x, PILLOW.y, PILLOW.w, PILLOW.h] }), { ramp: PAPER, body: 3, occ: 0, seed: 9 }, { z: Z.PROP - 0.02 });
      // the door: bars on the right edge, nearest
      paintBars(L, DOOR, 0, W - DOOR + 4, FL + px(6), px(12), Z.FRONT, 12, NAVY, 3);
      if (v === 'calendar') {
        const cs = shapeRect(Math.round(W * 0.24), Math.round(H * 0.3), px(62), px(76));
        paintSurface(L, cs, formBevel(cs, { width: 1 }), { ramp: PAPER, body: 4, occ: 0, seed: 10 }, { z: Z.WALL - 0.02 });
        L.brush({ z: Z.WALL - 0.025, occ: 0 });
        L.brush({ z: Z.WALL - 0.026, occ: 0 }); stampText(L, 'JUNE', Math.round(W * 0.24) + px(31), Math.round(H * 0.3) + px(4), { color: PAPER[0], font: FONT_BOLD, align: 'center' });
        stampText(L, '1962', Math.round(W * 0.24) + px(31), Math.round(H * 0.3) + px(16), { color: RED[2], font: FONT_UI, align: 'center' });
        L.brush({ z: Z.WALL - 0.025, occ: 0 });
        for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) L.rect(Math.round(W * 0.24) + px(5) + c * px(7.5), Math.round(H * 0.3) + px(38) + r * px(7), px(4), px(4), PAPER[1]);
      }
      bakeOcclusion(L);
    } },
  ] });
  const env = mergeEnv({
    palette: 'cell',
    sky: { top: [0.01, 0.012, 0.02], bottom: [0.02, 0.025, 0.04] },
    ambient: morning ? { near: [0.2, 0.21, 0.24], far: [0.2, 0.21, 0.24] } : dawn ? { near: [0.12, 0.1, 0.09], far: [0.12, 0.1, 0.09] } : { near: [0.05, 0.05, 0.075], far: [0.05, 0.05, 0.075] },
    sun: { color: morning ? [0.8, 0.84, 0.95] : [0.5, 0.6, 0.9], intensity: morning ? 0.8 : 0.45 },
    gi: { sky: [0, 0, 0], emissiveGain: 2.6 },
    bloom: { threshold: 0.85, intensity: 1.5, radius: S.len(10), halo: 0.12, quant: 0.05 },
    grade: { dither: 0.05 }, toe: [0.014, 0.014, 0.02, 5], litClamp: 0.75, emissiveGain: 0.7,
  }, keyLight({ azimuth: 30, elevation: 40 }));
  const G = guard(104, 'guard'), M = prisoner(100, 0, 'morris');
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch;
      // the corridor light through the bars, striped over the floor and wall
      r.fx.style({ blend: 'add', z: 0.5, lit: false });
      const cc = morning ? 0xc8d4e8 : dawn ? 0xffc890 : 0xffd090;
      for (let i = 0; i < 6; i++) r.fx.band(W, px(40), Math.round(W * 0.25) + i * px(14), FL + px(30), px(8), px(10), cc, morning ? 0.03 : 0.025);
      r.addLight({ x: W + px(40), y: Math.round(H * 0.45), color: morning ? [0.8, 0.84, 0.95] : COL.lamp, intensity: morning ? 1.6 : 1.0, radius: px(260), kind: 'plain', soft: true, aspect: 1.4 });
      // the bulb: lit at music, off otherwise
      b.style(ST.prop); b.line(Math.round(W * 0.4), 0, Math.round(W * 0.4), px(24), 1, STONE[2]);
      b.style(v === 'music' ? ST.glow : ST.prop); b.circle(Math.round(W * 0.4), px(28), 3, v === 'music' ? WARM[7] : STONE[6]);
      if (v === 'music') r.addLight({ x: Math.round(W * 0.4), y: -px(20), color: COL.lamp, intensity: 1.6, radius: px(420), kind: 'plain', soft: true });
        r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.glow(Math.round(W * 0.4), px(28), px(10), 0xffd890, 0.6);

      // the blanket over the body (or the dummy's bundle), drawn per frame so it can be pulled
      const blanket = (top, x1) => {
        b.style(ST.frontRound);
        b.ellipse(Math.round((PILLOW.x + PILLOW.w + x1) / 2), COT.y - px(4), Math.round((x1 - PILLOW.x - PILLOW.w) / 2) + px(8), top, 0, NAVY[3]);
        b.style(ST.front); b.rect(PILLOW.x + PILLOW.w - px(2), COT.y - px(3), x1 - PILLOW.x - PILLOW.w + px(6), px(5), NAVY[3]);
        b.rect(PILLOW.x + PILLOW.w - px(2), COT.y - px(4), x1 - PILLOW.x - PILLOW.w, 1, NAVY[4]);
      };
      const bedX1 = COT.x + COT.w - px(6);
      if (v === 'reveal' || v === 'roll' || v === 'bed' || v === 'calendar') {
        let hx = HEAD.x, hy = HEAD.y, rot = 0, show = true;
        if (v === 'bed') { const k = ease(t, 0.5, 2.2); hx = Math.round(lerp(HEAD.x + px(70), HEAD.x, k)); hy = Math.round(lerp(HEAD.y - px(70), HEAD.y, k)); }
        if (v === 'roll') {
          const k = ease(t, 2.6, 3.6), f = Math.max(0, t - 3.6);
          if (t > 2.6) { rot = (t - 2.6) * 5; hx = Math.round(HEAD.x - k * px(24)); hy = Math.round(HEAD.y + k * px(6)); }
          if (t > 3.6) { const fall = Math.min(1, f / 0.45); hy = Math.round(HEAD.y + px(6) + fall * fall * (FL + px(18) - HEAD.y - px(6))); hx = Math.round(HEAD.x - px(24) - fall * px(10));
            if (fall >= 1) { const roll = Math.min(1, (f - 0.45) / 1.8); const ek = 1 - (1 - roll) ** 3; hx = Math.round(HEAD.x - px(34) + ek * px(150)); rot = 6 + ek * 9; hy += Math.round(Math.abs(Math.sin(ek * 9)) * (1 - ek) * px(8)) * -1; } }
        }
        const pull = v === 'bed' ? ease(t, 2.6, 4.2) : 1;
        if (show) drawHead(b, hx, hy, rot, v !== 'roll' || t < 2.6);
        blanket(px(10), Math.round(lerp(PILLOW.x + PILLOW.w + px(30), bedX1, pull)));
        if (v === 'bed') {                                         // the man laying it down, then drawing the blanket
          const p = M.pose; p.legs = 'stand'; p.turn = -1; p.bow = 0.45 + 0.1 * Math.sin(t * 2);
          const hk = ease(t, 0.5, 2.2), pk = ease(t, 2.6, 4.2);
          p.hands[0] = t < 2.4 ? lerp(px(70), px(80), hk) : lerp(px(30), px(70), pk); p.hands[1] = t < 2.4 ? lerp(px(80), px(46), hk) : px(44);
          p.hands[2] = p.hands[0] - px(6); p.hands[3] = p.hands[1];
          M.build(); M.draw(r, Math.round(W * 0.78), FL + px(16));
        }
        if (v === 'reveal' || v === 'roll') {                       // the guard comes in and bends over
          const gx = Math.round(lerp(W + px(40), Math.round(W * 0.66), ease(t, 0, v === 'roll' ? 1.6 : 2.6)));
          const p = G.pose, walking = (v === 'roll' ? t < 1.6 : t < 2.6);
          p.legs = walking ? 'walk' : 'stand'; p.stride = cycle(t, 1, 1); p.turn = -1;
          const reach = v === 'roll' ? ease(t, 1.8, 2.6) * (1 - ease(t, 4, 5)) : ease(t, 3, 4.4);
          p.bow = 0.15 + reach * 0.5;
          p.hands[0] = lerp(NaN, px(110), 1) * reach + (1 - reach) * px(14); p.hands[1] = lerp(px(50), px(52), reach);
          p.hands[2] = px(16); p.hands[3] = px(50);
          if (v === 'reveal' && t > 6.4) { p.bow = 0.0; p.lean = -0.08; p.hands[0] = px(12); }       // he starts back
          G.build(); G.draw(r, gx, FL + px(18));
          // his torch on the face
          const tx = gx - px(26), ty = FL - px(60);
          r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.band(tx, ty, HEAD.x, HEAD.y, 2, px(18), 0xfff0c8, 0.05 + 0.06 * reach);
        }
        if (v === 'calendar') {
          // the circled day, a red ring that draws itself, over the page; the bars' moonlight
          r.fx.style({ blend: 'alpha', z: 0, lit: true });
          const k = ease(t, 0.8, 2.0), cx = Math.round(W * 0.24) + px(5) + 3 * px(7.5) + px(2), cy = Math.round(H * 0.3) + px(38) + 1 * px(7) + px(2);
          r.fx.ring(cx, cy, px(6), 2, RED[2], k > 0 ? 0.9 : 0);
        }
      }
      if (v === 'music') {
        const p = M.pose; p.legs = 'sit'; p.seat = FL - COT.y + px(2); p.turn = 1; p.bow = 0.08 + 0.05 * Math.sin(t * 3); p.blink = 1; p.nod = 0.15 + 0.06 * Math.sin(t * 1.5);
        const sq = Math.round(Math.sin(t * 3) * px(6));
        p.hands[0] = px(30) + sq; p.hands[1] = px(50); p.hands[2] = px(4) - sq; p.hands[3] = px(50);
        const mx = Math.round(W * 0.36);
        M.build(); M.draw(r, mx, FL);
        b.style(ST.front);
        const ax = mx + px(4) - sq, aw = px(26) + sq * 2, ay = COT.y - px(48);
        for (let i = 0; i < aw; i += 3) b.rect(ax + i, ay + 2, 2, px(22) - 4, (i / 3) % 2 ? RED[2] : RED[3]);
        b.rect(ax - px(6), ay, px(6), px(22), WOOD[4]); b.rect(ax + aw, ay, px(6), px(22), WOOD[4]);
        for (let i = 0; i < 4; i++) b.rect(ax - px(5), ay + 2 + i * px(5), 2, 2, STONE[13]);
        r.fx.style({ blend: 'add', z: 0, lit: false });
        for (let i = 0; i < 7; i++) {
          const k = ((t * 0.3 + i / 7) % 1), nx = mx + px(20) + Math.round(Math.sin(k * 7 + i) * px(20)) + Math.round(k * px(60)), ny = ay - Math.round(k * px(200));
          const a = 0.8 * (1 - k);
          r.fx.rect(nx, ny, 4, 3, 0xffe2a0, a); r.fx.rect(nx + 3, ny - 8, 1, 8, 0xffe2a0, a); if (i % 2) r.fx.rect(nx + 3, ny - 8, 4, 1, 0xffe2a0, a);
        }
      }
      if (dawn) {
        // the dug-out hole pours light; motes turn in it
        r.addLight({ x: VENT.x + VENT.w / 2, y: VENT.y + VENT.h / 2, color: COL.sun, intensity: 2.4, radius: px(240), kind: 'plain', soft: true });
        r.fx.style({ blend: 'add', z: 0, lit: false });
        r.fx.band(VENT.x + VENT.w / 2, VENT.y + VENT.h / 2, VENT.x - px(170), VENT.y + px(70), VENT.h - 4, px(110), 0xffd8a0, 0.06 + 0.04 * ease(t, 0, 6));
        for (let i = 0; i < 30; i++) {
          const x = VENT.x - Math.round(((hash1(i, 2) + t * 0.03 * (1 + hash1(i, 3))) % 1) * px(130)), y = VENT.y + Math.round(hash1(i, 4) * px(120)) + Math.round(Math.sin(t + i) * 4);
          r.fx.rect(x, y, 1, 1, 0xfff0d0, 0.6);
        }
        blanket(px(4), PILLOW.x + PILLOW.w + px(20));
        // slow white-out at the end
        const wk = ease(t, DUR - 4, DUR - 1.2);
        if (wk > 0) { r.fx.style({ blend: 'alpha', z: 0, lit: false }); r.fx.rect(0, 0, W, H, 0xfff4e0, Math.round(wk * 8) / 8 * 0.85); }
      }
      fades(r, t, DUR, 0.1, dawn ? 1.2 : 0.1);
    },
  };
}
