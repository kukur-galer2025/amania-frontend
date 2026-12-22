"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogIn, Menu, Moon, Sun } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import { apiFetch, AUTH_CHANGED_EVENT, SESSION_EXPIRED_EVENT } from '../utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { cx } from '@/app/components/ui/format';
import { MAIN_NAV, isActivePath } from './_shell/nav';
import SearchDialog, { SearchTrigger } from './_shell/SearchDialog';
import { AccountMenu, CartMenu, NotificationMenu, type ShellUser } from './_shell/HeaderMenus';
import SiteDrawer from './_shell/SiteDrawer';
import SiteFooter from './_shell/SiteFooter';
import { CartModal, IncompleteProfileModal, LogoutOverlay, type CartModalState } from './_shell/ShellModals';

/* Dipasang sebelum hydrate supaya mode gelap tidak berkedip terang dulu. */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){document.getElementById('amn-root').classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`;

const readUser = (): ShellUser => {
  const token = safeStorage.getItem('token');
  if (!token || token === 'null' || token === 'undefined' || token.length <= 10) return null;
  const raw = safeStorage.getItem('user');
  if (!raw || raw === 'null' || raw === 'undefined') return null;
  try { return JSON.parse(raw); } catch { return null; }
};

const hasValidToken = () => {
  const t = safeStorage.getItem('token');
  return !!t && t !== 'null' && t !== 'undefined' && t.length > 10;
};

function todayLabel() {
  return new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();

  const [user, setUser] = useState<ShellUser>(null);
  const [authed, setAuthed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [today, setToday] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [incompleteProfile, setIncompleteProfile] = useState(false);
  const [logout, setLogout] = useState<{ open: boolean; message: string }>({ open: false, message: '' });
  const [cartModal, setCartModal] = useState<CartModalState>({ isOpen: false, type: 'success', title: '', message: '' });

  /* ---------------- Sesi ---------------- */

  const handleLogout = useCallback((reason: 'manual' | 'expired' = 'manual') => {
    safeStorage.removeItem('token');
    safeStorage.removeItem('user');
    setUser(null);
    setAuthed(false);
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));

    if (reason === 'expired') {
      // Sesi habis: cukup satu pemberitahuan tenang. Halaman pribadi otomatis
      // menampilkan ajakan "Masuk kembali" (AuthGate); halaman publik tetap bisa dipakai.
      toast('Sesi Anda telah berakhir. Silakan masuk kembali untuk melanjutkan.', { id: 'session-expired', icon: '🔒', duration: 5000 });
      return;
    }
    setLogout({ open: true, message: 'Anda telah keluar dari akun.' });
    setTimeout(() => { setLogout({ open: false, message: '' }); router.push('/login'); }, 1400);
  }, [router]);

  useEffect(() => {
    const onExpired = () => handleLogout('expired');
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [handleLogout]);

  // Muat user tersimpan, lalu sinkronkan dengan server tiap pindah halaman.
  useEffect(() => {
    if (!hasValidToken()) {
      safeStorage.removeItem('user');
      safeStorage.removeItem('token');
      // Status login dibaca dari localStorage setelah hydrate (server tidak tahu).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUser(null);
      setAuthed(false);
      return;
    }
    setUser(readUser());
    setAuthed(true);

    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/user');
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && json.success && json.data) {
            const fresh = json.data;
            setUser(fresh);
            safeStorage.setItem('user', JSON.stringify(fresh));
            setIncompleteProfile((!fresh.email || !fresh.phone) && !isActivePath(pathname, '/profil'));
          }
        } else if (res.status === 401) {
          handleLogout('expired');
        }
      } catch {
        // API tidak terjangkau: pakai data user tersimpan (sudah diperingatkan di apiFetch).
      }
    })();
    return () => { cancelled = true; };
  }, [pathname, handleLogout]);

  // Login/logout dari tab ini atau tab lain.
  useEffect(() => {
    const sync = () => { const ok = hasValidToken(); setAuthed(ok); setUser(ok ? readUser() : null); };
    window.addEventListener(AUTH_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(AUTH_CHANGED_EVENT, sync); window.removeEventListener('storage', sync); };
  }, []);

  /* ---------------- Tema ---------------- */

  useEffect(() => {
    const saved = safeStorage.getItem('theme');
    // Preferensi tema & tanggal hanya tersedia di browser (setelah hydrate).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsDark(saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches);
    setToday(todayLabel());
  }, []);

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      safeStorage.setItem('theme', prev ? 'light' : 'dark');
      return !prev;
    });
  }, []);

  /* ---------------- Keranjang & UI ---------------- */

  useEffect(() => {
    const onCartModal = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      setCartModal({ isOpen: true, type: d.type === 'error' ? 'error' : 'success', title: d.title || '', message: d.message || '' });
    };
    window.addEventListener('showCartModal', onCartModal);
    return () => window.removeEventListener('showCartModal', onCartModal);
  }, []);

  useEffect(() => {
    // Tutup laci & pencarian saat pindah halaman.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawerOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Pintasan "/" dan Ctrl/Cmd+K untuk membuka pencarian.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const isStaff = user && (user.role === 'creator' || user.role === 'superadmin');

  return (
    <div id="amn-root" suppressHydrationWarning className={cx('amn flex min-h-screen w-full flex-col bg-paper font-sans text-ink', isDark && 'dark')}>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3500,
          style: { background: 'var(--amn-surface)', color: 'var(--amn-ink)', border: '1px solid var(--amn-line)', borderRadius: '12px', fontSize: '14px' },
        }}
      />

      <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">Lewati ke konten</a>

      {/* Bar utilitas (desktop) */}
      <div className="hidden bg-navy text-on-navy lg:block">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-8 text-[12px]">
          <span className="text-white/70">{today || '\u00a0'}</span>
          <nav className="flex items-center gap-5 text-white/70">
            <Link href="/calendar" className="hover:text-white">Kalender Event</Link>
            <Link href="/leaderboard" className="hover:text-white">Papan Peringkat</Link>
            <Link href="/tentang-kami" className="hover:text-white">Tentang Amania</Link>
            <Link href="/support" className="hover:text-white">Bantuan</Link>
            {isStaff && <Link href="/admin/dashboard" className="font-semibold text-amber-300 hover:text-amber-200">{user?.role === 'superadmin' ? 'Panel Admin' : 'Panel Creator'} →</Link>}
          </nav>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-md supports-[backdrop-filter]:bg-paper/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
          <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Buka menu" className="-ml-2 rounded-lg p-2 text-ink-2 hover:bg-sunken hover:text-ink">
            <Menu size={21} />
          </button>
          <Link href="/beranda" className="mr-3 shrink-0 xl:mr-6" aria-label="Amania — Beranda">
            <img src="/logo-amania.webp" alt="Amania" className="h-7 w-auto dark:brightness-0 dark:invert" />
          </Link>

          <nav aria-label="Navigasi utama" className="hidden h-full items-stretch gap-1 lg:flex">
            {MAIN_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cx('relative flex items-center px-3 text-[14px] transition-colors', active ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink')}
                >
                  {item.label}
                  {active && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-accent" />}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <SearchTrigger onOpen={() => setSearchOpen(true)} />
            <button type="button" onClick={toggleTheme} aria-label={isDark ? 'Mode terang' : 'Mode gelap'} title={isDark ? 'Mode terang' : 'Mode gelap'} className="hidden rounded-lg p-2 text-ink-2 hover:bg-sunken hover:text-ink sm:block">
              {isDark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            {authed && <CartMenu pathname={pathname} />}
            <NotificationMenu authed={authed} pathname={pathname} />
            {authed && user ? (
              <div className="ml-1"><AccountMenu user={user} onLogout={() => handleLogout('manual')} /></div>
            ) : (
              <Link href="/login" className="ml-1.5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-3.5 text-[13px] font-semibold text-paper hover:bg-ink/90">
                <LogIn size={15} /> Masuk
              </Link>
            )}
          </div>
        </div>

        {/* Menu utama layar kecil */}
        <nav aria-label="Navigasi utama" className="border-t border-line lg:hidden">
          <div className="mx-auto flex h-11 max-w-7xl items-stretch gap-1 overflow-x-auto px-2 scrollbar-hide sm:px-4">
            {MAIN_NAV.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={cx('relative flex shrink-0 items-center px-3 text-[13.5px]', active ? 'font-semibold text-ink' : 'text-ink-2')}>
                  {item.label}
                  {active && <span className="absolute inset-x-3 bottom-0 h-[2px] bg-accent" />}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main id="konten" className="flex w-full flex-1 flex-col">{children}</main>

      <SiteFooter />

      {/* Tombol WhatsApp mengambang (tablet & desktop). Di ponsel cukup satu tombol mengambang (asisten AI);
          WhatsApp tetap ada di menu samping dan footer. */}
      <a
        href="https://wa.me/628985477864"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi admin lewat WhatsApp"
        className="amania-fab fixed bottom-[5.25rem] right-4 z-[60] hidden h-12 w-12 sm:right-6 sm:flex sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/15 transition-transform hover:-translate-y-0.5 md:bottom-[6.5rem] md:right-8"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="currentColor" viewBox="0 0 16 16" aria-hidden>
          <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z" />
        </svg>
      </a>

      <SiteDrawer open={drawerOpen} onClose={closeDrawer} user={authed ? user : null} pathname={pathname} isDark={isDark} onToggleTheme={toggleTheme} onLogout={() => handleLogout('manual')} />
      <SearchDialog open={searchOpen} onClose={closeSearch} />
      <CartModal
        state={cartModal}
        onClose={() => setCartModal((s) => ({ ...s, isOpen: false }))}
        onViewCart={() => { setCartModal((s) => ({ ...s, isOpen: false })); router.push('/cart'); }}
      />
      <IncompleteProfileModal open={incompleteProfile} onGo={() => { setIncompleteProfile(false); router.push('/profil'); }} />
      <LogoutOverlay open={logout.open} message={logout.message} />
    </div>
  );
}
