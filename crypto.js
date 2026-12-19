/**
 * AES-GCM 256-bit encryption/decryption utilities
 * Each parameter encrypted separately
 * Uses Web Crypto API (SubtleCrypto)
 * Key is imported from base64-encoded 32-byte key
 */

const IV_LENGTH = 12; // 96-bit IV for AES-GCM (recommended)

/**
 * Convert base64 string to Uint8Array
 */
function base64ToBytes(base64) {
  const normalized = base64.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Convert Uint8Array to base64 string (URL-safe, no padding)
 */
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Import base64-encoded raw key as CryptoKey
 */
async function importKey(base64Key) {
  const rawKey = base64ToBytes(base64Key);
  if (rawKey.length !== 32) {
    throw new Error('Encryption key must be 32 bytes (256 bits)');
  }
  return await crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt a single string value and return URL-safe base64
 * Format: IV (12 bytes) + ciphertext
 */
export async function encryptValue(value, base64Key) {
  const key = await importKey(base64Key);
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoder = new TextEncoder();
  const plaintext = encoder.encode(value);
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );
  const combined = new Uint8Array(IV_LENGTH + ciphertext.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ciphertext), IV_LENGTH);
  return bytesToBase64(combined);
}

/**
 * Decrypt a single URL-safe base64 string
 */
export async function decryptValue(encoded, base64Key) {
  const key = await importKey(base64Key);
  const combined = base64ToBytes(encoded);
  if (combined.length < IV_LENGTH) {
    throw new Error('Invalid encrypted data: too short');
  }
  const iv = combined.slice(0, IV_LENGTH);
  const ciphertext = combined.slice(IV_LENGTH);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
  const decoder = new TextDecoder();
  return decoder.decode(plaintext);
}

/**
 * Encrypt all three params individually
 */
export async function encryptParams(params, base64Key) {
  const result = {};
  for (const [k, v] of Object.entries(params)) {
    if (v && v.trim()) {
      result[k] = await encryptValue(v.trim(), base64Key);
    }
  }
  return result;
}

/**
 * Decrypt all params from URLSearchParams
 */
export async function decryptParams(searchParams, base64Key) {
  const result = {};
  for (const [k, v] of searchParams.entries()) {
    if (['from', 'for', 'content'].includes(k) && v) {
      try {
        result[k] = await decryptValue(v, base64Key);
      } catch {
        result[k] = '❌ Gagal dekripsi';
      }
    }
  }
  return result;
}

/**
 * Generate a random 32-byte key and return as base64 (for .env setup)
 */
export function generateKeyBase64() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return bytesToBase64(bytes);
}