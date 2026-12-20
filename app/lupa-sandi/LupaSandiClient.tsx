"use client";

import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import AuthShell from '@/app/components/AuthShell';

const WA_NUMBER = '628985477864';
const WA_TEXT = encodeURIComponent('Halo Admin Amania, saya lupa kata sandi akun saya. Mohon bantuannya untuk melakukan reset password.\n\nEmail akun: ');

const STEPS = [
  'Kirim pesan ke admin lewat tombol di bawah, sertakan email akun Anda.',
  'Admin memverifikasi kepemilikan akun.',
  'Admin membantu mengatur ulang kata sandi, lalu Anda bisa masuk kembali.',
];

export default function LupaSandiClient() {
  return (
    <AuthShell kicker="Pemulihan akun" title="Lupa kata sandi?" description="Demi keamanan akun, pemulihan kata sandi dibantu langsung oleh tim admin Amania." switchText="Sudah ingat?" switchHref="/login" switchLabel="Masuk">
      <ol className="space-y-4">
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-4">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line-strong font-serif text-[15px] font-semibold text-ink">{i + 1}</span>
            <span className="pt-1 text-[15px] leading-relaxed text-ink-2">{s}</span>
          </li>
        ))}
      </ol>
      <a href={`https://wa.me/${WA_NUMBER}?text=${WA_TEXT}`} target="_blank" rel="noopener noreferrer" className="mt-9 flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] text-[15px] font-semibold text-white transition-colors hover:bg-[#1ebe5b]">
        <MessageCircle size={19} />Hubungi admin via WhatsApp
      </a>
      <p className="mt-8 text-center text-[13.5px] text-ink-3">Ingat kata sandinya? <Link href="/login" className="font-semibold text-ink hover:underline">Kembali masuk</Link></p>
    </AuthShell>
  );
}
