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

/* ------------------------------------------------------------------ */
/* Pencarian tahan salah ketik (sama dengan algoritma di backend)      */
/* ------------------------------------------------------------------ */

const SEARCH_STOPWORDS = new Set(['dan', 'di', 'ke', 'dari', 'yang', 'untuk', 'dengan', 'atau', 'pada', 'dalam', 'the', 'of', 'and', 'a', 'to', 'in', 'for']);

/** Huruf kecil, tanpa aksen/HTML; "e-book" → "ebook", "Next.js" → "nextjs". */
export function normalizeSearch(text?: string | null): string {
  return String(text ?? '')
    .replace(/<[^>]*>/g, ' ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/([a-z0-9])[-.](?=[a-z0-9])/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function searchTokens(text?: string | null, keepStopwords = false): string[] {
  const out = new Set<string>();
  for (const t of normalizeSearch(text).split(' ')) {
    if (t.length < 2 || (!keepStopwords && SEARCH_STOPWORDS.has(t))) continue;
    out.add(t);
  }
  return [...out];
}

/** Jarak Damerau-Levenshtein dengan batas (berhenti lebih awal bila melewati `max`). */
export function editDistance(a: string, b: string, max = 2): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

function tokenMatch(q: string, t: string): number {
  if (q === t) return 1;
  if (q.length >= 2 && t.length > q.length && t.startsWith(q)) return 0.85;
  if (t.length >= 4 && q.length > t.length && q.startsWith(t)) return 0.6;
  const allowed = q.length <= 3 ? 0 : q.length <= 6 ? 1 : 2;
  if (!allowed || (q[0] !== t[0] && allowed < 2)) return 0;
  const d = editDistance(q, t, allowed);
  if (d <= allowed) return d === 1 ? 0.7 : 0.5;
  if (q.length >= 4 && t.length > q.length && editDistance(q, t.slice(0, q.length), 1) <= 1) return 0.55;
  return 0;
}

/**
 * Skor kecocokan kueri terhadap teks (0 = tidak cocok). Toleran salah ketik:
 * "googel" cocok dengan "Google", "markting" dengan "Marketing", "dosn" dengan "dosen".
 * `fields` boleh berbobot: [[judul, 3], [deskripsi, 1]].
 */
export function fuzzyScore(query: string, fields: string | Array<[string | null | undefined, number]>): number {
  const qTokens = searchTokens(query).length ? searchTokens(query) : searchTokens(query, true);
  if (!qTokens.length) return 1;
  const list: Array<[string | null | undefined, number]> = typeof fields === 'string' ? [[fields, 1]] : fields;
  const weighted = list.map(([text, w]) => [searchTokens(text), w] as const);
  let score = 0;
  let matched = 0;
  for (const q of qTokens) {
    let best = 0;
    for (const [tokens, w] of weighted) for (const t of tokens) best = Math.max(best, tokenMatch(q, t) * w);
    if (best > 0) { matched++; score += best; }
  }
  const coverage = matched / qTokens.length;
  if (coverage < (qTokens.length <= 2 ? 1 : 0.6)) return 0;
  return score * coverage;
}
