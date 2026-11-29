import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import sharp from 'sharp';
import { openMedia } from '../server/media/media.mjs';
import { picture, GRID, tile, cost } from '../server/game/board.mjs';

async function fixture(context) {
  const root = await mkdtemp(join(tmpdir(), 'aniccb-media-'));
  context.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, 'seed'));
  await mkdir(join(root, 'media'));
  return root;
}

const source = 'seed/012.png';
const upload = 'media/12345678-abcd-1234-abcd-123456789012.webp';
const solid = (width, height) =>
  sharp({
    create: { width, height, channels: 3, background: '#a13f67' },
  })
    .png()
    .toBuffer();

test('disk dev mode preserves original bytes and reads its catalog', async (context) => {
  const root = await fixture(context);
  const media = await openMedia(root, {});
  const input = await solid(401, 310);
  const catalog = JSON.stringify({ decks: [] });
  await writeFile(join(root, source), input);
  await writeFile(join(root, 'seed', 'decks.json'), catalog);
  assert.equal(media.mode, 'disk');
  assert.equal(await media.catalog(), catalog);
  assert.deepEqual(await media.read(source), input);
});

test('requests different thumbnail sizes without enlarging tiny photos', async (context) => {
  const root = await fixture(context);
  const media = await openMedia(root, {});
  await writeFile(join(root, source), await solid(1279, 840));
  const widths = [];
  for (const size of [320, 640, 960]) {
    const info = await sharp(await media.thumbnail(source, size)).metadata();
    assert.equal(info.format, 'webp');
    widths.push(info.width);
  }
  assert.deepEqual(widths, [320, 640, 960]);
  await writeFile(join(root, 'seed', '013.png'), await solid(60, 72));
  const small = await sharp(
    await media.thumbnail('seed/013.png', 640),
  ).metadata();
  assert.equal(small.width, 60);
  assert.equal(small.height, 72);
});

test('failed thumbnail reads can be retried after the input exists', async (context) => {
  const root = await fixture(context);
  const media = await openMedia(root, {});
  await assert.rejects(media.thumbnail(source, 320), { code: 'ENOENT' });
  await writeFile(join(root, source), await solid(450, 500));
  const metadata = await sharp(await media.thumbnail(source, 320)).metadata();
  assert.equal(metadata.height, 320);
});

test('local uploads can be persisted and discarded', async (context) => {
  const root = await fixture(context);
  const media = await openMedia(root, {});
  const original = await picture(await solid(700, 800));
  await media.write(upload, original.data);
  assert.deepEqual(await readFile(join(root, upload)), original.data);
  await media.discard(upload);
  await assert.rejects(media.read(upload), { code: 'ENOENT' });
});

test('invalid object paths are rejected before performing I/O', async (context) => {
  const root = await fixture(context);
  const media = await openMedia(root, {});
  for (const path of [
    '../seed/012.png',
    'seed/../013.jpg',
    'media/a.webp',
    'seed/99.webp',
  ]) {
    await assert.rejects(media.read(path), /图片存储路径无效/);
  }
  await assert.rejects(media.sticker('../0312', 'peek-512.webp'), {
    statusCode: 404,
  });
  await assert.rejects(media.sticker('010203040506', '../peek-512.webp'), {
    statusCode: 404,
  });
});

test('configured COS fails early with incomplete configuration', async (context) => {
  const root = await fixture(context);
  await assert.rejects(
    openMedia(root, { ANICCB_COS_BUCKET: 'placeholder' }),
    /凭据文件/,
  );
});

test('the higher-resolution complete image and tile dimensions line up', async () => {
  const input = await solid(2701, 2101);
  const full = await picture(input);
  assert.equal(full.width, 2701);
  assert.equal(full.height, 2101);
  const widths = [];
  const heights = [];
  for (let i = 0; i < GRID; i++) {
    widths.push((await sharp(await tile(full, i)).metadata()).width);
    heights.push((await sharp(await tile(full, i * GRID)).metadata()).height);
  }
  assert.equal(
    widths.reduce((sum, value) => sum + value, 0),
    full.width,
  );
  assert.equal(
    heights.reduce((sum, value) => sum + value, 0),
    full.height,
  );
  assert.deepEqual([0, 6, 12, 18, 24].map(cost), [1, 3, 5, 3, 1]);
});
