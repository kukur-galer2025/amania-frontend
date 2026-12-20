"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award, BookOpen, CreditCard, GraduationCap, Library, Lock, RefreshCw, ShoppingCart, Ticket, UserRound, WifiOff,
} from 'lucide-react';

import { AUTH_CHANGED_EVENT, SESSION_EXPIRED_EVENT } from '@/app/utils/api';
import { rememberRedirect } from '@/app/utils/authRedirect';
import { safeStorage } from '@/app/utils/safeStorage';
import { Container, buttonClass } from '@/app/components/ui/primitives';

/*
 * Pembungkus halaman pribadi (Ruang Belajar, transaksi, profil, dst.).
 * - Belum login  → kartu ajakan masuk yang tenang (tanpa toast, tanpa redirect paksa).
 * - Sesi habis   → kartu yang sama dengan pesan "sesi berakhir".
 * - Sudah login  → konten halaman dirender; data baru diambil di titik ini.
 */

const ICONS = {
  ticket: Ticket,
  course: GraduationCap,
  award: Award,
  library: Library,
  card: CreditCard,
  user: UserRound,
  cart: ShoppingCart,
  book: BookOpen,
} as const;

export type AuthGateIcon = keyof typeof ICONS;

type Status = 'checking' | 'guest' | 'expired' | 'authed';

const hasToken = () => {
  const t = safeStorage.getItem('token');
  return !!t && t !== 'null' && t !== 'undefined';
};

export function useAuthStatus(): Status {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    const sync = () => setStatus((prev) => (hasToken() ? 'authed' : prev === 'expired' ? 'expired' : 'guest'));
    const onExpired = () => {
      safeStorage.removeItem('token');
      safeStorage.removeItem('user');
      setStatus('expired');
    };
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(AUTH_CHANGED_EVENT, sync);
      window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
    };
  }, []);

  return status;
}

export default function AuthGate({
  feature,
  description,
  icon = 'book',
  children,
}: {
  feature: string;
  description: string;
  icon?: AuthGateIcon;
  children: React.ReactNode;
}) {
  const status = useAuthStatus();

  if (status === 'checking') return <GateSkeleton />;
  if (status === 'authed') return <>{children}</>;
  return <LoginPrompt feature={feature} description={description} icon={icon} expired={status === 'expired'} />;
}

export function LoginPrompt({ feature, description, icon = 'book', expired = false }: { feature: string; description: string; icon?: AuthGateIcon; expired?: boolean }) {
  const Icon = expired ? Lock : ICONS[icon];
  const remember = useCallback(() => rememberRedirect(), []);

  return (
    <Container size="narrow" className="py-14 md:py-24">
      <div className="grid overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-[1fr_15rem]">
        <div className="p-8 md:p-10">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
            <Icon size={22} strokeWidth={1.75} />
          </span>
          <p className="mt-6 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent-ink">{feature}</p>
          <h1 className="mt-2 font-serif text-[1.9rem] font-semibold leading-tight text-ink text-balance">
            {expired ? 'Sesi Anda telah berakhir' : `Masuk untuk membuka ${feature}`}
          </h1>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-2">
            {expired ? `Demi keamanan akun, silakan masuk kembali. Anda akan langsung diarahkan ke ${feature}.` : description}
          </p>
          <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
            <Link href="/login" onClick={remember} className={buttonClass('primary', 'md')}>
              {expired ? 'Masuk kembali' : 'Masuk'}
            </Link>
            {!expired && (
              <Link href="/register" onClick={remember} className={buttonClass('outline', 'md')}>
                Daftar gratis
              </Link>
            )}
          </div>
        </div>
        <div className="flex flex-col justify-center gap-5 border-t border-line bg-navy bg-dots p-8 text-on-navy md:border-l md:border-t-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">Dengan akun Amania</p>
          {[
            { icon: Ticket, label: 'Tiket & rekaman webinar' },
            { icon: GraduationCap, label: 'Progres kursus tersimpan' },
            { icon: Award, label: 'Sertifikat siap unduh' },
          ].map((b) => (
            <div key={b.label} className="flex items-center gap-3 text-[13.5px] text-white/85">
              <b.icon size={17} className="shrink-0 text-amber-300" />
              {b.label}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-6 text-center text-[13.5px] text-ink-3">
        Atau <Link href="/beranda" className="font-medium text-ink underline-offset-4 hover:underline">kembali ke beranda</Link>
      </p>
    </Container>
  );
}

/** Kotak error di dalam halaman (pengganti toast "Gagal memuat ..."). */
export function LoadError({ title = 'Gagal memuat data', message = 'Periksa koneksi internet Anda, lalu coba lagi.', onRetry }: { title?: string; message?: string; onRetry?: () => void }) {
  return (
    <div className="flex w-full flex-col items-center rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"><WifiOff size={22} /></span>
      <p className="mt-4 font-serif text-xl font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-ink-2">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={buttonClass('primary', 'sm', 'mt-6')}>
          <RefreshCw size={15} /> Coba lagi
        </button>
      )}
    </div>
  );
}

function GateSkeleton() {
  return (
    <Container className="space-y-4 py-12" >
      <div className="h-4 w-32 animate-pulse rounded bg-sunken" />
      <div className="h-10 w-72 animate-pulse rounded bg-sunken" />
      <div className="h-56 w-full animate-pulse rounded-2xl bg-sunken" />
    </Container>
  );
}
