const configuredApiBase = process.env.NEXT_PUBLIC_API_URL;
const isLocalApiBase = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:\/|$)/i.test(configuredApiBase || '');
const defaultApiBase = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const API_BASE = (process.env.NODE_ENV === 'production' && isLocalApiBase ? '/api' : configuredApiBase || defaultApiBase).replace(/\/$/, '');
export const API_ORIGIN = API_BASE.replace(/\/api$/, '');
export function imageUrl(path) { return path ? (/^https?:\/\//i.test(path) ? path : `${API_ORIGIN}${path}`) : ''; }

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body && !isFormData && typeof options.body !== 'string') {
    headers.set('Content-Type', 'application/json');
    options = { ...options, body: JSON.stringify(options.body) };
  }
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'include', cache: 'no-store' });
  } catch {
    throw new Error(`API Next.js tidak dapat dijangkau di ${API_BASE}. Periksa koneksi dan konfigurasi aplikasi.`);
  }
  const responseText = response.status === 204 ? '' : await response.text();
  let data = {};
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    // Hosting gateways may return an HTML/text error page instead of the API JSON shape.
  }
  if (!response.ok) {
    const contentType = response.headers.get('content-type')?.split(';')[0];
    throw new Error(data.error || data.message || `Permintaan gagal (HTTP ${response.status}${contentType ? `, ${contentType}` : ''}).`);
  }
  return data;
}
