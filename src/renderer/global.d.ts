export interface McResult<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
}

declare global {
  interface Window {
    mc: {
      version: () => Promise<McResult>;
      command: (args: string[]) => Promise<McResult>;
      listAliases: () => Promise<McResult>;
      ls: (target: string) => Promise<McResult>;
      openFileDialog: () => Promise<string[]>;
      createTempFile: (content: string) => Promise<string | null>;
    };
    updater: {
      checkForUpdate: () => Promise<any>;
      downloadUpdate: () => Promise<any>;
      quitAndInstall: () => Promise<any>;
      onUpdateAvailable: (callback: (event: any, info: any) => void) => void;
      onUpdateNotAvailable: (callback: (event: any, info: any) => void) => void;
      onUpdateError: (callback: (event: any, err: any) => void) => void;
      onDownloadProgress: (callback: (event: any, progress: any) => void) => void;
      onUpdateDownloaded: (callback: (event: any, info: any) => void) => void;
      removeAllListeners: (channel: string) => void;
    };
  }
}
