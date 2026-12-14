import type Phaser from 'phaser';
import { enemyTypes, type EnemyType } from '../../content/enemies';
import { nearestInteractable, roomObjects } from '../../content/world';
import type { CombatEvent } from '../../core/combat/events';
import { frameSeconds, MAX_FRAME_SECONDS } from '../../core/time';
import type { Battle, Player, Session } from '../../core/types';
import { t } from '../../text';
import { enemyScale, enemyX, FIGHTER_SCALE, FIGHTER_Y } from '../battleLayout';
import { BuffEffects, BURST_LEAD, type Aura } from './BuffEffects';
import { damageNote, type DamageNote } from './damageNotes';
import { FloatingNotes, type PopupGroup } from './FloatingNotes';
import { HumanoidRig, reducedMotion } from './HumanoidRig';
import { npcPresentation } from './npcPresentation';
import type { Motion } from './poses/stances';
import { borrowedForce } from './stage/borrowedForce';
import {
  collectAuras,
  HEAVY_HIT,
  impactCue,
  motionFor,
  resolveBuffBurst,
  type CombatCue,
  type Impact,
  type Landed,
  type LiveIntent,
} from './stage/combatMapper';
import { Interception } from './stage/interception';
import { TimedQueue } from './stage/timeline';

type HitTotal = PopupGroup & { amount: number; crit: boolean };
type ImpactTotals = { damage: HitTotal; block: HitTotal };
import { isBasicSwing, isStrike, melee, strikeTiming } from './strikes/timing';

export { HEAVY_HIT, type CombatCue, type Landed };

