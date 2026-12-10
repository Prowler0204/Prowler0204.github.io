// Screenshot one element at several widths (headed Chrome). Usage:
//   node element.mjs <url> <selector> <outPrefix> <width[,width…]> [theme] [actions]
// actions (optional, comma-separated): hover-center | click:<selector>
import { chromium } from 'playwright';
const [url, sel, out, widths, theme = 'light', actions = ''] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const errors = [];
for (const w of widths.split(',').map(Number)) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'theme=' + theme, { waitUntil: 'networkidle' });
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach((n) => n.classList.add('in')));
  await page.waitForTimeout(900);
  for (const a of actions.split(',').filter(Boolean)) {
    if (a === 'hover-center') { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width * 0.42, b.y + b.height * 0.42); }
    else if (a.startsWith('click:')) await page.locator(a.slice(6)).first().click();
    await page.waitForTimeout(800);
  }
  await loc.screenshot({ path: `${out}-${w}.png` });
  await page.close();
}
console.log(errors.length ? 'errors: ' + errors.join(' | ') : 'no page errors');
await browser.close();
