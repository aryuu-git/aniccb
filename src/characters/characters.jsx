import React from 'react';
import { characterSources } from './characterPack.js';

export const reactions = [
  { id: 'peek', name: '我来答' },
  { id: 'rush', name: '我抢到了' },
  { id: 'cheer', name: '好耶' },
  { id: 'curious', name: '想一想' },
  { id: 'laugh', name: '猜对啦' },
  { id: 'oops', name: '猜错了' },
  { id: 'focus', name: '到我了' },
  { id: 'wave', name: '打招呼' },
  { id: 'ready', name: '准备好了' },
  { id: 'wait', name: '差一点' },
  { id: 'pages', name: '让我想想' },
  { id: 'together', name: '一起玩' },
];

export function Character({
  id,
  className = '',
  alt = '',
  sizes = '(max-width: 700px) 130px, 240px',
  loading = 'eager',
}) {
  const source = characterSources(id, true);
  if (!source) return null;
  return (
    <img
      className={'character ' + className}
      {...source}
      sizes={sizes}
      alt={alt}
      draggable={false}
      loading={loading}
      decoding="async"
    />
  );
}
