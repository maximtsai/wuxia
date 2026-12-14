/**
 * Overworld, shop, dialogue, gear, tree, quest, and save/load command
 * handlers extracted from `SliceScene`.
 */
import { DELIVERY_PAY } from '../../content/balance';
import {
  foods,
  isItem,
  itemKind,
  potions,
  type FoodId,
  type ItemId,
  type ItemKind,
  type PotionId,
} from '../../content/catalog';
import { talks } from '../../content/dialogue';
import { classes, type ClassId } from '../../content/phase2';
import {
  doorways,
  ERRAND_REWARD,
  roomObjects,
  rooms,
  SEAL_RECORD_REWARD,
  SUPPER_PRICE,
  SUPPER_TIP,
  SWORDSMAN_GIFT,
  TEA_BONUS,
  TEA_QI_BONUS,
  WATCH_POT,
  type Interactable,
  type RoomId,
  type Watch,
} from '../../content/world';
import {
  advanceTalk,
  beginTalk,
  chooseTalk,
  type TalkState,
} from '../../core/dialogue';
import {
  allocateNode,
  bagFull,
  needsGold,
  selectClass,
  sellItem,
  sellReason,
  takeOff,
  treeNodeReason,
  wearReason,
} from '../../core/progression';
import {
  buyPotion,
  eat,
  equip,
  equipPotion,
  rest,
  restReason,
  swapPotionSlots,
  unequipPotion,
  type Session,
} from '../../core/session';
import {
  buyItem,
  buyReason,
  collectSealRecord,
  delivery,
  errand,
  fileSealRecord,
  sellerHere,
  swordGift,
  tea,
  travel,
  travelReason,
  watch,
} from '../../core/world';
import { errandObjectives } from '../../core/errands';
import {
  load,
  save,
  type SaveSlot,
  type StoragePort,
} from '../../platform/save';
import { t } from '../../text';
import type { CharacterStage } from '../characters/CharacterStage';
import { previewClassInPlace, promptClassChoice } from '../classSelection';
import type { SoundName } from '../sfx';
import type { Hints } from '../ui/hints';
import type { ItemFlights } from '../ui/itemFlights';
import type { Menu } from '../ui/menus';
import type { ShopPrompt } from '../ui/shops';
import { CLASS_SOUNDS } from './SceneFeedback';

const OVERWORLD_MENUS = new Set<string>([
  'equipment',
  'skills',
  'shop',
  'food',
  'progression',
  'encounters',
  'vendor',
  'library',
  'field-notes',
  'map',
  'journal',
  'dialogue',
]);

/** Commands that require standing within 150px of the offering NPC/prop. */
export const SERVICE_COMMANDS = new Set<string>([
  'rest',
  'shop',
  'food',
  'vendor',
  'library',
  'field-notes',
  'delivery',
  'dialogue',
  'encounters',
]);

/** How often each character has been talked to, per session instance. */
const talkedTo = new WeakMap<object, Map<string, number>>();

export interface OverworldCommandState {
  session: Session;
  menu: Menu;
  notice: string;
  treeSelected: string | null;
  foodSelected: FoodId;
  shopPrompt: ShopPrompt | null;
  sellMode: boolean;
  seller: string | null;
  selling: ItemId | null;
  previewClass: ClassId | null;
  walkHint: boolean;
  focusMenu: boolean;
  talk: TalkState | null;
  talkTyping: { from: number; ms: number };
  nearby: Interactable | null;
  interacting: Interactable | null;
  sandboxed: boolean;
  gifts: ItemId[];
}

export interface OverworldCommandHost {
  state: OverworldCommandState;
  panel: HTMLElement;
  characters: CharacterStage;
  flights: ItemFlights;
  hints: Hints;
  storage: StoragePort;
  play(name: SoundName, options?: { volume?: number; detune?: number }): void;
  queueEffect(effect: () => void): void;
  showReason(selector: string, shake?: boolean): void;
  /** The hiss of a quick brush stroke lasting `seconds`. */
  brushSound(seconds: number): void;
  stopMovement(): void;
  walkTo(spot: { x: number; y: number }): void;
  command(command: string, value?: string, token?: number): void;
  interact(): void;
  render(): void;
}

