"use client";

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/app/utils/api';
import { cx, mediaUrl } from '@/app/components/ui/format';
import { slotByKey, type AdFormatKey, type AdSlotKey, type Advertisement } from './slots';

/* Iklan per slot di-cache selama halaman terbuka agar tidak diambil berulang. */
const cache = new Map<string, Promise<Advertisement[]>>();
function loadSlot(slot: string): Promise<Advertisement[]> {
  if (!cache.has(slot)) {
    cache.set(slot, apiFetch(`/advertisements?placement=${encodeURIComponent(slot)}`)
      .then((r) => r.json())
      .then((j) => (j.success && Array.isArray(j.data) ? j.data : []))
      .catch(() => { cache.delete(slot); return []; }));
  }
  return cache.get(slot)!;
}

/** Iklan aktif di satu slot; `null` selama masih dimuat. */
export function useSlotAds(slot: AdSlotKey) {
  const [ads, setAds] = useState<Advertisement[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadSlot(slot).then((a) => { if (alive) setAds(a); });
    return () => { alive = false; };
  }, [slot]);
  return ads;
}

/**
 * Banner yang lebih lebar dari rasio ini (mis. 1600×400 = 4:1, 1200×479 ≈ 2.5:1)
 * tampil penuh selebar konten. Gambar yang lebih "kotak" (poster, persegi, 16:9)
 * akan terlalu tinggi bila dibentangkan, jadi di layar lebar tampil sebagai kartu:
 * gambar utuh di kiri + judul & tombol di kanan.
 */
const BLEED_MIN_RATIO = 2.4;

