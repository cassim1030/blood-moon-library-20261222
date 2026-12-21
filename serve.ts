// Local play server for Blood-Moon Library: node serve.ts [port]
// Serves game/ as static files; the game itself needs no network.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript',
  '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png' };
const port = Number(process.argv[2] || 8137);

createServer(async (req, res) => {
  try {
    const path = normalize(join(root,
      decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!path.startsWith(root)) throw new Error('outside root');
    const body = await readFile(path.endsWith('/') ? join(path, 'index.html') : path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('not found');
  }
}).listen(port, () => console.log(`Blood-Moon Library at http://127.0.0.1:${port}/`));
