"use client";

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AdSlot from '@/app/components/ads/AdSlot';
import { useParams } from 'next/navigation';
import { ArrowLeft, Clock, FileQuestion, Link2 } from 'lucide-react';
import toast from 'react-hot-toast';

import { apiFetch } from '@/app/utils/api';
import { LoadError } from '@/app/components/AuthGate';
import ShareButton from '@/app/components/ui/ShareButton';
import { ArticleCard, Cover, type ArticleLike } from '@/app/components/ui/cards';
import { Breadcrumbs, ButtonLink, Container, EmptyState, Eyebrow, SectionHeader, Skeleton } from '@/app/components/ui/primitives';
import { avatarFallback, avatarUrl, cleanTags, fmtDate, stripHtml } from '@/app/components/ui/format';

type Article = ArticleLike & { id: number; tags?: string[] | null; author?: { name?: string | null; avatar?: string | null } | null };

const slugify = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60);

/** Bersihkan &nbsp; lalu beri id pada setiap <h2>/<h3> untuk daftar isi. */
function prepare(html: string) {
  const toc: { id: string; text: string; level: number }[] = [];
  const used = new Set<string>();
  const body = html
    .replace(/&nbsp;/gi, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (_, lvl: string, attrs: string, inner: string) => {
      const text = stripHtml(inner);
      let id = slugify(text) || `bagian-${toc.length + 1}`;
      while (used.has(id)) id += '-x';
      used.add(id);
      toc.push({ id, text, level: Number(lvl) });
      return `<h${lvl}${attrs.replace(/\sid="[^"]*"/, '')} id="${id}">${inner}</h${lvl}>`;
    });
  return { body, toc };
}

