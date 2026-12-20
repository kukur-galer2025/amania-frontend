import React from 'react';
import Link from 'next/link';
import { Container, PageHeader } from './primitives';

export type LegalSection = { title: string; body?: React.ReactNode; items?: string[] };

const idOf = (i: number) => `pasal-${i + 1}`;

/** Halaman dokumen (kebijakan, syarat) dengan daftar isi yang menempel. */
export default function LegalDoc({ eyebrow, title, lead, sections, related }: {
  eyebrow: string;
  title: string;
  lead: string;
  sections: LegalSection[];
  related: { href: string; label: string };
}) {
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} lead={lead} crumbs={[{ label: eyebrow }]} />
      <Container className="grid grid-cols-1 gap-10 py-12 md:py-16 lg:grid-cols-12 lg:gap-14">
        <aside className="lg:col-span-4">
          <nav aria-label="Daftar isi" className="rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ink-3">Daftar isi</p>
            <ol className="mt-3 space-y-1">
              {sections.map((s, i) => (
                <li key={s.title}>
                  <a href={`#${idOf(i)}`} className="flex gap-3 rounded-lg px-2 py-1.5 text-[14px] text-ink-2 hover:bg-sunken hover:text-ink">
                    <span className="w-5 shrink-0 font-serif font-semibold tabular-nums text-accent">{i + 1}</span>{s.title}
                  </a>
                </li>
              ))}
            </ol>
            <Link href={related.href} className="mt-4 block border-t border-line pt-4 text-[13.5px] font-medium text-ink-2 hover:text-ink">{related.label} →</Link>
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-8">
          {sections.map((s, i) => (
            <section key={s.title} id={idOf(i)} className="scroll-mt-[calc(var(--header-h)+1.5rem)] border-b border-line py-8 first:pt-0 last:border-0">
              <h2 className="flex gap-4 font-serif text-2xl font-semibold text-ink">
                <span className="text-accent tabular-nums">{String(i + 1).padStart(2, '0')}</span>{s.title}
              </h2>
              <div className="mt-4 space-y-4 pl-0 text-[16px] leading-relaxed text-ink-2 sm:pl-12">
                {s.body && <p>{s.body}</p>}
                {s.items && (
                  <ul className="space-y-2.5">
                    {s.items.map((it) => (
                      <li key={it} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />{it}</li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
