"use client";

// Komponen pembayaran bersama: QRIS manual + unggah bukti + voucher + konfirmasi.
import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { AlertCircle, CheckCircle2, Download, ImagePlus, Loader2, ShieldCheck, Ticket, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '@/app/utils/api';
import { cx, rupiah } from './format';
import { Button, PromoPriceRows, StrikePrice, buttonClass } from './primitives';

export type VoucherType = 'course' | 'e_product' | 'event';
export type VoucherResult = { code: string; name: string; discount_type: string; discount_value: number; discount_amount: number; final_price: number };
type AvailableVoucher = { id: number; code: string; name: string; discount_type: string; discount_value: number; min_purchase: number };

/* ------------------------------------------------------------------ */
/* Voucher                                                             */
/* ------------------------------------------------------------------ */

export function useVoucher(amount: number, type: VoucherType) {
  const [code, setCode] = useState('');
  const [data, setData] = useState<VoucherResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [available, setAvailable] = useState<AvailableVoucher[]>([]);

  const loadAvailable = useCallback(async () => {
    try {
      const res = await apiFetch(`/vouchers/available?type=${type}`);
      const json = await res.json();
      if (res.ok && json.success) setAvailable(json.data || []);
    } catch { /* daftar voucher opsional */ }
  }, [type]);

  const apply = useCallback(async (raw?: string) => {
    const c = (raw ?? code).trim();
    if (!c) return;
    setCode(c.toUpperCase());
    setLoading(true); setError(''); setData(null);
    try {
      const res = await apiFetch('/vouchers/validate', { method: 'POST', body: JSON.stringify({ code: c, amount, type }) });
      const json = await res.json();
      if (res.ok && json.success) { setData(json.data); toast.success(`Voucher "${json.data.code}" diterapkan.`); }
      else setError(json.message || 'Voucher tidak valid.');
    } catch {
      setError('Gagal menghubungi server.');
    } finally {
      setLoading(false);
    }
  }, [code, amount, type]);

  const clear = useCallback(() => { setCode(''); setData(null); setError(''); }, []);

  return { code, setCode: (v: string) => { setCode(v.toUpperCase()); setData(null); setError(''); }, data, error, loading, available, loadAvailable, apply, clear, total: data ? data.final_price : amount };
}

export type VoucherState = ReturnType<typeof useVoucher>;

export function VoucherField({ voucher, amount }: { voucher: VoucherState; amount: number }) {
  const [showList, setShowList] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Kode voucher</p>
        {voucher.available.length > 0 && (
          <button type="button" onClick={() => setShowList((v) => !v)} className="inline-flex items-center gap-1 text-[13px] font-semibold text-accent-ink hover:underline">
            <Ticket size={14} /> {showList ? 'Tutup' : `${voucher.available.length} voucher tersedia`}
          </button>
        )}
      </div>

      {showList && (
        <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto custom-scrollbar">
          {voucher.available.map((v) => {
            const ok = amount >= Number(v.min_purchase || 0);
            return (
              <li key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong bg-paper px-3.5 py-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-accent-soft px-2 py-0.5 font-mono text-[12px] font-semibold tracking-wider text-accent-ink">{v.code}</span>
                    <span className="text-[13px] font-semibold text-ink">{v.discount_type === 'percent' ? `Diskon ${v.discount_value}%` : `Potongan ${rupiah(v.discount_value)}`}</span>
                  </p>
                  <p className="mt-1 truncate text-[12.5px] text-ink-3">{v.name}{v.min_purchase > 0 ? ` · min. ${rupiah(v.min_purchase)}` : ''}</p>
                </div>
                <Button size="sm" variant="outline" disabled={!ok} onClick={() => { setShowList(false); voucher.apply(v.code); }}>{ok ? 'Pakai' : 'Belum cukup'}</Button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 flex gap-2">
        <input
          type="text"
          value={voucher.code}
          onChange={(e) => voucher.setCode(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); voucher.apply(); } }}
          disabled={!!voucher.data}
          placeholder="Contoh: DOSEN20"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-4 font-mono text-sm tracking-wider text-ink outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-ink-3 focus:border-accent disabled:opacity-70"
        />
        {voucher.data ? (
          <Button variant="outline" onClick={voucher.clear}>Hapus</Button>
        ) : (
          <Button onClick={() => voucher.apply()} disabled={voucher.loading || !voucher.code.trim()}>
            {voucher.loading && <Loader2 size={15} className="animate-spin" />} Terapkan
          </Button>
        )}
      </div>
      {voucher.error && <p className="mt-2 flex items-center gap-1.5 text-[13px] text-rose-600 dark:text-rose-400"><AlertCircle size={14} /> {voucher.error}</p>}
      {voucher.data && (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 size={14} /> Hemat {rupiah(voucher.data.discount_amount)} dengan “{voucher.data.code}”.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QRIS & bukti transfer                                               */
/* ------------------------------------------------------------------ */

export function QrisPanel({ amount, compact }: { amount: number; compact?: boolean }) {
  return (
    <div className={cx('flex gap-5', compact ? 'items-center' : 'flex-col items-center text-center sm:flex-row sm:items-start sm:text-left')}>
      <div className="shrink-0 rounded-xl border border-line bg-white p-2.5">
        <img src="/qris-amania.webp" alt="QRIS Amania" className={cx('h-auto object-contain', compact ? 'w-28' : 'w-44')} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">Bayar dengan QRIS</p>
        <ol className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-ink-2">
          <li>1. Pindai kode dengan m-banking atau e-wallet apa pun.</li>
          <li>2. Bayar tepat <strong className="font-semibold text-ink">{rupiah(amount)}</strong>.</li>
          <li>3. Simpan tangkapan layar bukti pembayaran, lalu unggah di bawah.</li>
        </ol>
        <a href="/qris-amania.webp" download="QRIS-Amania.webp" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent-ink hover:underline">
          <Download size={14} /> Unduh QRIS
        </a>
      </div>
    </div>
  );
}

const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

export function ProofUpload({ file, onChange, label = 'Bukti pembayaran' }: { file: File | null; onChange: (f: File | null) => void; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f?: File) => {
    if (!f) return;
    if (!PROOF_TYPES.includes(f.type)) { toast.error('Gunakan gambar JPG, PNG, atau WEBP.'); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error('Ukuran file maksimal 5 MB.'); return; }
    onChange(f);
  };

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{label}</p>
      <p className="mt-0.5 text-[12.5px] text-ink-3">JPG, PNG, atau WEBP · maksimal 5 MB</p>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      {file && preview ? (
        <div className="mt-3 flex items-center gap-4 rounded-xl border border-line bg-paper p-3">
          <img src={preview} alt="Pratinjau bukti" className="h-16 w-16 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{file.name}</p>
            <p className="text-[12.5px] text-ink-3">{(file.size / 1024).toFixed(0)} KB</p>
          </div>
          <button type="button" onClick={() => inputRef.current?.click()} className="text-[13px] font-semibold text-accent-ink hover:underline">Ganti</button>
          <button type="button" onClick={() => onChange(null)} aria-label="Hapus file" className="rounded-lg p-1.5 text-ink-3 hover:bg-sunken hover:text-ink"><X size={16} /></button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
          className="mt-3 flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-paper px-4 py-7 text-center transition-colors hover:border-accent"
        >
          <ImagePlus size={24} className="text-accent" />
          <span className="text-sm font-medium text-ink">Pilih atau seret gambar ke sini</span>
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dialog pembayaran lengkap                                           */
/* ------------------------------------------------------------------ */

export function PaymentDialog({
  open, onClose, itemTitle, amount, voucherType, submitting, onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  itemTitle: string;
  amount: number;
  voucherType: VoucherType;
  submitting: boolean;
  onSubmit: (proof: File, voucherCode: string | null) => void;
}) {
  const voucher = useVoucher(amount, voucherType);
  const [proof, setProof] = useState<File | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { loadAvailable, clear } = voucher;
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    if (!open) return;
    // Reset setiap kali dialog dibuka.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProof(null);
    setConfirming(false);
    clear();
    loadAvailable();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, loadAvailable, clear]);

  if (!open) return null;
  const total = voucher.total;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1022]/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !submitting) onClose(); }} role="dialog" aria-modal="true" aria-label="Pembayaran">
      <div className="flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-2xl sm:max-w-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="min-w-0">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-accent-ink">Pembayaran</p>
            <p className="mt-1 truncate font-serif text-xl font-semibold text-ink">{itemTitle}</p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Tutup" className="rounded-lg p-1.5 text-ink-3 hover:bg-sunken hover:text-ink"><X size={18} /></button>
        </div>

        {confirming ? (
          <div className="flex-1 overflow-y-auto px-6 py-6">
            <p className="font-serif text-2xl font-semibold text-ink">Kirim bukti pembayaran?</p>
            <p className="mt-2 text-[14.5px] text-ink-2">Pastikan nominal dan bukti sudah sesuai. Tim kami memverifikasi dalam 1×24 jam kerja.</p>
            <dl className="mt-6 divide-y divide-line rounded-xl border border-line text-sm">
              <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-3">Item</dt><dd className="truncate text-right font-medium text-ink">{itemTitle}</dd></div>
              <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-3">Bukti</dt><dd className="truncate text-right font-medium text-ink">{proof?.name}</dd></div>
              <PromoPriceRows label="Harga normal" price={amount} rowClassName="px-4 py-3" />
              {voucher.data && <div className="flex justify-between gap-4 px-4 py-3"><dt className="text-ink-3">Voucher</dt><dd className="text-right font-medium text-emerald-700 dark:text-emerald-400">{voucher.data.code} (−{rupiah(voucher.data.discount_amount)})</dd></div>}
              <div className="flex justify-between gap-4 px-4 py-3"><dt className="font-semibold text-ink">Total</dt><dd className="font-serif text-lg font-semibold text-ink">{rupiah(total)}</dd></div>
            </dl>
          </div>
        ) : (
          <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6 custom-scrollbar">
            <QrisPanel amount={total} />
            <div className="border-t border-line pt-6"><ProofUpload file={proof} onChange={setProof} /></div>
            <div className="border-t border-line pt-6"><VoucherField voucher={voucher} amount={amount} /></div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 border-t border-line bg-paper px-6 py-4">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[11.5px] uppercase tracking-[0.12em] text-ink-3"><ShieldCheck size={12} /> Total tagihan</p>
            {voucher.data ? <p className="text-[12.5px] text-ink-3 line-through">{rupiah(amount)}</p> : <StrikePrice price={amount} size="xs" />}
            <p className="font-serif text-2xl font-semibold leading-tight text-ink">{rupiah(total)}</p>
          </div>
          {confirming ? (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={submitting}>Kembali</Button>
              <button type="button" className={buttonClass('primary', 'md')} disabled={submitting || !proof} onClick={() => proof && onSubmit(proof, voucher.data?.code ?? null)}>
                {submitting && <Loader2 size={16} className="animate-spin" />} Ya, kirim
              </button>
            </div>
          ) : (
            <Button onClick={() => (proof ? setConfirming(true) : toast.error('Unggah bukti pembayaran terlebih dahulu.'))} disabled={submitting}>
              Lanjut
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
