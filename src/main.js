const { app, BrowserWindow, Menu, Tray, Notification, dialog, ipcMain, shell, globalShortcut, nativeImage, session } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('node:path');
const fs = require('node:fs/promises');

let mainWindow;
let widgetWindow;
let splashWindow;
let tray;
let quitting = false;
let widgetWeather = { temperature: '--', city: 'Thời tiết', icon: '🌤️' };

const iconPath = path.join(__dirname, '..', 'assets', 'icon.ico');
const trayImage = nativeImage.createFromDataURL(
  'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="13" fill="#f7b955"/><path d="M8 22a7 7 0 0 1 13-4 5 5 0 0 1 2 9H9a4 4 0 0 1-1-5z" fill="#eaf4ff"/></svg>').toString('base64')
);

function sendToMain(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(channel, payload);
}

function createWidget() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.show();
    return;
  }
  widgetWindow = new BrowserWindow({
    width: 235,
    height: 118,
    minWidth: 200,
    minHeight: 100,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  widgetWindow.loadFile(path.join(__dirname, 'widget.html'));
  widgetWindow.once('ready-to-show', () => widgetWindow.show());
  widgetWindow.on('closed', () => { widgetWindow = null; });
}

function toggleMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return createMainWindow();
  if (mainWindow.isVisible()) mainWindow.hide();
  else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createTray() {
  tray = new Tray(trayImage);
  tray.setToolTip('Dự báo thời tiết');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Mở ứng dụng', click: toggleMainWindow },
    { label: 'Widget thời tiết', click: createWidget },
    { type: 'separator' },
    { label: 'Thoát', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('double-click', toggleMainWindow);
}

function createMainWindow() {
  splashWindow = new BrowserWindow({
    width: 360,
    height: 220,
    frame: false,
    resizable: false,
    center: true,
    show: false,
    backgroundColor: '#0c111b',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
  splashWindow.once('ready-to-show', () => splashWindow.show());
  splashWindow.on('closed', () => { splashWindow = null; });

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 900,
    minHeight: 650,
    show: false,
    backgroundColor: '#0c111b',
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
  });
  mainWindow.on('close', (event) => {
    if (!quitting && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; });

  const menu = Menu.buildFromTemplate([
    {
      label: 'Ứng dụng',
      submenu: [
        { label: 'Làm mới thời tiết', accelerator: 'CmdOrCtrl+R', click: () => sendToMain('app:refresh') },
        { label: 'Widget thời tiết', click: createWidget },
        { type: 'separator' },
        { label: 'Kiểm tra cập nhật', click: () => checkForUpdates() },
        { type: 'separator' },
        { label: 'Thoát', accelerator: 'Alt+F4', click: () => { quitting = true; app.quit(); } }
      ]
    },
    {
      label: 'Chỉnh sửa',
      submenu: [
        { role: 'undo', label: 'Hoàn tác' },
        { role: 'redo', label: 'Làm lại' },
        { type: 'separator' },
        { role: 'cut', label: 'Cắt' },
        { role: 'copy', label: 'Sao chép' },
        { role: 'paste', label: 'Dán' },
        { role: 'selectAll', label: 'Chọn tất cả' }
      ]
    },
    { label: 'Cửa sổ', submenu: [{ role: 'minimize', label: 'Thu nhỏ' }, { role: 'close', label: 'Đóng' }] }
  ]);
  Menu.setApplicationMenu(menu);
}

function checkForUpdates() {
  if (!app.isPackaged) {
    sendToMain('app:update-status', { message: 'Cập nhật tự động chỉ hoạt động trong bản đã cài đặt.' });
    return;
  }
  autoUpdater.checkForUpdates().catch((error) => {
    sendToMain('app:update-status', { message: `Không thể kiểm tra cập nhật: ${error.message}` });
  });
}

app.whenReady().then(() => {
  app.setAppUserModelId('vn.dubaothoitiet.desktop');
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(permission === 'geolocation' && webContents.getURL().startsWith('file://'));
  });
  createMainWindow();
  createTray();
  globalShortcut.register('CommandOrControl+Alt+Space', () => sendToMain('app:toggle-playback'));
  globalShortcut.register('CommandOrControl+Alt+R', () => sendToMain('app:refresh'));

  if (app.isPackaged) {
    autoUpdater.autoDownload = true;
    autoUpdater.on('checking-for-update', () => sendToMain('app:update-status', { message: 'Đang kiểm tra cập nhật…' }));
    autoUpdater.on('update-available', (info) => sendToMain('app:update-status', { message: `Đã tìm thấy bản cập nhật ${info.version}. Đang tải…` }));
    autoUpdater.on('update-not-available', () => sendToMain('app:update-status', { message: 'Bạn đang dùng phiên bản mới nhất.' }));
    autoUpdater.on('download-progress', (progress) => sendToMain('app:update-status', { message: `Đang tải cập nhật: ${Math.round(progress.percent)}%` }));
    autoUpdater.on('update-downloaded', () => sendToMain('app:update-ready', { message: 'Bản cập nhật đã sẵn sàng. Khởi động lại để cài đặt.' }));
    autoUpdater.on('error', (error) => sendToMain('app:update-status', { message: `Cập nhật lỗi: ${error.message}` }));
    checkForUpdates();
  }
});

app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {
  if (!tray) app.quit();
});

