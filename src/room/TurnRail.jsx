import React from 'react';
import { initial } from '../shared/client.js';

function upcoming(order, index) {
  return order.slice(index).concat(order.slice(0, index));
}

export function TurnRail({ room, viewer }) {
  if (
    !['playing', 'buzzed'].includes(room.phase) ||
    (room.phase === 'buzzed' && room.beforeBuzz === 'open')
  )
    return null;
  const players = new Map(room.players.map((player) => [player.name, player]));
  const order = upcoming(room.order, room.turnIndex).filter(
    (name) => players.get(name)?.online,
  );
  if (!order.length) return null;
  return (
    <ol className="turn-rail glass" aria-label="翻牌顺序">
      {order.map((name, index) => (
        <li
          key={name}
          data-current={index === 0}
          aria-current={index === 0 ? 'step' : undefined}
        >
          <span className="rail-avatar" aria-hidden="true">
            {initial(name)}
          </span>
          <span className="rail-name">{name === viewer ? '你' : name}</span>
        </li>
      ))}
    </ol>
  );
}
