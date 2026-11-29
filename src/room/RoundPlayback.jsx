import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { Character } from '../characters/characters.jsx';

const labels = {
  flip: '翻格',
  buzz: '抢答',
  correct: '答对',
  wrong: '继续翻牌',
  reveal: '揭晓',
};
const stickers = {
  buzz: 'rush',
  correct: 'cheer',
  wrong: 'oops',
  reveal: 'peek',
};

export function RoundPlayback({ entry, code }) {
  const [cursor, seek] = useState(0);
  const [running, play] = useState(false);
  const [photo, showPhoto] = useState(false);
  const [failed, fail] = useState(false);
  const events = entry.events.slice(0, cursor);
  const length = entry.events.length;
  const opened = new Set(
    events
      .filter((event) => event.type === 'flip')
      .map((event) => event.position),
  );
  const last = events.at(-1);
  const path = '/api/rooms/' + code + '/history/' + entry.round + '/photo';

  useEffect(() => {
    if (!running || cursor >= length) return;
    const timer = setTimeout(() => {
      seek(cursor + 1);
      if (cursor + 1 === length) play(false);
    }, 700);
    return () => clearTimeout(timer);
  }, [running, cursor, length]);

  function jump(value) {
    play(false);
    showPhoto(false);
    seek(value);
  }

  function toggle() {
    if (running) {
      play(false);
      return;
    }
    if (cursor === length) seek(0);
    showPhoto(false);
    play(true);
  }

  return (
    <section className="round-playback" aria-label="逐格复盘">
      <div
        className="playback-film"
        style={{ aspectRatio: entry.ratio || 1.3 }}
      >
        {!failed && (
          <img
            src={path}
            alt={photo ? '本轮揭晓题图' : ''}
            onError={() => fail(true)}
          />
        )}
        {!photo && (
          <div className="playback-mask" aria-hidden="true">
            {Array.from({ length: 25 }, (_, index) => (
              <i
                key={index}
                data-open={opened.has(index)}
                data-latest={last?.position === index}
              />
            ))}
          </div>
        )}
        {failed && <span className="playback-missing">题图暂不可用</span>}
      </div>
      <div className="playback-caption" role="status">
        {last && stickers[last.type] && (
          <Character key={last.id} id={stickers[last.type]} sizes="42px" />
        )}
        {last ? (
          <span>
            {last.name} {labels[last.type]}
            {last.points
              ? (last.type === 'flip' ? ' −' : ' +') + last.points
              : ''}
          </span>
        ) : (
          <span>开局</span>
        )}
        <b>
          {cursor} / {length}
        </b>
      </div>
      <input
        type="range"
        aria-label="复盘进度"
        value={cursor}
        min={0}
        max={Math.max(1, length)}
        disabled={!length}
        onChange={(event) => jump(Number(event.target.value))}
      />
      <div className="playback-actions">
        <button
          className="icon"
          aria-label="上一步"
          disabled={!cursor}
          onClick={() => jump(cursor - 1)}
        >
          <ArrowLeft size={17} />
        </button>
        <button className="secondary" disabled={!length} onClick={toggle}>
          {running ? <Pause size={16} /> : <Play size={16} />}{' '}
          {running ? '暂停' : '播放'}
        </button>
        <button
          className="icon"
          aria-label="下一步"
          disabled={cursor >= length}
          onClick={() => jump(cursor + 1)}
        >
          <ArrowRight size={17} />
        </button>
        <button
          className="quiet playback-original"
          aria-pressed={photo}
          disabled={failed}
          onClick={() => {
            play(false);
            showPhoto(!photo);
          }}
        >
          {photo ? '回到复盘' : '看原图'}
        </button>
      </div>
    </section>
  );
}
