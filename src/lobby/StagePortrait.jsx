import React, { useEffect, useState } from 'react';
import { reactions } from '../characters/characters.jsx';
import {
  LobbySticker,
  portraitSizes,
  stickerSources,
} from './LobbySticker.jsx';

export function StagePortrait({
  mascot,
  signal,
  motion,
  onAvailability,
  retry,
}) {
  const [shown, show] = useState(mascot);
  const switching = shown !== mascot;

  useEffect(() => {
    if (navigator.connection?.saveData || document.hidden) return;
    const timer = setTimeout(() => {
      const index = reactions.findIndex((item) => item.id === shown);
      for (const offset of [-1, 1]) {
        const neighbor =
          reactions[(index + offset + reactions.length) % reactions.length].id;
        const image = new Image();
        const source = stickerSources(neighbor);
        image.fetchPriority = 'low';
        image.sizes = portraitSizes;
        image.srcset = source.srcSet;
        image.src = source.src;
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [shown]);

  return (
    <>
      <div
        className="lobby-actor"
        data-motion={motion}
        data-holding={switching}
        key={shown + ':' + signal}
      >
        <LobbySticker
          id={shown}
          sizes={portraitSizes}
          key={retry}
          onLoad={() => {
            if (!switching) onAvailability(true);
          }}
          onUnavailable={() => {
            if (!switching) onAvailability(false);
          }}
        />
      </div>
      {switching && (
        <div className="stage-portrait-preload" key={mascot + ':' + retry}>
          <LobbySticker
            id={mascot}
            sizes={portraitSizes}
            onLoad={() => {
              show(mascot);
              onAvailability(true);
            }}
            onUnavailable={() => onAvailability(false)}
          />
        </div>
      )}
    </>
  );
}
