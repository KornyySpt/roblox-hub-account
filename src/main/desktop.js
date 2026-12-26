// Desktop shortcuts and icons.
const { app, nativeImage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { makeIco } = require('./ico');

const iconDir = () => path.join(app.getPath('userData'), 'icons');
const baseArgs = () => (app.isPackaged ? '' : `"${app.getAppPath()}" `);

function imageFrom(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,') || dataUrl.length > 3e6) throw new Error('bad image');
  const img = nativeImage.createFromDataURL(dataUrl);
  if (img.isEmpty()) throw new Error('bad image');
  return img;
}

// Explorer caches icons by path, so every new picture gets a new file name.
function writeIcon(name, dataUrl) {
  const img = imageFrom(dataUrl);
  const images = [256, 64, 48, 32, 16].map((size) => ({
    size, png: img.resize({ width: size, height: size, quality: 'best' }).toPNG(),
  }));
  fs.mkdirSync(iconDir(), { recursive: true });
  removeIcons(name);
  const file = path.join(iconDir(), `${name}-${Date.now()}.ico`);
  fs.writeFileSync(file, makeIco(images));
  return file;
}

function removeIcons(name) {
  if (!fs.existsSync(iconDir())) return;
  for (const f of fs.readdirSync(iconDir())) {
    if (f.startsWith(`${name}-`)) fs.rmSync(path.join(iconDir(), f), { force: true });
  }
}

function shortcutName(account, accounts) {
  const label = (a) => (a.nickname || a.displayName || a.username).replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/[. ]+$/, '').trim() || a.username;
  const mine = label(account);
  const twin = accounts.some((a) => a.id !== account.id && label(a).toLowerCase() === mine.toLowerCase());
  return `${twin ? `${mine} (${account.username})` : mine} - RHA.lnk`;
}

function createShortcut(account, accounts, dataUrl) {
  const icon = writeIcon(`account-${account.id}`, dataUrl);
  const file = path.join(app.getPath('desktop'), shortcutName(account, accounts));
  // Overwriting in place keeps the icon where the person put it on the desktop.
  if (account.shortcut && account.shortcut !== file) fs.rmSync(account.shortcut, { force: true });
  const ok = shell.writeShortcutLink(file, 'create', {
    target: process.execPath, args: `${baseArgs()}--launch=${account.id}`, icon, iconIndex: 0,
    description: `Roblox Hub Account: ${account.username}`,
  });
  if (!ok) throw new Error('shortcut');
  account.shortcut = file;
}

function removeShortcut(account) {
  if (account.shortcut) fs.rmSync(account.shortcut, { force: true });
  account.shortcut = null;
  removeIcons(`account-${account.id}`);
}

// Gives the hub's own desktop shortcut the logo of the current event.
function dressAppShortcut(dataUrl) {
  const file = path.join(app.getPath('desktop'), `${app.getName()}.lnk`);
  if (process.platform !== 'win32' || !app.isPackaged || !fs.existsSync(file)) return;
  shell.writeShortcutLink(file, 'update', { target: process.execPath, icon: writeIcon('app', dataUrl), iconIndex: 0 });
}

module.exports = { imageFrom, createShortcut, removeShortcut, dressAppShortcut, shortcutName };
