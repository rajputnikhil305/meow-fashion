/**
 * Normalizes owner-entered social links or handles (e.g. "@handle", "instagram.com/...",
 * or "https://...") into safe external https:// URLs.
 */
export const formatSocialUrl = (rawValue = '', platform = '') => {
  const trimmed = String(rawValue || '').trim();
  if (!trimmed) return '';
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return '';

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('@')) {
    const handle = trimmed.slice(1).trim();
    if (!handle) return '';
    if (platform === 'instagram') return `https://instagram.com/${handle}`;
    if (platform === 'facebook') return `https://facebook.com/${handle}`;
  }

  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }

  if (/^[a-z0-9._-]+$/i.test(trimmed)) {
    if (platform === 'instagram') return `https://instagram.com/${trimmed}`;
    if (platform === 'facebook') return `https://facebook.com/${trimmed}`;
  }

  return '';
};
