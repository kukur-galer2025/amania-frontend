// Kartu konten editorial: event, kursus, e-produk, artikel.
import React from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, Clock, Layers, MapPin, PlayCircle, Star, TrendingUp, Users } from 'lucide-react';
import {
  cx, dateParts, durationLabel, eventPhase, fmtDate, fmtTime, levelLabel, mediaUrl, priceLabel, stripHtml, tidyTitle,
} from './format';
import FallbackImage from './FallbackImage';
import { StrikePrice } from './primitives';

/* ------------------------------------------------------------------ */
/* Sampul dengan cadangan tipografis                                   */
/* ------------------------------------------------------------------ */

const COVER_TONES = [
  { bg: '#0f1b3d', fg: '#f5f3ee', accent: '#f5b544' }, // navy
  { bg: '#173a3a', fg: '#eef5f1', accent: '#f2c46b' }, // hijau tinta
  { bg: '#4a1d2b', fg: '#f7eeee', accent: '#f0b55b' }, // marun
  { bg: '#2d2a4a', fg: '#f1f0f7', accent: '#f6c069' }, // ungu tinta
  { bg: '#3b2f1e', fg: '#f6f1e7', accent: '#f4c26a' }, // sepia
];

function toneFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return COVER_TONES[h % COVER_TONES.length];
}

/** Dua huruf awal judul untuk sampul mini, mis. "AI Image Studio" → "AI". */
function monogram(title: string) {
  const words = tidyTitle(title).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  if (!words.length) return 'A';
  if (words[0].length <= 3 && words[0] === words[0].toUpperCase()) return words[0];
  return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

/**
 * Gambar sampul. Di bawahnya selalu ada sampul tipografis (label + judul serif);
 * bila gambar kosong/gagal dimuat (BrokenImageGuard menyembunyikannya),
 * sampul tipografis itulah yang terlihat.
 */
export function Cover({
  src,
  alt,
  title,
  label,
  ratio = 'aspect-[16/9]',
  fit = 'cover',
  className,
  imgClassName,
  titleSize = 'md',
  children,
  priority,
  fallback,
}: {
  src?: string | null;
  alt?: string;
  title: string;
  label?: string;
  ratio?: string;
  fit?: 'cover' | 'contain';
  className?: string;
  imgClassName?: string;
  /** 'xs' untuk thumbnail kecil (≤ 112px): hanya monogram, tanpa teks yang terpotong. */
  titleSize?: 'xs' | 'sm' | 'md' | 'lg';
  children?: React.ReactNode;
  priority?: boolean;
  /** Isi pengganti sampul tipografis default. */
  fallback?: React.ReactNode;
}) {
  const url = mediaUrl(src);
  const tone = toneFor(title || label || 'amania');
  const size = titleSize === 'lg' ? 'text-2xl md:text-3xl' : titleSize === 'sm' ? 'text-[13px] sm:text-[15px]' : 'text-lg md:text-xl';
  return (
    <div className={cx('relative overflow-hidden', !/(^|\s)!?w-/.test(`${ratio} ${className ?? ''}`) && 'w-full', ratio, className)} style={{ backgroundColor: tone.bg }}>
      {titleSize === 'xs' && !fallback ? (
        <div className="bg-dots absolute inset-0 flex items-center justify-center" aria-hidden={!!url}>
          <span className="font-serif text-lg font-semibold leading-none" style={{ color: tone.fg }}>{monogram(title || label || 'A')}</span>
        </div>
      ) : (
      <div className={cx('bg-dots absolute inset-0 flex flex-col justify-between', titleSize === 'sm' ? 'p-3 sm:p-5' : 'p-5')} aria-hidden={!!url}>
        {fallback ? fallback : label ? (
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.16em] sm:text-[10.5px]" style={{ color: tone.accent }}>{label}</span>
        ) : <span />}
        {!fallback && <span className={cx('font-serif font-semibold leading-snug line-clamp-3', size)} style={{ color: tone.fg }}>{tidyTitle(title)}</span>}
      </div>
      )}
      {url && (
        <img
          src={url}
          alt={alt ?? tidyTitle(title)}
          loading={priority ? 'eager' : 'lazy'}
          className={cx('absolute inset-0 h-full w-full', fit === 'cover' ? 'object-cover' : 'object-contain', imgClassName)}
        />
      )}
      {children}
    </div>
  );
}

