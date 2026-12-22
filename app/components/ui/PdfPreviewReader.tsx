"use client";

import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Loader2, Lock, ShoppingBag, X } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import { Button } from '@/app/components/ui/primitives';

type Props = {
  open: boolean;
  onClose: () => void;
  url: string;
  title: string;
  /** Jumlah halaman berkas lengkap (untuk teks "10 dari 120 halaman"). */
  totalPages?: number;
  /** Tombol di akhir pratinjau (beli / buka produk). */
  cta?: { label: string; onClick: () => void; busy?: boolean };
};

/**
 * Pembaca pratinjau e-book: merender halaman PDF potongan (maks. 10 halaman)
 * ke canvas dengan pdf.js, sehingga bisa dibaca di HP tanpa mengunduh berkas.
 */
export default function PdfPreviewReader({ open, onClose, url, title, totalPages, cta }: Props) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const [current, setCurrent] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Muat dokumen saat pembaca dibuka.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
     
    setState('loading');
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
        loaded = await pdfjs.getDocument({ url, disableAutoFetch: true }).promise;
        if (cancelled) { loaded.destroy(); return; }
        setDoc(loaded);
        setState('ok');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => {
      cancelled = true;
      loaded?.destroy();
      setDoc(null);
      setCurrent(1);
    };
  }, [open, url]);

  // Kunci scroll halaman + tutup dengan Esc.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open, onClose]);

  if (!open) return null;

  const pages = doc?.numPages || 0;
  const rest = totalPages && pages ? Math.max(0, totalPages - pages) : 0;

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-zinc-900/95 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Pratinjau ${title}`}>
      <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3 text-white sm:px-6">
        <BookOpen size={18} className="shrink-0 text-amber-300" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{title}</p>
          <p className="text-[12px] text-white/60">
            Pratinjau gratis{pages ? ` · halaman ${current} dari ${pages}` : ''}{totalPages && totalPages > pages ? ` (berkas lengkap ${totalPages} halaman)` : ''}
          </p>
        </div>
        <button onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white" aria-label="Tutup pratinjau">
          <X size={20} />
        </button>
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5 sm:px-6" onContextMenu={(e) => e.preventDefault()}>
        {state === 'loading' && (
          <div className="flex h-full items-center justify-center gap-2 text-white/70"><Loader2 size={20} className="animate-spin" />Memuat pratinjau…</div>
        )}
        {state === 'error' && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-white/80">
            <p>Pratinjau belum bisa dimuat.</p>
            <Button variant="outline" onClick={onClose} className="border-white/30 bg-transparent text-white hover:bg-white/10">Tutup</Button>
          </div>
        )}
        {state === 'ok' && doc && (
          <div className="mx-auto flex max-w-3xl flex-col gap-4">
            {Array.from({ length: pages }, (_, i) => (
              <PdfPage key={i} doc={doc} number={i + 1} root={scrollRef} onVisible={setCurrent} />
            ))}

            <div className="rounded-2xl bg-surface p-6 text-center shadow-xl sm:p-8">
              <Lock size={22} className="mx-auto text-accent" />
              <p className="mt-3 font-serif text-xl font-semibold text-ink">
                {rest > 0 ? `Masih ada ${rest} halaman lagi` : 'Akhir pratinjau'}
              </p>
              <p className="mx-auto mt-2 max-w-md text-[14px] leading-relaxed text-ink-2">
                Anda sudah membaca {pages} halaman pertama. Dapatkan berkas lengkapnya untuk membaca sampai selesai dan mengunduhnya.
              </p>
              {cta && (
                <Button size="lg" className="mt-5 w-full sm:w-auto" onClick={cta.onClick} disabled={cta.busy}>
                  {cta.busy ? <Loader2 size={17} className="animate-spin" /> : <ShoppingBag size={17} />}{cta.label}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Satu halaman: dirender saat mendekati layar, mengikuti lebar kontainer. */
function PdfPage({ doc, number, root, onVisible }: { doc: PDFDocumentProxy; number: number; root: React.RefObject<HTMLDivElement | null>; onVisible: (n: number) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.414);
  const [near, setNear] = useState(number <= 2);
  const [done, setDone] = useState(false);

  // Rasio halaman dulu, supaya tinggi placeholder pas dan scroll tidak melompat.
  useEffect(() => {
    let alive = true;
    doc.getPage(number).then((p) => {
      if (!alive) return;
      const v = p.getViewport({ scale: 1 });
      setRatio(v.height / v.width);
    }).catch(() => {});
    return () => { alive = false; };
  }, [doc, number]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) setNear(true);
        if (e.intersectionRatio > 0.4) onVisible(number);
      }
    }, { root: root.current, rootMargin: '600px 0px', threshold: [0, 0.4] });
    io.observe(el);
    return () => io.disconnect();
  }, [number, onVisible, root]);

  useEffect(() => {
    if (!near || done) return;
    let task: { cancel: () => void; promise: Promise<unknown> } | null = null;
    let alive = true;
    (async () => {
      try {
        const page = await doc.getPage(number);
        const canvas = canvasRef.current;
        const wrap = wrapRef.current;
        if (!alive || !canvas || !wrap) return;
        const base = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (wrap.clientWidth / base.width) * dpr;
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        task = page.render({ canvas, viewport });
        await task.promise;
        if (alive) setDone(true);
      } catch {
        /* render dibatalkan atau gagal: biarkan placeholder */
      }
    })();
    return () => { alive = false; task?.cancel(); };
  }, [near, done, doc, number]);

  return (
    <div ref={wrapRef} className="relative w-full overflow-hidden rounded-md bg-white shadow-lg" style={{ aspectRatio: `1 / ${ratio}` }}>
      <canvas ref={canvasRef} className="block h-full w-full select-none" aria-label={`Halaman ${number}`} />
      {!done && <div className="absolute inset-0 grid place-items-center text-zinc-400"><Loader2 size={20} className="animate-spin" /></div>}
      <span className="absolute bottom-2 right-3 rounded bg-zinc-900/60 px-1.5 py-0.5 text-[11px] font-medium text-white">{number}</span>
    </div>
  );
}
