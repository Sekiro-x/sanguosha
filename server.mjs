import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { startServer } from './src/server/start.mjs';

export { createAppServer, modeSizes } from './src/server/app.mjs';

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) startServer();
