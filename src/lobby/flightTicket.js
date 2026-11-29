const maxTicketWidth = 156;
const minStageWidth = 224;
const edgeClearance = 12;

export function ticketWidth(name) {
  const units = [...name].reduce(
    (sum, letter) => sum + (/^[\x00-\x7F]$/.test(letter) ? 8 : 12),
    0,
  );
  return Math.min(maxTicketWidth, 45 + units);
}

export function lobbyFlightGap(ticket, duration) {
  const width = ticketWidth(ticket.message || ticket.name);
  return Math.ceil(
    (duration * (width + edgeClearance)) / (minStageWidth + maxTicketWidth),
  );
}
