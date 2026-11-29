import { portalStage } from './world';

/** Combat art follows the trial, independently of the room it began in. */
export const combatArt = {
  courtyard: 'images/combat/courtyard.png',
  sakuraGrove: 'images/combat/sakura-grove.webp',
  bambooForest: 'images/combat/bamboo-forest.webp',
  lotusCauseway: 'images/combat/moonlit-lotus-causeway.webp',
  mountainPass: 'images/combat/mountain-pass.webp',
  summit: 'images/combat/summit.webp',
  monsterLair: 'images/combat/monster-lair.webp',
  cave: 'images/combat/cave.png',
  voidPlatform: 'images/combat/void-platform.webp',
} as const;

const humanArenas = [
  { throughStage: 3, backdrop: 'courtyard' },
  { throughStage: 7, backdrop: 'sakuraGrove' },
  { throughStage: 12, backdrop: 'bambooForest' },
  { throughStage: 19, backdrop: 'mountainPass' },
  { throughStage: 20, backdrop: 'summit' },
] as const;

export function combatBackdrop(encounterId: string): keyof typeof combatArt {
  const trial = portalStage(encounterId);
  if (!trial) return 'courtyard';
  const { portal, stage } = trial;
  if (portal === 'human') {
    if (stage === 9 || stage === 16) return 'lotusCauseway';
    return (
      humanArenas.find(({ throughStage }) => stage <= throughStage)?.backdrop ??
      'courtyard'
    );
  }
  if (portal === 'monster')
    return stage === 4 || stage === 8 ? 'mountainPass' : 'monsterLair';
  return stage === 5 ? 'voidPlatform' : 'cave';
}
