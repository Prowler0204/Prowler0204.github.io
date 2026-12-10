// Validation-spike end-to-end checks (ARCHITECTURE.md §9). Runs against the built site served by `npm run preview`.
//   node tests/e2e/smoke.mjs [--headless] [--idle=<seconds>] [--base=http://127.0.0.1:4321]
// Default: headed Chrome on the machine's real GPU. --headless uses SwiftShader (the CI configuration).
import { chromium } from 'playwright';

const arg = (name, dflt) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? dflt;
const headless = process.argv.includes('--headless');
const base = arg('base', 'http://127.0.0.1:4321');
const idleSeconds = Number(arg('idle', 60));
const origin = new URL(base).origin;

const results = [];
let phase = 'load';
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};

const browser = await chromium.launch({
  channel: 'chrome',
  headless,
  // Headed on Windows: Chrome throttles requestAnimationFrame to 1 Hz when its window is covered by another
  // window (native occlusion), while document.hidden stays false. That silently turns a soak test into an idle
  // test, so occlusion tracking is switched off for QA (measured 2026-12-10: 1 Hz with it, 144 Hz without).
  args: headless
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    : ['--disable-features=CalculateNativeWinOcclusion'],
});

/** A fresh page with error, CSP and network recorders attached. */
async function open(path = '/?qa=1', contextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...contextOptions });
  const page = await context.newPage();
  const log = { errors: [], foreign: [], requests: [] };
  page.on('pageerror', (e) => log.errors.push(`[${phase}] pageerror: ${e?.message ?? e} ${String(e?.stack ?? '').slice(0, 240)}`));
  page.on('console', (m) => m.type() === 'error' && log.errors.push(`[${phase}] console: ${m.text().slice(0, 200)} @ ${m.location()?.url ?? ''}`));
  page.on('request', (r) => {
    const u = r.url();
    log.requests.push(u);
    if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) log.foreign.push(u);
  });
  await page.addInitScript(() => {
    window.__raf = 0; // the browser's own frame rate, independent of the viewer's scheduler
    const loop = () => {
      window.__raf++;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto(base + path, { waitUntil: 'load' });
  return { page, context, log };
}
const qa = (page, expr) => page.evaluate(expr);
const waitReady = (page, timeout = 20000) => page.waitForFunction(() => window.__qa?.ready === true, null, { timeout });
const report = (page) => qa(page, () => window.__qa.report()[0]);
const canvases = (page) => qa(page, () => document.querySelectorAll('canvas').length);
async function rendersPerSecond(page, seconds = 2) {
  const a = (await report(page)).renders;
  await page.waitForTimeout(seconds * 1000);
  return ((await report(page)).renders - a) / seconds;
}
async function loseAndMaybeRestore(page, restore) {
  await page.evaluate(async (restore) => {
    const gl = document.querySelector('#host canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_lose_context');
    ext.loseContext();
    await new Promise((r) => setTimeout(r, 400));
    if (restore) ext.restoreContext();
  }, restore);
}

// ---------------------------------------------------------------- 1. load, points, budgets, CSP
{
  const { page, context, log } = await open();
  await waitReady(page);
  await page.waitForTimeout(800);
  const objs = await qa(page, () => window.__qa.sceneObjects());
  check('points scene mounted', objs.join() === 'points', objs.join());
  const cov = await qa(page, () => window.__qa.coverage());
  check('points drawn (pixel coverage)', cov > 0.02, `${(cov * 100).toFixed(1)}% of pixels`);
  check('exactly one WebGL canvas', (await canvases(page)) === 1);
  const sparkBefore = log.requests.filter((u) => /spark/i.test(u)).length;
  check('Spark not fetched before the splat scene is chosen', sparkBefore === 0, `${sparkBefore} requests`);
  const rps = await rendersPerSecond(page);
  check('turntable capped at 60 fps', rps > 20 && rps <= 62, `${rps.toFixed(1)} renders/s`);

  phase = 'splats';
  // ------------------------------------------------------------ 2. splats in the same context
  await page.click('[data-scene="splats"]');
  await waitReady(page, 30000);
  await page.waitForTimeout(1500); // Spark sorts in a worker; give it a few frames
  const objs2 = await qa(page, () => window.__qa.sceneObjects());
  check('splat scene mounted', objs2.join() === 'splats', objs2.join());
  const cov2 = await qa(page, () => window.__qa.coverage());
  check('splats drawn (pixel coverage)', cov2 > 0.02, `${(cov2 * 100).toFixed(1)}% of pixels`);
  check('still one WebGL canvas after Spark', (await canvases(page)) === 1);
  check('Spark fetched on demand', log.requests.some((u) => /spark/i.test(u)));
  await page.screenshot({ path: 'tests/e2e/out-splats.png' });

  phase = 'storm';
  // ------------------------------------------------------------ 3. 48 switches + resize storm
  for (let i = 0; i < 48; i++) {
    await page.click(`[data-scene="${i % 2 ? 'splats' : 'points'}"]`);
    await page.waitForTimeout(i % 6 === 0 ? 600 : 120);
  }
  await page.click('[data-scene="points"]');
  await waitReady(page);
  for (let i = 0; i < 20; i++) await page.setViewportSize({ width: 500 + ((i * 97) % 900), height: 600 + ((i * 53) % 400) });
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.waitForTimeout(1000);
  const r3 = await report(page);
  check('no context loss after 48 switches and 20 resizes', r3.losses === 0 && r3.state === 'ok', `losses=${r3.losses}`);
  check('GPU resources bounded after switching', r3.geometries <= 3 && r3.textures <= 8, `geometries=${r3.geometries} textures=${r3.textures} programs=${r3.programs}`);
  check('no scheduler leak (≤ 60 fps after the storm)', (await rendersPerSecond(page)) <= 62);

  // ------------------------------------------------------------ 4. idle soak on the turntable
  // Sampled every 10 s: the turntable must keep running (not stall) and stay capped (not run away).
  phase = 'idle';
  // Each sample also records the browser's raw rAF rate, so a throttled browser cannot pass as a healthy viewer.
  const samples = [];
  const raw = () => page.evaluate(() => window.__raf);
  for (let t = 0; t < idleSeconds; t += 10) {
    const a = await report(page);
    const fa = await raw();
    await page.waitForTimeout(10_000);
    const b = await report(page);
    const fb = await raw();
    samples.push({ renders: (b.renders - a.renders) / 10, raf: (fb - fa) / 10 });
  }
  const r4 = await report(page);
  const throttled = samples.filter((x) => x.raf < 30).length;
  check(`idle ${idleSeconds}s: turntable keeps running, capped, no loss`,
    r4.losses === 0 && throttled === 0 && samples.every((x) => x.renders >= 20 && x.renders <= 61),
    `renders/s per 10 s: ${samples.map((x) => x.renders.toFixed(0)).join(' ')}; browser rAF/s: ${samples.map((x) => x.raf.toFixed(0)).join(' ')}${throttled ? ` (browser throttled in ${throttled} samples)` : ''}`);
  phase = 'after idle';

  // ------------------------------------------------------------ 5. off-screen pause
  await page.evaluate(() => (document.body.style.paddingBottom = '300vh'));
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(500);
  const off = await rendersPerSecond(page, 1.5);
  check('no frames while off-screen', off === 0, `${off} renders/s`);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);

  phase = 'restore';
  // ------------------------------------------------------------ 6. loss → restore re-mounts the splat scene
  await page.click('[data-scene="splats"]');
  await waitReady(page, 30000);
  await loseAndMaybeRestore(page, true);
  await page.waitForTimeout(2500);
  const r6 = await report(page);
  const objs6 = await qa(page, () => window.__qa.sceneObjects());
  const cov6 = await qa(page, () => window.__qa.coverage());
  check('restore re-mounts the scene', r6.state === 'ok' && r6.restores === 1 && objs6.join() === 'splats' && cov6 > 0.02,
    `state=${r6.state} restores=${r6.restores} objects=${objs6.join()} coverage=${(cov6 * 100).toFixed(1)}%`);
  await page.click('[data-scene="points"]');
  await waitReady(page);
  await page.waitForTimeout(500);
  const r6b = await report(page);
  check('no GPU leak across the restore', r6b.geometries <= r3.geometries && r6b.textures <= r3.textures,
    `geometries ${r3.geometries}→${r6b.geometries}, textures ${r3.textures}→${r6b.textures}`);
  await page.click('[data-scene="splats"]');
  await waitReady(page, 30000);

  phase = 'give-up';
  // ------------------------------------------------------------ 7. a third loss shows the fallback
  await loseAndMaybeRestore(page, true);
  await page.waitForTimeout(1500);
  await loseAndMaybeRestore(page, false);
  await page.waitForTimeout(500);
  const r7 = await report(page);
  const failed = await page.evaluate(() => document.getElementById('stage').classList.contains('failed'));
  const status = await page.textContent('#status');
  check('third loss gives up and shows the static fallback', r7.state === 'gave-up' && failed, `state=${r7.state}; "${status}"`);
  await page.screenshot({ path: 'tests/e2e/out-fallback.png' });

  const csp = await qa(page, () => window.__csp);
  check('no CSP violations', csp.length === 0, csp.join('; '));
  check('no third-party requests', log.foreign.length === 0, log.foreign.join(', '));
  // the forced losses log context-lost warnings in some drivers; only errors before them count
  check('no console or page errors', log.errors.length === 0, log.errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------- 8. no restore within 4 s → fallback
{
  const { page, context } = await open();
  await waitReady(page);
  await loseAndMaybeRestore(page, false);
  await page.waitForTimeout(5000);
  const r = await report(page);
  const failed = await page.evaluate(() => document.getElementById('stage').classList.contains('failed'));
  check('unrestored loss times out to the fallback', r.state === 'gave-up' && failed, `state=${r.state}`);
  await context.close();
}

// ---------------------------------------------------------------- 9. reduced motion: idle means zero frames
{
  const { page, context, log } = await open('/?qa=1', { reducedMotion: 'reduce' });
  await waitReady(page);
  await page.waitForTimeout(800);
  const rps = await rendersPerSecond(page, 2);
  check('reduced motion: no frames while idle', rps === 0, `${rps} renders/s`);
  check('reduced motion: no errors', log.errors.length === 0, log.errors.join(' | '));
  await context.close();
}

// ---------------------------------------------------------------- 10. Save-Data keeps the poster and loads no 3D
{
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  const page = await context.newPage();
  const reqs = [];
  page.on('request', (r) => reqs.push(r.url()));
  await page.goto(`${base}/?qa=1`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const chunks = reqs.filter((u) => /stage|spark/.test(u));
  check('Save-Data: no 3D chunk fetched', chunks.length === 0 && (await canvases(page)) === 0, chunks.join(', '));
  await context.close();
}

await browser.close();
const failedCount = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failedCount}/${results.length} checks passed${headless ? ' (headless, SwiftShader)' : ' (headed, real GPU)'}`);
process.exit(failedCount ? 1 : 0);
