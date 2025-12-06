/*
 ==========================================
 LOCAL DEVELOPMENT SERVER
 ==========================================
 Simple HTTP server for testing Fish Breeder 3D
 Usage: node server.js
 Then open: http://localhost:3000
*/

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const HOST = 'localhost';

// MIME types
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

const server = http.createServer((req, res) => {
  // Log requests
  console.log(`${new Date().toLocaleTimeString()} | ${req.method} ${req.url}`);

  // Default to index.html
  let filePath = req.url === '/' ? '/index.html' : req.url;

  // Security: prevent directory traversal
  filePath = filePath.split('?')[0]; // Remove query string
  filePath = path.normalize(filePath);
  
  if (filePath.includes('..')) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('403 Forbidden');
    return;
  }

  // Full file path
  const fullPath = path.join(__dirname, filePath);

  // Check if file exists
  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Try index.html if directory
      if (stats && stats.isDirectory()) {
        fs.stat(path.join(fullPath, 'index.html'), (err2, stats2) => {
          if (err2 || !stats2.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('404 Not Found');
            console.log('  ❌ 404 Not Found');
            return;
          }
          serveFile(path.join(fullPath, 'index.html'), res);
        });
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
        console.log('  ❌ 404 Not Found');
      }
      return;
    }

    serveFile(fullPath, res);
  });
});

function serveFile(fullPath, res) {
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('500 Internal Server Error');
      console.log('  ❌ 500 Error:', err.message);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.end(data);
    console.log(`  ✅ 200 OK (${(data.length / 1024).toFixed(1)} KB)`);
  });
}

server.listen(PORT, HOST, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║   Fish Breeder 3D - Local Dev Server           ║
╠════════════════════════════════════════════════╣
║  🎮 Server running at:                          ║
║     http://${HOST}:${PORT}                        ║
║                                                 ║
║  📁 Root directory:                             ║
║     ${__dirname}                                ║
║                                                 ║
║  💾 Ctrl+C to stop server                      ║
╚════════════════════════════════════════════════╝
  `);
});

server.on('error', (err) => {
  console.error('Server error:', err);
  if (err.code === 'EADDRINUSE') {
    console.error(`\n❌ Port ${PORT} is already in use!`);
    console.error('Try killing the process or use a different port.');
  }
  process.exit(1);
});

process.on('SIGINT', () => {
  console.log('\n\n📋 Server stopped.');
  process.exit(0);
});
