import { apiFetch } from '@/app/utils/api';

/**
 * Unduh berkas dari endpoint API yang butuh header Authorization.
 * Pesan error dari API (JSON) diteruskan apa adanya.
 */
export async function downloadBlob(path: string, filename: string | ((b: Blob) => string), fallbackError: string) {
  const res = await apiFetch(path);
  if (!res.ok) {
    const isJson = res.headers.get('content-type')?.includes('application/json');
    throw new Error(isJson ? (await res.json()).message || fallbackError : fallbackError);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = typeof filename === 'function' ? filename(blob) : filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const certificateFileName = (title: string) =>
  `Sertifikat-${title.replace(/[^a-zA-Z0-9 \-_]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'Amania'}.pdf`;
