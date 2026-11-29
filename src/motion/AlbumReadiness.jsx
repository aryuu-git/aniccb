import React from 'react';
import { Character } from '../characters/characters.jsx';

export function AlbumReadiness({ count, own, dragging, uploading }) {
  const character = dragging
    ? 'curious'
    : uploading
      ? 'pages'
      : own
        ? 'focus'
        : 'wave';
  const scene = dragging
    ? 'drop'
    : uploading
      ? 'upload'
      : own
        ? 'photos'
        : 'empty';
  return (
    <div className="album-readiness" data-scene={scene} aria-hidden="true">
      <div className="readiness-sheen" />
      <span
        className="readiness-rail"
        style={{ '--tone': (count % 9) * 7 + 'deg' }}
      />
      <div key={scene} className="readiness-actor">
        <Character id={character} sizes="(max-width:700px) 62px, 140px" />
      </div>
    </div>
  );
}
