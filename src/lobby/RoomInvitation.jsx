import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Copy, Share2 } from 'lucide-react';
import { Character } from '../characters/characters.jsx';

export function RoomInvitation({ code, albumName, onEnter }) {
  const [copyState, setCopyState] = useState('idle');
  const input = useRef(null);
  const url = new URL('/rooms/' + code, window.location.origin).href;

  async function copy() {
    if (!navigator.clipboard?.writeText) {
      input.current?.focus();
      input.current?.select();
      setCopyState('manual');
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
    } catch {
      input.current?.focus();
      input.current?.select();
      setCopyState('manual');
    }
  }

  async function share() {
    try {
      await navigator.share({ title: '猜猜背', text: '房间码 ' + code, url });
    } catch (error) {
      if (error.name !== 'AbortError') await copy();
    }
  }

  return (
    <section className="room-invitation" aria-label="房间邀请">
      <div className="invite-portrait">
        <Character id="cheer" />
        <strong>{albumName}</strong>
        <Character id="laugh" />
      </div>
      <div className="room-invitation-code">
        <button
          type="button"
          className="invitation-copy-code"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopyState('code');
            } catch {
              input.current?.focus();
              input.current?.select();
              setCopyState('manual');
            }
          }}
          aria-label={'复制房间码 ' + code}
        >
          <span>{code}</span>
          {copyState === 'code' ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <div className="room-invitation-link">
        <input
          ref={input}
          readOnly
          value={url}
          aria-label="房间邀请链接"
          onFocus={(event) => event.currentTarget.select()}
        />
        <button
          type="button"
          className="lobby-refresh"
          onClick={copy}
          aria-label="复制邀请链接"
        >
          {copyState === 'copied' ? <Check size={18} /> : <Copy size={18} />}
        </button>
        {typeof navigator.share === 'function' && (
          <button
            type="button"
            className="lobby-refresh"
            onClick={share}
            aria-label="分享邀请"
          >
            <Share2 size={18} />
          </button>
        )}
      </div>
      <p className="room-invitation-feedback" role="status">
        {copyState === 'copied'
          ? '已复制邀请链接'
          : copyState === 'code'
            ? '已复制房间码'
            : copyState === 'manual'
              ? '已选中链接，可手动复制'
              : ''}
      </p>
      <button type="button" className="lobby-primary" onClick={onEnter}>
        进入房间 <ArrowRight size={18} />
      </button>
    </section>
  );
}
