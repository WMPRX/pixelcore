// Fast frame capture: node tools/capture.mjs <mod> <variant> <frames> <fps> <outdir> <dur>
import { openPx } from '/home/user/pixelcore/skills/pixelcore/scripts/lib/px.mjs';
import fs from 'node:fs';
const [mod, v, frames, fps, out, dur] = process.argv.slice(2);
const port = process.env.PX_PORT || '8457';
fs.mkdirSync(out, { recursive: true });
const n = Number(frames);
let done = 0; for (let i = 0; i < n; i++) if (fs.existsSync(`${out}/f${String(i).padStart(5, '0')}.png`)) done++;
if (done === n) { console.log(`${out}: already complete`); process.exit(0); }
const page = await openPx(`http://localhost:${port}/index.html?shot=${mod}&v=${v}&d=${dur}&q=low&paused=1&nohud=1&mute=1`, { timeout: 180000, width: 300, height: 520 });
const t0 = Date.now(); let k = 0;
for (let i = 0; i < n; i++) {
  const f = `${out}/f${String(i).padStart(5, '0')}.png`;
  if (fs.existsSync(f)) continue;
  const u = await page.eval(`(() => { const p = window.__px; p.time(${i / Number(fps)}); const r = p.renderer; r.captureSettle = false; r.settle(2); return r.captureDataURL('final'); })()`, { timeout: 180000 });
  fs.writeFileSync(f, Buffer.from(String(u).split(',')[1], 'base64')); k++;
  if (k % 48 === 0) console.log(`${out}: ${i}/${n} ${((Date.now() - t0) / k).toFixed(0)} ms/f`);
}
if (page.errors.length) console.error(out, page.errors.slice(0, 3).join('\n'));
await page.close();
console.log(`${out}: done ${n} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
