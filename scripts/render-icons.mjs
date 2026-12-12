// Renders the OffSwitch mark to assets/icon.png (1024, opaque) and assets/splash-icon.png + favicon.png.
// Usage: node scripts/render-icons.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../assets/', import.meta.url).pathname;

const mark = (size, bg) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232C44"/><stop offset="1" stop-color="#0E1322"/></linearGradient>
    <linearGradient id="on" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC889"/><stop offset=".55" stop-color="#F6A852"/><stop offset="1" stop-color="#E07B36"/></linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="38"/></filter>
  </defs>
  ${bg ? '<rect width="1024" height="1024" fill="url(#bg)"/>' : ''}
  <rect x="222" y="232" width="580" height="290" rx="86" fill="#F6A852" opacity=".55" filter="url(#glow)"/>
  <rect x="222" y="232" width="580" height="290" rx="86" fill="url(#on)"/>
  <rect x="222" y="552" width="275" height="240" rx="70" fill="#56637F"/>
  <rect x="527" y="552" width="275" height="240" rx="70" fill="#4A5670"/>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, size, bg] of [['icon.png', 1024, true], ['splash-icon.png', 512, false], ['favicon.png', 64, true]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:${bg ? '#0E1322' : 'transparent'}">${mark(size, bg)}</body></html>`);
  await page.screenshot({ path: out + file, omitBackground: !bg, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('wrote', file);
}
await browser.close();
