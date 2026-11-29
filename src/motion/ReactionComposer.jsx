import React, { useEffect, useRef, useState } from 'react';
import { Character, reactions } from '../characters/characters.jsx';

const recentKey = 'aniccb:recent-reactions';
function readRecent() {
  try {
    return (
      JSON.parse(localStorage.getItem(recentKey))
        ?.filter((value) => reactions.some((r) => r.id === value))
        .slice(0, 4) ?? []
    );
  } catch {
    return [];
  }
}
function storeRecent(ids) {
  try {
    localStorage.setItem(recentKey, JSON.stringify(ids));
  } catch {}
}
export function ReactionComposer({ send, disabled }) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState(readRecent);
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState(null);
  const wrapper = useRef(null);
  const trigger = useRef(null);
  const container = useRef(null);
  const list = [
    ...recent.map((id) => reactions.find((item) => item.id === id)),
    ...reactions.filter((item) => !recent.includes(item.id)),
  ];
  function dismiss(restore = false) {
    setOpen(false);
    setPreview(null);
    if (restore) trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    container.current?.querySelector('button')?.focus();
    function exterior(event) {
      if (wrapper.current?.contains(event.target)) return;
      setOpen(false);
      setPreview(null);
    }
    window.addEventListener('pointerdown', exterior);
    return () => window.removeEventListener('pointerdown', exterior);
  }, [open]);
  useEffect(() => {
    if (disabled) {
      setOpen(false);
      setPreview(null);
    }
  }, [disabled]);

  function key(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss(true);
      return;
    }
    const shift = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[
      event.key
    ];
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? list.length - 1
          : typeof shift === 'number'
            ? (active + shift + list.length) % list.length
            : null;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    container.current?.querySelectorAll('button')[next]?.focus();
  }
  function choose(id) {
    const ids = [id, ...recent.filter((value) => value !== id)].slice(0, 4);
    storeRecent(ids);
    setRecent(ids);
    send(id);
    dismiss(true);
  }
  return (
    <div ref={wrapper} className="reaction-picker-wrap">
      <button
        ref={trigger}
        className="quiet emoji-trigger"
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls="reaction-composer"
        onClick={() => (open ? dismiss() : (setActive(0), setOpen(true)))}
      >
        <Character id={recent[0] || 'laugh'} sizes="32px" />
        <span>表情</span>
      </button>
      {open && (
        <div
          className="reaction-composer glass"
          id="reaction-composer"
          onKeyDown={key}
        >
          <div className="composer-preview" aria-hidden="true">
            {preview && (
              <Character id={preview.id} key={preview.id} sizes="72px" />
            )}
            <span>{preview?.name || '表情弹幕'}</span>
          </div>
          <div className="composer-grid" ref={container} aria-label="发送表情">
            {list.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="reaction"
                aria-label={item.name}
                tabIndex={index === active ? 0 : -1}
                onFocus={() => {
                  setActive(index);
                  setPreview(item);
                }}
                onPointerEnter={() => setPreview(item)}
                onClick={() => choose(item.id)}
              >
                <Character id={item.id} sizes="52px" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
