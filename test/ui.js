// Drives the real window in demo mode. On Linux: xvfb-run npm run test:ui
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');

// The app's content policy forbids eval, which page.waitForFunction relies on.
async function until(page, check) {
  for (const end = Date.now() + 8000; Date.now() < end;) {
    if (await page.evaluate(check)) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`never happened: ${check}`);
}

(async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'rha-ui-'));
  const open = async (...args) => {
    const app = await _electron.launch({
      executablePath: require('electron'), args: [path.join(__dirname, '..'), '--demo', '--no-sandbox', ...args],
      env: { ...process.env, RHA_DATA: data, RHA_DATE: '2026-12-25' },
    });
    const page = await app.firstWindow();
    page.on('pageerror', (e) => { throw e; });
    return { app, page };
  };
  const text = (page, sel) => page.locator(sel).first().textContent();

  let { app, page } = await open();
  await page.waitForSelector('.tile:not(.add)');
  assert.equal(await text(page, '#launchAll'), 'Launch all');
  assert.match(await text(page, '#event'), /^Christmas/);

  await page.click('.pick >> nth=0');
  await page.click('.pick >> nth=1');
  assert.equal(await text(page, '#launchAll'), 'Launch 2');
  await page.evaluate(() => window.rha.updateSettings({ launchDelay: 0 }));
  await page.click('#launchAll');
  await until(page, () => document.querySelectorAll('.tile.running').length === 2);
  await page.click('#stopAll');
  await until(page, () => !document.querySelector('.tile.running'));

  await page.click('.add');
  await until(page, () => document.querySelectorAll('.tile:not(.add)').length === 5);

  await page.click('.edit-btn >> nth=0');
  await page.fill('#nickname', 'Main');
  await page.click('#swatches button >> nth=8');
  await page.fill('#gameSearch', 'pizza');
  await page.click('.results .game');
  await until(page, () => document.querySelector('#currentGame').textContent === 'Pizza Town');
  await page.click('#editorDone');
  await until(page, () => document.querySelector('.name').textContent === 'Main');

  await page.click('#langBtn');
  await page.click('#langs [lang=fr]');
  await until(page, () => document.querySelector('#launchAll').textContent === 'Tout lancer');
  assert.match(await text(page, '#event'), /^Noël · Jusqu'au 31 décembre/);

  await page.click('#settingsBtn');
  await page.fill('#tileSize', '250');
  await page.click('#shortcutList .switch >> nth=0');
  await until(page, async () => (await window.rha.getState()).value.accounts[0].shortcut);
  await page.click('#themes button >> nth=2');
  await until(page, async () => (await window.rha.getState()).value.settings.theme !== 'auto');
  const sent = JSON.stringify(await page.evaluate(() => window.rha.getState()));
  assert.ok(!sent.includes('cookie'), 'cookies stay out of the window');
  await app.close();

  // Everything is still there, and a desktop shortcut's argument launches its account.
  ({ app, page } = await open('--launch=261'));
  await until(page, () => document.querySelectorAll('.tile.running').length === 1);
  assert.equal(await text(page, '.tile.running .name'), 'LunaPixel');
  assert.equal(await text(page, '.name'), 'Main');
  assert.equal(await page.evaluate(() => document.querySelector('.tile').offsetWidth), 250);
  await page.click('.edit-btn >> nth=0');
  await page.click('#removeBtn');
  await page.click('#confirmYes');
  await until(page, () => document.querySelectorAll('.tile:not(.add)').length === 4);
  await app.close();
  fs.rmSync(data, { recursive: true, force: true });
  console.log('UI ok');
})().catch((err) => { console.error(err); process.exit(1); });
