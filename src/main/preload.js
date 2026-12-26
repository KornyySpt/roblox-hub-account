const { contextBridge, ipcRenderer } = require('electron');

const calls = ['getState', 'addAccount', 'refreshAccount', 'updateAccount', 'removeAccount', 'launch', 'stop',
  'closeRoblox', 'getRoblox', 'searchGames', 'updateSettings', 'setShortcut', 'setAppIcon', 'setChrome'];

contextBridge.exposeInMainWorld('rha', {
  ...Object.fromEntries(calls.map((name) => [name, (...args) => ipcRenderer.invoke(name, ...args)])),
  on: (channel, fn) => {
    if (['state', 'failed'].includes(channel)) ipcRenderer.on(channel, (_e, data) => fn(data));
  },
});
