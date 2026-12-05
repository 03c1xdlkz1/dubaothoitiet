const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('weatherDesktop', {
  chooseAudio: () => ipcRenderer.invoke('dialog:choose-audio'),
  saveCsv: (csv) => ipcRenderer.invoke('dialog:save-csv', csv),
  savePdf: () => ipcRenderer.invoke('dialog:save-pdf'),
  setStartup: (enabled) => ipcRenderer.invoke('app:set-startup', enabled),
  getStartup: () => ipcRenderer.invoke('app:get-startup'),
  notify: (title, body) => ipcRenderer.invoke('app:show-notification', { title, body }),
  openMaps: (latitude, longitude) => ipcRenderer.invoke('app:open-maps', { latitude, longitude }),
  setCompact: (enabled) => ipcRenderer.invoke('app:set-compact', enabled),
  showWidget: () => ipcRenderer.invoke('app:show-widget'),
  closeWidget: () => ipcRenderer.invoke('app:close-widget'),
  showMain: () => ipcRenderer.invoke('app:show-main'),
  checkUpdates: () => ipcRenderer.invoke('app:check-updates'),
  installUpdate: () => ipcRenderer.invoke('app:install-update'),
  getVersion: () => ipcRenderer.invoke('app:version'),
  setWidgetData: (data) => ipcRenderer.invoke('app:set-widget-data', data),
  getWidgetData: () => ipcRenderer.invoke('app:widget-data'),
  onRefresh: (callback) => ipcRenderer.on('app:refresh', callback),
  onTogglePlayback: (callback) => ipcRenderer.on('app:toggle-playback', callback),
  onUpdateStatus: (callback) => ipcRenderer.on('app:update-status', (_event, payload) => callback(payload)),
  onUpdateReady: (callback) => ipcRenderer.on('app:update-ready', (_event, payload) => callback(payload)),
  onWidgetUpdate: (callback) => ipcRenderer.on('widget:update', (_event, payload) => callback(payload))
});
