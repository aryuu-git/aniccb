const maxTicketWidth = 560;
const minStageWidth = 280;
const edgeClearance = 12;

export function ticketWidth(name) {
  const units = [...name].reduce(
    (sum, letter) => sum + (/^[\x00-\x7F]$/.test(letter) ? 10 : 20),
    0,
  );
  return Math.min(maxTicketWidth, 60 + units);
}

export function ticketLabel(ticket) {
  return ticket.message ? ticket.name + ' · ' + ticket.message : ticket.name;
}

export function lobbyFlightGap(ticket, duration) {
  const width = ticketWidth(ticketLabel(ticket));
  return Math.ceil(
    (duration * (width + edgeClearance)) / (minStageWidth + width),
  );
}

const emoji = ['rush', 'cheer', 'curious', 'laugh', 'oops', 'wave', 'peek', 'pages'];

export function lobbyEmoji(sequence) {
  return emoji[sequence % emoji.length];
}
