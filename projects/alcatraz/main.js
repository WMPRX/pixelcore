// @ts-check
// Alcatraz film — one page, one shot per load: ?shot=<id>. Each shot module exports { dur, make(app) → scene }.
import { createApp } from './engine/pixelcore.js';
import { W, H } from './kit.js';

const params = new URLSearchParams(location.search);
const id = params.get('shot') || 'island';
const mod = await import(`./shots_src/${id}.js`);
const variant = params.get('v') || '';
const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('view'));
const app = await createApp({
  canvas, width: W, height: H, // px:size
  seed: 7, scenes: { shot: (app) => mod.make(app, variant) }, initial: 'shot',
  ...(mod.rendererOptions ? { rendererOptions: mod.rendererOptions } : {}),
});
app.start();
