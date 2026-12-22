"use client";

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { BadgeCheck, BookOpen, Download, FolderOpen, Infinity as InfinityIcon, Loader2, Lock, PackageX, ShoppingBag, Star, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { rememberRedirect } from '@/app/utils/authRedirect';
import { LoadError } from '@/app/components/AuthGate';
import RichText from '@/app/components/ui/RichText';
import ShareButton from '@/app/components/ui/ShareButton';
import { PaymentDialog } from '@/app/components/ui/payment';
import PdfPreviewReader from '@/app/components/ui/PdfPreviewReader';
import { ProductCard, ProductShelf, Rating, type ProductLike } from '@/app/components/ui/cards';
import { Breadcrumbs, Button, ButtonLink, Container, EmptyState, Eyebrow, SectionHeader, Skeleton, StrikePrice, buttonClass } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cx, fmtDate, priceLabel, stripHtml, tidyTitle } from '@/app/components/ui/format';

type Review = { id: number; user_id?: number; rating: number; review?: string | null; created_at: string; user?: { name?: string; avatar?: string | null } };
type Product = ProductLike & { id: number; description?: string; created_at?: string; updated_at?: string; materials_count?: number; reviews?: Review[] };

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={size} className={s <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />)}
    </span>
  );
}

export default function EProductDetailClient() {
  const { slug } = useParams() as { slug: string };
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [related, setRelated] = useState<Product[]>([]);
  const [userId, setUserId] = useState<number | null>(null);

  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cartBusy, setCartBusy] = useState(false);
  const [preview, setPreview] = useState<{ pages: number; total: number; url: string } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const fetchProduct = useCallback(async () => {
    const res = await apiFetch(`/e-products/${slug}`, { cache: 'no-store' });
    const json = await res.json().catch(() => null);
    return { res, json };
  }, [slug]);

  useEffect(() => {
    let uid: number | null = null;
    try { uid = safeStorage.getItem('token') ? JSON.parse(safeStorage.getItem('user') || 'null')?.id ?? null : null; } catch { uid = null; }
    setUserId(uid);

    let cancelled = false;
    (async () => {
      try {
        const { res, json } = await fetchProduct();
        if (cancelled) return;
        if (res.ok && json?.success) {
          const p: Product = json.data;
          setProduct(p);
          setStatus('ok');
          const mine = uid ? p.reviews?.find((r) => r.user_id === uid) : null;
          if (mine) { setRating(mine.rating); setComment(mine.review || ''); }
          apiFetch(`/e-products/${slug}/preview`)
            .then((r) => r.json())
            .then((j) => { if (!cancelled && j?.success && j.data?.available) setPreview({ pages: j.data.pages, total: j.data.total, url: j.data.url }); })
            .catch(() => { /* pratinjau opsional */ });
          try {
            const r = await apiFetch('/e-products');
            const j = await r.json();
            if (!cancelled && r.ok && j.success) {
              const others: Product[] = (j.data || []).filter((x: Product) => x.slug !== slug);
              const same = others.filter((x) => x.category?.name === p.category?.name);
              setRelated([...same, ...others.filter((x) => !same.includes(x))].slice(0, 4));
            }
          } catch { /* rekomendasi opsional */ }
        } else {
          setStatus(res.status === 404 ? 'notfound' : 'error');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload, fetchProduct]);

  const requireLogin = (msg: string) => {
    if (userId) return false;
    rememberRedirect(`/e-products/${slug}`);
    toast(msg, { icon: '🔒' });
    router.push('/login');
    return true;
  };

  const checkout = async (proof: File | null, voucherCode: string | null) => {
    if (!product) return;
    setBusy(true);
    const tid = toast.loading('Memproses pesanan…');
    try {
      const fd = new FormData();
      fd.append('e_product_id', String(product.id));
      fd.append('method', 'MANUAL_QRIS');
      if (proof) fd.append('payment_proof', proof);
      if (voucherCode) fd.append('voucher_code', voucherCode);
      const res = await apiFetch('/checkout/e-product', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (String(json.message || '').toLowerCase().includes('sudah memiliki')) {
          toast.success('Produk ini sudah Anda miliki.', { id: tid });
          setProduct((p) => (p ? { ...p, is_purchased: true } : p));
          setPayOpen(false);
        } else toast.error(json.message || 'Gagal memproses pesanan.', { id: tid });
        return;
      }
      setPayOpen(false);
      if (json.is_free) { toast.success('Produk gratis berhasil diklaim!', { id: tid }); setProduct((p) => (p ? { ...p, is_purchased: true } : p)); return; }
      if (json.checkout_url) { toast.success('Mengarahkan ke pembayaran…', { id: tid }); window.location.href = json.checkout_url; return; }
      toast.success('Bukti terkirim. Akses aktif setelah diverifikasi.', { id: tid });
      router.push('/my-e-products');
    } catch {
      toast.error('Koneksi bermasalah. Coba lagi.', { id: tid });
    } finally {
      setBusy(false);
    }
  };

  const buy = () => {
    if (requireLogin('Masuk dulu untuk membeli produk.')) return;
    if (!Number(product?.price || 0)) { checkout(null, null); return; }
    setPayOpen(true);
  };

  const addToCart = async () => {
    if (!product || requireLogin('Masuk dulu untuk menambahkan ke keranjang.')) return;
    setCartBusy(true);
    try {
      const res = await apiFetch('/cart', { method: 'POST', body: JSON.stringify({ e_product_id: product.id }) });
      const json = await res.json().catch(() => ({ success: false, message: 'Terjadi kesalahan sistem.' }));
      window.dispatchEvent(new CustomEvent('showCartModal', {
        detail: res.ok && json.success
          ? { type: 'success', title: 'Masuk keranjang', message: `${tidyTitle(product.title)} ditambahkan ke keranjang.` }
          : { type: 'error', title: 'Pemberitahuan', message: json.message || 'Produk gagal ditambahkan.' },
      }));
      if (res.ok && json.success) window.dispatchEvent(new Event('cartUpdated'));
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setCartBusy(false);
    }
  };

  const submitReview = async () => {
    if (!product) return;
    if (!rating) { toast.error('Pilih jumlah bintang terlebih dahulu.'); return; }
    setSavingReview(true);
    try {
      const res = await apiFetch(`/e-products/${product.id}/reviews`, { method: 'POST', body: JSON.stringify({ rating, review: comment }) });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success('Ulasan tersimpan. Terima kasih!');
        const { res: r2, json: j2 } = await fetchProduct();
        if (r2.ok && j2?.success) setProduct(j2.data);
      } else toast.error(json.message || 'Gagal menyimpan ulasan.');
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setSavingReview(false);
    }
  };

  if (status === 'loading') {
    return (
      <Container className="py-10">
        <Skeleton className="h-4 w-48" />
        <div className="mt-8 grid gap-10 md:grid-cols-2 grid-cols-1">
          <Skeleton className="aspect-square w-full rounded-2xl" />
          <div className="space-y-4"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-2/3" /><Skeleton className="h-12 w-40" /></div>
        </div>
      </Container>
    );
  }
  if (status === 'error') return <Container className="py-16"><LoadError title="Produk belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !product) {
    return <Container className="py-16"><EmptyState icon={PackageX} title="Produk tidak ditemukan" description="Produk ini mungkin sudah dihapus atau tautannya salah." action={<ButtonLink href="/e-products">Lihat katalog</ButtonLink>} /></Container>;
  }

  const title = tidyTitle(product.title);
  const price = Number(product.price || 0);
  const owned = !!product.is_purchased;
  const reviews = product.reviews || [];
  const avg = Number(product.reviews_avg_rating || 0);
  const author = !product.author?.name || product.author.name.toLowerCase() === 'admin amania' ? 'Amania' : product.author.name;
  const hasDesc = stripHtml(product.description).length > 0;
  const myReview = userId ? reviews.find((r) => r.user_id === userId) : undefined;

  const primary = owned ? (
    <ButtonLink href="/my-e-products" size="lg" className="w-full"><FolderOpen size={18} /> Buka di Produk Saya</ButtonLink>
  ) : (
    <button type="button" onClick={buy} disabled={busy} className={buttonClass('primary', 'lg', 'w-full')}>
      {busy ? <Loader2 size={17} className="animate-spin" /> : <Wallet size={17} />}
      {price ? 'Beli sekarang' : 'Klaim gratis'}
    </button>
  );

  return (
    <>
      <Container className="pt-8 pb-32 lg:pb-20">
        <div className="flex items-center justify-between gap-4">
          <Breadcrumbs items={[{ label: 'E-Produk', href: '/e-products' }, { label: title }]} />
          <ShareButton title={title} path={`/e-products/${slug}`} />
        </div>

        {/* ═══════════ PRODUK ═══════════ */}
        <div className="mt-8 grid gap-10 md:grid-cols-2 md:gap-12 lg:grid-cols-12 lg:gap-16 grid-cols-1">
          <div className="lg:col-span-6">
            <div className="md:sticky md:top-[calc(var(--header-h)+1.5rem)]">
              <ProductShelf product={product} ratio="aspect-square" className="rounded-2xl p-8 sm:p-12" />
              {preview && (
                <button type="button" onClick={() => setPreviewOpen(true)} className="group mt-4 flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:border-accent">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink"><BookOpen size={20} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">Baca gratis {preview.pages} halaman pertama</span>
                    <span className="block text-[13px] text-ink-3">Langsung di browser, tanpa daftar{preview.total > preview.pages ? ` · dari ${preview.total} halaman` : ''}</span>
                  </span>
                  <span className="shrink-0 text-[13px] font-semibold text-ink group-hover:underline">Buka</span>
                </button>
              )}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <Eyebrow>{product.category?.name || 'E-Produk'}</Eyebrow>
            <h1 className="mt-4 font-serif text-[2rem] font-semibold leading-[1.1] text-ink text-balance md:text-[2.6rem]">{title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-ink-2">
              <span>oleh <strong className="font-semibold text-ink">{author}</strong></span>
              {avg > 0 ? <Rating value={avg} count={product.reviews_count} /> : <span className="text-ink-3">Belum ada ulasan</span>}
            </div>

            <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
              {owned ? (
                <p className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-400"><BadgeCheck size={19} /> Produk ini sudah Anda miliki</p>
              ) : (
                <>
                  <p className="text-[12px] uppercase tracking-[0.14em] text-ink-3">Harga</p>
                  <StrikePrice price={price} size="md" className="mt-2" />
                  <p className={cx('mt-1 font-serif text-4xl font-semibold', price ? 'text-ink' : 'text-emerald-700 dark:text-emerald-400')}>{priceLabel(price)}</p>
                </>
              )}
              <div className="mt-5 hidden gap-3 sm:flex">
                <div className="flex-1">{primary}</div>
                {!owned && price > 0 && (
                  <Button variant="outline" size="lg" onClick={addToCart} disabled={cartBusy} aria-label="Tambah ke keranjang">
                    {cartBusy ? <Loader2 size={17} className="animate-spin" /> : <ShoppingBag size={17} />}
                    <span className="hidden md:inline">Keranjang</span>
                  </Button>
                )}
              </div>
              <ul className="mt-6 grid gap-3 border-t border-line pt-5 text-[14px] text-ink-2 sm:grid-cols-2 grid-cols-1">
                <li className="flex items-center gap-2.5"><Download size={16} className="text-accent" />Berkas digital siap unduh</li>
                <li className="flex items-center gap-2.5"><InfinityIcon size={16} className="text-accent" />Akses selamanya</li>
                <li className="flex items-center gap-2.5"><Wallet size={16} className="text-accent" />Bayar via QRIS</li>
                <li className="flex items-center gap-2.5"><BadgeCheck size={16} className="text-accent" />Bisa pakai voucher</li>
              </ul>
            </div>

            {/* Deskripsi / isi paket */}
            <section className="mt-12">
              <Eyebrow>{hasDesc ? 'Deskripsi' : 'Isi paket'}</Eyebrow>
              {hasDesc && <RichText html={product.description} quill className="mt-5" />}
              <dl className={cx('grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line', preview?.total ? 'sm:grid-cols-4' : 'sm:grid-cols-3 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1', hasDesc ? 'mt-8' : 'mt-5')}>
                {[
                  ['Berkas', product.materials_count ? `${product.materials_count} materi` : 'Digital'],
                  ...(preview && preview.total ? [['Halaman', `${preview.total} hlm`]] : []),
                  ['Kategori', product.category?.name || 'E-Produk'],
                  ['Diperbarui', fmtDate(product.updated_at || product.created_at, { month: 'short', year: 'numeric' })],
                ].map(([k, v]) => (
                  <div key={k} className="bg-surface px-4 py-4">
                    <dt className="text-[11.5px] uppercase tracking-[0.12em] text-ink-3">{k}</dt>
                    <dd className="mt-1 font-medium text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Ulasan */}
            <section className="mt-12 border-t border-line pt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <Eyebrow>Ulasan</Eyebrow>
                  {reviews.length > 0 ? (
                    <p className="mt-4 flex items-center gap-3">
                      <span className="font-serif text-4xl font-semibold text-ink">{avg.toFixed(1)}</span>
                      <span><Stars value={avg} /><span className="mt-1 block text-[13px] text-ink-3">{product.reviews_count || reviews.length} ulasan</span></span>
                    </p>
                  ) : (
                    <p className="mt-4 font-serif text-xl font-semibold text-ink">Belum ada ulasan</p>
                  )}
                </div>
              </div>

              {owned ? (
                <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
                  <p className="font-medium text-ink">{myReview ? 'Perbarui ulasan Anda' : 'Beri penilaian untuk produk ini'}</p>
                  <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button key={s} type="button" aria-label={`${s} bintang`} onMouseEnter={() => setHover(s)} onClick={() => setRating(s)} className="p-0.5">
                        <Star size={24} className={s <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'text-line-strong'} />
                      </button>
                    ))}
                  </div>
                  <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="Tulis pengalaman Anda (opsional)…" className="mt-3 w-full resize-none rounded-xl border border-line bg-paper px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-3 focus:border-accent" />
                  <Button className="mt-3" onClick={submitReview} disabled={savingReview || !rating}>{savingReview && <Loader2 size={15} className="animate-spin" />}{myReview ? 'Perbarui ulasan' : 'Kirim ulasan'}</Button>
                </div>
              ) : (
                <p className="mt-6 flex items-center gap-2.5 rounded-xl bg-sunken px-4 py-3 text-[14px] text-ink-2"><Lock size={15} className="shrink-0 text-ink-3" />Hanya pemilik produk yang dapat memberi ulasan, agar penilaian tetap jujur.</p>
              )}

              {reviews.length > 0 && (
                <ul className="mt-6 divide-y divide-line">
                  {reviews.slice(0, 10).map((r) => (
                    <li key={r.id} className="flex gap-4 py-5">
                      <img src={avatarUrl(r.user)} onError={avatarFallback(r.user?.name)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                          <span className="font-semibold text-ink">{r.user?.name || 'Pembeli'}</span>
                          <Stars value={r.rating} size={12} />
                          <span className="text-[12.5px] text-ink-3">{fmtDate(r.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </p>
                        {r.review && <p className="mt-1.5 break-words text-[15px] leading-relaxed text-ink-2">{r.review}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <section className="border-t border-line bg-surface py-16">
          <Container>
            <SectionHeader eyebrow="Mungkin Anda suka" title="Produk lainnya" href="/e-products" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </Container>
        </section>
      )}

      {/* Bar beli (mobile) */}
      <div data-mobile-buybar="sm" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.12em] text-ink-3">{owned ? 'Status' : 'Harga'}</p>
            {!owned && <StrikePrice price={price} size="xs" badge={false} />}
            <p className="font-serif text-lg font-semibold text-ink">{owned ? 'Dimiliki' : priceLabel(price)}</p>
          </div>
          {!owned && price > 0 && (
            <button type="button" onClick={addToCart} disabled={cartBusy} aria-label="Tambah ke keranjang" className={buttonClass('outline', 'lg', 'ml-auto px-3.5')}>
              {cartBusy ? <Loader2 size={17} className="animate-spin" /> : <ShoppingBag size={17} />}
            </button>
          )}
          <div className={cx('min-w-0 flex-1', (owned || !price) && 'ml-auto')}>{primary}</div>
        </div>
      </div>

      {preview && (
        <PdfPreviewReader
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          url={preview.url}
          title={title}
          totalPages={preview.total}
          cta={owned
            ? { label: 'Buka di Produk Saya', onClick: () => router.push('/my-e-products') }
            : { label: price ? 'Beli sekarang' : 'Klaim gratis', onClick: () => { setPreviewOpen(false); buy(); }, busy }}
        />
      )}

      <PaymentDialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        itemTitle={title}
        amount={price}
        voucherType="e_product"
        submitting={busy}
        onSubmit={(proof, code) => checkout(proof, code)}
      />
    </>
  );
}
