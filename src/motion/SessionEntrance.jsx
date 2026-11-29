import React, { useState } from 'react';
import { Character } from '../characters/characters.jsx';

const tracks = [
  { id: 'peek', from: 'left', top: 61 },
  { id: 'ready', from: 'right', top: 13 },
  { id: 'wave', from: 'left', top: 21 },
  { id: 'laugh', from: 'right', top: 66 },
];

export function SessionEntrance() {
  return (
    <div className="entry-sticker-stage" aria-hidden="true">
      {tracks.map((track, index) => (
        <div
          className="entry-sticker"
          key={track.id}
          data-from={track.from}
          style={{
            '--entry-top': track.top + '%',
            '--entry-delay': index * 430 + 'ms',
          }}
        >
          <Character id={track.id} sizes="(max-width:700px) 95px, 225px" />
        </div>
      ))}
    </div>
  );
}

export function ShelfSticker({ creating }) {
  const [burst, setBurst] = useState(0);
  return (
    <div
      className="shelf-sticker-stage"
      onPointerEnter={() => setBurst((n) => n + 1)}
      aria-hidden="true"
    >
      <div
        key={creating ? 'create' : burst}
        className="shelf-sticker-motion"
        data-creating={creating}
      >
        <Character
          id={creating ? 'pages' : burst % 2 ? 'wave' : 'together'}
          sizes="135px"
        />
      </div>
      <span className="shelf-sticker-halo" />
    </div>
  );
}
