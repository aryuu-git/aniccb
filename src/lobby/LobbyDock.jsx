import React, { useEffect, useState } from 'react';
import { Layers, LogIn } from 'lucide-react';

export function LobbyDock({ onJoin, onOpenAlbums, suspended, returning }) {
  const [entryVisible, setEntryVisible] = useState(true);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  useEffect(() => {
    const entry = document.getElementById('lobby-entry');
    if (!entry) return;
    const observer = new IntersectionObserver(
      ([item]) => {
        setEntryVisible(item.isIntersecting);
      },
      { rootMargin: '-64px 0px -68px' },
    );
    observer.observe(entry);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    function measure() {
      const editable = document.activeElement?.matches(
        'input, textarea, [contenteditable=true]',
      );
      setKeyboardVisible(
        Boolean(editable && window.innerHeight - viewport.height > 120),
      );
    }
    viewport.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      viewport.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, []);
  if (entryVisible || keyboardVisible) return null;
  return (
    <nav
      className="lobby-dock"
      aria-label="房间快捷操作"
      data-suspended={suspended}
    >
      <button type="button" onClick={onJoin}>
        <LogIn size={17} /> {returning ? '回到房间' : '加入房间'}
      </button>
      <button type="button" onClick={onOpenAlbums}>
        <Layers size={17} /> 选相簿开房
      </button>
    </nav>
  );
}
