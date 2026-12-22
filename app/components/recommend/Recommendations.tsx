"use client";

// Rekomendasi dari backend: aturan asosiasi Apriori ("Sering dibeli bersama"),
// kemiripan konten, lalu popularitas sebagai pengisi.
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Loader2, Plus, Sparkles, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '@/app/utils/api';
import { Cover, ProductShelf } from '@/app/components/ui/cards';
import { Container, SectionHeader, Skeleton, StrikePrice } from '@/app/components/ui/primitives';
import { cx, fmtDate, priceLabel, tidyTitle } from '@/app/components/ui/format';

export type RecoType = 'eproduct' | 'course' | 'event' | 'article';

export type RecoItem = {
  key: string;
  type: RecoType;
  type_label: string;
  id: number;
  title: string;
  slug: string;
  link: string;
  image?: string | null;
  price?: number;
  category?: string | null;
  author?: string | null;
  start_time?: string | null;
  read_time?: number | string | null;
  reason: 'bought_together' | 'similar' | 'popular';
  confidence?: number;
  co_count?: number;
};

function ReasonLine({ item }: { item: RecoItem }) {
  if (item.reason === 'bought_together' && (item.co_count ?? 0) >= 2 && item.confidence) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent-ink">
        <Users size={13} className="shrink-0" /> {Math.round(item.confidence * 100)}% pembeli juga mengambil ini
      </span>
    );
  }
  if (item.reason === 'similar') {
    return <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-3"><Sparkles size={13} className="shrink-0" /> Topik serupa</span>;
  }
  return null;
}

function Price({ item }: { item: RecoItem }) {
  if (item.type === 'article') {
    return <span className="text-[13px] text-ink-3">{item.read_time ? `${item.read_time} menit baca` : 'Artikel'}</span>;
  }
  const price = Number(item.price || 0);
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <StrikePrice price={price} size="xs" />
      <span className={cx('text-[15px] font-semibold', price ? 'text-ink' : 'text-emerald-700 dark:text-emerald-400')}>{priceLabel(price)}</span>
    </span>
  );
}

/** Kartu seragam untuk campuran tipe (e-produk, kursus, webinar, artikel). */
export function RecoCard({ item, className }: { item: RecoItem; className?: string }) {
  return (
    <Link href={item.link} className={cx('group flex flex-col', className)}>
      {item.type === 'eproduct' ? (
        <ProductShelf ratio="aspect-[4/3]" product={{ slug: item.slug, title: item.title, cover_image: item.image, category: { name: item.category } }} />
      ) : (
        <Cover src={item.image} title={item.title} label={item.category || item.type_label} ratio="aspect-[4/3]" titleSize="sm" className="rounded-xl" imgClassName="transition-transform duration-500 group-hover:scale-[1.03]" />
      )}
      <div className="mt-3.5 flex flex-1 flex-col">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">
          {item.type_label}{item.category && item.type !== 'event' ? ` · ${item.category}` : ''}
        </p>
        <h3 className="mt-1.5 font-serif text-[1.02rem] font-semibold leading-snug text-ink line-clamp-2"><span className="link-underline">{tidyTitle(item.title)}</span></h3>
        {item.type === 'event' && item.start_time && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-ink-3"><CalendarDays size={13} /> {fmtDate(item.start_time)}</p>
        )}
        {item.type !== 'event' && item.author && <p className="mt-1 truncate text-[13px] text-ink-3">{item.author}</p>}
        <div className="mt-auto space-y-2 pt-3">
          <Price item={item} />
          <ReasonLine item={item} />
        </div>
      </div>
    </Link>
  );
}

const FALLBACK_TITLE: Record<RecoType, { eyebrow: string; title: string; href: string }> = {
  eproduct: { eyebrow: 'Mungkin Anda suka', title: 'Produk lainnya', href: '/e-products' },
  course: { eyebrow: 'Lanjutkan belajar', title: 'Rekomendasi untuk Anda', href: '/courses' },
  event: { eyebrow: 'Jangan sampai terlewat', title: 'Webinar & materi lainnya', href: '/events' },
  article: { eyebrow: 'Baca juga', title: 'Bacaan terkait', href: '/articles' },
};

/**
 * Bagian rekomendasi di halaman detail. Judul berubah menjadi "Sering dibeli bersama"
 * bila ada aturan asosiasi dari data pembelian; sembunyi sendiri bila tidak ada saran.
 */
