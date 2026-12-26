const { app, BrowserWindow, Menu, Tray, ipcMain, nativeImage, net, protocol, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { Store } = require('./store');
const { createApi, parseLink, RobloxError } = require('./roblox-api');
const { Launcher } = require('./launcher');
const { signIn } = require('./login');
const desktop = require('./desktop');

const demo = !app.isPackaged && process.argv.includes('--demo') ? require('../../test/demo') : null;
if (process.env.RHA_DATA && !app.isPackaged) app.setPath('userData', process.env.RHA_DATA);

const RENDERER = path.join(__dirname, '..', 'renderer');
const isWindows = process.platform === 'win32';
const api = demo?.api ?? createApi();
let win, tray, store, launcher, quitting = false;
let trayText = { open: 'Open', quit: 'Quit' };

protocol.registerSchemesAsPrivileged([{ scheme: 'rha', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    showWindow();
    launchFromArgs(argv);
  });
  app.whenReady().then(start);
}

const launchArg = (argv) => argv.map((a) => /^--launch=(\d+)$/.exec(a)?.[1]).find(Boolean);

function launchFromArgs(argv) {
  const id = launchArg(argv);
  if (id && store.get(id)) launcher.launch([id]);
}

// ---------- accounts ----------

const avatarFile = (id) => path.join(app.getPath('userData'), 'avatars', `${id}.png`);

const readCookie = (account) => demo ? 'demo' : safeStorage.decryptString(Buffer.from(account.cookie, 'base64'));

function writeCookie(account, cookie) {
  account.cookie = demo ? '' : safeStorage.encryptString(cookie).toString('base64');
}

const keepCookie = (account) => (fresh) => { writeCookie(account, fresh); store.save(); };

async function getTicket(id) {
  const account = store.get(id);
  try {
    let cookie;
    try { cookie = readCookie(account); } catch { throw new RobloxError('login'); }
    return await api.authTicket(cookie, keepCookie(account));
  } catch (err) {
    if (err.code === 'login') { account.expired = true; store.save(); }
    throw err;
  }
}

async function refreshAvatar(account) {
  const png = await api.avatarPng(account.id);
  fs.mkdirSync(path.dirname(avatarFile(account.id)), { recursive: true });
  fs.writeFileSync(avatarFile(account.id), png);
  account.avatarAt = Date.now();
  store.save();
}

// What the window is allowed to know: never the cookie.
const publicState = () => ({
  accounts: store.accounts.map(({ cookie, shortcut, ...a }) => ({ ...a, shortcut: Boolean(shortcut) })),
  settings: store.settings,
  instances: launcher.status(),
  version: app.getVersion(),
});

function pushState() {
  if (win && !win.isDestroyed()) win.webContents.send('state', publicState());
}

const need = (id) => {
  const account = store.get(id);
  if (!account) throw new RobloxError('generic');
  return account;
};

const handlers = {
  getState: publicState,

  async addAccount() {
    if (!demo && !safeStorage.isEncryptionAvailable()) throw new RobloxError('generic');
    const cookie = await (demo?.signIn ?? signIn)(win);
    if (!cookie) return null;
    let latest = cookie;
    const me = await api.whoAmI(cookie, (fresh) => { latest = fresh; });
    let account = store.get(me.id);
    const known = Boolean(account);
    if (!known) {
      account = { id: me.id, nickname: '', bg: null, game: null, shortcut: null };
      store.accounts.push(account);
    }
    Object.assign(account, { username: me.username, displayName: me.displayName, expired: false });
    writeCookie(account, latest);
    store.save();
    await refreshAvatar(account).catch(() => {});
    pushState();
    return { id: me.id, known };
  },

  // Called when the window opens, so skins follow what people wear on Roblox.
  async refreshAccount(id) {
    await refreshAvatar(need(id));
    pushState();
  },

  updateAccount(id, patch) {
    const account = need(id);
    if (typeof patch?.nickname === 'string') account.nickname = patch.nickname.trim().slice(0, 24);
    if (typeof patch?.bg === 'string' && /^[a-z]{2,20}$/.test(patch.bg)) account.bg = patch.bg;
    if (patch && 'game' in patch) {
      const g = patch.game;
      account.game = g && /^\d+$/.test(g.placeId)
        ? {
          placeId: g.placeId, name: String(g.name).slice(0, 120),
          icon: /^https:\/\/[\w.-]+\.rbxcdn\.com\//.test(g.icon) ? g.icon : null,
          ...(/^[\w-]+$/.test(g.linkCode ?? '') ? { linkCode: g.linkCode } : {}),
        }
        : null;
    }
    store.save();
    pushState();
  },

  removeAccount(id) {
    const account = need(id);
    launcher.stop([account.id]);
    if (account.shortcut) desktop.removeShortcut(account);
    try { api.logout(readCookie(account)).catch(() => {}); } catch { /* unreadable: nothing to sign out */ }
    fs.rmSync(avatarFile(account.id), { force: true });
    store.accounts = store.accounts.filter((a) => a !== account);
    store.save();
    pushState();
  },

  launch(ids) {
    if (Array.isArray(ids)) launcher.launch(ids.map(String));
  },
  stop(ids) {
    if (Array.isArray(ids)) launcher.stop(ids.map(String));
  },
  closeRoblox: () => launcher.closeForeign(),
  getRoblox: () => shell.openExternal('https://www.roblox.com/download'),

  async searchGames(text, accountId) {
    const t = String(text).slice(0, 300).trim();
    if (!t) return [];
    if (parseLink(t) || /^https?:|roblox\.com/i.test(t)) {
      const account = need(accountId);
      return [await api.gameFromLink(t, readCookie(account), keepCookie(account))];
    }
    return api.searchGames(t);
  },

  updateSettings(patch) {
    store.updateSettings(patch);
    pushState();
  },

  setShortcut(id, icon) {
    const account = need(id);
    if (!isWindows && !demo) throw new RobloxError('windows');
    if (demo) account.shortcut = icon ? 'demo' : null;
    else if (icon) desktop.createShortcut(account, store.accounts, icon);
    else desktop.removeShortcut(account);
    store.save();
    pushState();
  },

  setAppIcon(dataUrl) {
    const img = desktop.imageFrom(dataUrl);
    win.setIcon(img);
    tray?.setImage(img.resize({ width: 32, height: 32, quality: 'best' }));
    fs.writeFileSync(path.join(app.getPath('userData'), 'icon.png'), img.toPNG());
    desktop.dressAppShortcut(dataUrl);
  },

  // Window buttons and tray follow the theme and the language.
  setChrome({ color, symbol, open, quit }) {
    if (isWindows && /^#[0-9a-f]{6}$/i.test(color) && /^#[0-9a-f]{6}$/i.test(symbol)) {
      win.setTitleBarOverlay({ color, symbolColor: symbol, height: 40 });
    }
    trayText = { open: String(open), quit: String(quit) };
    updateTray();
  },
};

for (const [name, fn] of Object.entries(handlers)) {
  ipcMain.handle(name, async (event, ...args) => {
    if (event.senderFrame !== win?.webContents.mainFrame) return { error: 'generic' };
    try {
      return { value: await fn(...args) };
    } catch (err) {
      if (!(err instanceof RobloxError)) console.error(name, err);
      return { error: err.code && err instanceof RobloxError ? err.code : 'generic' };
    }
  });
}

// ---------- window ----------

const iconImage = () => {
  const saved = path.join(app.getPath('userData'), 'icon.png');
  return nativeImage.createFromPath(fs.existsSync(saved) ? saved : path.join(RENDERER, 'icon.png'));
};

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 720, minHeight: 540, show: false, title: app.getName(),
    icon: iconImage(), backgroundColor: '#12304a', autoHideMenuBar: true,
    ...(isWindows ? { titleBarStyle: 'hidden', titleBarOverlay: { color: '#12304a', symbolColor: '#ffffff', height: 40 } } : {}),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  // Closing the hub would let Roblox go back to a single instance.
  win.on('close', (e) => {
    if (!quitting && tray && store.settings.closeToTray) { e.preventDefault(); win.hide(); }
  });
  win.on('closed', () => { win = null; });
  win.loadURL(`rha://app/index.html${demo ? demo.query() : ''}`);
}

function showWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function updateTray() {
  tray?.setContextMenu(Menu.buildFromTemplate([
    { label: trayText.open, click: showWindow },
    { type: 'separator' },
    { label: trayText.quit, click: () => { quitting = true; app.quit(); } },
  ]));
}

function serveFiles() {
  protocol.handle('rha', (req) => {
    const { pathname } = new URL(req.url);
    const id = /^\/avatar\/(\d+)$/.exec(pathname)?.[1];
    const file = id ? avatarFile(id) : path.join(RENDERER, path.normalize(decodeURIComponent(pathname)));
    if (!id && !file.startsWith(RENDERER + path.sep)) return new Response(null, { status: 403 });
    if (!fs.existsSync(file)) return new Response(null, { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

const notWindows = { findPlayer: async () => { throw new RobloxError('windows'); }, releaseCookieFile() {} };

function start() {
  if (isWindows) app.setAppUserModelId('app.rha.hub');
  store = new Store(app.getPath('userData'));
  const system = demo?.system ?? (isWindows ? require('./roblox-windows') : notWindows);
  launcher = new Launcher({
    system, getTicket: demo?.getTicket ?? getTicket, getAccount: (id) => store.get(id), getSettings: () => store.settings,
    ...(demo?.timing ?? {}),
  });
  launcher.on('change', pushState);
  launcher.on('failed', (info) => {
    pushState();
    if (win) { showWindow(); win.webContents.send('failed', info); }
  });
  demo?.seed(store, avatarFile);
  // Take the name early, before the person opens Roblox some other way.
  if (isWindows && !demo) try { system.holdSingleton(); } catch (err) { console.error(err); }

  serveFiles();
  createWindow();
  try {
    tray = new Tray(iconImage().resize({ width: 32, height: 32 }));
    tray.setToolTip(app.getName());
    tray.on('click', showWindow);
    updateTray();
  } catch { tray = null; }
  // Once the window listens, so problems can be shown.
  win.webContents.once('did-finish-load', () => launchFromArgs(process.argv));
}

app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => app.quit());
