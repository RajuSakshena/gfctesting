import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distRoot = path.join(projectRoot, 'dist');
const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.xml', 'application/xml; charset=utf-8'], ['.txt', 'text/plain; charset=utf-8'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'], ['.svg', 'image/svg+xml'], ['.ico', 'image/x-icon'],
  ['.mp4', 'video/mp4'], ['.webm', 'video/webm'], ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'], ['.ttf', 'font/ttf'], ['.map', 'application/json; charset=utf-8'],
]);

const baseArgumentIndex = process.argv.indexOf('--base');
const rawBase = baseArgumentIndex >= 0 ? process.argv[baseArgumentIndex + 1] : (process.env.VITE_BASE_PATH || '/');
const normalizedBase = (() => {
  const trimmed = (rawBase || '/').trim();
  if (!trimmed || trimmed === '/') return '/';
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+$/, '');
})();

function resolveFile(urlPath) {
  let decodedPath;
  try { decodedPath = decodeURIComponent(urlPath); } catch { return null; }

  let scopedPath = decodedPath;
  if (normalizedBase !== '/') {
    if (decodedPath === normalizedBase) {
      scopedPath = '/';
    } else if (decodedPath.startsWith(`${normalizedBase}/`)) {
      scopedPath = decodedPath.slice(normalizedBase.length);
    } else {
      return null;
    }
  }

  const relative = scopedPath.replace(/^[/\\]+/, '');
  const base = path.resolve(distRoot, relative || '.');
  if (base !== distRoot && !base.startsWith(`${distRoot}${path.sep}`)) return null;

  let candidate = base;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  } else if (!path.extname(scopedPath)) {
    candidate = path.join(candidate, 'index.html');
  }

  if (!candidate.startsWith(`${distRoot}${path.sep}`) || !fs.existsSync(candidate)) return null;
  return fs.statSync(candidate).isFile() ? candidate : null;
}

const server = http.createServer((request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }

  let url;
  try { url = new URL(request.url, 'http://localhost'); }
  catch { response.writeHead(400).end('Bad request'); return; }

  const file = resolveFile(url.pathname);
  if (!file) {
    const fallback404 = path.join(distRoot, '404.html');
    if (fs.existsSync(fallback404)) {
      const stat = fs.statSync(fallback404);
      response.writeHead(404, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': stat.size,
        'X-Content-Type-Options': 'nosniff',
      });
      if (request.method === 'HEAD') response.end(); else fs.createReadStream(fallback404).pipe(response);
      return;
    }
    const body = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>404 Not Found | Garage Fix Care</title></head><body><main><h1>404 — Page not found</h1><p>The requested page is not in the local prerendered route inventory.</p></main></body></html>';
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
    if (request.method === 'HEAD') response.end(); else response.end(body);
    return;
  }

  const stat = fs.statSync(file);
  response.writeHead(200, {
    'Content-Type': mimeTypes.get(path.extname(file).toLowerCase()) || 'application/octet-stream',
    'Content-Length': stat.size,
    'X-Content-Type-Options': 'nosniff',
  });
  if (request.method === 'HEAD') response.end(); else fs.createReadStream(file).pipe(response);
});

const portArgumentIndex = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (portArgumentIndex >= 0 ? process.argv[portArgumentIndex + 1] : 4173));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid preview port: ${port}`);
const displayUrl = normalizedBase === '/' ? `http://localhost:${port}` : `http://localhost:${port}${normalizedBase}/`;
server.listen(port, '0.0.0.0', () => console.log(`Garage Fix Care static preview: ${displayUrl}`));
