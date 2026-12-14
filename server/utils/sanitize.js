/**
 * Security utilities for sanitizing user inputs against NoSQL operator injection
 * and XSS/HTML/script injection payloads.
 */

const stripMongoOperators = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripMongoOperators(val);
    }
    return clean;
  }
  return value;
};

const escapeHtml = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

const cleanString = (str, { maxLength = 2000, allowNewlines = true } = {}) => {
  if (typeof str !== 'string') return '';
  let trimmed = str.trim();
  // Strip null bytes and dangerous control characters
  trimmed = trimmed.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (!allowNewlines) {
    trimmed = trimmed.replace(/[\r\n]+/g, ' ');
  }
  // Strip executable HTML tags, inline event handlers, and script URI schemes
  trimmed = trimmed
    .replace(/<\s*\/?\s*(script|iframe|object|embed|svg|style)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/(javascript|vbscript|data\s*:\s*text\/html)\s*:/gi, '');
  if (trimmed.length > maxLength) {
    trimmed = trimmed.slice(0, maxLength);
  }
  return trimmed;
};

const escapeRegex = (str) => {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const isSafeUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  // Reject control chars, tabs, or backslashes that can trick URL parsers into open redirects
  if (/[\t\r\n\\]/.test(url)) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

module.exports = {
  stripMongoOperators,
  escapeHtml,
  cleanString,
  escapeRegex,
  isSafeUrl,
};