/**
 * The potion seller. Clicking a draught you do not own asks to buy it;
 * one you own goes into a free slot, or asks which bottle it replaces.
 * Returns false for commands that are not the seller's.
 */
export function handleShopCommand(
  host: OverworldCommandHost,
  command: string,
  value?: string,
) {
  const st = host.state,
    s = st.session,
    owned = (type: string) => s.player.bottles.some((b) => b.type === type),
    carry = (type: PotionId, slot?: number, fly = true) => {
      const target = slot ?? s.player.potionSlots.indexOf(null);
      if (target < 0) {
        st.shopPrompt = { kind: 'replace', type };
        return;
      }
      if (equipPotion(s, type, target)) {
        host.play('refill');
        host.hints.done('potion-slots');
        if (fly) host.flights.queueBottle(type, target);
      }
      st.shopPrompt = null;
    };

  if (command === 'inspect-potion' && value && Object.hasOwn(potions, value)) {
    const type = value as PotionId;
    if (owned(type)) carry(type);
    else {
      st.shopPrompt = { kind: 'buy', type };
      host.play('ui-open-popup');
    }
    return true;
  }
  if (command === 'buy' && st.shopPrompt?.kind === 'buy') {
    const { type, slot } = st.shopPrompt;
    if (buyPotion(s, type)) {
      host.characters.gesture('purchase');
      host.play('coins');
      carry(type, slot);
    } else host.play('ui-denied');
    return true;
  }
  if (command === 'replace' && st.shopPrompt?.kind === 'replace') {
    carry(st.shopPrompt.type, Number(value));
    return true;
  }
  if (command === 'carry-potion' && value) {
    const [type, slot] = value.split(':');
    if (!Object.hasOwn(potions, type)) return true;
    if (owned(type)) carry(type as PotionId, Number(slot), false);
    else {
      st.shopPrompt = {
        kind: 'buy',
        type: type as PotionId,
        slot: Number(slot),
      };
      host.play('ui-open-popup');
    }
    return true;
  }
  if (command === 'uncarry-potion') {
    if (unequipPotion(s, Number(value))) {
      host.play('ui-click');
      host.hints.done('potion-slots');
    }
    st.shopPrompt = null;
    return true;
  }
  if (command === 'swap-slots') {
    if (swapPotionSlots(s)) {
      host.play('ui-click');
      host.hints.done('potion-slots');
    }
    st.shopPrompt = null;
    return true;
  }
  if (command === 'shop-cancel') {
    st.shopPrompt = null;
    return true;
  }
  return false;
}

