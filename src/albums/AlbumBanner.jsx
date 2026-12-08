import React from 'react';
import { Plus, X } from 'lucide-react';
import { Character } from '../characters/characters.jsx';

const fallback = ['wave', 'ready', 'curious', 'rush', 'laugh', 'oops'];

export function AlbumBanner({ albums, images, creating, onToggle }) {
  const photos = albums?.flatMap(album => album.preview ?? []).slice(0, 12) ?? [];
  const frames = photos.length ? photos : fallback;
  return (
    <header className="album-heading album-marquee">
      <div className="album-banner-copy">
        <h1>我的相簿</h1>
        {albums && <p className="album-summary">共 {albums.length} 本 · {images} 张图片</p>}
      </div>
      <div className="album-banner-film" aria-hidden="true">
        <div className="album-banner-film-track">
          {[0, 1].map(copy => (
            <div key={copy} className="album-banner-film-roll">
              {Array.from({ length: 12 }, (_, index) => {
                const frame = frames[index % frames.length];
                return (
                  <span key={index} className="album-banner-frame">
                    {photos.length
                      ? <img src={'/api/cards/' + encodeURIComponent(frame) + '?width=320'} alt="" decoding="async" />
                      : <Character id={frame} sizes="96px" />}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <Character id={creating ? 'ready' : 'wave'} className="album-banner-actor" sizes="(max-width: 560px) 125px, 240px" />
      <button type="button" className="album-paper-button" aria-expanded={creating} aria-controls="album-create" onClick={onToggle}>
        {creating ? <X size={17} /> : <Plus size={17} />}
        {creating ? '取消' : '新建相簿'}
      </button>
    </header>
  );
}