app.on('activate', () => {
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  } else createMainWindow();
});

ipcMain.handle('dialog:choose-audio', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Chọn nhạc',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Tệp âm thanh', extensions: ['mp3', 'wav'] }]
  });
  if (result.canceled) return [];
  return result.filePaths.map((filePath) => ({
    name: path.basename(filePath),
    url: require('node:url').pathToFileURL(filePath).href
  }));
});

ipcMain.handle('dialog:save-csv', async (_event, csv) => {
  if (typeof csv !== 'string' || csv.length > 10_000_000) throw new Error('Dữ liệu CSV không hợp lệ.');
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Xuất dữ liệu thời tiết',
    defaultPath: 'lich-su-thoi-tiet.csv',
    filters: [{ name: 'CSV', extensions: ['csv'] }]
  });
  if (result.canceled || !result.filePath) return false;
  await fs.writeFile(result.filePath, '\uFEFF' + csv, 'utf8');
  return true;
});

ipcMain.handle('dialog:save-pdf', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Xuất báo cáo PDF',
    defaultPath: 'bao-cao-thoi-tiet.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (result.canceled || !result.filePath) return false;
  const pdf = await mainWindow.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
  await fs.writeFile(result.filePath, pdf);
  return true;
});

ipcMain.handle('app:set-startup', (_event, enabled) => {
  if (typeof enabled !== 'boolean') throw new Error('Giá trị tự khởi động không hợp lệ.');
  app.setLoginItemSettings({ openAtLogin: enabled, path: app.getPath('exe'),   args: [] });
  return app.getLoginItemSettings().openAtLogin;
});
ipcMain.handle('app:get-startup', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('app:show-notification', (_event, { title, body }) => {
  if (typeof title !== 'string' || typeof body !== 'string') throw new Error('Thông báo không hợp lệ.');
  if (Notification.isSupported()) new Notification({ title: title.slice(0, 100), body: body.slice(0, 250) }).show();
});
ipcMain.handle('app:widget-data', () => widgetWeather);
ipcMain.handle('app:set-widget-data', (_event, data) => {
  if (!data || typeof data.temperature !== 'string' || typeof data.city !== 'string' || typeof data.icon !== 'string') {
    throw new Error('Dữ liệu widget không hợp lệ.');
  }
  widgetWeather = {
    temperature: data.temperature.slice(0, 12),
    city: data.city.slice(0, 80),
    icon: data.icon.slice(0, 8)
  };
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.webContents.send('widget:update', widgetWeather);
});
ipcMain.handle('app:open-maps', async (_event, { latitude, longitude }) => {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    throw new Error('Tọa độ không hợp lệ.');
  }
  await shell.openExternal(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`);
});
ipcMain.handle('app:set-compact', (_event, enabled) => {
  if (typeof enabled !== 'boolean' || !mainWindow) return;
  mainWindow.setSize(enabled ? 480 : 1280, enabled ? 380 : 850);
  mainWindow.setMinimumSize(enabled ? 380 : 900, enabled ? 320 : 650);
});
ipcMain.handle('app:show-widget', () => createWidget());
ipcMain.handle('app:close-widget', () => {
  if (widgetWindow && !widgetWindow.isDestroyed()) widgetWindow.close();
});
ipcMain.handle('app:show-main', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
  }
});
ipcMain.handle('app:check-updates', () => checkForUpdates());
ipcMain.handle('app:install-update', () => {
  if (app.isPackaged) autoUpdater.quitAndInstall();
});
ipcMain.handle('app:version', () => app.getVersion());
