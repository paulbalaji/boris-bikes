// One cold first ride. Run against both builds with the same Chrome and machine.
import { subscribe } from 'node:diagnostics_channel';
import { statSync } from 'node:fs';
import path from 'node:path';
import { open } from './chrome.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(process.env.SITE || 'dist');
const server = await serve(root);
const files = [];
// Count actual requests at the server, including workers and repeat downloads.
subscribe('http.server.request.start', ({ request }) => {
  if (request.url.startsWith('/data-')) files.push(request.url);
});

let game;
try {
  game = await open('about:blank', { w: 1100, h: 700 });
  const { p, c, errors } = game;
  const session = await c.newCDPSession(p);
  await session.send('Network.enable');
  await session.send('Network.setCacheDisabled', { cacheDisabled: true });
  await session.send('Network.emulateNetworkConditions', {
    offline: false, latency: 35, downloadThroughput: 2500000, uploadThroughput: 1250000,
  });
  await p.addInitScript(() => {
    window.MARK = name => { if (name === 'Ready 1.00') window.readyMs = performance.now(); };
  });
  await p.goto(`http://127.0.0.1:${server.port}/index.html?ride`);
  await p.waitForFunction(() => window.LDN || document.querySelector('.err'), null, { timeout: 120000 });
  const readyMs = await p.evaluate(() => window.readyMs);
  if (!readyMs || !files.length || errors.length) throw new Error(errors.join('\n') || 'No full ride recorded');
  const dataBytes = files.reduce((sum, file) => sum + statSync(root + file).size, 0);
  console.log(JSON.stringify({ readyMs, dataRequests: files.length, dataBytes, files }));
} finally {
  server.close();
  await game?.close();
}
