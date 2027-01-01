import { createAppServer } from './app.mjs';
import { lanUrls } from './config.mjs';

export function startServer() {
  const args = process.argv.slice(2);
  const portIndex = args.indexOf('--port');
  const rawPort = portIndex >= 0 ? args[portIndex + 1] : args.find((arg) => arg.startsWith('--port='))?.slice(7) ?? process.env.PORT ?? 3000;
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('端口无效，请设置 0 到 65535 之间的整数');
    process.exit(1);
  }
  const server = createAppServer();
  server.on('error', (error) => {
    console.error('无法启动房间服务：' + error.message);
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    const actualPort = server.address().port;
    console.log('本机打开 http://localhost:' + actualPort);
    for (const url of lanUrls(actualPort)) console.log('同一局域网的玩家打开 ' + url);
  });
}
