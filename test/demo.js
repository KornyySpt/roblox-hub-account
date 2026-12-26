// Stands in for Roblox when developing: `npm run demo`. Never part of the packaged app.
const fs = require('node:fs');
const path = require('node:path');

const people = [['156', 'BlockyBen', 'mint'], ['261', 'LunaPixel', 'galaxy'], ['314', 'CaptainCube', 'sky'], ['427', 'SnowyFox', 'berry'], ['583', 'TurboTaco', 'lemon']];
const games = ['Sky Island Tycoon', 'Pizza Town', 'Tower of Jumps', 'Pet Parade'].map((name, i) => ({ placeId: String(1000 + i), name, icon: null }));
const running = new Set();
const skin = (id) => fs.readFileSync(path.join(__dirname, 'avatars', `${id}.png`));

module.exports = {
  timing: { pollMs: 300, openTimeoutMs: 5000 },
  query: () => (process.env.RHA_DATE ? `?date=${process.env.RHA_DATE}` : ''),
  signIn: async () => 'demo',
  getTicket: async () => 'demo-ticket',
  api: {
    whoAmI: async () => ({ id: '583', username: 'TurboTaco', displayName: 'TurboTaco' }),
    avatarPng: async (id) => skin(id),
    logout: async () => {},
    searchGames: async (q) => games.filter((g) => g.name.toLowerCase().includes(q.toLowerCase())),
    gameFromLink: async () => games[0],
  },
  system: {
    findPlayer: async () => 'demo', holdSingleton: () => true, holdCookieFile() {}, releaseCookieFile() {},
    startPlayer: async () => { running.add(1000 + Math.floor(Math.random() * 1e6)); },
    listPlayers: async () => [...running],
    stopPlayer: (pid) => running.delete(pid),
  },
  seed(store, avatarFile) {
    if (store.accounts.length || process.env.RHA_EMPTY) return;
    for (const [id, name, bg] of people.slice(0, 4)) {
      fs.mkdirSync(path.dirname(avatarFile(id)), { recursive: true });
      fs.writeFileSync(avatarFile(id), skin(id));
      store.accounts.push({ id, username: name, displayName: name, nickname: '', bg, game: id === '314' ? games[0] : null, shortcut: null, cookie: '' });
    }
    store.save();
  },
};
