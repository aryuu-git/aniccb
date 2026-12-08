import {
  archiveRound,
  logRoomEvent,
  roomHistoryRoutes,
} from './roomHistory.mjs';
import { randomBytes, randomInt } from 'node:crypto';
import { GRID, REWARD, cost, picture, tile } from './board.mjs';
import { roomArchiveRoutes } from './roomArchive.mjs';
import { installLobbyChannel } from '../lobby/lobbyChannel.mjs';
import { lobbyDirectory } from '../lobby/lobbyDirectory.mjs';

function shuffled(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function requireThat(value, message) {
  if (!value) throw Error(message);
}
export function rooms({ app, db, io, identify, media }) {
  const all = new Map(
    db
      .prepare('SELECT body FROM rooms')
      .all()
      .map((row) => {
        const room = JSON.parse(row.body);
        return [room.code, room];
      }),
  );
  const save = db.prepare('INSERT OR REPLACE INTO rooms VALUES (?,?)');
  const busy = new Set(),
    cache = new Map();
  const online = (room, name) =>
    io.sockets.adapter.rooms.get(room.code) &&
    [...io.sockets.adapter.rooms.get(room.code)].some(
      (id) => io.sockets.sockets.get(id)?.data.name === name,
    );
  const current = (room) => room.order[room.turnIndex];
  const author = (room) => room.cards[room.round]?.owner ?? null;
  const canJoinNew = (room, name) =>
    room.phase === 'waiting' ||
    (['playing', 'open', 'buzzed', 'settled'].includes(room.phase) &&
      room.cards.slice(room.round).some(card => card.owner === name));
  const judgeForCard = (room, card) =>
    online(room, card.owner) ? card.owner : online(room, room.host) ? room.host : null;
  const judge = (room) => room.judge ?? author(room);
  const canGuess = (name, owner, referee) => name !== owner && name !== referee;
  const readyForCard = (room, card) => {
    if (!card) return false;
    const referee = judgeForCard(room, card);
    return Boolean(referee && room.players.some(player =>
      canGuess(player.name, card.owner, referee) && online(room, player.name),
    ));
  };
  const snapshot = (room) => {
    const { cards, completedRounds, eventSequence, ...rest } = room;
    return {
      ...rest,
      author: author(room),
      judge: judge(room),
      startReady: room.phase === 'waiting' ? readyForCard(room, cards[0]) : undefined,
      nextReady: room.phase === 'settled' ? readyForCard(room, cards[room.round + 1]) : undefined,
      rounds: cards.length,
      completedCount: completedRounds?.length ?? 0,
      players: room.players.map((p) => ({
        ...p,
        online: Boolean(online(room, p.name)),
      })),
    };
  };
  const notify = (room) => {
    io.to(room.code).emit('room', snapshot(room));
    const signature = JSON.stringify([
      room.phase,
      room.round,
      ...room.players.map((player) => [
        player.name,
        Boolean(online(room, player.name)),
      ]),
    ]);
    if (directorySignatures.get(room) !== signature) {
      directorySignatures.set(room, signature);
      notifyDirectory();
    }
  };
  const directorySignatures = new WeakMap();
  const persist = (room) => {
    room.updated = Date.now();
    save.run(room.code, JSON.stringify(room));
    notify(room);
  };
  const art = (source) => {
    if (!cache.has(source)) {
      if (cache.size >= 16) cache.delete(cache.keys().next().value);
      cache.set(
        source,
        media
          .read(source)
          .then(picture)
          .catch((error) => {
            cache.delete(source);
            throw error;
          }),
      );
    }
    return cache.get(source);
  };
  function advance(room) {
    for (let step = 1; step <= room.order.length; step++) {
      const index = (room.turnIndex + step) % room.order.length;
      if (online(room, room.order[index])) {
        room.turnIndex = index;
        return;
      }
    }
  }
  function syncPresence(room) {
    if (room.phase === 'buzzed' && !online(room, room.buzz)) {
      room.buzz = null;
      room.phase = room.beforeBuzz;
    }
    if (room.phase === 'playing' && !online(room, current(room))) advance(room);
  }
  async function begin(room) {
    const card = room.cards[room.round + 1];
    requireThat(readyForCard(room, card), '等待裁判和至少一位猜图玩家在线');
    const image = await art(card.source);
    requireThat(readyForCard(room, card), '等待裁判和至少一位猜图玩家在线');
    const referee = judgeForCard(room, card);
    const order = shuffled(
      room.players.filter(player => canGuess(player.name, card.owner, referee)).map(player => player.name),
    );
    const was = room.order.filter((name) => online(room, name));
    const now = order.filter((name) => online(room, name));
    if (now.length > 1 && now.join() === was.join()) {
      const a = order.indexOf(now[0]),
        b = order.indexOf(now[1]);
      [order[a], order[b]] = [order[b], order[a]];
    }
    Object.assign(room, {
      round: room.round + 1,
      ratio: image.width / image.height,
      phase: 'playing',
      order,
      turnIndex: order.findIndex((name) => online(room, name)),
      tiles: [],
      roundActivity: [],
      buzz: null,
      winner: null,
      locked: [],
      author: card.owner,
      judge: referee,
      skipped: false,
    });
  }
  function settle(room, winner = null, skipped = false) {
    room.skipped = skipped;
    room.winner = winner;
    room.author = room.cards[room.round].owner;
    room.buzz = null;
    room.phase = room.round + 1 === room.cards.length ? 'finished' : 'settled';
    archiveRound(room);
  }
  function refundFlips(room) {
    const players = new Map(room.players.map(player => [player.name, player]));
    for (const event of room.roundActivity ?? []) {
      if (event.type === 'flip') players.get(event.name).score += event.points;
    }
  }
  // Resume older games without awarding points again or changing archived rounds.
  for (const room of all.values()) {
    if (room.ownerJudges || ['waiting', 'finished'].includes(room.phase)) continue;
    const host = room.players.find(player => player.name === room.host);
    if (host) host.score = room.cards.length * 10;
    const nextName = current(room);
    room.order = room.players.filter(player => player.name !== author(room)).map(player => player.name);
    room.turnIndex = Math.max(0, room.order.indexOf(nextName));
    room.locked = room.locked.filter(name => name !== author(room));
    if (room.buzz === author(room)) {
      room.buzz = null;
      room.phase = room.beforeBuzz;
    }
    room.ownerJudges = true;
    save.run(room.code, JSON.stringify(room));
  }
  roomHistoryRoutes(app, (code) => all.get(code), art);
  roomArchiveRoutes(app, all, online);
  app.get('/api/lobby/directory', (req, res) =>
    res.json(lobbyDirectory(all, online, req.user)),
  );
  app.get('/api/rooms', (_req, res) =>
    res.json(
      [...all.values()]
        .filter((r) => r.phase === 'waiting' && online(r, r.host))
        .map(({ code, host, deckName, players }) => ({
          code,
          host,
          deckName,
          count: players.length,
        })),
    ),
  );
  app.get('/api/rooms/:code/admission', (req, res) => {
    const room = all.get(req.params.code);
    if (!room) return res.status(404).json({ error: '找不到这个房间' });
    if (!room.players.some((player) => player.name === req.user)) {
      if (room.phase === 'finished')
        return res.status(409).json({ error: '这场对局已结束' });
      if (!canJoinNew(room, req.user))
        return res.status(409).json({ error: '这场对局已经开始' });
      if (room.players.length >= 17)
        return res.status(409).json({ error: '房间已满' });
    }
    res.json({ code: room.code, deckName: room.deckName });
  });
  app.post('/api/rooms/:code/terminate', (req, res) => {
    const room = all.get(req.params.code);
    if (!room) return res.status(404).json({ error: '找不到这个房间' });
    if (room.host !== req.user)
      return res.status(403).json({ error: '只有房主可以终止对局' });
    if (room.phase === 'finished') return res.sendStatus(204);
    if (busy.has(room.code))
      return res.status(409).json({ error: '对局正在切换，请稍后再试' });
    if (['playing', 'open', 'buzzed'].includes(room.phase)) {
      refundFlips(room);
      room.tiles = [];
      room.roundActivity = [];
      room.skipped = true;
    }
    room.buzz = null;
    room.terminated = true;
    room.phase = 'finished';
    persist(room);
    res.sendStatus(204);
  });
  app.post('/api/rooms', (req, res) => {
    const deck = db
      .prepare('SELECT * FROM decks WHERE id=?')
      .get(String(req.body?.deck ?? ''));
    if (!deck) return res.status(404).json({ error: '牌组不存在' });
    const cards = shuffled(
      db
        .prepare('SELECT source,owner FROM cards WHERE deck=? AND hidden=0')
        .all(deck.id),
    );
    if (!cards.length)
      return res.status(400).json({ error: '先上传至少一张牌' });
    let code;
    do {
      code = randomBytes(3).toString('hex').toUpperCase();
    } while (all.has(code));
    const room = {
      code,
      deckName: deck.name,
      host: req.user,
      cards,
      round: -1,
      phase: 'waiting',
      ownerJudges: true,
      players: [{ name: req.user, score: 0 }],
      order: [],
      tiles: [],
      roundActivity: [],
      locked: [],
      turnIndex: 0,
    };
    all.set(code, room);
    persist(room);
    res.status(201).json({ code });
  });
  app.get('/api/rooms/:code/:round/:part', async (req, res) => {
    const room = all.get(req.params.code);
    const { round, part } = req.params;
    if (
      !room ||
      !room.players.some((p) => p.name === req.user) ||
      room.round < 0 ||
      String(room.round) !== round
    )
      return res.sendStatus(404);
    if (room.skipped) return res.sendStatus(404);
    const judgePreview = part === 'judge' &&
      judge(room) === req.user && ['playing', 'open', 'buzzed'].includes(room.phase);
    const full = part === 'full' && ['finished', 'settled'].includes(room.phase);
    const index = Number(part);
    if (!full && !judgePreview && (!/^\d{1,2}$/.test(part) || !room.tiles.includes(index)))
      return res.sendStatus(404);
    if (judgePreview) res.set('Cache-Control', 'private, no-store');
    const image = await art(room.cards[room.round].source);
    res.type('webp').send(full || judgePreview ? image.data : await tile(image, index));
  });

  io.use((socket, next) =>
    identify(socket.request) ? next() : next(Error('请先登录')),
  );
  const notifyDirectory = installLobbyChannel(io, identify);
  io.on('connection', (socket) => {
    let lastMessage = 0;
    function handle(event, fn) {
      socket.on(event, async (input, reply) => {
        if (typeof reply !== 'function') return;
        try {
          requireThat(
            identify(socket.request) === socket.data.name ||
              (event === 'join' && identify(socket.request)),
            '请先登录',
          );
          reply((await fn(input)) ?? {});
        } catch (error) {
          reply({ error: error.message || '操作失败' });
        }
      });
    }
    handle('join', async (code) => {
      const name = identify(socket.request),
        room = all.get(String(code));
      requireThat(room, '房间不存在');
      if (!room.players.some((p) => p.name === name)) {
        requireThat(room.phase !== 'finished', '这场对局已结束');
        requireThat(canJoinNew(room, name), '对局已经开始');
        requireThat(room.players.length < 17, '房间已满');
        room.players.push({
          name,
          score: room.phase === 'waiting' ? 0 : room.cards.length * 10,
        });
      }
      if (room.phase !== 'waiting' && canGuess(name, author(room), judge(room)) &&
          !room.order.includes(name) && ['playing', 'open', 'buzzed'].includes(room.phase))
        room.order.push(name);
      const prior = all.get(socket.data.code);
      if (prior && prior !== room) await socket.leave(prior.code);
      socket.data.code = room.code;
      socket.data.name = name;
      await socket.join(room.code);
      if (prior && prior !== room) {
        if (['playing', 'buzzed'].includes(prior.phase)) {
          syncPresence(prior);
          persist(prior);
        } else notify(prior);
      }
      syncPresence(room);
      persist(room);
      return snapshot(room);
    });
    handle('move', async ({ type, value } = {}) => {
      const room = all.get(socket.data.code),
        name = socket.data.name;
      requireThat(room && !busy.has(room.code), '请稍后再试');
      busy.add(room.code);
      try {
        const host = name === room.host;
        const referee = judge(room);
        const isJudge = name === referee;
        const guessing = canGuess(name, author(room), referee);
        switch (type) {
          case 'start':
          case 'next':
            requireThat(
              host && room.phase === (type === 'start' ? 'waiting' : 'settled'),
              '现在无法切换',
            );
            await begin(room);
            if (type === 'start') {
              for (const player of room.players) player.score = room.cards.length * 10;
              room.ownerJudges = true;
            }
            break;
          case 'flip':
            requireThat(guessing, '牌主与裁判不能猜这张牌');
            requireThat(online(room, referee), '等待裁判上线');
            requireThat(
              room.phase === 'playing' && current(room) === name,
              '还没到你的回合',
            );
            requireThat(
              Number.isInteger(value) &&
                value >= 0 &&
                value < GRID ** 2 &&
                !room.tiles.includes(value),
              '选一格未翻开的牌',
            );
            room.tiles.push(value);
            logRoomEvent(room, {
              type: 'flip',
              name,
              position: value,
              points: cost(value),
            });
            room.players.find((p) => p.name === name).score -= cost(value);
            if (room.tiles.length === GRID ** 2) room.phase = 'open';
            else advance(room);
            break;
          case 'buzz':
            requireThat(
              guessing && online(room, referee) &&
                ['playing', 'open'].includes(room.phase) &&
                !room.locked.includes(name),
              '现在无法抢答',
            );
            room.buzz = name;
            logRoomEvent(room, { type: 'buzz', name });
            room.beforeBuzz = room.phase;
            room.phase = 'buzzed';
            break;
          case 'correct':
          case 'wrong':
            requireThat(
              isJudge && room.phase === 'buzzed' && value === room.buzz,
              '当前没有抢答',
            );
            if (type === 'correct') {
              room.players.find((p) => p.name === room.buzz).score += REWARD;
              logRoomEvent(room, {
                type: 'correct',
                name: room.buzz,
                points: REWARD,
              });
              settle(room, room.buzz);
            } else {
              logRoomEvent(room, { type: 'wrong', name: room.buzz });
              room.locked.push(room.buzz);
              room.buzz = null;
              room.phase = room.beforeBuzz;
              if (!online(room, current(room))) advance(room);
            }
            break;
          case 'reveal':
            requireThat(isJudge && room.phase === 'open', '裁判可在翻完棋盘后揭晓');
            logRoomEvent(room, { type: 'reveal' });
            settle(room);
            break;
          case 'skip': {
            requireThat(host && ['playing', 'buzzed', 'open'].includes(room.phase) &&
              !online(room, referee), '只有裁判离线时，房主可以跳过');
            refundFlips(room);
            logRoomEvent(room, { type: 'skip' });
            settle(room, null, true);
            break;
          }
          default:
            throw Error('无效操作');
        }
        persist(room);
      } finally {
        busy.delete(room.code);
      }
    });
    handle('danmaku', (payload) => {
      const room = all.get(socket.data.code);
      const message = typeof payload === 'string' ? payload.trim() : '';
      const reaction =
        typeof payload?.reaction === 'string' &&
        [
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
        ].includes(payload.reaction)
          ? payload.reaction
          : null;
      requireThat(
        room && (reaction || (message && [...message].length <= 32)),
        '弹幕最多 32 字',
      );
      requireThat(Date.now() - lastMessage >= 2200, '发得太快了');
      lastMessage = Date.now();
      io.to(room.code).emit('danmaku', {
        name: socket.data.name,
        message,
        reaction,
      });
    });
    socket.on('disconnect', () => {
      const room = all.get(socket.data.code);
      if (!room) return;
      if (['playing', 'buzzed'].includes(room.phase)) {
        syncPresence(room);
        persist(room);
      } else notify(room);
    });
  });
}
