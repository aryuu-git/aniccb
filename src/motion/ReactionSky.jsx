import React from 'react';
import { Character, reactions } from '../characters/characters.jsx';

const reactionNames = new Map(reactions.map((item) => [item.id, item.name]));

function ReactionFlight({ line }) {
  const custom = {
    '--lane': line.lane,
    '--drift': line.drift + 'px',
    '--tilt': line.tilt + 'deg',
    '--flight-time': line.duration + 'ms',
  };
  return (
    <div
      className={'flight ' + (line.reaction ? 'flight-sticker' : 'flight-text')}
      style={custom}
    >
      <div className="flight-trail" />
      {line.reaction && <Character id={line.reaction} sizes="84px" />}
      <span className="flight-label">
        <b>{line.name}</b>
        {!line.reaction && <span>{line.message}</span>}
      </span>
    </div>
  );
}

export function ReactionSky({ lines, waiting = false }) {
  const latest = lines.at(-1);
  return (
    <div
      className={'reaction-sky' + (waiting ? ' waiting-sky' : '')}
      data-active={Boolean(latest)}
    >
      <div className="sky-glow" aria-hidden="true" />
      <div className="sky-flights" aria-hidden="true">
        {lines.map((line) => (
          <ReactionFlight key={line.id} line={line} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {latest
          ? latest.name +
            '：' +
            (reactionNames.get(latest.reaction) || latest.message)
          : ''}
      </p>
    </div>
  );
}
