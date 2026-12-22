"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, ExternalLink, FileText, Globe, Link2, Loader2, Lock, PlayCircle } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { ProductShelf, type ProductLike } from '@/app/components/ui/cards';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, Eyebrow, Skeleton } from '@/app/components/ui/primitives';
import { cx, tidyTitle } from '@/app/components/ui/format';

type Material = { id: number; title: string; type: string; file_path?: string | null; file_ext?: string | null; link?: string | null; link_url?: string | null };
type Owned = ProductLike & { id: number; materials?: Material[] };

const extOf = (m: Material) => (m.file_ext || m.file_path?.split('.').pop() || '').toLowerCase();
const isHtml = (m: Material) => m.type === 'file' && /^html?$/.test(extOf(m));
const isVideoLink = (m: Material) => m.type === 'link' && /youtu|vimeo|drive\.google.*video|\.mp4/i.test(m.link_url || m.link || '');

function kindLabel(m: Material) {
  if (m.type === 'link') return isVideoLink(m) ? { icon: PlayCircle, label: 'Video', action: 'Tonton' } : { icon: Link2, label: 'Tautan', action: 'Buka tautan' };
  if (isHtml(m)) return { icon: Globe, label: 'Halaman web', action: 'Buka' };
  return { icon: FileText, label: (extOf(m) || 'Berkas').toUpperCase(), action: 'Unduh' };
}

export default function MyEProductDetailClient({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Owned | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'denied' | 'error'>('loading');
  const [denied, setDenied] = useState('');
  const [reload, setReload] = useState(0);
  const [active, setActive] = useState<Material | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/my-e-products/${slug}`);
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) { setProduct(json.data); setActive(json.data.materials?.[0] || null); setStatus('ok'); }
        else { setDenied(json.message || 'Produk ini belum ada di koleksi Anda.'); setStatus('denied'); }
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const open = async (m: Material) => {
    if (m.type === 'link') { window.open(m.link_url || m.link || '', '_blank'); return; }
    // Halaman HTML dibuka di penampil khusus; tab itu yang meminta signed URL.
    if (isHtml(m)) { window.open(`/view-materi/${m.id}`, '_blank'); return; }
    setBusy(true);
    const tid = toast.loading('Menyiapkan unduhan…');
    try {
      const res = await apiFetch(`/my-e-products/materials/${m.id}/download-url`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Gagal menyiapkan unduhan.');
      if (!data.success || !data.url) throw new Error('Tautan unduhan tidak tersedia.');
      window.open(data.url, '_blank');
      toast.success('Unduhan dimulai.', { id: tid });
    } catch (e) {
      toast.error((e as Error).message || 'Gagal mengunduh berkas.', { id: tid });
    } finally {
      setBusy(false);
    }
  };

  if (status === 'loading') return <Container className="py-10"><Skeleton className="h-4 w-48" /><div className="mt-8 grid gap-10 lg:grid-cols-12 grid-cols-1"><Skeleton className="aspect-square rounded-2xl lg:col-span-4" /><div className="space-y-3 lg:col-span-8">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div></div></Container>;
  if (status === 'error') return <Container className="py-16"><LoadError title="Produk belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'denied' || !product) {
    return <Container className="py-16"><EmptyState icon={Lock} title="Akses belum tersedia" description={denied} action={<div className="flex flex-wrap justify-center gap-3"><ButtonLink href={`/e-products/${slug}`}>Lihat produk</ButtonLink><ButtonLink href="/transactions" variant="outline">Cek transaksi</ButtonLink></div>} /></Container>;
  }

  const materials = product.materials || [];
  const title = tidyTitle(product.title);

  return (
    <Container className="py-8 md:py-12">
      <Breadcrumbs items={[{ label: 'Produk Saya', href: '/my-e-products' }, { label: title }]} />

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14 grid-cols-1">
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="flex gap-5 lg:block">
              <ProductShelf product={product} className="w-28 shrink-0 rounded-2xl sm:w-40 lg:w-full" compact />
              <div className="min-w-0 lg:mt-6">
                <Eyebrow>{product.category?.name || 'E-Produk'}</Eyebrow>
                <h1 className="mt-3 font-serif text-2xl font-semibold leading-snug text-ink md:text-3xl">{title}</h1>
                <p className="mt-2 text-[14px] text-ink-3">{materials.length} materi · akses selamanya</p>
              </div>
            </div>
            <Link href={`/e-products/${product.slug}`} className="mt-6 hidden items-center gap-1.5 text-sm font-medium text-ink-2 hover:text-ink lg:inline-flex">Halaman produk & ulasan<ExternalLink size={14} /></Link>
          </div>
        </aside>

        <div className="min-w-0 lg:col-span-8">
          {materials.length === 0 ? (
            <EmptyState icon={FileText} title="Materi sedang disiapkan" description="Berkas produk ini belum diunggah. Silakan cek kembali nanti atau hubungi admin." />
          ) : (
            <>
              {/* Materi terpilih */}
              {active && (() => {
                const k = kindLabel(active);
                const Icon = k.icon;
                return (
                  <div className="rounded-2xl bg-navy p-6 text-white sm:p-8">
                    <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-300">Materi terpilih · {k.label}</p>
                    <p className="mt-3 font-serif text-2xl font-semibold leading-snug">{active.title}</p>
                    <p className="mt-2 max-w-lg text-[14.5px] leading-relaxed text-white/70">
                      {active.type === 'link' ? 'Materi ini tersedia melalui tautan eksternal yang aman. Tautan dibuka di tab baru.' : isHtml(active) ? 'Materi berupa halaman interaktif yang dibuka di penampil khusus.' : 'Berkas diunduh melalui tautan aman yang berlaku sementara.'}
                    </p>
                    <button type="button" onClick={() => open(active)} disabled={busy} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-navy hover:bg-amber-300 disabled:opacity-60">
                      {busy ? <Loader2 size={17} className="animate-spin" /> : active.type === 'file' && !isHtml(active) ? <Download size={17} /> : <Icon size={17} />}{k.action}
                    </button>
                  </div>
                );
              })()}

              <div className="mt-10 flex items-end justify-between">
                <Eyebrow tone="muted">Daftar materi</Eyebrow>
                <span className="text-sm text-ink-3">{materials.length} item</span>
              </div>
              <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {materials.map((m, i) => {
                  const k = kindLabel(m);
                  const Icon = k.icon;
                  const sel = active?.id === m.id;
                  return (
                    <li key={m.id}>
                      <div className={cx('flex items-center gap-4 px-5 py-4', sel && 'bg-accent-soft/60')}>
                        <button type="button" onClick={() => setActive(m)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                          <span className="w-6 text-center font-serif text-lg font-semibold tabular-nums text-ink-3">{i + 1}</span>
                          <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', sel ? 'bg-ink text-paper' : 'bg-sunken text-ink-2')}><Icon size={18} /></span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-ink">{m.title}</span>
                            <span className="text-[12.5px] text-ink-3">{k.label}</span>
                          </span>
                        </button>
                        <Button size="sm" variant="outline" onClick={() => open(m)} disabled={busy} className="hidden sm:inline-flex">{k.action}</Button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          <Link href="/my-e-products" className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"><ArrowLeft size={16} />Semua produk saya</Link>
        </div>
      </div>
    </Container>
  );
}
