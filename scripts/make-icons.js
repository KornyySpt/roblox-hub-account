// Draws the packaged app's icon (classic logo) and the demo skins from SVG.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { makeIco } = require('../src/main/ico');

const root = path.join(__dirname, '..');
const skins = { 156: ['#ffd28a', '#3f8df5', '#2b3a67', '#6b4226'], 261: ['#f0b48a', '#b35cf0', '#3a2a7c', '#2a1a4a'], 314: ['#ffd9a8', '#ef4b43', '#26407a', '#f5b829'], 427: ['#fbe0c8', '#ffffff', '#5fa8d8', '#ff8a3d'], 583: ['#c98a5a', '#5fc85f', '#7a4a2a', '#222'] };
const skin = ([face, shirt, legs, hair]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420"><g stroke="#1b2340" stroke-width="7" stroke-linejoin="round"><rect x="150" y="288" width="56" height="112" rx="8" fill="${legs}"/><rect x="214" y="288" width="56" height="112" rx="8" fill="${legs}"/><g transform="rotate(14 122 180)"><rect x="92" y="172" width="52" height="120" rx="12" fill="${shirt}"/><rect x="92" y="256" width="52" height="38" rx="10" fill="${face}"/></g><g transform="rotate(-150 300 190)"><rect x="272" y="178" width="52" height="120" rx="12" fill="${shirt}"/><rect x="272" y="262" width="52" height="38" rx="10" fill="${face}"/></g><rect x="146" y="168" width="128" height="126" rx="12" fill="${shirt}"/><rect x="156" y="62" width="108" height="104" rx="26" fill="${face}"/><path d="M148 104Q140 38 210 40T272 104Q250 72 226 86Q196 66 148 104Z" fill="${hair}"/></g><circle cx="190" cy="118" r="7" fill="#1b2340"/><circle cx="230" cy="118" r="7" fill="#1b2340"/><path d="M190 136Q210 154 230 136" fill="none" stroke="#1b2340" stroke-width="6" stroke-linecap="round"/><path d="M186 230L210 206L234 230L210 254Z" fill="#fff" opacity=".7"/></svg>`;

(async () => {
  const { logo } = await import('../src/renderer/art.js');
  const { themeById } = await import('../src/renderer/themes.js');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const draw = async (svg, size) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    return page.screenshot({ omitBackground: true });
  };
  const classic = logo(themeById('classic'));
  fs.writeFileSync(path.join(root, 'src/renderer/icon.png'), await draw(classic, 256));
  const images = [];
  for (const size of [256, 128, 64, 48, 32, 16]) images.push({ size, png: await draw(classic, size) });
  fs.writeFileSync(path.join(root, 'build/icon.ico'), makeIco(images));
  fs.mkdirSync(path.join(root, 'test/avatars'), { recursive: true });
  for (const [id, colors] of Object.entries(skins)) fs.writeFileSync(path.join(root, `test/avatars/${id}.png`), await draw(skin(colors), 420));
  await browser.close();
})();
