import { createHash } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import COS from 'cos-nodejs-sdk-v5';
import sharp from 'sharp';

const cardPath = /^(seed\/[0-9]{3}\.(?:png|jpg)|media\/[a-f0-9-]{36}\.webp)$/i;
const stickerPath = /^[a-z]+-(?:256|512|1024)\.webp$/;

export async function openMedia(data, env = process.env) {
  const bucket = env.ANICCB_COS_BUCKET;
  const region = env.ANICCB_COS_REGION || 'ap-shanghai';
  const credentials = env.ANICCB_COS_CREDENTIAL_FILE;
  const prefix = (env.ANICCB_COS_PREFIX || 'aniccb').replace(/\/$/, '');
  if (bucket && (!credentials || !/^[a-z0-9][a-z0-9/_-]*$/i.test(prefix))) {
    throw Error('COS 存储需要凭据文件和有效的对象前缀');
  }

  let client;
  let identity;
  let refreshAt = 0;
  async function cos(action, key, extra = {}) {
    if (!client || Date.now() >= refreshAt) {
      const next = JSON.parse(await readFile(credentials, 'utf8'));
      if (
        !next.secretId ||
        !next.secretKey ||
        (next.expiredTime && next.expiredTime <= Date.now() / 1000)
      ) {
        throw Error('COS 凭据不可用');
      }
      const signature = createHash('sha256')
        .update(JSON.stringify(next))
        .digest('hex');
      if (signature !== identity) {
        client = new COS({
          SecretId: next.secretId,
          SecretKey: next.secretKey,
          SecurityToken: next.token,
          Timeout: 15_000,
        });
        identity = signature;
      }
      refreshAt = Date.now() + 30_000;
    }
    try {
      return await client[action]({
        Bucket: bucket,
        Region: region,
        Key: key,
        ...extra,
      });
    } catch (error) {
      throw Object.assign(Error('COS ' + action + ' 失败'), {
        statusCode: Number(error.statusCode) || 502,
      });
    }
  }
  function checkSource(source) {
    if (!cardPath.test(source)) throw Error('图片存储路径无效');
  }
  async function localOrRemote(source) {
    checkSource(source);
    if (bucket) {
      const key = source.startsWith('seed/')
        ? 'deck/' + source.slice(5)
        : prefix + '/' + source;
      try {
        return (await cos('getObject', key)).Body;
      } catch (error) {
        if (error.statusCode !== 404) throw error;
      }
    }
    return readFile(join(data, source));
  }

  const thumbnails = new Map();
  async function thumbnail(source, width) {
    checkSource(source);
    const key = width + ':' + source;
    if (!thumbnails.has(key)) {
      if (thumbnails.size >= 128)
        thumbnails.delete(thumbnails.keys().next().value);
      thumbnails.set(
        key,
        localOrRemote(source)
          .then((body) =>
            sharp(body)
              .rotate()
              .resize({
                width,
                height: width,
                fit: 'inside',
                withoutEnlargement: true,
              })
              .webp({ quality: 90 })
              .toBuffer(),
          )
          .catch((error) => {
            thumbnails.delete(key);
            throw error;
          }),
      );
    }
    return thumbnails.get(key);
  }

  return {
    mode: bucket ? 'cos' : 'disk',
    async catalog() {
      if (!bucket) return readFile(join(data, 'seed', 'decks.json'), 'utf8');
      return (await cos('getObject', 'deck/decks.json')).Body.toString('utf8');
    },
    read: localOrRemote,
    thumbnail,
    async write(source, body) {
      checkSource(source);
      if (bucket)
        await cos('putObject', prefix + '/' + source, {
          Body: body,
          ContentType: 'image/webp',
        });
      else await writeFile(join(data, source), body);
    },
    async discard(source) {
      checkSource(source);
      if (bucket) await cos('deleteObject', prefix + '/' + source);
      else await unlink(join(data, source));
    },
    async sticker(version, name) {
      if (!/^[0-9a-f]{12}$/.test(version) || !stickerPath.test(name)) {
        throw Object.assign(Error('素材不存在'), { statusCode: 404 });
      }
      try {
        return await readFile(join('public', 'character-packs', version, name));
      } catch (error) {
        if (!bucket || error.code !== 'ENOENT') throw error;
      }
      return (
        await cos('getObject', prefix + '/characters/' + version + '/' + name)
      ).Body;
    },
  };
}