function hostOf(url?: string | null) {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/**
 * Satu kreatif iklan. Bingkai selalu mengikuti bentuk gambar, jadi gambar
 * apa pun tampil utuh tanpa terpotong dan tanpa ruang kosong.
 */
export function AdCreative({ ad, format, eager, className, plain }: {
  ad: Advertisement; format: AdFormatKey; eager?: boolean; className?: string;
  /** Tanpa panel judul di tata letak kartu (bila judul sudah ditampilkan di luar). */
  plain?: boolean;
}) {
  const [ratio, setRatio] = useState<number | null>(null);
  const src = mediaUrl(ad.image_path) || '';
  const mobileSrc = format === 'banner' && ad.image_mobile_path ? mediaUrl(ad.image_mobile_path) : null;
  const host = hostOf(ad.url);
  const card = format === 'banner' && !plain && ratio !== null && ratio < BLEED_MIN_RATIO;

  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    if (w && h) setRatio(w / h);
  };

  const image = (imgClass: string) => (
    <picture>
      {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
      <img src={src} alt={ad.title} loading={eager ? 'eager' : 'lazy'} onLoad={onLoad} className={imgClass} />
    </picture>
  );

  let body: React.ReactNode;
  if (ratio === null) {
    // Belum tahu bentuk gambar: tahan tempat dengan rasio bawaan format agar halaman tidak melompat.
    body = (
      <div className={cx('relative w-full animate-pulse bg-sunken', format === 'banner' ? 'aspect-[2/1] sm:aspect-[4/1]' : 'aspect-[4/5]')}>
        {image('absolute inset-0 h-full w-full opacity-0')}
      </div>
    );
  } else if (card) {
    body = (
      <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-center justify-center bg-sunken">
          {image('block h-auto w-full sm:max-h-[340px] sm:w-auto sm:max-w-[520px] lg:max-h-[380px]')}
        </div>
        <div className="hidden min-w-0 flex-col justify-center gap-4 p-8 sm:flex lg:px-12">
          <p className="font-serif text-2xl font-semibold leading-snug text-ink line-clamp-3 text-balance lg:text-[1.75rem]">{ad.title}</p>
          {ad.url && (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-paper transition-transform group-hover/ad:translate-x-0.5">
              {host ? `Kunjungi ${host}` : 'Selengkapnya'} <ArrowUpRight size={15} />
            </span>
          )}
        </div>
      </div>
    );
  } else if (format === 'banner' && ratio < BLEED_MIN_RATIO) {
    // Kartu tanpa teks: gambar utuh di tengah, tidak dibentangkan setinggi layar.
    body = <div className="flex justify-center bg-sunken">{image('block h-auto w-full sm:max-h-[420px] sm:w-auto')}</div>;
  } else {
    body = image('block h-auto max-h-[85vh] w-full object-contain');
  }

  const frame = cx('block overflow-hidden rounded-xl bg-surface ring-1 ring-inset ring-line', className);
  return ad.url
    ? <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer" className={cx(frame, 'group/ad focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent')} aria-label={`${ad.title} (promosi, terbuka di tab baru)`}>{body}</a>
    : <div className={frame}>{body}</div>;
}

/** Label & kendali di atas iklan: gaya editorial, di luar gambar agar kreatif tetap bersih. */
function AdHeader({ count, idx, onPrev, onNext, tone }: { count: number; idx: number; onPrev: () => void; onNext: () => void; tone: 'default' | 'light' }) {
  const light = tone === 'light';
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <p className={cx('flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em]', light ? 'text-white/60' : 'text-ink-3')}>
        <span aria-hidden className={cx('h-px w-5', light ? 'bg-white/30' : 'bg-line-strong')} />Promosi
      </p>
      {count > 1 && (
        <div className={cx('flex items-center gap-1', light ? 'text-white/60' : 'text-ink-3')}>
          <button type="button" onClick={onPrev} aria-label="Promosi sebelumnya" className={cx('flex h-7 w-7 items-center justify-center rounded-full', light ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-sunken hover:text-ink')}><ChevronLeft size={15} /></button>
          <span className="min-w-[2.25rem] text-center text-[12px] tabular-nums">{idx + 1}/{count}</span>
          <button type="button" onClick={onNext} aria-label="Promosi berikutnya" className={cx('flex h-7 w-7 items-center justify-center rounded-full', light ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-sunken hover:text-ink')}><ChevronRight size={15} /></button>
        </div>
      )}
    </div>
  );
}

/**
 * Beberapa iklan bergantian di satu tempat. Tinggi area mengikuti iklan yang
 * sedang tampil (tidak ada ruang kosong bila bentuk gambarnya berbeda), dan
 * pergantian otomatis hanya berjalan saat iklan terlihat di layar, jadi
 * konten yang sedang dibaca tidak ikut bergeser.
 */
export function AdRotator({ ads, format, className, tone = 'default' }: { ads: Advertisement[]; format: AdFormatKey; className?: string; tone?: 'default' | 'light' }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio >= 0.6), { threshold: [0, 0.6, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (ads.length < 2 || paused || !visible) return;
    const t = setInterval(() => setI((n) => (n + 1) % ads.length), 7000);
    return () => clearInterval(t);
  }, [ads.length, paused, visible]);

  if (!ads.length) return null;
  const idx = i % ads.length;

  return (
    <aside ref={ref} aria-label="Promosi" className={cx('relative', className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <AdHeader count={ads.length} idx={idx} tone={tone} onPrev={() => setI((idx - 1 + ads.length) % ads.length)} onNext={() => setI((idx + 1) % ads.length)} />
      <div className="relative">
        {ads.map((ad, n) => (
          <div
            key={ad.id}
            inert={n !== idx}
            aria-hidden={n !== idx}
            className={cx('transition-opacity duration-500', n === idx ? 'relative opacity-100' : 'pointer-events-none absolute inset-x-0 top-0 opacity-0')}
          >
            <AdCreative ad={ad} format={format} eager={n === 0} />
          </div>
        ))}
      </div>
    </aside>
  );
}

/** Slot iklan. Tidak merender apa pun bila slot kosong. */
export default function AdSlot({ slot, className }: { slot: AdSlotKey; className?: string }) {
  const ads = useSlotAds(slot);
  if (!ads?.length) return null;
  return <AdRotator ads={ads} format={slotByKey(slot)?.format || 'banner'} className={className} />;
}

/**
 * Iklan di sela daftar (in-feed). Dipasang sebagai satu baris penuh di dalam grid,
 * jadi diberi jarak atas-bawah agar terpisah jelas dari kartu konten.
 */
export function InFeedAd({ slot }: { slot: AdSlotKey }) {
  return <AdSlot slot={slot} className="col-span-full border-y border-line py-8" />;
}

/** Posisi sisipan in-feed: kelipatan jumlah kolom grid agar tidak ada sel kosong. */
export const IN_FEED_AFTER = { grid3: 6, grid4: 12 } as const;

/** Semua iklan di satu slot ditampilkan berurutan (dipakai halaman Promo). */
export function AdGallery({ slot, className }: { slot: AdSlotKey; className?: string }) {
  const ads = useSlotAds(slot);
  const format = slotByKey(slot)?.format || 'banner';
  if (!ads?.length) return null;
  return (
    <div className={cx('grid grid-cols-1 gap-5', className)}>
      {ads.map((ad, n) => <AdCreative key={ad.id} ad={ad} format={format} eager={n === 0} />)}
    </div>
  );
}
