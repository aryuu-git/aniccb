import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Send } from 'lucide-react';
import { ReactionComposer } from './ReactionComposer.jsx';
import { LobbyDanmaku } from './LobbyDanmaku.jsx';
import { Character } from '../characters/characters.jsx';
import { lobbyEmoji } from './flightTicket.js';
import { fanshiQuotes } from './fanshiQuotes.js';


const AMBIENT_INTERVAL = 2100;

export function LobbyAtmosphere({lobby, setDrawer, composing, paused}) {
  const [beat,setBeat] = useState(0);
  const ambient = !paused && !composing && !lobby.lines.length;
  useEffect(()=>{
    if (!ambient) return;
    const timer=setInterval(()=>{if (!document.hidden) setBeat(n=>n+1);}, AMBIENT_INTERVAL);
    return ()=>clearInterval(timer);
  },[ambient]);
  return createPortal(<>
    <div className="lobby-sky">
      {ambient && Array.from({ length: Math.min(beat + 1, 4) }, (_, index) => {
        const sequence = Math.max(0, beat - 3) + index;
        return (
          <div
            key={sequence}
            className="ambient-flight" data-latest={sequence === beat}
            aria-hidden="true"
            style={{ top: 'var(--sky-lane-' + (sequence % 3) + ')' }}
          >
            <Character id={lobbyEmoji(sequence)} sizes="36px" />
            <span>{fanshiQuotes[sequence % fanshiQuotes.length]}</span>
          </div>
        );
      })}
      <LobbyDanmaku lines={lobby.lines}/>
    </div>
    <button type="button" className="edge-compose" popoverTarget="lobby-compose"><Send size={16}/>发弹幕</button>
    <div id="lobby-compose" popover="auto" className="lobby-compose-panel stage-console"
      onToggle={e=>setDrawer(e.currentTarget.matches(':popover-open'))}>
      <ReactionComposer send={lobby.send} busy={lobby.sending} cooling={lobby.cooling}
        connection={lobby.connection} reconnect={lobby.reconnect} error={lobby.reactionError}/>
    </div>
  </>, document.body);
}
