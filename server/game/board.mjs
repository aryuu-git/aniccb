import sharp from 'sharp';
export const GRID = 5;
export const REWARD = 10;
export function cost(i) {
  const x = i % GRID,
    y = Math.floor(i / GRID);
  return 1 + 2 * Math.min(x, y, GRID - 1 - x, GRID - 1 - y);
}
export async function uploadPicture(input) {
  const { data, info } = await sharp(input, { limitInputPixels: 32_000_000 })
    .rotate()
    .webp({ quality: 96, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true });
  if (info.width < GRID || info.height < GRID) throw Error('图片尺寸太小');
  return { data, width: info.width, height: info.height };
}
export async function picture(input) {
  const { data, info } = await sharp(input, { limitInputPixels: 32_000_000 })
    .rotate()
    .resize({
      width: 2800,
      height: 2200,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 94 })
    .toBuffer({ resolveWithObject: true });
  if (info.width < GRID || info.height < GRID) throw Error('图片尺寸太小');
  return { data, width: info.width, height: info.height };
}
export function tile({ data, width, height }, i) {
  const x = i % GRID,
    y = Math.floor(i / GRID);
  const edge = (n, size) => Math.floor((n * size) / GRID);
  return sharp(data)
    .extract({
      left: edge(x, width),
      top: edge(y, height),
      width: edge(x + 1, width) - edge(x, width),
      height: edge(y + 1, height) - edge(y, height),
    })
    .webp({ quality: 94 })
    .toBuffer();
}
