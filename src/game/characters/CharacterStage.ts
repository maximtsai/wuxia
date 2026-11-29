import { enemyTypes, type EnemyType } from '../../content/enemies';
import { enemyScale, enemyX, FIGHTER_Y } from '../battleLayout';
import type Phaser from 'phaser';
import type { Battle, Session } from '../../core/types';
import type { CombatEvent } from '../../core/combat/events';
import { skills, type SkillId } from '../../content/phase2';
import { nearestInteractable, roomObjects } from '../../content/world';
import { HumanoidRig, reducedMotion } from './HumanoidRig';
import type { Motion } from './poses';
import { isStrike, melee } from './strikes';
import { frameSeconds } from '../../core/time';
import { npcPresentation } from './npcPresentation';
import { damageNote, type DamageNote } from './damageNotes';
import { FloatingNotes } from './FloatingNotes';

/**
 * How each action looks. Player skills are keyed by id, enemy intents by
 * name; anything unlisted falls back on the skill's kind.
 */
const actionMotions: Record<string, Motion> = {
  attack: 'attack',
  stab: 'thrust',
  shuriken: 'throw',
  doubleStrike: 'attack',
  speedStrike: 'thrust',
  energyShot: 'bolt',
  blastFire: 'burst',
  verticalStrike: 'chop',
  manaBomb: 'burst',
  avenger: 'attack',
  split: 'chop',
  shadowStrike: 'bolt',
  annihilate: 'bolt',
  execution: 'attack',
  Strike: 'attack',
  'Retargeted strike': 'attack',
  'Heavy strike': 'chop',
  'Burning bolt': 'bolt',
  'Silencing hex': 'bolt',
  'Mend ally': 'qi',
  'Brace shield': 'guard',
};
function motionFor(actionId: string): Motion {
  if (actionId.startsWith('potion')) return 'drink';
  if (actionMotions[actionId]) return actionMotions[actionId];
  const kind = skills[actionId as SkillId]?.kind;
  if (kind === 'magic') return 'bolt';
  if (kind === 'support') return 'qi';
  return actionId.toLowerCase().includes('guard') ? 'guard' : 'attack';
}
/** Melee stops this far short of the target, in rig units: one blade's reach. */
const STAND_OFF = 140;
type Impact = Extract<CombatEvent, { type: 'damage' | 'attack-avoided' }>;

/** Presentation only: consumes event IDs, never mutates combat or save state. */
/** Figure sizes in rooms; combat uses its own, larger placements. */
const OVERWORLD_PLAYER_SCALE = 0.93;
const OVERWORLD_NPC_SCALE = 0.9;
/** Combat moments that make a sound; see src/game/sfx.ts for the files. */
export type CombatCue =
  | 'swing'
  | 'qi-cast'
  | 'hit'
  | 'hit-heavy'
  | 'qi-hit'
  | 'block'
  | 'dodge'
  | 'status'
  | 'heal'
  | 'fall'
  | 'victory'
  | 'defeat';
