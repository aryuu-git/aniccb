const ACTIVE_LIMIT = 8;
const PENDING_LIMIT = 12;
const LIFETIME = 6600;
const LAUNCH_GAP = 2000;

export function createReactionQueue(launchGap = () => LAUNCH_GAP) {
  return { pending: [], active: [], lanes: [0, 0, 0], launchGap };
}

export function receiveReaction(queue, value, now) {
  const pending = [
    ...queue.pending.slice(1 - PENDING_LIMIT),
    { ...value, time: now },
  ];
  return advanceReactions({ ...queue, pending }, now);
}

export function advanceReactions(queue, now) {
  const next = {
    launchGap: queue.launchGap,
    pending: queue.pending.filter((item) => now - item.time < LIFETIME),
    active: queue.active.filter((item) => now < item.expires),
    lanes: [...queue.lanes],
  };
  while (next.pending.length && next.active.length < ACTIVE_LIMIT) {
    const time = Math.min(...next.lanes);
    if (time > now) break;
    const lane = next.lanes.indexOf(time);
    const item = next.pending.shift();
    next.active.push({
      ...item,
      lane,
      drift: ((item.id % 5) - 2) * 5,
      tilt: ((item.id % 7) - 3) * 3,
      duration: LIFETIME,
      expires: now + LIFETIME,
    });
    next.lanes[lane] = now + next.launchGap(item, LIFETIME);
  }
  return next;
}

export function nextReactionWake(queue) {
  const expiry = Math.min(...queue.active.map((item) => item.expires));
  const ready = queue.pending.length
    ? Math.min(
        ...queue.lanes,
        ...queue.pending.map((item) => item.time + LIFETIME),
      )
    : Infinity;
  return queue.active.length < ACTIVE_LIMIT ? Math.min(ready, expiry) : expiry;
}
