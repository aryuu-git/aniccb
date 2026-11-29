import React, { useEffect, useRef } from 'react';

export function StageCurtain({ routeKey }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('is-sweeping');
    void el.offsetWidth;
    el.classList.add('is-sweeping');
  }, [routeKey]);

  return (
    <div ref={ref} className="stage-curtain" aria-hidden="true">
      <div className="curtain-panel curtain-left">
        <div className="curtain-stripe" />
      </div>
      <div className="curtain-panel curtain-right">
        <div className="curtain-stripe" />
      </div>
      <div className="curtain-ribbon">
        <span className="curtain-tag">ANICCB // STAGE</span>
        <span className="curtain-sub">PARTY ARENA</span>
      </div>
    </div>
  );
}
