"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, FolderOpen } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { ProductShelf, type ProductLike } from '@/app/components/ui/cards';
import { ButtonLink, CardGridSkeleton, Chips, Container, EmptyState, PageHeader, SearchField } from '@/app/components/ui/primitives';
import { fmtDate, tidyTitle } from '@/app/components/ui/format';

type Purchase = { id: number; created_at: string; product?: (ProductLike & { id: number }) | null };

export default function MyEProductsClient() {
  const [items, setItems] = useState<Purchase[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/my-e-products');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setItems((json.data || []).filter((p: Purchase) => p.product)); setStatus('ok'); } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of items) { const n = p.product?.category?.name || 'Lainnya'; m.set(n, (m.get(n) || 0) + 1); }
    return [{ value: 'all', label: 'Semua', count: items.length }, ...[...m].map(([n, c]) => ({ value: n, label: n, count: c }))];
  }, [items]);

  const list = items.filter((p) => (category === 'all' || (p.product?.category?.name || 'Lainnya') === category) && (!search.trim() || tidyTitle(p.product!.title).toLowerCase().includes(search.trim().toLowerCase())));

  return (
    <>
      <PageHeader
        eyebrow="Produk Saya"
        title="Koleksi digital Anda"
        lead="Semua materi, e-book, dan perangkat yang sudah Anda miliki. Buka untuk melihat dan mengunduh berkasnya kapan saja."
        crumbs={[{ label: 'Produk Saya' }]}
      />

      <Container className="py-10 md:py-12">
        {status === 'loading' ? (
          <CardGridSkeleton count={4} ratio="aspect-square" className="grid-cols-2 lg:grid-cols-4" />
        ) : status === 'error' ? (
          <LoadError title="Koleksi belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : items.length === 0 ? (
          <EmptyState icon={FolderOpen} title="Koleksi masih kosong" description="Produk yang sudah dibayar dan diverifikasi akan muncul di sini." action={<div className="flex flex-wrap justify-center gap-3"><ButtonLink href="/e-products">Jelajahi e-produk</ButtonLink><ButtonLink href="/transactions" variant="outline">Cek transaksi</ButtonLink></div>} />
        ) : (
          <>
            <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              {categories.length > 2 ? <Chips items={categories} value={category} onChange={setCategory} /> : <p className="text-sm text-ink-3">{items.length} produk</p>}
              <SearchField value={search} onChange={setSearch} placeholder="Cari di koleksi…" className="md:w-72" />
            </div>
            {list.length === 0 ? (
              <p className="py-16 text-center text-[15px] text-ink-2">Tidak ada produk yang cocok.</p>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
                {list.map((p) => {
                  const prod = p.product!;
                  return (
                    <Link key={p.id} href={`/my-e-products/${prod.slug}`} className="group flex flex-col">
                      <ProductShelf product={prod} />
                      <p className="mt-4 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{prod.category?.name || 'E-Produk'}</p>
                      <h3 className="mt-1.5 font-serif text-[1.05rem] font-semibold leading-snug text-ink line-clamp-2"><span className="link-underline">{tidyTitle(prod.title)}</span></h3>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[13px]">
                        <span className="text-ink-3">Dibeli {fmtDate(p.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <ArrowUpRight size={16} className="shrink-0 text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}
      </Container>
    </>
  );
}
