import React, { useEffect, useRef, useState } from 'react';
import { Character } from '../characters/characters.jsx';

function Portrait({ poses, className, response, label }) {
  const [greeting, setGreeting] = useState(false);
  const timeout = useRef();
  useEffect(() => () => clearTimeout(timeout.current), []);
  function greet() {
    setGreeting(true);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setGreeting(false), 1100);
  }
  return (
    <button type="button" className={'poster-portrait ' + className}
      aria-label={label} title={label} data-greeting={greeting} onClick={greet}>
      <span className="portrait-art">
        {poses.map(id => <Character key={id} id={id} sizes="(max-width: 640px) 220px, 410px" />)}
        <Character id={response} className="portrait-reply" />
      </span>
      <span className="portrait-flash" aria-hidden="true">✦</span>
    </button>
  );
}

const frames = ['wave', 'together', 'rush', 'peek', 'laugh', 'cheer'];

function Filmstrip() {
  return (
    <div className="poster-film" aria-hidden="true">
      <div className="poster-film-track">
        {[0, 1].map(copy => (
          <div className="poster-film-roll" key={copy}>
            {frames.map(id => <div className="poster-frame" key={id}><Character id={id} sizes="84px" /></div>)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LobbyStage() {
  return (
    <section className="cover-scene" aria-label="角色相簿封面">
      <div className="cover-light" aria-hidden="true" />
      <div className="poster-grid" aria-hidden="true">
        {Array.from({length: 25}, (_, index) => (
          <i key={index} style={{animationDelay: ((index % 5 + Math.floor(index / 5)) * .27 - 4) + 's'}} />
        ))}
      </div>
      <Filmstrip />
      <h1 className="cover-title">猜猜<span>背</span></h1>
      <Portrait className="poster-far" poses={['wave', 'curious']} response="laugh" label="和他打招呼" />
      <Portrait className="poster-near" poses={['together', 'focus']} response="cheer" label="和她打招呼" />
    </section>
  );
}
