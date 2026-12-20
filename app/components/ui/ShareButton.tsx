"use client";

import React from 'react';
import { Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from './primitives';
import { cx } from './format';

/** Bagikan lewat menu bawaan perangkat; bila tidak tersedia, salin tautan. */
export default function ShareButton({ title, text, path, className }: { title: string; text?: string; path?: string; className?: string }) {
  const share = async () => {
    const url = path ? `${window.location.origin}${path}` : window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); return; } catch { /* dibatalkan → salin */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Tautan disalin.');
    } catch {
      toast.error('Gagal menyalin tautan.');
    }
  };
  return (
    <Button variant="outline" size="sm" onClick={share} className={cx("shrink-0", className)}>
      <Share2 size={15} /> Bagikan
    </Button>
  );
}
