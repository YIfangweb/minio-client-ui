import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('mc', {
  version: () => ipcRenderer.invoke('mc:version'),
  command: (args: string[]) => ipcRenderer.invoke('mc:command', args),
  listAliases: () => ipcRenderer.invoke('mc:alias:list'),
  ls: (target: string) => ipcRenderer.invoke('mc:ls', target),
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),
  createTempFile: (content: string) => ipcRenderer.invoke('mc:createTempFile', content),
})

contextBridge.exposeInMainWorld('updater', {
  checkForUpdate: () => ipcRenderer.invoke('check-for-update'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  quitAndInstall: () => ipcRenderer.invoke('quit-and-install'),
  onUpdateAvailable: (callback: (event: any, info: any) => void) => ipcRenderer.on('update-available', callback),
  onUpdateNotAvailable: (callback: (event: any, info: any) => void) => ipcRenderer.on('update-not-available', callback),
  onUpdateError: (callback: (event: any, err: any) => void) => ipcRenderer.on('update-error', callback),
  onDownloadProgress: (callback: (event: any, progress: any) => void) => ipcRenderer.on('update-download-progress', callback),
  onUpdateDownloaded: (callback: (event: any, info: any) => void) => ipcRenderer.on('update-downloaded', callback),
  // Clean up listeners if needed, though usually not strictly necessary for simple apps
  removeAllListeners: (channel: string) => ipcRenderer.removeAllListeners(channel),
})
