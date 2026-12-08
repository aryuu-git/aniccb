import React from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { Character } from '../characters/characters.jsx';
import { EndRoomButton } from '../room/EndRoomButton.jsx';
import './resumeRoom.css';

export function ResumeRoom({ room, onJoin, attempt, viewer, onEnded }) {
  const active = room.phase !== 'waiting';
  const pending = attempt?.code === room.code && attempt.pending;
  return (
    <article className="resume-room" data-in-progress={active}>
      <div className="resume-room-details">
        <h3>{room.deckName}</h3>
        <div className="resume-room-meta">
          <span>
            {room.code} · {room.host}
          </span>
          <span className="resume-room-count">
            <Users size={15} aria-hidden="true" /> {room.count} 人在线
          </span>
        </div>
        <div className="resume-room-status">
          {active && room.rounds > 0 ? (
            <>
              <span>
                第 {room.currentRound} / {room.rounds} 张
              </span>
              <progress
                max={room.rounds}
                value={room.currentRound}
                aria-label="房间对局进度"
              />
            </>
          ) : (
            <span>待开局</span>
          )}
        </div>
      </div>
      <Character
        className="resume-room-character"
        id={active ? 'rush' : 'wave'}
        sizes="125px"
      />
      <div className="resume-room-actions">
        <button
          className="lobby-primary resume-room-action"
          type="button"
          onClick={() => onJoin(room.code)}
          aria-busy={Boolean(pending)}
          disabled={Boolean(attempt?.pending)}
        >
          {pending ? '正在进入…' : '回到房间'}
          <ArrowRight size={17} />
        </button>
        {room.host === viewer && (
          <EndRoomButton key={room.code} room={room} onEnded={onEnded} />
        )}
      </div>
      {attempt?.code === room.code && attempt.error && (
        <p className="lobby-room-error" role="alert">
          {attempt.error}
        </p>
      )}
    </article>
  );
}
