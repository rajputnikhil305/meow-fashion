const crypto = require('crypto');

const RESET_SESSION_TTL_MS = 15 * 60 * 1000;

const getEncryptionKey = () => {
  const secret = process.env.JWT_SECRET || 'meow-fashion-reset-session-dev-key';
  return crypto.createHash('sha256').update(`reset-session:${secret}`).digest();
};

/**
 * Encrypts a password-reset email into an opaque short-lived token so
 * browser Network Inspect never sees plaintext email addresses across OTP steps.
 */
const createResetSession = (email, ttlMs = RESET_SESSION_TTL_MS) => {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return '';
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const payload = JSON.stringify({
    e: cleanEmail,
    exp: Date.now() + ttlMs,
  });
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
};

const readResetSession = (token) => {
  try {
    if (!token || typeof token !== 'string') return null;
    const raw = Buffer.from(token.trim(), 'base64url');
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted);
    if (!parsed?.e || !parsed?.exp || Number(parsed.exp) <= Date.now()) {
      return null;
    }
    return String(parsed.e).trim().toLowerCase();
  } catch {
    return null;
  }
};

module.exports = {
  createResetSession,
  readResetSession,
};
