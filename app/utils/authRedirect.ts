// Menyimpan & membaca halaman tujuan setelah login/daftar.
// Hanya path internal ("/..."), bukan URL luar, agar tidak bisa dipakai untuk open-redirect.

const KEY = 'redirectAfterLogin';

const isSafePath = (p: unknown): p is string =>
  typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/login') && !p.startsWith('/register');

export function rememberRedirect(path?: string) {
  if (typeof window === 'undefined') return;
  const target = path ?? window.location.pathname + window.location.search;
  try {
    if (isSafePath(target)) sessionStorage.setItem(KEY, target);
  } catch {
    /* sessionStorage bisa diblokir; abaikan */
  }
}

/** Mengambil tujuan yang tersimpan (sekali pakai), atau `fallback` bila tidak ada. */
export function consumeRedirect(fallback = '/beranda'): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const target = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return isSafePath(target) ? target : fallback;
  } catch {
    return fallback;
  }
}
