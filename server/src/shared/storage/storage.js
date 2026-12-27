import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const STORAGE_DIR = process.env.STORAGE_DIR || path.resolve(process.cwd(), 'storage/uploads');
const SIGNED_URL_TTL_MS = Number(process.env.SIGNED_URL_TTL_MS || 15 * 60 * 1000); // 15 minutes
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE_MB || 10) * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
  'image/svg+xml',
]);

// In-memory token store for signed URLs (token -> { storageKey, expiresAt })
const signedUrlStore = new Map();

export function getStorageDir() {
  return STORAGE_DIR;
}

export function getMaxFileSize() {
  return MAX_FILE_SIZE;
}

export function isAllowedMimeType(mimeType) {
  return ALLOWED_MIME_TYPES.has(mimeType.toLowerCase());
}

export function ensureStorageDir() {
  return fs.mkdir(STORAGE_DIR, { recursive: true });
}

export function generateStorageKey(originalName) {
  const random = crypto.randomBytes(16).toString('hex');
  const ext = path.extname(originalName);
  const base = path.basename(originalName, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${base}-${random}${ext}`;
}

export async function storeFile(storageKey, buffer) {
  await ensureStorageDir();
  const filePath = path.join(STORAGE_DIR, storageKey);
  await fs.writeFile(filePath, buffer);
  return filePath;
}

export async function fileExists(storageKey) {
  const filePath = path.join(STORAGE_DIR, storageKey);
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function readFile(storageKey) {
  const filePath = path.join(STORAGE_DIR, storageKey);
  return fs.readFile(filePath);
}

export async function deleteFile(storageKey) {
  const filePath = path.join(STORAGE_DIR, storageKey);
  try {
    await fs.unlink(filePath);
  } catch {
    // File already deleted
  }
}

export function generateSignedUrl(storageKey, baseUrl) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SIGNED_URL_TTL_MS;
  signedUrlStore.set(token, { storageKey, expiresAt });
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}token=${token}`;
}

export function validateSignedToken(token) {
  const entry = signedUrlStore.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    signedUrlStore.delete(token);
    return null;
  }
  return entry.storageKey;
}

export function revokeSignedToken(token) {
  signedUrlStore.delete(token);
}

export function getSignedUrlTtlMs() {
  return SIGNED_URL_TTL_MS;
}

export function clearSignedUrlStore() {
  signedUrlStore.clear();
}

export { signedUrlStore };
