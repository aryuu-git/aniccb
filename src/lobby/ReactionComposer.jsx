import React, { useState } from 'react';
import { RotateCw, Send } from 'lucide-react';

export function ReactionComposer({
  send,
  busy,
  cooling,
  connection,
  reconnect,
  error,
}) {
  const [draft, setDraft] = useState('');
  const disabled = connection !== 'ready';
  const hint = connection === 'connecting' ? '正在连接…' : '写一句弹幕';
  function submit(event) {
    event.preventDefault();
    if (disabled || busy || cooling || !draft.trim()) return;
    send(draft.trim(), () =>
      setDraft((current) => (current === draft ? '' : current)),
    );
  }

  return (
    <form
      className="stage-composer"
      aria-label="发送大厅弹幕"
      onSubmit={submit}
    >
      <input
        className="stage-composer-input"
        type="text"
        aria-label="大厅弹幕文字"
        placeholder={hint}
        value={draft}
        maxLength={24}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
      />
      {connection === 'offline' ? (
        <button
          type="button"
          className="stage-composer-send"
          onClick={reconnect}
        >
          <RotateCw size={14} aria-hidden="true" /> 重连
        </button>
      ) : (
        <button
          type="submit"
          className="stage-composer-send"
          disabled={disabled || busy || cooling || !draft.trim()}
          aria-label={busy ? '发送中' : cooling ? '稍等再发' : '发弹幕'}
        >
          {busy || cooling ? (
            <span>{busy ? '发送中' : '稍等'}</span>
          ) : (
            <Send size={17} aria-hidden="true" />
          )}
        </button>
      )}
      {error && (
        <p className="composer-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
