// Opens Roblox's real sign-in page in its own empty session and waits for the account.
// The password is typed on roblox.com; this app never sees it.
const { BrowserWindow, session } = require('electron');

function signIn(parent) {
  return new Promise((resolve) => {
    const ses = session.fromPartition(`signin-${Date.now()}`); // in memory only
    ses.setPermissionRequestHandler((_wc, _perm, done) => done(false));
    const win = new BrowserWindow({
      parent, width: 520, height: 760, autoHideMenuBar: true, title: 'Roblox', backgroundColor: '#ffffff',
      webPreferences: { session: ses, sandbox: true, contextIsolation: true, nodeIntegration: false },
    });
    let done = false;
    const finish = (cookie) => {
      if (done) return;
      done = true;
      resolve(cookie);
      if (!win.isDestroyed()) win.close();
      ses.clearStorageData().catch(() => {});
    };
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\/([\w-]+\.)*roblox\.com\//.test(url)) win.loadURL(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (e, url) => {
      if (!/^https:\/\/([\w-]+\.)*roblox\.com\//.test(url)) e.preventDefault();
    });
    ses.cookies.on('changed', (_e, c, _cause, removed) => {
      if (!removed && c.name === '.ROBLOSECURITY' && /(^|\.)roblox\.com$/.test(c.domain) && c.value.length > 100) finish(c.value);
    });
    win.on('closed', () => finish(null));
    win.loadURL('https://www.roblox.com/login').catch(() => {});
  });
}

module.exports = { signIn };
