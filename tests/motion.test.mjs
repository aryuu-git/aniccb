import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createReactionQueue,
  receiveReaction,
  advanceReactions,
  nextReactionWake,
} from '../src/motion/reactionQueue.js';
import { roundBeat } from '../src/room/roundBeats.js';

const stickers = (id) => ({ id, name: 'player', reaction: 'peek' });

test('three independent lanes launch while the fourth reaction waits', () => {
  let state = createReactionQueue();
  for (let id = 1; id <= 4; id++)
    state = receiveReaction(state, stickers(id), 1000);
  assert.deepEqual(
    state.active.map((item) => item.lane),
    [0, 1, 2],
  );
  assert.deepEqual(
    state.pending.map((item) => item.id),
    [4],
  );
  assert.equal(nextReactionWake(state), 3000);
  state = advanceReactions(state, 3000);
  assert.equal(state.active.at(-1).id, 4);
  assert.deepEqual(state.pending, []);
});

test('a burst stays bounded and eventually drains', () => {
  let state = createReactionQueue();
  for (let id = 1; id <= 150; id++)
    state = receiveReaction(state, stickers(id), 1000);
  assert.equal(state.active.length, 3);
  assert.equal(state.pending.length, 12);
  let ticks = 0;
  while (Number.isFinite(nextReactionWake(state)) && ticks++ < 30) {
    state = advanceReactions(state, nextReactionWake(state));
    assert.ok(state.active.length <= 8);
  }
  assert.ok(ticks < 30);
  assert.deepEqual(state.pending, []);
  assert.deepEqual(state.active, []);
});

const ready = {
  code: 'ROOM',
  phase: 'waiting',
  round: -1,
  order: [],
  turnIndex: 0,
};
const playing = { ...ready, phase: 'playing', round: 0, order: ['a', 'b'] };
const buzzing = { ...playing, phase: 'buzzed', buzz: 'b' };
test('room beats are derived from server state transitions', () => {
  assert.equal(roundBeat(null, playing, 'a'), null);
  assert.equal(roundBeat(ready, playing, 'a').kind, 'page');
  assert.equal(roundBeat(playing, buzzing, 'b').side, 'left');
  assert.equal(roundBeat(playing, buzzing, 'a').side, 'right');
  assert.equal(roundBeat(buzzing, { ...buzzing }, 'a'), null);
  assert.equal(roundBeat(buzzing, playing, 'a').kind, 'resume');
  assert.equal(
    roundBeat(buzzing, { ...playing, phase: 'settled', winner: 'b' }, 'b').kind,
    'win',
  );
  assert.equal(
    roundBeat(playing, { ...playing, phase: 'finished' }, 'b').kind,
    'reveal',
  );
  assert.equal(
    roundBeat(playing, { ...playing, turnIndex: 1 }, 'b').kind,
    'turn',
  );
  assert.equal(roundBeat(playing, { ...playing, turnIndex: 1 }, 'a'), null);
});
