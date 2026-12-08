import React, { useRef, useState } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { api, go, initial, useData } from '../shared/client.js';
import { AlbumBanner } from './AlbumBanner.jsx';
import { AlbumReadiness } from '../motion/AlbumReadiness.jsx';
import { UploadPanel } from './UploadPanel.jsx';
import { AlbumShelf } from './AlbumShelf.jsx';
import {
  markAlbumOpened,
  orderedAlbums,
  useAlbumPreferences,
} from './albumPreferences.js';
import { PhotoBrowser, PhotoThumbnail } from './PhotoBrowser.jsx';
import { useUploads } from './uploads.js';

export function Albums({ user }) {
  const [catalog, refresh, error] = useData('/decks');
  const [created, setCreated] = useState([]);
  const albums = catalog && [
    ...created.filter(album => !catalog.some(entry => entry.id === album.id)),
    ...catalog,
  ];
  const [creating, setCreating] = useState(false);
  const [createPulse, setCreatePulse] = useState(0);
  const [confirmation, setConfirmation] = useState('');
  const createInput = useRef(null);
  React.useEffect(() => {
    if (creating) createInput.current?.focus({ preventScroll: true });
  }, [creating]);
  const [filter, search] = useState('');
  const [failure, fail] = useState('');
  const [busy, wait] = useState(false);
  const { recent, order, changeOrder } = useAlbumPreferences(user.name);
  const list = orderedAlbums(albums ?? [], filter, order);
  const searchInput = useRef(null);
  const lastOpened = recent.find(id => albums?.some(album => album.id === id));
  const totalImages = albums?.reduce((sum, album) => sum + album.total, 0);
  async function create(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const name = new FormData(form).get('name').trim();
    wait(true);
    fail('');
    try {
      const { id } = await api('/decks', 'POST', { name });
      setCreated(current => [{ id, name, total: 0, preview: [] }, ...current]);
      setConfirmation('已创建相簿 ' + name);
      search('');
      setCreating(false);
      form.reset();
      void refresh();
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="shell albums">
      <AlbumBanner albums={albums} images={totalImages} creating={creating} onToggle={() => {
        setCreating(!creating);
        fail('');
      }} />
      <div className="album-create-drawer" data-open={creating} inert={!creating || undefined}>
        <div className="album-create-inner">
          <form className="inline album-create" id="album-create" onSubmit={create}>
            {createPulse > 0 && creating && <span key={createPulse} className="album-create-pulse" aria-hidden="true" />}
            <input
              ref={createInput}
              name="name"
              placeholder="相簿名"
              aria-label="相簿名"
              required
              maxLength="28"
            />
            <button className="album-paper-button" disabled={busy}>创建</button>
          </form>
        </div>
      </div>
      <span className="sr-only" role="status">{confirmation}</span>
      {albums?.length > 0 && (
        <div className="shelf-controls">
          <div className="album-search-box">
            <input
              ref={searchInput}
              className="album-search"
              aria-label="搜索相簿"
              placeholder="搜索相簿…"
              value={filter}
              onChange={event => search(event.target.value)}
            />
            {filter && <button type="button" aria-label="清空相簿搜索" onClick={() => {
              search('');
              searchInput.current?.focus();
            }}><X size={16} /></button>}
          </div>
          <select
            aria-label="相簿排序"
            value={order}
            onChange={(event) => changeOrder(event.target.value)}
          >
            <option value="recent">最近更新</option>
            <option value="count">图片最多</option>
            <option value="name">名称排序</option>
          </select>
        </div>
      )}
      {(error || failure) && (
        <p className="error" role="alert">
          {error || failure}
        </p>
      )}
      {albums?.length === 0 && (
        <section className="albums-empty" aria-label="还没有相簿">
          <img src="/album-empty-mascot.webp" width="112" height="112" alt="" />
          <p className="album-empty-caption"><span aria-hidden="true">( ˘ω˘ )</span>还没有创建相簿哦</p>
          <button type="button" className="album-paper-button create-first-btn" aria-controls="album-create" onClick={() => {
            setCreatePulse(value => value + 1);
            setCreating(true);
            if (creating) createInput.current?.focus({ preventScroll: true });
          }}><Plus size={17} />创建第一本相簿</button>
        </section>
      )}
      {albums?.length > 0 && list.length === 0 && <p className="album-search-empty" role="status">没有找到相簿</p>}
      <AlbumShelf albums={list} lastOpened={lastOpened} />
    </main>
  );
}

export function AlbumDetail({ id, user }) {
  const [album, refresh, loadError] = useData('/decks/' + id);
  const queue = useUploads(id, refresh);
  React.useEffect(() => {
    markAlbumOpened(user.name, id);
  }, [user.name, id]);
  const [failure, fail] = useState('');
  const [preview, view] = useState(null);
  const [removing, confirm] = useState(null);
  const [editing, edit] = useState(false);
  const [busy, wait] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const depth = useRef(0);
  async function action(fn) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      await fn();
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  if (!album)
    return (
      <main className="shell">
        <p>{loadError || '正在打开相簿…'}</p>
      </main>
    );
  return (
    <main className="shell album-detail">
      <button className="back-link" onClick={() => go('/decks')}>
        <ArrowLeft size={16} />
        相簿
      </button>
      <div className="album-spread">
        <aside className="album-index">
          {editing ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const name = new FormData(event.currentTarget).get('name');
                action(async () => {
                  await api('/decks/' + id, 'PATCH', { name });
                  await refresh();
                  edit(false);
                });
              }}
            >
              <input
                name="name"
                aria-label="相簿名"
                defaultValue={album.name}
                required
                maxLength="28"
                autoFocus
              />
              <div className="inline-actions">
                <button
                  className="quiet"
                  type="button"
                  onClick={() => edit(false)}
                >
                  取消
                </button>
                <button className="quiet" disabled={busy}>
                  保存
                </button>
              </div>
            </form>
          ) : (
            <>
              <h1>{album.name}</h1>
              {album.owner === user.name && (
                <button className="quiet rename" onClick={() => edit(true)}>
                  改名
                </button>
              )}
            </>
          )}
          <p className="album-total">{album.total} 张</p>
          <button
            className="primary open-room"
            disabled={!album.total || busy}
            onClick={() =>
              action(async () =>
                go(
                  '/rooms/' + (await api('/rooms', 'POST', { deck: id })).code,
                ),
              )
            }
          >
            开房
          </button>
          <div className="album-contributors">
            <h2>贡献者</h2>
            {album.contributors.map((person) => (
              <div key={person.owner} className="contributor">
                <span className="avatar">{initial(person.owner)}</span>
                <span>{person.owner}</span>
                <b>{person.total}</b>
              </div>
            ))}
          </div>
          <AlbumReadiness
            count={album.total}
            own={album.mine.length}
            dragging={dragging}
            uploading={queue.busy}
          />
        </aside>
        <section
          className={'album-paper' + (dragging ? ' dragging' : '')}
          onDragEnter={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              depth.current++;
              setDragging(true);
            }
          }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              e.dataTransfer.dropEffect = queue.busy ? 'none' : 'copy';
            }
          }}
          onDragLeave={() => {
            depth.current = Math.max(0, depth.current - 1);
            if (!depth.current) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            depth.current = 0;
            setDragging(false);
            queue.add(e.dataTransfer.files);
          }}
        >
          <header className="paper-heading">
            <h2>
              我的牌 <small>{album.mine.length}</small>
            </h2>
          </header>
          {(failure || loadError) && (
            <p className="error" role="alert">
              {failure || loadError}
            </p>
          )}
          <UploadPanel queue={queue} />
          <input
            ref={input}
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            tabIndex="-1"
            aria-label="加牌文件"
            onChange={(e) => {
              queue.add(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="paper-grid">
            <button
              className="photo-add"
              onClick={() => input.current?.click()}
              disabled={queue.busy}
            >
              <Plus size={23} />
              加牌
            </button>
            {album.mine.map((card) => (
              <PhotoThumbnail
                id={card.id}
                key={card.id}
                onClick={() => view(card.id)}
              />
            ))}
          </div>
        </section>
      </div>
      {preview && (
        <PhotoBrowser
          cards={album.mine}
          id={preview}
          select={view}
          close={() => view(null)}
          remove={(id) => {
            confirm(id);
            view(null);
          }}
        />
      )}
      {removing && (
        <dialog open className="overlay" aria-label="删除题图">
          <div className="glass confirmation">
            <h2>删除这张牌？</h2>
            {failure && <p className="error">{failure}</p>}
            <button className="secondary" onClick={() => confirm(null)}>
              取消
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                action(async () => {
                  await api('/cards/' + removing, 'DELETE');
                  confirm(null);
                  await refresh();
                })
              }
            >
              删除
            </button>
          </div>
        </dialog>
      )}
    </main>
  );
}
