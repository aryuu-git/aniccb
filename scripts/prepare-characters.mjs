import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import sharp from 'sharp';

const sources = process.argv[2] || 'art/character-variants';
// Welcome, turn, think, buzz, correct, wrong in sheet reading order.
const sheets = {
  male: ['wave', 'ready', 'curious', 'rush', 'laugh', 'oops'],
  female: ['together', 'focus', 'pages', 'peek', 'cheer', 'wait'],
};
const hash = (input) => createHash('sha256').update(input).digest('hex');
const work = [];
const assets = {};
for (const [actor, ids] of Object.entries(sheets)) {
  const input = await readFile(join(sources, actor + '-reactions.png'));
  const { width, height, hasAlpha } = await sharp(input).metadata();
  if (!hasAlpha || width % 3 || height % 2 || width < 1536 || height < 1024)
    throw Error(actor + ' needs a transparent 3 × 2 reaction sheet');
  const cellWidth = width / 3;
  const cellHeight = height / 2;
  for (const [index, id] of ids.entries()) {
    const sprite = await sharp(input)
      .extract({
        left: (index % 3) * cellWidth,
        top: Math.floor(index / 3) * cellHeight,
        width: cellWidth,
        height: cellHeight,
      })
      .png()
      .toBuffer();
    await prepare(id, sprite);
  }
}

async function prepare(id, input) {
  const variants = {};
  for (const size of [256, 512]) {
    const name = id + '-' + size + '.webp';
    const foreground = await sharp(input)
      .trim({ background: '#00000000', threshold: 8 })
      .resize({
        width: Math.round(size * 0.97),
        height: Math.round(size * 0.97),
        fit: 'inside',
        withoutEnlargement: true,
        kernel: 'lanczos3',
      })
      .png()
      .toBuffer();
    const body = await sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background: '#00000000',
      },
    })
    .composite([{ input: foreground, gravity: 'centre' }])
      .webp({ quality: 94, alphaQuality: 100 })
      .toBuffer();
    variants[size] = { name, sha256: hash(body), bytes: body.length };
    work.push({ name, body });
  }
  assets[id] = { variants };
}
const version = hash(JSON.stringify(assets)).slice(0, 12);
const folder = resolve('public', 'character-packs', version);
await mkdir(folder, { recursive: true });
await Promise.all(
  work.map(({ name, body }) => writeFile(join(folder, name), body)),
);
await writeFile(
  resolve('public', 'character-pack.json'),
  JSON.stringify({ version, assets }, null, 2) + '\n',
);
console.log(version, work.length, folder);
