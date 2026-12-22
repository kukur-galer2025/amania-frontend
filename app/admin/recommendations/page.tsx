"use client";

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BellRing, Eye, Loader2, Package, RefreshCw, Sparkles, TrendingUp, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiFetch } from '@/app/utils/api';

type Item = { key: string; type: string; type_label?: string; title: string; link?: string; price?: number };
type Rule = { from: Item; to: Item; co_count: number; support: number; confidence: number; lift: number };
type Bundle = { items: Item[]; buyers: number; support: number; total_price: number; suggested_price: number };
type Pop = Item & { score: number; acquisitions_30d: number; views_30d: number; is_trending: boolean };
type Overview = {
  stats: {
    buyers: number; multi_item_buyers: number; rules: number; rules_saved: number; computed_at: string | null;
    views_30d: number; reminders_30d: number; reminder_opt_out: number;
  };
  rules: Rule[];
  bundles: Bundle[];
  popularity: Pop[];
};

type Tab = 'rules' | 'bundles' | 'popularity';

const rp = (n?: number) => (Number(n || 0) > 0 ? `Rp${Number(n).toLocaleString('id-ID')}` : 'Gratis');
const pct = (n: number) => `${Math.round(n * 100)}%`;

const TYPE_TONE: Record<string, string> = {
  eproduct: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  course: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  event: 'bg-amber-50 text-amber-700 border-amber-100',
  article: 'bg-slate-100 text-slate-600 border-slate-200',
};

function ItemTag({ item }: { item: Item }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${TYPE_TONE[item.type] || TYPE_TONE.article}`}>{item.type_label || item.type}</span>
      {item.link ? (
        <Link href={item.link} target="_blank" className="truncate font-semibold text-slate-800 hover:text-indigo-600 hover:underline">{item.title}</Link>
      ) : <span className="truncate font-semibold text-slate-500">{item.title}</span>}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, note, tone }: { icon: React.ElementType; label: string; value: React.ReactNode; note?: string; tone: string }) {
  return (
    <div className="flex min-w-[210px] flex-1 shrink-0 snap-start items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:min-w-0 md:rounded-2xl md:p-5">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${tone}`}><Icon size={19} /></div>
      <div className="min-w-0">
        <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 md:text-xs">{label}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
        {note && <p className="truncate text-[11px] text-slate-500">{note}</p>}
      </div>
    </div>
  );
}

