"use client";

import React, { useEffect } from 'react';
import Link from 'next/link';
import { LayoutDashboard, LogIn, LogOut, MessageCircle, Moon, Sun, X } from 'lucide-react';
import { avatarFallback, avatarUrl, cx } from '@/app/components/ui/format';
import { DRAWER_GROUPS, isActivePath } from './nav';
import type { ShellUser } from './HeaderMenus';

export default function SiteDrawer({
  open, onClose, user, pathname, isDark, onToggleTheme, onLogout,
}: {
  open: boolean; onClose: () => void; user: ShellUser; pathname: string; isDark: boolean; onToggleTheme: () => void; onLogout: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  const isStaff = user && (user.role === 'creator' || user.role === 'superadmin');

  return (
    <>
      <div onClick={onClose} className={cx('fixed inset-0 z-[70] bg-[#0b1022]/50 backdrop-blur-[2px] transition-opacity duration-300', open ? 'opacity-100' : 'pointer-events-none opacity-0')} aria-hidden />
      <aside
        className={cx('fixed left-0 top-0 z-[75] flex h-dvh w-[min(88vw,320px)] flex-col border-r border-line bg-paper transition-transform duration-300 ease-out', open ? 'translate-x-0' : '-translate-x-full')}
        aria-label="Menu navigasi"
        aria-hidden={!open}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
          <Link href="/beranda" onClick={onClose}><img src="/logo-amania.webp" alt="Amania" className="h-7 w-auto dark:brightness-0 dark:invert" /></Link>
          <button type="button" onClick={onClose} aria-label="Tutup menu" className="rounded-lg p-2 text-ink-2 hover:bg-sunken hover:text-ink"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="border-b border-line p-5">
            {user ? (
              <Link href="/profil" onClick={onClose} className="flex items-center gap-3">
                <img src={avatarUrl(user)} onError={avatarFallback(user.name)} alt="" className="h-12 w-12 rounded-full object-cover ring-1 ring-line" />
                <span className="min-w-0">
                  <span className="block truncate font-serif text-lg font-semibold text-ink">{user.name}</span>
                  <span className="block text-[12.5px] text-ink-3">Lihat & ubah profil</span>
                </span>
              </Link>
            ) : (
              <div className="rounded-xl bg-navy bg-dots p-5 text-on-navy">
                <p className="font-serif text-lg font-semibold">Belajar lebih jauh bersama Amania</p>
                <p className="mt-1 text-[13px] text-white/70">Simpan tiket, kursus, dan sertifikat Anda di satu tempat.</p>
                <Link href="/login" onClick={onClose} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-amber-400 px-4 text-[13px] font-semibold text-[#0f1b3d] hover:bg-amber-300">
                  <LogIn size={15} /> Masuk / Daftar
                </Link>
              </div>
            )}
            {isStaff && (
              <Link href="/admin/dashboard" onClick={onClose} className="mt-4 flex items-center gap-2.5 rounded-lg bg-accent-soft px-3 py-2.5 text-sm font-semibold text-accent-ink">
                <LayoutDashboard size={16} /> {user?.role === 'superadmin' ? 'Panel Admin' : 'Panel Creator'}
              </Link>
            )}
          </div>

          <nav className="space-y-7 px-3 py-6">
            {DRAWER_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">{g.title}</p>
                <ul className="space-y-0.5">
                  {g.items.filter((i) => !i.auth || user).map((i) => {
                    const active = isActivePath(pathname, i.href);
                    return (
                      <li key={i.href}>
                        <Link
                          href={i.href}
                          onClick={onClose}
                          className={cx('relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition-colors', active ? 'bg-surface font-semibold text-ink shadow-[inset_0_0_0_1px_var(--amn-line)]' : 'text-ink-2 hover:bg-sunken hover:text-ink')}
                        >
                          {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-accent" />}
                          <i.icon size={17} className={active ? 'text-accent-ink' : 'text-ink-3'} />
                          {i.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>

          <div className="px-6 pb-6">
            <a
              href="https://wa.me/628985477864"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-[13.5px] text-ink-2 hover:text-ink"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white"><MessageCircle size={17} /></span>
              <span className="min-w-0"><span className="block font-semibold text-ink">Chat admin via WhatsApp</span><span className="block text-[12px] text-ink-3">Tanya pendaftaran, pembayaran, atau tiket</span></span>
            </a>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-line p-3">
          <button type="button" onClick={onToggleTheme} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line text-[13px] font-medium text-ink-2 hover:bg-sunken hover:text-ink">
            {isDark ? <Sun size={16} /> : <Moon size={16} />} {isDark ? 'Mode terang' : 'Mode gelap'}
          </button>
          {user && (
            <button type="button" onClick={() => { onClose(); onLogout(); }} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-line text-[13px] font-medium text-ink-2 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10">
              <LogOut size={16} /> Keluar
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
