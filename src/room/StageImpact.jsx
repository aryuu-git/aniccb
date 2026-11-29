import React from 'react';
import { Character } from '../characters/characters.jsx';

function Ripple({ index }) {
  return <i className="impact-ripple" style={{ '--ripple': index }} />;
}

function Spark({ index, count }) {
  const angle = index * (360 / count);
  return (
    <i
      className="impact-spark"
      style={{
        '--spark-angle': angle + 'deg',
        '--spark-radius': 31 + ((index * 13) % 34) + 'px',
        '--spark-delay': (index % 4) * 30 + 'ms',
      }}
    />
  );
}

export function StageImpact({ beat }) {
  if (!beat) return null;
  const big = beat.kind === 'win' || beat.kind === 'buzz';
  return (
    <div
      key={beat.key}
      className="stage-impact"
      data-kind={beat.kind}
      data-side={beat.side}
      aria-hidden="true"
    >
      <span className="impact-shade" />
      <div className="impact-anchor">
        {(big ? [0, 1, 2] : [0]).map((index) => (
          <Ripple key={index} index={index} />
        ))}
        {(big ? Array.from({ length: 12 }, (_, index) => index) : []).map(
          (index) => (
            <Spark key={index} index={index} count={12} />
          ),
        )}
        <Character id={beat.sticker} sizes="130px" />
        {beat.kind === 'win' && <strong>+10</strong>}
      </div>
    </div>
  );
}
