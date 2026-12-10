// Section-by-section screenshots (headed Chrome, real GPU). Usage:
//   node sections.mjs <url> <outDir> [width] [theme] [height]
// Writes <outDir>/<width>-<theme>-<nn>-<sectionId>.png for every <main> > section plus the header and the hero.
import { chromium } from 'playwright';
import fs from 'node:fs';
const [url, out, width = '1440', theme = 'light', height = '900'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text().slice(0, 160)));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'theme=' + theme, { waitUntil: 'networkidle' });
await page.waitForTimeout(7000); // hero intro
await page.screenshot({ path: `${out}/${width}-${theme}-00-first-view.png` });
const ids = await page.evaluate(() => [...document.querySelectorAll('main > section, body > section, main > article')].filter((s) => s.id && getComputedStyle(s).display !== 'none').map((s) => s.id));
let i = 1;
for (const id of ids) {
  const loc = page.locator('#' + id);
  await loc.scrollIntoViewIfNeeded();
  await page.waitForTimeout(id === 'playground' ? 3500 : 900);
  // reveal-on-scroll content: make sure everything in the section is revealed before capture
  await page.evaluate((id) => document.querySelectorAll('#' + id + ' .reveal').forEach((n) => n.classList.add('in')), id);
  await page.waitForTimeout(700);
  await loc.screenshot({ path: `${out}/${width}-${theme}-${String(i++).padStart(2, '0')}-${id}.png` });
}
console.log(`${ids.length} sections: ${ids.join(', ')}`);
console.log(errors.length ? 'errors: ' + errors.join(' | ') : 'no page errors');
await browser.close();
