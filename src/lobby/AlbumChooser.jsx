import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import { api, go, useData } from '../shared/client.js';
import { Character } from '../characters/characters.jsx';
import { RoomInvitation } from './RoomInvitation.jsx';
import {
  markAlbumOpened,
  orderedAlbums,
  useAlbumPreferences,
} from '../albums/albumPreferences.js';

export function AlbumChooser({ close, user, trigger }) {
  const dialog = useRef(null);
  const invitationHeading = useRef(null);
  const searchField = useRef(null);
  const submitting = useRef(false);
  const backdropPress = useRef(false);
  const [albums, refresh, loadError] = useData('/decks');
  const [search, setSearch] = useState('');
  const [selected, select] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [invitation, setInvitation] = useState(null);
  const { recent } = useAlbumPreferences(user);
  const matching = albums && orderedAlbums(albums, search, 'recent');
  const recentIds = new Set(recent);
  const recentMatches = recent.flatMap(
    (id) => matching?.find((album) => album.id === id) ?? [],
  );
  const otherMatches = matching?.filter((album) => !recentIds.has(album.id));
  const chosen = albums?.find(
    (album) => album.id === selected && album.total > 0,
  );

  useEffect(() => {
    const element = dialog.current;
    if (trigger) {
      const rect = trigger.getBoundingClientRect();
      element.style.setProperty(
        '--chooser-anchor-x',
        rect.left + rect.width / 2 + 'px',
      );
      element.style.setProperty(
        '--chooser-anchor-y',
        rect.top + rect.height / 2 + 'px',
      );
    }
    element.showModal();
    const viewport = window.visualViewport;
    function fitViewport() {
      if (!viewport) return;
      const height = Math.floor(viewport.height);
      const bottom = Math.max(
        0,
        Math.round(window.innerHeight - viewport.height - viewport.offsetTop),
      );
      element.style.setProperty('--chooser-viewport', height + 'px');
      element.style.setProperty('--chooser-keyboard-inset', bottom + 'px');
      element.toggleAttribute('data-compact-height', height < 440);
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);
    return () => {
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
      element.close();
    };
  }, [trigger]);

  useEffect(() => {
    if (invitation) invitationHeading.current?.focus();
  }, [invitation]);

  async function open(event) {
    event.preventDefault();
    if (!chosen || submitting.current || invitation) return;
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      const room = await api('/rooms', 'POST', { deck: chosen.id });
      markAlbumOpened(user, chosen.id);
      setInvitation(room.code);
    } catch (failure) {
      setError(failure.message);
      await refresh();
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <dialog
      className="lobby-chooser"
      ref={dialog}
      aria-labelledby="chooser-heading"
      onPointerDown={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        backdropPress.current =
          event.target === event.currentTarget &&
          (event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom);
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          backdropPress.current &&
          !submitting.current
        )
          close();
        backdropPress.current = false;
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting.current) close();
      }}
    >
      <form onSubmit={open}>
        <header>
          <Character id="pages" sizes="60px" />
          <h2 id="chooser-heading" ref={invitationHeading} tabIndex={-1}>
            {invitation ? '邀请好友' : '选相簿开房'}
          </h2>
          <button
            type="button"
            className="lobby-refresh"
            aria-label="关闭"
            onClick={close}
            disabled={pending}
          >
            <X size={18} />
          </button>
        </header>
        {invitation ? (
          <RoomInvitation
            code={invitation} albumName={chosen?.name}
            onEnter={() => go('/rooms/' + invitation)}
          />
        ) : (
          <>
            {albums?.length >= 6 && (
              <div className="chooser-search">
                <Search size={17} aria-hidden="true" />
                <input
                  ref={searchField}
                  type="search"
                  aria-label="搜索相簿"
                  placeholder="搜索相簿"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  disabled={pending}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="清空相簿搜索"
                    disabled={pending}
                    onClick={() => {
                      setSearch('');
                      searchField.current?.focus();
                    }}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            )}
            {!albums && !loadError && <p role="status">正在打开相簿…</p>}
            {loadError && (
              <p role="alert">
                {loadError}{' '}
                <button type="button" className="quiet" onClick={refresh}>
                  重试
                </button>
              </p>
            )}
            {matching?.length === 0 && (
              <p className="chooser-empty" role="status">
                {search.trim() ? '没有符合的相簿' : '还没有相簿'}
              </p>
            )}
            {matching?.length > 0 && (
              <div className="chooser-scroll">
                <fieldset disabled={pending}>
                  <legend className="sr-only">相簿</legend>
                  <AlbumOptions
                    albums={recentMatches}
                    selected={selected}
                    select={select}
                    heading="最近打开"
                  />
                  <AlbumOptions
                    albums={otherMatches}
                    selected={selected}
                    select={select}
                    heading={recentMatches.length ? '其他相簿' : null}
                  />
                </fieldset>
              </div>
            )}
            {error && (
              <p className="admission-error" role="alert">
                {error}
              </p>
            )}
            <footer className="chooser-footer">
              {chosen && (
                <div className="chooser-selection">
                  <strong>{chosen.name}</strong>
                  <small>{chosen.total} 张</small>
                </div>
              )}
              <div className="chooser-actions">
                <button
                  type="button"
                  className="quiet"
                  onClick={() => go('/decks')}
                  disabled={pending}
                >
                  管理相簿
                </button>
                <button
                  type="submit"
                  className="lobby-primary"
                  disabled={!chosen || pending}
                >
                  {pending ? '正在开房…' : '开房'}
                  <ArrowRight size={18} />
                </button>
              </div>
            </footer>
          </>
        )}
      </form>
    </dialog>
  );
}

function AlbumOptions({ albums, selected, select, heading }) {
  if (!albums?.length) return null;
  return (
    <div className="chooser-group">
      {heading && <h3>{heading}</h3>}
      {albums.map((album) => (
        <label key={album.id}>
          <input
            type="radio"
            name="album"
            value={album.id}
            checked={selected === album.id}
            disabled={album.total === 0}
            onChange={() => select(album.id)}
          />
          <strong>{album.name}</strong>
          <small>{album.total ? album.total + ' 张' : '还没有牌'}</small>
          <span className="chooser-check" aria-hidden="true">
            {selected === album.id && <Check size={17} />}
          </span>
        </label>
      ))}
    </div>
  );
}
