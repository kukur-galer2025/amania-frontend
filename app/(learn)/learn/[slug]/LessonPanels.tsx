"use client";

/* eslint-disable @typescript-eslint/no-explicit-any -- komponen markdown menerima props bebas */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, Bot, CornerDownRight, Loader2, MessageSquare, Mic, RotateCcw, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

import { apiFetch } from '@/app/utils/api';
import { safeStorage } from '@/app/utils/safeStorage';
import { avatarFallback, avatarUrl, cx, timeAgo } from '@/app/components/ui/format';

/* ------------------------------ Konfirmasi ------------------------------ */

export function ConfirmDialog({ open, title, message, confirmLabel, onCancel, onConfirm }: { open: boolean; title: string; message: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-navy/50 p-4 backdrop-blur-sm sm:items-center" onClick={onCancel}>
      <div role="alertdialog" aria-modal className="w-full max-w-sm rounded-2xl bg-surface p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <p className="font-serif text-xl font-semibold text-ink">{title}</p>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-2">{message}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="h-10 rounded-xl px-4 text-sm font-medium text-ink-2 hover:bg-sunken">Batal</button>
          <button type="button" onClick={onConfirm} className="h-10 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------- Diskusi -------------------------------- */

type Comment = { id: number; body: string; created_at: string; user_id?: number; user?: { id?: number; name?: string; avatar?: string | null; role?: string }; replies?: Comment[] };

export function useLessonComments(lessonId: number | null) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loadedFor, setLoadedFor] = useState<number | null>(null);

  const fetchFor = useCallback(async (id: number) => {
    try {
      const res = await apiFetch(`/courses/lessons/${id}/comments`);
      const json = await res.json();
      return res.ok && json.success ? (json.data as Comment[]) || [] : null;
    } catch {
      return null; // diskusi bersifat pelengkap; abaikan kegagalan
    }
  }, []);

  useEffect(() => {
    if (!lessonId) return;
    let cancelled = false;
    fetchFor(lessonId).then((data) => { if (!cancelled) { setComments(data || []); setLoadedFor(lessonId); } });
    return () => { cancelled = true; };
  }, [lessonId, fetchFor]);

  const refresh = useCallback(() => {
    if (lessonId) fetchFor(lessonId).then((data) => { if (data) setComments(data); });
  }, [lessonId, fetchFor]);

  const total = comments.reduce((n, c) => n + 1 + (c.replies?.length || 0), 0);
  return { comments: loadedFor === lessonId ? comments : [], total: loadedFor === lessonId ? total : 0, refresh };
}

const isStaff = (role?: string) => role === 'superadmin' || role === 'creator';