/** Handles `inspect-food`, `interact`, `climb`, `preview-class`, `class`, and room commands. */
export function handleOverworldCommand(
  host: OverworldCommandHost,
  command: string,
  value?: string,
): 'done' | 'render' {
  const st = host.state,
    s = st.session,
    p = s.player;

  if (
    command === 'inspect-food' &&
    st.menu === 'food' &&
    value &&
    Object.hasOwn(foods, value)
  ) {
    st.foodSelected = value as FoodId;
    host.render();
    return 'done';
  }
  if (command === 'interact') {
    host.interact();
    return 'done';
  }
  if (command === 'climb') {
    const reason = travelReason(s, 'rift');
    if (reason) {
      st.notice = reason;
      host.play('ui-denied');
      host.render();
    } else {
      host.walkTo(doorways.up);
      host.play('ui-click');
    }
    return 'done';
  }
  if (command === 'preview-class' && !p.classId && value && value in classes) {
    st.previewClass = value as ClassId;
    host.play(CLASS_SOUNDS[st.previewClass]);
    if (
      !previewClassInPlace(host.panel, st.previewClass, (seconds) =>
        host.brushSound(seconds),
      )
    )
      host.render();
    host.panel
      .querySelector<HTMLButtonElement>(
        `[data-command="preview-class"][data-value="${value}"]`,
      )
      ?.focus({ preventScroll: true });
    return 'done';
  }
  // Begin pressed before a class is chosen: say what is missing.
  if (command === 'class' && !p.classId && !st.previewClass) {
    if (promptClassChoice(host.panel)) host.play('ui-denied');
    return 'done';
  }
  if (
    command === 'class' &&
    !p.classId &&
    !s.battle &&
    value === st.previewClass &&
    value
  ) {
    selectClass(p, value as ClassId);
    st.walkHint = true;
    return 'render';
  }
  if (s.battle) return 'render';

  if (command === 'track-errand' && st.menu === 'journal') {
    const errand = errandObjectives(s.world).find((item) => item.id === value);
    if (errand) {
      if (s.world.trackedErrand === errand.id) delete s.world.trackedErrand;
      else s.world.trackedErrand = errand.id;
    }
    return 'render';
  }

  if (command === 'travel' && travel(s, value as RoomId)) {
    s.encounterResult = null;
    st.menu = null;
    st.notice = rooms[s.world.room].landmark;
  }
  if (command === 'delivery') {
    const done = delivery(s);
    if (done) host.characters.gesture('salute');
    else host.play('ui-denied');
    st.notice = done
      ? s.world.delivery
        ? `Parcel taken. The Library pays ${DELIVERY_PAY} gold for it.`
        : `Parcel delivered. +${DELIVERY_PAY} gold.`
      : 'Nothing to deliver here.';
  }
  if (
    command === 'file-seal-record' &&
    st.menu === 'library' &&
    fileSealRecord(s)
  ) {
    host.characters.gesture('salute');
    host.play('coins');
    st.notice = `Record filed with the Captain’s drill books. +${SEAL_RECORD_REWARD} gold.`;
  }
  if (command === 'buy-item' && value && isItem(value)) {
    const seller = sellerHere(s, st.seller)?.id ?? null,
      why = buyReason(s, seller, value),
      from = host.flights.itemRect(`.item-tile[data-value="${value}"]`);
    if (buyItem(s, seller, value)) {
      host.characters.gesture('purchase');
      host.flights.flyGear(
        value,
        from,
        `.gear-bag [data-gear-item="${value}"]`,
        (e) => host.queueEffect(e),
      );
    } else host.showReason(`.item-tile[data-value="${value}"]`);
    st.notice = why === 'Owned' ? 'You already own it.' : (why ?? '');
  }
  if (command === 'rest') {
    const restored = rest(s);
    if (restored) {
      host.characters.gesture('rest');
      host.play('recover');
    }
    st.notice = restored ? s.log.at(-1)! : (restReason(s) ?? '');
  }
  if (command === 'watch-supper') runWatch(host);
  if (command === 'eat' && value && eat(s, value as FoodId)) {
    host.characters.gesture('purchase');
    host.play('eat');
    st.notice = '';
  }
  if (OVERWORLD_MENUS.has(command)) {
    const menu = command as Menu;
    st.menu = st.menu === menu ? null : menu;
    if (command === 'vendor')
      st.seller =
        sellerHere(
          s,
          [st.interacting, st.nearby].find((o) => o?.actions.includes('vendor'))
            ?.id,
        )?.id ?? null;
    st.focusMenu = !!st.menu;
    st.notice = '';
    if (st.menu === 'dialogue') host.characters.gesture('salute');
    if (command === 'dialogue') openDialogue(host);
  }
  if (command === 'dialogue-next' && st.menu === 'dialogue' && st.talk) {
    const said = st.talk.talk,
      typing = st.talkTyping;
    if (performance.now() < typing.from + typing.ms) {
      typing.ms = 0;
    } else {
      st.talk = advanceTalk(st.talk);
      if (!st.talk) st.menu = null;
      st.focusMenu = !!st.talk;
      if (!st.talk && said.effect === 'errand') runErrand(host);
      else if (!st.talk && said.effect === 'gift') runGift(host);
      else if (!st.talk && said.effect === 'watch') runWatch(host);
      else if (!st.talk && said.effect) {
        host.command(said.effect);
        return 'done';
      }
    }
  }
  if (command === 'dialogue-choose' && st.menu === 'dialogue' && st.talk) {
    const { next, effect } = chooseTalk(st.talk, Number(value));
    st.talk = next;
    if (!next) st.menu = null;
    st.focusMenu = !!next;
    if (effect === 'errand') runErrand(host);
    else if (effect === 'tea') runTea(host);
    else if (effect === 'watch') runWatch(host);
    else if (effect === 'accept-seal-record') {
      if (collectSealRecord(s)) {
        host.characters.gesture('purchase');
        st.notice =
          'Seal record taken. Bring it to the Archivist in the Library.';
      }
    } else if (effect) {
      st.menu = null;
      host.command(effect);
      return 'done';
    }
  }
  if (command === 'tree-select') st.treeSelected = value ?? null;
  if (command === 'tree-allocate' && value) {
    st.treeSelected = value;
    const reason = treeNodeReason(p, value);
    st.notice = allocateNode(p, value)
      ? 'Tree node allocated.'
      : (reason ?? 'Cannot allocate this node.');
  }
  if (command === 'gear-wear' && value && isItem(value)) {
    const why = wearReason(p, value),
      kind = itemKind(value),
      old = p[kind],
      from = host.flights.itemRect(`.gear-bag [data-gear-item="${value}"]`),
      slot = host.flights.itemRect(`[data-gear-slot="${kind}"]`);
    if (!equip(s, value)) {
      host.play('ui-denied');
      host.showReason(`.gear-bag [data-gear-item="${value}"]`, true);
    } else {
      host.flights.flyGear(value, from, `[data-gear-slot="${kind}"]`, (e) =>
        host.queueEffect(e),
      );
      if (old)
        host.flights.flyGear(
          old,
          slot,
          `.gear-bag [data-gear-item="${old}"]`,
          (e) => host.queueEffect(e),
        );
    }
    st.notice = why ?? '';
  }
  if (command === 'gear-off' && value) {
    const full = bagFull(p),
      id = p[value as ItemKind],
      from = host.flights.itemRect(`[data-gear-slot="${value}"]`);
    if (!takeOff(p, value as ItemKind)) host.play('ui-denied');
    else if (id)
      host.flights.flyGear(
        id,
        from,
        `.gear-bag [data-gear-item="${id}"]`,
        (e) => host.queueEffect(e),
      );
    st.notice = full ? 'Your bag is full' : '';
  }
  if (command === 'gear-sell-mode') {
    st.sellMode = !st.sellMode;
    st.selling = null;
  }
  if (command === 'gear-sell' && value && isItem(value)) {
    const why = sellReason(p, value);
    if (why) {
      host.play('ui-denied');
      st.notice = why;
    } else st.selling = value;
  }
  if (command === 'gear-sell-cancel') st.selling = null;
  if (command === 'gear-sell-confirm' && value && isItem(value)) {
    const from = host.flights.itemRect(`[data-gear-item="${value}"]`),
      gold = p.gold;
    if (sellItem(p, value)) {
      host.characters.gesture('purchase');
      host.queueEffect(() => host.flights.countGold(gold, gold));
      host.flights.flyGear(
        value,
        from,
        '[data-gear-sell]',
        (e) => host.queueEffect(e),
        () => host.flights.countGold(gold, p.gold),
      );
    }
    st.selling = null;
    st.sellMode = false;
    st.notice = '';
  }
  if (command === 'save') {
    st.notice = st.sandboxed ? t('save.jumpLink') : save(host.storage, s);
    host.play(st.notice === t('save.manual') ? 'save' : 'ui-denied');
  }
  if (command === 'load') {
    const slot: SaveSlot = value === 'auto' ? 'auto' : 'manual';
    const r = load(host.storage, slot);
    if (r.ok) {
      st.session = r.session;
      st.menu = null;
      st.notice = slot === 'auto' ? 'Autosave loaded.' : r.session.log[0];
    } else st.notice = r.message;
  }
  return 'render';
}

