// WebGL reliability stress test for Direction D. Usage: node stress.mjs [headed|headless-gpu|headless-sw] [minutesIdle] [url]
// Records context creation/loss/restore, live context count, JS heap, and renderer.info when exposed via window.__qa.
import { chromium } from 'playwright';

const mode = process.argv[2] || 'headed';
const idleMin = Number(process.argv[3] || 1);
const url = process.argv[4] || 'http://127.0.0.1:8765/d-depth-of-field.html?qa=1';
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const browser = await chromium.launch({ channel: 'chrome', headless: mode !== 'headed', args: mode === 'headless-sw' ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  // real GPU without a window: nothing to occlude, unaffected by display sleep (the most reliable soak mode)
  : mode === 'headless-gpu' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
  // Headed on Windows, a covered window gets 1 Hz requestAnimationFrame while document.hidden stays false (native occlusion):
  // the idle phases would then exercise almost nothing. Measured 2026-12-10. The rAF rate is logged in every snapshot.
  : ['--disable-features=CalculateNativeWinOcclusion'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  window.__gl = { created: 0, lost: 0, restored: 0, live: 0, events: [] };
  window.__raf = 0; const rafLoop = () => { window.__raf++; requestAnimationFrame(rafLoop); }; requestAnimationFrame(rafLoop);
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const had = this.__hasGL;
    const gl = orig.apply(this, a);
    if (gl && !had && !this.__probe && a[0] && a[0].startsWith('webgl')) {
      this.__hasGL = true;
      const s = window.__gl; s.created++; s.live++;
      const tag = (this.parentElement && (this.parentElement.id || this.parentElement.className)) || 'detached';
      s.events.push(`create ${tag}`);
      this.addEventListener('webglcontextlost', () => { s.lost++; s.live--; s.events.push(`LOST ${tag} t=${performance.now() | 0}`); });
      this.addEventListener('webglcontextrestored', () => { s.restored++; s.live++; s.events.push(`restored ${tag}`); });
    }
    return gl;
  };
});
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
const cdp = await ctx.newCDPSession(page);
await cdp.send('Performance.enable');

let lastRaf = null;
const snap = async (label) => {
  const s = await page.evaluate(() => ({
    raf: [window.__raf, performance.now()],
    gl: { created: __gl.created, lost: __gl.lost, restored: __gl.restored, live: __gl.live },
    heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
    qa: window.__qa ? window.__qa.report() : null,
    ev: __gl.events.slice(-4), states: [...document.querySelectorAll('[data-state]')].map((n) => `${n.id || n.className}:${n.dataset.state}`),
  }));
  // browser frames per second since the previous snapshot: ~display rate when healthy, ~1 when the browser throttles
  s.rafPerSec = lastRaf ? +((s.raf[0] - lastRaf[0]) / ((s.raf[1] - lastRaf[1]) / 1000)).toFixed(1) : null;
  lastRaf = s.raf; delete s.raf;
  log(label.padEnd(26), JSON.stringify(s));
  return s;
};

await page.goto(url, { waitUntil: 'networkidle' });
log('renderer', await page.evaluate(() => { const cv = document.createElement('canvas'); cv.__probe = true; const c = cv.getContext('webgl2'); const e = c && c.getExtension('WEBGL_debug_renderer_info'); const r = e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; c.getExtension('WEBGL_lose_context')?.loseContext(); return r; }));
await page.waitForTimeout(6500); // hero intro
await snap('after hero intro');

// scroll the whole page down and up three times
for (let r = 0; r < 3; r++) {
  const H = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += 700) { await page.mouse.wheel(0, 700); await page.waitForTimeout(60); }
  for (let y = H; y > 0; y -= 1400) { await page.mouse.wheel(0, -1400); await page.waitForTimeout(40); }
}
await page.waitForTimeout(800);
await snap('after 3 scroll passes');

// hero interactions: stage buttons + drag
try {
for (let i = 0; i < 10; i++) {
  for (const st of [0, 1, 2]) await page.locator(`.rep [data-stage="${st}"]`).first().click({ noWaitAfter: true, timeout: 8000 });
  await page.waitForTimeout(150);
}
const hv = await page.locator('#heroView').boundingBox();
for (let i = 0; i < 20; i++) { await page.mouse.move(hv.x + hv.width / 2, hv.y + hv.height / 2); await page.mouse.down(); await page.mouse.move(hv.x + hv.width / 2 + 120, hv.y + hv.height / 2 + 20, { steps: 6 }); await page.mouse.up(); }
} catch (e) { log('hero step failed', e.message.split('\n')[0]); }
await snap('after hero interactions');

// playground scene switching (Spark included), 12 cycles of 4 scenes
await page.locator('#playground').scrollIntoViewIfNeeded();
for (let c = 0; c < 12; c++) {
  for (const t of ['lidar', 'splat', 'terrain', 'scan']) {
    await page.locator(`#tab-${t}`).click({ noWaitAfter: true, timeout: 8000 });
    await page.waitForTimeout(t === 'splat' ? 900 : 250);
  }
  if (c % 4 === 3) await snap(`after ${(c + 1) * 4} switches`);
}

// theme toggles with both viewers mounted (scroll so both were visible at some point)
for (let i = 0; i < 10; i++) {
  await page.evaluate(() => document.querySelector('button.theme')?.click());
  await page.waitForTimeout(150);
}
await page.evaluate(() => scrollTo(0, 0));
for (let i = 0; i < 10; i++) {
  await page.evaluate(() => document.querySelector('button.theme')?.click());
  await page.waitForTimeout(150);
}
await snap('after 20 theme toggles');

// resize storm
for (let i = 0; i < 24; i++) {
  const w = [1440, 834, 600, 1920, 1100][i % 5], h = [900, 1112, 900, 1080, 700][i % 5];
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(120);
}
await page.setViewportSize({ width: 1440, height: 900 });
await page.waitForTimeout(500);
await snap('after resize storm');

// prolonged use: hero visible, then playground visible, split the idle time
await page.evaluate(() => scrollTo(0, 0));
await page.waitForTimeout(idleMin * 30000);
await snap(`after ${idleMin / 2} min hero idle`);
await page.locator('#playground').scrollIntoViewIfNeeded();
await page.locator('#tab-splat').click();
await page.waitForTimeout(idleMin * 30000);
const end = await snap(`after ${idleMin / 2} min splat idle`);

log('events', (await page.evaluate(() => __gl.events)).join(' | '));
log('console', errors.length ? [...new Set(errors)].slice(0, 12).join(' || ') : 'none');
await page.screenshot({ path: process.env.SHOT || 'stress-end.png' });
await browser.close();
process.exit(end.gl.lost ? 2 : 0);


