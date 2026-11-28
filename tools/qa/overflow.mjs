// List elements extending past the document's client width (headed, real scrollbar). Usage: node overflow.mjs <url> [width]
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: false });
const page = await browser.newPage({ viewport: { width: Number(process.argv[3] || 1440), height: 900 } });
await page.goto(process.argv[2], { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);
console.log(await page.evaluate(() => {
  const cw = document.documentElement.clientWidth, sw = document.documentElement.scrollWidth;
  const out = [`clientWidth=${cw} scrollWidth=${sw}`];
  document.querySelectorAll('body *').forEach((n) => { const r = n.getBoundingClientRect(); if (r.right > cw + 0.5 && r.width > 0) out.push(`${n.tagName.toLowerCase()}#${n.id}.${String(n.className).slice(0, 40)} right=${r.right.toFixed(1)} w=${r.width.toFixed(1)}`); });
  return out.slice(0, 25).join('\n');
}));
await browser.close();
