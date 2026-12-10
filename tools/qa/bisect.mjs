// Scroll-jank bisection, headed Chrome on the real GPU. Each variant runs in a fresh browser.
// Usage: node bisect.mjs <variants.json>   variants: [{ name, url, css?, js?, rounds? }]
import { chromium } from 'playwright';
import fs from 'node:fs';
const variants = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^﻿/, ''));
for (const v of variants) {
  const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-features=CalculateNativeWinOcclusion'] /* see README: occluded windows get 1 Hz rAF */ });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(() => {
    window.__st = { frames: [], lost: 0, ctx: 0, long: 0 };
    let last = 0;
    const loop = (t) => { if (last) __st.frames.push(t - last); last = t; requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    new PerformanceObserver((l) => { __st.long += l.getEntries().length; }).observe({ type: 'longtask', buffered: true });
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (...a) {
      const had = this.__g; const gl = orig.apply(this, a);
      if (gl && !had && a[0].startsWith('webgl')) { this.__g = 1; __st.ctx++; this.addEventListener('webglcontextlost', () => __st.lost++); }
      return gl;
    };
  });
  await page.goto(v.url, { waitUntil: 'networkidle' });
  if (v.css) await page.addStyleTag({ content: v.css });
  if (v.js) await page.evaluate(v.js);
  await page.waitForTimeout(6500);
  await page.evaluate(() => { __st.frames = []; __st.long = 0; });
  const t0 = Date.now();
  let steps = 0;
  const deadline = t0 + 60000;
  for (let r = 0; r < (v.rounds || 1) && Date.now() < deadline; r++) {
    for (let i = 0; i < 14 && Date.now() < deadline; i++) { await page.mouse.wheel(0, 600); steps++; await page.waitForTimeout(50); }
    for (let i = 0; i < 14 && Date.now() < deadline; i++) { await page.mouse.wheel(0, -600); steps++; await page.waitForTimeout(50); }
  }
  const ms = Date.now() - t0;
  const s = await page.evaluate(() => { const f = __st.frames.slice().sort((a, b) => a - b); const q = (p) => f.length ? +f[Math.min(f.length - 1, Math.floor(p * f.length))].toFixed(1) : null; return { n: f.length, p50: q(0.5), p95: q(0.95), max: q(1), long: __st.long, ctx: __st.ctx, lost: __st.lost }; });
  console.log(`${v.name.padEnd(28)} ${steps} wheel steps in ${(ms / 1000).toFixed(1)}s  frames=${s.n} p50=${s.p50}ms p95=${s.p95}ms max=${s.max}ms longtasks=${s.long} ctx=${s.ctx} lost=${s.lost}`);
  await browser.close();
}
