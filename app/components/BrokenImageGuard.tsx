"use client";

import { useEffect } from 'react';

/**
 * Menyembunyikan <img> yang gagal dimuat (file hilang/404) di seluruh aplikasi,
 * sehingga yang tampil adalah latar placeholder wadahnya, bukan teks alt yang
 * berantakan. Jika gambar yang sama kemudian berhasil dimuat (mis. onError
 * mengganti src ke avatar cadangan), gambar ditampilkan kembali.
 */
export default function BrokenImageGuard() {
  useEffect(() => {
    const hide = (img: HTMLImageElement) => { img.style.visibility = 'hidden'; };
    const show = (img: HTMLImageElement) => { if (img.style.visibility === 'hidden') img.style.visibility = ''; };

    const onError = (e: Event) => {
      if (e.target instanceof HTMLImageElement) hide(e.target);
    };
    const onLoad = (e: Event) => {
      if (e.target instanceof HTMLImageElement) show(e.target);
    };

    // Event error/load pada <img> tidak bubble, jadi ditangkap di fase capture pada document
    // (event load dari elemen tidak pernah diteruskan ke window).
    document.addEventListener('error', onError, true);
    document.addEventListener('load', onLoad, true);

    // Gambar yang sudah gagal sebelum listener terpasang
    document.querySelectorAll('img').forEach((img) => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) hide(img);
    });

    return () => {
      document.removeEventListener('error', onError, true);
      document.removeEventListener('load', onLoad, true);
    };
  }, []);

  return null;
}