export function RecommendedSection({ type, id, className, tone = 'surface' }: {
  type: RecoType; id?: number | string | null; className?: string; tone?: 'surface' | 'plain';
}) {
  // Hasil disimpan bersama kuncinya, sehingga saat pindah halaman (id berubah) data lama tidak ikut tampil.
  const reqKey = `${type}:${id}`;
  const [result, setResult] = useState<{ key: string; items: RecoItem[] } | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const key = `${type}:${id}`;
    apiFetch(`/recommendations?type=${type}&id=${id}&limit=4`)
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => { if (!cancelled) setResult({ key, items: ok && j.success ? j.data || [] : [] }); })
      .catch(() => { if (!cancelled) setResult({ key, items: [] }); });
    return () => { cancelled = true; };
  }, [type, id]);

  const items = result?.key === reqKey ? result.items : null;
  if (items && items.length === 0) return null;

  const together = items?.some((i) => i.reason === 'bought_together');
  const head = FALLBACK_TITLE[type];

  return (
    <section className={cx('border-t border-line py-14 md:py-16', tone === 'surface' && 'bg-surface', className)}>
      <Container>
        <SectionHeader
          eyebrow={together ? 'Berdasarkan pola pembelian' : head.eyebrow}
          title={together ? 'Sering dibeli bersama' : head.title}
          lead={together ? 'Pilihan yang paling sering diambil bersama oleh peserta lain.' : undefined}
          href={head.href}
        />
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {items
            ? items.map((it) => <RecoCard key={it.key} item={it} />)
            : Array.from({ length: 4 }).map((_, i) => (
              <div key={i}><Skeleton className="aspect-[4/3] rounded-xl" /><Skeleton className="mt-4 h-4 w-3/4" /><Skeleton className="mt-2 h-4 w-1/2" /></div>
            ))}
        </div>
      </Container>
    </section>
  );
}

/** Saran pelengkap di keranjang, dengan tombol tambah langsung. */
export function CartSuggestions({ className }: { className?: string }) {
  const [items, setItems] = useState<RecoItem[] | null>(null);
  const [adding, setAdding] = useState<number | null>(null);

  const load = React.useCallback(() => {
    apiFetch('/recommendations/cart?limit=4')
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => setItems(ok && j.success ? j.data || [] : []))
      .catch(() => setItems([]));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('cartUpdated', load);
    return () => window.removeEventListener('cartUpdated', load);
  }, [load]);

  const add = async (item: RecoItem) => {
    setAdding(item.id);
    try {
      const res = await apiFetch('/cart', { method: 'POST', body: JSON.stringify({ e_product_id: item.id }) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        toast.success(`${tidyTitle(item.title)} ditambahkan.`);
        window.dispatchEvent(new Event('cartUpdated'));
      } else toast.error(json.message || 'Produk gagal ditambahkan.');
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setAdding(null);
    }
  };

  if (!items || items.length === 0) return null;
  const together = items.some((i) => i.reason === 'bought_together');

  return (
    <section className={cx('rounded-2xl border border-line bg-surface p-5 sm:p-6', className)}>
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-accent-ink">{together ? 'Sering dibeli bersama' : 'Lengkapi koleksi Anda'}</p>
      <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{together ? 'Peserta lain juga mengambil' : 'Mungkin Anda juga perlu'}</h2>
      <ul className="mt-4 divide-y divide-line">
        {items.map((it) => (
          <li key={it.key} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Link href={it.link} className="shrink-0">
              <ProductShelf compact ratio="aspect-square" className="w-16 !p-2" product={{ slug: it.slug, title: it.title, cover_image: it.image }} />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={it.link} className="block truncate font-medium text-ink hover:underline">{tidyTitle(it.title)}</Link>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <StrikePrice price={it.price} size="xs" badge={false} />
                <span className="text-[13.5px] font-semibold text-ink">{priceLabel(it.price)}</span>
              </div>
              <div className="mt-1"><ReasonLine item={it} /></div>
            </div>
            <button
              type="button"
              onClick={() => add(it)}
              disabled={adding !== null}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-ink/50 disabled:opacity-60"
            >
              {adding === it.id ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
              <span className="max-sm:hidden">Tambah</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
