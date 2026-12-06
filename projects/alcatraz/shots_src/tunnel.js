// @ts-check
// Close on the wall and behind it.
// Variants: crumble (the vent grille, salt-rotted concrete flaking), dig (a spoon scrapes round the grille at night),
// crawl (the utility corridor behind the cells: a man squeezes out of the hole), climb (up the pipes to the roof vent).
import {
  bakeScene, keyLight, mergeEnv, shapeRect, shapeEdge, shapeFn, formFlat, formBevel, formRound, formRelief,
  paintSurface, patternOf, bakeOcclusion, Z, hash1, cycle, valueNoise,
} from '../engine/pixelcore.js';
import { W, H, WIDE, S, px, NIGHT, STONE, MOSS, WARM, DENIM, NAVY, WOOD, SKIN, COL, palette, fades, DUR, ST, ease, lerp, prisoner } from '../kit.js';

const GR = WIDE ? { x: Math.round(W / 2 - 81), y: Math.round(H * 0.3), w: 162, h: 106 } : { x: Math.round(W * 0.2), y: Math.round(H * 0.36), w: Math.round(W * 0.6), h: Math.round(H * 0.22) };

export function make(app, v = 'crumble') {
  const close = v === 'crumble' || v === 'dig';
  palette('tun', { lights: [COL.lamp.map((c) => c * 1.6), COL.moon.map((c) => c * 1.2)], fill: [0.05, 0.05, 0.07] });
  const baked = bakeScene({ seed: 41, view: [W, H], size: [W, H], layers: [{ name: 'surface', z: Z.SURFACE, parallax: 1, finish: true }], stages: [
    { name: 'wall', paint(ctx) {
      const L = ctx.layers.surface;
      if (close) {
        paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: STONE, body: 7, pattern: patternOf('courses', { cell: [px(150), px(64)], jitter: 0.1, seed: 2 }), wear: 0.7, vary: 0.35, occ: 0, seed: 2 }, { z: Z.WALL });
        // pitted, rotten concrete round the opening
        const rot = shapeFn(0, 0, W, H, (x, y) => { const dx = (x - GR.x - GR.w / 2) / (GR.w * 0.62), dy = (y - GR.y - GR.h / 2) / (GR.h * 0.85); return dx * dx + dy * dy < 1 + 0.35 * valueNoise(x * 0.08, y * 0.08, 5) ? 1 : 0; });
        paintSurface(L, rot, formRelief({ shape: rot, round: px(8), bumps: [[0.15 / S.k, S.len(5)], [0.4 / S.k, S.len(2)]], seed: 5 }), { ramp: STONE, body: 6, pattern: patternOf('cells', { cell: px(10), cracks: 0.8, seed: 5 }), wear: 0.6, occ: 0, seed: 5 }, { z: Z.WALL - 0.005 });
        // salt streaks running down
        L.brush({ z: Z.WALL - 0.008, occ: 0 });
        for (let i = 0; i < 18; i++) { const x = Math.round(hash1(i, 3) * W), y0 = Math.round(hash1(i, 4) * H * 0.6), len = px(30) + Math.round(hash1(i, 5) * px(120)); for (let y = y0; y < y0 + len; y++) if (hash1(y, i) > 0.25) L.put(x + (y % 9 === 0 ? 1 : 0), y, STONE[13]); }
        // the grille: a frame and slats, deep behind
        L.brush({ z: Z.WALL + 0.03, occ: 0 }); L.rect(GR.x, GR.y, GR.w, GR.h, STONE[1]);
        const fr = shapeRect(GR.x - px(6), GR.y - px(6), GR.w + px(12), GR.h + px(12));
        for (let i = 0; i < 7; i++) {
          const sl = shapeRect(GR.x, GR.y + Math.round(i * GR.h / 7) + 2, GR.w, px(9));
          paintSurface(L, sl, formBevel(sl, { width: 2 }), { ramp: NAVY, body: 3, seed: 7 + i, light: { gloss: 0.3 } }, { z: Z.WALL - 0.012 });
        }
        for (const [x, y, w, h] of [[fr.x, fr.y, fr.w, px(6)], [fr.x, fr.y + fr.h - px(6), fr.w, px(6)], [fr.x, fr.y, px(6), fr.h], [fr.x + fr.w - px(6), fr.y, px(6), fr.h]]) {
          const s = shapeRect(x, y, w, h); paintSurface(L, s, formBevel(s, { width: 2 }), { ramp: NAVY, body: 2, seed: 9, wear: 0.5 }, { z: Z.WALL - 0.015 });
        }
        // floor ledge at the bottom
        paintSurface(L, shapeRect(0, Math.round(H * 0.86), W, H), formRelief({ shape: shapeRect(0, Math.round(H * 0.86), W, H), round: px(4), seed: 3 }), { ramp: STONE, body: 5, pattern: patternOf('grain', { seed: 3 }), occ: 255, seed: 3 }, { z: Z.SURFACE });
      } else {
        // the utility corridor: back of the cells (left), a forest of pipes, darkness
        paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: STONE, body: 4, pattern: patternOf('courses', { cell: [px(50), px(20)], seed: 3 }), wear: 0.5, occ: 0, seed: 3 }, { z: Z.WALL + 0.05 });
        const pipes = v === 'climb' ? [0.12, 0.3, 0.52, 0.7, 0.88] : [0.55, 0.68, 0.8, 0.93];
        pipes.forEach((f, i) => {
          const w = px(8 + (i % 3) * 4), x = Math.round(W * f) - w / 2;
          paintSurface(L, shapeRect(x, 0, w, H), formRound({ of: 'cylinder', box: [x, 0, w, H] }), { ramp: i % 2 ? WOOD : NAVY, body: 3, seed: i, wear: 0.6, light: { gloss: 0.4 }, occ: 0 }, { z: Z.WALL - 0.02 - i * 0.005 });
          for (let y = px(40) + i * px(17); y < H; y += px(110)) { L.brush({ z: Z.WALL - 0.03 - i * 0.005, occ: 0 }); L.rect(x - 2, y, w + 4, px(5), STONE[4]); }
        });
        for (let i = 0; i < 4; i++) { const y = px(80) + i * px(105); paintSurface(L, shapeRect(0, y, W, px(6)), formRound({ of: 'cylinderX', box: [0, y, W, px(6)] }), { ramp: NAVY, body: 2, seed: 20 + i, occ: 0 }, { z: Z.WALL - 0.001 }); }
        if (v === 'crawl') {
          L.brush({ z: Z.WALL + 0.04, occ: 0, emis: 120 }); L.rect(px(8), Math.round(H * 0.74), px(36), px(26), WARM[4]); L.brush({ emis: 0 });
          paintSurface(L, shapeRect(0, Math.round(H * 0.84), W, H), formFlat(), { ramp: STONE, body: 3, pattern: patternOf('grain', { seed: 4 }), occ: 255, seed: 4 }, { z: Z.SURFACE });
        } else {
          L.brush({ z: Z.WALL + 0.04, occ: 0, mat: { unlit: true } }); L.rect(Math.round(W * 0.3), 0, px(70), px(30), NIGHT[4]); for (let x = 0; x < px(70); x += px(10)) L.rect(Math.round(W * 0.3) + x, 0, 2, px(30), STONE[2]); L.brush({ mat: null });
        }
      }
      bakeOcclusion(L);
    } },
  ] });
  const env = mergeEnv({
    palette: 'tun',
    ambient: v === 'crumble' ? { near: [0.12, 0.13, 0.15], far: [0.12, 0.13, 0.15] } : { near: [0.04, 0.04, 0.06], far: [0.04, 0.04, 0.06] },
    sun: { color: [0.7, 0.75, 0.9], intensity: v === 'crumble' ? 0.9 : 0.3 },
    gi: { sky: [0, 0, 0], emissiveGain: 2.6 },
    bloom: { threshold: 0.85, intensity: 1.4, radius: S.len(8), halo: 0.1, quant: 0.05 },
    grade: { dither: 0.05 }, toe: [0.014, 0.014, 0.02, 5], litClamp: 0.75, emissiveGain: 0.7,
  }, keyLight({ azimuth: 120, elevation: 35 }));
  const men = [prisoner(64, 0, 'm0'), prisoner(64, 1, 'm1'), prisoner(64, 2, 'm2')];
  return {
    camera: { x: 0, y: 0 },
    enter() { app.renderer?.setEnvironment(env); app.setLayers(baked); },
    time() {},
    render(r) {
      const t = r.time, b = r.batch;
      if (v === 'crumble') {
        // a crack creeps out from the frame's corner; flakes let go and fall
        b.style(ST.prop);
        const k = ease(t, 2, 12), n = Math.round(k * 26);
        let x = GR.x + GR.w + px(6), y = GR.y - px(6);
        for (let i = 0; i < n; i++) { const nx = x + Math.round(px(4) + hash1(i, 9) * px(4)), ny = y - Math.round((hash1(i, 8) - 0.35) * px(8)); b.line(x, y, nx, ny, 1, STONE[1]); x = nx; y = ny; }
        r.fx.style({ blend: 'alpha', z: 0, lit: true });
        for (let i = 0; i < 26; i++) {
          const per = 2.5 + hash1(i, 1) * 3, ph = (t / per + hash1(i, 2)) % 1;
          const fx0 = GR.x - px(10) + Math.round(hash1(i, 3) * (GR.w + px(20))), fy0 = GR.y + Math.round(hash1(i, 4) * GR.h);
          const fy = fy0 + Math.round(ph * ph * px(240)), fx1 = fx0 + Math.round(Math.sin(ph * 8 + i) * 3);
          if (fy < H * 0.88) r.fx.rect(fx1, fy, 2, 2, hash1(i, 5) > 0.5 ? MOSS[5] : STONE[9], 1);
        }
        r.fx.style({ blend: 'add', z: 0, lit: false });
        for (let i = 0; i < 12; i++) if (((Math.floor(t * 3) + i * 5) % 7) === 0) r.fx.rect(Math.round(hash1(i, 11) * W), Math.round(hash1(i, 12) * H * 0.8), 1, 1, 0xffffff, 0.7);
        r.addLight({ x: -px(40), y: -px(40), color: [0.75, 0.8, 0.95], intensity: 1.4, radius: px(600), kind: 'plain', soft: true });
      }
      if (v === 'dig') {
        // a candle-warm light from below left; a hand works a spoon along the grille's frame
        r.addLight({ x: -px(160), y: H * 0.7, color: COL.lamp, intensity: 1.3, radius: px(700), kind: 'plain', soft: true });
        const c = cycle(t, 0.7, 1), stroke = Math.sin(c * Math.PI * 2);
        const edgeY = GR.y + GR.h + px(8), sx = GR.x + px(30) + Math.round((t / DUR) * (GR.w - px(60))) + Math.round(stroke * px(10));
        // the gouge already dug along the bottom edge
        b.style(ST.prop);
        const dug = Math.round((t / DUR) * (GR.w - px(40)) + px(30));
        b.rect(GR.x - px(6), edgeY - px(2), dug, px(7), STONE[1]);
        for (let i = 0; i < dug; i += 3) b.rect(GR.x - px(6) + i, edgeY + px(5) - (hash1(i, 3) > 0.5 ? 1 : 0), 3, 1, STONE[3]);
        // arm and hand from the lower right, the spoon's bowl in the gouge
        b.style(ST.frontRound);
        const hx = sx + px(26), hy = edgeY + px(30);
        b.capsule(hx + px(40), H + px(10), hx, hy, px(13), px(9), DENIM[3]);
        b.ellipse(hx, hy, px(10), px(8), 0, SKIN[3]);
        b.style(ST.front); b.line(hx - px(4), hy - px(4), sx, edgeY + 1, 3, STONE[11]); b.ellipse(sx, edgeY, px(5), px(3), 0.4, STONE[12]);
        // grit falls from the bowl
        r.fx.style({ blend: 'alpha', z: 0, lit: true });
        for (let i = 0; i < 10; i++) { const ph = (t * 1.6 + i / 10) % 1; r.fx.rect(sx - px(6) + Math.round(hash1(i, 2) * px(12)), edgeY + px(4) + Math.round(ph * ph * px(120)), 2, 2, STONE[8], 1); }
        // the pile below grows
        b.style(ST.prop); const pile = Math.round(px(4) + (t / DUR) * px(14));
        b.ellipse(GR.x + GR.w / 2, Math.round(H * 0.86), GR.w / 2, pile, 0, STONE[6]);
      }
      if (v === 'crawl') {
        r.addLight({ x: px(26), y: H * 0.77, color: COL.lamp, intensity: 1.4, radius: px(180), kind: 'plain', soft: true });
        const R = men[0], p = R.pose, k = ease(t, 0.3, 3.2), up = ease(t, 3.0, 4.6);
        p.legs = up > 0.5 ? 'stand' : 'kneel'; p.turn = 1; p.bow = lerp(1.0, 0.1, up); p.hands[0] = lerp(px(40), NaN, 0) * (1 - up) + up * px(8); p.hands[1] = lerp(2, px(30), up); p.hands[2] = px(30) * (1 - up); p.hands[3] = 2 + up * px(30);
        R.build(); R.draw(r, Math.round(lerp(px(20), px(110), k)), Math.round(H * 0.86));
        r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.glow(px(26), Math.round(H * 0.77), px(30), 0xffc070, 0.25);
      }
      if (v === 'climb') {
        r.addLight({ x: W * 0.4, y: -px(30), color: COL.moon, intensity: 1.6, radius: px(300), kind: 'plain', soft: true, aspect: 2 });
        r.fx.style({ blend: 'add', z: 0, lit: false }); r.fx.band(W * 0.3 + px(35), 0, W * 0.4, H, px(70), px(140), 0x6c88b8, 0.04);
        [0.3, 0.52, 0.7].forEach((f, i) => {
          const R = men[i], p = R.pose, c = cycle(t + i * 0.3, 1.2, 1), s = Math.sin(c * Math.PI * 2);
          p.legs = 'free'; p.turn = 1; p.bow = -0.05;
          p.hands[0] = px(4); p.hands[1] = px(70) + s * px(6); p.hands[2] = px(2); p.hands[3] = px(70) - s * px(6);
          p.feet[0] = px(6); p.feet[1] = px(10) - s * px(6); p.feet[2] = px(4); p.feet[3] = px(10) + s * px(6);
          R.build();
          const y = Math.round(H * (0.98 - i * 0.12) - t * px(26) - (c > 0.5 ? 0 : 0));
          R.draw(r, Math.round(W * f) - px(14), y);
        });
      }
      fades(r, t, DUR, 0.1, 0.1);
    },
  };
}