export default function AdminRecommendationsPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [rebuilding, setRebuilding] = useState(false);
  const [tab, setTab] = useState<Tab>('rules');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/admin/recommendations');
      const json = await res.json();
      if (res.ok && json.success) setData(json.data);
      else toast.error(json.message || 'Gagal memuat data rekomendasi.');
    } catch {
      toast.error('Koneksi bermasalah.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const rebuild = async () => {
    setRebuilding(true);
    const tid = toast.loading('Menghitung ulang pola pembelian & popularitas…');
    try {
      const res = await apiFetch('/admin/recommendations/rebuild', { method: 'POST' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) { toast.success('Rekomendasi diperbarui.', { id: tid }); load(); }
      else toast.error(json.message || 'Gagal menghitung ulang.', { id: tid });
    } catch {
      toast.error('Koneksi bermasalah.', { id: tid });
    } finally {
      setRebuilding(false);
    }
  };

  const s = data?.stats;
  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: 'rules', label: 'Sering dibeli bersama', count: data?.rules.length },
    { value: 'bundles', label: 'Usulan paket bundling', count: data?.bundles.length },
    { value: 'popularity', label: 'Peringkat popularitas', count: data?.popularity.length },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 md:py-8 lg:px-8">
      <div className="mb-6 mt-2 flex flex-col gap-4 md:mb-8 md:mt-0 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
            <Sparkles className="text-indigo-600" size={22} /> Rekomendasi & Bundling
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-500 md:text-sm">
            Pola pembelian dihitung dengan algoritma <b>Apriori</b> dari riwayat transaksi lunas, lalu dipakai untuk bagian
            “Sering dibeli bersama” di halaman produk, kursus, webinar, dan keranjang. Diperbarui otomatis setiap jam.
          </p>
        </div>
        <button
          type="button"
          onClick={rebuild}
          disabled={rebuilding}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
        >
          {rebuilding ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Hitung ulang sekarang
        </button>
      </div>

      <div className="mb-6 flex snap-x gap-4 overflow-x-auto pb-4 custom-scrollbar md:mb-8 md:grid md:grid-cols-4 md:pb-0">
        <StatCard icon={Users} label="Pembeli dianalisis" value={s ? s.buyers : '–'} note={s ? `${s.multi_item_buyers} membeli ≥ 2 item` : undefined} tone="border-indigo-100 bg-indigo-50 text-indigo-600" />
        <StatCard icon={Package} label="Aturan asosiasi" value={s ? s.rules_saved : '–'} note={s?.computed_at ? `Dihitung ${new Date(s.computed_at.replace(' ', 'T')).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Belum pernah dihitung'} tone="border-amber-100 bg-amber-50 text-amber-600" />
        <StatCard icon={Eye} label="Kunjungan 30 hari" value={s ? s.views_30d.toLocaleString('id-ID') : '–'} note="Halaman detail, tanpa bot" tone="border-sky-100 bg-sky-50 text-sky-600" />
        <StatCard icon={BellRing} label="Pengingat kursus 30 hari" value={s ? s.reminders_30d : '–'} note={s ? `${s.reminder_opt_out} peserta berhenti berlangganan` : undefined} tone="border-emerald-100 bg-emerald-50 text-emerald-600" />
      </div>

      {s && s.multi_item_buyers < 5 && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-800">
          Data pembelian masih sedikit, jadi pola “sering dibeli bersama” belum banyak terbentuk. Sementara itu, halaman produk
          memakai <b>kemiripan topik</b> dan <b>popularitas</b> sebagai rekomendasi. Pola akan muncul otomatis begitu ada minimal
          2 pembeli yang mengambil kombinasi item yang sama.
        </div>
      )}

      <div className="mb-5 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 custom-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${tab === t.value ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {t.label}{typeof t.count === 'number' && <span className="ml-1.5 opacity-60">{t.count}</span>}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-400"><Loader2 className="animate-spin" /></div>
      ) : !data ? null : tab === 'rules' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-3 text-[12px] leading-relaxed text-slate-500">
            <b>Confidence</b>: dari pembeli item kiri, berapa persen juga memiliki item kanan. <b>Lift</b> &gt; 1 berarti keduanya
            lebih sering bersama daripada kebetulan (makin besar makin kuat).
          </div>
          {data.rules.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-slate-500">Belum ada pola. Tunggu transaksi bertambah, lalu tekan “Hitung ulang sekarang”.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr><th className="px-5 py-3">Jika membeli</th><th className="px-2 py-3" /><th className="px-5 py-3">Juga membeli</th><th className="px-4 py-3 text-right">Pembeli</th><th className="px-4 py-3 text-right">Confidence</th><th className="px-5 py-3 text-right">Lift</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.rules.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/70">
                      <td className="max-w-[280px] px-5 py-3"><ItemTag item={r.from} /></td>
                      <td className="px-2 py-3 text-slate-300"><ArrowRight size={16} /></td>
                      <td className="max-w-[280px] px-5 py-3"><ItemTag item={r.to} /></td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700">{r.co_count}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-2">
                          <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 sm:inline-block"><span className="block h-full rounded-full bg-indigo-500" style={{ width: pct(r.confidence) }} /></span>
                          <span className="font-semibold text-slate-800">{pct(r.confidence)}</span>
                        </span>
                      </td>
                      <td className={`px-5 py-3 text-right font-bold ${r.lift >= 1.2 ? 'text-emerald-600' : 'text-slate-600'}`}>{r.lift.toFixed(2)}×</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'bundles' ? (
        data.bundles.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Belum ada kombinasi yang cukup sering dibeli bersama untuk dijadikan paket.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.bundles.map((b, i) => (
              <div key={i} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">Paket {b.items.length} item</span>
                  <span className="text-[12px] text-slate-500">{b.buyers} pembeli · support {pct(b.support)}</span>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  {b.items.map((it) => <li key={it.key} className="flex min-w-0 items-center justify-between gap-3"><ItemTag item={it} /><span className="shrink-0 text-slate-500">{rp(it.price)}</span></li>)}
                </ul>
                <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-4 mt-4">
                  <div>
                    <p className="text-[11px] text-slate-400">Total satuan</p>
                    <p className="text-sm font-semibold text-slate-500 line-through">{rp(b.total_price)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-400">Usulan harga paket (−20%)</p>
                    <p className="text-lg font-bold text-emerald-600">{rp(b.suggested_price)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-3 text-[12px] leading-relaxed text-slate-500">
            Skor = pembelian/pendaftaran, keranjang, ulasan, dan kunjungan, dengan <b>peluruhan waktu</b> (bobot setengah setiap 14 hari)
            ditambah dorongan untuk konten baru. Tiga teratas per jenis yang punya aktivitas nyata diberi label “Populer”.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr><th className="px-5 py-3">#</th><th className="px-5 py-3">Item</th><th className="px-4 py-3 text-right">Beli/daftar 30 hr</th><th className="px-4 py-3 text-right">Kunjungan 30 hr</th><th className="px-5 py-3 text-right">Skor</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.popularity.map((p, i) => (
                  <tr key={p.key} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 text-slate-400">{i + 1}</td>
                    <td className="max-w-[360px] px-5 py-3">
                      <span className="flex min-w-0 items-center gap-2"><ItemTag item={p} />{p.is_trending && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700"><TrendingUp size={11} /> Populer</span>}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">{p.acquisitions_30d}</td>
                    <td className="px-4 py-3 text-right text-slate-700">{p.views_30d}</td>
                    <td className="px-5 py-3 text-right font-bold text-slate-900">{p.score.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