function CommentItem({ c, reply, canDelete, onReply, onDelete }: { c: Comment; reply?: boolean; canDelete: boolean; onReply: () => void; onDelete: () => void }) {
return (
  <div className="flex gap-3.5">
    <img src={avatarUrl({ name: c.user?.name, avatar: c.user?.avatar })} onError={avatarFallback(c.user?.name)} alt="" className={cx('shrink-0 rounded-full object-cover', reply ? 'h-8 w-8' : 'h-10 w-10')} />
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className="font-semibold text-ink">{c.user?.name || 'Peserta'}</span>
        {isStaff(c.user?.role) && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">Instruktur</span>}
        <span className="text-[12.5px] text-ink-3">{timeAgo(c.created_at)}</span>
      </p>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-ink-2">{c.body}</p>
      <p className="mt-2 flex gap-4 text-[13px] font-medium">
        {!reply && <button type="button" onClick={onReply} className="text-ink-3 hover:text-ink">Balas</button>}
        {canDelete && <button type="button" onClick={onDelete} className="text-ink-3 hover:text-rose-600">Hapus</button>}
      </p>
    </div>
  </div>
);
}

export function DiscussionPanel({ lessonId, comments, refresh }: { lessonId: number; comments: Comment[]; refresh: () => void }) {
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [sending, setSending] = useState(false);
  const [toDelete, setToDelete] = useState<number | null>(null);
  const [me] = useState<{ id?: number; role?: string }>(() => { try { return JSON.parse(safeStorage.getItem('user') || '{}'); } catch { return {}; } });

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await apiFetch(`/courses/lessons/${lessonId}/comments`, { method: 'POST', body: JSON.stringify({ body: text, parent_id: replyTo?.id ?? null }) });
      const json = await res.json();
      if (res.ok && json.success) { setText(''); setReplyTo(null); refresh(); }
      else toast.error(json.message || 'Gagal mengirim komentar.');
    } catch {
      toast.error('Gagal mengirim komentar.');
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: number) => {
    setToDelete(null);
    try {
      const res = await apiFetch(`/courses/lessons/comments/${id}`, { method: 'DELETE' });
      if (res.ok) { refresh(); toast.success('Komentar dihapus.'); } else toast.error('Komentar tidak dapat dihapus.');
    } catch {
      toast.error('Gagal menghapus komentar.');
    }
  };

  const canDelete = (c: Comment) => isStaff(me.role) || (!!me.id && (c.user_id ?? c.user?.id) === me.id);

  return (
    <div>
      <form onSubmit={send} className="rounded-2xl border border-line bg-surface focus-within:border-accent">
        {replyTo && (
          <p className="flex items-center justify-between gap-2 border-b border-line px-4 py-2 text-[13px] text-ink-3">
            <span className="flex min-w-0 items-center gap-1.5"><CornerDownRight size={14} />Membalas <b className="truncate font-semibold text-ink">{replyTo.user?.name}</b></span>
            <button type="button" onClick={() => setReplyTo(null)} aria-label="Batal membalas" className="hover:text-ink"><X size={15} /></button>
          </p>
        )}
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Tulis pertanyaan atau tanggapan tentang materi ini…" className="block w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] text-ink outline-none placeholder:text-ink-3" />
        <div className="flex justify-end px-3 pb-3">
          <button type="submit" disabled={!text.trim() || sending} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-ink px-4 text-[13px] font-semibold text-paper hover:bg-ink/90 disabled:opacity-50">
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}Kirim
          </button>
        </div>
      </form>

      {comments.length === 0 ? (
        <div className="py-14 text-center">
          <MessageSquare size={28} className="mx-auto text-ink-3" />
          <p className="mt-3 font-medium text-ink">Belum ada diskusi</p>
          <p className="mt-1 text-sm text-ink-3">Jadilah yang pertama bertanya tentang materi ini.</p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line">
          {comments.map((c) => (
            <li key={c.id} className="py-6 first:pt-0">
              <CommentItem c={c} canDelete={canDelete(c)} onReply={() => setReplyTo(c)} onDelete={() => setToDelete(c.id)} />
              {!!c.replies?.length && (
                <ul className="ml-[3.4rem] mt-5 space-y-5 border-l border-line pl-5">
                  {c.replies.map((r) => <li key={r.id}><CommentItem c={r} reply canDelete={canDelete(r)} onReply={() => setReplyTo(c)} onDelete={() => setToDelete(r.id)} /></li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog open={toDelete !== null} title="Hapus komentar?" message="Komentar beserta balasannya akan dihapus permanen." confirmLabel="Hapus" onCancel={() => setToDelete(null)} onConfirm={() => toDelete && remove(toDelete)} />
    </div>
  );
}

/* ------------------------------ AI Mentor ------------------------------- */

type Msg = { role: 'user' | 'ai'; content: string };

export function useLessonMentor(lessonId: number | null) {
  const [history, setHistory] = useState<Msg[]>([]);
  const [thinking, setThinking] = useState(false);
  const [streaming, setStreaming] = useState(false);

  useEffect(() => {
    if (!lessonId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/courses/lessons/${lessonId}/mentor-chats`);
        const json = await res.json();
        if (!cancelled) setHistory(res.ok && json.success ? (json.data || []).map((c: any) => ({ role: c.role === 'model' ? 'ai' : 'user', content: c.content })) : []);
      } catch {
        if (!cancelled) setHistory([]);
      }
    })();
    return () => { cancelled = true; };
  }, [lessonId]);

  const send = useCallback(async (text: string) => {
    if (!lessonId || !text.trim() || thinking || streaming) return;
    setHistory((h) => [...h, { role: 'user', content: text }]);
    setThinking(true);
    try {
      const res = await apiFetch(`/courses/lessons/${lessonId}/mentor`, { method: 'POST', body: JSON.stringify({ question: text }) });
      if (!res.ok || !res.body) throw new Error('network');
      setHistory((h) => [...h, { role: 'ai', content: '' }]);
      setThinking(false);
      setStreaming(true);
      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      while (!done) {
        const r = await reader.read();
        done = r.done;
        if (!r.value) continue;
        for (const line of decoder.decode(r.value, { stream: true }).split('\n')) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') { done = true; break; }
          try {
            const chunk = JSON.parse(data).chunk;
            if (chunk) setHistory((h) => { const n = [...h]; const last = n[n.length - 1]; if (last?.role === 'ai') n[n.length - 1] = { ...last, content: last.content + chunk }; return n; });
          } catch { /* potongan data tidak lengkap */ }
        }
      }
    } catch {
      toast.error('Gagal menghubungi AI Mentor.');
      setHistory((h) => {
        const last = h[h.length - 1];
        const msg = 'Maaf, AI Mentor sedang tidak dapat dihubungi. Coba lagi sebentar lagi.';
        return last?.role === 'ai' && !last.content ? [...h.slice(0, -1), { role: 'ai', content: msg }] : [...h, { role: 'ai', content: msg }];
      });
    } finally {
      setThinking(false);
      setStreaming(false);
    }
  }, [lessonId, thinking, streaming]);

  const clear = useCallback(async () => {
    if (!lessonId) return;
    try {
      const res = await apiFetch(`/courses/lessons/${lessonId}/mentor-chats`, { method: 'DELETE' });
      if (res.ok) { setHistory([]); toast.success('Percakapan dimulai ulang.'); }
    } catch {
      toast.error('Gagal mereset percakapan.');
    }
  }, [lessonId]);

  return { history, thinking, busy: thinking || streaming, send, clear };
}

const mdComponents = {
  code({ inline, className, children, ...props }: any) {
    delete props.node;
    const match = /language-(\w+)/.exec(className || '');
    return !inline && match ? (
      <SyntaxHighlighter {...props} style={vscDarkPlus} language={match[1]} PreTag="div" customStyle={{ margin: 0, padding: '1rem', fontSize: '12.5px', borderRadius: '0.75rem', background: '#0b1226' }}>
        {String(children).replace(/\n$/, '')}
      </SyntaxHighlighter>
    ) : (
      <code {...props} className="rounded bg-sunken px-1.5 py-0.5 text-[0.85em] text-ink">{children}</code>
    );
  },
};

const STARTERS = ['Jelaskan inti materi ini dengan bahasa sederhana', 'Beri contoh penerapan materi ini', 'Apa istilah penting di materi ini?'];

export function MentorPanel({ mentor }: { mentor: ReturnType<typeof useLessonMentor> }) {
  const { history, thinking, busy, send, clear } = mentor;
  const [q, setQ] = useState('');
  const [listening, setListening] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<any>(null);

  useEffect(() => {
    const el = boxRef.current;
    if (el && atBottom) el.scrollTop = el.scrollHeight;
  }, [history, thinking, atBottom]);

  const submit = (e?: React.FormEvent) => { e?.preventDefault(); if (!q.trim()) return; send(q); setQ(''); setAtBottom(true); };

  const toggleMic = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { toast.error('Browser Anda belum mendukung input suara.'); return; }
    if (listening) { recRef.current?.stop(); setListening(false); return; }
    const rec = new SR();
    rec.lang = 'id-ID'; rec.continuous = false; rec.interimResults = true;
    rec.onstart = () => setListening(true);
    rec.onresult = (ev: any) => {
      let fin = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) fin += ev.results[i][0].transcript;
      if (fin) setQ((p) => p + (p ? ' ' : '') + fin);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <p className="flex items-center gap-2.5 text-sm font-semibold text-ink"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-amber-300"><Bot size={16} /></span>AI Mentor<span className="hidden font-normal text-ink-3 sm:inline">· menjawab berdasarkan materi ini</span></p>
        {history.length > 0 && <button type="button" onClick={() => setConfirmClear(true)} className="inline-flex items-center gap-1.5 text-[13px] text-ink-3 hover:text-ink"><RotateCcw size={13} />Mulai ulang</button>}
      </div>

      <div className="relative">
        <div ref={boxRef} onScroll={(e) => { const el = e.currentTarget; setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 60); }} className="h-[26rem] space-y-5 overflow-y-auto px-5 py-6 sm:h-[30rem]">
          {history.length === 0 && !thinking ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-serif text-xl font-semibold text-ink">Ada yang belum jelas?</p>
              <p className="mt-1.5 max-w-sm text-sm text-ink-3">Tanyakan apa saja tentang materi ini. Coba salah satu pertanyaan berikut:</p>
              <div className="mt-5 flex max-w-md flex-wrap justify-center gap-2">
                {STARTERS.map((s) => <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line-strong px-3.5 py-1.5 text-[13px] text-ink-2 hover:border-ink/40 hover:text-ink">{s}</button>)}
              </div>
            </div>
          ) : history.map((m, i) => {
            if (m.role === 'user') return <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[14.5px] text-paper">{m.content}</p></div>;
            const [main, sug = ''] = m.content.split('|||');
            const suggestions = sug.split('|').map((s) => s.trim()).filter(Boolean);
            return (
              <div key={i} className="flex gap-3">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-amber-300"><Bot size={14} /></span>
                <div className="min-w-0 max-w-[90%]">
                  <div className="prose-amn prose-sm max-w-none break-words text-[14.5px]"><ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{main}</ReactMarkdown></div>
                  {suggestions.length > 0 && !busy && i === history.length - 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {suggestions.map((s) => <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-line-strong px-3 py-1.5 text-left text-[12.5px] text-ink-2 hover:border-ink/40 hover:text-ink">{s}</button>)}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {thinking && <p className="flex items-center gap-2 pl-10 text-sm text-ink-3"><Loader2 size={14} className="animate-spin" />Menyusun jawaban…</p>}
        </div>
        {!atBottom && (
          <button type="button" onClick={() => { const el = boxRef.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); }} aria-label="Ke pesan terbaru" className="absolute bottom-3 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-md"><ArrowDown size={16} /></button>
        )}
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-line p-3">
        <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={1} placeholder="Tanyakan tentang materi ini…"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl bg-sunken px-4 py-3 text-[15px] text-ink outline-none placeholder:text-ink-3" />
        <button type="button" onClick={toggleMic} aria-label={listening ? 'Hentikan input suara' : 'Input suara'} className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', listening ? 'animate-pulse bg-rose-600 text-white' : 'text-ink-3 hover:bg-sunken hover:text-ink')}><Mic size={18} /></button>
        <button type="submit" disabled={!q.trim() || busy} aria-label="Kirim" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink text-paper disabled:opacity-40"><Send size={17} /></button>
      </form>

      <ConfirmDialog open={confirmClear} title="Mulai percakapan baru?" message="Riwayat percakapan dengan AI Mentor untuk materi ini akan dihapus." confirmLabel="Hapus riwayat" onCancel={() => setConfirmClear(false)} onConfirm={() => { setConfirmClear(false); clear(); }} />
    </div>
  );
}
