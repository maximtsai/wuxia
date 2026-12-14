/**
 * Combat flow controller for `SliceScene`: encounter entry/retry/return,
 * boss entrance beat, stage plaque fade, slow-motion final blows, enemy hover
 * hit-testing, and NPC turn pacing.
 */
import type Phaser from 'phaser';
import type { ItemId } from '../../content/catalog';
import { encounters, type CombatAction } from '../../content/phase2';
import { dispatchCombatCommand } from '../../core/combat/commands';
import { bossOf } from '../../core/preview';
import {
  beginBattle,
  nextSeal,
  returnToRoom,
  unavailable,
  type Session,
} from '../../core/session';
import { frameSeconds } from '../../core/time';
import { save, type StoragePort } from '../../platform/save';
import { t } from '../../text';
import { enemyReach, enemyX, INTENT_Y, NAME_Y } from '../battleLayout';
import type { CharacterStage } from '../characters/CharacterStage';
import { reducedMotion } from '../characters/HumanoidRig';
import type { PhaseAudio } from '../phaseAudio';
import type { SoundName } from '../sfx';
import { BOSS_BEAT_MS, type Feedback, visible } from '../ui/feedback';
import type { Hints } from '../ui/hints';

export class CombatController {
  enemyWait = 800;
  /** Milliseconds left of a boss's entrance, while nobody may act. */
  bossBeat = 0;
  /** Milliseconds of slow motion left after a heavy/final blow. */
  slowMotion = 0;
  /** True while blows are still landing on screen; actions wait for them. */
  settling = false;
  /** Milliseconds this fight has been on screen, for the stage plaque. */
  fightAge = 0;
  /** Enemy under the pointer in a fight, whose name and move are shown. */
  hovered: string | null = null;
  private returnTimer = 0;
  private stageBox: HTMLElement | null = null;

  /** The stage plaque shows as a fight opens, then fades out of the way. */
  titleAlpha() {
    if (reducedMotion()) return this.fightAge < 2000 ? 1 : 0;
    return Math.max(0, Math.min(1, 1 - (this.fightAge - 1800) / 500));
  }

  /** Enemy whose name should display above its head right now. */
  namedEnemy(session: Session) {
    const fight = session.battle;
    if (!fight) return null;
    return (
      this.hovered ??
      (matchMedia('(hover: none)').matches ? fight.selectedTarget : null)
    );
  }

  /** The living enemy drawn at a point of the battlefield, badge to name. */
  enemyAt(session: Session, x: number, y: number) {
    const fight = session.battle;
    if (!fight || y < INTENT_Y - 70 || y > NAME_Y + 20) return undefined;
    return fight.enemies.find(
      (v, i) =>
        v.life > 0 &&
        Math.abs(x - enemyX(i, fight.enemies.length)) <
          enemyReach(fight.enemies.length),
    );
  }

  addSlowMotion(ms: number) {
    this.slowMotion = Math.max(this.slowMotion, ms);
  }

  /** Advances combat timers, stage plaque fade, character animations, and NPC turns. */
  update(
    session: Session,
    delta: number,
    combatSpeed: number,
    canvas: HTMLCanvasElement,
    titleObjects: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[],
    characters: CharacterStage,
    render: () => void,
  ) {
    const entering = this.bossBeat > 0;
    if (entering)
      this.bossBeat = session.battle ? Math.max(0, this.bossBeat - delta) : 0;
    if (session.battle) {
      const before = this.titleAlpha();
      this.fightAge += delta;
      const after = this.titleAlpha();
      if (after !== before) {
        for (const obj of titleObjects)
          obj.setAlpha(after).setVisible(after > 0);
      }
    } else if (this.fightAge) {
      this.fightAge = 0;
      this.hovered = null;
      canvas.style.cursor = '';
    }

    // The final blow of a fight plays at a third of the speed for a moment.
    let step = delta;
    if (this.slowMotion > 0) {
      this.slowMotion -= delta;
      step = delta / 3;
    }
    // Fast Combat only accelerates combat and draws each rig once per frame.
    const readoutChanged = characters.tick(
      step,
      session.battle ? combatSpeed : 1,
    );

    // Readouts follow the animation, so a landing blow refreshes the panel.
    const settling = !!session.battle && characters.settling();
    if (
      settling !== this.settling ||
      readoutChanged ||
      (entering && !this.bossBeat)
    ) {
      this.settling = settling;
      render();
    }

    if (
      session.battle &&
      (session.battle.turn === 'enemy' || session.battle.turn === 'shadow')
    ) {
      this.enemyWait -= frameSeconds(delta) * 1000 * combatSpeed;
      if (this.enemyWait <= 0 && !characters.engaged()) {
        dispatchCombatCommand(session, {
          type: 'resolve-npc-turn',
          token: session.battle.token,
        });
        this.enemyWait = 800;
        render();
      }
      return true;
    }
    return false;
  }

