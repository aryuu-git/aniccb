import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useData } from '../shared/client.js';
import { Character } from '../characters/characters.jsx';
import { ActivityList } from './RoomActivity.jsx';
import { RoundPlayback } from './RoundPlayback.jsx';

function RoundReviewPage({ code, page }) {
  const [entry, , failure] = useData('/rooms/' + code + '/history/' + page);
  if (failure)
    return (
      <p className="review-message error" role="alert">
        {failure}
      </p>
    );
  if (!entry)
    return (
      <p className="review-message" role="status">
        正在打开…
      </p>
    );
  return (
    <div className="review-page" key={page}>
      <header className="review-outcome">
        <Character id={entry.winner ? 'cheer' : 'pages'} sizes="84px" />
        <div>
          <strong>
            {entry.skipped ? '本张已跳过' : entry.winner ? entry.winner + ' 答对了' : '无人答对'}
          </strong>
          <small>题图 · {entry.author}{entry.judge && entry.judge !== entry.author ? ` · ${entry.judge} 代判` : ''}</small>
        </div>
        <span>{entry.tiles} / 25 格</span>
      </header>
      {!entry.skipped && <RoundPlayback entry={entry} code={code} />}
      <div className="review-columns">
        <section>
          <h3>本轮动态</h3>
          {entry.events.length ? (
            <ActivityList events={entry.events} />
          ) : (
            <p className="muted">暂无回合记录</p>
          )}
        </section>
        <section>
          <h3>结算时排名</h3>
          <ol className="review-ranks">
            {entry.standings.map((player) => (
              <li key={player.name}>
                <span>{player.name}</span>
                <b>{player.score}</b>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

export function RoundReview({ code, close }) {
  const dialog = useRef(null);
  const [history, , failure] = useData('/rooms/' + code + '/history');
  const [index, select] = useState(null);
  const current = index === null ? (history?.length ?? 0) - 1 : index;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const round = history?.[current];
  return (
    <dialog
      ref={dialog}
      className="round-review glass"
      aria-label="对局回顾"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="review-header">
        <h2>对局回顾</h2>
        <button className="icon" aria-label="关闭回顾" onClick={close}>
          <X size={18} />
        </button>
      </header>
      {failure && (
        <p className="review-message error" role="alert">
          {failure}
        </p>
      )}
      {!history && !failure && (
        <p className="review-message" role="status">
          正在打开…
        </p>
      )}
      {history?.length === 0 && (
        <p className="review-message">暂无可回顾的回合</p>
      )}
      {round && (
        <>
          <nav className="review-navigation" aria-label="选择回合">
            <button
              className="icon"
              aria-label="上一张记录"
              onClick={() => select(current - 1)}
              disabled={current === 0}
            >
              <ArrowLeft size={18} />
            </button>
            <span>第 {round.round + 1} 张</span>
            <button
              className="icon"
              aria-label="下一张记录"
              onClick={() => select(current + 1)}
              disabled={current >= history.length - 1}
            >
              <ArrowRight size={18} />
            </button>
          </nav>
          <RoundReviewPage key={round.round} code={code} page={round.round} />
        </>
      )}
    </dialog>
  );
}
