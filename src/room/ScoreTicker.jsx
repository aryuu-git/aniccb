import React, { useEffect, useRef, useState } from 'react';

export function ScoreTicker({ score }) {
  const previous = useRef(score);
  const [change, setChange] = useState(null);
  useEffect(() => {
    const difference = score - previous.current;
    previous.current = score;
    if (!difference) return;
    setChange({ difference, score });
    const timer = setTimeout(() => setChange(null), 1100);
    return () => clearTimeout(timer);
  }, [score]);
  return (
    <span className="score-ticker">
      <b>{score}</b>
      {change && (
        <span
          className="score-difference"
          data-positive={change.difference > 0}
          key={change.score}
          aria-hidden="true"
        >
          {change.difference > 0 ? '+' + change.difference : change.difference}
        </span>
      )}
    </span>
  );
}
