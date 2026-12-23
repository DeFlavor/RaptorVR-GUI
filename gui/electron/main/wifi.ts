import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { WifiScan } from '../preload/interface';

const run = promisify(execFile);

// nmcli escapes both the field separator and backslash. An SSID is case-
// sensitive and may have meaningful spaces, punctuation or non-ASCII bytes.
export function networkNames(output: string, escaped: boolean): string[] {
  const names = output
    .split(/\r?\n/)
    .map((line) => (escaped ? line.replace(/\\([:\\])/g, '$1') : line));
  return [
    ...new Set(
      names.filter(
        (value) =>
          value.trim().length > 0 &&
          Buffer.byteLength(value, 'utf8') <= 32 &&
          !value.includes('\uFFFD') &&
          !Array.from(value).some((c) => c.charCodeAt(0) < 32)
      )
    ),
  ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

async function readNames(): Promise<WifiScan> {
  const linux = process.platform === 'linux';
  if (!linux && process.platform !== 'win32' && process.platform !== 'darwin') {
    return { state: 'unavailable' };
  }
  try {
    const win = process.platform === 'win32';
    const native = win ? 'raptor-wifi.exe' : 'raptor-wifi';
    const helper = process.defaultApp
      ? join(process.cwd(), 'native', 'wifi', 'build', win ? 'Release' : '', native)
      : join(process.resourcesPath, native);
    const { stdout } = await run(
      linux ? '/usr/bin/nmcli' : helper,
      linux
        ? ['-t', '-e', 'yes', '-f', 'SSID', 'device', 'wifi', 'list', '--rescan', 'yes']
        : [],
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: process.platform === 'darwin' ? 45000 : 15000,
        maxBuffer: 256 * 1024,
      }
    );
    return { state: 'ready', names: networkNames(stdout, linux) };
  } catch (error) {
    // Never send process output, executable paths or raw errors to the renderer/logs.
    const code = (error as { code?: string | number }).code;
    return { state: !linux && Number(code) === 2 ? 'permission' : 'unavailable' };
  }
}

let pending: Promise<WifiScan> | undefined;
export function scanWifi(): Promise<WifiScan> {
  pending ??= readNames().finally(() => {
    pending = undefined;
  });
  return pending;
}
