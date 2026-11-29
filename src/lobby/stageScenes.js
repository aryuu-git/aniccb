const scenes = {
  together: {
    paper: '#cbdcff',
    ink: '#253d96',
    flare: '#fff5c2',
    motion: 'arrive',
  },
  peek: { paper: '#ffe9bb', ink: '#75411e', flare: '#f5a581', motion: 'peek' },
  rush: { paper: '#ffcbd6', ink: '#882c63', flare: '#ffe791', motion: 'dash' },
  cheer: { paper: '#ffd8b9', ink: '#893f2a', flare: '#fff3ac', motion: 'jump' },
  curious: {
    paper: '#e2d8ff',
    ink: '#523d9f',
    flare: '#b2e1fc',
    motion: 'peek',
  },
  laugh: { paper: '#c7edff', ink: '#254b8c', flare: '#ffbcd1', motion: 'jump' },
  oops: { paper: '#ffcfde', ink: '#812f6d', flare: '#c8b6f5', motion: 'dash' },
  focus: {
    paper: '#c1eeee',
    ink: '#20546e',
    flare: '#a7cafa',
    motion: 'arrive',
  },
  wave: { paper: '#cee2ff', ink: '#394b9a', flare: '#ffd7ef', motion: 'peek' },
  ready: { paper: '#c9efe2', ink: '#225c62', flare: '#c8d7fa', motion: 'jump' },
  wait: { paper: '#d8e4ff', ink: '#424489', flare: '#ead1fa', motion: 'peek' },
  pages: {
    paper: '#f4d8ef',
    ink: '#753c79',
    flare: '#c6dbff',
    motion: 'arrive',
  },
};

export function stageScene(mascot) {
  return Object.hasOwn(scenes, mascot) ? scenes[mascot] : scenes.together;
}

export function savedMascot(storage, user) {
  try {
    const mascot = (storage ?? window.localStorage).getItem(
      'aniccb:lobby:mascot:' + user,
    );
    if (Object.hasOwn(scenes, mascot)) return mascot;
  } catch {}
  return 'together';
}

export function saveMascot(storage, user, mascot) {
  if (!Object.hasOwn(scenes, mascot)) return;
  try {
    (storage ?? window.localStorage).setItem(
      'aniccb:lobby:mascot:' + user,
      mascot,
    );
  } catch {}
}
