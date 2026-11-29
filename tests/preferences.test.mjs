import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markAlbumOpened, orderedAlbums } from '../src/albums/albumPreferences.js';

const sample = [
  { id: 'b', name: '周四', total: 12 },
  { id: 'c', name: 'B 2', total: 11 },
  { id: 'a', name: 'B 10', total: 12 },
];
test('filter recognizes fullwidth text and ignores letter case', () => {
  assert.deepEqual(
    orderedAlbums(sample, ' Ｂ ', 'recent').map((x) => x.id),
    ['c', 'a'],
  );
});
test('sort supports numeric names and does not mutate API order', () => {
  assert.ok(
    orderedAlbums(sample, '', 'name').findIndex((x) => x.id === 'c') <
      orderedAlbums(sample, '', 'name').findIndex((x) => x.id === 'a'),
  );
  assert.deepEqual(
    orderedAlbums(sample, '', 'count').map((x) => x.total),
    [12, 12, 11],
  );
  assert.deepEqual(
    sample.map((x) => x.id),
    ['b', 'c', 'a'],
  );
});
test('recent album visits are capped, ordered and scoped to the viewer', () => {
  const memory = new Map();
  const original = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
  };
  try {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'c'])
      markAlbumOpened('alice', id);
    markAlbumOpened('bob', 'other');
    assert.deepEqual(JSON.parse(memory.get('aniccb:albums:alice')).recent, [
      'c',
      'f',
      'e',
      'd',
      'b',
    ]);
    assert.deepEqual(JSON.parse(memory.get('aniccb:albums:bob')).recent, [
      'other',
    ]);
  } finally {
    if (original === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = original;
  }
});
