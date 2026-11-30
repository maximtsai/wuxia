import type Phaser from 'phaser';
import { enemyTypes, type EnemyType } from '../../content/enemies';
import { nearestInteractable, roomObjects } from '../../content/world';
import type { CombatEvent } from '../../core/combat/events';
import { frameSeconds } from '../../core/time';
import type { Battle, Player, Session } from '../../core/types';
import { t } from '../../text';
import { enemyScale, enemyX, FIGHTER_SCALE, FIGHTER_Y } from '../battleLayout';
import { BuffEffects, BURST_LEAD, type Aura } from './BuffEffects';
import { damageNote, type DamageNote } from './damageNotes';
import { FloatingNotes } from './FloatingNotes';
import { HumanoidRig, reducedMotion } from './HumanoidRig';
import { npcPresentation } from './npcPresentation';
import type { Motion } from './poses/stances';
import {
  collectAuras,
  HEAVY_HIT,
  impactCue,
  motionFor,
  resolveBuffBurst,
  type CombatCue,
  type Impact,
  type Landed,
} from './stage/combatMapper';
import { TimedQueue } from './stage/timeline';
import { isStrike, melee } from './strikes/timing';

export { HEAVY_HIT, type CombatCue, type Landed };

/** Melee stops this far short of the target, in rig units: one blade's reach. */
const STAND_OFF = 140;
/** Figure sizes in rooms; combat uses its own, larger placements. */
const OVERWORLD_PLAYER_SCALE = 0.93;
const OVERWORLD_NPC_SCALE = 0.9;

/** Presentation only: consumes event IDs, never mutates combat or save state. */
export class CharacterStage {
  private actors = new Map<string, HumanoidRig>();
  private battle: Battle | null = null;
  private sequence = 0;
  private previous = { x: 0, y: 0 };
  private clock = 0;
  /** Damage already resolved in combat but not yet landed on screen. */
  private landing = new TimedQueue<{
    id: string;
    amount: number;
    at: number;
  }>();
  /** Sound cues waiting for the moment they belong to on screen. */
  private sounds = new TimedQueue<{ at: number; cue: CombatCue }>();
  /** Damage numbers and words waiting for the blow they belong to. */
  private notes = new TimedQueue<{
    at: number;
    id: string;
    note: DamageNote;
  }>();
  /** Camera shakes waiting for the blow that causes them. */
  private shakes = new TimedQueue<{ at: number; strength: number }>();
  /** Blows waiting to land, for `onLanded`. */
  private impacts = new TimedQueue<{ at: number; landed: Landed }>();
  private floating: FloatingNotes;
  private buffs: BuffEffects;
  private auraScratch = new Map<string, Aura[]>();
  /** Lone NPCs looking at the player, and which way they turned. */
  private glances = new Map<string, number>();
  /** Fighters whose fall has already sounded this battle. */
  private fallen = new Set<string>();
  private player: Player | null = null;
  private room = '';
  private face = 1;
  private back = false;

  constructor(
    private scene: Phaser.Scene,
    private onSound?: (cue: CombatCue) => void,
    private onLanded?: (landed: Landed) => void,
  ) {
    this.floating = new FloatingNotes(scene);
    this.buffs = new BuffEffects(scene, (id) => {
      const rig = this.actors.get(id);
      return rig?.root.visible ? rig.anchors() : null;
    });
  }

  private actor(id: string) {
    let rig = this.actors.get(id);
    if (!rig) {
      rig = new HumanoidRig(this.scene);
      this.actors.set(id, rig);
    }
    return rig;
  }

  private pruneNonPlayerActors() {
    for (const [id, rig] of this.actors) {
      if (id === 'player') continue;
      rig.destroy();
      this.actors.delete(id);
    }
    this.glances.clear();
  }

