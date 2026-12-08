import React, { useState } from 'react';
import { RoomActivity } from './RoomActivity.jsx';
import { RoundReview } from './RoundReview.jsx';
import './roomExperience.css';
import { ArrowLeft, ArrowRight, Check, Copy, X } from 'lucide-react';
import { go } from '../shared/client.js';
import { Character } from '../characters/characters.jsx';
import { ReactionComposer } from '../motion/ReactionComposer.jsx';
import { ReactionSky } from '../motion/ReactionSky.jsx';
import { StageImpact } from './StageImpact.jsx';
import { TurnRail } from './TurnRail.jsx';
import { useRoundBeat } from './useRoundBeat.js';
import { RoomBoard } from './RoomBoard.jsx';
import { RoomRoster } from './RoomRoster.jsx';
import { useRoomConnection } from './useRoomConnection.js';

function copyLink() {
  if (navigator.clipboard) return navigator.clipboard.writeText(location.href);
  return Promise.reject(Error('请复制地址栏链接'));
}

function Waiting({ room, host, connected, start }) {
  const ready = room.players.some(
    (player) => player.name !== room.host && player.online,
  );
  return (
    <div className="waiting">
      <div
        className="turn-ring waiting-actor"
        key={ready ? 'ready' : 'waiting'}
      >
        <Character id={ready ? 'ready' : 'wave'} sizes="95px" />
      </div>
      <h2>{ready ? '玩家已就绪' : '等待玩家'}</h2>
      {host && (
        <button
          className="primary"
          disabled={!ready || !connected}
          onClick={start}
        >
          开始
        </button>
      )}
    </div>
  );
}

function RoomStatus({ children, detail }) {
  return (
    <div className="status" role="status">
      <span>{children}</span>
      {detail && <small>{detail}</small>}
    </div>
  );
}

function TurnActions({ room, name, host, connected, move, review }) {
  const turn = room.order[room.turnIndex];
  if (room.phase === 'buzzed') {
    return (
      <div className="controls buzz-controls">
        <RoomStatus>{room.buzz} 正在回答</RoomStatus>
        {host && (
          <>
            <button
              className="secondary"
              onClick={() => move('wrong', room.buzz)}
              disabled={!connected}
            >
              <X size={16} />
              答错
            </button>
            <button
              className="primary"
              onClick={() => move('correct', room.buzz)}
              disabled={!connected}
            >
              <Check size={16} />
              答对 +10
            </button>
          </>
        )}
      </div>
    );
  }
  if (['settled', 'finished'].includes(room.phase)) {
    return (
      <div className="controls reveal-controls">
        <RoomStatus detail={'题图 · ' + room.author}>
          {room.winner ? room.winner + ' +10' : '无人答对'}
        </RoomStatus>
        {room.completedCount > 0 && (
          <button className="quiet" onClick={review}>
            回顾
          </button>
        )}
        {host && room.phase === 'settled' && (
          <button
            className="primary"
            onClick={() => move('next')}
            disabled={!connected}
          >
            下一张
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    );
  }
  const mine = turn === name && room.phase === 'playing';
  const allOpened = room.phase === 'open';
  const locked = room.locked.includes(name);
  return (
    <div className="controls">
      <RoomStatus>
        {allOpened ? '已翻完' : mine ? '轮到你' : turn + ' 的回合'}
      </RoomStatus>
      {host && allOpened && (
        <button
          className="primary"
          onClick={() => move('reveal')}
          disabled={!connected}
        >
          揭晓
        </button>
      )}
      {!host && (
        <button
          className="primary buzz"
          disabled={locked || !connected}
          onClick={() => move('buzz')}
        >
          {locked ? '已抢答' : '抢答'}
        </button>
      )}
    </div>
  );
}

function Chat({ send, connected }) {
  return (
    <>
      <form
        className="danmaku-form"
        onSubmit={(event) => {
          event.preventDefault();
          const input = event.currentTarget.elements.message;
          if (!input.value.trim()) return;
          send('danmaku', input.value);
          input.value = '';
        }}
      >
        <input
          name="message"
          placeholder="弹幕"
          aria-label="弹幕"
          maxLength={32}
          required
          disabled={!connected}
        />
        <ReactionComposer
          disabled={!connected}
          send={(reaction) => send('danmaku', { reaction })}
        />
        <button className="quiet" disabled={!connected}>
          发送
        </button>
      </form>
    </>
  );
}

export function Room({ code, user }) {
  const { room, error, setError, connected, lines, send } =
    useRoomConnection(code);
  const [review, setReview] = useState(false);
  const beat = useRoundBeat(room, user.name);
  const move = (type, value) => send('move', { type, value });
  if (!room)
    return (
      <main className="shell room room-connecting">
        <button className="back-link" onClick={() => go('/lobby')}>
          <ArrowLeft size={16} />
          大厅
        </button>
        <p role="status">{error || '正在连接…'}</p>
      </main>
    );
  const name = user.name;
  const host = room.host === name;
  const waiting = room.phase === 'waiting';
  const settled = ['settled', 'finished'].includes(room.phase);
  const canFlip =
    connected &&
    room.phase === 'playing' &&
    room.order[room.turnIndex] === name;
  const actions = (
    <TurnActions
      room={room}
      name={name}
      host={host}
      connected={connected}
      move={move}
      review={() => setReview(true)}
    />
  );
  return (
    <main className="shell room" data-phase={room.phase}>
      <header className="headline">
        <div>
          <small className="muted">{room.deckName}</small>
          <h1>
            {waiting ? '房间' : room.phase === 'finished' ? '对局结束' : '对局'}
          </h1>
        </div>
        <button
          className="secondary"
          title="复制邀请链接"
          onClick={() =>
            copyLink().then(
              () => setError('已复制邀请链接'),
              () => setError('请复制地址栏链接'),
            )
          }
        >
          <Copy size={16} />
          {code}
        </button>
      </header>
      {error && (
        <p className="room-feedback" role="status">
          {error}
        </p>
      )}
      <div className="arena">
        <section className="stage glass motion-stage" data-phase={room.phase}>
          <ReactionSky lines={lines} waiting={waiting} />
          <StageImpact beat={beat} />
          {waiting ? (
            <Waiting
              room={room}
              host={host}
              connected={connected}
              start={() => move('start')}
            />
          ) : (
            <>
              {!settled && room.phase !== 'buzzed' && <TurnRail room={room} viewer={name} />}
              {room.phase === 'buzzed' && actions}
              <RoomBoard
                room={room}
                code={code}
                canFlip={canFlip}
                settled={settled}
                onFlip={(index) => move('flip', index)}
              />
              {room.phase !== 'buzzed' && actions}
            </>
          )}
          <Chat send={send} connected={connected} />
        </section>
        <div className="room-side">
          <RoomRoster room={room} user={name} />
          <RoomActivity events={room.roundActivity} />
        </div>
      </div>
      {review && <RoundReview code={code} close={() => setReview(false)} />}
    </main>
  );
}
