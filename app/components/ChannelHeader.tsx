import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

type Accent = 'indigo' | 'rose' | 'emerald' | 'amber' | 'sky';

const ACCENT: Record<Accent, { text: string; dot: string }> = {
  indigo: { text: 'text-indigo-600 dark:text-indigo-400', dot: 'bg-indigo-500' },
  rose: { text: 'text-rose-600 dark:text-rose-400', dot: 'bg-rose-500' },
  emerald: { text: 'text-emerald-600 dark:text-emerald-400', dot: 'bg-emerald-500' },
  amber: { text: 'text-amber-600 dark:text-amber-400', dot: 'bg-amber-500' },
  sky: { text: 'text-sky-600 dark:text-sky-400', dot: 'bg-sky-500' },
};

/**
 * Header halaman standar Amania: breadcrumb, label kecil, judul, deskripsi,
 * dan slot di kanan (pencarian/statistik/tombol).
 */
export default function ChannelHeader({
  title,
  kicker,
  description,
  accent = 'indigo',
  children,
  className = '',
}: {
  title: string;
  kicker?: string;
  description?: string;
  accent?: Accent;
  children?: React.ReactNode;
  className?: string;
}) {
  const a = ACCENT[accent];
  return (
    <header className={`w-full mb-8 md:mb-10 ${className}`}>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px] text-slate-500 dark:text-slate-400 mb-5">
        <Link href="/beranda" className="hover:text-slate-900 dark:hover:text-white transition-colors">Beranda</Link>
        <ChevronRight size={14} className="text-slate-300 dark:text-slate-600" />
        <span className="font-medium text-slate-700 dark:text-slate-200">{title}</span>
      </nav>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="min-w-0 max-w-2xl">
          {kicker && (
            <p className={`inline-flex items-center gap-2 text-[13px] font-semibold mb-3 ${a.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${a.dot}`} />
              {kicker}
            </p>
          )}
          <h1 className="text-[1.75rem] md:text-4xl font-bold tracking-tight leading-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          {description && (
            <p className="mt-3 text-[15px] md:text-base leading-relaxed text-slate-500 dark:text-slate-400">{description}</p>
          )}
        </div>
        {children && <div className="w-full lg:w-auto lg:min-w-[340px] shrink-0">{children}</div>}
      </div>
    </header>
  );
}

/** Kolom pencarian standar untuk header kanal. */
export function ChannelSearch({
  value,
  onChange,
  placeholder = 'Cari...',
  icon,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2.5 w-full h-11 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus-within:border-indigo-400 dark:focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/10 rounded-xl shadow-sm shadow-slate-900/[0.03] transition-[border-color,box-shadow]">
      {icon}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ backgroundColor: 'transparent' }}
        className="flex-1 min-w-0 bg-transparent dark:bg-transparent border-none outline-none text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
      />
    </label>
  );
}
