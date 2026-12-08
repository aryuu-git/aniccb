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
import { EndRoomButton } from './EndRoomButton.jsx';

function copyLink() {
  if (navigator.clipboard) return navigator.clipboard.writeText(location.href);
  return Promise.reject(Error('请复制地址栏链接'));
}

function Waiting({ room, host, connected, start }) {
  const ready = room.startReady;
  const onlinePlayers = room.players.filter(player => player.online).length;
  return (
    <div className="waiting">
      <div
        className="turn-ring waiting-actor"
        key={ready ? 'ready' : 'waiting'}
      >
        <Character id={ready ? 'ready' : 'wave'} sizes="95px" />
      </div>
      <h2>{ready ? '玩家已就绪' : onlinePlayers < 2 ? '等待玩家' : '等待裁判和猜图玩家'}</h2>
      {ready && <p className="room-start-note">共 {room.rounds} 张牌 · 牌主缺席时房主代判</p>}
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

function JudgePreview({ code, round }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="judge-preview">
      <button type="button" className="secondary" aria-expanded={visible}
        onClick={() => setVisible(value => !value)}>
        {visible ? '收起裁判原图' : '查看裁判原图'}
      </button>
      {visible && <img src={'/api/rooms/' + code + '/' + round + '/judge'} alt="仅裁判可见的题图"/>}
    </div>
  );
}

function TurnActions({ room, name, host, judge, canGuess, judgeOnline, connected, move, review }) {
  const turn = room.order[room.turnIndex];
  const skip = host && !judgeOnline && (
    <button type="button" className="secondary" onClick={() => move('skip')} disabled={!connected}>
      跳过并退回翻格分
    </button>
  );
  if (room.phase === 'buzzed') {
    return (
      <div className="controls buzz-controls">
        <RoomStatus detail={judgeOnline ? undefined : '等待裁判上线'}>{room.buzz} 正在回答</RoomStatus>
        {skip}
        {judge && (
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
        <RoomStatus detail={room.phase === 'settled' && !room.nextReady ? '等待下一张牌的裁判和猜图玩家上线' : undefined}>
          {room.skipped ? '已跳过，翻格分已退回' : room.winner ? room.winner + ' +10' : '无人答对'}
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
            disabled={!connected || !room.nextReady}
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
  const turnOnline = room.players.some(player => player.name === turn && player.online);
  return (
    <div className="controls turn-controls">
      <RoomStatus>
        {!connected ? '正在重连' : !judgeOnline ? '等待裁判上线' : judge ? '你是本轮裁判' : allOpened ? '已翻完' : !turnOnline ? '等待猜图玩家上线' : mine ? '轮到你' : turn + ' 的回合'}
      </RoomStatus>
      {judge && allOpened && (
        <button
          className="primary"
          onClick={() => move('reveal')}
          disabled={!connected}
        >
          揭晓
        </button>
      )}
      {skip}
      {canGuess && (
        <button
          type="button"
          className="primary buzz"
          disabled={locked || !connected || !judgeOnline}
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
        <button type="submit" className="quiet" disabled={!connected}>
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
  const judge = room.judge === name;
  const canGuess = name !== room.author && !judge;
  const judgeOnline = room.players.some(player => player.name === room.judge && player.online);
  const waiting = room.phase === 'waiting';
  const settled = ['settled', 'finished'].includes(room.phase);
  const canFlip =
    connected && judgeOnline && canGuess &&
    room.phase === 'playing' &&
    room.order[room.turnIndex] === name;
  const actions = (
    <TurnActions
      room={room}
      name={name}
      host={host}
      judge={judge}
      canGuess={canGuess}
      judgeOnline={judgeOnline}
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
        <div className="room-header-actions">
          {host && room.phase !== 'finished' && <EndRoomButton key={code} room={room} />}
          {room.phase === 'finished' ? (
            <button className="secondary" onClick={() => go('/lobby')}>
              <ArrowLeft size={16} />
              返回大厅
            </button>
          ) : (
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
          )}
        </div>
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
          {room.terminated ? (
            <div className="controls">
              <RoomStatus>房主已终止对局</RoomStatus>
              {room.completedCount > 0 && (
                <button className="quiet" onClick={() => setReview(true)}>
                  回顾
                </button>
              )}
            </div>
          ) : waiting ? (
            <Waiting
              room={room}
              host={host}
              connected={connected}
              start={() => move('start')}
            />
          ) : (
            <>
              <div className="round-author">
                <strong>本张牌主</strong>
                <span>{room.author}</span>
                <span className="round-judge-note">
                  {room.judge === room.author
                    ? judge ? '你负责裁判' : '牌主负责裁判'
                    : room.judge + ' 代判'}
                </span>
              </div>
              {!settled && room.phase !== 'buzzed' && judgeOnline && <TurnRail room={room} viewer={name} />}
              {judge && room.judge !== room.author && !settled &&
                <JudgePreview key={room.round} code={code} round={room.round} />}
              {!settled && actions}
              {!room.skipped && <RoomBoard
                room={room}
                code={code}
                canFlip={canFlip}
                settled={settled}
                onFlip={(index) => move('flip', index)}
              />}
              {settled && actions}
            </>
          )}
          {!room.terminated && <Chat send={send} connected={connected} />}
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
