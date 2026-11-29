import { useEffect, useRef, useState } from 'react';

const maxBytes = 10 * 1024 * 1024;

function send(url, item, notify, active) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    active.current = request;
    request.open('POST', url);
    request.timeout = 60_000;
    request.setRequestHeader('Content-Type', item.file.type || 'image/png');
    request.setRequestHeader('X-Upload-Id', item.id);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        notify({ loaded: Math.min(item.file.size, event.loaded) });
    };
    request.upload.onload = () =>
      notify({ loaded: item.file.size, state: 'processing' });
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve();
      } else {
        let message;
        try {
          message = JSON.parse(request.responseText).error;
        } catch {}
        reject(Error(message || '上传失败'));
      }
    };
    request.onerror = () => reject(Error('网络中断'));
    request.ontimeout = () => reject(Error('连接超时'));
    request.onabort = () => reject(Error('已取消'));
    request.send(item.file);
  });
}

function identifier() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) =>
    value.toString(16).padStart(2, '0'),
  ).join('');
}

export function useUploads(deck, onComplete) {
  const [items, setItems] = useState([]);
  const running = useRef(false);
  const mounted = useRef(false);
  const active = useRef(null);
  const canceled = useRef(false);
  const refresh = useRef(onComplete);
  refresh.current = onComplete;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      canceled.current = true;
      active.current?.abort();
    };
  }, []);

  const busy = items.some((item) =>
    ['queued', 'uploading', 'processing'].includes(item.state),
  );
  const bytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const loaded = items.reduce((sum, item) => sum + item.loaded, 0);
  const saved = items.filter((item) => item.state === 'saved').length;
  const percent =
    items.length && saved === items.length
      ? 100
      : bytes
        ? Math.min(99, Math.floor((loaded / bytes) * 100))
        : 0;

  function update(id, changes) {
    if (mounted.current)
      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, ...changes } : item,
        ),
      );
  }
  async function run(batch) {
    if (running.current) return;
    running.current = true;
    canceled.current = false;
    setItems(batch);
    try {
      for (const item of batch) {
        if (canceled.current || !mounted.current) break;
        if (item.state !== 'queued') continue;
        update(item.id, { state: 'uploading' });
        try {
          await send(
            '/api/decks/' + deck + '/cards',
            item,
            (changes) => update(item.id, changes),
            active,
          );
          update(item.id, { state: 'saved', loaded: item.file.size });
        } catch (error) {
          update(item.id, {
            state: canceled.current ? 'canceled' : 'failed',
            error: error.message,
          });
        } finally {
          active.current = null;
        }
      }
    } finally {
      running.current = false;
      if (mounted.current) {
        if (canceled.current)
          setItems((current) =>
            current.map((item) =>
              item.state === 'queued' ? { ...item, state: 'canceled' } : item,
            ),
          );
        refresh.current();
      }
    }
  }
  function add(files) {
    if (!files.length || running.current) return;
    run(
      Array.from(files).map((file) => {
        const error =
          file.size > maxBytes
            ? '超过 10 MB'
            : !file.size
              ? '空文件'
              : file.type && !file.type.startsWith('image/')
                ? '请选择图片'
                : '';
        return {
          file,
          id: identifier(),
          loaded: 0,
          state: error ? 'invalid' : 'queued',
          error,
        };
      }),
    );
  }
  function retry() {
    run(
      items.map((item) =>
        ['failed', 'canceled'].includes(item.state)
          ? { ...item, state: 'queued', loaded: 0, error: '' }
          : item,
      ),
    );
  }
  function cancel() {
    canceled.current = true;
    active.current?.abort();
  }
  return {
    items,
    busy,
    percent,
    saved,
    add,
    retry,
    cancel,
    clear: () => setItems([]),
  };
}
