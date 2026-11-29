import React from 'react';
import { reactions } from '../characters/characters.jsx';
import { LobbySticker } from './LobbySticker.jsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMascotRail } from './useMascotRail.js';

export function MascotRail({ selected, select }) {
  const selectedIndex = reactions.findIndex((item) => item.id === selected);
  const { buttons, viewport, jump, onScroll, manualScroll } = useMascotRail(
    selectedIndex,
    (index) => select(reactions[index].id),
  );
  function cycle(offset) {
    jump((selectedIndex + offset + reactions.length) % reactions.length);
  }
  function step(event, index) {
    const size = reactions.length;
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % size
        : event.key === 'ArrowLeft'
          ? (index + size - 1) % size
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? size - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    jump(next, true);
  }
  return (
    <div className="lobby-rail" role="group" aria-label="选择弹幕表情">
      <button
        type="button"
        className="rail-step"
        aria-label="上一个表情"
        onClick={() => cycle(-1)}
      >
        <ChevronLeft size={18} />
      </button>
      <div
        className="lobby-tray"
        ref={viewport}
        onScroll={onScroll}
        onPointerDown={manualScroll}
        onWheel={manualScroll}
      >
        {reactions.map((item, index) => (
          <button
            type="button"
            key={item.id}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            aria-label={item.name}
            title={item.name}
            aria-pressed={item.id === selected}
            tabIndex={item.id === selected ? 0 : -1}
            onClick={() => jump(index)}
            onKeyDown={(event) => step(event, index)}
          >
            <LobbySticker id={item.id} sizes="49px" />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="rail-step"
        aria-label="下一个表情"
        onClick={() => cycle(1)}
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
