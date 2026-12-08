import React, { useRef, useState } from 'react';
import { go } from '../shared/client.js';
import { LobbyStage } from './LobbyStage.jsx';
import { LobbyWalkway } from './LobbyWalkway.jsx';
import { LobbyAtmosphere } from './LobbyAtmosphere.jsx';
import { RoomEntry } from './RoomEntry.jsx';
import { RoomsGallery } from './RoomsGallery.jsx';
import { LobbyDock } from './LobbyDock.jsx';
import { AlbumChooser } from './AlbumChooser.jsx';
import { useLobbyChannel } from './useLobbyChannel.js';
import { useRoomAdmission } from './useRoomAdmission.js';
import { stageScene } from './stageScenes.js';
import './lobby.css';
import './stageMotion.css';
import './cover.css';
import { ResumeRoom } from './ResumeRoom.jsx';

export function Lobby({ user }) {
  const [drawer, setDrawer] = useState(false);
  const [typing, setTyping] = useState(false);
  const [otherCode, setOtherCode] = useState(false);
  const [entering, setEntering] = useState(false);
  const navigation = useRef(null);
  React.useEffect(() => () => clearTimeout(navigation.current), []);
  const [choosing, setChoosing] = useState(false);
  const lobby = useLobbyChannel();
  const input = useRef(null);
  const albumTrigger = useRef(null);
  const admission = useRoomAdmission((code) => {
    setEntering(true);
    navigation.current = setTimeout(
      () => go('/rooms/' + code),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 360,
    );
  });
  const scene = stageScene('together');
  const recent = lobby.joined[0];
  const resume = recent && !otherCode;
  function goToEntry() {
    setOtherCode(true);
    requestAnimationFrame(() => {
      const field = input.current;
      if (!field) return;
      const cells = field.closest('.room-code-field');
      field.focus({ preventScroll: true });
      field.setSelectionRange(field.value.length, field.value.length);
      cells.scrollIntoView({ block: 'center' });
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        cells.getAnimations().forEach(animation => animation.cancel());
        cells.animate(
          [{ outline: '2px solid #303e7a', outlineOffset: '5px' }, { outline: '2px solid #303e7a', outlineOffset: '1px' }],
          { duration: 560, iterations: 2, easing: 'steps(2, end)' },
        );
      }
    });
  }
  function openAlbums(event) {
    albumTrigger.current = event.currentTarget;
    admission.cancel();
    setDrawer(false);
    setChoosing(true);
  }
  function closeAlbums() {
    setChoosing(false);
    lobby.refresh();
    requestAnimationFrame(() => {
      const trigger = albumTrigger.current;
      if (
        trigger?.isConnected &&
        trigger.getClientRects().length &&
        getComputedStyle(trigger).visibility === 'visible'
      ) {
        trigger.focus({ preventScroll: true });
      } else {
        document
          .getElementById('lobby-open-albums')
          ?.focus({ preventScroll: true });
      }
    });
  }
  return (
    <main
      className="lobby-shell album-lobby"
      inert={entering || undefined}
      data-entering={entering}
      style={{
        '--stage-light': scene.paper,
        '--stage-accent': scene.flare,
        '--stage-ink': scene.ink,
      }}
    >
      <LobbyAtmosphere lobby={lobby} setDrawer={setDrawer} composing={drawer} paused={typing || choosing || entering}/>
      <div className="cover-spread">
        <LobbyStage />
        <div
          className="cover-ticket"
          onFocus={(e) => setTyping(e.target.tagName === 'INPUT')}
          onBlur={() => setTyping(false)}
        >
          {resume ? (
            <section id="lobby-entry" className="lobby-entry">
              <ResumeRoom
                room={recent}
                onJoin={(code) => admission.enter(code, 'card')}
                attempt={admission.cardAttempt}
                viewer={user.name}
                onEnded={lobby.refresh}
              />
              <button className="quiet" onClick={goToEntry}>
                输入其他房间码
              </button>
              <button
                id="lobby-open-albums"
                className="lobby-open-albums"
                onClick={openAlbums}
              >
                选相簿开房
              </button>
            </section>
          ) : (
            <RoomEntry
              ref={input}
              admission={admission}
              onOpenAlbums={openAlbums}
            />
          )}
        </div>
        <div className="cover-directory">
          <RoomsGallery
            state={{
              ...lobby,
              joined: resume ? lobby.joined.slice(1) : lobby.joined,
            }}
            onJoin={(code) => admission.enter(code, 'card')}
            cardAttempt={admission.cardAttempt}
            onEmpty={goToEntry}
            viewer={user.name}
            suppressedCode={resume ? recent.code : null}
          />
        </div>
      </div>
      <LobbyWalkway />
      {entering && (
        <div className="cover-exit" aria-hidden="true">
          {Array.from({ length: 25 }, (_, i) => (
            <i
              key={i}
              style={{
                animationDelay:
                  (Math.abs((i % 5) - 2) + Math.abs(Math.floor(i / 5) - 2)) *
                    24 +
                  'ms',
              }}
            />
          ))}
        </div>
      )}
      <LobbyDock
        onJoin={resume ? () => admission.enter(recent.code, 'card') : goToEntry}
        returning={Boolean(resume)}
        onOpenAlbums={openAlbums}
        suspended={choosing || drawer}
      />
      {choosing && (
        <AlbumChooser
          user={user.name}
          close={closeAlbums}
          trigger={albumTrigger.current}
        />
      )}
    </main>
  );
}