  /**
   * Handles combat commands (`fight`, `retry`, `target`, `use`, `return`).
   * Returns `'handled'` (caller renders), `'blocked'` (return early), or `'none'`.
   */
  handleCommand(
    command: string,
    value: string | undefined,
    token: number | undefined,
    ctx: {
      session: Session;
      characters: CharacterStage;
      audio: PhaseAudio;
      fx: Feedback;
      hints: Hints;
      storage: StoragePort;
      stageBox: HTMLElement;
      queueEffect(effect: () => void): void;
      markHandledSound(): void;
      play(name: SoundName): void;
      clearMenus(): void;
      setNotice(text: string): void;
      pushGifts(items: ItemId[]): void;
      continueAfterRewards(encounter: string): void;
    },
  ): 'handled' | 'blocked' | 'none' {
    const s = ctx.session;
    if (command === 'use' && this.bossBeat > 0 && s.battle) {
      ctx.markHandledSound();
      return 'blocked';
    }
    if (command === 'use' && value === 'attack') ctx.hints.done('first-fight');
    if (command === 'use' && value?.startsWith('potion'))
      ctx.hints.done('potion');

    if (command === 'fight') {
      if (beginBattle(s, value || 'practice')) {
        ctx.clearMenus();
        window.clearTimeout(this.returnTimer);
        this.stageBox?.classList.remove('returning-to-room');
        this.fightAge = 0;
        this.slowMotion = 0;
        this.enemyWait = 800;
        ctx.setNotice('');
        const boss = bossOf(encounters[s.battle!.encounterId]);
        if (boss) {
          this.bossBeat = BOSS_BEAT_MS;
          this.enemyWait += BOSS_BEAT_MS;
          ctx.queueEffect(() =>
            ctx.fx.bossBanner(
              document.querySelector('#game'),
              t('boss.label'),
              boss.name,
            ),
          );
        }
      }
      return 'handled';
    }

    if (command === 'retry') {
      if (
        !ctx.characters.settling() &&
        dispatchCombatCommand(s, {
          type: 'retry-prepared',
          token: Number(value),
        })
      ) {
        this.enemyWait = 800;
        this.fightAge = 0;
        this.slowMotion = 0;
        ctx.setNotice('');
        ctx.clearMenus();
        ctx.characters.sync(s);
      }
      return 'handled';
    }

    if (command === 'target') {
      if (
        s.battle?.turn === 'player' &&
        s.battle.enemies.some((e) => e.id === value && e.life > 0)
      )
        s.battle.selectedTarget = value!;
      return 'handled';
    }

    if (command === 'use') {
      // A press that cannot work answers on the button itself: the refusal
      // sound, a shake and the reason. Waiting for a turn stays quiet.
      const why =
        s.battle?.turn === 'player' && !ctx.characters.settling()
          ? unavailable(s, value as CombatAction, s.battle.selectedTarget)
          : null;
      if (why) {
        ctx.play('ui-denied');
        ctx.queueEffect(() =>
          ctx.fx.refuse(
            visible(`.skill-button[data-value="${value}"]`),
            why.startsWith('Ready in') ? 'Cooldown' : why,
          ),
        );
        return 'handled';
      }
      if (
        s.battle &&
        !ctx.characters.settling() &&
        dispatchCombatCommand(
          s,
          {
            type: 'use-action',
            actionId: value as CombatAction,
            token: token!,
            targetId: s.battle.selectedTarget,
          },
          Math.random,
        )
      )
        this.enemyWait = 800;
      return 'handled';
    }

    if (command === 'return' || command === 'next-seal') {
      if (ctx.characters.settling()) return 'blocked';
      const next = command === 'next-seal' ? nextSeal(s) : null;
      if (
        command === 'next-seal' &&
        (!next || s.battle?.token !== Number(value))
      )
        return 'blocked';
      const won =
        s.battle?.turn === 'victory' &&
        !encounters[s.battle.encounterId].training;
      const earnedXP = s.battle?.earned.xp ?? 0;
      if (returnToRoom(s)) {
        this.enemyWait = 800;
        ctx.clearMenus();
        ctx.characters.sync(s);
        ctx.audio.setPhase('peace');
        ctx.audio.returnCue(won);
        const main = ctx.stageBox;
        this.stageBox = main;
        main.classList.remove('returning-to-room');
        void main.offsetWidth;
        main.classList.add('returning-to-room');
        window.clearTimeout(this.returnTimer);
        this.returnTimer = window.setTimeout(
          () => main.classList.remove('returning-to-room'),
          450,
        );
        if (
          (won || earnedXP > 0) &&
          save(ctx.storage, s, 'auto') === t('save.auto')
        )
          ctx.setNotice(t('save.auto'));
        if (won && s.encounterResult?.items.length)
          ctx.pushGifts(s.encounterResult.items);
        if (next && s.encounterResult?.nextStage === next)
          ctx.continueAfterRewards(next);
      }
      return 'handled';
    }

    return 'none';
  }

  destroy() {
    window.clearTimeout(this.returnTimer);
    this.returnTimer = 0;
    this.stageBox?.classList.remove('returning-to-room');
    this.stageBox = null;
  }
}
