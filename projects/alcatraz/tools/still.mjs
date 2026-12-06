// node tools/still.mjs <out.png> <shot:v:t> [<shot:v:t> ...]  → side-by-side 2x sheet (low tier, fast)
import { openPx } from '/home/user/pixelcore/skills/pixelcore/scripts/lib/px.mjs';
import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const [out, ...specs] = process.argv.slice(2);
const port = process.env.PX_PORT || '8457', files = [];
for (const [k, spec] of specs.entries()) {
  const [shot, v, t, d = "8", extra = ""] = spec.split(":");
  const page = await openPx(`http://localhost:${port}/index.html?shot=${shot}&v=${v}&d=${d}&${extra}&q=low&paused=1&nohud=1&mute=1`, { timeout: 120000, width: 520, height: 520 });
  const u = await page.eval(`(() => { const p = window.__px; p.time(${t}); const r = p.renderer; r.captureSettle = false; r.settle(2); return r.captureDataURL('final'); })()`, { timeout: 120000 });
  if (page.errors.length) console.error(spec, page.errors.slice(0, 3).join('\n'));
  const f = `/tmp/claude-0/s/298051624140/scratchpad/still_${process.pid}_${k}.png`; fs.writeFileSync(f, Buffer.from(String(u).split(',')[1], 'base64')); files.push(f);
  await page.close();
}
const args = ['-v', 'error', '-y']; files.forEach((f) => args.push('-i', f));
const fl = files.length > 1 ? `${files.map((_, i) => `[${i}]`).join('')}hstack=inputs=${files.length},scale=iw*2:ih*2:flags=neighbor` : 'scale=iw*2:ih*2:flags=neighbor';
execFileSync('ffmpeg', [...args, '-filter_complex', fl, out]);
console.log('wrote', out);
