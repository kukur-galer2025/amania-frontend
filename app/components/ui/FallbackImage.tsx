"use client";

import React, { useCallback, useState } from 'react';

type Status = 'pending' | 'ok' | 'fail';

/**
 * <img> dengan cadangan: `fallback` tampil selama gambar belum termuat dan
 * menetap bila src kosong / gagal. Gambar dipasang tak terlihat sampai `load`,
 * jadi tidak ada kotak kosong saat menunggu (termasuk gambar lazy).
 */
export default function FallbackImage({
  src,
  fallback,
  className,
  onLoad,
  onError,
  ...props
}: Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string | null; fallback: React.ReactNode }) {
  const [state, setState] = useState<{ src?: string | null; status: Status }>({ src, status: 'pending' });
  const status: Status = state.src === src ? state.status : 'pending';
  const set = useCallback((s: Status) => setState({ src, status: s }), [src]);

  // Gambar yang sudah selesai (berhasil/gagal) sebelum React memasang handler.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete) set(img.naturalWidth > 0 ? 'ok' : 'fail');
  }, [set]);

  if (!src) return <>{fallback}</>;
  return (
    <>
      {status !== 'ok' && fallback}
      {status !== 'fail' && (
        // eslint-disable-next-line jsx-a11y/alt-text
        <img
          ref={ref}
          src={src}
          onLoad={(e) => { set('ok'); onLoad?.(e); }}
          onError={(e) => { set('fail'); onError?.(e); }}
          className={status === 'ok' ? className : `${className ?? ''} pointer-events-none absolute inset-0 opacity-0`}
          {...props}
        />
      )}
    </>
  );
}