/** A blow the shield took whole is a block; qi lands as qi; big hits land heavy. */
function impactCue(event: Extract<Impact, { type: 'damage' }>): CombatCue {
  if (event.amount <= 0 && event.shieldAbsorbed > 0) return 'block';
  if (event.channel === 'qi') return 'qi-hit';
  return event.amount >= HEAVY_HIT ? 'hit-heavy' : 'hit';
}
/** Damage at or above this lands with the heavy hit sound. */
export const HEAVY_HIT = 40;
/** A blow as it lands on screen, for rumble, camera and slow motion. */
export interface Landed {
  targetId: string;
  amount: number;
  crit: boolean;
  /** The blow that felled the last enemy. */
  final: boolean;
}
export class CharacterStage {
  private actors = new Map<string, HumanoidRig>();
  private battle: Battle | null = null;
  private sequence = 0;
  private previous = { x: 0, y: 0 };
  private clock = 0;
  /** Damage already resolved in combat but not yet landed on screen. */
  private landing: { id: string; amount: number; at: number }[] = [];
  /** Sound cues waiting for the moment they belong to on screen. */
  private sounds: { at: number; cue: CombatCue }[] = [];
  /** Damage numbers and words waiting for the blow they belong to. */
  private notes: { at: number; id: string; note: DamageNote }[] = [];
  private floating: FloatingNotes;
  /** Camera shakes waiting for the blow that causes them. */
  private shakes: { at: number; strength: number }[] = [];
  /** Lone NPCs looking at the player, and which way they turned. */
  private glances = new Map<string, number>();
  /** Blows waiting to land, for `onLanded`. */
  private impacts: { at: number; landed: Landed }[] = [];
  /** Fighters whose fall has already sounded this battle. */
  private fallen = new Set<string>();
  private room = '';
  private face = 1;
  private back = false;
  constructor(
    private scene: Phaser.Scene,
    private onSound?: (cue: CombatCue) => void,
    private onLanded?: (landed: Landed) => void,
  ) {
    this.floating = new FloatingNotes(scene);
  }
  private actor(id: string) {
    let rig = this.actors.get(id);
    if (!rig) {
      rig = new HumanoidRig(this.scene);
      this.actors.set(id, rig);
    }
    return rig;
  }
  sync(s: Session) {
    if (s.battle !== this.battle) {
      const returning = !!this.battle && !s.battle;
      for (const [id, rig] of this.actors) {
        if (returning && id === 'player') rig.leaveCombat();
        else {
          rig.destroy();
          this.actors.delete(id);
        }
      }
      this.battle = s.battle;
      this.sequence = 0;
      this.landing = [];
      this.sounds = [];
      this.shakes = [];
      this.notes = [];
      this.impacts = [];
      this.floating.clear();
      this.fallen.clear();
    }
    const visible = new Set<string>();
    const show = (id: string) => {
      visible.add(id);
      return this.actor(id);
    };
    if (s.player.classId) {
      const player = show('player');
      player.setSkin(s.player.classId);
      player.setWeapon(s.player.weapon ?? 'none');
      if (s.battle) {
        const b = s.battle;
        player.place(325, FIGHTER_Y, 1.05, 1);
        player.locomotion(false);
        b.enemies.forEach((e, i) => {
          const rig = show(e.id);
          rig.setSkin(
            e.behavior === 'caster' || e.behavior === 'healer'
              ? 'caster'
              : e.behavior === 'ward'
                ? 'balanced'
                : 'warrior',
          );
          // Each enemy type has its own colours, weapon, size and accessory.
          const look = e.type
            ? (enemyTypes[e.type] as EnemyType).look
            : undefined;
          rig.setLook(look ?? null);
          rig.place(
            enemyX(i, b.enemies.length),
            FIGHTER_Y,
            enemyScale(b.enemies.length) * (look?.scale ?? 1),
            -1,
          );
        });
        if (b.shadow) {
          const shadow = show('shadow');
          shadow.setSkin('shadow');
          shadow.setLook(null);
          shadow.place(515, FIGHTER_Y + 30, 0.8, 1);
          shadow.root.setAlpha(0.55);
        }
        this.consume(b.events.filter((e) => e.sequence > this.sequence));
        player.setDead(s.player.life <= 0);
        b.enemies.forEach((e) => this.actors.get(e.id)?.setDead(e.life <= 0));
        if (b.shadow) this.actors.get('shadow')?.setDead(b.shadow.life <= 0);
      } else {
        const dx = s.position.x - this.previous.x,
          dy = s.position.y - this.previous.y;
        const moving = this.room === s.world.room && Math.hypot(dx, dy) > 0.05;
        if (moving) {
          if (Math.abs(dx) > 0.05) this.face = dx < 0 ? -1 : 1;
          this.back = dy < -Math.abs(dx);
        }
        player.place(
          s.position.x,
          s.position.y,
          OVERWORLD_PLAYER_SCALE,
          this.face,
          this.back,
        );
        player.locomotion(moving, moving ? Math.hypot(dx, dy) : 0);
        // Down to 1 Life (as after a defeat) the walk is a limp.
        player.setLimp(s.player.life <= 1);
        player.setDead(false);
        for (const o of roomObjects(s.world.room, s.world))
          o.figures?.forEach((f, i) => {
            const npc = show(o.id + i);
            const presentation =
              npcPresentation[`${o.id}#${i}`] ?? npcPresentation[o.id];
            npc.setSkin(presentation?.skin ?? 'balanced');
            // The swordsman's sword lies by him until he gives it away.
            npc.setNpcProp(
              presentation?.prop === 'sword' && s.world.swordGiven
                ? null
                : (presentation?.prop ?? null),
            );
            npc.setHabit(presentation?.habit ?? null);
            npc.setOutfit(presentation?.outfit ?? null);
            npc.setWeapon('none');
            // Those who wait on the player stand facing the viewer, and so
            // have no side to turn.
            const front = !!presentation?.front;
            npc.setFacingViewer(front);
            // Paired figures face each other; lone NPCs face the player's side.
            let facing: number =
              f.x > o.x ? -1 : f.x < o.x ? 1 : (o.faces ?? -1);
            const pose = o.pose ?? presentation?.pose ?? 'idle';
            // A standing NPC on its own turns to look at a player who comes
            // close, and back once they have gone. Meditating and working
            // NPCs keep to their task.
            const id = o.id + i;
            if (
              !front &&
              f.x === o.x &&
              pose !== 'meditate' &&
              pose !== 'lounge' &&
              pose !== 'seated-write' &&
              pose !== 'work'
            ) {
              const dx = s.position.x - f.x,
                near = Math.hypot(dx, s.position.y - f.y);
              if (near < (this.glances.has(id) ? 420 : 300)) {
                const toward =
                  Math.abs(dx) > 30
                    ? Math.sign(dx)
                    : (this.glances.get(id) ?? facing);
                this.glances.set(id, toward);
                facing = toward;
              } else this.glances.delete(id);
            }
            npc.place(f.x, f.y, OVERWORLD_NPC_SCALE, facing);
            npc.sortAt(f.sortY, f.legSortY);
            npc.hold(pose);
          });
      }
    }
    // Who carries the pale rim: every fighter, and in a room the player and
    // whoever they are close enough to use, so it also says "this one".
    const reach = s.battle
      ? null
      : nearestInteractable(s.world.room, s.position, s.world);
    this.actors.forEach((rig, id) => {
      rig.root.setVisible(visible.has(id));
      rig.setAlert(!!s.battle);
      const near =
        !!reach?.figures && reach.figures.some((_, i) => id === reach.id + i);
      rig.setOutline(!!s.battle || id === 'player' || near);
      // A dressed figure also turns its attention to a player in reach.
      rig.setAttentive(near);
    });
    this.previous = { ...s.position };
    this.room = s.world.room;
  }
  /**
   * Plays a batch of combat events. One action arrives with all of its blows,
   * so each blow's reaction is scheduled for the moment it visibly lands.
   */
  private consume(events: CombatEvent[]) {
    let settled = 0;
    const handled = new Set<CombatEvent>();
    events.forEach((event, i) => {
      this.sequence = event.sequence;
      if (event.type === 'action-used') {
        const impacts: Impact[] = [];
        for (const next of events.slice(i + 1)) {
          if (
            next.type === 'action-used' ||
            next.type === 'turn-started' ||
            next.type === 'battle-ended'
          )
            break;
          if (next.type === 'damage' || next.type === 'attack-avoided') {
            impacts.push(next);
            handled.add(next);
          }
        }
        settled = Math.max(settled, this.act(event, impacts));
      } else if (!handled.has(event)) {
        // Blows outside an action, such as burn ticks, follow whatever landed.
        if (event.type === 'damage') {
          this.actors.get(event.targetId)?.play('hit', settled + 0.1);
          this.cue(impactCue(event), settled + 0.1);
          this.note(event, event.targetId, settled + 0.1);
        }
        if (event.type === 'attack-avoided') {
          this.actors.get(event.targetId)?.play('guard', settled + 0.05);
          this.note(event, event.targetId, settled + 0.05);
        }
        if (event.type === 'resource-changed')
          this.note(event, event.actorId, settled + 0.1);
        if (event.type === 'status-applied') this.cue('status', settled + 0.05);
        if (
          event.type === 'resource-changed' &&
          event.resource === 'life' &&
          event.amount > 0
        )
          this.cue('heal', settled);
        if (event.type === 'battle-ended' && event.outcome !== 'finished')
          this.cue(event.outcome, settled + 0.4);
      }
    });
  }
  /** Starts one action and schedules its targets' reactions; returns the last. */
  private act(
    event: Extract<CombatEvent, { type: 'action-used' }>,
    impacts: Impact[],
  ) {
    const actor = this.actors.get(event.actorId);
    if (!actor) return 0;
    const motion =
      (event.motion as Motion | undefined) ?? motionFor(event.actionId);
    // Qi techniques gather and release; everything else swings.
    const qi =
      motion === 'bolt' ||
      impacts.some((e) => e.type === 'damage' && e.channel === 'qi');
    if (isStrike(motion)) this.onSound?.(qi ? 'qi-cast' : 'swing');
    const ids = [
      ...new Set([...event.targetIds, ...impacts.map((e) => e.targetId)]),
    ].filter((id) => id !== event.actorId && this.actors.has(id));
    const blows = ids.map((id) => impacts.filter((e) => e.targetId === id));
    if (!isStrike(motion)) {
      actor.play(motion);
      blows.flat().forEach((e) => this.react(e, 0.24));
      if (blows.length) this.falls(ids, 0.24);
      return blows.length ? 0.24 : 0;
    }
    const hits = Math.max(1, ...blows.map((list) => list.length));
    const from = actor.home,
      homes = ids.map((id) => this.actors.get(id)!.home);
    const first = homes[0];
    const reach =
      first && melee.has(motion)
        ? {
            x:
              Math.sign(first.x - from.x) *
              Math.max(
                0,
                Math.abs(first.x - from.x) - STAND_OFF * actor.root.scaleX,
              ),
            y: first.y - from.y,
          }
        : undefined;
    const ranged = !melee.has(motion);
    // The overhead cut and the ground slam shake the screen however they land.
    const heavy = motion === 'chop' || motion === 'burst';
    const times = actor.perform(motion, {
      hits,
      reach,
      ranges: ranged ? homes.map((h) => Math.abs(h.x - from.x)) : [],
    });
    let last = 0;
    blows.forEach((list, i) => {
      const lands = times[ranged ? i : 0] ?? [];
      list.forEach((e, k) => {
        const t = lands[Math.min(k, lands.length - 1)] ?? 0.24;
        this.react(e, t, heavy);
        last = Math.max(last, t);
      });
    });
    this.falls(ids, last);
    return last;
  }
  private react(event: Impact, at: number, heavy = false) {
    const target = this.actors.get(event.targetId);
    if (event.type === 'attack-avoided') {
      // A dodge or block has to be up before the blow arrives.
      const early = Math.max(0.01, at - 0.12);
      target?.play('guard', early);
      this.cue('dodge', early);
      this.note(event, event.targetId, at);
    } else {
      target?.play('hit', Math.max(0.01, at));
      this.landing.push({
        id: event.targetId,
        amount: event.amount,
        at: this.clock + at,
      });
      this.cue(impactCue(event), at);
      this.note(event, event.targetId, at);
      this.impacts.push({
        at: this.clock + at,
        landed: {
          targetId: event.targetId,
          amount: event.amount,
          crit: event.crit,
          final: false,
        },
      });
      // Shake is kept for blows that should feel heavy, so it keeps meaning.
      if (event.amount > 0 && (heavy || event.amount >= HEAVY_HIT))
        this.shakes.push({
          at: this.clock + at,
          strength: heavy && event.amount >= HEAVY_HIT ? 1.3 : 1,
        });
    }
  }
  /** Floats what `event` did over fighter `id`, `at` seconds from now. */
  private note(event: CombatEvent, id: string, at: number) {
    const note = damageNote(event);
    if (note) this.notes.push({ at: this.clock + at, id, note });
  }
  /** Schedules a sound `at` seconds from now. */
  private cue(cue: CombatCue, at: number) {
    this.sounds.push({ at: this.clock + at, cue });
  }
  /** A fall for each target the action finished, just after its last blow. */
  private falls(ids: string[], at: number) {
    for (const id of ids) {
      const life =
        id === 'player'
          ? undefined
          : (this.battle?.enemies.find((e) => e.id === id)?.life ??
            this.battle?.shadow?.life);
      if (life === undefined || life > 0 || this.fallen.has(id)) continue;
      this.fallen.add(id);
      this.cue('fall', at + 0.3);
      if (this.battle?.enemies.every((e) => e.life <= 0))
        this.impacts.push({
          at: this.clock + at,
          landed: { targetId: id, amount: 0, crit: false, final: true },
        });
      // The blow that finishes a fighter always lands hard.
      this.shakes.push({ at: this.clock + at, strength: 1.2 });
    }
  }
  /** Where fighter `id` stands on the field, in game pixels. */
  where(id: string) {
    return this.actors.get(id)?.home;
  }
  /**
   * Life a fighter has lost in combat but not yet on screen, so the readout can
   * hold its old value until the blow that takes it actually lands.
   */
  pendingLife(id: string) {
    return this.landing
      .filter((v) => v.id === id)
      .reduce((total, v) => total + v.amount, 0);
  }
  /** True while blows are still in flight or bodies are still moving. */
  settling() {
    return this.landing.length > 0 || this.busy();
  }
  /**
   * True until every blow already started has landed. The next enemy can act
   * once this clears, while the last one is still hopping home; waiting for
   * every body to come to rest made a three-enemy round drag.
   */
  engaged() {
    return (
      this.landing.length > 0 ||
      this.notes.length > 0 ||
      [...this.actors.values()].some(
        (rig) => rig.root.visible && rig.striking(),
      )
    );
  }
  /** Out-of-combat gestures for the player: greetings, purchases and rest. */
  gesture(kind: 'salute' | 'purchase' | 'rest') {
    const player = this.actors.get('player');
    if (!player) return;
    if (kind === 'rest') player.rest(1.8);
    else player.perform(kind);
  }
  /** True while any visible character is still mid-animation. */
  busy() {
    return [...this.actors.values()].some(
      (rig) => rig.root.visible && rig.busy(),
    );
  }
  tick(delta: number) {
    // The same clamped step the rigs advance by, so a landing readout and the
    // blow that causes it stay together when frames run long.
    this.clock += frameSeconds(delta);
    const sounds = this.sounds.filter((s) => s.at <= this.clock);
    this.sounds = this.sounds.filter((s) => s.at > this.clock);
    sounds.forEach((s) => this.onSound?.(s.cue));
    const landed = this.impacts.filter((v) => v.at <= this.clock);
    this.impacts = this.impacts.filter((v) => v.at > this.clock);
    landed.forEach((v) => this.onLanded?.(v.landed));
    for (const n of this.notes.filter((v) => v.at <= this.clock)) {
      const rig = this.actors.get(n.id);
      // Beside the fighter at shoulder height, on the side away from the
      // opponent, where it covers neither the figure nor its name.
      if (rig) {
        const away = rig.home.x < 800 ? -1 : 1;
        this.floating.show(
          rig.home.x + away * 88 * rig.root.scaleX,
          rig.home.y - 150 * rig.root.scaleY,
          n.note,
        );
      }
    }
    this.notes = this.notes.filter((v) => v.at > this.clock);
    this.floating.tick(frameSeconds(delta), reducedMotion());
    const shakes = this.shakes.filter((s) => s.at <= this.clock);
    this.shakes = this.shakes.filter((s) => s.at > this.clock);
    if (
      shakes.length &&
      document.documentElement.dataset.screenShake !== 'false' &&
      !reducedMotion()
    ) {
      // A few pixels for a tenth of a second or so; Phaser's default is far
      // stronger than a hit should be.
      const strength = Math.max(...shakes.map((s) => s.strength));
      this.scene.cameras.main.shake(100 + 50 * strength, 0.0028 * strength);
    }
    this.landing = this.landing.filter((v) => v.at > this.clock);
    this.actors.forEach((r) => r.tick(delta));
  }
  destroy() {
    this.landing = [];
    this.sounds = [];
    this.shakes = [];
    this.impacts = [];
    this.notes = [];
    this.floating.clear();
    this.actors.forEach((r) => r.destroy());
    this.actors.clear();
  }
}
