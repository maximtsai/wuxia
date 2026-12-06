import {
  melee,
  type KeyedMotion,
  type MotionData,
} from '../../game/characters/strikes/timing';
import {
  beatRows,
  follow,
  keyFields,
  keyHolder,
  keyIds,
  kindOf,
  motionOf,
  type Field,
  type Group,
  type Holder,
} from './fields';
import type { Use } from './usage';

export type EditorState = {
  motion: KeyedMotion;
  key: string;
  figure: string;
  hits: number;
  dash: boolean;
  playing: boolean;
  speed: number;
  time: number;
};

/** What the panel asks of the scene that owns the figures. */
export interface PanelHost {
  readonly draft: MotionData;
  readonly saved: MotionData;
  readonly state: EditorState;
  readonly figures: { id: string; name: string; group: string }[];
  choose(change: Partial<EditorState>): void;
  edited(): void;
  transport(change: Partial<EditorState>): void;
  /** Where each key of the motion falls, and how long it all runs. */
  timeline(): { total: number; keys: { id: string; time: number }[] };
  revert(): void;
  save(): void;
  /**
   * Called before each change to the data, so it can be undone. A drag's
   * changes undo together; `alone` makes this change a step of its own.
   */
  beforeEdit(alone?: boolean): void;
  /** A slider let go or a number entered: the next change starts a new undo. */
  endEdit(): void;
  undo(): void;
  redo(): void;
  history(): { undo: boolean; redo: boolean };
  /** Who plays the motion in a fight. */
  uses(): Use[];
  /** Shows a user of the motion: an enemy's look, or a class for the player. */
  showUse(enemy: string): void;
}

const GROUP_ICON: Record<Group, string> = {
  beats: '◷',
  body: '⌇',
  arms: '⟋',
  feet: '⊥',
  fx: '✦',
};
const SPEEDS = [1, 0.5, 0.25, 0.1];
const SPEED_LABEL = ['1', '½', '¼', '⅒'];
const KEY_LABEL: Record<string, string> = {
  wind: 'wind',
  hit: 'hit',
  follow: 'follow',
  'second.hit': '2 · hit',
  'second.follow': '2 · follow',
  laterWind: 'later wind',
};

/** Rounds away float noise so saved numbers stay as typed. */
const tidy = (v: number) => Math.round(v * 1e4) / 1e4;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

type Row = { field: Field; holder: () => Holder | undefined; saved?: Holder };

/** The editor's controls, in `#interface` beside the canvas. */
export class MotionPanel {
  private rows: Row[] = [];
  private scrub!: HTMLInputElement;
  private clock!: HTMLOutputElement;
  private listeners: [string, EventListener][] = [];

  constructor(
    private root: HTMLElement,
    private host: PanelHost,
  ) {
    const on = (type: string, fn: (e: Event) => void) => {
      root.addEventListener(type, fn);
      this.listeners.push([type, fn]);
    };
    on('input', (e) => this.input(e.target as HTMLInputElement));
    on('change', (e) => this.change(e.target as HTMLSelectElement));
    on('click', (e) => this.click(e.target as HTMLElement));
    on('dblclick', (e) => this.reset(e.target as HTMLElement));
  }

  destroy() {
    for (const [type, fn] of this.listeners)
      this.root.removeEventListener(type, fn);
    this.root.innerHTML = '';
  }

