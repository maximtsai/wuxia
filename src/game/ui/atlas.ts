interface AtlasFrame {
  frame: { x: number; y: number; w: number; h: number };
  slice?: number;
}
interface Atlas {
  frames: Record<string, AtlasFrame>;
  meta: { size: { w: number; h: number } };
}

let loading: Promise<void> | undefined;
const hudBarFrames = new Set([
  'bar-life',
  'bar-life-paint',
  'bar-qi',
  'bar-qi-paint',
]);
/** One shared image supplies every frame, button, icon, bottle and HUD portrait. */
export function loadUiAtlas() {
  return (loading ??= installAtlas());
}

async function installAtlas() {
  const base = `${import.meta.env.BASE_URL}images/ui/`;
  const image = new Image();
  image.src = `${base}ink-ui.png`;
  const [atlas] = await Promise.all([
    fetch(`${base}ink-ui.json`).then(async (response) => {
      if (!response.ok) throw new Error('The UI atlas could not be loaded.');
      return (await response.json()) as Atlas;
    }),
    image.decode(),
  ]);
  const { w, h } = atlas.meta.size;
  if (image.naturalWidth !== w || image.naturalHeight !== h)
    throw new Error('UI atlas image and frame metadata do not match.');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;
  const root = document.documentElement;
  root.style.setProperty('--ui-sheet', `url("${image.src}")`);
  const css: string[] = [];
  for (const [name, { frame: f, slice }] of Object.entries(atlas.frames)) {
    if (
      !/^[a-z0-9-]+$/.test(name) ||
      f.x < 0 ||
      f.y < 0 ||
      f.w <= 0 ||
      f.h <= 0 ||
      f.x + f.w > w ||
      f.y + f.h > h
    )
      throw new Error(`Invalid UI atlas frame: ${name}`);
    if (slice || hudBarFrames.has(name)) {
      // CSS borders and bar paint need isolated frames. These in-memory crops
      // still come from the one atlas request; there are no loose art files.
      canvas.width = f.w;
      canvas.height = f.h;
      context.drawImage(image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      root.style.setProperty(`--ui-${name}`, `url("${canvas.toDataURL()}")`);
    }
    css.push(
      `[data-ui="${name}"]{aspect-ratio:${f.w}/${f.h};background-size:calc(${w / f.w} * var(--sprite-size)) calc(${h / f.w} * var(--sprite-size));background-position:calc(${-f.x / f.w} * var(--sprite-size)) calc(${-f.y / f.w} * var(--sprite-size));}`,
    );
  }
  let style = document.querySelector<HTMLStyleElement>('#ui-atlas-frames');
  if (!style) {
    style = document.createElement('style');
    style.id = 'ui-atlas-frames';
    document.head.append(style);
  }
  style.textContent = css.join('\n');
}

/** Decorative art: the surrounding control or visible text supplies its name. */
export function sprite(name: string, className = '') {
  return `<span class="ui-sprite ${className}" data-ui="${name}" aria-hidden="true"></span>`;
}
