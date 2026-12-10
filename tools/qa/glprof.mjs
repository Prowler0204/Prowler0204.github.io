// Time every WebGL call on the real GPU (headed) to find the one that blocks. Usage: node glprof.mjs <url> [scroll]
import { chromium } from 'playwright';
const url = process.argv[2];
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-features=CalculateNativeWinOcclusion'] /* see README: occluded windows get 1 Hz rAF */ });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  window.__prof = {};
  const wrap = (proto) => {
    for (const k of Object.getOwnPropertyNames(proto)) {
      const d = Object.getOwnPropertyDescriptor(proto, k);
      if (!d || typeof d.value !== 'function' || k === 'constructor') continue;
      const f = d.value;
      proto[k] = function (...a) {
        const t = performance.now(); const r = f.apply(this, a); const dt = performance.now() - t;
        const p = __prof[k] || (__prof[k] = { n: 0, total: 0, max: 0, info: '' });
        p.n++; p.total += dt; if (dt > p.max) { p.max = dt; if (k.startsWith('draw')) p.info = JSON.stringify(a.slice(0, 4)); }
        return r;
      };
    }
  };
  wrap(WebGL2RenderingContext.prototype);
  wrap(WebGLRenderingContext.prototype);
});
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(7000);
const dump = async (label) => {
  const p = await page.evaluate(() => { const o = Object.entries(__prof).filter(([, v]) => v.total > 20 || v.max > 20).sort((a, b) => b[1].total - a[1].total).slice(0, 10).map(([k, v]) => `${k}: n=${v.n} total=${v.total.toFixed(0)}ms max=${v.max.toFixed(0)}ms ${v.info}`); for (const k in __prof) __prof[k] = { n: 0, total: 0, max: 0, info: '' }; return o; });
  console.log(label + '\n  ' + (p.join('\n  ') || '(nothing over 20 ms)'));
};
await dump('LOAD + INTRO (7 s)');
if (process.argv[3]) {
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 300); await page.waitForTimeout(400); }
  await dump('AFTER 4 small scrolls');
}
await browser.close();
