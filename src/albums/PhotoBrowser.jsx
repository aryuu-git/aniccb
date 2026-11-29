import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Character } from '../characters/characters.jsx';

export function cardURL(id, size) {
  return (
    '/api/cards/' + encodeURIComponent(id) + (size ? '?width=' + size : '')
  );
}

export function PhotoThumbnail({ id, onClick }) {
  const [state, setState] = useState('loading');
  const [attempt, retry] = useState(0);
  const suffix = attempt ? '&retry=' + attempt : '';
  return (
    <div className="photo-mount" data-state={state}>
      <button className="paper-photo" aria-label="查看题图" onClick={onClick}>
        {state !== 'error' && (
          <img
            key={attempt}
            src={cardURL(id, 320) + suffix}
            srcSet={[320, 640, 960]
              .map((size) => cardURL(id, size) + suffix + ' ' + size + 'w')
              .join(', ')}
            sizes="(max-width:360px) 116px,(max-width:700px) 155px,190px"
            loading="lazy"
            decoding="async"
            alt=""
            onLoad={() => setState('ready')}
            onError={() => setState('error')}
          />
        )}
      </button>
      {state === 'error' && (
        <button
          className="quiet thumb-retry"
          onClick={() => {
            setState('loading');
            retry(attempt + 1);
          }}
        >
          重试缩略图
        </button>
      )}
    </div>
  );
}

export function PhotoBrowser({ cards, id, select, close, remove }) {
  const dialogRef = useRef(null);
  const photoRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [zoom, setZoom] = useState(false);
  const start = useRef(null);
  const index = cards.findIndex((card) => card.id === id);
  const path = cardURL(id) + (retry ? '?retry=' + retry : '');
  const next = (offset) => {
    const card = cards[index + offset];
    if (card) select(card.id);
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    setZoom(false);
    setRetry(0);
    photoRef.current?.scrollTo(0, 0);
  }, [id]);
  useEffect(() => {
    if (index < 0) close();
  }, [index, close]);

  function key(event) {
    if (zoom) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      next(-1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      next(1);
    }
  }

  function swipe(event) {
    if (zoom || !start.current || event.pointerType !== 'touch') return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5)
      next(dx < 0 ? 1 : -1);
  }

  return (
    <dialog
      ref={dialogRef}
      className="photo-browser glass"
      aria-label="浏览我的题图"
      onKeyDown={key}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      <header className="viewer-header">
        <span aria-live="polite">
          {index + 1} / {cards.length}
        </span>
        <button
          type="button"
          className="icon"
          aria-label="关闭预览"
          onClick={close}
        >
          <X size={18} />
        </button>
      </header>
      <div
        className={'viewer-photo' + (zoom ? ' zoomed' : '')}
        ref={photoRef}
        onPointerDown={(event) => {
          if (event.pointerType === 'touch')
            start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerCancel={() => {
          start.current = null;
        }}
        onPointerUp={swipe}
      >
        {!loaded && !failed && (
          <div className="viewer-pending" role="status">
            <Character id="focus" sizes="60px" />
            正在打开原图
          </div>
        )}
        {failed ? (
          <div className="viewer-pending">
            <Character id="oops" sizes="60px" />
            <button
              className="secondary"
              onClick={() => {
                setRetry(retry + 1);
                setFailed(false);
              }}
            >
              重新加载
            </button>
          </div>
        ) : (
          <img
            src={path}
            key={path}
            alt="我的题图"
            decoding="async"
            draggable={false}
            onLoad={() => setLoaded(true)}
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <footer className="viewer-footer">
        <div className="viewer-arrow-group">
          <button
            type="button"
            className="icon"
            aria-label="上一张"
            onClick={() => next(-1)}
            disabled={index <= 0}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            className="icon"
            aria-label="下一张"
            onClick={() => next(1)}
            disabled={index >= cards.length - 1}
          >
            <ArrowRight size={18} />
          </button>
        </div>
        <div className="viewer-text-group">
          <button
            type="button"
            className="quiet"
            disabled={!loaded}
            aria-pressed={zoom}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? '适应窗口' : '原始尺寸'}
          </button>
          <button
            type="button"
            className="quiet danger"
            onClick={() => remove(id)}
          >
            删除
          </button>
        </div>
      </footer>
    </dialog>
  );
}
