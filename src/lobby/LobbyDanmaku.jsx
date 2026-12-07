import React, { useEffect, useState } from 'react';
import { Character } from '../characters/characters.jsx';
import { lobbyEmoji, ticketWidth, ticketLabel } from './flightTicket.js';
import './danmaku.css';


function Flight({ line }) {
  return (
    <div
      className="lobby-flight"
      data-lane={line.lane}
      style={{
        '--flight-duration': line.duration + 'ms',
        '--flight-color': '#fffdf4',
        '--flight-ink': '#303e67',
        '--flight-angle': line.tilt + 'deg',
        '--ticket-width': ticketWidth(ticketLabel(line)) + 'px',
      }}
    >
      <span className="lobby-flight-slip">
        <Character id={lobbyEmoji(line.id)} sizes="36px" />
        <b>{ticketLabel(line)}</b>
      </span>
    </div>
  );
}

export function LobbyDanmaku({ lines }) {
  const latest = lines.at(-1);
  const [announcement, announce] = useState('');
  useEffect(() => {
    if (latest)
      announce(
        latest.name +
          '：' +
          latest.message,
      );
  }, [latest]);
  return (
    <div className="lobby-flight-deck" data-active={Boolean(latest)}>
      <div className="lobby-flight-area" aria-hidden="true">
        {lines.map((line) => <Flight key={line.id} line={line} />)}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
    </div>
  );
}
