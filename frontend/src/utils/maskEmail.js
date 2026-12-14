/**
 * Masks an email address (e.g., "n***t@gmail.com") so raw emails are
 * not rendered into the visible DOM or easily scraped in Inspect.
 */
export const maskEmail = (email = '') => {
  const clean = String(email || '').trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) return '';
  const local = clean.slice(0, atIndex);
  const domain = clean.slice(atIndex + 1);
  if (local.length <= 2) {
    return `${local[0] || '*'}***@${domain}`;
  }
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
};
