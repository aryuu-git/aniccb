import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight } from 'lucide-react';
import { api, go } from '../shared/client.js';
import { Albums, AlbumDetail } from '../albums/Albums.jsx';
import { Header } from './Header.jsx';
import { Lobby } from '../lobby/Lobby.jsx';
import { SessionEntrance } from '../motion/SessionEntrance.jsx';
import { StageCurtain } from '../motion/StageCurtain.jsx';
import '../motion/motion.css';
import '../styles/style.css';
import '../albums/album.css';
import '../styles/studio.css';
import '../styles/theme.css';
import { Room } from '../room/Room.jsx';
import '../styles/paper-ui.css';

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
        <Login setUser={setUser} />
      </>
    );
  const room = path.match(/^\/rooms\/([0-9A-F]{6})$/),
    deck = path.match(/^\/decks\/([a-z0-9-]+)$/);
  return (
    <>
      {room && <StageCurtain routeKey={path} />}
      <Header view={path === '/lobby' ? 'lobby' : room ? 'room' : 'albums'} name={user.name}
        onLogout={() => api('/logout', 'POST').then(() => setUser(null))}/>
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
