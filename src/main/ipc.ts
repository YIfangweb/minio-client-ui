import { ipcMain, dialog } from 'electron';
import { runMcCommand, getVersion } from './mcWrapper';
import fs from 'fs';
import path from 'path';
import os from 'os';

export function registerIpcHandlers() {
  ipcMain.handle('mc:version', async () => {
    return await getVersion();
  });

  ipcMain.handle('mc:command', async (_, args: string[]) => {
    return await runMcCommand(args);
  });
  
  // Specific handlers for common tasks
  ipcMain.handle('mc:alias:list', async () => {
    return await runMcCommand(['alias', 'list', '--json']);
  });

  ipcMain.handle('mc:ls', async (_, target: string) => {
    return await runMcCommand(['ls', target, '--json']);
  });

  // Dialog handlers
  ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections']
    });
    if (canceled) {
      return [];
    } else {
      return filePaths;
    }
  });

  // Create temporary file for creating folders
  ipcMain.handle('mc:createTempFile', async (_, content: string) => {
    try {
        const tempDir = os.tmpdir();
        const tempFilePath = path.join(tempDir, `minio-client-temp-${Date.now()}`);
        await fs.promises.writeFile(tempFilePath, content);
        return tempFilePath;
    } catch (e) {
        console.error('Failed to create temp file:', e);
        return null;
    }
  });
}
