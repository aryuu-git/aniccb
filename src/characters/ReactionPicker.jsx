import React, { useEffect, useRef, useState } from 'react';
import { Character, reactions } from './characters.jsx';

export function ReactionPicker({ send }) {
  const [open, setOpen] = useState(false);
  const panel = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const outside = (event) => {
      if (
        !panel.current?.contains(event.target) &&
        !trigger.current?.contains(event.target)
      )
        setOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);
  return (
    <div className="reaction-picker-wrap">
      <button
        className="quiet emoji-trigger"
        type="button"
        ref={trigger}
        aria-expanded={open}
        aria-controls="room-reaction-picker"
        onClick={() => setOpen(!open)}
      >
        <Character id="laugh" sizes="32px" />
        <span>表情</span>
      </button>
      {open && (
        <div
          ref={panel}
          className="reaction-picker glass"
          id="room-reaction-picker"
          aria-label="表情弹幕"
        >
          {reactions.map((reaction) => (
            <button
              key={reaction.id}
              type="button"
              className="reaction"
              title={reaction.name}
              aria-label={reaction.name}
              onClick={() => {
                send(reaction.id);
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              <Character id={reaction.id} sizes="60px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
