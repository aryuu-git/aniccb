import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import COS from 'cos-nodejs-sdk-v5';

const [credentials, bucket, region = 'ap-shanghai', prefix = 'aniccb'] =
  process.argv.slice(2);
if (!credentials || !bucket)
  throw Error(
    'Usage: node scripts/publish-characters.mjs <credential file> <bucket> [region] [prefix]',
  );
const identity = JSON.parse(await readFile(credentials, 'utf8'));
const client = new COS({
  SecretId: identity.secretId,
  SecretKey: identity.secretKey,
  SecurityToken: identity.token,
  Timeout: 20000,
});
const manifest = JSON.parse(
  await readFile('public/character-pack.json', 'utf8'),
);
const { version, assets } = manifest;
const inventory = Object.values(assets).flatMap((asset) =>
  Object.values(asset.variants),
);
for (const file of inventory) {
  const Key = prefix + '/characters/' + version + '/' + file.name;
  const Body = await readFile(
    join('public', 'character-packs', version, file.name),
  );
  const digest = (buffer) => createHash('sha256').update(buffer).digest('hex');
  if (digest(Body) !== file.sha256)
    throw Error('Invalid local variant ' + file.name);
  const params = { Bucket: bucket, Region: region, Key };
  await client.putObject({
    ...params,
    Body,
    ContentType: 'image/webp',
    CacheControl: 'public, max-age=31536000, immutable',
  });
  const remote = await client.getObject(params);
  if (digest(remote.Body) !== file.sha256)
    throw Error('COS verification failed for ' + file.name);
  console.log(file.name, file.bytes);
}
console.log('Verified', inventory.length, 'COS objects');
