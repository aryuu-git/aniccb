import React, { useRef, useState } from 'react';
import { go } from '../shared/client.js';
import { LobbyStage } from './LobbyStage.jsx';
import { RoomEntry } from './RoomEntry.jsx';
import { RoomsGallery } from './RoomsGallery.jsx';
import { LobbyDock } from './LobbyDock.jsx';
import { AlbumChooser } from './AlbumChooser.jsx';
import { useLobbyChannel } from './useLobbyChannel.js';
import { useRoomAdmission } from './useRoomAdmission.js';
import { saveMascot, savedMascot, stageScene } from './stageScenes.js';
import './lobby.css';
import './stageMotion.css';

export function Lobby({ user }) {
  const [mascot, select] = useState(() => savedMascot(undefined, user.name));
  const [displayedMascot, setDisplayedMascot] = useState(mascot);
  const [signal, animate] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const lobby = useLobbyChannel();
  const input = useRef(null);
  const albumTrigger = useRef(null);
  const admission = useRoomAdmission((code) => go('/rooms/' + code));
  const scene = stageScene(displayedMascot);
  function chooseMascot(id) {
    select(id);
    saveMascot(undefined, user.name, id);
  }
  function react(text, onSent) {
    lobby.send(mascot, text, () => {
      animate((value) => value + 1);
      onSent?.();
    });
  }
  function goToEntry() {
    input.current?.focus({ preventScroll: true });
    document.getElementById('lobby-entry')?.scrollIntoView({ block: 'center' });
  }
  function openAlbums(event) {
    albumTrigger.current = event.currentTarget;
    admission.cancel();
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
      className="lobby-shell"
      style={{
        '--stage-light': scene.paper,
        '--stage-accent': scene.flare,
        '--stage-ink': scene.ink,
      }}
    >
      <div className="lobby-top-grid">
        <LobbyStage
          mascot={mascot}
          motion={scene.motion}
          onPortraitReady={setDisplayedMascot}
          select={chooseMascot}
          lines={lobby.lines}
          react={react}
          signal={signal}
          busy={lobby.sending}
          connection={lobby.connection}
          reconnect={lobby.reconnect}
          cooling={lobby.cooling}
          error={lobby.reactionError}
          muted={lobby.muted}
          toggleMuted={lobby.toggleMuted}
        />
        <RoomEntry
          ref={input}
          admission={admission}
          onOpenAlbums={openAlbums}
        />
      </div>
      <RoomsGallery
        state={lobby}
        onJoin={(code) => admission.enter(code, 'card')}
        cardAttempt={admission.cardAttempt}
        onEmpty={goToEntry}
      />
      <LobbyDock
        onJoin={goToEntry}
        onOpenAlbums={openAlbums}
        suspended={choosing}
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
