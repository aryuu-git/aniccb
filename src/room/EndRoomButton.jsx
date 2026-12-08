import React, { useState } from 'react';
import { api } from '../shared/client.js';
import './endRoomButton.css';

export function EndRoomButton({ room, onEnded }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const waiting = room.phase === 'waiting';
  const label = waiting ? '关闭房间' : '终止对局';

  async function end() {
    const message = waiting
      ? '关闭「' + room.deckName + '」的房间？房间码将无法加入。'
      : '终止「' + room.deckName + '」的对局？已结算的比分会保留，未结算的翻格扣分会退回。';
    if (!window.confirm(message)) return;
    setPending(true);
    setError('');
    try {
      await api('/rooms/' + room.code + '/terminate', 'POST');
      onEnded?.();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="end-room-action">
      <button type="button" className="end-room-button" disabled={pending} onClick={end}>
        {pending ? '正在处理…' : label}
      </button>
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
