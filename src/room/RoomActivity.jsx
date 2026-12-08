import React from 'react';
import { Character } from '../characters/characters.jsx';

const appearances = {
  flip: { label: '翻格', tone: 'blue' },
  buzz: { label: '抢答', tone: 'pink' },
  wrong: { label: '继续翻牌', tone: 'purple' },
  correct: { label: '答对', tone: 'rose' },
  reveal: { label: '揭晓', tone: 'blue' },
  skip: { label: '已跳过，退回翻格分', tone: 'blue' },
};

function ActivityLine({ event }) {
  const appearance = appearances[event.type];
  if (!appearance) return null;
  return (
    <li className="activity-line" data-tone={appearance.tone}>
      <span className="activity-point" />
      <span className="activity-name">{event.name || appearance.label}</span>
      {event.name && (
        <span className="activity-action">{appearance.label}</span>
      )}
      {event.type === 'flip' && <b>−{event.points}</b>}
      {event.type === 'correct' && <b>+{event.points}</b>}
    </li>
  );
}

export function ActivityList({ events, limit }) {
  const items = limit ? events.slice(-limit).reverse() : events;
  return (
    <ol className="activity-list">
      {items.map((event) => (
        <ActivityLine key={event.id} event={event} />
      ))}
    </ol>
  );
}

export function RoomActivity({ events = [] }) {
  if (!events.length) return null;
  const last = events.at(-1);
  return (
    <section className="room-activity glass" aria-label="本轮动态">
      <header className="activity-heading">
        <h2>本轮动态</h2>
        <Character
          key={last.id}
          id={
            last.type === 'buzz'
              ? 'rush'
              : last.type === 'correct'
                ? 'cheer'
                : 'peek'
          }
          sizes="42px"
        />
      </header>
      <ActivityList events={events} limit={4} />
    </section>
  );
}
