import { randomBytes, createHash } from 'node:crypto';

const hash = (value) => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(32).toString('hex');
const year = 365 * 86400_000;
function readToken(req, name) {
  const value = (req.headers.cookie ?? '')
    .split(';')
    .map((x) => x.trim())
    .find((x) => x.startsWith(name + '='))
    ?.slice(name.length + 1);
  return /^[a-f0-9]{64}$/.test(value ?? '') ? value : null;
}
export function accounts(db, app, io) {
  const session = (req) => readToken(req, 'aniccb');
  const identify = (req) => {
    const token = session(req);
    return (
      token &&
      db
        .prepare('SELECT name FROM sessions WHERE token=? AND expires>?')
        .get(hash(token), Date.now())?.name
    );
  };
  const options = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
  const attempts = new Map();
  setInterval(() => attempts.clear(), 15 * 60_000).unref();

  app.post('/api/login', (req, res) => {
    const count = attempts.get(req.ip) ?? 0;
    if (count >= 40) return res.status(429).json({ error: '请稍后再试' });
    attempts.set(req.ip, count + 1);
    const name =
      typeof req.body?.name === 'string'
        ? req.body.name.normalize('NFKC').trim().toLowerCase()
        : '';
    if (!/^[\p{L}\p{N}_-]{2,20}$/u.test(name))
      return res.status(400).json({ error: '昵称需要 2–20 字' });
    db.prepare("INSERT OR IGNORE INTO users VALUES (?, '', '')").run(name);
    const token = randomToken();
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(
      hash(token),
      name,
      Date.now() + year,
    );
    res.cookie('aniccb', token, { ...options, maxAge: year }).json({ name });
  });

  app.post('/api/logout', (req, res) => {
    const token = session(req);
    if (token) {
      db.prepare('DELETE FROM sessions WHERE token=?').run(hash(token));
      for (const socket of io.sockets.sockets.values())
        if (session(socket.request) === token) socket.disconnect(true);
    }
    res.clearCookie('aniccb', options).json({});
  });
  return identify;
}
