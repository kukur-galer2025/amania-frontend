/**
 * Katalog slot iklan Amania. Setiap slot = satu posisi tetap di halaman member.
 * Bingkai iklan mengikuti bentuk gambar (lihat AdCreative), jadi gambar apa pun
 * tampil utuh; ukuran di sini adalah ukuran yang paling pas untuk tiap format.
 * Harus sama dengan backend/app/Models/Advertisement.php (konstanta SLOTS).
 */

export type AdFormatKey = 'banner' | 'kotak';

export type AdFormat = {
  key: AdFormatKey;
  label: string;
  /** Ukuran yang disarankan (px) dan rasio. */
  desktop: { w: number; h: number };
  /** Ukuran khusus ponsel (opsional; hanya banner). */
  mobile?: { w: number; h: number };
  note: string;
};

export const AD_FORMATS: Record<AdFormatKey, AdFormat> = {
  banner: {
    key: 'banner',
    label: 'Banner lebar',
    desktop: { w: 1600, h: 400 },
    mobile: { w: 800, h: 400 },
    note: 'Gambar lebar (4:1) membentang selebar konten. Gambar yang lebih kotak (poster, 16:9) otomatis tampil sebagai kartu: gambar di kiri, judul & tombol di kanan.',
  },
  kotak: {
    key: 'kotak',
    label: 'Tegak / poster',
    desktop: { w: 800, h: 1000 },
    note: 'Gambar tegak: 4:5 atau poster A4 (mis. 1240×1754). Tampil utuh setinggi bentuk aslinya.',
  },
};

export type AdSlotKey =
  | 'beranda_sorotan' | 'beranda_atas' | 'beranda_tengah'
  | 'event_daftar' | 'event_detail'
  | 'kursus_daftar' | 'kursus_detail'
  | 'eproduk_daftar'
  | 'artikel_daftar' | 'artikel_baca' | 'artikel_samping'
  | 'promo';

export type AdSlot = {
  key: AdSlotKey;
  page: string;
  path: string;
  position: string;
  format: AdFormatKey;
  /** Letak pada diagram mini halaman (untuk panel admin). */
  diagram: 'hero-side' | 'below-hero' | 'middle' | 'top-list' | 'sidebar' | 'after-content' | 'gallery';
};

export const AD_SLOTS: AdSlot[] = [
  { key: 'beranda_sorotan', page: 'Beranda', path: '/beranda', position: 'Sorotan di samping judul utama (paling atas). Selama aktif, menggantikan kartu event sorotan', format: 'kotak', diagram: 'hero-side' },
  { key: 'beranda_atas', page: 'Beranda', path: '/beranda', position: 'Di bawah hero, sebelum agenda event (paling terlihat)', format: 'banner', diagram: 'below-hero' },
  { key: 'beranda_tengah', page: 'Beranda', path: '/beranda', position: 'Di antara bagian event dan kursus', format: 'banner', diagram: 'middle' },
  { key: 'event_daftar', page: 'Event', path: '/events', position: 'Di sela daftar event: setelah kelompok bulan pertama (atau setelah 6 event pertama)', format: 'banner', diagram: 'top-list' },
  { key: 'event_detail', page: 'Detail event', path: '/events/…', position: 'Setelah deskripsi event, sebelum narasumber', format: 'banner', diagram: 'after-content' },
  { key: 'kursus_daftar', page: 'Kursus', path: '/courses', position: 'Di sela daftar kursus: setelah 6 kursus pertama (atau di akhir daftar bila kurang)', format: 'banner', diagram: 'top-list' },
  { key: 'kursus_detail', page: 'Detail kursus', path: '/courses/…', position: 'Setelah kurikulum, sebelum profil instruktur', format: 'banner', diagram: 'after-content' },
  { key: 'eproduk_daftar', page: 'E-Produk', path: '/e-products', position: 'Di antara kategori produk pertama dan kedua', format: 'banner', diagram: 'top-list' },
  { key: 'artikel_daftar', page: 'Artikel', path: '/articles', position: 'Kolom samping daftar artikel', format: 'kotak', diagram: 'sidebar' },
  { key: 'artikel_baca', page: 'Baca artikel', path: '/articles/…', position: 'Setelah isi artikel', format: 'banner', diagram: 'after-content' },
  { key: 'artikel_samping', page: 'Baca artikel', path: '/articles/…', position: 'Kolom kanan, ikut menempel saat digulir (desktop saja)', format: 'kotak', diagram: 'sidebar' },
  { key: 'promo', page: 'Promo', path: '/promo', position: 'Galeri banner promo', format: 'banner', diagram: 'gallery' },
];

export const slotByKey = (k: string) => AD_SLOTS.find((s) => s.key === k);

export type Advertisement = {
  id: number;
  title: string;
  placement: string[] | string | null;
  image_path: string;
  image_mobile_path?: string | null;
  url?: string | null;
  is_active?: boolean;
  order?: number;
  created_at?: string;
};

export function placementList(p: Advertisement['placement']): string[] {
  if (Array.isArray(p)) return p;
  if (!p) return [];
  try { const v = JSON.parse(p); return Array.isArray(v) ? v : [p]; } catch { return [p]; }
}
