import { beforeEach, describe, expect, it } from 'vitest';
import type { President } from '../../engine/types';
import { paysParId } from '../../data/countries';
import { useJeuStore } from '../gameStore';

const PRESIDENT_TEST: President = {
  nom: 'Jean Rakoto',
  genre: 'masculin',
  avatar: 'couronne',
  parti: 'Parti du Progrès',
  ideologie: 'centre',
};

beforeEach(() => {
  useJeuStore.getState().quitterPartie();
});

describe('Store du jeu (GameState, étape 02)', () => {
  it('n’a aucune partie au départ', () => {
    expect(useJeuStore.getState().partie).toBeNull();
  });

  it('initialise le GameState avec le pays et le président choisis', () => {
    const madagascar = paysParId('MDG')!;
    useJeuStore.getState().demarrerPartie(madagascar, PRESIDENT_TEST);

    const partie = useJeuStore.getState().partie;
    expect(partie).not.toBeNull();
    expect(partie!.pays.id).toBe('MDG');
    expect(partie!.president).toEqual(PRESIDENT_TEST);
    expect(partie!.date).toEqual({ mois: 1, annee: 2026 });
    expect(partie!.version).toBe(4); // version 4 : dette locale + effet budgétaire sur le niveau du PIB (audit 03C)
  });

  it('remet l’état à zéro quand on quitte la partie', () => {
    const france = paysParId('FRA')!;
    useJeuStore.getState().demarrerPartie(france, PRESIDENT_TEST);
    expect(useJeuStore.getState().partie).not.toBeNull();

    useJeuStore.getState().quitterPartie();
    expect(useJeuStore.getState().partie).toBeNull();
  });
});
