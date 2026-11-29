function normalize(value) {
  return value.normalize('NFKC').trim().toLowerCase();
}

export function searchRooms(rooms, query) {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return rooms;
  return rooms.filter((room) => {
    const fields = [room.deckName, room.host, room.code].map(normalize);
    return tokens.every((token) =>
      fields.some((field) => field.includes(token)),
    );
  });
}
