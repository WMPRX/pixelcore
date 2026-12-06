// @ts-check
// Faces. Variants: morris (mugshot, IQ 133), anglins (the brothers' mugshots), farm (Brazil, 1975: two men in
// sunglasses, smiling, on a farm), scan (the same photo under face analysis), flowers (a porch, Mother's Day).
import {
  bakeScene, keyLight, mergeEnv, shapeRect, shapePoly, shapeFn, formFlat, formBevel, formRound, formPlane, formRelief,
  paintSurface, patternOf, bakeOcclusion, Z, hash1, cycle, FONT_BOLD, FONT_UI, stampText, scaleFont, VIEWS, valueNoise,
} from '../engine/pixelcore.js';
import { W, H, WIDE, S, px, NIGHT, STONE, MOSS, WARM, DENIM, NAVY, WOOD, SKIN, HAIR, PAPER, RUBBER, RED, LEAF, SUN, FLOWER, COL, palette, fades, DUR, ST, ease, lerp, prisoner } from '../kit.js';

const OUT = new Float64Array(2);
const fq = (n) => Math.round(px(n) * 2);
/** big front-view face marks for the mugshots */
function face(b, R, x, y, blink) {
  R.at(R.J.headU, R.J.headV, OUT);
  const ex = x + Math.round(OUT[0]), ey = y + Math.round(OUT[1]), hr = Math.round(R.J.headR);
  b.style(ST.front);
  const e = Math.max(2, Math.round(hr * 0.16));
  for (const s of [-1, 1]) {
    const cx = ex + s * Math.round(hr * 0.38);
    b.rect(cx - e, ey - Math.round(hr * 0.28), e * 2 + 1, 2, HAIR[1]);
    if (blink) b.rect(cx - e, ey - Math.round(hr * 0.05), e * 2, 1, SKIN[1]);
    else { b.rect(cx - e, ey - Math.round(hr * 0.1), e * 2, e, PAPER[3]); b.rect(cx - Math.round(e / 2), ey - Math.round(hr * 0.1), e, e, HAIR[0]); }
  }
  b.rect(ex - Math.round(e / 2), ey, e, Math.round(hr * 0.3), SKIN[2]);
  b.rect(ex - Math.round(hr * 0.28), ey + Math.round(hr * 0.45), Math.round(hr * 0.56), 2, SKIN[1]);
}
const PH = { x: px(16), y: px(40), w: W - px(32), h: Math.round(H * 0.62) };   // the photo's picture area (farm, scan)

