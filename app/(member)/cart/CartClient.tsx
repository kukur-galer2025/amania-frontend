"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { PaymentDialog } from '@/app/components/ui/payment';
import { CartSuggestions } from '@/app/components/recommend/Recommendations';
import { ProductShelf, type ProductLike } from '@/app/components/ui/cards';
import { ButtonLink, Container, EmptyState, PageHeader, PromoPriceRows, Skeleton, StrikePrice, buttonClass } from '@/app/components/ui/primitives';
import { cx, priceLabel, rupiah, tidyTitle } from '@/app/components/ui/format';

type CartItem = { id: number; product: ProductLike & { id: number } };

function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} onClick={onChange}
      className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors', checked ? 'border-ink bg-ink text-paper' : 'border-line-strong bg-surface hover:border-ink')}>
      {checked && <Check size={13} strokeWidth={3} />}
    </button>
  );
}

export default function CartClient() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [selected, setSelected] = useState<number[]>([]);
  const [removing, setRemoving] = useState<number | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const fetchCart = useCallback(async () => {
    try {
      const res = await apiFetch('/cart');
      const json = await res.json();
      if (res.ok && json.success) {
        const data: CartItem[] = (json.data || []).filter((c: CartItem) => c.product);
        setItems(data);
        // Pertahankan pilihan sebelumnya; saat pertama dimuat pilih semua.
        setSelected((prev) => (prev.length ? prev.filter((id) => data.some((c) => c.id === id)) : data.map((c) => c.id)));
        setStatus('ok');
      } else setStatus('error');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    fetchCart();
    const onUpdate = () => fetchCart();
    window.addEventListener('cartUpdated', onUpdate);
    return () => window.removeEventListener('cartUpdated', onUpdate);
  }, [fetchCart]);

  const chosen = useMemo(() => items.filter((c) => selected.includes(c.id)), [items, selected]);
  const total = chosen.reduce((n, c) => n + Number(c.product.price || 0), 0);
  const allChecked = items.length > 0 && selected.length === items.length;

  const toggle = (id: number) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const toggleAll = () => setSelected(allChecked ? [] : items.map((c) => c.id));

  const remove = async (id: number) => {
    setRemoving(id);
    try {
      const res = await apiFetch(`/cart/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((p) => p.filter((c) => c.id !== id));
        setSelected((p) => p.filter((x) => x !== id));
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success('Produk dihapus dari keranjang.');
      } else toast.error('Gagal menghapus produk.');
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setRemoving(null);
    }
  };

  const checkout = async (proof: File | null, voucherCode: string | null) => {
    if (!selected.length) { toast.error('Pilih minimal satu produk.'); return; }
    setBusy(true);
    const tid = toast.loading('Memproses pesanan…');
    try {
      const fd = new FormData();
      fd.append('method', 'MANUAL_QRIS');
      selected.forEach((id) => fd.append('cart_ids[]', String(id)));
      if (proof) fd.append('payment_proof', proof);
      if (voucherCode) fd.append('voucher_code', voucherCode);
      const res = await apiFetch('/checkout/e-product', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) { toast.error(json.message || 'Gagal memproses pesanan.', { id: tid }); return; }
      setPayOpen(false);
      window.dispatchEvent(new Event('cartUpdated'));
      if (json.checkout_url) { toast.success('Mengarahkan ke pembayaran…', { id: tid }); window.location.href = json.checkout_url; return; }
      toast.success(json.is_free ? 'Produk berhasil diklaim!' : 'Bukti terkirim. Akses aktif setelah diverifikasi.', { id: tid });
      router.push('/my-e-products');
    } catch {
      toast.error('Koneksi bermasalah. Coba lagi.', { id: tid });
    } finally {
      setBusy(false);
    }
  };

  const pay = () => {
    if (!selected.length) { toast.error('Pilih minimal satu produk.'); return; }
    if (total === 0) { checkout(null, null); return; }
    setPayOpen(true);
  };

  return (
    <>
      <PageHeader
        eyebrow="Keranjang"
        title="Keranjang belanja"
        lead={status === 'ok' && items.length ? `${items.length} e-produk menunggu dibayar. Pilih yang ingin dibayar sekarang, sisanya tetap tersimpan.` : 'Simpan e-produk pilihan Anda dan bayar semuanya sekaligus.'}
        crumbs={[{ label: 'E-Produk', href: '/e-products' }, { label: 'Keranjang' }]}
      />

      <Container className="py-10 pb-32 md:py-14 lg:pb-14">
        {status === 'loading' ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12"><div className="space-y-4 lg:col-span-8">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}</div><Skeleton className="h-64 rounded-2xl lg:col-span-4" /></div>
        ) : status === 'error' ? (
          <LoadError title="Keranjang belum bisa dimuat" onRetry={() => { setStatus('loading'); fetchCart(); }} />
        ) : items.length === 0 ? (
          <div className="space-y-10">
            <EmptyState icon={ShoppingBag} title="Keranjang masih kosong" description="Tambahkan materi webinar atau perangkat AI dari katalog, lalu bayar sekaligus di sini." action={<ButtonLink href="/e-products">Jelajahi e-produk</ButtonLink>} />
            <CartSuggestions className="mx-auto max-w-2xl" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <div className="flex items-center gap-3 border-b border-line pb-4">
                <Checkbox checked={allChecked} onChange={toggleAll} label="Pilih semua" />
                <span className="text-sm font-medium text-ink">Pilih semua <span className="text-ink-3">({items.length})</span></span>
              </div>
              <ul className="divide-y divide-line">
                {items.map((c) => (
                  <li key={c.id} className="flex items-center gap-4 py-5">
                    <Checkbox checked={selected.includes(c.id)} onChange={() => toggle(c.id)} label={`Pilih ${tidyTitle(c.product.title)}`} />
                    <Link href={`/e-products/${c.product.slug}`} className="w-16 shrink-0 sm:w-20"><ProductShelf product={c.product} ratio="aspect-square" className="rounded-lg !p-2" compact /></Link>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{c.product.category?.name || 'E-Produk'}</p>
                      <Link href={`/e-products/${c.product.slug}`} className="mt-0.5 block font-serif text-[1.02rem] font-semibold leading-snug text-ink line-clamp-2 hover:underline">{tidyTitle(c.product.title)}</Link>
                      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 sm:hidden"><span className="font-semibold text-ink">{priceLabel(c.product.price)}</span><StrikePrice price={c.product.price} size="xs" /></p>
                    </div>
                    <div className="hidden w-32 text-right sm:block"><StrikePrice price={c.product.price} size="xs" className="justify-end" /><p className="mt-0.5 font-semibold text-ink">{priceLabel(c.product.price)}</p></div>
                    <button type="button" onClick={() => remove(c.id)} disabled={removing === c.id} aria-label="Hapus dari keranjang" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">
                      {removing === c.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Saran pelengkap: aturan "sering dibeli bersama" dari isi keranjang */}
            <CartSuggestions className="order-last lg:col-span-8" />

            <aside className="lg:col-span-4 lg:row-span-2 lg:row-start-1 lg:col-start-9">
              <div className="rounded-2xl border border-line bg-surface p-6 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
                <p className="font-serif text-xl font-semibold text-ink">Ringkasan</p>
                <dl className="mt-5 space-y-3 text-[14.5px]">
                  <div className="flex justify-between"><dt className="text-ink-2">Produk dipilih</dt><dd className="font-medium text-ink">{chosen.length}</dd></div>
                  {chosen.length > 0 && <PromoPriceRows label="Harga normal" price={total} />}
                  <div className="flex justify-between text-ink-3"><dt>Voucher</dt><dd>dipilih saat bayar</dd></div>
                </dl>
                <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
                  <span className="text-sm text-ink-2">Total</span>
                  <span className="font-serif text-3xl font-semibold text-ink">{rupiah(total)}</span>
                </div>
                <button type="button" onClick={pay} disabled={!chosen.length || busy} className={buttonClass('primary', 'lg', 'mt-6 hidden w-full lg:inline-flex')}>
                  {busy && <Loader2 size={16} className="animate-spin" />}Bayar {chosen.length ? `${chosen.length} produk` : ''}
                </button>
                <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-relaxed text-ink-3"><ShieldCheck size={15} className="mt-0.5 shrink-0" />Pembayaran via QRIS. Akses aktif setelah bukti pembayaran diverifikasi admin.</p>
              </div>
            </aside>
          </div>
        )}
      </Container>

      {status === 'ok' && items.length > 0 && (
        <div data-mobile-buybar="lg" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <div className="flex items-center gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.12em] text-ink-3">Total · {chosen.length} produk</p>
              <StrikePrice price={total} size="xs" badge={false} />
              <p className="font-serif text-xl font-semibold text-ink">{rupiah(total)}</p>
            </div>
            <button type="button" onClick={pay} disabled={!chosen.length || busy} className={buttonClass('primary', 'lg', 'ml-auto')}>Bayar</button>
          </div>
        </div>
      )}

      <PaymentDialog
        open={payOpen}
        onClose={() => setPayOpen(false)}
        itemTitle={chosen.length === 1 ? tidyTitle(chosen[0].product.title) : `${chosen.length} e-produk`}
        amount={total}
        voucherType="e_product"
        submitting={busy}
        onSubmit={(proof, code) => checkout(proof, code)}
      />
    </>
  );
}
