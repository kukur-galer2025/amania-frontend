import { safeStorage } from '@/app/utils/safeStorage';
// app/utils/api.ts

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/* ------------------------------------------------------------------ *
 * Cache GET di sisi browser
 *
 * - Request GET identik yang sedang berjalan bersamaan digabung jadi satu
 *   (mis. komponen yang di-mount dua kali di React StrictMode).
 * - Data katalog publik (artikel, event, kursus, e-produk, peringkat,
 *   iklan, kategori) disimpan sebentar supaya pindah halaman terasa instan.
 * - Setiap request yang mengubah data (POST/PUT/PATCH/DELETE) mengosongkan
 *   cache agar tidak ada data basi.
 * ------------------------------------------------------------------ */
const CACHE_TTL_MS = 60_000;
const CACHEABLE = /^\/(articles|events|courses|e-products|leaderboard|advertisements|article-categories|course-categories|e-product-categories|promo|vouchers\/public)(\/[^/?]+)?(\?.*)?$/;

type Entry = { time: number; promise: Promise<Response>; settled: boolean };
const cache = new Map<string, Entry>();

export const clearApiCache = () => cache.clear();

/** Event yang dikirim saat API menolak token (HTTP 401). */
export const SESSION_EXPIRED_EVENT = 'amania:session-expired';
/** Event yang dikirim saat status login berubah (masuk/keluar) di tab ini. */
export const AUTH_CHANGED_EVENT = 'amania:auth-changed';

const readToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  let token: string | null = null;
  try {
    token = safeStorage.getItem('token');
  } catch {
    console.warn('localStorage is blocked');
  }
  // Hapus tanda kutip ekstra jika token disimpan via JSON.stringify
  if (token && token.startsWith('"') && token.endsWith('"')) token = token.slice(1, -1);
  return token;
};

let lastUnreachableWarn = 0;
const warnUnreachable = (error: unknown) => {
  const now = Date.now();
  if (now - lastUnreachableWarn < 10_000) return;
  lastUnreachableWarn = now;
  console.warn(`[API] Server tidak dapat dihubungi (${BASE_URL}). Pastikan backend berjalan.`, error);
};

// Parameter ke-3 (isFormData) opsional (default: false)
export const apiFetch = async (endpoint: string, options: RequestInit = {}, isFormData: boolean = false) => {
  const token = readToken();
  const method = (options.method || 'GET').toUpperCase();

  const headers = new Headers(options.headers || {});
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`);

  // Content-Type hanya dipasang bila memang ada body JSON. GET tanpa body
  // tetap "simple request" sehingga browser tidak perlu preflight CORS.
  if (isFormData || options.body instanceof FormData) {
    headers.delete('Content-Type');
  } else if (options.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const doFetch = async () => {
    try {
      const response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
      // Token yang dikirim ditolak → sesi berakhir. Diumumkan satu kali lewat event
      // global supaya layout & AuthGate bisa menampilkan ajakan masuk yang tenang,
      // bukan tiap halaman memunculkan toast/redirect sendiri-sendiri.
      if (response.status === 401 && headers.has('Authorization') && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { endpoint } }));
      }
      return response;
    } catch (error) {
      // Server API tidak terjangkau (offline / backend mati / CORS). Cukup satu
      // peringatan per jeda, bukan console.error per request: di mode dev setiap
      // console.error dimunculkan Next.js sebagai "issue" merah. Error tetap
      // dilempar agar halaman bisa menampilkan status gagal muatnya sendiri.
      if (!(error instanceof DOMException && error.name === 'AbortError')) warnUnreachable(error);
      throw error;
    }
  };

  // Request yang mengubah data → kosongkan cache.
  if (method !== 'GET' && method !== 'HEAD') {
    cache.clear();
    const res = await doFetch();
    cache.clear();
    return res;
  }

  // GET dengan signal/no-store: jangan dibagi ke pemanggil lain.
  if (typeof window === 'undefined' || options.signal || options.cache === 'no-store' || options.cache === 'reload') {
    return doFetch();
  }

  const key = `${endpoint}|${token ?? ''}`;
  const now = Date.now();
  const hit = cache.get(key);
  const cacheable = CACHEABLE.test(endpoint);

  if (hit && (!hit.settled || (cacheable && now - hit.time < CACHE_TTL_MS))) {
    return (await hit.promise).clone();
  }

  const entry: Entry = { time: now, promise: doFetch(), settled: false };
  cache.set(key, entry);
  try {
    const res = await entry.promise;
    entry.settled = true;
    entry.time = Date.now();
    // Hanya respons sukses dari endpoint katalog yang disimpan setelah selesai.
    if (!res.ok || !cacheable) {
      if (cache.get(key) === entry) cache.delete(key);
    } else if (cache.size > 150) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    return res.clone();
  } catch (error) {
    if (cache.get(key) === entry) cache.delete(key);
    throw error;
  }
};
