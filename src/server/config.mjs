import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';

export const publicDirectory = fileURLToPath(new URL('../../public/', import.meta.url));
export const roomLifetime = 24 * 60 * 60 * 1000;
export function lanUrls(port) {
  const addresses = new Set();
  for (const entry of Object.values(networkInterfaces()).flat()) {
    if (entry && !entry.internal && (entry.family === 'IPv4' || entry.family === 4)) {
      addresses.add('http://' + entry.address + ':' + port);
    }
  }
  return [...addresses];
}
