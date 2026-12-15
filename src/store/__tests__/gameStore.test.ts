import { beforeEach, describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';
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
  localStorage.clear();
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
    expect(partie!.version).toBe(11); // version 11 : groupes sociaux, piliers et promesses (étape 10)
  });

  it('remet l’état à zéro quand on quitte la partie', () => {
    const france = paysParId('FRA')!;
    useJeuStore.getState().demarrerPartie(france, PRESIDENT_TEST);
    expect(useJeuStore.getState().partie).not.toBeNull();

    useJeuStore.getState().quitterPartie();
    expect(useJeuStore.getState().partie).toBeNull();
  });
});

describe('Sauvegarde automatique du store (étape 06)', () => {
  it('sauvegarde auto le nouvel état et le rapport après chaque mois', async () => {
    const madagascar = paysParId('MDG')!;
    useJeuStore.getState().demarrerPartie(madagascar, PRESIDENT_TEST);
    useJeuStore.getState().avancerTour();
    await waitFor(() => {
      const contenu = JSON.parse(localStorage.getItem('filoha:sauvegarde:auto') ?? '{}');
      expect(contenu.etat?.tour).toBe(1);
    });
    const { charger } = await import('../../utils/storage');
    const sauvegarde = await charger('auto');
    expect(sauvegarde.ok).toBe(true);
    if (!sauvegarde.ok) return;
    expect(sauvegarde.etat.tour).toBe(1);
    expect(sauvegarde.rapports[0]).toEqual(useJeuStore.getState().rapport);
  });
});
