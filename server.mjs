import {realpath, stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {extname, resolve, sep} from 'node:path';
import {createServer} from './api/duo.js';
import {addYard} from './api/yard.js';
import {localArt} from './lib/art.js';

const root = await realpath(fileURLToPath(new URL('./public/',import.meta.url)));
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.txt':'text/plain; charset=utf-8',
  '.json':'application/json', '.woff2':'font/woff2', '.woff':'font/woff',
  '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon'
};

const host = process.env.HOST || '127.0.0.1';
const gallery = ['127.0.0.1','localhost','::1'].includes(host) ? localArt() : null;
const server = addYard(createServer(async (req,res) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control','no-cache');
  if (req.url === '/api/art' && gallery) return gallery(req,res);
  if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405,{Allow:'GET, HEAD'}).end();
  if (req.url === '/api/duo' || req.url === '/api/yard') return res.writeHead(426).end();
  try {
    const path = decodeURIComponent(req.url.split('?')[0]);
    if (!path.startsWith('/') || path.split('/').some(s => s.startsWith('.'))) {
      return res.writeHead(404).end();
    }
    const file = await realpath(resolve(root,path === '/' ? 'index.html' : '.'+path));
    if (!file.startsWith(root+sep)) return res.writeHead(404).end();
    const info = await stat(file);
    if (!info.isFile()) return res.writeHead(404).end();
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream',
      'Content-Length':info.size});
    if (req.method === 'HEAD') return res.end();
    const stream = createReadStream(file);
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch {
    res.writeHead(404).end();
  }
}));

server.listen(Number(process.env.PORT || 4175),host,() => {
  console.log('Listening on http://' + host + ':' + server.address().port);
});

function shutdown() {
  server.shutdown();
  setTimeout(() => server.closeAllConnections(), 3000).unref();
}
process.once('SIGTERM',shutdown);
process.once('SIGINT',shutdown);
