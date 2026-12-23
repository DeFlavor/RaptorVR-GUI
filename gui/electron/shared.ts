import {
  OpenDialogOptions,
  OpenDialogReturnValue,
  SaveDialogOptions,
  SaveDialogReturnValue,
} from 'electron';
import {
  AppUpdateStatus,
  DiscordPresence,
  GHGet,
  GHReturn,
  OSStats,
  WifiScan,
} from './preload/interface';

export const IPC_CHANNELS = {
  SERVER_STATUS: 'server-status',
  UPDATER_STATUS: 'updater-status',
  UPDATER_GET_STATUS: 'updater-get-status',
  UPDATER_CHECK: 'updater-check',
  UPDATER_DOWNLOAD: 'updater-download',
  UPDATER_INSTALL: 'updater-install',
  OPEN_URL: 'open-url',
  OS_STATS: 'os-stats',
  WIFI_SCAN: 'wifi-scan',
  WINDOW_ACTIONS: 'window-actions',
  LOG: 'log',
  STORAGE: 'storage',
  OPEN_DIALOG: 'open-dialog',
  SAVE_DIALOG: 'save-dialog',
  I18N_OVERRIDE: 'i18n-override',
  OPEN_FILE: 'open-file',
  GET_FOLDER: 'get-folder',
  GH_FETCH: 'gh-fetch',
  DISCORD_PRESENCE: 'discord-presence',
  IS_STEAM: 'is-steam',
} as const;

export interface IpcInvokeMap {
  [IPC_CHANNELS.OPEN_URL]: (url: string) => void;
  [IPC_CHANNELS.OS_STATS]: () => Promise<OSStats>;
  [IPC_CHANNELS.WIFI_SCAN]: () => Promise<WifiScan>;
  [IPC_CHANNELS.UPDATER_GET_STATUS]: () => AppUpdateStatus;
  [IPC_CHANNELS.UPDATER_CHECK]: () => Promise<void>;
  [IPC_CHANNELS.UPDATER_DOWNLOAD]: () => Promise<void>;
  [IPC_CHANNELS.UPDATER_INSTALL]: () => Promise<void>;
  [IPC_CHANNELS.WINDOW_ACTIONS]: (
    action: 'close' | 'minimize' | 'toggle-maximize' | 'hide'
  ) => void;
  [IPC_CHANNELS.LOG]: (type: 'info' | 'error' | 'warn', ...args: unknown[]) => void;
  [IPC_CHANNELS.OPEN_DIALOG]: (
    options: OpenDialogOptions
  ) => Promise<OpenDialogReturnValue>;
  [IPC_CHANNELS.SAVE_DIALOG]: (
    options: SaveDialogOptions
  ) => Promise<SaveDialogReturnValue>;
  [IPC_CHANNELS.I18N_OVERRIDE]: () => Promise<string | false>;
  [IPC_CHANNELS.STORAGE]: (args: {
    type: 'settings' | 'cache';
    method: 'get' | 'set' | 'delete' | 'save';
    key?: string;
    value?: unknown;
  }) => Promise<unknown>;
  [IPC_CHANNELS.OPEN_FILE]: (path: string) => void;
  [IPC_CHANNELS.GET_FOLDER]: (folder: 'config' | 'logs' | 'exe') => string;
  [IPC_CHANNELS.GH_FETCH]: <T extends GHGet>(
    options: T
  ) => Promise<GHReturn[T['type']]>;
  [IPC_CHANNELS.DISCORD_PRESENCE]: (options: DiscordPresence) => void;
  [IPC_CHANNELS.IS_STEAM]: () => boolean;
}
