import React, { useState } from 'react';
import { characterSources } from '../characters/characterPack.js';

export const portraitSizes =
  '(max-width:640px) 58vw, (max-width:960px) 38vw, 390px';

export { characterSources as stickerSources };

export function LobbySticker({ id, sizes, onLoad, onUnavailable }) {
  const [fallback, useFallback] = useState(false);
  return (
    <img
      {...characterSources(id, fallback)}
      className="character"
      sizes={sizes}
      alt=""
      draggable={false}
      decoding="async"
      onLoad={onLoad}
      onError={() => {
        if (!fallback) useFallback(true);
        else onUnavailable?.();
      }}
    />
  );
}
