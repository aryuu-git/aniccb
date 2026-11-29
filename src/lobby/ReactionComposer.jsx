import React, { useState } from 'react';
import { RotateCw, Send } from 'lucide-react';
import { LobbySticker } from './LobbySticker.jsx';

export function ReactionComposer({
  sticker,
  send,
  busy,
  cooling,
  connection,
  muted,
  reconnect,
  error,
}) {
  const [draft, setDraft] = useState('');
  const disabled = muted || connection !== 'ready';
  const hint = muted
    ? '弹幕已隐藏'
    : connection === 'connecting'
      ? '正在连接…'
      : '写一句弹幕';
  function submit(event) {
    event.preventDefault();
    if (disabled || busy || cooling) return;
    send(draft.trim(), () =>
      setDraft((current) => (current === draft ? '' : current)),
    );
  }

  return (
    <form
      className="stage-composer"
      aria-label={'弹幕：' + sticker.name}
      onSubmit={submit}
    >
      <span
        className="composer-sticker"
        title={sticker.name}
        aria-hidden="true"
      >
        <LobbySticker key={sticker.id} id={sticker.id} sizes="27px" />
      </span>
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
      {connection === 'offline' && !muted ? (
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
          disabled={disabled || busy || cooling}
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
