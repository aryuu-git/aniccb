import React, { useEffect, useRef } from 'react';

export function GlassAtmosphere() {
  const ref = useRef(null);
  useEffect(() => {
    const media = matchMedia(
      '(pointer:fine) and (prefers-reduced-motion:no-preference)',
    );
    let frame = 0;
    function move(event) {
      if (!media.matches || frame) return;
      const x = Math.round((event.clientX / innerWidth) * 100);
      const y = Math.round((event.clientY / innerHeight) * 100);
      frame = requestAnimationFrame(() => {
        frame = 0;
        ref.current?.style.setProperty('--glow-x', x + '%');
        ref.current?.style.setProperty('--glow-y', y + '%');
      });
    }
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="glass-atmosphere" ref={ref} aria-hidden="true">
      <div className="atmosphere-ribbon" />
      <div className="atmosphere-lens" />
    </div>
  );
}
