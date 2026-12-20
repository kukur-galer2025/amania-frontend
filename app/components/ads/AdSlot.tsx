"use client";

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/app/utils/api';
import { cx, mediaUrl } from '@/app/components/ui/format';
import { AD_FORMATS, slotByKey, type AdSlotKey, type Advertisement } from './slots';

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

export function useSlotAds(slot: AdSlotKey) {
  const [ads, setAds] = useState<Advertisement[]>([]);
  useEffect(() => {
    let alive = true;
    loadSlot(slot).then((a) => { if (alive) setAds(a); });
    return () => { alive = false; };
  }, [slot]);
  return ads;
}

const isMobileViewport = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches;

/** Satu kreatif iklan. Gambar yang rasionya tidak pas tetap tampil utuh di atas latar blur. */
export function AdCreative({ ad, format, eager }: { ad: Advertisement; format: 'banner' | 'kotak'; eager?: boolean }) {
  const [fit, setFit] = useState<'cover' | 'contain'>('cover');
  const src = mediaUrl(ad.image_path) || '';
  const mobileSrc = format === 'banner' && ad.image_mobile_path ? mediaUrl(ad.image_mobile_path) : null;

  const onLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    const f = AD_FORMATS[format];
    const frame = format === 'banner' && isMobileViewport() ? f.mobile!.w / f.mobile!.h : f.desktop.w / f.desktop.h;
    setFit(Math.abs(ratio - frame) / frame <= 0.1 ? 'cover' : 'contain');
  };

  const body = (
    <>
      {fit === 'contain' && <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-35 blur-3xl saturate-150" />}
      <picture>
        {mobileSrc && <source media="(max-width: 639px)" srcSet={mobileSrc} />}
        <img src={src} alt={ad.title} loading={eager ? 'eager' : 'lazy'} onLoad={onLoad} className={cx('absolute inset-0 h-full w-full transition-transform duration-500', fit === 'cover' ? 'object-cover' : 'object-contain', ad.url && 'group-hover/ad:scale-[1.015]')} />
      </picture>
    </>
  );

  return ad.url
    ? <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer" className="group/ad absolute inset-0 block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" aria-label={`${ad.title} (promosi, terbuka di tab baru)`}>{body}</a>
    : <div className="absolute inset-0">{body}</div>;
}

/** Label & kendali di atas iklan: gaya editorial, di luar gambar agar kreatif tetap bersih. */
function AdHeader({ count, idx, onPrev, onNext }: { count: number; idx: number; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-ink-3">
        <span aria-hidden className="h-px w-5 bg-line-strong" />Promosi
      </p>
      {count > 1 && (
        <div className="flex items-center gap-1 text-ink-3">
          <button type="button" onClick={onPrev} aria-label="Promosi sebelumnya" className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-sunken hover:text-ink"><ChevronLeft size={15} /></button>
          <span className="min-w-[2.25rem] text-center text-[12px] tabular-nums">{idx + 1}/{count}</span>
          <button type="button" onClick={onNext} aria-label="Promosi berikutnya" className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-sunken hover:text-ink"><ChevronRight size={15} /></button>
        </div>
      )}
    </div>
  );
}

const FRAME = 'relative w-full overflow-hidden rounded-xl bg-sunken ring-1 ring-inset ring-line';

/**
 * Slot iklan. Tidak merender apa pun bila slot kosong.
 * Ukuran bingkai mengikuti format slot (lihat slots.ts), jadi tata letak halaman tetap rapi.
 */
export default function AdSlot({ slot, className }: { slot: AdSlotKey; className?: string }) {
  const ads = useSlotAds(slot);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const format = slotByKey(slot)?.format || 'banner';

  useEffect(() => {
    if (ads.length < 2 || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % ads.length), 7000);
    return () => clearInterval(t);
  }, [ads.length, paused]);

  if (!ads.length) return null;
  const idx = i % ads.length;

  return (
    <aside aria-label="Promosi" className={cx('relative', className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <AdHeader count={ads.length} idx={idx} onPrev={() => setI((idx - 1 + ads.length) % ads.length)} onNext={() => setI((idx + 1) % ads.length)} />
      <div className={cx(FRAME, format === 'banner' ? 'aspect-[2/1] sm:aspect-[4/1]' : 'aspect-[4/5]')}>
        {ads.map((ad, n) => (
          <div key={ad.id} className={cx('absolute inset-0 transition-opacity duration-700', n === idx ? 'opacity-100' : 'pointer-events-none opacity-0')} aria-hidden={n !== idx}>
            <AdCreative ad={ad} format={format} eager={n === 0} />
          </div>
        ))}
      </div>
    </aside>
  );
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
  if (!ads.length) return null;
  return (
    <div className={cx('grid grid-cols-1 gap-5', className)}>
      {ads.map((ad, n) => (
        <div key={ad.id} className={cx(FRAME, format === 'banner' ? 'aspect-[2/1] sm:aspect-[4/1]' : 'aspect-[4/5]')}>
          <AdCreative ad={ad} format={format} eager={n === 0} />
        </div>
      ))}
    </div>
  );
}
