import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

import { useReactionFlights } from '../motion/useReactionFlights.js';

export function useRoomConnection(code) {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const { lines, receive } = useReactionFlights();
  const socketRef = useRef(null);
  const sequence = useRef(0);
  useEffect(() => {
    const socket = io();
    socketRef.current = socket;
    socket.on('connect', () => {
      socket.timeout(5000).emit('join', code, (failure, value) => {
        if (!socket.connected) return;
        if (failure || value?.error) {
          setError(value?.error || '加入房间超时');
          return;
        }
        setConnected(true);
        setRoom(value);
        setError('');
      });
    });
    socket.on('room', (value) => {
      if (value.code === code) setRoom(value);
    });
    socket.on('connect_error', (failure) => {
      setConnected(false);
      setError(failure.message);
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setError('连接断开，正在重连');
    });
    socket.on('danmaku', (value) =>
      receive({ ...value, id: ++sequence.current }),
    );
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [code]);

  const send = useCallback((event, payload) => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      setError('等待重连');
      return;
    }
    socket.timeout(6500).emit(event, payload, (failure, value) => {
      if (socketRef.current === socket)
        setError(value?.error || (failure ? '操作超时' : ''));
    });
  }, []);
  return { room, error, setError, connected, lines, send };
}
