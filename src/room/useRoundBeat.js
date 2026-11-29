import { useEffect, useRef, useState } from 'react';
import { roundBeat } from './roundBeats.js';

export function useRoundBeat(room, name) {
  const previous = useRef(null);
  const sequence = useRef(0);
  const [beat, setBeat] = useState(null);
  useEffect(() => {
    const event = roundBeat(previous.current, room, name);
    previous.current = room;
    if (event) setBeat({ ...event, key: ++sequence.current });
  }, [room, name]);
  useEffect(() => {
    if (!beat) return;
    const timer = setTimeout(
      () => setBeat(null),
      beat.kind === 'win' ? 1750 : 1250,
    );
    return () => clearTimeout(timer);
  }, [beat]);
  return beat;
}
