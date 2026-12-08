import { GRID } from './board.mjs';

const MAX_ROUND_EVENTS = GRID ** 2 + 2 * 16 + 2;

export function logRoomEvent(room, event) {
  const current = room.roundActivity ?? [];
  room.roundActivity = [
    ...current.slice(1 - MAX_ROUND_EVENTS),
    {
      ...event,
      id: (room.eventSequence ?? 0) + 1,
    },
  ];
  room.eventSequence = room.roundActivity.at(-1).id;
}

export function archiveRound(room) {
  const events = room.roundActivity ?? [];
  const summary = {
    round: room.round,
    author: room.author,
    judge: room.judge ?? room.author,
    skipped: Boolean(room.skipped),
    ratio: room.ratio,
    winner: room.winner,
    tiles: room.tiles.length,
    events,
    standings: room.players
      .map(({ name, score }) => ({ name, score }))
      .sort((a, b) => b.score - a.score),
  };
  (room.completedRounds ??= []).push(summary);
}

export function roomHistoryRoutes(app, lookup, readImage) {
  app.get('/api/rooms/:code/history', (req, res) => {
    const room = lookup(req.params.code);
    if (!room || !room.players.some((player) => player.name === req.user))
      return res.sendStatus(404);
    res.json(
      (room.completedRounds ?? []).map(({ events, ...summary }) => ({
        ...summary,
        guesses: events.filter((event) => event.type === 'buzz').length,
      })),
    );
  });

  app.get('/api/rooms/:code/history/:round', (req, res) => {
    const room = lookup(req.params.code);
    if (!room || !room.players.some((player) => player.name === req.user))
      return res.sendStatus(404);
    if (!/^\d+$/.test(req.params.round)) return res.sendStatus(404);
    const round = (room.completedRounds ?? []).find(
      (entry) => entry.round === Number(req.params.round),
    );
    if (!round) return res.sendStatus(404);
    res.json(round);
  });

  app.get('/api/rooms/:code/history/:round/photo', async (req, res) => {
    const room = lookup(req.params.code);
    if (!room?.players.some((player) => player.name === req.user))
      return res.sendStatus(404);
    if (!/^\d+$/.test(req.params.round)) return res.sendStatus(404);
    const index = Number(req.params.round);
    if (!(room.completedRounds ?? []).some((entry) => entry.round === index && !entry.skipped))
      return res.sendStatus(404);
    const card = room.cards[index];
    if (!card) return res.sendStatus(404);
    const image = await readImage(card.source);
    res.type('webp').send(image.data);
  });
}
