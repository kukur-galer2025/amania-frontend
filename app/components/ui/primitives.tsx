// Komponen dasar sistem editorial Amania (halaman member).
import React from 'react';
import Link from 'next/link';
import { ChevronRight, Search, X } from 'lucide-react';
import { cx, listPrice, LIST_DISCOUNT_PERCENT, rupiah } from './format';

/* ------------------------------------------------------------------ */
/* Tata letak                                                          */
/* ------------------------------------------------------------------ */

const WIDTH = {
  narrow: 'max-w-3xl',
  default: 'max-w-7xl',
  wide: 'max-w-[90rem]',
} as const;

export function Container({ size = 'default', className, children }: { size?: keyof typeof WIDTH; className?: string; children: React.ReactNode }) {
  return <div className={cx('mx-auto w-full px-4 sm:px-6 lg:px-8', WIDTH[size], className)}>{children}</div>;
}

/** Label kecil berhuruf kapital dengan garis amber di depannya. */
export function Eyebrow({ children, className, tone = 'accent' }: { children: React.ReactNode; className?: string; tone?: 'accent' | 'muted' | 'light' }) {
  const color = tone === 'accent' ? 'text-accent-ink' : tone === 'light' ? 'text-amber-300' : 'text-ink-3';
  const rule = tone === 'light' ? 'bg-amber-300' : 'bg-accent';
  return (
    <p className={cx('inline-flex items-center gap-2.5 text-[11.5px] font-semibold uppercase tracking-[0.16em]', color, className)}>
      <span className={cx('h-px w-6', rule)} aria-hidden />
      {children}
    </p>
  );
}

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({ items, className, tone = 'default' }: { items: Crumb[]; className?: string; tone?: 'default' | 'light' }) {
  const base = tone === 'light' ? 'text-white/60' : 'text-ink-3';
  const strong = tone === 'light' ? 'text-white/90' : 'text-ink-2';
  return (
    <nav aria-label="Breadcrumb" className={cx('flex min-w-0 flex-wrap items-center gap-1 text-[13px]', base, className)}>
      <Link href="/beranda" className="hover:underline underline-offset-4">Beranda</Link>
      {items.map((c, i) => (
        <React.Fragment key={`${c.label}-${i}`}>
          <ChevronRight size={13} className="opacity-60" aria-hidden />
          {c.href && i < items.length - 1 ? (
            <Link href={c.href} className="hover:underline underline-offset-4">{c.label}</Link>
          ) : (
            <span className={cx('min-w-0 max-w-full truncate font-medium sm:max-w-[28ch]', strong)}>{c.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

/**
 * Kepala halaman bergaya masthead: breadcrumb, eyebrow, judul serif besar,
 * pengantar, dan slot kanan (statistik/aksi). Diakhiri garis tipis.
 */
export function PageHeader({
  eyebrow,
  title,
  lead,
  crumbs,
  aside,
  children,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  crumbs?: Crumb[];
  aside?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cx('border-b border-line bg-paper', className)}>
      <Container className="pt-8 pb-8 md:pt-12 md:pb-10">
        {crumbs && <Breadcrumbs items={crumbs} className="mb-6 md:mb-8" />}
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl min-w-0">
            {eyebrow && <Eyebrow className="mb-4">{eyebrow}</Eyebrow>}
            <h1 className="font-serif text-[2.1rem] leading-[1.08] font-semibold text-ink text-balance sm:text-5xl md:text-[3.4rem]">{title}</h1>
            {lead && <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-2 md:text-lg text-pretty">{lead}</p>}
          </div>
          {aside && <div className="shrink-0 lg:max-w-md">{aside}</div>}
        </div>
        {children && <div className="mt-8">{children}</div>}
      </Container>
    </header>
  );
}

/** Judul bagian di dalam halaman, dengan tautan "lihat semua" opsional. */
export function SectionHeader({
  eyebrow,
  title,
  lead,
  href,
  linkLabel = 'Lihat semua',
  className,
  as: Tag = 'h2',
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  href?: string;
  linkLabel?: string;
  className?: string;
  as?: 'h2' | 'h3';
}) {
  return (
    <div className={cx('mb-6 flex items-end justify-between gap-6 md:mb-8', className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
        <Tag className="font-serif text-2xl font-semibold leading-tight text-ink md:text-[2rem] text-balance">{title}</Tag>
        {lead && <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{lead}</p>}
      </div>
      {href && (
        <Link href={href} className="group hidden shrink-0 items-center gap-1.5 text-sm font-semibold text-ink sm:inline-flex">
          <span className="link-underline">{linkLabel}</span>
          <ChevronRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tombol                                                              */
/* ------------------------------------------------------------------ */

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'light' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANT: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-ink/90',
  accent: 'bg-amber-500 text-[#0f1b3d] hover:bg-amber-400',
  outline: 'border border-line-strong bg-surface text-ink hover:border-ink/50',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  light: 'bg-white text-[#0f1b3d] hover:bg-white/90',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
};

const SIZE: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px] gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2 rounded-xl',
};

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cx(
    'inline-flex items-center justify-center whitespace-nowrap font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    VARIANT[variant],
    SIZE[size],
    className,
  );
}

export function Button({ variant = 'primary', size = 'md', className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type="button" className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant = 'primary', size = 'md', className, href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size; href: string }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Label & status                                                      */
/* ------------------------------------------------------------------ */

type Tone = 'neutral' | 'accent' | 'success' | 'danger' | 'info' | 'navy' | 'outline';

const TONE: Record<Tone, string> = {
  neutral: 'bg-sunken text-ink-2',
  accent: 'bg-accent-soft text-accent-ink',
  success: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  danger: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
  info: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  navy: 'bg-[#0f1b3d] text-[#f5f3ee] dark:bg-white/10',
  outline: 'border border-line text-ink-2',
};

export function Badge({ tone = 'neutral', className, children, dot }: { tone?: Tone; className?: string; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold leading-none', TONE[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

/** Angka statistik bergaya editorial (angka serif besar + label). */
export function Stat({ value, label, className }: { value: React.ReactNode; label: React.ReactNode; className?: string }) {
  return (
    <div className={cx('min-w-0', className)}>
      <p className="font-serif text-3xl font-semibold leading-none text-ink tabular-nums">{value}</p>
      <p className="mt-1.5 text-[12.5px] text-ink-3">{label}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Filter & pencarian                                                  */
/* ------------------------------------------------------------------ */

export type TabItem<T extends string> = { value: T; label: string; count?: number };

/** Tab bergaris bawah ala rubrik koran. */
export function Tabs<T extends string>({ items, value, onChange, className }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx('-mb-px flex gap-6 overflow-x-auto scrollbar-hide', className)} role="tablist">
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.value)}
            className={cx(
              'relative shrink-0 whitespace-nowrap border-b-2 pb-3 pt-1 text-sm transition-colors',
              active ? 'border-accent font-semibold text-ink' : 'border-transparent text-ink-3 hover:text-ink',
            )}
          >
            {it.label}
            {it.count != null && <span className={cx('ml-1.5 text-xs tabular-nums', active ? 'text-accent-ink' : 'text-ink-3')}>{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Chip pilihan (kategori). */
export function Chips<T extends string>({ items, value, onChange, className }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx('flex gap-2 overflow-x-auto scrollbar-hide', className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            onClick={() => onChange(it.value)}
            aria-pressed={active}
            className={cx(
              'h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-[13px] font-medium transition-colors',
              active ? 'border-ink bg-ink text-paper' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
            )}
          >
            {it.label}
            {it.count != null && <span className="ml-1.5 opacity-60 tabular-nums">{it.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder = 'Cari…', className, autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string; autoFocus?: boolean }) {
  return (
    <label className={cx('flex h-11 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 transition-colors focus-within:border-accent', className)}>
      <Search size={17} className="shrink-0 text-ink-3" aria-hidden />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 border-0 !bg-transparent text-sm text-ink outline-none placeholder:text-ink-3 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange('')} aria-label="Hapus pencarian" className="rounded-md p-1 text-ink-3 hover:bg-sunken hover:text-ink">
          <X size={15} />
        </button>
      )}
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Keadaan kosong & memuat                                             */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx('flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center md:py-20', className)}>
      {Icon && (
        <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <Icon size={24} strokeWidth={1.6} />
        </span>
      )}
      <p className="font-serif text-xl font-semibold text-ink md:text-2xl">{title}</p>
      {description && <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-2">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-sunken', className)} aria-hidden />;
}

export function CardGridSkeleton({ count = 6, className, ratio = 'aspect-[16/10]' }: { count?: number; className?: string; ratio?: string }) {
  return (
    <div className={cx('grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3', className)} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className={cx('w-full rounded-xl', ratio)} />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-11/12" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      ))}
    </div>
  );
}

/** Garis pemisah dengan label di tengah (ala koran). */
export function RuleLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cx('flex items-center gap-4 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3', className)}>
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}

/** Harga normal dicoret + label diskon. Tidak tampil untuk harga 0 (gratis). */
export function StrikePrice({ price, size = 'sm', className, badge = true }: { price?: number | string | null; size?: 'xs' | 'sm' | 'md'; className?: string; badge?: boolean }) {
  if (!Number(price || 0)) return null;
  const text = { xs: 'text-[11.5px]', sm: 'text-[12.5px]', md: 'text-[14px]' }[size];
  return (
    <span className={cx('inline-flex flex-wrap items-center gap-1.5', className)}>
      <s className={cx(text, 'text-ink-3 decoration-rose-500/70')}>{rupiah(listPrice(price))}</s>
      {badge && <span className="rounded bg-rose-600 px-1.5 py-px text-[10.5px] font-semibold leading-4 text-white">−{LIST_DISCOUNT_PERCENT}%</span>}
    </span>
  );
}

/** Rincian harga untuk ringkasan pembayaran: harga normal dicoret + potongan promo. Dipakai di dalam <dl>. */
export function PromoPriceRows({ label, price, rowClassName }: { label: string; price?: number | string | null; rowClassName?: string }) {
  const n = Number(price || 0);
  const row = cx('flex justify-between gap-4', rowClassName);
  if (!n) return <div className={row}><dt className="text-ink-2">{label}</dt><dd className="font-medium text-emerald-700 dark:text-emerald-400">Gratis</dd></div>;
  return (
    <>
      <div className={row}><dt className="text-ink-2">{label}</dt><dd><s className="text-ink-3 decoration-rose-500/70">{rupiah(listPrice(n))}</s></dd></div>
      <div className={row}><dt className="text-rose-600 dark:text-rose-400">Diskon promo {LIST_DISCOUNT_PERCENT}%</dt><dd className="font-medium text-rose-600 dark:text-rose-400">−{rupiah(listPrice(n) - n)}</dd></div>
    </>
  );
}
