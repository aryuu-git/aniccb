import React, { useEffect, useState } from 'react';
import { reactions } from '../characters/characters.jsx';
import { StagePortrait } from './StagePortrait.jsx';
import { MascotRail } from './MascotRail.jsx';
import { LobbyDanmaku } from './LobbyDanmaku.jsx';
import { ReactionComposer } from './ReactionComposer.jsx';
import { MessageCircle, MessageCircleOff } from 'lucide-react';

function StageArt({ mascot, signal, motion, onAvailability, retry }) {
  return (
    <div className="lobby-art" aria-hidden="true">
      <div className="lobby-art-ring" />
      {signal > 0 && (
        <div className="stage-send-light" key={signal}>
          <i />
          <i />
          <i />
        </div>
      )}
      <span className="stage-registration stage-registration-top" />
      <span className="stage-registration stage-registration-bottom" />
      <div className="lobby-art-tiles">
        {Array.from({ length: 9 }, (_, index) => (
          <i key={index} />
        ))}
      </div>
      <StagePortrait
        mascot={mascot}
        signal={signal}
        motion={motion}
        onAvailability={onAvailability}
        retry={retry}
      />
    </div>
  );
}

export function LobbyStage({
  mascot,
  motion,
  select,
  lines,
  react,
  signal,
  busy,
  connection,
  reconnect,
  cooling,
  error,
  muted,
  toggleMuted,
  onPortraitReady,
}) {
  const sticker = reactions.find((item) => item.id === mascot);
  const [failedMascot, setFailedMascot] = useState(null);
  const [retry, setRetry] = useState(0);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setRevealed(true), 1100);
    return () => clearTimeout(timeout);
  }, []);
  const unavailable = failedMascot === mascot;
  return (
    <section className="lobby-stage">
      <div className="lobby-stage-frame">
        <div
          className="lobby-curtain"
          data-revealed={revealed}
          aria-hidden="true"
        />
        <StageArt
          mascot={mascot}
          signal={signal}
          motion={motion}
          retry={retry}
          onAvailability={(ready) => {
            setFailedMascot(ready ? null : mascot);
            setRevealed(true);
            if (ready) onPortraitReady(mascot);
          }}
        />
        <LobbyDanmaku lines={lines} muted={muted} />
        <header className="lobby-title">
          <h1 className="stage-wordmark">
            <span className="stage-wordmark-lead">猜猜</span>
            <span className="stage-wordmark-end">背</span>
          </h1>
          {unavailable && (
            <button
              type="button"
              className="lobby-reconnect"
              onClick={() => {
                setFailedMascot(null);
                setRetry((value) => value + 1);
              }}
            >
              重载角色图
            </button>
          )}
        </header>
        <button
          type="button"
          className="lobby-sky-toggle"
          onClick={toggleMuted}
          aria-label="隐藏大厅弹幕"
          aria-pressed={muted}
          title={muted ? '恢复弹幕' : '隐藏弹幕'}
        >
          {muted ? <MessageCircleOff size={19} /> : <MessageCircle size={19} />}
        </button>
      </div>
      <div className="stage-console">
        <MascotRail selected={mascot} select={select} />
        <ReactionComposer
          sticker={sticker}
          send={react}
          busy={busy}
          cooling={cooling}
          connection={connection}
          muted={muted}
          reconnect={reconnect}
          error={error}
        />
      </div>
    </section>
  );
}
