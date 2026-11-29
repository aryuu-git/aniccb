import pack from '../../public/character-pack.json';

export function characterSources(id, local = false) {
  const variants = pack.assets[id]?.variants;
  if (!variants) return null;
  const root = (local ? '/character-packs/' : '/character-assets/') + pack.version + '/';
  return {
    src: root + variants[512].name,
    srcSet: Object.entries(variants)
      .map(([width, variant]) => root + variant.name + ' ' + width + 'w')
      .join(', '),
  };
}
