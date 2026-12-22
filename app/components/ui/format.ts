// Helper format bersama untuk halaman member (tanggal WIB, rupiah, media, teks).

export const STORAGE_URL = process.env.NEXT_PUBLIC_STORAGE_URL || 'http://127.0.0.1:8000/storage';

/** URL media dari storage Laravel; menerima path relatif atau URL penuh. */
export function mediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) return path;
  return `${STORAGE_URL}/${path.replace(/^\/+/, '')}`;
}

export function avatarUrl(user?: { name?: string | null; avatar?: string | null } | null): string {
  const src = mediaUrl(user?.avatar);
  if (src) return src;
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'A')}&background=0f1b3d&color=f5f3ee&bold=true`;
}

export function avatarFallback(name?: string | null) {
  return (e: React.SyntheticEvent<HTMLImageElement>) => {
    const t = e.currentTarget;
    t.onerror = null;
    t.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'A')}&background=0f1b3d&color=f5f3ee&bold=true`;
  };
}

const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 });

export function rupiah(value?: number | string | null): string {
  const n = Number(value ?? 0);
  return idr.format(Number.isFinite(n) ? n : 0).replace(/\s/g, '');
}

/** "Gratis" untuk 0/null, selain itu format rupiah. */
export function priceLabel(value?: number | string | null): string {
  const n = Number(value ?? 0);
  return !n ? 'Gratis' : rupiah(n);
}

/**
 * Harga coret (harga normal) untuk materi promosi: harga jual × LIST_PRICE_MULTIPLIER.
 * Dipakai konsisten di kartu, detail, keranjang, checkout, dan dialog pembayaran.
 */
export const LIST_PRICE_MULTIPLIER = 5;
export const LIST_DISCOUNT_PERCENT = Math.round((1 - 1 / LIST_PRICE_MULTIPLIER) * 100);
export function listPrice(value?: number | string | null): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n * LIST_PRICE_MULTIPLIER : 0;
}

/** Tanggal dari API. String tanpa zona waktu ("YYYY-MM-DD HH:mm:ss") dianggap WIB. */
export function parseDate(value?: string | number | Date | null): Date | null {
  if (value == null || value === '') return null;
  if (value instanceof Date) return value;
  if (typeof value === 'number') return new Date(value);
  let s = value.trim();
  if (/^\d{4}-\d{2}-\d{2} \d/.test(s)) s = s.replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T[\d:.]+$/.test(s)) s += '+07:00';
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

const TZ = 'Asia/Jakarta';

export function fmtDate(value: Parameters<typeof parseDate>[0], opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }): string {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('id-ID', { timeZone: TZ, ...opts }) : '-';
}

export function fmtTime(value: Parameters<typeof parseDate>[0]): string {
  const d = parseDate(value);
  return d ? d.toLocaleTimeString('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).replace('.', ':') : '-';
}

export function fmtDateTime(value: Parameters<typeof parseDate>[0]): string {
  const d = parseDate(value);
  if (!d) return '-';
  return `${fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' })}, ${fmtTime(d)} WIB`;
}

/** Bagian tanggal untuk blok kalender: { day: "03", month: "Jul", weekday: "Jum", year: "2026" } */
export function dateParts(value: Parameters<typeof parseDate>[0]) {
  const d = parseDate(value);
  if (!d) return { day: '--', month: '', weekday: '', year: '' };
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('id-ID', { timeZone: TZ, ...o });
  return {
    day: part({ day: '2-digit' }),
    month: part({ month: 'short' }).replace('.', ''),
    weekday: part({ weekday: 'short' }).replace('.', ''),
    year: part({ year: 'numeric' }),
  };
}

export function timeAgo(value: Parameters<typeof parseDate>[0]): string {
  const d = parseDate(value);
  if (!d) return '';
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'baru saja';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days} hari lalu`;
  return fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' });
}

export type EventPhase = 'upcoming' | 'live' | 'past';

export function eventPhase(start?: string | null, end?: string | null, now = Date.now()): EventPhase {
  const s = parseDate(start)?.getTime();
  const e = parseDate(end)?.getTime() ?? (s != null ? s + 2 * 3600_000 : undefined);
  if (s == null) return 'upcoming';
  if (now < s) return 'upcoming';
  if (e != null && now <= e) return 'live';
  return 'past';
}

/** Teks polos dari HTML editor (untuk ringkasan kartu). */
export function stripHtml(html?: string | null, max?: number): string {
  if (!html) return '';
  const text = html
    .replace(/<(br|\/p|\/h\d|\/li)\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
  if (max && text.length > max) return text.slice(0, max).replace(/\s+\S*$/, '') + '…';
  return text;
}

/** Judul berkas yang memakai garis bawah (mis. "Materi_WEBINAR X") jadi lebih rapi. */
export function tidyTitle(title?: string | null): string {
  return (title || '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
}

export const LEVEL_LABEL: Record<string, string> = {
  beginner: 'Pemula',
  intermediate: 'Menengah',
  advanced: 'Lanjutan',
  all: 'Semua level',
};

export function levelLabel(level?: string | null) {
  return (level && LEVEL_LABEL[level.toLowerCase()]) || level || 'Semua level';
}

/** Menit → "1 j 10 m" / "45 menit" */
export function durationLabel(minutes?: number | string | null): string {
  const n = Math.round(Number(minutes || 0));
  if (!n) return '';
  if (n < 60) return `${n} menit`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} j ${m} m` : `${h} jam`;
}

export function initials(text?: string | null, n = 2): string {
  return (text || 'A')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, n)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/**
 * Tag artikel yang layak tampil: kata kunci pendek, bukan kalimat.
 * Bila daftar tag berisi kalimat (paragraf yang tertempel lalu terpecah di
 * koma), seluruh daftar dianggap rusak dan tidak ditampilkan.
 * (Aturan sama dengan App\Support\ArticleTags di backend.)
 */
export function cleanTags(tags?: string[] | null, max = 8): string[] {
  const out = new Map<string, string>();
  for (const raw of tags || []) {
    const t = String(raw ?? '').trim().replace(/^#+/, '').replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if (t.length > 32 || t.split(' ').length > 4 || /[.!?;:—]/.test(t)) return [];
    if (!out.has(t.toLowerCase())) out.set(t.toLowerCase(), t);
  }
  return [...out.values()].slice(0, max);
}
