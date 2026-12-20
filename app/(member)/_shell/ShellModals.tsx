"use client";

import React from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShieldAlert, ShoppingBag, X } from 'lucide-react';
import { cx } from '@/app/components/ui/format';

export type CartModalState = { isOpen: boolean; type: 'success' | 'error'; title: string; message: string };

function Overlay({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0b1022]/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (onClose && e.target === e.currentTarget) onClose(); }} role="dialog" aria-modal="true">
      <div className="relative w-full max-w-sm rounded-2xl border border-line bg-surface p-7 text-center shadow-2xl md:p-8">{children}</div>
    </div>
  );
}

export function CartModal({ state, onClose, onViewCart }: { state: CartModalState; onClose: () => void; onViewCart: () => void }) {
  if (!state.isOpen) return null;
  const ok = state.type === 'success';
  const added = ok && state.title !== 'Berhasil Dihapus';
  return (
    <Overlay onClose={onClose}>
      <button type="button" onClick={onClose} aria-label="Tutup" className="absolute right-4 top-4 rounded-lg p-1.5 text-ink-3 hover:bg-sunken hover:text-ink"><X size={17} /></button>
      <span className={cx('mx-auto flex h-14 w-14 items-center justify-center rounded-full', ok ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400')}>
        {ok ? <CheckCircle2 size={28} /> : <AlertCircle size={28} />}
      </span>
      <h2 className="mt-5 font-serif text-2xl font-semibold text-ink">{state.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">{state.message}</p>
      <div className="mt-7 flex flex-col gap-2.5">
        {added ? (
          <>
            <button type="button" onClick={onViewCart} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-paper hover:bg-ink/90"><ShoppingBag size={17} /> Lihat keranjang</button>
            <button type="button" onClick={onClose} className="h-11 rounded-xl border border-line text-sm font-semibold text-ink-2 hover:bg-sunken">Lanjut belanja</button>
          </>
        ) : (
          <button type="button" onClick={onClose} className="h-11 rounded-xl bg-ink text-sm font-semibold text-paper hover:bg-ink/90">Tutup</button>
        )}
      </div>
    </Overlay>
  );
}

export function IncompleteProfileModal({ open, onGo }: { open: boolean; onGo: () => void }) {
  if (!open) return null;
  return (
    <Overlay>
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent-ink"><ShieldAlert size={28} /></span>
      <h2 className="mt-5 font-serif text-2xl font-semibold text-ink">Lengkapi profil Anda</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-2">
        Mohon isi <strong className="text-ink">nomor WhatsApp</strong> dan <strong className="text-ink">email</strong> agar tiket, sertifikat, dan info pembayaran bisa kami kirimkan.
      </p>
      <button type="button" onClick={onGo} className="mt-7 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-paper hover:bg-ink/90">
        Lengkapi profil <ArrowRight size={17} />
      </button>
    </Overlay>
  );
}

export function LogoutOverlay({ open, message }: { open: boolean; message: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[99] flex flex-col items-center justify-center bg-paper p-6 text-center">
      <img src="/logo-amania.webp" alt="Amania" className="h-9 w-auto dark:brightness-0 dark:invert" />
      <p className="mt-8 font-serif text-3xl font-semibold text-ink">Sampai jumpa lagi</p>
      <p className="mt-2 text-[15px] text-ink-2">{message}</p>
      <Loader2 size={20} className="mt-8 animate-spin text-accent" />
    </div>
  );
}