/** Sampul cadangan event: tanggal besar ala sampul majalah (tanpa mengulang judul). */
export function EventDateArt({ date, venue }: { date?: string | null; venue?: string | null }) {
  const p = dateParts(date);
  return (
    <div className="flex h-full w-full items-end justify-between gap-4">
      <div>
        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">Webinar Amania</span>
        <p className="mt-2 font-serif text-7xl font-semibold leading-none text-white md:text-8xl">{p.day}</p>
        <p className="mt-1 font-serif text-2xl italic text-white/80">{fmtDate(date, { month: 'long', year: 'numeric' })}</p>
      </div>
      <span className="shrink-0 rounded-full border border-white/20 px-3 py-1 text-[12px] text-white/70">{venue || 'Online'}</span>
    </div>
  );
}

/** Blok tanggal ala kalender meja: hari (serif besar) + bulan. */
export function DateBlock({ date, className, tone = 'default', muted }: { date?: string | null; className?: string; tone?: 'default' | 'light'; muted?: boolean }) {
  const p = dateParts(date);
  const light = tone === 'light';
  return (
    <div className={cx('flex w-14 shrink-0 flex-col items-center rounded-lg border py-1.5 text-center', light ? (muted ? 'border-white/15 bg-white/5 text-white/70' : 'border-white/20 bg-white/10 text-white') : muted ? 'border-line bg-sunken text-ink-3' : 'border-line bg-surface text-ink', className)}>
      <span className={cx('text-[10px] font-semibold uppercase tracking-[0.14em]', light ? (muted ? 'text-white/55' : 'text-amber-300') : muted ? 'text-ink-3' : 'text-accent-ink')}>{p.month}</span>
      <span className="font-serif text-2xl font-semibold leading-none tabular-nums">{p.day}</span>
      <span className={cx('mt-0.5 text-[10px]', tone === 'light' ? 'text-white/60' : 'text-ink-3')}>{p.year}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Event                                                               */
/* ------------------------------------------------------------------ */

export type EventLike = {
  id?: number | string;
  slug: string;
  title: string;
  image?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  venue?: string | null;
  basic_price?: number | string | null;
  premium_price?: number | string | null;
  quota?: number | null;
  description?: string | null;
  organizer?: { name?: string | null } | null;
};

/**
 * Tampilan arsip untuk event yang sudah lewat: sampul hitam-putih dan sedikit pudar.
 * Status dihitung otomatis dari tanggal (lihat eventPhase), tanpa perlu diubah admin.
 */
export const ARCHIVE_COVER = 'grayscale opacity-75 transition-[filter,opacity] duration-300 group-hover:opacity-90';

export function EventPhaseBadge({ start, end, className }: { start?: string | null; end?: string | null; className?: string }) {
  const phase = eventPhase(start, end);
  if (phase === 'live') return <span className={cx('inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white', className)}><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />Berlangsung</span>;
  if (phase === 'upcoming') return <span className={cx('inline-flex items-center rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-[#0f1b3d]', className)}>Pendaftaran dibuka</span>;
  return <span className={cx('inline-flex items-center rounded-full bg-zinc-700/85 px-2.5 py-1 text-[11px] font-medium text-zinc-100 backdrop-blur', className)}>Selesai</span>;
}

/** Harga event: "Gratis" + info Premium bila ada. */
export function EventPrice({ event, className }: { event: EventLike; className?: string }) {
  const basic = Number(event.basic_price || 0);
  const premium = Number(event.premium_price || 0);
  return (
    <div className={cx('flex flex-wrap items-baseline gap-x-2 gap-y-1', className)}>
      {basic > 0 && <StrikePrice price={basic} size="xs" className="basis-full" />}
      <span className={cx('text-sm font-semibold', basic ? 'text-ink' : 'text-emerald-700 dark:text-emerald-400')}>{priceLabel(basic)}</span>
      {premium > 0 && <span className="text-[12.5px] text-ink-3">· Premium {priceLabel(premium)}</span>}
    </div>
  );
}

export function EventCard({ event, className, priority }: { event: EventLike; className?: string; priority?: boolean }) {
  const past = eventPhase(event.start_time, event.end_time) === 'past';
  return (
    <Link href={`/events/${event.slug}`} className={cx('group flex flex-col', className)}>
      <Cover src={event.image} title={event.title} label="Webinar" ratio="aspect-[16/9]" className={cx('rounded-xl', past && ARCHIVE_COVER)} imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" priority={priority}>
        <EventPhaseBadge start={event.start_time} end={event.end_time} className="absolute right-3 top-3" />
      </Cover>
      <div className="mt-4 flex gap-4">
        <DateBlock date={event.start_time} muted={past} />
        <div className="min-w-0 flex-1">
          <h3 className={cx('font-serif text-[1.15rem] font-semibold leading-snug line-clamp-2 text-pretty', past ? 'text-ink-2' : 'text-ink')}><span className="link-underline">{event.title}</span></h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-3">
            <span className="inline-flex items-center gap-1"><Clock size={13} />{fmtTime(event.start_time)} WIB</span>
            {event.venue && <span className="inline-flex min-w-0 items-center gap-1"><MapPin size={13} className="shrink-0" /><span className="truncate">{event.venue}</span></span>}
          </p>
          {past ? <p className="mt-2 text-[13px] text-ink-3">Arsip · sudah berlangsung</p> : <EventPrice event={event} className="mt-2" />}
        </div>
      </div>
    </Link>
  );
}

/** Baris agenda (daftar ringkas bergaris). */
export function EventRow({ event, className }: { event: EventLike; className?: string }) {
  const phase = eventPhase(event.start_time, event.end_time);
  return (
    <Link href={`/events/${event.slug}`} className={cx('group flex items-center gap-4 py-4 md:gap-6', className)}>
      <DateBlock date={event.start_time} muted={phase === 'past'} />
      <div className="min-w-0 flex-1">
        <h3 className={cx('font-serif text-base font-semibold leading-snug line-clamp-2 md:text-lg', phase === 'past' ? 'text-ink-2' : 'text-ink')}><span className="link-underline">{event.title}</span></h3>
        <p className="mt-1 text-[13px] text-ink-3">
          {fmtDate(event.start_time, { weekday: 'long', day: 'numeric', month: 'long' })} · {fmtTime(event.start_time)} WIB{event.venue ? ` · ${event.venue}` : ''}
        </p>
      </div>
      <div className="hidden shrink-0 text-right sm:block">
        {phase === 'past' ? <p className="text-sm text-ink-3">Arsip</p> : <EventPrice event={event} className="justify-end" />}
        <p className="mt-1 text-[12px] text-ink-3">{phase === 'past' ? 'Selesai' : phase === 'live' ? 'Berlangsung' : 'Akan datang'}</p>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Kursus                                                              */
/* ------------------------------------------------------------------ */

export type CourseLike = {
  id?: number | string;
  slug: string;
  title: string;
  thumbnail?: string | null;
  price?: number | string | null;
  level?: string | null;
  lessons_count?: number | null;
  total_duration?: number | null;
  students_count?: number | null;
  avg_rating?: number | null;
  reviews_avg_rating?: number | string | null;
  reviews_count?: number | null;
  description?: string | null;
  category?: { name?: string | null } | null;
  instructor?: { name?: string | null } | null;
  is_trending?: boolean;
  popularity_score?: number;
};

/** Penanda "Sedang populer" dari skor popularitas berpeluruhan waktu (backend). */
export function TrendingBadge({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#0f1b3d] shadow-sm', className)}>
      <TrendingUp size={11} strokeWidth={2.5} /> Populer
    </span>
  );
}

export function Rating({ value, count, className }: { value?: number | string | null; count?: number | null; className?: string }) {
  const v = Number(value || 0);
  if (!v) return null;
  return (
    <span className={cx('inline-flex items-center gap-1 text-[13px] text-ink-2', className)}>
      <Star size={13} className="fill-amber-400 text-amber-400" />
      <span className="font-semibold text-ink tabular-nums">{v.toFixed(1)}</span>
      {count ? <span className="text-ink-3">({count})</span> : null}
    </span>
  );
}

export function CourseCard({ course, className, href }: { course: CourseLike; className?: string; href?: string }) {
  const rating = course.avg_rating || course.reviews_avg_rating;
  return (
    <Link href={href ?? `/courses/${course.slug}`} className={cx('group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface card-lift', className)}>
      <Cover src={course.thumbnail} title={course.title} label={course.category?.name || 'Kursus'} ratio="aspect-[16/9]" imgClassName="transition-transform duration-500 group-hover:scale-[1.03]">
        {course.is_trending && <TrendingBadge className="absolute left-3 top-3" />}
      </Cover>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{course.category?.name || 'Kursus'} · {levelLabel(course.level)}</p>
        <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-ink line-clamp-2 text-pretty">{course.title}</h3>
        {course.instructor?.name && <p className="mt-1 text-[13px] text-ink-3">oleh {course.instructor.name}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-3">
          {!!course.lessons_count && <span className="inline-flex items-center gap-1"><PlayCircle size={13} />{course.lessons_count} materi</span>}
          {!!course.total_duration && <span className="inline-flex items-center gap-1"><Clock size={13} />{durationLabel(course.total_duration)}</span>}
          {!!course.students_count && <span className="inline-flex items-center gap-1"><Users size={13} />{course.students_count} peserta</span>}
        </div>
        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between border-t border-line pt-4">
            <span className="flex flex-col gap-1">
              <StrikePrice price={course.price} size="xs" />
              <span className={cx('text-[15px] font-semibold', Number(course.price || 0) ? 'text-ink' : 'text-emerald-700 dark:text-emerald-400')}>{priceLabel(course.price)}</span>
            </span>
            <Rating value={rating} count={course.reviews_count} />
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* E-produk                                                            */
/* ------------------------------------------------------------------ */

export type ProductLike = {
  id?: number | string;
  slug: string;
  title: string;
  cover_image?: string | null;
  price?: number | string | null;
  reviews_avg_rating?: number | string | null;
  reviews_count?: number | null;
  is_purchased?: boolean;
  category?: { name?: string | null } | null;
  author?: { name?: string | null } | null;
  is_trending?: boolean;
  popularity_score?: number;
};

/** Sampul produk diletakkan utuh di atas "rak" (semua rasio tetap rapi). */
export function ProductShelf({ product, className, ratio = 'aspect-square', compact }: {
  product: ProductLike; className?: string; ratio?: string;
  /** Thumbnail kecil (keranjang, riwayat): sampul tanpa gambar hanya menampilkan monogram. */
  compact?: boolean;
}) {
  const fallback = (
    <Cover src={null} title={product.title} label={compact ? undefined : product.category?.name || 'E-Produk'} ratio="aspect-[3/4] h-full max-w-full w-auto" titleSize={compact ? 'xs' : 'sm'} className="rounded-md shadow-[0_14px_22px_-8px_rgba(15,27,61,0.45)] transition-transform duration-500 group-hover:-translate-y-1" />
  );
  return (
    <div className={cx('relative flex items-center justify-center overflow-hidden rounded-xl bg-sunken p-4 sm:p-7', ratio, className)}>
      <FallbackImage
        src={mediaUrl(product.cover_image)}
        alt={tidyTitle(product.title)}
        loading="lazy"
        fallback={fallback}
        className="h-full w-full object-contain drop-shadow-[0_14px_22px_rgba(15,27,61,0.28)] transition-transform duration-500 group-hover:-translate-y-1"
      />
    </div>
  );
}

export function ProductCard({ product, className }: { product: ProductLike; className?: string }) {
  return (
    <Link href={`/e-products/${product.slug}`} className={cx('group flex flex-col', className)}>
      <div className="relative">
        <ProductShelf product={product} />
        {product.is_trending && <TrendingBadge className="absolute left-2.5 top-2.5" />}
      </div>
      <div className="mt-4 flex flex-1 flex-col">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{product.category?.name || 'E-Produk'}</p>
        <h3 className="mt-1.5 font-serif text-[1.05rem] font-semibold leading-snug text-ink line-clamp-2"><span className="link-underline">{tidyTitle(product.title)}</span></h3>
        {product.author?.name && <p className="mt-1 text-[13px] text-ink-3">{product.author.name}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          {product.is_purchased ? (
            <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Sudah dimiliki</span>
          ) : (
            <span className="flex min-w-0 flex-col gap-1">
              <StrikePrice price={product.price} size="xs" />
              <span className={cx('text-[15px] font-semibold', Number(product.price || 0) ? 'text-ink' : 'text-emerald-700 dark:text-emerald-400')}>{priceLabel(product.price)}</span>
            </span>
          )}
          <Rating value={product.reviews_avg_rating} count={product.reviews_count} />
        </div>
      </div>
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Artikel                                                             */
/* ------------------------------------------------------------------ */

export type ArticleLike = {
  id?: number | string;
  slug: string;
  title: string;
  image?: string | null;
  content?: string | null;
  excerpt?: string | null;
  read_time?: number | null;
  created_at?: string | null;
  category?: { name?: string | null } | null;
  author?: { name?: string | null } | null;
};

function ArticleMeta({ article, className }: { article: ArticleLike; className?: string }) {
  return (
    <p className={cx('flex flex-wrap items-center gap-x-2 text-[12.5px] text-ink-3', className)}>
      {article.author?.name && <span className="font-medium text-ink-2">{article.author.name}</span>}
      {article.author?.name && <span aria-hidden>·</span>}
      <span>{fmtDate(article.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
      {!!article.read_time && (<><span aria-hidden>·</span><span>{article.read_time} menit baca</span></>)}
    </p>
  );
}

export function ArticleCard({ article, variant = 'grid', className, priority }: { article: ArticleLike; variant?: 'grid' | 'feature' | 'compact' | 'row'; className?: string; priority?: boolean }) {
  const href = `/articles/${article.slug}`;
  const cat = article.category?.name || 'Artikel';
  const excerpt = article.excerpt || stripHtml(article.content, variant === 'feature' ? 220 : 130);

  if (variant === 'compact') {
    return (
      <Link href={href} className={cx('group flex gap-4', className)}>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{cat}</p>
          <h3 className="mt-1 font-serif text-[1.02rem] font-semibold leading-snug text-ink line-clamp-3"><span className="link-underline">{article.title}</span></h3>
          <ArticleMeta article={{ ...article, author: null }} className="mt-1.5" />
        </div>
        <Cover src={article.image} title={article.title} ratio="aspect-square" className="w-20 shrink-0 rounded-lg" titleSize="xs" />
      </Link>
    );
  }

  if (variant === 'row') {
    return (
      <Link href={href} className={cx('group grid gap-5 sm:grid-cols-[minmax(0,1fr)_14rem] sm:gap-8', className)}>
        <div className="min-w-0 sm:order-1 order-2">
          <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{cat}</p>
          <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-ink md:text-2xl text-pretty"><span className="link-underline">{article.title}</span></h3>
          {excerpt && <p className="mt-2 text-[15px] leading-relaxed text-ink-2 line-clamp-2">{excerpt}</p>}
          <ArticleMeta article={article} className="mt-3" />
        </div>
        <Cover src={article.image} title={article.title} label={cat} ratio="aspect-[16/10]" className="order-1 rounded-xl sm:order-2" imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" />
      </Link>
    );
  }

  const feature = variant === 'feature';
  return (
    <Link href={href} className={cx('group flex flex-col', className)}>
      <Cover src={article.image} title={article.title} label={cat} ratio={feature ? 'aspect-[16/9]' : 'aspect-[16/10]'} className="rounded-xl" titleSize={feature ? 'lg' : 'md'} imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" priority={priority} />
      <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{cat}</p>
      <h3 className={cx('mt-2 font-serif font-semibold leading-snug text-ink text-pretty', feature ? 'text-2xl md:text-[2rem] md:leading-tight' : 'text-lg line-clamp-3')}>
        <span className="link-underline">{article.title}</span>
      </h3>
      {excerpt && <p className={cx('mt-2 leading-relaxed text-ink-2', feature ? 'text-base line-clamp-3' : 'text-[14.5px] line-clamp-2')}>{excerpt}</p>}
      <ArticleMeta article={article} className="mt-3" />
    </Link>
  );
}

/* Ikon kecil yang sering dipakai halaman. */
export const MetaIcons = { BookOpen, CalendarDays, Clock, Layers, MapPin, PlayCircle, Star, Users };
