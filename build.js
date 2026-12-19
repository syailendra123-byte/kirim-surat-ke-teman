/**
 * Build script for Vercel deployment
 * Reads ENCRYPTION_KEY_BASE64 from .env and injects into script.js
 */
import fs from 'fs';
import path from 'path';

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
  console.error('❌ ENCRYPTION_KEY_BASE64 not set in .env or environment');
  console.error('Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64\'))"');
  process.exit(1);
}

// Read script.js and inject key
const scriptPath = path.resolve('script.js');
let script = fs.readFileSync(scriptPath, 'utf-8');

// Replace whatever key line exists (placeholder or previously injected)
script = script.replace(
  /const ENCRYPTION_KEY_BASE64 = [^;]*;/,
  `const ENCRYPTION_KEY_BASE64 = '${key}';`
);

// Write back (Vercel will use this modified version)
fs.writeFileSync(scriptPath, script);
console.log('✅ Build complete: encryption key injected');