function openDialogue(host: OverworldCommandHost) {
  const st = host.state,
    s = st.session;
  const here = roomObjects(s.world.room, s.world),
    who =
      [st.interacting, st.nearby].find((o) => o && talks[o.id]) ??
      here.find((o) => o.actions.includes('dialogue') && talks[o.id]);
  st.talk = null;
  if (st.menu && who) {
    const counts = talkedTo.get(s) ?? new Map<string, number>(),
      times = counts.get(who.id) ?? 0;
    talkedTo.set(s, counts.set(who.id, times + 1));
    st.talk = beginTalk(
      who.id,
      talks[who.id](s.world, {
        level: s.player.level,
        potions: s.player.potionSlots.filter(Boolean).length,
        heard: times,
        gold: s.player.gold,
      }),
    );
  }
  if (!st.talk) st.menu = null;
}

function runErrand(host: OverworldCommandHost) {
  const s = host.state.session;
  if (!errand(s)) return;
  host.characters.gesture('purchase');
  host.state.notice =
    s.world.errand === 'carrying'
      ? 'Letter taken. The Tea Lady is in the Mentor’s Loft.'
      : s.world.errand === 'answered'
        ? 'Letter delivered. Take her answer to the Gate Guard.'
        : s.world.errand === 'done'
          ? `Answer delivered. +${ERRAND_REWARD} gold.`
          : s.world.errand === 'flask'
            ? 'Flask taken. It is for the Gate Guard.'
            : 'Flask delivered. The Tea Lady’s tea is free for you now.';
}