export default function ReadArticleClient() {
  const { slug } = useParams() as { slug: string };
  const [article, setArticle] = useState<Article | null>(null);
  const [others, setOthers] = useState<Article[]>([]);
  const [status, setStatus] = useState<'loading' | 'ok' | 'notfound' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [rA, rAll] = await Promise.all([apiFetch(`/articles/${slug}`), apiFetch('/articles')]);
        const jA = await rA.json().catch(() => null);
        if (cancelled) return;
        if (rA.ok && jA?.success) { setArticle(jA.data); setStatus('ok'); }
        else { setStatus(rA.status === 404 || jA?.success === false ? 'notfound' : 'error'); return; }
        const jAll = await rAll.json().catch(() => null);
        if (!cancelled && jAll?.success) {
          const list: Article[] = Array.isArray(jAll.data) ? jAll.data : jAll.data?.data || [];
          // Urutan dari algoritma (kemiripan topik/kategori + popularitas), lalu artikel terbaru sebagai cadangan.
          let ids: number[] = [];
          try {
            const rr = await apiFetch(`/recommendations?type=article&id=${jA.data.id}&limit=3`);
            const jr = await rr.json();
            if (rr.ok && jr.success) ids = (jr.data || []).map((x: { id: number }) => Number(x.id));
          } catch { /* rekomendasi opsional */ }
          const byId = new Map(list.map((a) => [Number(a.id), a]));
          const picked = ids.map((id) => byId.get(id)).filter((a): a is Article => !!a && a.slug !== slug);
          const rest = list.filter((a) => a.slug !== slug && !picked.includes(a));
          if (!cancelled) setOthers([...picked, ...rest].slice(0, 3));
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    })();
    return () => { cancelled = true; };
  }, [slug, reload]);

  const prepared = useMemo(() => prepare(article?.content || ''), [article]);

  // Progres baca + bagian aktif di daftar isi.
  useEffect(() => {
    if (status !== 'ok') return;
    const body = document.getElementById('isi-artikel');
    const onScroll = () => {
      if (!body) return;
      const r = body.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setProgress(Math.min(1, Math.max(0, -r.top / Math.max(total, 1))));
      let current: string | null = null;
      for (const h of prepared.toc) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top < 160) current = h.id;
      }
      setActiveId(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [status, prepared]);

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(window.location.href); toast.success('Tautan disalin.'); } catch { toast.error('Gagal menyalin tautan.'); }
  };

  if (status === 'loading') {
    return (
      <Container size="narrow" className="py-12">
        <Skeleton className="h-4 w-40" /><Skeleton className="mt-8 h-12 w-full" /><Skeleton className="mt-3 h-12 w-3/4" />
        <Skeleton className="mt-10 aspect-[16/9] w-full rounded-2xl" />
        <div className="mt-10 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}</div>
      </Container>
    );
  }
  if (status === 'error') return <Container className="py-16"><LoadError title="Artikel belum bisa dimuat" onRetry={() => { setStatus('loading'); setReload((n) => n + 1); }} /></Container>;
  if (status === 'notfound' || !article) {
    return <Container className="py-16"><EmptyState icon={FileQuestion} title="Artikel tidak ditemukan" description="Artikel ini mungkin sudah dihapus atau tautannya salah." action={<ButtonLink href="/articles">Kembali ke artikel</ButtonLink>} /></Container>;
  }

  const author = article.author?.name || 'Redaksi Amania';
  const minutes = article.read_time || Math.max(1, Math.round(stripHtml(article.content).split(/\s+/).length / 200));

  return (
    <>
      {/* progres baca */}
      <div className="fixed inset-x-0 top-[var(--header-h)] z-40 h-0.5 bg-transparent" aria-hidden>
        <div className="h-full origin-left bg-accent transition-transform duration-150" style={{ transform: `scaleX(${progress})` }} />
      </div>

      <article>
        <header className="border-b border-line">
          <Container size="narrow" className="pt-8 pb-10 md:pt-12">
            <Breadcrumbs items={[{ label: 'Artikel', href: '/articles' }, { label: article.category?.name || 'Umum' }]} />
            <Eyebrow className="mt-10">{article.category?.name || 'Artikel'}</Eyebrow>
            <h1 className="mt-5 font-serif text-[2.1rem] font-semibold leading-[1.1] text-ink text-balance md:text-[3.1rem]">{article.title}</h1>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={avatarUrl(article.author)} onError={avatarFallback(author)} alt="" className="h-11 w-11 rounded-full object-cover ring-1 ring-line" />
                <div className="text-[14px] leading-tight">
                  <p className="font-semibold text-ink">{author}</p>
                  <p className="mt-1 flex items-center gap-2 text-ink-3">
                    {fmtDate(article.created_at, { day: 'numeric', month: 'long', year: 'numeric' })}
                    <span aria-hidden>·</span>
                    <span className="inline-flex items-center gap-1"><Clock size={13} />{minutes} menit baca</span>
                  </p>
                </div>
              </div>
              <ShareButton title={article.title} path={`/articles/${slug}`} />
            </div>
          </Container>
        </header>

        {article.image && (
          <Container className="mt-10 max-w-5xl">
            <Cover src={article.image} title={article.title} label={article.category?.name || 'Artikel'} ratio="aspect-[16/9]" className="rounded-2xl" titleSize="lg" priority />
          </Container>
        )}

        <Container className="grid gap-10 py-12 lg:grid-cols-[1fr_minmax(0,42rem)_1fr] lg:gap-12 md:py-16">
          {/* daftar isi */}
          <aside className="hidden lg:block">
            {prepared.toc.length > 1 && (
              <nav aria-label="Daftar isi" className="sticky top-[calc(var(--header-h)+2rem)] ml-auto max-w-[15rem]">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Daftar isi</p>
                <ol className="mt-4 space-y-1 border-l border-line">
                  {prepared.toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className={`-ml-px block border-l-2 py-1.5 ${h.level === 3 ? 'pl-7' : 'pl-4'} text-[13.5px] leading-snug transition-colors ${activeId === h.id ? 'border-accent font-medium text-ink' : 'border-transparent text-ink-3 hover:text-ink'}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
          </aside>

          <div className="min-w-0">
            {prepared.toc.length > 1 && (
              <details className="mb-10 rounded-xl border border-line bg-surface px-5 py-4 lg:hidden">
                <summary className="cursor-pointer text-sm font-semibold text-ink">Daftar isi ({prepared.toc.length} bagian)</summary>
                <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] text-ink-2 marker:text-accent">
                  {prepared.toc.map((h) => <li key={h.id}><a href={`#${h.id}`} className="hover:text-ink">{h.text}</a></li>)}
                </ol>
              </details>
            )}

            <div id="isi-artikel" className="prose-amn [&_h2]:scroll-mt-[calc(var(--header-h)+1.5rem)] [&_h3]:scroll-mt-[calc(var(--header-h)+1.5rem)]" dangerouslySetInnerHTML={{ __html: prepared.body }} />

            {cleanTags(article.tags).length > 0 && (
              <div className="mt-12 flex flex-wrap items-center gap-2 border-t border-line pt-8">
                <span className="mr-1 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Topik</span>
                {cleanTags(article.tags).map((t) => (
                  <Link key={t} href={`/articles/?topik=${encodeURIComponent(t)}`} className="rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] text-ink-2 hover:border-line-strong hover:text-ink">{t}</Link>
                ))}
              </div>
            )}

            <AdSlot slot="artikel_baca" className="mt-12 border-t border-line pt-8" />

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-sunken px-6 py-5">
              <p className="text-[15px] text-ink-2">Bermanfaat? Bagikan ke rekan Anda.</p>
              <div className="flex gap-2">
                <button type="button" onClick={copyLink} className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink hover:border-line-strong"><Link2 size={15} />Salin tautan</button>
                <ShareButton title={article.title} path={`/articles/${slug}`} />
              </div>
            </div>

            <Link href="/articles" className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"><ArrowLeft size={16} />Semua artikel</Link>
          </div>
          <div className="hidden lg:block">
            <AdSlot slot="artikel_samping" className="sticky top-[calc(var(--header-h)+1.5rem)]" />
          </div>
        </Container>
      </article>

      {others.length > 0 && (
        <section className="border-t border-line bg-surface py-16">
          <Container>
            <SectionHeader eyebrow="Baca juga" title="Bacaan terkait" href="/articles" />
            <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{others.map((a) => <ArticleCard key={a.id} article={a} />)}</div>
          </Container>
        </section>
      )}
    </>
  );
}
