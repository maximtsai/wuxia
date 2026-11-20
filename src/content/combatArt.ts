/** Combat art is independent of the room the player entered the portal from. */
export const combatArt = {
  courtyard: 'images/combat/courtyard.png',
  cave: 'images/combat/cave.png',
} as const;

export function combatBackdrop(encounterId: string): keyof typeof combatArt {
  return encounterId.startsWith('monster-') || encounterId.startsWith('rift-')
    ? 'cave'
    : 'courtyard';
}
