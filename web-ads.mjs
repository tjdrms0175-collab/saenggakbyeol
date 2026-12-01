// Web-only banner configuration; disabled until the operator has completed privacy and AdSense setup.
export function adConfig(env = process.env) {
  const client = String(env.ADSENSE_CLIENT || '').trim();
  const slot = String(env.ADSENSE_SLOT || '').trim();
  const validClient = /^ca-pub-\d{16}$/.test(client);
  return {client: validClient ? client : '', slot: /^\d{10}$/.test(slot) ? slot : '', enabled: env.WEB_ADS_ENABLED === '1' && validClient && /^\d{10}$/.test(slot)};
}
export function appUserAgent(ua = '') {
  return /;\s*wv\b|\bWebView\b|Saenggakbyeol|\bFBAN\b|\bFBAV\b|\bInstagram\b|Android.*Version\/4\.0/i.test(ua);
}
export const BASE_CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
const google = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com https://*.google.com https://*.googleapis.com https://*.gstatic.com https://*.googletagservices.com';
export const AD_CSP = `default-src 'self'; script-src 'self' ${google}; style-src 'self' 'unsafe-inline' ${google}; img-src 'self' data: ${google}; connect-src 'self' ${google}; frame-src ${google}; font-src 'self' ${google}; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'`;
