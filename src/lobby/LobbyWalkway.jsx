import React, { useEffect, useRef, useState } from 'react';

const replies = [
  ['快开房呀～', '猜猜我背后贴了谁？', '今天手气不错！'],
  ['这格我来翻！', '我好像认出来了。', '先让我看一眼！'],
];

export function LobbyWalkway() {
  const [reactions, setReactions] = useState([null, null]);
  const timers = useRef([]);
  const track = useRef(null);
  const sprites = useRef([]);
  const positions = useRef([
    { fraction: .72, direction: -1, lift: 0 },
    { fraction: .48, direction: -1, lift: 0 },
  ]);
  const bounds = useRef({ left: 24, distance: 0 });

  useEffect(() => {
    const speechTimers = timers.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new ResizeObserver(() => {
      bounds.current.distance = Math.max(0, track.current.clientWidth - sprites.current[0].offsetWidth - 48);
    });
    observer.observe(track.current);

    let frame;
    let previous = performance.now();
    function tick(now) {
      const seconds = Math.min((now - previous) / 1000, .05);
      previous = now;
      const { left, distance } = bounds.current;
      positions.current.forEach((actor, index) => {
        const node = sprites.current[index];
        if (!actor.drag && !motion.matches) {
          if (actor.lift) actor.lift = Math.max(0, actor.lift - 260 * seconds);
          else if (distance) {
            actor.fraction += actor.direction * 44 * seconds / distance;
            if (actor.fraction <= 0 || actor.fraction >= 1) actor.direction *= -1;
          }
        }
        actor.fraction = Math.min(1, Math.max(0, actor.fraction));
        node.style.setProperty('--walker-x', (left + actor.fraction * distance) + 'px');
        node.style.setProperty('--walker-y', -actor.lift + 'px');
        node.style.setProperty('--walker-facing', actor.direction < 0 ? 1 : -1);
        node.dataset.airborne = Boolean(actor.drag || actor.lift);
      });
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      speechTimers.forEach(clearTimeout);
    };
  }, []);

  function grab(event, index) {
    const actor = positions.current[index];
    if (event.button !== 0 || actor.drag) return;
    const { left, distance } = bounds.current;
    actor.suppressClick = false;
    actor.drag = {
      startX: event.clientX,
      startY: event.clientY,
      id: event.pointerId,
      x: event.clientX - (left + actor.fraction * distance),
      y: event.clientY + actor.lift,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event, index) {
    const actor = positions.current[index];
    if (actor.drag?.id !== event.pointerId) return;
    if (Math.hypot(event.clientX - actor.drag.startX, event.clientY - actor.drag.startY) < 6 && !actor.suppressClick) return;
    actor.suppressClick = true;
    const { left, distance } = bounds.current;
    if (distance) actor.fraction = (event.clientX - actor.drag.x - left) / distance;
    const safeLift = Math.max(0, track.current.getBoundingClientRect().bottom - event.currentTarget.offsetHeight - 76);
    actor.lift = Math.max(0, Math.min(290, safeLift, actor.drag.y - event.clientY));
  }

  function release(event, index) {
    const actor = positions.current[index];
    if (actor.drag?.id !== event.pointerId) return;
    actor.drag = null;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) actor.lift = 0;
  }

  function react(event, index) {
    const actor = positions.current[index];
    if (event.detail && actor.suppressClick) return;
    actor.reaction = (actor.reaction ?? -1) + 1;
    const reaction = actor.reaction;
    setReactions(current => current.map((value, slot) => slot === index ? reaction : value));
    clearTimeout(timers.current[index]);
    timers.current[index] = setTimeout(() => {
      setReactions(current => current.map((value, slot) => slot === index ? null : value));
    }, 2200);
  }

  return (
    <div ref={track} className="lobby-walkway" aria-label="Q 版角色">
      {positions.current.map((_, index) => (
        <button type="button" key={index} ref={element => { sprites.current[index] = element; }}
          className={'lobby-walker' + (index ? ' companion' : '')}
          aria-label={index ? '和男生小人打招呼' : '和女生小人打招呼'}
          onClick={event => react(event, index)}
          onPointerDown={event => grab(event, index)}
          onPointerMove={event => move(event, index)}
          onPointerUp={event => release(event, index)}
          onPointerCancel={event => release(event, index)}
          onLostPointerCapture={event => release(event, index)}>
          <span className="walker-body" aria-hidden="true">
            <span className="walker-hop" key={reactions[index]} data-hop={reactions[index] !== null}><i /></span>
          </span>
          {reactions[index] !== null && (
            <span className="walker-bubble" key={'speech-' + reactions[index]} role="status">
              {replies[index][reactions[index] % replies[index].length]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
