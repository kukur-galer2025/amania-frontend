import {
  Award, BookOpen, CalendarDays, CalendarHeart, FileText, GraduationCap, HelpCircle, Home, Info,
  MessageSquare, MonitorPlay, Newspaper, Receipt, ShoppingBag, Tag, Ticket, Trophy, User,
} from 'lucide-react';

export type NavItem = { label: string; href: string; icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>; auth?: boolean };

/** Menu utama (bar navigasi atas). */
export const MAIN_NAV = [
  { label: 'Beranda', href: '/beranda' },
  { label: 'Event', href: '/events' },
  { label: 'Kursus', href: '/courses' },
  { label: 'E-Produk', href: '/e-products' },
  { label: 'Artikel', href: '/articles' },
  { label: 'Promo', href: '/promo' },
];

/** Kelompok menu di laci navigasi. */
export const DRAWER_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Jelajahi',
    items: [
      { label: 'Beranda', href: '/beranda', icon: Home },
      { label: 'Webinar & Event', href: '/events', icon: MonitorPlay },
      { label: 'Kursus Online', href: '/courses', icon: GraduationCap },
      { label: 'E-Produk', href: '/e-products', icon: ShoppingBag },
      { label: 'Artikel', href: '/articles', icon: Newspaper },
      { label: 'Promo & Voucher', href: '/promo', icon: Tag },
      { label: 'Kalender Event', href: '/calendar', icon: CalendarDays },
    ],
  },
  {
    title: 'Ruang Belajar',
    items: [
      { label: 'Tiket Saya', href: '/dashboard/ticket', icon: Ticket, auth: true },
      { label: 'Event Saya', href: '/my-events', icon: CalendarHeart },
      { label: 'Kursus Saya', href: '/my-courses', icon: BookOpen, auth: true },
      { label: 'Koleksi E-Produk', href: '/my-e-products', icon: FileText, auth: true },
      { label: 'Sertifikat', href: '/certificates', icon: Award },
      { label: 'Riwayat Transaksi', href: '/transactions', icon: Receipt },
    ],
  },
  {
    title: 'Komunitas',
    items: [
      { label: 'Papan Peringkat', href: '/leaderboard', icon: Trophy },
      { label: 'Komunitas', href: '/community', icon: MessageSquare },
    ],
  },
  {
    title: 'Informasi',
    items: [
      { label: 'Tentang Amania', href: '/tentang-kami', icon: Info },
      { label: 'Pusat Bantuan', href: '/support', icon: HelpCircle },
    ],
  },
];

/** Menu akun (dropdown avatar). */
export const ACCOUNT_LINKS: NavItem[] = [
  { label: 'Profil Saya', href: '/profil', icon: User },
  { label: 'Tiket Saya', href: '/dashboard/ticket', icon: Ticket },
  { label: 'Event Saya', href: '/my-events', icon: CalendarHeart },
  { label: 'Kursus Saya', href: '/my-courses', icon: BookOpen },
  { label: 'Koleksi E-Produk', href: '/my-e-products', icon: FileText },
  { label: 'Sertifikat', href: '/certificates', icon: Award },
  { label: 'Riwayat Transaksi', href: '/transactions', icon: Receipt },
];

/** Halaman yang bisa ditemukan lewat pencarian global. */
export const SEARCHABLE_PAGES: NavItem[] = [
  ...DRAWER_GROUPS.flatMap((g) => g.items),
  { label: 'Profil & Pengaturan', href: '/profil', icon: User },
  { label: 'Keranjang Belanja', href: '/cart', icon: ShoppingBag },
];

export function isActivePath(pathname: string, href: string) {
  const p = pathname.replace(/\/+$/, '') || '/';
  return p === href || p.startsWith(`${href}/`);
}
