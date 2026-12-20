// Render HTML dari editor (Quill) dengan tipografi editorial.
import React from 'react';
import { cx } from './format';

const BASE_P_STYLE = 'margin:0;padding:0;overflow-wrap:break-word;word-break:normal;hyphens:none;-webkit-hyphens:none;';
const WC = 'a-zA-Z\\u00C0-\\u024F\\u1E00-\\u1EFF0-9';
const IC = '(?:<\\/(?:span|strong|em|b|i|u|s|code|a|mark|sup|sub)[^>]*>\\s*)*';
const IO = '(?:\\s*<(?:span|strong|em|b|i|u|s|code|a|mark|sup|sub)[^>]*>)*';

/**
 * Rapikan HTML Quill:
 * - gabungkan kata yang terpotong antar-<p>/<br> (hasil tempel dari PDF/Word),
 * - hapus karakter tak terlihat & &nbsp;,
 * - <p> tanpa margin (Quill memakai paragraf kosong sebagai baris kosong).
 */
export function processQuillHtml(html: string): string {
  if (!html) return '';
  let r = html.replace(/\r\n?/g, '\n');
  r = r.replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/&shy;/gi, '').replace(/&nbsp;|\u00A0/gi, ' ');

  for (const sep of [`<\\/p>[ \\t\\n]*<p(?:\\s[^>]*)?>[ \\t\\n]*`, `<br[ \\t]*\\/?>[ \\t\\n]*`]) {
    const re = new RegExp(`([${WC}])${IC}${sep}${IO}([${WC}])`, 'g');
    let prev = '';
    while (prev !== r) { prev = r; r = r.replace(re, '$1$2'); }
  }

  r = r.replace(new RegExp(`([${WC}])[ \\t]*\\n+[ \\t]*([${WC}])`, 'g'), '$1$2');
  r = r.replace(/ {2,}/g, ' ');
  r = r.replace(/<p><\/p>/g, `<p style="${BASE_P_STYLE}min-height:1em;"></p>`);
  r = r.replace(/<p><br\s*\/?><\/p>/gi, `<p style="${BASE_P_STYLE}min-height:1em;"><br></p>`);
  r = r.replace(/<p(\s[^>]*)?>/g, (_, attrs = '') =>
    attrs.includes('style=') ? `<p${attrs.replace(/style="([^"]*)"/, `style="${BASE_P_STYLE}$1"`)}>` : `<p${attrs} style="${BASE_P_STYLE}">`,
  );
  return r;
}

/** Konten HTML. `quill` = baris per paragraf (jarak dari paragraf kosong). */
export default function RichText({ html, quill = false, size = 'md', className }: { html?: string | null; quill?: boolean; size?: 'sm' | 'md'; className?: string }) {
  if (!html) return null;
  return (
    <div
      className={cx('prose-amn min-w-0 [overflow-wrap:anywhere]', quill && 'prose-quill', size === 'sm' && 'prose-amn-sm', className)}
      dangerouslySetInnerHTML={{ __html: quill ? processQuillHtml(html) : html }}
    />
  );
}