/** Melee stops this far short of the target, in rig units: one blade's reach. */
export const STAND_OFF = 140;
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
  /** Shield already spent in combat but not yet struck on screen. */
  private soaking = new TimedQueue<{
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
    group?: PopupGroup;
  }>();
  /** Camera shakes waiting for the blow that causes them. */
  private shakes = new TimedQueue<{ at: number; strength: number }>();
  /** Blows waiting to land, for `onLanded`. */
  private impacts = new TimedQueue<{
    at: number;
    landed: Landed;
    speedStrike?: boolean;
  }>();
  private speedStop = 0;
  private clearFlash?: () => void;
  private intentFrames = new TimedQueue<{
    at: number;
    id: string;
    live: LiveIntent | null;
  }>();
  private liveIntents = new Map<string, LiveIntent>();
  private acting: { actorId: string; sequence: number } | null = null;
  private redirecting = false;
  private nextBasic: 'basicCut' | 'basicRise' = 'basicCut';
  private interception?: Interception;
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
        if (returning && id === 'player') {
          rig.leaveCombat();
          rig.setShield(0, 0, null, true);
        } else {
          rig.destroy();
          this.actors.delete(id);
        }
      }
      this.glances.clear();
      this.battle = s.battle;
      this.sequence = 0;
      this.nextBasic = 'basicCut';
      this.landing.clear();
      this.soaking.clear();
      this.sounds.clear();
      this.shakes.clear();
      this.notes.clear();
      this.impacts.clear();
      this.speedStop = 0;
      this.clearFlash?.();
      this.clearFlash = undefined;
      this.intentFrames.clear();
      this.liveIntents.clear();
      this.acting = null;
      this.redirecting = false;
      this.interception?.reset();
      this.interception = undefined;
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
        player.setReceiving(!!b.borrowedForceTarget);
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
          rig?.setParrying(
            e.life > 0 && e.statuses.some((v) => v.kind === 'parry'),
          );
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
            // An end-of-turn Burn can follow the attack in this same batch.
            // It must not become another deflection or interrupt the return.
            if (
              event.intent?.redirected &&
              (next.targetId !== event.intent.target ||
                impacts.length >= (event.intent.hits ?? 1))
            )
              break;
            impacts.push(next);
            handled.add(next);
          }
        }
        // A riposte answers the attack it caught, once that attack is over.
        settled = Math.max(
          settled,
          this.act(event, impacts, event.riposte ? settled + 0.05 : 0),
        );
      } else if (!handled.has(event)) {
        if (event.type === 'damage') {
          const target = this.actors.get(event.targetId);
          const at = settled + 0.1;
          target?.play('hit', at);
          this.landing.push({
            id: event.targetId,
            amount: event.amount,
            at: this.clock + at,
          });
          this.soak(event, at);
          this.cue(impactCue(event, target?.carriedShield()), at);
          this.note(event, event.targetId, at);
        }
        if (event.type === 'attack-avoided') {
          this.actors.get(event.targetId)?.play('guard', settled + 0.05);
          this.note(event, event.targetId, settled + 0.05);
        }
        if (event.type === 'resource-changed') {
          if (event.resource === 'life' && event.source === 'life-cost')
            this.landing.push({
              id: event.actorId,
              amount: -event.amount,
              at: this.clock + settled + 0.1,
            });
          this.note(event, event.actorId, settled + 0.1);
        }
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
    delay = 0,
  ) {
    const actor = this.actors.get(event.actorId);
    if (!actor) return 0;
    if (!event.riposte)
      this.acting = { actorId: event.actorId, sequence: event.sequence };
    let motion =
      (event.motion as Motion | undefined) ?? motionFor(event.actionId);
    if (
      event.actorId === 'player' &&
      event.actionId === 'attack' &&
      motion === 'attack'
    ) {
      motion = this.nextBasic;
      this.nextBasic = motion === 'basicCut' ? 'basicRise' : 'basicCut';
    }
    const qi =
      motion === 'bolt' ||
      impacts.some((e) => e.type === 'damage' && e.channel === 'qi');
    if (motion === 'speedStrike') {
      const { wind, snap } = strikeTiming.speedStrike;
      this.cue('speed-rise', delay);
      this.cue('speed-cut', delay + wind - snap);
    } else if (isStrike(motion) && !isBasicSwing(motion))
      this.onSound?.(qi ? 'qi-cast' : 'swing');

    const burst = resolveBuffBurst(event, this.player, this.battle);
    // The smash's steam goes off as it lands, below, not as it winds up.
    if (burst && !(burst.kind === 'enrage' && isStrike(motion)))
      this.buffs.burst(
        burst.kind,
        event.actorId,
        burst.targets,
        burst.delay ?? BURST_LEAD[burst.kind] ?? 0.05,
      );

    const redirected = event.intent?.redirected;
    const ids = [
      ...new Set([...event.targetIds, ...impacts.map((e) => e.targetId)]),
    ].filter(
      (id) => (redirected || id !== event.actorId) && this.actors.has(id),
    );
    const blows = ids.map((id) => impacts.filter((e) => e.targetId === id));
    const totals = blows.map((list): ImpactTotals | undefined =>
      list.length > 1
        ? {
            damage: { amount: 0, crit: false, pending: 0 },
            block: { amount: 0, crit: false, pending: 0 },
          }
        : undefined,
    );
    if (!isStrike(motion)) {
      actor.play(motion);
      this.animateIntent(event, delay, [], 0.24);
      blows.forEach((list, i) =>
        list.forEach((e) => this.react(e, 0.24, false, totals[i])),
      );
      if (blows.length) this.falls(ids, 0.24);
      return blows.length ? 0.24 : 0;
    }

    const hits = Math.max(1, ...blows.map((list) => list.length));
    const from = actor.home,
      homes = ids.map((id) => this.actors.get(id)!.home);
    const first = homes[0];
    // A riposte strikes where it stands: the attacker is still in its face.
    const reach =
      first && motion === 'speedStrike'
        ? // Reserve room for the extended arm and blade at the right edge.
          { x: Math.min(first.x + 62, 1324) - from.x, y: first.y - from.y }
        : first && melee.has(motion) && !event.riposte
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
      motion === 'chop' ||
      motion === 'uppercut' ||
      motion === 'burst' ||
      motion === 'shatter';
    const still = reducedMotion();
    const redirect =
      redirected && ids.length
        ? borrowedForce(
            this.actors.get('player')!,
            actor,
            this.actors.get(ids[0])!,
            motion,
            blows[0],
            STAND_OFF * actor.root.scaleX,
            still,
          )
        : undefined;
    if (redirect) {
      this.redirecting = true;
      if (!still) {
        const player = this.actors.get('player')!;
        this.interception = new Interception(
          this.scene.cameras.main,
          redirect.catches,
          redirect.interception,
          player.home.x + 84 * player.root.scaleX,
          player.home.y - 148 * player.root.scaleY,
        );
      }
      for (const at of redirect.catches) this.cue('block', at);
      if (redirect.release !== undefined) this.cue('swing', redirect.release);
    }
    const times = redirect
      ? [redirect.lands]
      : actor.perform(motion, {
          hits,
          reach,
          ranges: ranged ? homes.map((h) => Math.abs(h.x - from.x)) : [],
          delay,
          grounded: event.actionId === 'attack' && !isBasicSwing(motion),
        });
    if (isBasicSwing(motion))
      this.cue('swing', times[0][0] - strikeTiming[motion].snap);
    if (burst?.kind === 'enrage') {
      const at = times[0]?.[0] ?? 0.3;
      this.buffs.burst('enrage', event.actorId, [], at);
      this.shakes.push({ at: this.clock + at, strength: 0.8 });
    }

    let last = 0;
    const contacts: number[] = [];
    blows.forEach((list, i) => {
      const lands = times[ranged ? i : 0] ?? [];
      list.forEach((e, k) => {
        const at = lands[Math.min(k, lands.length - 1)] ?? 0.24;
        const reflected = redirect && e.targetId === event.actorId;
        const reaction =
          reflected && k < list.length - 1
            ? 'continue'
            : reflected && !ranged && !still
              ? 'repel'
              : 'normal';
        if (event.intent) contacts[k] = Math.max(contacts[k] ?? 0, at);
        this.react(e, at, heavy, totals[i], reaction, motion === 'speedStrike');
        last = Math.max(last, at);
        if (event.shieldBreak && !k && e.targetId === 'player')
          this.shieldBreak(at);
        if (motion === 'fire' && !k && e.targetId === 'player')
          this.gunshot(at);
        if (
          (motion === 'chop' || motion === 'uppercut') &&
          !k &&
          e.targetId === 'player'
        )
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
    this.animateIntent(
      event,
      delay,
      contacts,
      last || times[0]?.at(-1) || 0.24,
    );
    this.falls(ids, last);
    return redirect?.settled ?? last;
  }

  private animateIntent(
    event: Extract<CombatEvent, { type: 'action-used' }>,
    delay: number,
    contacts: number[],
    end: number,
  ) {
    const { intent, actorId: id } = event;
    if (!intent) return;
    const hits = Math.max(1, intent.hits ?? 1);
    this.intentFrames.push({
      at: this.clock + delay,
      id,
      live: { intent, remaining: hits },
    });
    for (let i = 0; i < contacts.length; i++)
      this.intentFrames.push({
        at: this.clock + contacts[i],
        id,
        live: {
          intent,
          remaining: Math.max(0, hits - i - 1),
        },
      });
    this.intentFrames.push({ at: this.clock + end + 0.32, id, live: null });
  }

  private react(
    event: Impact,
    at: number,
    heavy = false,
    totals?: ImpactTotals,
    reaction: 'normal' | 'continue' | 'repel' = 'normal',
    speedStrike = false,
  ) {
    const target = this.actors.get(event.targetId);
    if (event.type === 'attack-avoided') {
      const parried = event.source === 'parried',
        early = Math.max(0.01, at - (parried ? 0.06 : 0.12));
      if (reaction !== 'continue') target?.play('guard', early);
      this.cue(parried ? 'block' : 'dodge', parried ? at : early);
      this.note(event, event.targetId, at);
      if (parried) this.shakes.push({ at: this.clock + at, strength: 0.6 });
    } else {
      // A blow the shield takes whole is met with the shield raised.
      const blocked =
        event.amount <= 0 &&
        event.shieldAbsorbed > 0 &&
        !!target?.carriesShield();
      if (reaction === 'repel') target?.repel(at);
      else if (reaction === 'normal') {
        if (blocked) target?.play('guard', Math.max(0.01, at - 0.12));
        else target?.play('hit', Math.max(0.01, at));
      }
      this.soak(event, at);
      this.landing.push({
        id: event.targetId,
        amount: event.amount,
        at: this.clock + at,
      });
      const speedHit = speedStrike && event.amount > 0;
      this.cue(
        speedHit ? 'hit-heavy' : impactCue(event, target?.carriedShield()),
        at,
      );
      this.note(event, event.targetId, at, totals);
      this.impacts.push({
        at: this.clock + at,
        speedStrike: speedHit,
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

  private soak(event: Extract<Impact, { type: 'damage' }>, at: number) {
    if (event.shieldAbsorbed > 0)
      this.soaking.push({
        id: event.targetId,
        amount: event.shieldAbsorbed,
        at: this.clock + at,
      });
  }

  /**
   * Each fighter's shield as it stands on screen: what combat has left plus
   * what blows still on their way will take. A carried shield is held up
   * while it is the other side's turn.
   */
  private pendingShield(id: string) {
    return this.soaking.length
      ? this.soaking.sumWhere(
          (v) => v.id === id,
          (v) => v.amount,
        )
      : 0;
  }

  private showShields(b: Battle) {
    const player = this.actors.get('player');
    player?.setShield(
      b.playerShield + this.pendingShield('player'),
      0,
      this.player?.shield ?? null,
    );
    player?.setGuarding(b.turn === 'enemy');
    for (const e of b.enemies) {
      const rig = this.actors.get(e.id);
      rig?.setShield(e.shield + this.pendingShield(e.id), e.maxShield);
      rig?.setGuarding(b.turn === 'player' || b.turn === 'shadow');
    }
    if (b.shadow)
      this.actors
        .get('shadow')
        ?.setShield(
          b.shadow.shield + this.pendingShield('shadow'),
          b.shadow.maxShield,
        );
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

  private note(
    event: CombatEvent,
    id: string,
    at: number,
    totals?: ImpactTotals,
  ) {
    const note = damageNote(event);
    if (!note) return;
    let group: HitTotal | undefined;
    if (totals && event.type === 'damage') {
      const damage = event.amount > 0;
      group = damage ? totals.damage : totals.block;
      group.amount += damage ? event.amount : event.shieldAbsorbed;
      group.crit ||= note.tone === 'crit';
      group.pending++;
      note.text = String(group.amount);
      if (group.crit) {
        note.tone = 'crit';
        note.text += '!';
      }
    }
    this.notes.push({ at: this.clock + at, id, note, group });
  }

  private speedImpact() {
    this.speedStop = 0.08;
    const camera = this.scene.cameras.main;
    if ('gl' in this.scene.game.renderer) {
      const filters = camera.filters.internal;
      const flash = filters.addColorMatrix();
      flash.colorMatrix.saturate(-0.62).brightness(1.1, true);
      this.clearFlash = () => filters.remove(flash, true);
    } else {
      const canvas = this.scene.game.canvas;
      const original = canvas.style.filter;
      canvas.style.filter = 'saturate(38%) brightness(110%)';
      this.clearFlash = () => {
        canvas.style.filter = original;
      };
    }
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

  liveIntent(id: string) {
    return this.liveIntents.get(id);
  }

  activeAction() {
    return this.acting && this.actors.get(this.acting.actorId)?.busy()
      ? this.acting
      : null;
  }

  settling() {
    return this.landing.length > 0 || this.busy();
  }

  engaged() {
    if (this.redirecting) return true;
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
    // The flash lasts one rendered frame, even in Fast Combat.
    this.clearFlash?.();
    this.clearFlash = undefined;
    let frame = frameSeconds(delta);
    // The redirect can accelerate both rigs. Split long frames before a
    // rig's frame cap can clip the push and leave the hit cues ahead of it.
    if (this.interception && frame > MAX_FRAME_SECONDS / 2) {
      frame /= 2;
      steps *= 2;
    }
    const still = reducedMotion();
    const showOutline = document.documentElement.dataset.outline !== 'false';
    const allowShake =
      !still && document.documentElement.dataset.screenShake !== 'false';
    const auras = collectAuras(this.battle, this.auraScratch);
    const active = this.activeAction();
    let readoutChanged = false;

    for (let s = 0; s < steps; s++) {
      const render = s === steps - 1;
      const focus = this.interception;
      const paused = Math.min(this.speedStop, frame);
      this.speedStop -= paused;
      const dt = focus
        ? focus.advance(frame - paused, allowShake)
        : frame - paused;
      this.clock += dt;
      this.sounds.flush(this.clock, (item) => this.onSound?.(item.cue));
      this.impacts.flush(this.clock, (item) => {
        if (item.speedStrike && !still) this.speedImpact();
        this.onLanded?.(item.landed);
      });
      this.intentFrames.flush(this.clock, ({ id, live }) => {
        if (live) this.liveIntents.set(id, live);
        else this.liveIntents.delete(id);
        readoutChanged = true;
      });
      this.notes.flush(this.clock, (n) => {
        const rig = this.actors.get(n.id);
        if (rig && n.note.tone === 'break')
          this.floating.show(
            rig.home.x,
            rig.home.y - 250 * rig.root.scaleY,
            n.note,
            still,
            n.group,
          );
        else if (rig) {
          const away = rig.home.x < 800 ? -1 : 1;
          this.floating.show(
            (this.redirecting ? rig.root.x : rig.home.x) +
              away * 88 * rig.root.scaleX,
            rig.home.y - 150 * rig.root.scaleY,
            n.note,
            still,
            n.group,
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
      const pending = this.landing.length + this.soaking.length;
      this.landing.expire(this.clock);
      this.soaking.expire(this.clock);
      readoutChanged ||= pending !== this.landing.length + this.soaking.length;
      if (this.battle) this.showShields(this.battle);
      const player = focus && this.actors.get('player');
      // The guiding palm follows the runner's shoulder on this same frame.
      for (const r of this.actors.values()) {
        if (r !== player) r.tick(dt * 1000, render, still, showOutline);
      }
      if (focus && player)
        player.tick(focus.playerStep * 1000, render, still, showOutline);
      if (focus?.done) this.interception = undefined;
      if (this.redirecting && !this.settling()) this.redirecting = false;
    }
    return readoutChanged || active !== this.activeAction();
  }

  destroy() {
    this.clearFlash?.();
    this.interception?.reset();
    this.landing.clear();
    this.soaking.clear();
    this.sounds.clear();
    this.shakes.clear();
    this.impacts.clear();
    this.intentFrames.clear();
    this.liveIntents.clear();
    this.notes.clear();
    this.glances.clear();
    this.floating.clear();
    this.buffs.destroy();
    this.actors.forEach((r) => r.destroy());
    this.actors.clear();
  }
}
