import React, { useRef, useState } from 'react';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { api, go, initial, useData } from '../shared/client.js';
import { ShelfSticker } from '../motion/SessionEntrance.jsx';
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
  const [albums, , error] = useData('/decks');
  const [creating, setCreating] = useState(false);
  const [filter, search] = useState('');
  const [failure, fail] = useState('');
  const [busy, wait] = useState(false);
  const { recent, order, changeOrder } = useAlbumPreferences(user.name);
  const list = orderedAlbums(albums ?? [], filter, order);
  const recentAlbums = recent
    .map((id) => albums?.find((album) => album.id === id))
    .filter(Boolean)
    .slice(0, 3);
  async function create(event) {
    event.preventDefault();
    wait(true);
    fail('');
    try {
      const { id } = await api('/decks', 'POST', {
        name: new FormData(event.currentTarget).get('name'),
      });
      go('/decks/' + id);
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="shell albums">
      <header className="album-heading">
        <div>
          <h1>相簿</h1>
          {albums && <span className="album-count">{albums.length} 本</span>}
        </div>
        <ShelfSticker creating={creating} />
        <button
          className="primary"
          onClick={() => {
            setCreating(!creating);
            fail('');
          }}
          aria-expanded={creating}
        >
          {creating ? <X size={17} /> : <Plus size={17} />}{' '}
          {creating ? '取消' : '新建相簿'}
        </button>
      </header>
      {creating && (
        <form className="inline glass" onSubmit={create}>
          <input
            name="name"
            placeholder="相簿名"
            aria-label="相簿名"
            required
            maxLength="28"
            autoFocus
          />
          <button className="primary" disabled={busy}>
            创建
          </button>
        </form>
      )}
      {albums && (
        <div className="shelf-controls">
          <input
            className="album-search"
            aria-label="搜索相簿"
            placeholder="搜索相簿..."
            value={filter}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="相簿排序"
            value={order}
            onChange={(event) => changeOrder(event.target.value)}
          >
            <option value="recent">最近更新</option>
            <option value="name">名称</option>
            <option value="count">张数</option>
          </select>
        </div>
      )}
      {(error || failure) && (
        <p className="error" role="alert">
          {error || failure}
        </p>
      )}
      {albums && list.length === 0 && <p className="muted">没有找到相簿</p>}
      <AlbumShelf
        albums={list}
        recent={recentAlbums}
        filtered={Boolean(filter.trim())}
      />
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
