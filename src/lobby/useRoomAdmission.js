import { useEffect, useRef, useState } from 'react';
import { api } from '../shared/client.js';

export function normalizeRoomCode(value) {
  const input = value.normalize('NFKC').trim();
  if (/^https?:\/\//i.test(input) || input.startsWith('/')) {
    try {
      const link = new URL(input, 'https://invite.invalid');
      return (
        link.pathname
          .match(/^\/rooms\/([0-9a-f]{6})\/?$/i)?.[1]
          .toUpperCase() ?? ''
      );
    } catch {
      return '';
    }
  }
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  return /^[0-9A-F]{0,6}$/.test(code) ? code : '';
}

export function useRoomAdmission(onAdmit) {
  const [code, setCode] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [cardAttempt, setCardAttempt] = useState(null);
  const attempt = useRef(0);
  const request = useRef(null);
  useEffect(
    () => () => {
      attempt.current++;
      request.current?.abort();
    },
    [],
  );

  function cancel() {
    attempt.current++;
    request.current?.abort();
    request.current = null;
    setPending(false);
    setError('');
    setCardAttempt(null);
  }

  function edit(input) {
    cancel();
    const normalized = normalizeRoomCode(input);
    if (normalized || !input.trim()) setCode(normalized);
    setError(
      input.trim() && !normalized ? '请输入六位房间码，或粘贴邀请链接' : '',
    );
  }

  async function enter(input, source = 'field') {
    const normalized = normalizeRoomCode(input);
    if (normalized.length !== 6) return;
    const current = ++attempt.current;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (source === 'field') setCode(normalized);
    setPending(true);
    setError('');
    setCardAttempt(
      source === 'card' ? { code: normalized, pending: true } : null,
    );
    try {
      const room = await api(
        '/rooms/' + normalized + '/admission',
        'GET',
        undefined,
        {
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        },
      );
      if (current === attempt.current) onAdmit(room.code);
    } catch (failure) {
      if (current === attempt.current) {
        const message =
          failure.name === 'TimeoutError'
            ? '连接超时，请重试'
            : failure.message;
        if (source === 'card')
          setCardAttempt({ code: normalized, error: message });
        else setError(message);
      }
    } finally {
      if (current === attempt.current) {
        request.current = null;
        setPending(false);
      }
    }
  }

  return { code, edit, enter, pending, error, cardAttempt, cancel };
}
