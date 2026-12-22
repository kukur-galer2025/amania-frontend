"use client";

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, CornerDownLeft, Loader2, Search, X } from 'lucide-react';
import { apiFetch } from '@/app/utils/api';
import { cx, fmtDate, fuzzyScore, mediaUrl, normalizeSearch, tidyTitle } from '@/app/components/ui/format';
import { SEARCHABLE_PAGES } from './nav';

type Hit = { id: number | string; title: string; link: string; image?: string | null; start_time?: string; available?: boolean; author_name?: string; category?: string | null; formatted_price?: string };

/** Tombol pemicu pencarian di header. */
export function SearchTrigger({ onOpen }: { onOpen: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink-3 transition-colors hover:border-line-strong xl:flex"
      >
        <Search size={15} />
        <span className="flex-1 text-left">Cari event, kursus, artikel…</span>
        <kbd className="rounded border border-line px-1.5 py-px font-sans text-[10.5px]">/</kbd>
      </button>
      <button type="button" onClick={onOpen} aria-label="Cari" className="rounded-lg p-2 text-ink-2 transition-colors hover:bg-sunken hover:text-ink xl:hidden">
        <Search size={20} />
      </button>
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-2 py-3">
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">{title}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ href, title, meta, image, onPick }: { href: string; title: string; meta?: string; image?: string | null; onPick: () => void }) {
  return (
    <Link href={href} onClick={onPick} className="group flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-sunken">
      {image !== undefined && (
        <span className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-sunken">
          {mediaUrl(image) && <img src={mediaUrl(image)!} alt="" loading="lazy" className="h-full w-full object-cover" />}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-ink">{tidyTitle(title)}</span>
        {meta && <span className="block truncate text-[12.5px] text-ink-3">{meta}</span>}
      </span>
      <ArrowRight size={15} className="shrink-0 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  );
}

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<Hit[]>([]);
  const [articles, setArticles] = useState<Hit[]>([]);
  const [products, setProducts] = useState<Hit[]>([]);
  const [courses, setCourses] = useState<Hit[]>([]);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const query = q.trim();
  const pages = query ? SEARCHABLE_PAGES.filter((p) => fuzzyScore(query, p.label) > 0).slice(0, 4) : [];

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  useEffect(() => {
    const clear = () => { setEvents([]); setArticles([]); setProducts([]); setCourses([]); setSuggestion(null); };
    if (!query) { clear(); setLoading(false); return; }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch(`/global-search?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        const json = await res.json();
        if (res.ok && json.success) {
          setEvents(json.events || []); setArticles(json.articles || []); setProducts(json.eproducts || []);
          setCourses(json.courses || []); setSuggestion(json.suggestion || null);
        } else clear();
      } catch {
        if (!ctrl.signal.aborted) clear();
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query]);

  const close = () => { setQ(''); onClose(); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query) return;
    router.push(`/events?search=${encodeURIComponent(query)}`);
    close();
  };

  if (!open) return null;
  const total = pages.length + events.length + articles.length + products.length + courses.length;

  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#0b1022]/60 px-3 pt-[8vh] backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }} role="dialog" aria-modal="true" aria-label="Pencarian">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <form onSubmit={submit} className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="shrink-0 text-ink-3" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari webinar, e-produk, artikel, atau halaman…"
            className="h-14 min-w-0 flex-1 border-0 !bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
          {loading ? <Loader2 size={17} className="animate-spin text-ink-3" /> : (
            <button type="button" onClick={close} className="rounded-md p-1.5 text-ink-3 hover:bg-sunken hover:text-ink" aria-label="Tutup"><X size={17} /></button>
          )}
        </form>

        <div className="max-h-[60vh] overflow-y-auto custom-scrollbar">
          {!query && (
            <div className="px-2 py-3">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-3">Pintasan</p>
              <div className="grid grid-cols-2 gap-0.5">
                {SEARCHABLE_PAGES.slice(0, 8).map((p) => (
                  <Link key={p.href} href={p.href} onClick={close} className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-ink-2 hover:bg-sunken hover:text-ink">
                    <p.icon size={16} className="text-ink-3" /> {p.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Saran ejaan dari pencarian tahan salah ketik */}
          {query && suggestion && normalizeSearch(suggestion) !== normalizeSearch(query) && (
            <p className="border-b border-line px-5 py-3 text-[13.5px] text-ink-2">
              Mungkin maksud Anda{' '}
              <button type="button" onClick={() => { setQ(suggestion); inputRef.current?.focus(); }} className="font-semibold text-accent-ink underline decoration-dotted underline-offset-4 hover:decoration-solid">
                {suggestion}
              </button>
              ?
            </p>
          )}

          {query && pages.length > 0 && (
            <Group title="Halaman">{pages.map((p) => <Row onPick={close} key={p.href} href={p.href} title={p.label} />)}</Group>
          )}
          {events.length > 0 && (
            <Group title="Webinar & Event">{events.map((e) => <Row onPick={close} key={`e-${e.id}`} href={e.link} title={e.title} image={e.image ?? null} meta={[e.start_time ? fmtDate(e.start_time) : null, e.available === false ? 'Selesai' : null].filter(Boolean).join(' · ') || undefined} />)}</Group>
          )}
          {courses.length > 0 && (
            <Group title="Kursus">{courses.map((c) => <Row onPick={close} key={`c-${c.id}`} href={c.link} title={c.title} image={c.image ?? null} meta={[c.author_name, c.formatted_price].filter(Boolean).join(' · ')} />)}</Group>
          )}
          {products.length > 0 && (
            <Group title="E-Produk">{products.map((p) => <Row onPick={close} key={`p-${p.id}`} href={p.link} title={p.title} image={p.image ?? null} meta={[p.author_name, p.formatted_price].filter(Boolean).join(' · ')} />)}</Group>
          )}
          {articles.length > 0 && (
            <Group title="Artikel">{articles.map((a) => <Row onPick={close} key={`a-${a.id}`} href={a.link} title={a.title} image={a.image ?? null} meta={a.author_name} />)}</Group>
          )}
          {query && !loading && total === 0 && (
            <div className="px-6 py-12 text-center">
              <p className="font-serif text-lg font-semibold text-ink">Tidak ada hasil untuk “{query}”</p>
              <p className="mt-1 text-sm text-ink-3">Coba kata kunci yang lebih umum, misalnya “dosen” atau “AI”. Salah ketik kecil tetap kami kenali.</p>
            </div>
          )}
        </div>

        {query && (
          <div className="flex items-center justify-between border-t border-line bg-sunken/60 px-4 py-2.5 text-[12px] text-ink-3">
            <span className="inline-flex items-center gap-1.5"><CornerDownLeft size={13} /> Enter untuk mencari di semua event</span>
            <span className={cx(!total && 'hidden')}>{total} hasil</span>
          </div>
        )}
      </div>
    </div>
  );
}
