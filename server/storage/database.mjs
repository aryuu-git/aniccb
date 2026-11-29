import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(data) {
  const db = new DatabaseSync(join(data, 'aniccb.sqlite'));
  db.exec(`
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY,salt TEXT NOT NULL,secret TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY,name TEXT NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS decks (id TEXT PRIMARY KEY,name TEXT NOT NULL,owner TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cards (id TEXT PRIMARY KEY,deck TEXT NOT NULL,owner TEXT NOT NULL,source TEXT NOT NULL,hidden INTEGER DEFAULT 0);
    CREATE INDEX IF NOT EXISTS deck_cards ON cards(deck,hidden);
    CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY,body TEXT NOT NULL);
  `);

  db.exec(
    'CREATE TABLE IF NOT EXISTS upload_receipts (owner TEXT, deck TEXT, token TEXT, card TEXT, PRIMARY KEY (owner,deck,token))',
  );
  return db;
}

export async function seedDefaultDecks(db, media) {
  let contents;
  try {
    contents = await media.catalog();
  } catch (error) {
    if (media.mode === 'disk' && error.code === 'ENOENT') return;
    throw error;
  }
  const catalog = JSON.parse(contents);
  if (
    catalog.decks.length !== 2 ||
    catalog.decks.some((deck) => deck.cards.length !== 42)
  )
    throw Error('A/B 牌组需要各 42 张');
  for (const deck of catalog.decks) {
    db.prepare('INSERT OR IGNORE INTO decks VALUES (?,?,?)').run(
      deck.id,
      deck.name,
      'aryuu',
    );
    for (const file of deck.cards) {
      if (!/^\d{3}\.(png|jpg)$/i.test(file)) throw Error('牌组文件名无效');
      db.prepare(
        'INSERT OR IGNORE INTO cards(id,deck,owner,source) VALUES (?,?,?,?)',
      ).run(
        createHash('sha256')
          .update(deck.id + file)
          .digest('hex'),
        deck.id,
        'aryuu',
        'seed/' + file,
      );
    }
  }
}
