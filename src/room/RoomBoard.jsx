import React, { useEffect, useState } from 'react';
import { Character } from '../characters/characters.jsx';
import { RevealPulse } from './RevealPulse.jsx';

const gridSize = 5;
const positions = Array.from({ length: gridSize ** 2 }, (_, index) => index);
function cost(position) {
  const row = Math.floor(position / gridSize);
  const column = position % gridSize;
  return (
    1 + 2 * Math.min(row, column, gridSize - 1 - row, gridSize - 1 - column)
  );
}

function RoomImage({ src, full = false }) {
  const [error, setError] = useState(false);
  const [attempt, retry] = useState(0);
  return (
    <>
      {!error && (
        <img
          src={src + (attempt ? '?retry=' + attempt : '')}
          alt={full ? '本轮原图' : ''}
          decoding="async"
          onError={() => setError(true)}
        />
      )}
      {error && full && (
        <div className="room-photo-error">
          <Character id="oops" sizes="68px" />
          <button
            type="button"
            className="secondary"
            onClick={() => {
              retry(attempt + 1);
              setError(false);
            }}
          >
            重载原图
          </button>
        </div>
      )}
      {error && !full && (
        <button
          type="button"
          className="tile-retry"
          aria-label="重载这格"
          onClick={() => {
            retry(attempt + 1);
            setError(false);
          }}
        >
          重载
        </button>
      )}
    </>
  );
}

function BoardCells({ base, tiles, enabled, onFlip }) {
  const [pending, setPending] = useState(null);
  useEffect(() => {
    if (!enabled || tiles.includes(pending)) setPending(null);
  }, [enabled, tiles, pending]);
  useEffect(() => {
    if (pending === null) return;
    const timeout = setTimeout(() => setPending(null), 1300);
    return () => clearTimeout(timeout);
  }, [pending]);
  return positions.map((position) => {
    const opened = tiles.includes(position);
    const points = cost(position);
    return opened ? (
      <div className="tile revealed-tile" key={position}>
        <RoomImage src={base + position} />
        {tiles.at(-1) === position && (
          <RevealPulse position={position} cost={points} />
        )}
      </div>
    ) : (
      <button
        type="button"
        key={position}
        className={'tile cost-' + points}
        aria-label={'翻开第 ' + (position + 1) + ' 格，扣 ' + points + ' 分'}
        data-pending={pending === position}
        disabled={!enabled || pending !== null}
        onClick={() => {
          setPending(position);
          onFlip(position);
        }}
      >
        <i />
      </button>
    );
  });
}

export function RoomBoard({ room, code, canFlip, settled, onFlip }) {
  const base = '/api/rooms/' + code + '/' + room.round + '/';
  return (
    <>
      <div
        className="round-line"
        aria-label={'第 ' + (room.round + 1) + ' 张，共 ' + room.rounds + ' 张'}
      >
        <span>
          {room.round + 1} / {room.rounds}
        </span>
        <div>
          <i style={{ width: ((room.round + 1) / room.rounds) * 100 + '%' }} />
        </div>
        <span>{room.tiles.length} / 25</span>
      </div>
      <div className="board-wrap">
        <div
          key={room.round}
          className={'board' + (settled ? ' revealed' : '')}
          style={{ aspectRatio: room.ratio, '--ratio': room.ratio }}
        >
          {settled ? (
            <RoomImage full key={base} src={base + 'full'} />
          ) : (
            <BoardCells
              base={base}
              tiles={room.tiles}
              enabled={canFlip}
              onFlip={onFlip}
            />
          )}
        </div>
      </div>
    </>
  );
}
