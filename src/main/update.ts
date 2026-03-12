import { autoUpdater } from 'electron-updater';
import log from 'electron-log';
import { ipcMain, BrowserWindow } from 'electron';

// Configure logging
log.transports.file.level = 'debug';
autoUpdater.logger = log;
autoUpdater.autoDownload = false; // Set to false to allow user to choose when to download

let currentWin: BrowserWindow | null = null;

function sendStatusToWindow(text: string, data?: any) {
  log.info(text, data);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-message', { message: text, data });
  }
}

// Set up event listeners once
autoUpdater.on('checking-for-update', () => {
  sendStatusToWindow('Checking for update...');
});

autoUpdater.on('update-available', (info) => {
  sendStatusToWindow('Update available.', info);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-available', info);
  }
});

autoUpdater.on('update-not-available', (info) => {
  sendStatusToWindow('Update not available.', info);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-not-available', info);
  }
});

autoUpdater.on('error', (err) => {
  sendStatusToWindow('Error in auto-updater. ' + err);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-error', err.toString());
  }
});

autoUpdater.on('download-progress', (progressObj) => {
  let log_message = "Download speed: " + progressObj.bytesPerSecond;
  log_message = log_message + ' - Downloaded ' + progressObj.percent + '%';
  log_message = log_message + ' (' + progressObj.transferred + "/" + progressObj.total + ')';
  sendStatusToWindow(log_message, progressObj);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-download-progress', progressObj);
  }
});

autoUpdater.on('update-downloaded', (info) => {
  sendStatusToWindow('Update downloaded', info);
  if (currentWin && !currentWin.isDestroyed()) {
    currentWin.webContents.send('update-downloaded', info);
  }
});

// IPC Handlers - register once
let handlersRegistered = false;

export function setupUpdater(win: BrowserWindow) {
  currentWin = win;
  log.info('App starting... Updater setup for window');

  if (!handlersRegistered) {
    ipcMain.handle('check-for-update', () => {
      log.info('Checking for update manually...');
      return autoUpdater.checkForUpdates();
    });

    ipcMain.handle('download-update', () => {
      log.info('Downloading update...');
      return autoUpdater.downloadUpdate();
    });

    ipcMain.handle('quit-and-install', () => {
      log.info('Quitting and installing...');
      autoUpdater.quitAndInstall();
    });

    handlersRegistered = true;
  }
}
