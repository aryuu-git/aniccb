import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, LogOut } from 'lucide-react';
import { api, go } from '../shared/client.js';
import { Albums, AlbumDetail } from '../albums/Albums.jsx';
import { Lobby } from '../lobby/Lobby.jsx';
import { SessionEntrance } from '../motion/SessionEntrance.jsx';
import { GlassAtmosphere } from '../motion/GlassAtmosphere.jsx';
import { StageCurtain } from '../motion/StageCurtain.jsx';
import '../motion/motion.css';
import '../styles/style.css';
import '../albums/album.css';
import '../styles/studio.css';
import '../styles/theme.css';
import { Room } from '../room/Room.jsx';

function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button
      type="button"
      className="icon"
      title={label}
      aria-label={label}
      {...props}
    >
      <Icon size={19} />
    </button>
  );
}
function Login({ setUser }) {
  const [error, fail] = useState(''),
    [busy, wait] = useState(false);
  async function submit(e) {
    e.preventDefault();
    wait(true);
    fail('');
    try {
      setUser(
        await api('/login', 'POST', Object.fromEntries(new FormData(e.target))),
      );
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="entry">
      <section className="entry-copy glass">
        <div className="entry-brand">AniCCB</div>
        <h1>
          猜猜背<span>.</span>
        </h1>
        <form onSubmit={submit}>
          <label htmlFor="nickname">你的昵称</label>
          <div className="entry-field">
            <input
              id="nickname"
              name="name"
              placeholder="输入昵称"
              autoComplete="nickname"
              minLength="2"
              maxLength="20"
              required
            />
            <button aria-label="进入" disabled={busy}>
              <ArrowRight size={22} />
            </button>
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </form>
      </section>
      <div className="entry-art" aria-hidden="true">
        <div className="art-grid" />
        <div className="art-ring" />
        <div className="art-board">
          {Array.from({ length: 25 }, (_, i) => (
            <i key={i} data-cell={i}></i>
          ))}
        </div>
        <SessionEntrance />
      </div>
    </main>
  );
}

function App() {
  const [path, setPath] = useState(
      location.pathname === '/' ? '/lobby' : location.pathname,
    ),
    [user, setUser] = useState(undefined);
  useEffect(() => {
    const change = () =>
      setPath(location.pathname === '/' ? '/lobby' : location.pathname);
    addEventListener('popstate', change);
    api('/me').then(setUser, () => setUser(null));
    return () => removeEventListener('popstate', change);
  }, []);
  if (user === undefined) return null;
  if (!user)
    return (
      <>
        <GlassAtmosphere />
        <Login setUser={setUser} />
      </>
    );
  const room = path.match(/^\/rooms\/([0-9A-F]{6})$/),
    deck = path.match(/^\/decks\/([a-z0-9-]+)$/);
  return (
    <>
      {path !== '/lobby' && <GlassAtmosphere />}
      {path !== '/lobby' && <StageCurtain routeKey={path} />}
      <header className={path === '/lobby' ? 'top lobby-topbar' : 'top'}>
        <button className="brand" onClick={() => go('/lobby')}>
          {path !== '/lobby' && (
            <span className="brand-dot" aria-hidden="true" />
          )}
          <span>{path === '/lobby' ? 'AniCCB' : '猜猜背'}</span>
          {path !== '/lobby' && <span className="brand-sub">ANICCB</span>}
        </button>
        <nav aria-label="主导航">
          <button
            className={path === '/lobby' || room ? 'active' : ''}
            aria-current={path === '/lobby' ? 'page' : undefined}
            onClick={() => go('/lobby')}
          >
            大厅
          </button>
          <button
            className={!room && path !== '/lobby' ? 'active' : ''}
            onClick={() => go('/decks')}
          >
            相簿
          </button>
        </nav>
        {path === '/lobby' ? (
          <div className="lobby-header-actions">
            <IconButton icon={LogOut} label="退出登录" onClick={() => api('/logout', 'POST').then(() => setUser(null))}/>
          </div>
        ) : (
          <div className="identity">
            <span className="identity-pill">{user.name}</span>
            <IconButton
              icon={LogOut}
              label="退出登录"
              onClick={() => api('/logout', 'POST').then(() => setUser(null))}
            />
          </div>
        )}
      </header>
      {room ? (
        <Room key={room[1]} code={room[1]} user={user} />
      ) : deck ? (
        <AlbumDetail key={deck[1]} id={deck[1]} user={user} />
      ) : path === '/lobby' ? (
        <Lobby user={user} />
      ) : (
        <Albums user={user} />
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
