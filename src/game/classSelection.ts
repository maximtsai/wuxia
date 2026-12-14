import { beginFlourish } from './ui/beginFlourish';
import { classes, type ClassId } from '../content/phase2';
import { theme } from '../content/catalog';
const portraits: Record<
  ClassId,
  { file: string; accent: string; role: string; description: string }
> = {
  warrior: {
    file: 'warrior',
    accent: '#eb836d',
    role: 'Strength and endurance',
    description: 'Stand like a mountain, then bring it down with one blow.',
  },
  caster: {
    file: 'caster',
    accent: '#bfe7fa',
    role: 'Qi techniques',
    description: 'Gather Qi until the air trembles. Then let the storm break.',
  },
  shadow: {
    file: 'shadow',
    accent: '#edc65a',
    role: 'Speed and critical hits',
    description: 'Strike three times before your foe can draw breath.',
  },
  balanced: {
    file: 'wanderer',
    accent: '#87c6a3',
    role: 'All-rounder',
    description:
      'Gather the arts of every school and weave them into your own.',
  },
};
/**
 * Strengths and weaknesses against Wanderer's balanced stats, read from class data
 * so balance changes keep the card accurate.
 */
function traits(id: ClassId) {
  const base = classes.balanced,
    c = classes[id],
    stats = [
      ['strength', 'Strength'],
      ['speed', 'Speed'],
      ['life', 'Life'],
      ['mana', 'Qi'],
    ] as const;
  const up = stats.filter(([k]) => c[k] > base[k]),
    down = stats.filter(([k]) => c[k] < base[k]);
  const items =
    up.length || down.length
      ? [
          ...up.map(([, n]) => `<span class="trait up">+${n}</span>`),
          // Strengths and weaknesses each get their own line.
          ...(up.length && down.length
            ? ['<span class="trait-break" aria-hidden="true"></span>']
            : []),
          ...down.map(([, n]) => `<span class="trait down">−${n}</span>`),
        ]
      : ['<span class="trait even">Balanced in every stat</span>'];
  // --i staggers each item's pop-in.
  return `<span class="class-traits">${items
    .map((html, i) => html.replace('<span ', `<span style="--i:${i}" `))
    .join('')}</span>`;
}
/**
 * Continue loads the newest save. When both the monk save and the autosave
 * exist, the older one is offered beside it.
 */
function continueButtons(saves: readonly ('manual' | 'auto')[]) {
  if (!saves.length) return '';
  const label = (slot: 'manual' | 'auto') =>
    slot === 'auto' ? 'autosave' : 'monk save';
  const [latest, other] = saves;
  return `<div class="class-saves"><button class="class-continue" data-command="load" data-value="${latest}" title="Loads your ${label(latest)}">Continue saved game ↗</button>${other ? `<button class="class-continue class-load-other" data-command="load" data-value="${other}">Load ${label(other)}</button>` : ''}</div>`;
}
export function classSelection(
  notice: string,
  selected: ClassId | null = null,
  saves: readonly ('manual' | 'auto')[] = [],
  enter = false,
) {
  const art = selected ? portraits[selected] : null;
  return `<div class="class-screen${enter ? ' entering' : ''}"><div class="class-heading"><div class="game-brand"><div><p>${theme.title}</p><h1>Choose your path</h1></div></div>${continueButtons(saves)}</div><div class="class-columns" role="group" aria-label="Choose a class">${(
    ['warrior', 'caster', 'shadow', 'balanced'] as ClassId[]
  )
    .map((id) => {
      const a = portraits[id];
      return `<button type="button" class="class-column" style="--class-accent:${a.accent};--n:${['warrior', 'caster', 'shadow', 'balanced'].indexOf(id)}" data-command="preview-class" data-value="${id}" aria-label="Choose ${classes[id].name}" aria-pressed="${selected === id}"><img src="${import.meta.env.BASE_URL}images/classes/${a.file}-stick-wuxia.png" alt="" width="1024" height="1536"><span class="class-shade"></span><span class="class-check" aria-hidden="true">✓</span><span class="class-caption"><span class="class-name">${classes[id].name}</span><span class="class-tagline">${a.role}</span><span class="class-traits-wrap" aria-hidden="${selected !== id}">${traits(id)}</span></span></button>`;
    })
    .join(
      '',
    )}</div><div class="class-decision"><p id="class-description" class="desc-in" aria-live="polite">${art ? art.description : ''}</p><span class="begin-wrap"><button class="class-begin" data-command="class" data-value="${selected ?? ''}" aria-disabled="${!selected}">Begin journey</button><span class="begin-stroke" aria-hidden="true"></span></span></div><p id="notice" role="status">${notice}</p></div>`;
}

/**
 * Selects a class on the already-rendered screen without rebuilding it, so the
 * card, traits, description and button animate. Returns false when the screen
 * is not on the page (the caller then renders it normally).
 */
export function previewClassInPlace(
  root: HTMLElement,
  selected: ClassId,
  onFlick?: (seconds: number) => void,
) {
  const screen = root.querySelector('.class-screen');
  if (!screen) return false;
  for (const card of screen.querySelectorAll<HTMLElement>('.class-column')) {
    const on = card.dataset.value === selected;
    card.setAttribute('aria-pressed', String(on));
    card
      .querySelector('.class-traits-wrap')
      ?.setAttribute('aria-hidden', String(!on));
  }
  const description = screen.querySelector<HTMLElement>('#class-description');
  if (description) {
    description.textContent = portraits[selected].description;
    // Restart the fade so each new description eases in.
    description.classList.remove('desc-in');
    void description.offsetWidth;
    description.classList.add('desc-in');
  }
  const begin = screen.querySelector<HTMLButtonElement>('.class-begin');
  if (begin) {
    const first = begin.getAttribute('aria-disabled') === 'true';
    if (first) begin.classList.add('ready');
    begin.setAttribute('aria-disabled', 'false');
    begin.dataset.value = selected;
    beginFlourish(root, first, onFlick);
  }
  screen.classList.remove('entering');
  return true;
}

/**
 * Begin pressed with no class chosen: the description line says what is
 * missing. Returns false when the screen is not on the page.
 */
export function promptClassChoice(root: HTMLElement) {
  const description = root.querySelector<HTMLElement>(
    '.class-screen #class-description',
  );
  if (!description) return false;
  description.textContent = 'Pick a path first';
  description.classList.remove('desc-in');
  void description.offsetWidth;
  description.classList.add('desc-in');
  return true;
}