  sync(s: Session) {
    this.player = s.player;
    if (s.battle !== this.battle) {
      this.buffs.clear();
      const returning = !!this.battle && !s.battle;
      for (const [id, rig] of this.actors) {
        if (returning && id === 'player') rig.leaveCombat();
        else {
          rig.destroy();
          this.actors.delete(id);
        }
      }
      this.glances.clear();
      this.battle = s.battle;
      this.sequence = 0;
      this.landing.clear();
      this.sounds.clear();
      this.shakes.clear();
      this.notes.clear();
      this.impacts.clear();
      this.floating.clear();
      this.fallen.clear();
    } else if (!s.battle && this.room && s.world.room !== this.room) {
      // Destroy off-room NPC rigs when changing rooms so inactive rigs do not accumulate.
      this.pruneNonPlayerActors();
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
        player.place(325, FIGHTER_Y, 1.05 * FIGHTER_SCALE, 1);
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
          shadow.place(515, FIGHTER_Y + 30, 0.8 * FIGHTER_SCALE, 1);
          shadow.root.setAlpha(0.55);
        }
        if (
          b.events.length &&
          b.events[b.events.length - 1].sequence > this.sequence
        )
          this.consume(b.events.filter((e) => e.sequence > this.sequence));
        player.setDead(s.player.life <= 0);
        for (const e of b.enemies) {
          const rig = this.actors.get(e.id);
          rig?.setDead(e.life <= 0);
          rig?.setAiming(!!e.aiming && e.life > 0);
          rig?.root.setAlpha(
            e.statuses.some((v) => v.kind === 'veiled') ? 0.3 : 1,
          );
        }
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
        player.setLimp(s.player.life <= 1);
        player.setDead(false);
        for (const o of roomObjects(s.world.room, s.world))
          o.figures?.forEach((f, i) => {
            const npc = show(o.id + i);
            const presentation =
              npcPresentation[`${o.id}#${i}`] ?? npcPresentation[o.id];
            npc.setSkin(presentation?.skin ?? 'balanced');
            npc.setNpcProp(
              presentation?.prop === 'sword' && s.world.swordGiven
                ? null
                : (presentation?.prop ?? null),
            );
            npc.setHabit(presentation?.habit ?? null);
            npc.setOutfit(presentation?.outfit ?? null);
            npc.setWeapon('none');
            const front = !!presentation?.front;
            npc.setFacingViewer(front);
            let facing: number =
              f.x > o.x ? -1 : f.x < o.x ? 1 : (o.faces ?? -1);
            const pose = o.pose ?? presentation?.pose ?? 'idle';
            const id = o.id + i;
            if (
              !front &&
              f.x === o.x &&
              pose !== 'meditate' &&
              pose !== 'lounge' &&
              pose !== 'seated-write' &&
              pose !== 'work'
            ) {
              const distX = s.position.x - f.x,
                near = Math.hypot(distX, s.position.y - f.y);
              if (near < (this.glances.has(id) ? 420 : 300)) {
                const toward =
                  Math.abs(distX) > 30
                    ? Math.sign(distX)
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

    const reach = s.battle
      ? null
      : nearestInteractable(s.world.room, s.position, s.world);
    this.actors.forEach((rig, id) => {
      rig.root.setVisible(visible.has(id));
      rig.setAlert(!!s.battle);
      const near =
        !!reach?.figures && reach.figures.some((_, i) => id === reach.id + i);
      rig.setOutline(!!s.battle || id === 'player' || near);
      rig.setAttentive(near);
    });
    this.previous.x = s.position.x;
    this.previous.y = s.position.y;
    this.room = s.world.room;
  }

  private consume(events: CombatEvent[]) {
    let settled = 0;
    const handled = new Set<CombatEvent>();
    events.forEach((event, i) => {
      this.sequence = event.sequence;
      if (event.type === 'action-used') {
        const impacts: Impact[] = [];
        for (let j = i + 1; j < events.length; j++) {
          const next = events[j];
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

  private act(
    event: Extract<CombatEvent, { type: 'action-used' }>,
    impacts: Impact[],
  ) {
    const actor = this.actors.get(event.actorId);
    if (!actor) return 0;
    const motion =
      (event.motion as Motion | undefined) ?? motionFor(event.actionId);
    const qi =
      motion === 'bolt' ||
      impacts.some((e) => e.type === 'damage' && e.channel === 'qi');
    if (isStrike(motion)) this.onSound?.(qi ? 'qi-cast' : 'swing');

    const burst = resolveBuffBurst(event, this.player, this.battle);
    if (burst) {
      if (burst.kind === 'enrage')
        this.shakes.push({ at: this.clock + 0.35, strength: 0.8 });
      this.buffs.burst(
        burst.kind,
        event.actorId,
        burst.targets,
        burst.delay ?? BURST_LEAD[burst.kind] ?? 0.05,
      );
    }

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
    const heavy =
      motion === 'chop' || motion === 'burst' || motion === 'shatter';
    const times = actor.perform(motion, {
      hits,
      reach,
      ranges: ranged ? homes.map((h) => Math.abs(h.x - from.x)) : [],
    });

    let last = 0;
    blows.forEach((list, i) => {
      const lands = times[ranged ? i : 0] ?? [];
      list.forEach((e, k) => {
        const at = lands[Math.min(k, lands.length - 1)] ?? 0.24;
        this.react(e, at, heavy);
        last = Math.max(last, at);
        if (event.shieldBreak && !k && e.targetId === 'player')
          this.shieldBreak(at);
        if (motion === 'fire' && !k && e.targetId === 'player')
          this.gunshot(at);
        if (motion === 'chop' && !k && e.targetId === 'player')
          this.impacts.push({
            at: this.clock + at,
            landed: {
              targetId: 'player',
              amount: 0,
              crit: false,
              final: false,
              heavyBlow: true,
            },
          });
      });
    });
    this.falls(ids, last);
    return last;
  }

  private react(event: Impact, at: number, heavy = false) {
    const target = this.actors.get(event.targetId);
    if (event.type === 'attack-avoided') {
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
      if (event.amount > 0 && (heavy || event.amount >= HEAVY_HIT))
        this.shakes.push({
          at: this.clock + at,
          strength: heavy && event.amount >= HEAVY_HIT ? 1.3 : 1,
        });
    }
  }

  private gunshot(at: number) {
    this.cue('hit-heavy', at);
    this.shakes.push({ at: this.clock + at, strength: 1.8 });
    this.impacts.push({
      at: this.clock + at,
      landed: {
        targetId: 'player',
        amount: 0,
        crit: false,
        final: false,
        gunshot: true,
      },
    });
  }

  private shieldBreak(at: number) {
    this.notes.push({
      at: this.clock + at,
      id: 'player',
      note: {
        text: t('combat.shieldBreak').toUpperCase(),
        tone: 'break',
        icon: 'shield-break',
      },
    });
    this.cue('hit-heavy', at);
    this.shakes.push({ at: this.clock + at, strength: 1.6 });
    this.impacts.push({
      at: this.clock + at,
      landed: {
        targetId: 'player',
        amount: 0,
        crit: false,
        final: false,
        shieldBreak: true,
      },
    });
  }

  private note(event: CombatEvent, id: string, at: number) {
    const note = damageNote(event);
    if (note) this.notes.push({ at: this.clock + at, id, note });
  }

  private cue(cue: CombatCue, at: number) {
    this.sounds.push({ at: this.clock + at, cue });
  }

  private falls(ids: string[], at: number) {
    for (const id of ids) {
      if (id === 'player') {
        if (this.battle?.turn !== 'defeat' || this.fallen.has(id)) continue;
        this.fallen.add(id);
        this.impacts.push({
          at: this.clock + at,
          landed: { targetId: id, amount: 0, crit: false, final: true },
        });
        this.shakes.push({ at: this.clock + at, strength: 1.2 });
        continue;
      }
      const life =
        this.battle?.enemies.find((e) => e.id === id)?.life ??
        this.battle?.shadow?.life;
      if (life === undefined || life > 0 || this.fallen.has(id)) continue;
      this.fallen.add(id);
      this.cue('fall', at + 0.3);
      if (this.battle?.enemies.every((e) => e.life <= 0))
        this.impacts.push({
          at: this.clock + at,
          landed: { targetId: id, amount: 0, crit: false, final: true },
        });
      this.shakes.push({ at: this.clock + at, strength: 1.2 });
    }
  }

  where(id: string) {
    return this.actors.get(id)?.home;
  }

  pendingLife(id: string) {
    return this.landing.sumWhere(
      (v) => v.id === id,
      (v) => v.amount,
    );
  }

  settling() {
    return this.landing.length > 0 || this.busy();
  }

  engaged() {
    if (this.landing.length > 0 || this.notes.length > 0) return true;
    for (const rig of this.actors.values())
      if (rig.root.visible && rig.striking()) return true;
    return false;
  }

  gesture(kind: 'salute' | 'purchase' | 'rest') {
    const player = this.actors.get('player');
    if (!player) return;
    if (kind === 'rest') player.rest(1.8);
    else player.perform(kind);
  }

  busy() {
    for (const rig of this.actors.values())
      if (rig.root.visible && rig.busy()) return true;
    return false;
  }

  /**
   * Advances simulation `steps` times (e.g. 2 for fast combat) while only
   * redrawing Phaser vector Graphics on the final substep.
   */
  tick(delta: number, steps = 1) {
    const dt = frameSeconds(delta);
    const still = reducedMotion();
    const showOutline = document.documentElement.dataset.outline !== 'false';
    const allowShake =
      !still && document.documentElement.dataset.screenShake !== 'false';
    const auras = collectAuras(this.battle, this.auraScratch);

    for (let s = 0; s < steps; s++) {
      const render = s === steps - 1;
      this.clock += dt;
      this.sounds.flush(this.clock, (item) => this.onSound?.(item.cue));
      this.impacts.flush(this.clock, (item) => this.onLanded?.(item.landed));
      this.notes.flush(this.clock, (n) => {
        const rig = this.actors.get(n.id);
        if (rig && n.note.tone === 'break')
          this.floating.show(
            rig.home.x,
            rig.home.y - 250 * rig.root.scaleY,
            n.note,
          );
        else if (rig) {
          const away = rig.home.x < 800 ? -1 : 1;
          this.floating.show(
            rig.home.x + away * 88 * rig.root.scaleX,
            rig.home.y - 150 * rig.root.scaleY,
            n.note,
          );
        }
      });
      this.floating.tick(dt, still);
      this.buffs.tick(dt, auras, still, render);
      let maxShake = 0;
      this.shakes.flush(this.clock, (item) => {
        if (item.strength > maxShake) maxShake = item.strength;
      });
      if (maxShake > 0 && allowShake)
        this.scene.cameras.main.shake(100 + 50 * maxShake, 0.0028 * maxShake);
      this.landing.expire(this.clock);
      for (const r of this.actors.values())
        r.tick(delta, render, still, showOutline);
    }
  }

  destroy() {
    this.landing.clear();
    this.sounds.clear();
    this.shakes.clear();
    this.impacts.clear();
    this.notes.clear();
    this.glances.clear();
    this.floating.clear();
    this.buffs.destroy();
    this.actors.forEach((r) => r.destroy());
    this.actors.clear();
  }
}
