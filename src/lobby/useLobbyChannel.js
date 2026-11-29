import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useRoomDirectory } from './useRoomDirectory.js';
import { useReactionFlights } from '../motion/useReactionFlights.js';
import { lobbyFlightGap } from './flightTicket.js';

export function useLobbyChannel() {
  const ref = useRef(null);
  const resubscribe = useRef(null);
  const directory = useRoomDirectory();
  const { refresh } = directory;
  const pending = useRef(false);
  const quiet = useRef(false);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem('aniccb:lobby:quiet') === 'true';
    } catch {
      return false;
    }
  });
  quiet.current = muted;
  const [connection, setConnection] = useState('connecting');
  const [reactionError, setReactionError] = useState('');
  const [sending, setSending] = useState(false);
  const cooldownTimer = useRef(null);
  const cooldownUntil = useRef(0);
  const [cooling, setCooling] = useState(false);
  const { lines, receive, clear } = useReactionFlights(lobbyFlightGap);

  useEffect(() => {
    const socket = io();
    let update;
    ref.current = socket;
    function subscribe() {
      setConnection('connecting');
      socket.timeout(4500).emit('lobby:subscribe', null, (error, result) => {
        if (ref.current !== socket || !socket.connected) return;
        const ready = !error && result?.ok;
        setConnection(ready ? 'ready' : 'offline');
        if (ready) {
          setReactionError('');
          refresh();
        }
      });
    }
    socket.on('connect', subscribe);
    const onVisibility = () => {
      if (document.hidden) clear();
    };
    document.addEventListener('visibilitychange', onVisibility);
    resubscribe.current = subscribe;
    socket.on('lobby:reaction', (line) => {
      if (!quiet.current && !document.hidden) receive(line);
    });
    socket.on('lobby:directory-changed', () => {
      if (document.hidden || update) return;
      update = setTimeout(() => {
        update = undefined;
        refresh();
      }, 140);
    });
    socket.on('connect_error', () => setConnection('offline'));
    socket.on('disconnect', (reason) =>
      setConnection(
        reason === 'io server disconnect' ? 'offline' : 'connecting',
      ),
    );
    return () => {
      clearTimeout(update);
      clearTimeout(cooldownTimer.current);
      document.removeEventListener('visibilitychange', onVisibility);
      socket.removeAllListeners();
      socket.disconnect();
      ref.current = null;
      resubscribe.current = null;
    };
  }, [refresh, receive, clear]);

  function send(sticker, text, onSent) {
    const socket = ref.current;
    if (
      connection !== 'ready' ||
      !socket?.connected ||
      pending.current ||
      Date.now() < cooldownUntil.current
    )
      return;
    pending.current = true;
    setSending(true);
    socket
      .timeout(4500)
      .emit('lobby:react', { sticker, text }, (error, result) => {
        pending.current = false;
        if (ref.current !== socket) return;
        setSending(false);
        if (Number.isFinite(result?.remaining) && result.remaining > 0) {
          clearTimeout(cooldownTimer.current);
          cooldownUntil.current = Date.now() + result.remaining;
          setCooling(true);
          cooldownTimer.current = setTimeout(
            () => setCooling(false),
            result.remaining,
          );
        }
        setReactionError(
          error ? '弹幕发送超时' : result?.remaining ? '' : result?.error || '',
        );
        if (!error && result?.ok) onSent?.();
      });
  }
  function reconnect() {
    const socket = ref.current;
    if (socket?.connected) resubscribe.current?.();
    else if (socket) {
      setConnection('connecting');
      socket.connect();
    }
  }
  function toggleMuted() {
    const next = !quiet.current;
    quiet.current = next;
    if (next) clear();
    setMuted(next);
    try {
      localStorage.setItem('aniccb:lobby:quiet', String(next));
    } catch {}
  }
  return {
    ...directory,
    connection,
    reconnect,
    cooling,
    reactionError,
    sending,
    lines,
    send,
    muted,
    toggleMuted,
  };
}
