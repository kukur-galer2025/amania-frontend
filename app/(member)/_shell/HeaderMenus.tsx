"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Bell, CheckCircle2, ChevronDown, Info, LayoutDashboard, LogOut, ShoppingBag, Trash2 } from 'lucide-react';
import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { avatarFallback, avatarUrl, cx, listPrice, mediaUrl, priceLabel, rupiah, timeAgo, tidyTitle } from '@/app/components/ui/format';
import { ACCOUNT_LINKS } from './nav';
import { useDismiss } from './useDismiss';

export type ShellUser = { name?: string; avatar?: string | null; role?: string; email?: string | null; phone?: string | null } | null;

const iconBtn = 'relative rounded-lg p-2 text-ink-2 transition-colors hover:bg-sunken hover:text-ink';
const panel = 'absolute right-0 top-[calc(100%+10px)] z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-20px_rgba(15,27,61,0.35)]';
// Keranjang & notifikasi tidak menempel di tepi kanan header, jadi di HP panelnya
// dibentangkan selebar layar agar tidak terpotong di sisi kiri.
const wideOnPhone = 'max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.5rem] max-sm:w-auto';
const countDot = 'absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-paper px-1 text-[9.5px] font-bold leading-none';

/** Kirim popup status keranjang (ditampilkan oleh layout). */
export function showCartModal(detail: { type: 'success' | 'error'; title: string; message: string }) {
  window.dispatchEvent(new CustomEvent('showCartModal', { detail }));
}

/* ------------------------------------------------------------------ */
/* Keranjang                                                           */
/* ------------------------------------------------------------------ */

type CartItem = { id: number; product: { slug: string; title: string; cover_image?: string | null; price: number } };

