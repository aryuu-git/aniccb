import React, { useEffect, useState } from 'react';
import { Character, reactions } from '../characters/characters.jsx';
import { stageScene } from './stageScenes.js';
import { ticketWidth } from './flightTicket.js';
import './danmaku.css';

const stickerNames = new Map(reactions.map((item) => [item.id, item.name]));

function Flight({ line }) {
  const scene = stageScene(line.reaction);
  return (
    <div
      className="lobby-flight"
      data-lane={line.lane}
      style={{
        '--flight-duration': line.duration + 'ms',
        '--flight-color': scene.paper,
        '--flight-ink': scene.ink,
        '--flight-angle': line.tilt + 'deg',
        '--ticket-width': ticketWidth(line.message || line.name) + 'px',
      }}
    >
      <span className="lobby-flight-slip">
        <Character id={line.reaction} sizes="52px" />
        <b>{line.message || line.name}</b>
      </span>
    </div>
  );
}

export function LobbyDanmaku({ lines, muted }) {
  const latest = muted ? null : lines.at(-1);
  const [announcement, announce] = useState('');
  useEffect(() => {
    if (muted) announce('');
    else if (latest)
      announce(
        latest.name +
          '：' +
          (latest.message || stickerNames.get(latest.reaction)),
      );
  }, [latest, muted]);
  return (
    <div className="lobby-flight-deck" data-active={Boolean(latest)}>
      <div className="lobby-flight-area" aria-hidden="true">
        {!muted && lines.map((line) => <Flight key={line.id} line={line} />)}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
