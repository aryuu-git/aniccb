import express from 'express';
import { randomUUID } from 'node:crypto';
import { uploadPicture } from '../game/board.mjs';

export function albumRoutes(app, { db, media }) {
  app.get('/api/decks', (req, res) => {
    const albums = db.prepare(`
      SELECT decks.*, count(cards.id) AS total,
        (SELECT json_group_array(id) FROM (
          SELECT id FROM cards
          WHERE deck = decks.id AND owner = ? AND hidden = 0
          ORDER BY rowid DESC LIMIT 3
        )) AS preview
      FROM decks
      LEFT JOIN cards ON cards.deck = decks.id AND cards.hidden = 0
      GROUP BY decks.id
      ORDER BY coalesce((
        SELECT max(c.rowid) FROM cards c
        WHERE c.deck = decks.id AND c.hidden = 0 AND c.source LIKE 'media/%'
      ), 0) DESC, decks.rowid
    `).all(req.user);
    res.json(albums.map(album => ({ ...album, preview: JSON.parse(album.preview) })));
  });
  app.post('/api/decks', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || [...name].length > 28)
      return res.status(400).json({ error: '牌组名称需要 1–28 字' });
    const id = randomUUID();
    db.prepare('INSERT INTO decks VALUES (?,?,?)').run(id, name, req.user);
    res.status(201).json({ id });
  });
  app.patch('/api/decks/:id', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || [...name].length > 28)
      return res.status(400).json({ error: '相簿名需要 1–28 字' });
    const changed = db
      .prepare('UPDATE decks SET name=? WHERE id=? AND owner=?')
      .run(name, req.params.id, req.user);
    if (!changed.changes)
      return res.status(404).json({ error: '只有创建者可以改名' });
    res.status(204).end();
  });
  app.get('/api/decks/:id', (req, res) => {
    const deck = db.prepare('SELECT * FROM decks WHERE id=?').get(req.params.id);
    if (!deck) return res.sendStatus(404);
    const contributors = db
      .prepare(
        'SELECT owner,count(*) AS total FROM cards WHERE deck=? AND hidden=0 GROUP BY owner ORDER BY total DESC',
      )
      .all(deck.id);
    const mine = db
      .prepare(
        'SELECT id FROM cards WHERE deck=? AND hidden=0 AND owner=? ORDER BY rowid DESC',
      )
      .all(deck.id, req.user);
    res.json({
      ...deck,
      contributors,
      mine,
      total: contributors.reduce((sum, x) => sum + x.total, 0),
    });
  });
  const uploadReceipt = db.prepare(
    'SELECT card FROM upload_receipts WHERE owner=? AND deck=? AND token=?',
  );
  const uploadLocks = new Map();
  app.post(
    '/api/decks/:id/cards',
    express.raw({ type: 'image/*', limit: '10mb' }),
    async (req, res) => {
      if (!db.prepare('SELECT 1 FROM decks WHERE id=?').get(req.params.id))
        return res.sendStatus(404);
      if (!Buffer.isBuffer(req.body))
        return res.status(400).json({ error: '请选择图片' });
      const supplied = req.get('X-Upload-Id');
      if (supplied && !/^[a-f0-9]{32}$/.test(supplied))
        return res.status(400).json({ error: '上传编号无效' });
      const args = [req.user, req.params.id, supplied || randomUUID()];
      const key = JSON.stringify(args);
      const previous = uploadReceipt.get(...args);
      if (previous) return res.status(200).json({ id: previous.card });
      if (!uploadLocks.has(key)) {
        const job = (async () => {
          let image;
          try {
            image = await uploadPicture(req.body);
          } catch {
            throw Object.assign(Error('无法读取这张图片'), { status: 422 });
          }
          const id = randomUUID();
          const source = 'media/' + id + '.webp';
          await media.write(source, image.data);
          db.exec('BEGIN');
          try {
            db.prepare(
              'INSERT INTO cards(id,deck,owner,source) VALUES (?,?,?,?)',
            ).run(id, req.params.id, req.user, source);
            db.prepare('INSERT INTO upload_receipts VALUES (?,?,?,?)').run(
              ...args,
              id,
            );
            db.exec('COMMIT');
          } catch (error) {
            db.exec('ROLLBACK');
            await media.discard(source).catch(() => {});
            throw error;
          }
          return id;
        })().finally(() => uploadLocks.delete(key));
        uploadLocks.set(key, job);
      }
      try {
        res.status(201).json({ id: await uploadLocks.get(key) });
      } catch (error) {
        if (error.status === 422)
          return res.status(422).json({ error: error.message });
        throw error;
      }
    },
  );
  app.get('/api/cards/:id', async (req, res) => {
    const card = db
      .prepare('SELECT source FROM cards WHERE id=? AND owner=? AND hidden=0')
      .get(req.params.id, req.user);
    if (!card) return res.sendStatus(404);
    const width = Number(req.query.width);
    if ([320, 640, 960].includes(width))
      return res.type('webp').send(await media.thumbnail(card.source, width));
    res.type(card.source.split('.').at(-1)).send(await media.read(card.source));
  });
  app.delete('/api/cards/:id', (req, res) => {
    const result = db
      .prepare('UPDATE cards SET hidden=1 WHERE id=? AND owner=? AND hidden=0')
      .run(req.params.id, req.user);
    if (!result.changes) return res.sendStatus(404);
    res.status(204).end();
  });
}
