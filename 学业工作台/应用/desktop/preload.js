const { contextBridge, ipcRenderer } = require('electron');

const api = {
  isDesktop: true,
  openSettings: () => ipcRenderer.invoke('desktop:open-settings'),
  notify: (title, body) => ipcRenderer.invoke('desktop:notify', { title, body }),
  info: () => ipcRenderer.invoke('desktop:info'),
  getPrefs: () => ipcRenderer.invoke('desktop:get-prefs'),
  setPref: (key, value) => ipcRenderer.invoke('desktop:set-pref', key, value),
  openDataDir: () => ipcRenderer.invoke('desktop:open-data'),
  openWebRoot: () => ipcRenderer.invoke('desktop:open-webroot'),
  backup: () => ipcRenderer.invoke('desktop:backup'),
  restore: () => ipcRenderer.invoke('desktop:restore'),
  soundCommand: (action) => ipcRenderer.invoke('desktop:sound-command', action),
  reportSoundState: (state) => ipcRenderer.send('desktop:sound-state', state),
  reload: () => ipcRenderer.invoke('desktop:reload'),
  quit: () => ipcRenderer.invoke('desktop:quit')
};

contextBridge.exposeInMainWorld('WBDesktop', api);

