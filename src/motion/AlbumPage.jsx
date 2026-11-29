import React, { useRef } from 'react';
import { go } from '../shared/client.js';

export function AlbumPageLink({ album, compact = false, index = 0 }) {
  const ref = useRef(null);
  function approach(event) {
    if (
      event.pointerType !== 'mouse' ||
      matchMedia('(prefers-reduced-motion:reduce)').matches
    )
      return;
    const page = ref.current;
    const bounds = page.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    page.style.setProperty('--page-glow-x', x * 100 + '%');
    page.style.setProperty('--page-glow-y', y * 100 + '%');
  }
  function follow(event) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.defaultPrevented
    )
      return;
    event.preventDefault();
    go('/decks/' + album.id);
  }
  return (
    <a
      ref={ref}
      className={compact ? 'recent-album page-link' : 'album-book page-link'}
      href={'/decks/' + album.id}
      style={{ '--page-delay': Math.min(index, 8) * 42 + 'ms' }}
      onPointerMove={approach}
      onClick={follow}
    >
      {!compact && <span className="album-spine" aria-hidden="true" />}
      <span className="page-specular" aria-hidden="true" />
      <div className="book-title">
        <h2>{album.name}</h2>
        <span>{album.total} 张</span>
      </div>
      {!compact && <span className="book-pages" aria-hidden="true" />}
    </a>
  );
}
