export function roundBeat(before, after, me) {
  if (!after || !before || before.code !== after.code) return null;
  const turn = after.order[after.turnIndex];
  if (after.round !== before.round && after.round >= 0) {
    return {
      kind: 'page',
      who: turn,
      sticker: 'pages',
      side: after.round % 2 ? 'left' : 'right',
    };
  }
  if (
    after.phase === 'buzzed' &&
    (before.phase !== 'buzzed' || before.buzz !== after.buzz)
  ) {
    return {
      kind: 'buzz',
      who: after.buzz,
      sticker: 'rush',
      side: after.buzz === me ? 'left' : 'right',
    };
  }
  if (
    ['settled', 'finished'].includes(after.phase) &&
    !['settled', 'finished'].includes(before.phase)
  ) {
    return {
      kind: after.winner ? 'win' : 'reveal',
      who: after.winner,
      sticker: after.winner ? 'cheer' : 'curious',
      side: 'left',
    };
  }
  if (before.phase === 'buzzed' && after.phase === 'playing') {
    return { kind: 'resume', who: turn, sticker: 'oops', side: 'right' };
  }
  if (
    after.phase === 'playing' &&
    turn === me &&
    before.order[before.turnIndex] !== me
  ) {
    return { kind: 'turn', who: me, sticker: 'ready', side: 'right' };
  }
  return null;
}
