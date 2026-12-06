import {
  watchBets,
  type RoomId,
  type TrackedErrand,
  type WorldState,
} from '../content/world';

interface ErrandObjective {
  id: TrackedErrand;
  name: string;
  detail: string;
  destination: RoomId;
}

export function errandObjectives(w: WorldState): ErrandObjective[] {
  const errands: ErrandObjective[] = [];
  if (w.sealRecord === 'carrying')
    errands.push({
      id: 'seal-record',
      name: 'The Captain’s record',
      detail: 'Bring the Gate Guard’s seal record to the Archivist.',
      destination: 'library',
    });
  if (w.delivery)
    errands.push({
      id: 'parcel',
      name: 'Library delivery',
      detail: 'You are carrying a parcel for the Library.',
      destination: 'library',
    });

  const tea = {
    carrying: {
      destination: 'upstairs',
      detail: 'Bring the Gate Guard’s letter to the Tea Lady.',
    },
    answered: {
      destination: 'human',
      detail: 'Bring the Tea Lady’s answer to the Gate Guard.',
    },
    done: {
      destination: 'upstairs',
      detail: 'Speak with the Tea Lady about the Gate Guard.',
    },
    flask: {
      destination: 'human',
      detail: 'Bring the flask of tea to the Gate Guard.',
    },
    none: null,
    served: null,
  } as const;
  const errand = tea[w.errand];
  if (errand) errands.push({ id: 'tea', name: 'Tea Lady’s errand', ...errand });

  const bet = watchBets.find(
    (step) =>
      w.watch === step.ready ||
      w.watch === step.asked ||
      w.watch === step.known,
  );
  let watch: Pick<ErrandObjective, 'destination' | 'detail'> | undefined;
  if (w.watch === 'hungry')
    watch = {
      destination: 'potions',
      detail: 'Bring the Temple Guards supper from the Food Seller.',
    };
  else if (w.watch === 'supper')
    watch = {
      destination: 'statue',
      detail: 'Bring supper to the Temple Guards.',
    };
  else if (bet) {
    if (w.watch === bet.ready && w.cleared.human < bet.seals)
      watch = {
        destination: 'human',
        detail: `Break ${bet.seals} Human Gateway seals for the next bet.`,
      };
    else if (w.watch === bet.asked)
      watch = {
        destination: bet.room,
        detail:
          bet.room === 'entry'
            ? 'Ask the Keeper about the Temple Guards’ bet.'
            : w.watch === 'bet2'
              ? 'Ask the Tea Lady about the Temple Guards’ bet.'
              : 'Ask the Mentor about the Temple Guards’ bet.',
      };
    else
      watch = {
        destination: 'statue',
        detail:
          w.watch === bet.known
            ? 'Tell the Temple Guards what you learned.'
            : 'Speak to the Temple Guards about their next bet.',
      };
  }
  if (watch)
    errands.push({ id: 'watch', name: 'Temple Guards’ errands', ...watch });
  return errands;
}
