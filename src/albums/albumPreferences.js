import { useEffect, useState } from 'react';

function preferences(user) {
  try {
    const value = JSON.parse(localStorage.getItem('aniccb:albums:' + user));
    const list = Array.isArray(value?.recent)
      ? value.recent.filter((x) => typeof x === 'string').slice(0, 5)
      : [];
    const order = ['recent', 'name', 'count'].includes(value?.order)
      ? value.order
      : 'recent';
    return { recent: list, order };
  } catch {
    return { recent: [], order: 'recent' };
  }
}

export function markAlbumOpened(user, id) {
  const old = preferences(user);
  const next = {
    ...old,
    recent: [id, ...old.recent.filter((value) => value !== id)].slice(0, 5),
  };
  try {
    localStorage.setItem('aniccb:albums:' + user, JSON.stringify(next));
  } catch {}
}

export function useAlbumPreferences(user) {
  const [state, setState] = useState(() => preferences(user));
  useEffect(() => {
    function refresh() {
      setState(preferences(user));
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [user]);
  function changeOrder(order) {
    const next = { ...preferences(user), order };
    setState(next);
    try {
      localStorage.setItem('aniccb:albums:' + user, JSON.stringify(next));
    } catch {}
  }
  return { ...state, changeOrder };
}

export function orderedAlbums(albums, filter, order) {
  const query = filter.trim().normalize('NFKC').toLowerCase();
  const matches = albums.filter((album) =>
    album.name.normalize('NFKC').toLowerCase().includes(query),
  );
  const byName = (a, b) =>
    a.name.localeCompare(b.name, 'zh-Hans-CN', { numeric: true });
  if (order === 'name') return matches.sort(byName);
  if (order === 'count')
    return matches.sort((a, b) => b.total - a.total || byName(a, b));
  return matches;
}
