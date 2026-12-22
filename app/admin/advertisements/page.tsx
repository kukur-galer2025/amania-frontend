"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Edit2, ExternalLink, Eye, EyeOff, Image as ImageIcon, Info, LayoutTemplate, Loader2,
  Monitor, Plus, Smartphone, Trash2, Upload, X,
} from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { mediaUrl } from '@/app/components/ui/format';
import {
  AD_FORMATS, AD_SLOTS, placementList, slotByKey,
  type AdFormatKey, type AdSlot, type AdSlotKey, type Advertisement,
} from '@/app/components/ads/slots';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ------------------------------------------------------------------ */
/*  Diagram mini halaman: menunjukkan letak slot di tata letak.        */
/* ------------------------------------------------------------------ */

function PageDiagram({ type, className }: { type: AdSlot['diagram']; className?: string }) {
  const hi = 'rounded-[2px] bg-amber-400 ring-2 ring-amber-200';
  const block = 'rounded-[2px] bg-slate-200';
  const line = 'h-[3px] rounded bg-slate-200';
  return (
    <div className={cx('flex w-16 shrink-0 flex-col gap-[3px] rounded-md border border-slate-200 bg-white p-1.5', className)} aria-hidden>
      <div className="mb-[2px] h-[4px] rounded bg-slate-700" />
      {type === 'hero-side' && (<><div className="flex gap-[3px]"><div className="flex flex-1 flex-col justify-center gap-[3px]"><div className={cx(line, 'w-full')} /><div className={cx(line, 'w-3/4')} /><div className={cx(line, 'w-1/2')} /></div><div className={cx(hi, 'h-7 w-5')} /></div><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-3')} />)}</div></>)}
      {type === 'below-hero' && (<><div className={cx(block, 'h-5')} /><div className={cx(hi, 'h-2')} /><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-3')} />)}</div></>)}
      {type === 'middle' && (<><div className={cx(block, 'h-4')} /><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-3')} />)}</div><div className={cx(hi, 'h-2')} /><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-2')} />)}</div></>)}
      {type === 'top-list' && (<><div className={cx(line, 'w-2/3')} /><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-3')} />)}</div><div className={cx(hi, 'h-2')} /><div className="grid grid-cols-3 gap-[2px]">{[0, 1, 2].map((i) => <div key={i} className={cx(block, 'h-3')} />)}</div></>)}
      {type === 'sidebar' && (<div className="flex gap-[3px]"><div className="flex flex-1 flex-col gap-[3px]">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className={line} />)}<div className={cx(line, 'w-1/2')} /></div><div className={cx(hi, 'h-8 w-3.5')} /></div>)}
      {type === 'after-content' && (<><div className={cx(block, 'h-3')} />{[0, 1, 2].map((i) => <div key={i} className={line} />)}<div className={cx(hi, 'h-2')} />{[0, 1].map((i) => <div key={i} className={line} />)}</>)}
      {type === 'gallery' && (<><div className={cx(line, 'w-2/3')} /><div className={cx(hi, 'h-2')} /><div className={cx(hi, 'h-2')} /><div className={cx(hi, 'h-2')} /></>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Pemeriksaan ukuran gambar.                                         */
/* ------------------------------------------------------------------ */

type Dim = { w: number; h: number };

type Verdict = { tone: 'ok' | 'info' | 'warn'; text: string };

/**
 * Bingkai iklan di situs mengikuti bentuk gambar, jadi gambar apa pun tampil utuh.
 * Pemeriksaan ini menjelaskan bagaimana gambar akan tampil, dan memperingatkan resolusi kecil.
 */
function sizeVerdict(dim: Dim | null, target: Dim, kind: 'banner' | 'mobile' | 'kotak'): Verdict | null {
  if (!dim) return null;
  const ratio = dim.w / dim.h;
  const r = `${dim.w}×${dim.h}`;
  if (dim.w < target.w * 0.6) return { tone: 'warn', text: `Resolusi kecil (${r}). Gambar tetap tampil, tetapi bisa buram. Disarankan minimal ${target.w}×${target.h}.` };
  if (kind === 'banner') {
    return ratio >= 2.4
      ? { tone: 'ok', text: `Pas (${r}). Tampil penuh selebar konten.` }
      : { tone: 'info', text: `Gambar cukup kotak (${r}). Di layar lebar tampil sebagai kartu: gambar utuh di kiri, judul & tombol di kanan. Di ponsel tampil penuh. Untuk banner penuh, pakai rasio 4:1 (${target.w}×${target.h}).` };
  }
  if (kind === 'mobile') return { tone: 'ok', text: `Pas (${r}). Tampil penuh selebar layar ponsel.` };
  return ratio <= 1.05
    ? { tone: 'ok', text: `Pas (${r}). Tampil utuh sesuai bentuk aslinya.` }
    : { tone: 'info', text: `Gambar mendatar (${r}) akan tampil pendek di kolom ini. Gambar tegak (4:5 atau poster A4) lebih menonjol.` };
}

/** Pratinjau: gambar utuh sesuai bentuk aslinya, sama seperti di situs. */
function PreviewFrame({ src, ratio, onDim, label }: { src: string | null; ratio: Dim; onDim?: (d: Dim) => void; label: string }) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
      {src ? (
        <div className="flex items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <img
            src={src}
            alt=""
            onLoad={(e) => onDim?.({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            className="block h-auto max-h-72 w-auto max-w-full"
          />
        </div>
      ) : (
        <div className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400" style={{ aspectRatio: `${ratio.w} / ${ratio.h}`, maxHeight: '18rem' }}>
          <ImageIcon size={20} />
          <span className="text-[11px] font-semibold">disarankan {ratio.w} × {ratio.h}</span>
        </div>
      )}
    </div>
  );
}

function ImagePicker({ label, hint, target, kind, file, existing, onChange, onRemove }: {
  label: string; hint: string; target: Dim; kind: 'banner' | 'mobile' | 'kotak'; file: File | null; existing?: string | null; onChange: (f: File | null) => void; onRemove?: () => void;
}) {
  const [dim, setDim] = useState<Dim | null>(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const src = preview || existing || null;
  const verdict = src ? sizeVerdict(dim, target, kind) : null;

  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-900">{label}</p>
          <p className="text-xs text-slate-500">{hint}</p>
        </div>
        <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700">ideal {target.w} × {target.h} px</span>
      </div>
      <div className="mt-3">
        <PreviewFrame key={src || 'empty'} src={src} ratio={target} onDim={setDim} label="Pratinjau (tampil utuh, tidak dipotong)" />
      </div>
      {verdict && (
        <p className={cx('mt-2 flex items-start gap-1.5 text-xs font-medium', verdict.tone === 'ok' ? 'text-emerald-600' : verdict.tone === 'info' ? 'text-indigo-600' : 'text-amber-600')}>
          {verdict.tone === 'ok' ? <CheckCircle2 size={14} className="mt-px shrink-0" /> : verdict.tone === 'info' ? <Info size={14} className="mt-px shrink-0" /> : <AlertTriangle size={14} className="mt-px shrink-0" />}{verdict.text}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Upload size={14} />{src ? 'Ganti gambar' : 'Pilih gambar'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0] || null;
            e.target.value = '';
            if (f && f.size > 10 * 1024 * 1024) { toast.error('Ukuran file maksimal 10 MB.'); return; }
            setDim(null);
            onChange(f);
          }} />
        </label>
        {file && <button type="button" onClick={() => { setDim(null); onChange(null); }} className="rounded-xl px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100">Batalkan</button>}
        {!file && existing && onRemove && <button type="button" onClick={onRemove} className="rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50">Hapus gambar ini</button>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Form tambah / ubah iklan.                                          */
/* ------------------------------------------------------------------ */

function AdForm({ ad, initialSlot, onClose, onSaved }: { ad: Advertisement | null; initialSlot?: AdSlotKey; onClose: () => void; onSaved: () => void }) {
  const startSlots = ad ? placementList(ad.placement).filter((k) => slotByKey(k)) : initialSlot ? [initialSlot] : [];
  const [format, setFormat] = useState<AdFormatKey>(slotByKey(startSlots[0] || '')?.format || 'banner');
  const [slots, setSlots] = useState<string[]>(startSlots);
  const [title, setTitle] = useState(ad?.title || '');
  const [url, setUrl] = useState(ad?.url || '');
  const [order, setOrder] = useState(String(ad?.order ?? 0));
  const [active, setActive] = useState(ad?.is_active ?? true);
  const [image, setImage] = useState<File | null>(null);
  const [imageMobile, setImageMobile] = useState<File | null>(null);
  const [removeMobile, setRemoveMobile] = useState(false);
  const [saving, setSaving] = useState(false);

  const f = AD_FORMATS[format];
  const available = AD_SLOTS.filter((s) => s.format === format);

  const switchFormat = (k: AdFormatKey) => {
    if (k === format) return;
    setFormat(k);
    setSlots([]);
  };
  const toggleSlot = (k: string) => setSlots((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slots.length) { toast.error('Pilih minimal satu posisi tampil.'); return; }
    if (!ad && !image) { toast.error('Unggah gambar iklan terlebih dahulu.'); return; }
    if (url && !/^https?:\/\//i.test(url)) { toast.error('Tautan harus diawali http:// atau https://'); return; }

    const fd = new FormData();
    fd.append('placement', JSON.stringify(slots));
    fd.append('title', title);
    fd.append('url', url);
    fd.append('order', String(parseInt(order, 10) || 0));
    fd.append('is_active', active ? '1' : '0');
    if (image) fd.append('image', image);
    if (format === 'banner' && imageMobile) fd.append('image_mobile', imageMobile);
    if (removeMobile && !imageMobile) fd.append('remove_image_mobile', '1');

    setSaving(true);
    try {
      const res = await apiFetch(ad ? `/admin/advertisements/${ad.id}` : '/admin/advertisements', { method: 'POST', body: fd });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        toast.success(json.message || 'Iklan tersimpan.');
        onSaved();
      } else {
        const first = json.errors ? Object.values(json.errors as Record<string, string[]>)[0]?.[0] : null;
        toast.error(first || json.message || 'Gagal menyimpan iklan.');
      }
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <form onSubmit={submit} className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{ad ? 'Ubah iklan' : 'Tambah iklan'}</h2>
            <p className="text-xs text-slate-500">Pilih format, tentukan posisi tampil, lalu unggah gambar sesuai ukuran.</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Tutup"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
          {/* 1. Format */}
          <section>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">1 · Format ukuran</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(Object.values(AD_FORMATS)).map((fm) => (
                <button key={fm.key} type="button" onClick={() => switchFormat(fm.key)} aria-pressed={format === fm.key}
                  className={cx('flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-colors', format === fm.key ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:border-slate-300')}>
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    <span className="block rounded-[3px] bg-amber-400" style={fm.key === 'banner' ? { width: 44, height: 11 } : { width: 24, height: 30 }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900">{fm.label}</span>
                    <span className="block text-xs font-semibold text-indigo-700">{fm.desktop.w}×{fm.desktop.h} px{fm.mobile ? ` · ponsel ${fm.mobile.w}×${fm.mobile.h}` : ''}</span>
                    <span className="mt-0.5 block text-xs text-slate-500">{fm.note}</span>
                  </span>
                </button>
              ))}
            </div>
            {ad && <p className="mt-2 text-xs text-slate-500">Mengganti format akan mengosongkan pilihan posisi; satu gambar hanya cocok untuk satu format.</p>}
          </section>

          {/* 2. Posisi */}
          <section>
            <div className="flex items-end justify-between gap-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">2 · Posisi tampil ({slots.length} dipilih)</p>
              <button type="button" onClick={() => setSlots(slots.length === available.length ? [] : available.map((s) => s.key))} className="text-xs font-bold text-indigo-600 hover:underline">
                {slots.length === available.length ? 'Kosongkan' : 'Pilih semua'}
              </button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {available.map((s) => {
                const on = slots.includes(s.key);
                return (
                  <label key={s.key} className={cx('flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors', on ? 'border-indigo-600 bg-indigo-50/60' : 'border-slate-200 hover:border-slate-300')}>
                    <input type="checkbox" checked={on} onChange={() => toggleSlot(s.key)} className="h-4 w-4 shrink-0 accent-indigo-600" />
                    <PageDiagram type={s.diagram} />
                    <span className="min-w-0">
                      <span className="block text-sm font-bold text-slate-900">{s.page}</span>
                      <span className="block text-xs leading-snug text-slate-500">{s.position}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* 3. Gambar */}
          <section>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">3 · Gambar</p>
            <div className={cx('mt-3 grid grid-cols-1 gap-4', f.mobile && 'lg:grid-cols-[1.6fr_1fr]')}>
              <ImagePicker
                label={f.mobile ? 'Gambar desktop & tablet' : 'Gambar iklan'}
                hint={ad ? 'Kosongkan untuk tetap memakai gambar sekarang.' : 'Wajib. JPG, PNG, WEBP, atau GIF · maks. 10 MB.'}
                target={f.desktop}
                kind={format === 'banner' ? 'banner' : 'kotak'}
                file={image}
                existing={ad ? mediaUrl(ad.image_path) : null}
                onChange={setImage}
              />
              {f.mobile && (
                <ImagePicker
                  label="Gambar ponsel (opsional)"
                  hint="Bila kosong, gambar desktop ditampilkan utuh di ponsel."
                  target={f.mobile}
                  kind="mobile"
                  file={imageMobile}
                  existing={ad?.image_mobile_path && !removeMobile ? mediaUrl(ad.image_mobile_path) : null}
                  onChange={(file) => { setImageMobile(file); if (file) setRemoveMobile(false); }}
                  onRemove={() => setRemoveMobile(true)}
                />
              )}
            </div>
            <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
              <b>Gambar apa pun tampil utuh:</b> bingkai iklan mengikuti bentuk gambar, jadi tidak ada bagian yang terpotong. Ukuran “ideal” hanya agar tampilannya paling rapi. Label kecil “Promosi” tampil di luar gambar (tepat di atasnya), dan judul iklan dipakai sebagai teks kartu bila gambar banner berbentuk kotak/poster.
            </p>
          </section>

          {/* 4. Detail */}
          <section>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">4 · Detail</p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-slate-700">Judul iklan <span className="text-rose-500">*</span></span>
                <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={255} placeholder="Mis. Promo Webinar AK Dosen Juli" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                <span className="mt-1 block text-[11px] text-slate-400">Juga dipakai sebagai teks alternatif gambar.</span>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-bold text-slate-700">Tautan tujuan</span>
                <input value={url} onChange={(e) => setUrl(e.target.value)} type="url" placeholder="https://amania.id/events/…" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
              </label>
              <label className="block">
                <span className="text-xs font-bold text-slate-700">Urutan</span>
                <input value={order} onChange={(e) => setOrder(e.target.value.replace(/\D/g, ''))} inputMode="numeric" className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" />
                <span className="mt-1 block text-[11px] text-slate-400">Angka kecil tampil lebih dulu dalam rotasi.</span>
              </label>
              <label className="flex items-center gap-3 self-start rounded-xl border border-slate-200 px-4 py-3 sm:mt-6">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                <span className="text-sm font-bold text-slate-700">Tayangkan sekarang</span>
              </label>
            </div>
          </section>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-xl px-5 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200">Batal</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">
            {saving && <Loader2 size={16} className="animate-spin" />}{ad ? 'Simpan perubahan' : 'Tambah iklan'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Halaman.                                                           */
/* ------------------------------------------------------------------ */

export default function AdminAdvertisementsPage() {
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AdSlotKey | null>(null);
  const [form, setForm] = useState<{ ad: Advertisement | null; slot?: AdSlotKey } | null>(null);
  const [toDelete, setToDelete] = useState<Advertisement | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/advertisements');
      const json = await res.json();
      if (json.success) setAds(json.data || []);
      else toast.error(json.message || 'Gagal memuat iklan.');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const countBySlot = useMemo(() => {
    const m = new Map<string, { active: number; total: number }>();
    for (const ad of ads) for (const k of placementList(ad.placement)) {
      const c = m.get(k) || { active: 0, total: 0 };
      c.total += 1; if (ad.is_active) c.active += 1;
      m.set(k, c);
    }
    return m;
  }, [ads]);

  const pages = useMemo(() => {
    const g = new Map<string, AdSlot[]>();
    for (const s of AD_SLOTS) g.set(s.page, [...(g.get(s.page) || []), s]);
    return [...g.entries()];
  }, []);

  const shown = filter ? ads.filter((a) => placementList(a.placement).includes(filter)) : ads;

  const toggle = async (ad: Advertisement) => {
    setBusyId(ad.id);
    try {
      const res = await apiFetch(`/admin/advertisements/${ad.id}/toggle`, { method: 'PATCH' });
      const json = await res.json();
      if (json.success) { setAds((list) => list.map((a) => (a.id === ad.id ? { ...a, is_active: !a.is_active } : a))); toast.success(json.message || 'Status diubah.'); }
      else toast.error(json.message || 'Gagal mengubah status.');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    const id = toDelete.id;
    setBusyId(id);
    try {
      const res = await apiFetch(`/admin/advertisements/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) { setAds((list) => list.filter((a) => a.id !== id)); toast.success('Iklan dihapus.'); }
      else toast.error(json.message || 'Gagal menghapus.');
    } catch {
      toast.error('Gagal terhubung ke server.');
    } finally {
      setBusyId(null);
      setToDelete(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 md:px-8 md:py-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Kelola Iklan</h1>
          <p className="mt-1 text-sm text-slate-500">Atur banner promosi per posisi di halaman member. Setiap posisi punya ukuran baku agar tampil pas.</p>
        </div>
        <button type="button" onClick={() => setForm({ ad: null, slot: filter || undefined })} className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700">
          <Plus size={18} />Tambah iklan
        </button>
      </div>

      {/* Panduan ukuran */}
      <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {Object.values(AD_FORMATS).map((fm) => (
          <div key={fm.key} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-xl bg-slate-50">
              <div className="flex items-end gap-1.5">
                <span className="flex items-center justify-center rounded bg-[#0f1b3d] text-[8px] font-bold text-amber-300" style={fm.key === 'banner' ? { width: 64, height: 16 } : { width: 34, height: 42 }}>{fm.key === 'banner' ? '4:1' : '4:5'}</span>
                {fm.mobile && <span className="flex items-center justify-center rounded bg-[#0f1b3d]/80 text-[7px] font-bold text-amber-300" style={{ width: 20, height: 10 }}>2:1</span>}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">{fm.label}</p>
              <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-indigo-700">
                <span className="inline-flex items-center gap-1"><Monitor size={13} />{fm.desktop.w} × {fm.desktop.h} px</span>
                {fm.mobile && <span className="inline-flex items-center gap-1"><Smartphone size={13} />{fm.mobile.w} × {fm.mobile.h} px (opsional)</span>}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{fm.note} Dipakai di {AD_SLOTS.filter((s) => s.format === fm.key).length} posisi.</p>
            </div>
          </div>
        ))}
      </div>

      {/* Peta posisi */}
      <section className="mb-10">
        <div className="mb-3 flex items-center gap-2">
          <LayoutTemplate size={18} className="text-indigo-600" />
          <h2 className="text-base font-bold text-slate-900">Peta posisi iklan</h2>
        </div>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {pages.map(([page, slots]) => (
            <div key={page} className="border-b border-slate-100 last:border-0">
              {slots.map((s) => {
                const c = countBySlot.get(s.key);
                const fm = AD_FORMATS[s.format];
                const selected = filter === s.key;
                return (
                  <div key={s.key} className={cx('flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4 sm:px-5', selected && 'bg-indigo-50/60')}>
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <PageDiagram type={s.diagram} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">{s.page} <span className="font-medium text-slate-400">· {s.path}</span></p>
                        <p className="text-xs text-slate-500">{s.position}</p>
                        <p className="mt-1 text-[11px] font-semibold text-indigo-700">{fm.label} · {fm.desktop.w}×{fm.desktop.h}{fm.mobile ? ` (ponsel ${fm.mobile.w}×${fm.mobile.h})` : ''}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pl-20 sm:pl-0">
                      <span className={cx('rounded-full px-2.5 py-1 text-[11px] font-bold', c?.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                        {c?.active ? `${c.active} tayang` : 'Kosong'}{c && c.total > c.active ? ` · ${c.total - c.active} nonaktif` : ''}
                      </span>
                      <button type="button" onClick={() => setFilter(selected ? null : s.key)} className={cx('rounded-lg px-3 py-1.5 text-xs font-bold', selected ? 'bg-indigo-600 text-white' : 'text-indigo-600 hover:bg-indigo-50')}>{selected ? 'Semua' : 'Lihat'}</button>
                      <button type="button" onClick={() => setForm({ ad: null, slot: s.key })} className="rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100" aria-label={`Tambah iklan di ${s.page}, ${s.position}`}><Plus size={14} /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* Daftar iklan */}
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {filter ? <>Iklan di {slotByKey(filter)?.page} · <span className="font-medium text-slate-500">{slotByKey(filter)?.position}</span></> : `Semua iklan (${ads.length})`}
          </h2>
          {filter && <button type="button" onClick={() => setFilter(null)} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline"><X size={13} />Hapus filter</button>}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-sm font-bold text-slate-400"><Loader2 size={18} className="animate-spin" />Memuat iklan…</div>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <ImageIcon size={28} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-bold text-slate-900">{filter ? 'Belum ada iklan di posisi ini.' : 'Belum ada iklan.'}</p>
            <button type="button" onClick={() => setForm({ ad: null, slot: filter || undefined })} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"><Plus size={14} />Tambah iklan</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {shown.map((ad) => {
              const keys = placementList(ad.placement);
              const fmKey = slotByKey(keys[0] || '')?.format || 'banner';
              const fm = AD_FORMATS[fmKey];
              const img = mediaUrl(ad.image_path);
              return (
                <article key={ad.id} className={cx('flex flex-col overflow-hidden rounded-2xl border bg-white', ad.is_active ? 'border-slate-200' : 'border-slate-200 opacity-70')}>
                  <div className="relative bg-[#0f1b3d]" style={{ aspectRatio: fmKey === 'banner' ? '4 / 1' : '16 / 10' }}>
                    {img && <img src={img} alt={ad.title} loading="lazy" className="absolute inset-0 h-full w-full object-contain" />}
                    <span className="absolute left-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white">{fm.label}</span>
                    {ad.image_mobile_path && <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-black/50 px-1.5 py-0.5 text-[10px] font-bold text-white"><Smartphone size={11} />+ponsel</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-sm font-bold leading-snug text-slate-900">{ad.title}</p>
                      <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500">#{ad.order ?? 0}</span>
                    </div>
                    {ad.url
                      ? <a href={ad.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-indigo-600 hover:underline"><ExternalLink size={12} className="shrink-0" /><span className="truncate">{ad.url}</span></a>
                      : <p className="mt-1 text-xs text-slate-400">Tanpa tautan</p>}
                    <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
                      {keys.map((k) => {
                        const s = slotByKey(k);
                        return <span key={k} title={s?.position} className="rounded-md border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10.5px] font-bold text-indigo-700">{s ? `${s.page} · ${s.diagram === 'hero-side' ? 'sorotan' : s.diagram === 'sidebar' ? 'samping' : s.diagram === 'below-hero' ? 'atas' : s.diagram === 'middle' ? 'tengah' : s.diagram === 'after-content' ? 'setelah isi' : s.diagram === 'top-list' ? 'sela daftar' : 'galeri'}` : k}</span>;
                      })}
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <button type="button" onClick={() => toggle(ad)} disabled={busyId === ad.id} className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold', ad.is_active ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-500 hover:bg-slate-200')}>
                        {busyId === ad.id ? <Loader2 size={12} className="animate-spin" /> : ad.is_active ? <Eye size={12} /> : <EyeOff size={12} />}{ad.is_active ? 'Tayang' : 'Nonaktif'}
                      </button>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setForm({ ad })} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-indigo-600" aria-label="Ubah iklan"><Edit2 size={16} /></button>
                        <button type="button" onClick={() => setToDelete(ad)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" aria-label="Hapus iklan"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {form && <AdForm ad={form.ad} initialSlot={form.slot} onClose={() => setForm(null)} onSaved={() => { setForm(null); load(); }} />}

      {toDelete && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setToDelete(null); }}>
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus iklan?</h3>
            <p className="mt-2 text-sm text-slate-500">“{toDelete.title}” beserta gambarnya akan dihapus permanen dari semua posisi.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setToDelete(null)} className="rounded-xl px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100">Batal</button>
              <button type="button" onClick={remove} disabled={busyId === toDelete.id} className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60">
                {busyId === toDelete.id && <Loader2 size={14} className="animate-spin" />}Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
