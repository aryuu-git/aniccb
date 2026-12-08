const pageSize = 18;

function archiveEntry(room, name, online) {
  const rounds = room.completedRounds ?? [];
  const player = room.players.find(candidate => candidate.name === name);
  return {
    code: room.code,
    title: room.deckName,
    phase: room.phase,
    updated: room.updated ?? null,
    played: room.round + 1,
    rounds: room.cards.length,
    recorded: rounds.length,
    wins: rounds.filter(round => round.winner === name).length,
    host: room.host,
    score: !room.ownerJudges && room.host === name ? null : player.score,
    online: room.players.filter(candidate => online(room, candidate.name)).length,
  };
}

export function roomArchiveRoutes(app, rooms, online) {
  app.get('/api/room-archive', (req, res) => {
    const filter = req.query.filter ?? 'all';
    const page = Number(req.query.page ?? 1);
    if (!['all', 'active', 'finished'].includes(filter) ||
        !Number.isSafeInteger(page) || page < 1 || page > 10000) {
      return res.status(400).json({ error: '场次筛选无效' });
    }

    const entries = [...rooms.values()]
      .filter(room => room.players.some(player => player.name === req.user))
      .sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0));
    const matching = entries.filter(room => filter === 'all' ||
      (filter === 'finished' ? room.phase === 'finished' : room.phase !== 'finished'));
    const offset = (page - 1) * pageSize;
    res.json({
      count: matching.length,
      pages: Math.max(1, Math.ceil(matching.length / pageSize)),
      rooms: matching.slice(offset, offset + pageSize).map(room => archiveEntry(room, req.user, online)),
    });
  });
}
