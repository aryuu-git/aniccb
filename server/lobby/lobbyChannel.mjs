const lobby = 'lobby:reactions';
const cooldown = 2000;
const stickers = new Set([
  'peek',
  'rush',
  'cheer',
  'curious',
  'laugh',
  'oops',
  'focus',
  'wave',
  'ready',
  'wait',
  'pages',
  'together',
]);

export function installLobbyChannel(io, identify) {
  let sequence = 0;
  const lastSent = new Map();
  const timer = setInterval(() => {
    const cutoff = Date.now() - cooldown;
    for (const [name, time] of lastSent)
      if (time < cutoff) lastSent.delete(name);
  }, 30000);
  timer.unref();
  io.on('connection', (socket) => {
    socket.on('lobby:subscribe', async (_payload, reply) => {
      if (typeof reply !== 'function') return;
      if (!identify(socket.request)) return reply({ error: '请先登录' });
      await socket.join(lobby);
      reply({ ok: true });
    });
    socket.on('lobby:react', (payload, reply) => {
      if (typeof reply !== 'function') return;
      const name = identify(socket.request);
      if (!name || !socket.rooms.has(lobby))
        return reply({ error: '请重新连接大厅' });
      const id = typeof payload === 'string' ? payload : payload?.sticker;
      if (!stickers.has(id)) return reply({ error: '表情无效' });
      const message =
        typeof payload?.text === 'string' ? payload.text.trim() : '';
      if ([...message].length > 24 || /[\r\n\t]/.test(message)) {
        return reply({ error: '弹幕限单行 24 字' });
      }
      const time = Date.now();
      const remaining = cooldown - (time - (lastSent.get(name) ?? 0));
      if (remaining > 0) return reply({ error: '等一下再发', remaining });
      lastSent.set(name, time);
      io.to(lobby).emit('lobby:reaction', {
        id: ++sequence,
        name,
        reaction: id,
        message,
        time,
      });
      reply({ ok: true, remaining: cooldown });
    });
  });
  return () => io.to(lobby).emit('lobby:directory-changed');
}