export function CartMenu({ pathname }: { pathname: string }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const load = useCallback(async () => {
    if (!safeStorage.getItem('token')) return;
    try {
      const res = await apiFetch('/cart');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && json.summary) {
        setCount(json.summary.total_items);
        setItems(json.data || []);
      }
    } catch { /* offline: biarkan */ }
  }, []);

  useEffect(() => {
    // Muat ulang isi keranjang saat pindah halaman.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, pathname]);

  useEffect(() => {
    const onModal = (e: Event) => { if ((e as CustomEvent).detail?.type === 'success') load(); };
    window.addEventListener('cartUpdated', load);
    window.addEventListener('showCartModal', onModal);
    return () => { window.removeEventListener('cartUpdated', load); window.removeEventListener('showCartModal', onModal); };
  }, [load]);

  const remove = async (id: number) => {
    try {
      const res = await apiFetch(`/cart/${id}`, { method: 'DELETE' });
      const json = await res.json();
      load();
      setOpen(false);
      if (res.ok && json.success) showCartModal({ type: 'success', title: 'Berhasil Dihapus', message: 'Produk berhasil dihapus dari keranjang belanja Anda.' });
      else showCartModal({ type: 'error', title: 'Pemberitahuan', message: json.message || 'Item tidak ditemukan atau sudah dihapus.' });
    } catch {
      showCartModal({ type: 'error', title: 'Kesalahan', message: 'Gagal terhubung ke server. Periksa koneksi Anda.' });
    }
  };

  return (
    <div ref={ref} className="relative" onMouseEnter={() => count > 0 && setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link href="/cart" className={cx(iconBtn, 'block')} aria-label={`Keranjang${count ? ` (${count})` : ''}`}>
        <ShoppingBag size={20} />
        {count > 0 && <span className={cx(countDot, 'bg-amber-500 text-[#0f1b3d]')}>{count > 9 ? '9+' : count}</span>}
      </Link>
      {open && count > 0 && (
        <div className={cx(panel, wideOnPhone)}>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <p className="text-sm font-semibold text-ink">Keranjang <span className="text-ink-3">({count})</span></p>
          </div>
          <ul className="max-h-[min(300px,calc(100dvh-14rem))] divide-y divide-line overflow-y-auto custom-scrollbar">
            {items.slice(0, 4).map((it) => (
              <li key={it.id} className="flex items-center gap-3 px-5 py-3">
                <Link href={`/e-products/${it.product.slug}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="h-14 w-11 shrink-0 overflow-hidden rounded-md bg-sunken">
                    {mediaUrl(it.product.cover_image) && <img src={mediaUrl(it.product.cover_image)!} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium leading-snug text-ink line-clamp-2">{tidyTitle(it.product.title)}</span>
                    <span className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5"><span className="text-[13px] font-semibold text-accent-ink">{priceLabel(it.product.price)}</span>{Number(it.product.price || 0) > 0 && <s className="text-[11.5px] text-ink-3">{rupiah(listPrice(it.product.price))}</s>}</span>
                  </span>
                </Link>
                <button type="button" onClick={() => remove(it.id)} title="Hapus dari keranjang" className="rounded-lg p-2 text-ink-3 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
          {count > 4 && <p className="border-t border-line px-5 py-2 text-center text-[12px] text-ink-3">+{count - 4} produk lainnya</p>}
          <div className="border-t border-line p-3">
            <Link href="/cart" onClick={close} className="flex h-10 w-full items-center justify-center rounded-xl bg-ink text-[13px] font-semibold text-paper hover:bg-ink/90">Buka keranjang</Link>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Notifikasi                                                          */
/* ------------------------------------------------------------------ */

type Notif = { id: string; read_at: string | null; created_at: string; data?: { status?: string; title?: string; event_name?: string; message?: string; url?: string } };

export function NotificationMenu({ authed, pathname }: { authed: boolean; pathname: string }) {
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const load = useCallback(async () => {
    if (!authed) { setItems([]); setUnread(0); return; }
    try {
      const res = await apiFetch('/notifications');
      if (!res.ok) return;
      const json = await res.json();
      if (json.success) { setItems(json.notifications || []); setUnread(json.unread_count || 0); }
    } catch { /* offline */ }
  }, [authed]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, pathname]);

  const markAll = async () => {
    setUnread(0);
    try { await apiFetch('/notifications/read', { method: 'POST' }); load(); } catch { /* abaikan */ }
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} className={cx(iconBtn, open && 'bg-sunken text-ink')} aria-label={`Notifikasi${unread ? ` (${unread} baru)` : ''}`} aria-expanded={open}>
        <Bell size={20} />
        {unread > 0 && <span className={cx(countDot, 'bg-rose-600 text-white')}>{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className={cx(panel, wideOnPhone)}>
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <p className="text-sm font-semibold text-ink">Pemberitahuan</p>
            {unread > 0 && <button type="button" onClick={markAll} className="text-[12.5px] font-semibold text-accent-ink hover:underline">Tandai semua dibaca</button>}
          </div>
          <div className="max-h-[min(380px,calc(100dvh-12rem))] divide-y divide-line overflow-y-auto custom-scrollbar">
            {!authed ? (
              <div className="px-6 py-10 text-center">
                <p className="font-serif text-base font-semibold text-ink">Masuk untuk melihat pemberitahuan</p>
                <p className="mt-1 text-[13px] text-ink-3">Status pembayaran, tiket, dan sertifikat akan muncul di sini.</p>
                <Link href="/login" onClick={close} className="mt-4 inline-flex h-9 items-center rounded-lg bg-ink px-4 text-[13px] font-semibold text-paper">Masuk</Link>
              </div>
            ) : items.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Bell size={22} className="mx-auto text-ink-3" />
                <p className="mt-3 text-sm font-medium text-ink-2">Belum ada pemberitahuan.</p>
              </div>
            ) : (
              items.map((n) => {
                const isUnread = n.read_at === null;
                const status = n.data?.status;
                const Icon = status === 'verified' ? CheckCircle2 : status === 'rejected' ? AlertCircle : Info;
                const color = status === 'verified' ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400' : status === 'rejected' ? 'text-rose-600 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400' : 'text-ink-2 bg-sunken';
                return (
                  <Link key={n.id} href={n.data?.url || '/dashboard/ticket'} onClick={() => { if (isUnread) markAll(); close(); }} className={cx('relative flex gap-3 px-5 py-4 hover:bg-sunken/70', isUnread && 'bg-accent-soft/60')}>
                    {isUnread && <span className="absolute left-0 top-0 h-full w-[3px] bg-accent" />}
                    <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', color)}><Icon size={17} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-ink line-clamp-1">{n.data?.title || n.data?.event_name}</span>
                      <span className="mt-0.5 block text-[12.5px] leading-relaxed text-ink-2 line-clamp-2">{n.data?.message}</span>
                      <span className="mt-1.5 block text-[11.5px] text-ink-3">{timeAgo(n.created_at)}</span>
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Akun                                                                */
/* ------------------------------------------------------------------ */

export function AccountMenu({ user, onLogout }: { user: NonNullable<ShellUser>; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  const isStaff = user.role === 'creator' || user.role === 'superadmin';

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-2 rounded-full p-1 pr-1 transition-colors hover:bg-sunken lg:pr-2.5">
        <img src={avatarUrl(user)} onError={avatarFallback(user.name)} alt="" className="h-8 w-8 rounded-full object-cover ring-1 ring-line" />
        <span className="hidden max-w-[110px] truncate text-[13px] font-semibold text-ink lg:block">{user.name?.split(' ')[0]}</span>
        <ChevronDown size={15} className="hidden text-ink-3 lg:block" />
      </button>
      {open && (
        <div className={cx(panel, 'w-[min(92vw,290px)]')}>
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <img src={avatarUrl(user)} onError={avatarFallback(user.name)} alt="" className="h-11 w-11 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-semibold text-ink">{user.name}</p>
              <p className="truncate text-[12.5px] text-ink-3">{user.email || 'Member Amania'}</p>
            </div>
          </div>
          <nav className="p-2">
            {isStaff && (
              <Link href="/admin/dashboard" onClick={close} className="mb-1 flex items-center gap-3 rounded-lg bg-accent-soft px-3 py-2.5 text-sm font-semibold text-accent-ink">
                <LayoutDashboard size={17} /> {user.role === 'superadmin' ? 'Panel Admin' : 'Panel Creator'}
              </Link>
            )}
            {ACCOUNT_LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={close} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-2 hover:bg-sunken hover:text-ink">
                <l.icon size={17} className="text-ink-3" /> {l.label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-line p-2">
            <button type="button" onClick={() => { close(); onLogout(); }} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-2 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
              <LogOut size={17} /> Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
