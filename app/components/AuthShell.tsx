"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { safeStorage } from '@/app/utils/safeStorage';

/* ------------------------------------------------------------------ */
/*  Kerangka halaman autentikasi (masuk, daftar, lupa/reset sandi).    */
/*  Form di kiri, panel editorial navy di kanan (desktop).             */
/* ------------------------------------------------------------------ */

const NOTES = [
  { k: '01', t: 'Webinar & event akademik', d: 'Sesi live bersama narasumber, lengkap dengan rekaman dan materi.' },
  { k: '02', t: 'Kursus mandiri', d: 'Belajar bertahap sesuai ritme Anda, progres tersimpan otomatis.' },
  { k: '03', t: 'Sertifikat & koleksi', d: 'Tiket, sertifikat, dan e-produk tersimpan rapi di satu akun.' },
];

export default function AuthShell({
  kicker, title, description, switchText, switchHref, switchLabel, children,
}: {
  kicker: string;
  title: string;
  description?: React.ReactNode;
  switchText?: string;
  switchHref?: string;
  switchLabel?: string;
  children: React.ReactNode;
}) {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const saved = safeStorage.getItem('theme');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsDark(saved === 'dark' || (saved === null && window.matchMedia('(prefers-color-scheme: dark)').matches));
  }, []);

  return (
    <div className={`${isDark ? 'dark' : ''} flex min-h-screen bg-paper font-sans text-ink antialiased`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 px-5 sm:px-10 md:h-20">
          <Link href="/beranda" className="shrink-0"><img src="/logo-amania.webp" alt="Amania" className="h-7 w-auto object-contain dark:brightness-0 dark:invert" /></Link>
          {switchHref && (
            <p className="text-[13.5px] text-ink-3">
              <span className="hidden sm:inline">{switchText} </span>
              <Link href={switchHref} className="font-semibold text-ink underline decoration-accent decoration-2 underline-offset-4 hover:decoration-ink">{switchLabel}</Link>
            </p>
          )}
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">
          <div className="w-full max-w-[420px]">
            <Link href="/beranda" className="mb-10 inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><ArrowLeft size={15} />Beranda</Link>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-accent">{kicker}</p>
            <h1 className="mt-3 font-serif text-[2rem] font-semibold leading-tight tracking-tight text-ink md:text-[2.4rem]">{title}</h1>
            {description ? <div className="mb-9 mt-3 text-[15px] leading-relaxed text-ink-2">{description}</div> : <div className="mb-9" />}
            {children}
          </div>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-ink-3 sm:px-10">
          <span>© {new Date().getFullYear()} Amania</span>
          <nav className="flex gap-4">
            <Link href="/kebijakan-privasi" className="hover:text-ink">Privasi</Link>
            <Link href="/syarat-ketentuan" className="hover:text-ink">Ketentuan</Link>
            <Link href="/support" className="hover:text-ink">Bantuan</Link>
          </nav>
        </footer>
      </div>

      <aside className="hidden w-[44%] max-w-[720px] p-3 lg:flex">
        <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[1.75rem] bg-navy p-10 text-white xl:p-14">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div aria-hidden className="pointer-events-none absolute -right-8 -top-8 h-48 w-48 rounded-full border border-amber-300/30" />
          <div className="relative">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-amber-300">Amania · Ruang belajar akademisi</p>
            <h2 className="mt-6 max-w-md font-serif text-[2.4rem] font-semibold leading-[1.12] xl:text-5xl">
              Belajar &amp; berkembang <em className="font-normal text-amber-300">bersama praktisi.</em>
            </h2>
          </div>
          <ol className="relative mt-12 space-y-6">
            {NOTES.map((n) => (
              <li key={n.k} className="grid grid-cols-[2.5rem_1fr] gap-3 border-t border-white/15 pt-5">
                <span className="font-serif text-lg text-amber-300">{n.k}</span>
                <span><span className="block font-semibold">{n.t}</span><span className="mt-1 block text-[14px] leading-relaxed text-white/65">{n.d}</span></span>
              </li>
            ))}
          </ol>
          <p className="relative mt-12 text-[13px] text-white/55">Daftar gratis · Tanpa kartu kredit</p>
        </div>
      </aside>
    </div>
  );
}

/* ---------------------------- Komponen form ---------------------------- */

export const authInputCls =
  'h-12 w-full rounded-xl border border-line bg-surface px-4 text-[15px] text-ink outline-none transition-colors placeholder:text-ink-3/70 focus:border-accent focus:ring-4 focus:ring-accent/10';

export function AuthField({ label, aside, hint, children }: { label: string; aside?: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between text-sm font-medium text-ink">{label}{aside}</span>
      {children}
      {hint && <span className="mt-1.5 block text-[12.5px] text-ink-3">{hint}</span>}
    </label>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...props} type={show ? 'text' : 'password'} className={`${authInputCls} pr-12`} />
      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-3 hover:text-ink">
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </span>
  );
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] leading-relaxed text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />{message}
    </p>
  );
}

export function SubmitButton({ loading, children, disabled }: { loading: boolean; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="submit" disabled={loading || disabled} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-ink text-[15px] font-semibold text-paper transition-colors hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60">
      {loading && <Loader2 size={17} className="animate-spin" />}{children}
    </button>
  );
}

export function GoogleButton({ onClick, loading, label }: { onClick: () => void; loading: boolean; label: string }) {
  return (
    <button type="button" onClick={onClick} disabled={loading} className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-line-strong bg-surface text-[15px] font-medium text-ink transition-colors hover:border-ink/40 disabled:opacity-60">
      {loading ? <Loader2 size={18} className="animate-spin" /> : (
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
      )}
      {label}
    </button>
  );
}

export function OrDivider() {
  return <div className="my-7 flex items-center gap-4 text-[12px] uppercase tracking-[0.14em] text-ink-3"><span className="h-px flex-1 bg-line" />atau<span className="h-px flex-1 bg-line" /></div>;
}

/** Layar penuh setelah berhasil masuk/daftar, sebelum dialihkan. */
export function AuthSuccess({ show, title, text }: { show: boolean; title: string; text: string }) {
  if (!show) return null;
  return (
    <div role="status" className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-paper px-6 text-center animate-in fade-in">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink text-paper"><Check size={30} strokeWidth={2.5} /></span>
      <p className="mt-6 font-serif text-3xl font-semibold text-ink">{title}</p>
      <p className="mt-2 text-[15px] text-ink-2">{text}</p>
      <Loader2 size={18} className="mt-8 animate-spin text-ink-3" />
    </div>
  );
}
