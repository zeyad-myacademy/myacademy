// MyAcademy — zero-dependency static server for Hostless App hosting.
// Serves the platform's static files (the app's data/auth live on Supabase).
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (urlPath === '/') urlPath = '/index.html';
  let file = path.join(ROOT, path.normalize(urlPath));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  // Icons may live either in /icons/ or at the repo root (GitHub web upload fallback).
  if (urlPath.startsWith('/icons/') && !fs.existsSync(file)) {
    file = path.join(ROOT, path.basename(urlPath));
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      // SPA fallback: unknown paths return the app shell.
      fs.readFile(path.join(ROOT, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(500); return res.end('Server error'); }
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache' });
        res.end(html);
      });
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    // Service worker and HTML must never be cached long; icons can be.
    if (urlPath === '/sw.js' || ext === '.html') headers['Cache-Control'] = 'no-cache';
    else if (urlPath.startsWith('/icons/')) headers['Cache-Control'] = 'public, max-age=604800';
    res.writeHead(200, headers);
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => console.log('MyAcademy server listening on ' + PORT));
