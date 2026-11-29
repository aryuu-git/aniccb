import { useCallback, useEffect, useState } from 'react';

export function go(path) {
  history.pushState(null, '', path);
  dispatchEvent(new PopStateEvent('popstate'));
}

export const initial = (name) => [...name][0]?.toUpperCase();

export async function api(url, method = 'GET', body, { signal } = {}) {
  const response = await fetch('/api' + url, {
    method,
    signal,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers:
      body === undefined ? undefined : { 'Content-Type': 'application/json' },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Error(error.error || '操作失败');
  }
  return response.status === 204 ? null : response.json();
}

export function useData(url) {
  const [result, setResult] = useState({});
  const refresh = useCallback(async () => {
    try {
      setResult({ url, data: await api(url) });
    } catch (error) {
      setResult((previous) => ({ ...previous, url, error: error.message }));
    }
  }, [url]);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return [
    result.url === url ? result.data : null,
    refresh,
    result.url === url ? result.error : null,
  ];
}
