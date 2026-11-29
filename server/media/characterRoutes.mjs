import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function characterRoutes(app, media) {
  let manifest;
  try {
    manifest = JSON.parse(await readFile('public/character-pack.json', 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!manifest) return;

  const { version, assets } = manifest;
  const inventory = new Map();
  for (const asset of Object.values(assets)) {
    for (const variant of Object.values(asset.variants)) {
      inventory.set(variant.name, variant.sha256);
    }
  }
  const cached = new Map();
  app.get('/character-assets/:version/:name', async (req, res) => {
    const { version: requestedVersion, name } = req.params;
    const hash = inventory.get(name);
    if (requestedVersion !== version || !hash) return res.sendStatus(404);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.set('ETag', '"' + hash + '"');
    if (req.fresh) return res.status(304).end();
    if (!cached.has(name)) {
      if (cached.size >= 30) cached.delete(cached.keys().next().value);
      cached.set(
        name,
        media
          .sticker(version, name)
          .then((body) => {
            if (createHash('sha256').update(body).digest('hex') !== hash)
              throw Error('素材校验失败');
            return body;
          })
          .catch((error) => {
            cached.delete(name);
            throw error;
          }),
      );
    }
    try {
      res.type('webp').send(await cached.get(name));
    } catch (error) {
      res.set('Cache-Control', 'no-store');
      if (error.code === 'ENOENT' || error.statusCode === 404)
        return res.sendStatus(404);
      throw error;
    }
  });
}
