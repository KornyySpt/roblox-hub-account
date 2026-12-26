const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApi, parseLink, buildLaunchUri, RobloxError } = require('../src/main/roblox-api');
const { Launcher } = require('../src/main/launcher');
const { Store } = require('../src/main/store');
const { makeIco } = require('../src/main/ico');

const themes = import('../src/renderer/themes.js');
const dir = path.join(__dirname, '..', 'src', 'renderer', 'locales');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('Christmas lasts all December and then leaves', async () => {
  const { eventOn } = await themes;
  for (let d = 1; d <= 31; d++) assert.equal(eventOn(new Date(2026, 11, d)).theme.id, 'christmas');
  assert.equal(eventOn(new Date(2027, 0, 1)).theme.id, 'newyear');
  assert.equal(eventOn(new Date(2026, 10, 30)).theme.id, 'classic');
});

test('moving feasts fall on the right days', async () => {
  const { eventOn } = await themes;
  const on = (y, m, d) => eventOn(new Date(y, m - 1, d)).theme.id;
  assert.equal(on(2026, 2, 17), 'lunar');
  assert.equal(on(2026, 4, 5), 'easter');
  assert.equal(on(2027, 3, 28), 'easter');
  assert.equal(on(2026, 11, 26), 'thanksgiving');
  assert.equal(on(2026, 11, 8), 'diwali');
  assert.equal(on(2026, 9, 25), 'midautumn');
  assert.equal(on(2027, 2, 14), 'valentine');
  assert.equal(on(2028, 10, 31), 'halloween');
});

test('every language has every text, placeholder and theme name', async () => {
  const { THEMES } = await themes;
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const en = read('en.json');
  const holes = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  const files = fs.readdirSync(dir);
  assert.equal(files.length, 22);
  for (const f of files) {
    const words = read(f);
    assert.deepEqual(Object.keys(words), Object.keys(en), f);
    for (const k of Object.keys(en)) if (k !== 'themes') assert.equal(holes(words[k]), holes(en[k]), `${f} ${k}`);
    for (const th of THEMES) assert.ok(words.themes[th.id], `${f} ${th.id}`);
  }
});

test('game links', () => {
  assert.deepEqual(parseLink('https://www.roblox.com/games/4924922222/Brookhaven'), { placeId: '4924922222' });
  assert.deepEqual(parseLink('roblox.com/fr/games/123456/x?privateServerLinkCode=99'), { placeId: '123456', linkCode: '99' });
  assert.deepEqual(parseLink('https://www.roblox.com/share?code=abc123&type=Server'), { shareCode: 'abc123' });
  assert.equal(parseLink('https://roblox.com.evil.net/games/123456'), null);
  assert.equal(parseLink('pizza'), null);
});

test('launch address', () => {
  const home = buildLaunchUri({ ticket: 'T', game: null, trackerId: '7', now: 5 });
  assert.match(home, /^roblox-player:1\+launchmode:app\+gameinfo:T\+launchtime:5\+browsertrackerid:7/);
  const play = buildLaunchUri({ ticket: 'T', game: { placeId: '42', linkCode: 'L' }, trackerId: '7', now: 5 });
  const url = new URL(decodeURIComponent(/placelauncherurl:([^+]+)/.exec(play)[1]));
  assert.equal(url.searchParams.get('request'), 'RequestPrivateGame');
  assert.equal(url.searchParams.get('placeId'), '42');
  assert.equal(url.searchParams.get('linkCode'), 'L');
});

test('a ticket request answers the token challenge and keeps a rotated cookie', async () => {
  const seen = [];
  const fresh = 'x'.repeat(120);
  const api = createApi({ fetch: async (url, opts) => {
    seen.push(opts.headers);
    return opts.headers['X-CSRF-TOKEN']
      ? new Response('{}', { headers: { 'rbx-authentication-ticket': 'TICKET', 'set-cookie': `.ROBLOSECURITY=${fresh}; path=/` } })
      : new Response('{}', { status: 403, headers: { 'x-csrf-token': 'abc' } });
  } });
  let saved;
  assert.equal(await api.authTicket('old', (c) => { saved = c; }), 'TICKET');
  assert.equal(seen[1]['X-CSRF-TOKEN'], 'abc');
  assert.equal(saved, fresh);
});

