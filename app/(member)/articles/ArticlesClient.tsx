"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AdSlot from '@/app/components/ads/AdSlot';
import { Newspaper } from 'lucide-react';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import { ArticleCard, type ArticleLike } from '@/app/components/ui/cards';
import { Button, Chips, Container, EmptyState, PageHeader, SearchField, Skeleton } from '@/app/components/ui/primitives';
import { cleanTags, fuzzyScore, stripHtml } from '@/app/components/ui/format';

type Article = ArticleLike & { id: number; tags?: string[] | null };
const PAGE = 8;

export default function ArticlesClient() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [tag, setTag] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);

  // Topik dari tautan di halaman baca (/articles/?topik=...)
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('topik');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (t) setTag(t);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch('/articles');
        const json = await res.json();
        if (cancelled) return;
        if (res.ok && json.success) {
          const list: Article[] = Array.isArray(json.data) ? json.data : json.data?.data || [];
          setArticles(list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()));
          setStatus('ok');
        } else setStatus('error');
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [reload]);

  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) { const n = a.category?.name || 'Umum'; m.set(n, (m.get(n) || 0) + 1); }
    return [{ value: 'all', label: 'Semua', count: articles.length }, ...[...m].map(([n, c]) => ({ value: n, label: n, count: c }))];
  }, [articles]);

  const tags = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of articles) for (const t of cleanTags(a.tags)) m.set(t, (m.get(t) || 0) + 1);
    const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t]) => t);
    // Topik yang sedang dipilih (mis. dari tautan halaman baca) selalu tampil.
    return tag && !top.includes(tag) && m.has(tag) ? [tag, ...top.slice(0, 13)] : top;
  }, [articles, tag]);

  const filtered = useMemo(() => {
    const q = search.trim();
    // Tahan salah ketik; hasil pencarian diurutkan menurut relevansi.
    const relevance = new Map<Article, number>();
    const list = articles.filter((a) => {
      if (category !== 'all' && (a.category?.name || 'Umum') !== category) return false;
      if (tag && !cleanTags(a.tags).includes(tag)) return false;
      if (q) {
        const score = fuzzyScore(q, [[a.title, 3], [cleanTags(a.tags).join(' '), 2], [a.category?.name, 2], [stripHtml(a.content, 800), 0.6]]);
        if (!score) return false;
        relevance.set(a, score);
      }
      return true;
    });
    return q ? list.sort((x, y) => (relevance.get(y) || 0) - (relevance.get(x) || 0)) : list;
  }, [articles, search, category, tag]);

  const filtering = !!search.trim() || category !== 'all' || !!tag;
  const [lead, ...rest] = filtered;
  const shown = filtering ? filtered.slice(0, visible) : rest.slice(0, visible);
  const total = filtering ? filtered.length : rest.length;
  const reset = () => { setSearch(''); setCategory('all'); setTag(null); setVisible(PAGE); };

  return (
    <>
      <PageHeader
        eyebrow="Artikel"
        title="Catatan, wawasan, dan panduan karier."
        lead="Tulisan ringkas dari tim Amania tentang teknologi, pengembangan diri, dan dunia akademik — dibuat untuk dibaca sambil ngopi."
        crumbs={[{ label: 'Artikel' }]}
      />

      <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur">
        <Container className="flex flex-col gap-3 py-3 md:flex-row md:items-center">
          <Chips items={categories} value={category} onChange={(v) => { setCategory(v); setVisible(PAGE); }} className="min-w-0 flex-1" />
          <SearchField value={search} onChange={(v) => { setSearch(v); setVisible(PAGE); }} placeholder="Cari artikel atau topik…" className="md:w-72" />
        </Container>
      </div>

      <Container className="py-10 md:py-14">
        {status === 'loading' ? (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8"><Skeleton className="aspect-[16/9] w-full rounded-xl" /><Skeleton className="h-4 w-32" /><Skeleton className="h-9 w-4/5" /><Skeleton className="h-4 w-full" /></div>
            <div className="space-y-4 lg:col-span-4"><Skeleton className="h-6 w-40" /><Skeleton className="h-24 w-full" /></div>
          </div>
        ) : status === 'error' ? (
          <LoadError title="Artikel belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={Newspaper} title={articles.length ? 'Artikel tidak ditemukan' : 'Belum ada artikel'} description={articles.length ? 'Coba kata kunci, kategori, atau topik lain.' : 'Tulisan pertama sedang disiapkan.'} action={filtering ? <Button variant="outline" onClick={reset}>Hapus filter</Button> : undefined} />
        ) : (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="min-w-0 lg:col-span-8">
              {!filtering && lead && <ArticleCard article={lead} variant="feature" priority />}

              {shown.length > 0 && (
                <div className={!filtering && lead ? 'mt-12 border-t border-line pt-10' : ''}>
                  {!filtering && <p className="mb-8 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Tulisan lainnya</p>}
                  {filtering && <p className="mb-8 text-sm text-ink-3">{filtered.length} artikel{tag ? ` dengan topik “${tag}”` : ''}</p>}
                  <div className="space-y-10">
                    {shown.map((a) => <ArticleCard key={a.id} article={a} variant="row" />)}
                  </div>
                </div>
              )}

              {total > visible && (
                <div className="mt-12 text-center"><Button variant="outline" onClick={() => setVisible((v) => v + PAGE)}>Muat lebih banyak</Button></div>
              )}
            </div>

            <aside className="space-y-10 lg:col-span-4">
              <AdSlot slot="artikel_daftar" className="mx-auto max-w-sm lg:max-w-none" />
              {tags.length > 0 && (
                <div>
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Topik populer</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {tags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => { setTag(tag === t ? null : t); setVisible(PAGE); }}
                        aria-pressed={tag === t}
                        className={tag === t
                          ? 'rounded-full border border-ink bg-ink px-3 py-1.5 text-[13px] font-medium text-paper'
                          : 'rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] text-ink-2 hover:border-line-strong hover:text-ink'}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="rounded-2xl bg-navy p-6 text-on-navy">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-amber-300">Belajar lebih dalam</p>
                <p className="mt-3 font-serif text-xl font-semibold leading-snug text-white">Ikuti webinar bersama praktisi dan akademisi.</p>
                <p className="mt-2 text-[14px] leading-relaxed text-white/70">Gratis untuk sesi umum, sertifikat tersedia di kelas premium.</p>
                <Link href="/events" className="mt-5 inline-flex h-10 items-center rounded-full bg-amber-400 px-5 text-sm font-semibold text-navy hover:bg-amber-300">Lihat jadwal event</Link>
              </div>
            </aside>
          </div>
        )}
      </Container>
    </>
  );
}