  /** Builds every control for the current selection. */
  render() {
    const { draft, saved, state } = this.host;
    const kind = kindOf(draft, state.motion);
    const motion = motionOf(draft, state.motion),
      was = motionOf(saved, state.motion);
    const edited = (m: string) =>
      JSON.stringify(motionOf(draft, m as KeyedMotion)) !==
      JSON.stringify(motionOf(saved, m as KeyedMotion));
    const options = (names: string[]) =>
      names
        .map(
          (m) =>
            `<option value="${m}"${m === state.motion ? ' selected' : ''}>${m}${edited(m) ? ' •' : ''}</option>`,
        )
        .join('');
    const figureGroups = [...new Set(this.host.figures.map((f) => f.group))];
    const changed = Object.keys({
      ...draft.strikes,
      ...draft.travel,
      ...draft.gestures,
    }).filter(edited).length;
    const ids = keyIds(draft, state.motion);
    const key = keyHolder(motion, state.key);
    const ease =
      kind !== 'strike' && key
        ? `<select data-ease title="Ease into this key">${['inout', 'in', 'out'].map((e) => `<option${(key.ease ?? 'inout') === e ? ' selected' : ''}>${e}</option>`).join('')}</select>`
        : '';

    this.rows = [
      ...beatRows(motion, kind).map(({ field, path }) => ({
        field,
        holder: () => follow(motionOf(draft, state.motion), path),
        saved: follow(was, path),
      })),
      ...(key
        ? keyFields(draft, state.motion, state.key).map((field) => ({
            field,
            holder: () =>
              keyHolder(motionOf(draft, state.motion), state.key) as Holder,
            saved: keyHolder(was, state.key),
          }))
        : []),
    ];
    let group: Group | null = null,
      seenBeats = false;
    const rows = this.rows
      .map(({ field }, i) => {
        // The `at` of a key belongs with it, below the motion's own beats.
        const head =
          field.group !== group || (field.id === 'at' && seenBeats)
            ? `<div class="me-group" title="${field.group}">${GROUP_ICON[field.group]}${field.id === 'at' ? ` ${ease}` : ''}</div>`
            : '';
        if (field.group === 'beats') seenBeats = true;
        group = field.group;
        return `${head}<div class="me-row" data-row="${i}" title="${esc(field.title)}"><span class="me-name">${field.label}</span><input type="range" min="${field.min}" max="${field.max}" step="${field.step}" data-slider="${i}"><input type="number" step="any" data-num="${i}"></div>`;
      })
      .join('');

    this.root.innerHTML = `<div class="me">
  <div class="me-bar">
    <select data-motion title="Motion">
      <optgroup label="Strikes">${options(Object.keys(draft.strikes))}</optgroup>
      <optgroup label="Travel">${options(Object.keys(draft.travel))}</optgroup>
      <optgroup label="Gestures">${options(Object.keys(draft.gestures))}</optgroup>
    </select>
    <select data-figure title="Figure">${figureGroups
      .map(
        (g) =>
          `<optgroup label="${g}">${this.host.figures
            .filter((f) => f.group === g)
            .map(
              (f) =>
                `<option value="${f.id}"${f.id === state.figure ? ' selected' : ''}>${esc(f.name)}</option>`,
            )
            .join('')}</optgroup>`,
      )
      .join('')}</select>
  </div>
  <div class="me-bar">
    <span class="me-seg${kind === 'gesture' ? ' me-off' : ''}" title="Blows">${[
      1, 2, 3, 4,
    ]
      .map(
        (n) =>
          `<button data-hits="${n}" class="${state.hits === n ? 'on' : ''}">×${n}</button>`,
      )
      .join('')}</span>
    <button data-dash class="me-icon ${state.dash || kind === 'travel' ? 'on' : ''}${melee.has(state.motion) ? '' : ' me-off'}" title="Leap in to the target">⇢</button>
    <span class="me-seg" title="Speed">${SPEEDS.map(
      (s, i) =>
        `<button data-speed="${s}" class="${state.speed === s ? 'on' : ''}">${SPEED_LABEL[i]}</button>`,
    ).join('')}</span>
  </div>
  <div class="me-bar me-transport">
    <button data-play class="me-icon" title="Play / pause (space)">${state.playing ? '❚❚' : '▶'}</button>
    <div class="me-scrub"><input type="range" min="0" max="1" step="0.001" data-scrub><div class="me-ticks"></div></div>
    <output data-clock></output>
  </div>
  <div class="me-keys">${ids
    .map(
      (id) =>
        `<button data-key="${id}" class="${id === state.key ? 'on' : ''}">${KEY_LABEL[id] ?? keyHolder(motion, id)?.at}</button>`,
    )
    .join('')}</div>
  ${this.usesRow()}
  ${motion.note ? `<p class="me-note">${esc(String(motion.note))}</p>` : ''}
  <div class="me-fields">${rows}</div>
  <div class="me-bar me-foot">
    <button data-undo class="me-icon" title="Undo (Ctrl+Z)"${this.host.history().undo ? '' : ' disabled'}>↶</button>
    <button data-redo class="me-icon" title="Redo (Ctrl+Y)"${this.host.history().redo ? '' : ' disabled'}>↷</button>
    <button data-revert class="me-icon" title="Revert this motion to the file"${edited(state.motion) ? '' : ' disabled'}>↺</button>
    <span class="me-status" data-status></span>
    <button data-save class="me-save" title="Write every edited motion to motions.json"${changed ? '' : ' disabled'}>Save${changed ? ` <b>${changed}</b>` : ''}</button>
  </div>
</div>`;
    this.scrub = this.root.querySelector('[data-scrub]')!;
    this.clock = this.root.querySelector('[data-clock]')!;
    this.refresh();
    this.ticks();
  }

