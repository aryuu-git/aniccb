import React, { useRef, useState } from 'react';
import { ArrowUpRight, RotateCw, Search, Users, X } from 'lucide-react';
import { ResumeRoom } from './ResumeRoom.jsx';
import { searchRooms } from './roomSearch.js';

function RoomCards({ rooms, onJoin, cardAttempt, returning = false }) {
  return (
    <ul className="lobby-room-list">
      {rooms.map((room) => (
        <li
          key={room.code}
          className={returning ? 'lobby-room-return' : undefined}
        >
          <button
            type="button"
            onClick={() => onJoin(room.code)}
            aria-busy={cardAttempt?.code === room.code && cardAttempt.pending}
            disabled={Boolean(cardAttempt?.pending)}
          >
            <span>
              <strong>{room.deckName}</strong>
              <small>
                {room.code} · {room.host}
              </small>
            </span>
            <span className="lobby-room-people">
              {returning && (
                <span className="lobby-room-phase">
                  {room.phase === 'waiting' ? '待开局' : '进行中'}
                </span>
              )}
              <Users size={15} aria-label="在线人数" />
              <span key={room.count} className="lobby-room-online">{room.count}</span>
              <ArrowUpRight
                className="lobby-room-arrow"
                size={17}
                aria-hidden="true"
              />
            </span>
          </button>
          {cardAttempt?.code === room.code && cardAttempt.error && (
            <p className="lobby-room-error" role="alert">
              {cardAttempt.error}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function RoomsGallery({
  state,
  onJoin,
  onEmpty,
  cardAttempt,
  suppressedCode,
}) {
  const { rooms, joined, loading, refreshing, directoryError, refresh } = state;
  const [latest, ...otherRooms] = joined;
  const [query, setQuery] = useState('');
  const search = useRef(null);
  const results = searchRooms(rooms, query);
  const filtered = Boolean(query.trim());
  function clearSearch() {
    setQuery('');
    search.current?.focus();
  }
  return (
    <>
      {latest && (
        <section
          className="lobby-rooms lobby-joined"
          aria-labelledby="lobby-joined-heading"
        >
          <header>
            <h2 id="lobby-joined-heading">返回房间</h2>
          </header>
          <ResumeRoom room={latest} onJoin={onJoin} attempt={cardAttempt} />
          {otherRooms.length > 0 && (
            <RoomCards
              rooms={otherRooms}
              onJoin={onJoin}
              cardAttempt={cardAttempt}
              returning
            />
          )}
        </section>
      )}
      <section className="lobby-rooms" aria-labelledby="lobby-rooms-heading">
        <header>
          <h2 id="lobby-rooms-heading">
            开放房间{' '}
            {rooms.length > 0 && (
              <small>
                {filtered
                  ? results.length + ' / ' + rooms.length
                  : rooms.length}
              </small>
            )}
          </h2>
          <button
            type="button"
            className="lobby-refresh"
            aria-label="刷新房间"
            aria-disabled={refreshing}
            onClick={refreshing ? undefined : refresh}
          >
            <RotateCw size={18} />
          </button>
        </header>
        {(rooms.length >= 5 || query) && (
          <div className="lobby-room-search">
            <Search size={16} aria-hidden="true" />
            <input
              ref={search}
              type="search"
              aria-label="搜索开放房间"
              placeholder="相簿名、房主或房间码"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" aria-label="清空搜索" onClick={clearSearch}>
                <X size={16} />
              </button>
            )}
          </div>
        )}
        <div className="lobby-room-content">
          {directoryError && (
            <p className="lobby-directory-error" role="alert">
              {directoryError}
            </p>
          )}
          {loading && !rooms.length && !directoryError && (
            <p className="lobby-no-rooms" role="status">
              正在查找房间…
            </p>
          )}
          {results.length > 0 && (
            <RoomCards
              rooms={results}
              onJoin={onJoin}
              cardAttempt={cardAttempt}
            />
          )}
          {!loading && filtered && !results.length && !directoryError && (
            <div className="lobby-no-rooms">
              <span role="status">没有符合搜索的房间</span>
              <button type="button" onClick={clearSearch}>
                清空搜索
              </button>
            </div>
          )}
          {!loading && !filtered && !rooms.length && (
            <div className="lobby-no-rooms">
              {!directoryError && <span>暂无开放房间</span>}
              <button type="button" onClick={onEmpty}>
                用房间码加入
              </button>
            </div>
          )}
        </div>
      </section>
      {cardAttempt?.error &&
        cardAttempt.code !== suppressedCode &&
        ![...results, ...joined].some(
          (room) => room.code === cardAttempt.code,
        ) && (
          <p className="lobby-directory-error" role="alert">
            {cardAttempt.code} · {cardAttempt.error}
          </p>
        )}
    </>
  );
}
