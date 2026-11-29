const MAX_PLAYERS = 17;

function summary(room, online) {
  return {
    code: room.code,
    deckName: room.deckName,
    host: room.host,
    phase: room.phase,
    count: room.players.filter((player) => online(room, player.name)).length,
    capacity: room.players.length,
  };
}

export function lobbyDirectory(rooms, online, viewer) {
  const open = [];
  const joined = [];
  for (const room of rooms.values()) {
    if (room.phase === 'finished') continue;
    if (
      room.host === viewer ||
      room.players.some((player) => player.name === viewer)
    ) {
      joined.push({
        updated: room.updated ?? 0,
        room: {
          ...summary(room, online),
          currentRound: Math.max(0, room.round + 1),
          rounds: room.cards.length,
        },
      });
    } else if (
      room.phase === 'waiting' &&
      room.players.length < MAX_PLAYERS &&
      online(room, room.host)
    ) {
      open.push(summary(room, online));
    }
  }
  joined.sort((a, b) => b.updated - a.updated);
  return { open, joined: joined.slice(0, 8).map((entry) => entry.room) };
}
