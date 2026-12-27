/**
 * Centralized Brand & Domain configuration for the Brazil edition.
 *
 * Uses a temporary internal domain (`partiu-br.cloud.run`) until the final
 * Brazilian custom domain is registered. Changing this file (plus index.html
 * and public/firebase-messaging-sw.js) updates every share link, postcard,
 * push notification, and invite URL across client and server.
 */

export const BRAND_NAME = 'Voltinha Brasil';
export const BRAND_SHORT_NAME = 'Voltinha BR';

// Temporary internal staging domain (free Cloud Run .cloud.run mapping)
export const TEMP_INTERNAL_DOMAIN = 'partiu-br.cloud.run';
export const PUBLIC_SITE_DOMAIN =
  (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_DOMAIN) || TEMP_INTERNAL_DOMAIN;
export const PUBLIC_SITE_URL =
  (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_URL) || `https://${PUBLIC_SITE_DOMAIN}`;

/**
 * Returns the active public origin in the browser (so staging/Cloud Run URLs
 * always generate working invite & share links automatically), falling back to
 * PUBLIC_SITE_URL on SSR or non-browser contexts.
 */
export function getPublicOrigin() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    if (window.location.hostname.includes(PUBLIC_SITE_DOMAIN)) {
      return PUBLIC_SITE_URL;
    }
    return window.location.origin;
  }
  return PUBLIC_SITE_URL;
}

export function getDisplayDomain() {
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const h = window.location.hostname.toLowerCase();
    if (h !== 'localhost' && h !== '127.0.0.1') {
      return h.replace(/^www\./, '');
    }
  }
  return PUBLIC_SITE_DOMAIN;
}