function runGift(host: OverworldCommandHost) {
  if (!swordGift(host.state.session)) return;
  host.characters.gesture('purchase');
  host.play('skill-learn');
  host.state.notice = '';
  host.state.gifts.push(SWORDSMAN_GIFT);
  host.stopMovement();
}

function runWatch(host: OverworldCommandHost) {
  const s = host.state.session;
  if (!watch(s)) {
    host.play('ui-denied');
    if (s.world.watch === 'hungry' && s.player.gold < SUPPER_PRICE)
      host.state.notice = needsGold(s.player, SUPPER_PRICE);
    return;
  }
  const told: Record<Watch, string> = {
    none: '',
    hungry: 'Supper wanted. The Food Seller is in the Provision Hall.',
    supper: 'Supper bought. Take it to the Temple Guards.',
    fed: `Supper delivered. +${SUPPER_PRICE + SUPPER_TIP} gold.`,
    bet1: 'Bet taken. Ask the Keeper at the Entry.',
    known1: 'Answer heard. Tell the Temple Guards.',
    even1: 'Bet settled.',
    bet2: 'Bet taken. Ask the Tea Lady in the Mentor’s Loft.',
    known2: 'Answer heard. Tell the Temple Guards.',
    even2: 'Bet settled.',
    bet3: 'Bet taken. Ask the Mentor in his loft.',
    known3: 'Answer heard. Tell the Temple Guards.',
    settled: `The guards’ pot is yours. +${WATCH_POT} gold.`,
  };
  const at = s.world.watch;
  host.characters.gesture('purchase');
  host.play(
    at === 'supper' || at === 'fed' || at === 'settled' ? 'coins' : 'ui-click',
  );
  host.state.notice = told[at];
}

function runTea(host: OverworldCommandHost) {
  if (!tea(host.state.session)) {
    host.play('ui-denied');
    return;
  }
  host.characters.gesture('purchase');
  host.state.notice = `Tea drunk. +${TEA_BONUS} Life and +${TEA_QI_BONUS} Qi at the start of your next fight.`;
}
