import React, { useState } from 'react';
import { normalizeRoomCode } from './useRoomAdmission.js';

export function RoomCodeField({ inputRef, code, edit, error }) {
  const [caret, setCaret] = useState(0);
  function track(event) {
    setCaret(event.currentTarget.selectionStart ?? code.length);
  }

  return (
    <div className="room-code-field">
      <div className="room-code-cells" aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <span
            key={index}
            data-filled={index < code.length}
            data-caret={index === Math.min(caret, 5)}
          >
            {code[index] || '·'}
          </span>
        ))}
      </div>
      <input
        id="lobby-room-code"
        ref={inputRef}
        value={code}
        type="text"
        enterKeyHint="go"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        aria-label="六位房间码"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'lobby-admission-error' : undefined}
        onSelect={track}
        onFocus={track}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData('text');
          const normalized = normalizeRoomCode(pasted);
          if (normalized.length !== 6) return;
          event.preventDefault();
          edit(normalized);
          setCaret(6);
          const field = event.currentTarget;
          requestAnimationFrame(() => {
            if (document.activeElement === field) field.setSelectionRange(6, 6);
          });
        }}
        onChange={(event) => {
          const field = event.currentTarget;
          const next = normalizeRoomCode(field.value.slice(0, field.selectionStart ?? field.value.length)).length;
          edit(field.value);
          setCaret(next);
          if (!event.nativeEvent.isComposing) {
            requestAnimationFrame(() => {
              if (document.activeElement === field) field.setSelectionRange(next, next);
            });
          }
        }}
      />
    </div>
  );
}
