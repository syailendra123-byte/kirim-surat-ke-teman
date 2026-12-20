/**
 * Dev server with live reload and key injection
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;

// Load .env
function loadEnv() {
  const envPath = path.resolve('.env');
  if (!fs.existsSync(envPath)) return {};
  const content = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const idx = trimmed.indexOf('=');
    if (idx > 0) {
      env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
    }
  }
  return env;
}

const env = loadEnv();
const key = env.ENCRYPTION_KEY_BASE64 || process.env.ENCRYPTION_KEY_BASE64;

if (!key || key === 'your-base64-encoded-32-byte-key-here') {
  console.warn('⚠️  ENCRYPTION_KEY_BASE64 not set in .env');
  console.warn('Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"');
  console.warn('Encryption will not work until key is set.\n');
}

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function injectKey(content) {
  return content.replace(
    /const ENCRYPTION_KEY_BASE64 = [^;]*;/,
    `const ENCRYPTION_KEY_BASE64 = '${key || ''}';`
  );
}

const server = http.createServer((req, res) => {
  // Strip query string so "/?from=..." resolves to "/"
  const pathname = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);

  // Security: prevent directory traversal
  if (!filePath.startsWith(__dirname + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        res.end('Not Found');
      } else {
        res.writeHead(500);
        res.end('Server Error');
      }
      return;
    }

    // Inject key for script.js
    let body = content;
    if (filePath.endsWith('script.js')) {
      body = injectKey(content.toString());
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(body);
  });
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} sudah dipakai proses lain. Matikan dulu server lama, atau jalankan: pkill -f "[d]ev-server.js"`);
  } else {
    console.error(err);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`🚀 Dev server running at http://localhost:${PORT}`);
  if (key && key !== 'your-base64-encoded-32-byte-key-here') {
    console.log('🔐 Encryption key loaded from .env');
  }
});