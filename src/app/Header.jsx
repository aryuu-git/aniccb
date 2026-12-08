import React from 'react';
import { LogOut } from 'lucide-react';
import { go } from '../shared/client.js';

export function Header({ view, name, onLogout }) {
  return (
    <header className="top lobby-topbar">
      <button type="button" className="brand" onClick={() => go('/lobby')}>
        AniCCB
      </button>
      <nav aria-label="主导航">
        <button type="button" className={view !== 'albums' ? 'active' : ''}
          aria-current={view === 'lobby' ? 'page' : undefined} onClick={() => go('/lobby')}>
          大厅
        </button>
        <button type="button" className={view === 'albums' ? 'active' : ''}
          aria-current={view === 'albums' ? 'page' : undefined} onClick={() => go('/decks')}>
          相簿
        </button>
      </nav>
      <div className="lobby-header-actions">
        <span className="header-user" title={name}>{name}</span>
        <button type="button" className="icon" aria-label="退出登录" title="退出登录" onClick={onLogout}>
          <LogOut size={19} />
        </button>
      </div>
    </header>
  );
}
