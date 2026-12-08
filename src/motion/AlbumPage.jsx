import React, { useRef } from 'react';
import { Images, Plus } from 'lucide-react';
import { go } from '../shared/client.js';

export function AlbumPageLink({ album, recent = false, index = 0 }) {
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
      className="album-book page-link"
      href={'/decks/' + album.id}
      style={{ '--page-delay': Math.min(index, 8) * 42 + 'ms' }}
      onPointerMove={approach}
      onClick={follow}
    >
      <span className="album-spine" aria-hidden="true" />
      <span className="page-specular" aria-hidden="true" />
      {recent && <span className="album-recent-tag">最近打开</span>}
      <div className="book-preview">
        {album.preview?.length ? (
          <span className="book-photo-stack" data-count={album.preview.length} aria-hidden="true">
            {album.preview.map(id => <img key={id} src={'/api/cards/'+encodeURIComponent(id)+'?width=320'}
              alt="" loading="lazy" decoding="async" />)}
          </span>
        ) : album.total > 0 ? (
          <span className="book-cover-icon" aria-hidden="true"><Images size={34} strokeWidth={1.35}/></span>
        ) : (
          <span className="book-empty"><Plus size={18} aria-hidden="true"/>添加首张图片</span>
        )}
      </div>
      <div className="book-title">
        <h2>{album.name}</h2>
        <span>{album.total} 张</span>
      </div>
      <span className="book-pages" aria-hidden="true" />
    </a>
  );
}
