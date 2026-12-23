// Serves the site folder. No dependencies: `npm start`, then open the address it prints.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'site');
let port = Number(process.env.PORT || process.argv[2] || 4680);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const zipped = new Map();

const server = http.createServer((req, res) => {
  const end = (code, text) => { res.writeHead(code, { 'Content-Type': 'text/plain' }); res.end(text); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(405, 'Method not allowed');
  let name;
  try { name = decodeURIComponent(req.url.split('?')[0]); } catch { return end(400, 'Bad request'); }
  if (name.endsWith('/')) name += 'index.html';
  const file = path.join(ROOT, name);
  if (!file.startsWith(ROOT + path.sep) || name.includes('\0')) return end(403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return end(404, 'Not found');
    const ext = path.extname(file), tag = `"${st.size}-${Math.floor(st.mtimeMs)}"`;
    const head = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.woff2' ? 'max-age=604800' : 'no-cache', ETag: tag, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    const gzip = /\bgzip\b/.test(req.headers['accept-encoding'] || '') && /json|css|js|html|svg/.test(ext);
    if (!gzip) { res.writeHead(200, { ...head, 'Content-Length': st.size }); return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res); }
    const key = file + tag;
    if (!zipped.has(key)) zipped.set(key, zlib.gzipSync(fs.readFileSync(file)));
    const body = zipped.get(key);
    res.writeHead(200, { ...head, 'Content-Encoding': 'gzip', 'Content-Length': body.length });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
});
const last = port + 20;
server.on('error', e => {
  if (e.code === 'EADDRINUSE' && port < last) return server.listen(++port); // taken: try the next one
  console.error(e.message); process.exit(1);
});
server.on('listening', () => console.log(`Seconded is at http://localhost:${port}`));
server.listen(port);
