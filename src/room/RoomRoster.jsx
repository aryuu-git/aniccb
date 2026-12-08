import React from 'react';
import { ScoreTicker } from './ScoreTicker.jsx';
import { initial } from '../shared/client.js';

function listPlayers(room, waiting) {
  if (waiting)
    return room.players
      .slice()
      .sort(
        (a, b) => Number(b.name === room.host) - Number(a.name === room.host),
      );
  return room.players.slice().sort((a, b) => {
    if (!room.ownerJudges && a.name === room.host) return 1;
    if (!room.ownerJudges && b.name === room.host) return -1;
    return b.score - a.score;
  });
}

export function RoomRoster({ room, user }) {
  const waiting = room.phase === 'waiting';
  const active = room.phase === 'playing' ? room.order[room.turnIndex] : null;
  const players = listPlayers(room, waiting);
  const heading = waiting ? '玩家' : room.phase === 'finished' ? '最终比分' : '排行榜';
  return (
    <aside className="standings glass" aria-label={heading}>
      <h2>{heading}</h2>
      {players.map((player) => {
        const host = player.name === room.host;
        return (
          <div
            key={player.name}
            className={'player' + (player.name === active ? ' current' : '')}
            data-offline={!player.online}
            aria-current={player.name === active ? 'true' : undefined}
          >
            <i
              className={'avatar' + (player.online ? ' online' : '')}
              aria-label={player.online ? '在线' : '离线'}
            >
              {initial(player.name)}
            </i>
            <span>
              {player.name}
              {(host || player.name === user || (!waiting && player.name === room.author)) && (
                <small>{[
                  host && '房主',
                  !waiting && player.name === room.author && '牌主',
                  player.name === user && '你',
                ].filter(Boolean).join(' · ')}</small>
              )}
            </span>
            {!waiting && (room.ownerJudges || !host) && <ScoreTicker score={player.score} />}
          </div>
        );
      })}
    </aside>
  );
}