  /** Chips for the player actions and enemies that play this motion. */
  private usesRow() {
    const { state } = this.host;
    const uses = this.host.uses();
    if (!uses.length) return '';
    const isClass = !this.host.figures.some(
      (f) => f.id === state.figure && f.group !== 'Classes',
    );
    return `<div class="me-uses" title="Used by">${uses
      .map((u) => {
        const on = u.enemy ? u.enemy === state.figure : isClass;
        return `<button data-use="${u.enemy ?? ''}" class="${u.enemy ? 'enemy' : 'player'}${on ? ' on' : ''}${u.shown ? '' : ' me-dim'}" title="${esc(u.moves ? u.moves.join(', ') : 'Player')}">${esc(u.name)}</button>`;
      })
      .join('')}</div>`;
  }

  /** Puts every slider and number back in step with the data. */
  refresh() {
    this.rows.forEach((row, i) => {
      const holder = row.holder(),
        el = this.root.querySelector<HTMLElement>(`[data-row="${i}"]`);
      if (!holder || !el) return;
      const stored = row.field.get(holder),
        value = stored ?? row.field.implied(holder),
        was = row.saved && row.field.get(row.saved);
      el.classList.toggle('me-implied', stored === undefined);
      el.classList.toggle('me-edited', stored !== was);
      const slider = el.querySelector<HTMLInputElement>('[data-slider]')!,
        box = el.querySelector<HTMLInputElement>('[data-num]')!;
      slider.value = String(value);
      if (document.activeElement !== box) box.value = String(tidy(value));
    });
  }

