const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'
).replace(/\/api\/v1\/?$/, '');

/**
 * Resolve a menu image for <img src>. Uploaded images are stored as a relative
 * `/uploads/...` path (served by the backend origin, not the Next app), while
 * external images keep their absolute URL.
 */
export function imageSrc(url?: string | null): string {
  if (!url) return '';
  return url.startsWith('/uploads') ? API_ORIGIN + url : url;
}
