import React from 'react';

export function RevealPulse({ position, cost }) {
  return (
    <span
      className="reveal-pulse"
      data-cost={cost}
      aria-hidden="true"
      key={position}
    >
      <i className="reveal-sweep" />
      <i className="reveal-orbit" />
      <b>−{cost}</b>
    </span>
  );
}