export function make(app, v = 'morris') {
  const mug = v === 'morris' || v === 'anglins', photo = v === 'farm' || v === 'scan';
  palette('por', { lights: [COL.sun.map((c) => c * 1.6), [1.4, 1.4, 1.45]], fill: [0.12, 0.12, 0.14] });
  const big = mug ? (v === 'morris' ? 330 : 260) : 130;
  const men = [prisoner(big, 0, 'a'), prisoner(big, 1, 'b'), prisoner(big, 2, 'c')];
  const old = photo ? [prisoner(big, 1, 'j'), prisoner(big, 2, 'c')] : [];
  const baked = bakeScene({ seed: 61, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: Z.SURFACE, parallax: 1, finish: true }], stages: [
    { name: 'set', paint(ctx) {
      const L = ctx.layers.surface;
      if (mug) {
        paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: STONE, body: 12, pattern: patternOf('panels', { cell: [px(200), px(30)], seed: 2 }), wear: 0.2, occ: 0, seed: 2 }, { z: Z.WALL });
        L.brush({ z: Z.WALL - 0.005, occ: 0 });
        for (let i = 0; i < 9; i++) { const y = px(30) + i * px(36); L.rect(0, y, W, 2, STONE[5]); }
        const plates = v === 'morris' ? [[W / 2, 'FRANK MORRIS', 'AZ-1441']] : [[W * 0.27, 'J. ANGLIN', 'AZ-1476'], [W * 0.73, 'C. ANGLIN', 'AZ-1485']];
        for (const [cx, n1, n2] of plates) {
          const pw = v === 'morris' ? px(130) : px(100), py = Math.round(H * 0.7);
          const s = shapeRect(Math.round(cx - pw / 2), py, pw, px(46));
          paintSurface(L, s, formBevel(s, { width: 2 }), { ramp: NAVY, body: 1, occ: 0, seed: 3 }, { z: Z.FRONT });
          L.brush({ z: Z.FRONT - 0.005, occ: 0 });
          stampText(L, n1, Math.round(cx), py + px(8), { color: STONE[14], font: FONT_BOLD, align: 'center' });
          stampText(L, n2, Math.round(cx), py + px(24), { color: STONE[14], font: v === 'morris' ? scaleFont(FONT_BOLD, 2) : FONT_BOLD, align: 'center' });
        }
        if (v === 'morris') { L.brush({ z: Z.FRONT - 0.005, occ: 0 }); stampText(L, 'IQ 133', W - px(14), px(52), { color: RED[2], font: scaleFont(FONT_BOLD, 3), align: 'right' }); }
      }
      if (v === 'flowers') {
        paintSurface(L, shapeRect(0, 0, W, Math.round(H * 0.8)), formFlat(), { ramp: WOOD, body: 4, pattern: patternOf('boards', { along: 'u', cell: px(14), seed: 2 }), wear: 0.3, occ: 0, seed: 2 }, { z: Z.WALL });
        const DW = WIDE ? 104 : Math.round(W * 0.5), DX = Math.round(W / 2 - DW / 2);
        const d = shapeRect(DX, px(40), DW, Math.round(H * 0.8) - px(40));
        paintSurface(L, d, formBevel(d, { width: 4 }), { ramp: STONE, body: 11, pattern: patternOf('panels', { cell: [px(50), px(90)], seed: 3 }), occ: 0, seed: 3 }, { z: Z.WALL - 0.01 });
        L.brush({ z: Z.WALL - 0.02, occ: 0 }); L.rect(DX + Math.round(DW * 0.82), Math.round(H * 0.48), px(8), px(8), WARM[4]);
        const fl = shapeRect(0, Math.round(H * 0.8), W, H);
        paintSurface(L, fl, formPlane({ origin: [W / 2, H], horizon: Math.round(H * 0.6), pitch: 70 }), { ramp: WOOD, body: 3, pattern: patternOf('boards', { along: 'u', cell: px(20), seed: 4 }), occ: 255, seed: 4 }, { z: Z.SURFACE });
        const mat = shapeRect(DX - Math.round(DW * 0.06), Math.round(H * 0.82), Math.round(DW * 1.12), px(30));
        paintSurface(L, mat, formFlat(), { ramp: RED, body: 1, pattern: patternOf('weave', { cell: px(4), seed: 5 }), occ: 0, seed: 5 }, { z: Z.SURFACE - 0.01 });
        // potted plants either side
        for (const x of WIDE ? [DX - px(40), DX + DW + px(40)] : [px(34), W - px(34)]) {
          paintSurface(L, shapeRect(x - px(16), Math.round(H * 0.72), px(32), px(36)), formRound({ of: 'cylinder', box: [x - px(16), Math.round(H * 0.72), px(32), px(36)] }), { ramp: WOOD, body: 4, occ: 0, seed: 7 }, { z: Z.PROP });
          for (let i = 0; i < 9; i++) { L.brush({ z: Z.PROP - 0.01, occ: 0 }); L.ellipse(x + Math.round((hash1(i, x) - 0.5) * px(40)), Math.round(H * 0.72) - px(10) - Math.round(hash1(i, 2) * px(40)), px(9), px(5), LEAF[2 + (i % 3)]); }
        }
      }
      if (photo) {
        // the table the photo lies on, the white border, then the picture: sky, field, farmhouse, a palm
        paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: WOOD, body: 2, pattern: patternOf('boards', { along: 'u', cell: px(30), seed: 1 }), occ: 0, seed: 1 }, { z: Z.WALL + 0.02 });
        L.brush({ z: Z.WALL, occ: 0, mat: { unlit: true } }); L.rect(PH.x - px(8), PH.y - px(8), PH.w + px(16), PH.h + px(60), PAPER[3]);
        for (let y = PH.y; y < PH.y + PH.h; y++) for (let x = PH.x; x < PH.x + PH.w; x++) {
          const k = (y - PH.y) / PH.h, d = ((x * 5 + y * 3) % 4) / 4 - 0.375;
          L.put(x, y, k < 0.45 ? SUN[Math.min(6, Math.max(2, Math.round(6 - k * 6 + d)))] : LEAF[Math.max(1, Math.min(6, Math.round(3 + (k - 0.45) * 4 + d + (valueNoise(x * 0.1, y * 0.3, 2) > 0.6 ? 1 : 0))))]);
        }
        stampText(L, 'BRAZIL 1975', W / 2, PH.y + PH.h + px(30), { color: PAPER[1], font: FONT_BOLD, align: 'center' });
        L.brush({ mat: null });
        // farmhouse (in the photo, still lit by the engine so the men match it)
        const hx = PH.x + Math.round(PH.w * 0.52), hy = PH.y + Math.round(PH.h * 0.3), hw = Math.round(PH.w * 0.42), hh = Math.round(PH.h * 0.18);
        paintSurface(L, shapeRect(hx, hy, hw, hh), formFlat(), { ramp: PAPER, body: 3, pattern: patternOf('boards', { along: 'v', cell: px(6), seed: 3 }), occ: 0, seed: 3 }, { z: Z.WALL - 0.01 });
        paintSurface(L, shapePoly([hx - px(6), hy, hx + hw + px(6), hy, hx + hw - px(10), hy - px(18), hx + px(10), hy - px(18)]), formPlane({ origin: [hx, hy], pitch: 40 }), { ramp: RED, body: 2, pattern: patternOf('tiles', { cell: px(5), seed: 4 }), occ: 0, seed: 4 }, { z: Z.WALL - 0.01 });
        L.brush({ z: Z.WALL - 0.012, occ: 0 }); L.rect(hx + px(14), hy + px(8), px(10), px(10), WOOD[1]); L.rect(hx + hw - px(30), hy + px(8), px(10), px(18), WOOD[1]);
        // a palm on the left of the picture
        const px0 = PH.x + px(26), py0 = PH.y + Math.round(PH.h * 0.55);
        L.brush({ z: Z.WALL - 0.015, occ: 0 }); for (let i = 0; i < px(90); i++) L.rect(px0 + Math.round(Math.sin(i / px(40)) * px(6)), py0 - i, px(4), 1, WOOD[3]);
        for (let a = 0; a < 7; a++) { const ang = -Math.PI + (a / 6) * Math.PI, tx = px0 + Math.round(Math.sin(px(90) / px(40)) * px(6)), tyy = py0 - px(90); for (let i = 0; i < px(36); i++) L.rect(tx + Math.round(Math.cos(ang) * i), tyy + Math.round(Math.sin(ang) * i * 0.5 + (i * i) / px(60)), 2, 2, LEAF[3 - (i % 2)]); }
      }
      bakeOcclusion(L);
    } },
  ] });
  const env = mergeEnv({
    palette: 'por',
    ambient: { near: [0.28, 0.28, 0.3], far: [0.3, 0.3, 0.32] },
    sun: { color: photo ? [1, 0.92, 0.78] : [0.95, 0.95, 1], intensity: 1.1 },
    gi: { sky: [0.1, 0.1, 0.11], emissiveGain: 2 },
    bloom: { threshold: 0.9, intensity: 1.2, radius: S.len(8), halo: 0.1, quant: 0.05 },
    grade: { dither: 0.04 }, toe: [0.02, 0.02, 0.025, 5], litClamp: 1.0, emissiveGain: 0.6,
  }, keyLight({ azimuth: 120, elevation: 45 }));
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch;
      if (mug) {
        const list = v === 'morris' ? [[men[0], W / 2]] : [[men[1], W * 0.27], [men[2], W * 0.73]];
        for (const [R, x] of list) {
          const p = R.pose; p.yaw = VIEWS.front; p.legs = 'stand'; p.hands.fill(NaN); p.breath = Math.round(Math.sin(t * 1.4)); p.blink = (t % 3.1) < 0.12 ? 1 : 0;
          R.build(); const fy = Math.round(H * 0.7) + Math.round(big * 0.6); R.draw(r, Math.round(x), fy);
          face(b, R, Math.round(x), fy, p.blink);
        }
        // the camera flash
        const fl = t < 0.35 ? 1 - t / 0.35 : 0;
        if (fl > 0) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.rect(0, 0, W, H, 0xffffff, Math.round(fl * 6) / 6 * 0.8); }
        if (v === 'morris' && t < 2.2) { b.style(ST.front); b.rect(W - px(WIDE ? 160 : 124), px(44), px(WIDE ? 152 : 116), px(34), STONE[12]); }   // IQ 133 appears at 2.2 s
        else if (v === 'morris' && t < 2.5) { r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.rect(W - px(WIDE ? 160 : 124), px(44), px(WIDE ? 152 : 116), px(34), 0xffffff, 0.4); }
      }
      if (photo) {
        // two men in sunglasses, smiling, cut off at the photo's edge (drawn inside it)
        old.forEach((R, i) => {
          const p = R.pose; p.yaw = VIEWS.front; p.legs = 'stand'; p.hands.fill(NaN); p.blink = 0; p.breath = 0;
          R.build();
          const x = PH.x + Math.round(PH.w * (0.32 + i * 0.36)), y = PH.y + PH.h + Math.round(big * 0.2);
          R.draw(r, x, y);
          R.at(R.J.headU, R.J.headV, OUT);
          const ex = x + Math.round(OUT[0]), ey = y + Math.round(OUT[1]), hr = Math.round(R.J.headR);
          b.style(ST.front);
          b.rect(ex - Math.round(hr * 0.75), ey - Math.round(hr * 0.15), Math.round(hr * 0.65), Math.round(hr * 0.32), NAVY[0]);
          b.rect(ex + Math.round(hr * 0.1), ey - Math.round(hr * 0.15), Math.round(hr * 0.65), Math.round(hr * 0.32), NAVY[0]);
          b.rect(ex - Math.round(hr * 0.1), ey - Math.round(hr * 0.1), Math.round(hr * 0.2), 1, NAVY[0]);
          b.rect(ex - Math.round(hr * 0.35), ey + Math.round(hr * 0.42), Math.round(hr * 0.7), 2, SKIN[0]);
          b.rect(ex - Math.round(hr * 0.42), ey + Math.round(hr * 0.36), 2, 2, SKIN[0]); b.rect(ex + Math.round(hr * 0.36), ey + Math.round(hr * 0.36), 2, 2, SKIN[0]);
          if (v === 'scan') {
            const k = ease(t, 1 + i * 1.2, 2.2 + i * 1.2), bw = Math.round(hr * 2.6);
            r.fx.style({ blend: 'add', z: 0, lit: false });
            if (k > 0) r.fx.ring(ex, ey, Math.round(lerp(bw * 1.6, bw * 0.75, k)), 1, 0x40ff70, 0.9);
            if (k >= 1) { for (let j = 0; j < 8; j++) { const a = j / 8 * Math.PI * 2; r.fx.rect(ex + Math.round(Math.cos(a) * hr * 0.8), ey + Math.round(Math.sin(a) * hr * 0.8), 2, 2, 0x40ff70, 0.9); }
              r.fx.line(ex - hr, ey - Math.round(hr * 0.1), ex + hr, ey - Math.round(hr * 0.1), 1, 0x40ff70, 0.6); r.fx.line(ex, ey - hr, ex, ey + hr, 1, 0x40ff70, 0.6); }
          }
        });
        if (v === 'scan') {     // a scan line sweeping the photo, grid tint, and a match bar filling
          r.fx.style({ blend: 'add', z: 0, lit: false });
          const sy = PH.y + Math.round(((t * 0.45) % 1) * PH.h);
          r.fx.rect(PH.x, sy, PH.w, 2, 0x40ff70, 0.6);
          for (let x = PH.x; x < PH.x + PH.w; x += px(20)) r.fx.rect(x, PH.y, 1, PH.h, 0x40ff70, 0.08);
          for (let y = PH.y; y < PH.y + PH.h; y += px(20)) r.fx.rect(PH.x, y, PH.w, 1, 0x40ff70, 0.08);
          const k = ease(t, 3.5, 7.5), bx = PH.x + px(20), by = PH.y + PH.h + px(14);
          r.fx.style({ blend: 'alpha', z: 0, lit: false }); r.fx.rect(bx, by, PH.w - px(40), px(10), 0x082010, 0.85);
          r.fx.rect(bx + 2, by + 2, Math.round((PH.w - px(40) - 4) * k * 0.94), px(10) - 4, 0x40ff70, 0.9);
        }
        // sun haze on the old print
        r.addLight({ x: PH.x + PH.w, y: PH.y - px(40), color: COL.sun, intensity: 1.2, radius: px(500), kind: 'plain', soft: true });
      }
      if (v === 'flowers') {
        r.addLight({ x: -px(60), y: -px(40), color: COL.sun, intensity: 2.0, radius: px(700), kind: 'plain', soft: true });
        // the bouquet lies on the mat; a petal or two stir; the card
        const k = ease(t, 0.2, 1.0), bx = W / 2, by = Math.round(H * 0.86) - Math.round((1 - k) * fq(40));
        b.style(ST.front); b.poly([[bx - fq(50), by + fq(6)], [bx + fq(10), by - fq(4)], [bx + fq(14), by + fq(8)], [bx - fq(44), by + fq(16)]], PAPER[2]);
        for (let i = 0; i < 9; i++) { b.style(ST.frontRound); b.circle(bx + fq(14) + Math.round((hash1(i, 3) - 0.3) * fq(40)), by - fq(4) + Math.round((hash1(i, 4) - 0.5) * fq(22)), fq(6), FLOWER[1 + (i % 3)]); b.style(ST.front); b.rect(bx + fq(14) + Math.round((hash1(i, 3) - 0.3) * fq(40)) - 1, by - fq(4) + Math.round((hash1(i, 4) - 0.5) * fq(22)) - 1, 3, 3, i % 2 ? WARM[6] : FLOWER[3]); }
        b.style(ST.front); for (let i = 0; i < 5; i++) b.line(bx - fq(48), by + fq(10), bx + fq(4) + i * fq(4), by + fq(2), 1, LEAF[3]);
        b.rect(bx - fq(30), by + fq(12), fq(22), fq(14), PAPER[3]); b.rect(bx - fq(30), by + fq(12), fq(22), 1, PAPER[1]);
        b.rect(bx - fq(24), by + fq(17), fq(10), 2, RED[2]); b.rect(bx - fq(20), by + fq(15), 2, fq(6), RED[2]);   // a small heart-ish mark, unsigned
      }
      fades(r, t, DUR, 0.1, 0.1);
    },
  };
}