test('avatar downloads never carry the cookie, and a dead session is reported', async () => {
  const calls = [];
  const api = createApi({ fetch: async (url, opts) => {
    calls.push([url, opts.headers]);
    if (url.includes('users/avatar')) return Response.json({ data: [{ state: 'Completed', imageUrl: 'https://tr.rbxcdn.com/a.png' }] });
    if (url.includes('authenticated')) return new Response('', { status: 401 });
    return new Response('png');
  } });
  await api.avatarPng('1');
  assert.ok(calls.every(([, h]) => !h.Cookie));
  await assert.rejects(api.whoAmI('c'), (e) => e instanceof RobloxError && e.code === 'login');
});

function fakeSystem(extra = {}) {
  const pids = new Set();
  let next = 100;
  return {
    pids, started: [], findPlayer: async () => 'x.exe', holdSingleton: () => true, holdCookieFile() {}, releaseCookieFile() {},
    async startPlayer(_exe, uri) { this.started.push(uri); pids.add(next++); },
    listPlayers: async () => [...pids], stopPlayer: (p) => pids.delete(p), ...extra,
  };
}
const makeLauncher = (system, opts = {}) => new Launcher({
  system, getTicket: async (id) => `ticket-${id}`, getAccount: (id) => ({ id, game: null }),
  getSettings: () => ({ launchDelay: 0, separateAccounts: true }), pollMs: 5, openTimeoutMs: 100, ...opts,
});

test('several accounts run together, each with its own ticket and process', async () => {
  const system = fakeSystem();
  const l = makeLauncher(system);
  l.launch(['1', '2', '3']);
  await wait(150);
  const s = l.status();
  assert.deepEqual(Object.values(s).map((i) => i.status), ['running', 'running', 'running']);
  assert.equal(new Set(Object.values(s).map((i) => i.pid)).size, 3);
  assert.ok(system.started[1].includes('ticket-2'));
  l.stop(['2']);
  assert.ok(!system.pids.has(s[2].pid) && system.pids.has(s[1].pid));
  system.pids.delete(s[1].pid); // closed by hand
  await wait(40);
  assert.deepEqual(Object.keys(l.status()), ['3']);
  l.stop(['3']);
});

test('one bad account does not stop the others; a foreign Roblox stops all', async () => {
  const failed = [];
  const l = makeLauncher(fakeSystem(), { getTicket: async (id) => { if (id === '1') throw new RobloxError('login'); return 't'; } });
  l.on('failed', (f) => failed.push(f));
  l.launch(['1', '2']);
  await wait(80);
  assert.deepEqual(failed, [{ id: '1', code: 'login' }]);
  assert.equal(l.status()[2].status, 'running');
  l.stop(['2']);

  const blocked = makeLauncher(fakeSystem({ holdSingleton: () => false }));
  blocked.on('failed', (f) => failed.push(f));
  blocked.launch(['1', '2']);
  await wait(30);
  assert.equal(failed.at(-1).code, 'blocked');
  assert.deepEqual(blocked.status(), {});
});

test('Roblox that never opens is reported', async () => {
  const l = makeLauncher(fakeSystem({ startPlayer: async () => {} }));
  let code;
  l.on('failed', (f) => { code = f.code; });
  l.launch(['1']);
  await wait(200);
  assert.equal(code, 'timeout');
});

test('settings survive a restart and reject nonsense', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rha-'));
  new Store(tmp).updateSettings({ lang: 'fr', tileSize: 9999, animations: 'yes', other: 1 });
  const s = new Store(tmp).settings;
  assert.equal(s.lang, 'fr');
  assert.equal(s.tileSize, 190);
  assert.equal(s.animations, true);
  assert.ok(!('other' in s));
  fs.rmSync(tmp, { recursive: true });
});

test('ico header', () => {
  const ico = makeIco([{ size: 256, png: Buffer.from('abc') }, { size: 16, png: Buffer.from('de') }]);
  assert.equal(ico.readUInt16LE(4), 2);
  assert.equal(ico[6], 0);
  assert.equal(ico.subarray(ico.readUInt32LE(6 + 16 + 12)).toString(), 'de');
});
