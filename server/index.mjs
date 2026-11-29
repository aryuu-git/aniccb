import express from 'express';
import { createServer } from 'node:http';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Server } from 'socket.io';
import { accounts } from './auth/accounts.mjs';
import { rooms } from './game/rooms.mjs';
import { openMedia } from './media/media.mjs';
import { characterRoutes } from './media/characterRoutes.mjs';
import { albumRoutes } from './albums/routes.mjs';
import { openDatabase, seedDefaultDecks } from './storage/database.mjs';

const data = process.env.ANICCB_DATA || '.data';
await mkdir(join(data, 'media'), { recursive: true });
const media = await openMedia(data);
const db = openDatabase(data);
await seedDefaultDecks(db, media);

const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));
const server = createServer(app);
const io = new Server(server, { maxHttpBufferSize: 16_384 });
const identify = accounts(db, app, io);
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  req.user = identify(req);
  if (!req.user) return res.status(401).json({ error: '请先登录' });
  next();
});
app.get('/api/me', (req, res) => res.json({ name: req.user }));
albumRoutes(app, { db, media });
rooms({ app, db, io, identify, media });
await characterRoutes(app, media);
app.use('/api', (_req, res) => res.status(404).json({ error: '页面不存在' }));
app.use(express.static('dist', { index: false }));
app.use(['/character-assets', '/character-packs', '/characters'], (_req, res) =>
  res.sendStatus(404),
);
app.get('/{*path}', (_req, res) =>
  res.sendFile('index.html', { root: 'dist' }),
);
app.use((error, _req, res, _next) => {
  if (!error.status || error.status >= 500) console.error(error.message);
  res
    .status(error.status || 500)
    .json({ error: error.status === 413 ? '图片超过 10 MB' : '操作失败' });
});
server.listen(
  Number(process.env.PORT || 4180),
  process.env.ANICCB_HOST || '127.0.0.1',
);
