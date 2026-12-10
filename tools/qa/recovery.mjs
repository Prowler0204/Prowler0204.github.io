// Forced context-loss recovery test (headed, real GPU). Uses WEBGL_lose_context to simulate a GPU reset.
import { chromium } from 'playwright';
const base = 'http://127.0.0.1:8765/d-depth-of-field.html?qa=1';
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--disable-features=CalculateNativeWinOcclusion'] /* see README: occluded windows get 1 Hz rAF */ });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 160)));
await page.goto(base + '&scene=splat', { waitUntil: 'networkidle' });
await page.waitForTimeout(6500);
const rep = () => page.evaluate(() => __qa.report().map((r) => `${r.name}: state=${r.state} losses=${r.losses} restores=${r.restores} frames=${r.frames} geo=${r.geometries}`).join(' | '));
// lose + restore a viewer's context (index 0 = hero, 1 = playground)
const cycle = (i, restore = true) => page.evaluate(async ([i, restore]) => {
  const c = [...document.querySelectorAll('#heroView canvas, #projection canvas, .projection canvas')][i];
  const gl = c.getContext('webgl2'); const x = gl.getExtension('WEBGL_lose_context');
  x.loseContext(); await new Promise((r) => setTimeout(r, 500));
  if (restore) x.restoreContext(); await new Promise((r) => setTimeout(r, 1500));
}, [i, restore]);

console.log('start            ', await rep());
await cycle(0); await page.mouse.wheel(0, 1); await page.waitForTimeout(500);
console.log('hero lost+restore', await rep());
await page.locator('#playground').scrollIntoViewIfNeeded(); await page.waitForTimeout(3000);
console.log('playground splat ', await rep());
await cycle(1); await page.waitForTimeout(4000);
console.log('pg lost+restore  ', await rep());
await page.screenshot({ path: './recovery-playground.png' });
await page.locator('#tab-terrain').click(); await page.waitForTimeout(800);
console.log('switch after rest', await rep());
// exceed maxLosses on the hero: third loss → gave up, static fallback
await page.evaluate(() => scrollTo(0, 0));
await cycle(0); await cycle(0, false); await page.waitForTimeout(5000);
console.log('hero 3rd loss    ', await rep());
console.log('hero fallback    ', await page.evaluate(() => !!document.querySelector('#heroView .still') + ' / rep hidden=' + document.querySelector('.fig1 .rep').hidden));
await page.screenshot({ path: './recovery-hero-fallback.png' });
console.log('errors           ', errs.length ? errs.join(' || ') : 'none');
await browser.close();
