import React, { useState } from 'react';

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
          if (!/^\s*(?:https?:\/\/|\/)/i.test(pasted.normalize('NFKC'))) return;
          event.preventDefault();
          edit(pasted);
          setCaret(6);
        }}
        onChange={(event) => {
          edit(event.currentTarget.value);
          track(event);
        }}
      />
    </div>
  );
}