  /** Play and speed buttons, without rebuilding anything under a drag. */
  controls() {
    const { state } = this.host;
    const play = this.root.querySelector('[data-play]');
    if (play) play.textContent = state.playing ? '❚❚' : '▶';
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-speed]'))
      b.classList.toggle('on', Number(b.dataset.speed) === state.speed);
  }

  /** Marks where each key falls on the scrub bar. */
  ticks() {
    const { total, keys } = this.host.timeline();
    const box = this.root.querySelector('.me-ticks');
    if (!box) return;
    box.innerHTML = keys
      .map(
        (k) =>
          `<i data-key="${k.id}" class="${k.id === this.host.state.key ? 'on' : ''}" style="left:${(100 * k.time) / total}%"></i>`,
      )
      .join('');
    this.time(this.host.state.time, total);
  }

  time(t: number, total: number) {
    if (!this.scrub) return;
    this.scrub.value = String(Math.min(1, t / total));
    this.clock.value = t.toFixed(2);
  }

  status(text: string, bad = false) {
    const el = this.root.querySelector<HTMLElement>('[data-status]');
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('bad', bad);
    el.title = text;
  }

  private input(el: HTMLInputElement) {
    if (el.matches('[data-scrub]'))
      return this.host.transport({
        playing: false,
        time: Number(el.value) * this.host.timeline().total,
      });
    const i = Number(el.dataset.slider ?? el.dataset.num);
    const row = this.rows[i];
    if (!row || el.value === '' || !Number.isFinite(Number(el.value))) return;
    const holder = row.holder();
    if (!holder) return;
    this.host.beforeEdit();
    row.field.set(holder, tidy(Number(el.value)), row.saved);
    this.afterEdit();
  }

  private change(el: HTMLSelectElement) {
    if (el.matches('[data-slider], [data-num]')) this.host.endEdit();
    else if (el.matches('[data-motion]'))
      this.host.choose({ motion: el.value as KeyedMotion });
    else if (el.matches('[data-figure]'))
      this.host.choose({ figure: el.value });
    else if (el.matches('[data-ease]')) {
      const key = keyHolder(
        motionOf(this.host.draft, this.host.state.motion),
        this.host.state.key,
      );
      if (!key) return;
      this.host.beforeEdit(true);
      if (el.value === 'inout') delete key.ease;
      else key.ease = el.value;
      this.afterEdit();
    }
  }

  private click(target: HTMLElement) {
    const el = target.closest<HTMLElement>(
      'button, .me-ticks i, .me-name, [data-key]',
    );
    if (!el || (el as HTMLButtonElement).disabled) return;
    const { state } = this.host;
    if (el.dataset.key) this.host.choose({ key: el.dataset.key });
    else if (el.dataset.hits)
      this.host.choose({ hits: Number(el.dataset.hits) });
    else if (el.hasAttribute('data-dash'))
      this.host.choose({ dash: !state.dash });
    else if (el.dataset.speed)
      this.host.transport({ speed: Number(el.dataset.speed) });
    else if (el.hasAttribute('data-play'))
      this.host.transport({ playing: !state.playing });
    else if (el.hasAttribute('data-revert')) this.host.revert();
    else if (el.hasAttribute('data-undo')) this.host.undo();
    else if (el.hasAttribute('data-redo')) this.host.redo();
    else if (el.hasAttribute('data-use')) this.host.showUse(el.dataset.use!);
    else if (el.hasAttribute('data-save')) this.host.save();
  }

  /** A double click on a name puts that one value back as saved. */
  private reset(target: HTMLElement) {
    const el = target.closest<HTMLElement>('.me-row');
    if (!el || !target.closest('.me-name')) return;
    const row = this.rows[Number(el.dataset.row)],
      holder = row?.holder();
    if (!holder) return;
    this.host.beforeEdit(true);
    row.field.reset(holder, row.saved);
    this.afterEdit();
  }

  private afterEdit() {
    this.host.edited();
    this.refresh();
    this.footer();
  }

  /** Updates the edited marks that do not need the controls rebuilt. */
  private footer() {
    const { draft, saved, state } = this.host;
    const names = Object.keys({
      ...draft.strikes,
      ...draft.travel,
      ...draft.gestures,
    }) as KeyedMotion[];
    const edited = (m: KeyedMotion) =>
      JSON.stringify(motionOf(draft, m)) !== JSON.stringify(motionOf(saved, m));
    const changed = names.filter(edited).length;
    const save = this.root.querySelector<HTMLButtonElement>('[data-save]')!;
    save.disabled = !changed;
    save.innerHTML = `Save${changed ? ` <b>${changed}</b>` : ''}`;
    this.root.querySelector<HTMLButtonElement>('[data-revert]')!.disabled =
      !edited(state.motion);
    const { undo, redo } = this.host.history();
    this.root.querySelector<HTMLButtonElement>('[data-undo]')!.disabled = !undo;
    this.root.querySelector<HTMLButtonElement>('[data-redo]')!.disabled = !redo;
    for (const option of this.root.querySelectorAll<HTMLOptionElement>(
      '[data-motion] option',
    ))
      option.textContent = `${option.value}${edited(option.value as KeyedMotion) ? ' •' : ''}`;
  }
}
