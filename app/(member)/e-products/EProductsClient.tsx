"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDownWideNarrow, Download, FileCheck2, PackageSearch, ShieldCheck } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { LoadError } from '@/app/components/AuthGate';
import AdSlot, { IN_FEED_AFTER, InFeedAd } from '@/app/components/ads/AdSlot';
import { ProductCard, type ProductLike } from '@/app/components/ui/cards';
import { Button, CardGridSkeleton, Chips, Container, EmptyState, PageHeader, RuleLabel, SearchField, Stat, Tabs } from '@/app/components/ui/primitives';
import { fuzzyScore, stripHtml, tidyTitle } from '@/app/components/ui/format';

type Product = ProductLike & { id: number; description?: string; created_at?: string; popularity_score?: number };
type Owner = 'all' | 'free' | 'owned';
type Sort = 'newest' | 'popular' | 'top_rated' | 'cheapest' | 'priciest';

const PAGE = 12;
const SORTS: { value: Sort; label: string }[] = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'popular', label: 'Terpopuler' },
  { value: 'top_rated', label: 'Rating tertinggi' },
  { value: 'cheapest', label: 'Harga terendah' },
  { value: 'priciest', label: 'Harga tertinggi' },
];

export default function EProductsClient() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [loggedIn, setLoggedIn] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [owner, setOwner] = useState<Owner>('all');
  const [sort, setSort] = useState<Sort>('newest');
  const [visible, setVisible] = useState(PAGE);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoggedIn(!!safeStorage.getItem('token'));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/e-products');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setProducts(json.data || []); setStatus('ok'); } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) { const n = p.category?.name || 'Lainnya'; counts.set(n, (counts.get(n) || 0) + 1); }
    return [{ value: 'all', label: 'Semua', count: products.length }, ...[...counts].map(([n, c]) => ({ value: n, label: n, count: c }))];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim();
    // Pencarian tahan salah ketik; saat mencari, urutan "Terbaru" diganti urutan relevansi.
    const relevance = new Map<Product, number>();
    const list = products.filter((p) => {
      if (category !== 'all' && (p.category?.name || 'Lainnya') !== category) return false;
      if (owner === 'free' && Number(p.price || 0) > 0) return false;
      if (owner === 'owned' && !p.is_purchased) return false;
      if (q) {
        const score = fuzzyScore(q, [[tidyTitle(p.title), 3], [p.category?.name, 2], [p.author?.name, 1], [stripHtml(p.description, 600), 0.6]]);
        if (!score) return false;
        relevance.set(p, score);
      }
      return true;
    });
    const by: Record<Sort, (a: Product, b: Product) => number> = {
      newest: q
        ? (a, b) => (relevance.get(b) || 0) - (relevance.get(a) || 0)
        : (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime(),
      popular: (a, b) => Number(b.popularity_score || 0) - Number(a.popularity_score || 0),
      top_rated: (a, b) => Number(b.reviews_avg_rating || 0) - Number(a.reviews_avg_rating || 0),
      cheapest: (a, b) => Number(a.price || 0) - Number(b.price || 0),
      priciest: (a, b) => Number(b.price || 0) - Number(a.price || 0),
    };
    return list.sort(by[sort]);
  }, [products, search, category, owner, sort]);

  const shown = filtered.slice(0, visible);
  const filtering = !!search.trim() || category !== 'all' || owner !== 'all';
  const reset = () => { setSearch(''); setCategory('all'); setOwner('all'); setSort('newest'); setVisible(PAGE); };
  const change = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setVisible(PAGE); };

  // Tanpa filter: kelompokkan per kategori agar katalog mudah dipindai.
  const groups = useMemo(() => {
    if (filtering || sort !== 'newest') return null;
    const m = new Map<string, Product[]>();
    for (const p of filtered) { const n = p.category?.name || 'Lainnya'; m.set(n, [...(m.get(n) || []), p]); }
    return [...m];
  }, [filtered, filtering, sort]);

  const ownerTabs = [
    { value: 'all' as Owner, label: 'Semua' },
    ...(products.some((p) => !Number(p.price || 0)) ? [{ value: 'free' as Owner, label: 'Gratis' }] : []),
    ...(loggedIn ? [{ value: 'owned' as Owner, label: 'Milik saya', count: products.filter((p) => p.is_purchased).length }] : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow="E-Produk"
        title="Materi & perangkat siap pakai."
        lead="Unduh materi webinar, e-book, dan perangkat AI yang membantu pekerjaan akademik maupun bisnis Anda. Sekali beli, akses selamanya."
        crumbs={[{ label: 'E-Produk' }]}
        aside={
          <div className="grid grid-cols-3 gap-6">
            <Stat value={products.length || '–'} label="Produk" />
            <Stat value={categories.length - 1 || '–'} label="Kategori" />
            <Stat value="∞" label="Akses" />
          </div>
        }
      />

      {/* Filter */}
      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur">
        <Container className="flex flex-col gap-3 py-3 lg:flex-row lg:items-center">
          <Chips items={categories} value={category} onChange={change(setCategory)} className="min-w-0 flex-1" />
          <div className="flex items-center gap-2">
            <SearchField value={search} onChange={change(setSearch)} placeholder="Cari produk…" className="min-w-0 flex-1 lg:w-64 lg:flex-none" />
            <label className="relative flex h-11 shrink-0 items-center rounded-xl border border-line bg-surface pl-3 pr-2 text-sm text-ink-2">
              <ArrowDownWideNarrow size={15} className="text-ink-3" />
              <span className="sr-only">Urutkan</span>
              <select value={sort} onChange={(e) => change(setSort)(e.target.value as Sort)} className="h-full cursor-pointer appearance-none bg-transparent pl-2 pr-1 text-[13.5px] font-medium text-ink outline-none">
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>
        </Container>
      </div>

      <Container className="py-10 md:py-12">
        {ownerTabs.length > 1 && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <Tabs items={ownerTabs} value={owner} onChange={change(setOwner)} />
            {status === 'ok' && <p className="text-sm text-ink-3">{filtered.length} produk</p>}
          </div>
        )}

        {status === 'loading' ? (
          <CardGridSkeleton count={8} ratio="aspect-square" className="grid-cols-2 md:grid-cols-3 lg:grid-cols-4" />
        ) : status === 'error' ? (
          <LoadError title="Katalog belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title={owner === 'owned' ? 'Belum ada produk milik Anda' : 'Produk tidak ditemukan'}
            description={owner === 'owned' ? 'Produk yang Anda beli akan tampil di sini.' : 'Coba kata kunci atau kategori lain.'}
            action={filtering ? <Button variant="outline" onClick={reset}>Hapus filter</Button> : undefined}
          />
        ) : groups ? (
          <div className="space-y-14">
            {groups.map(([name, items], gi) => (
              <React.Fragment key={name}>
                <section>
                  <RuleLabel>{name} · {items.length}</RuleLabel>
                  <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
                    {items.map((p) => <ProductCard key={p.id} product={p} />)}
                  </div>
                </section>
                {/* Promosi disisipkan di antara kategori pertama dan kedua (atau setelah satu-satunya kategori). */}
                {gi === 0 && <AdSlot slot="eproduk_daftar" className="border-t border-line pt-8" />}
              </React.Fragment>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => (
              <React.Fragment key={p.id}>
                <ProductCard product={p} />
                {i === IN_FEED_AFTER.grid4 - 1 && shown.length > IN_FEED_AFTER.grid4 && <InFeedAd slot="eproduk_daftar" />}
              </React.Fragment>
            ))}
          </div>
        )}
        {status === 'ok' && !groups && filtered.length > 0 && shown.length <= IN_FEED_AFTER.grid4 && <AdSlot slot="eproduk_daftar" className="mt-14 border-t border-line pt-8" />}

        {status === 'ok' && !groups && filtered.length > visible && (
          <div className="mt-12 text-center">
            <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>Tampilkan lebih banyak ({filtered.length - visible})</Button>
          </div>
        )}
      </Container>

      {/* Cara kerja */}
      <section className="border-t border-line bg-surface py-14">
        <Container className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Bayar lewat QRIS', text: 'Pindai kode QRIS, unggah bukti transfer, dan tim kami memverifikasi pesanan Anda.' },
            { icon: FileCheck2, title: 'Akses di Produk Saya', text: 'Setelah terverifikasi, produk muncul di halaman Produk Saya beserta berkasnya.' },
            { icon: Download, title: 'Unduh kapan saja', text: 'Berkas bisa dibuka dan diunduh ulang kapan pun tanpa biaya tambahan.' },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink"><Icon size={20} /></span>
              <div>
                <p className="font-serif text-lg font-semibold text-ink">{title}</p>
                <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">{text}</p>
              </div>
            </div>
          ))}
        </Container>
      </section>
    </>
  );
}
